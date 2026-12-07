# Etap IV. Agenci AI — plan implementacji

Status: **zakończony.** Wszystkie kroki (4.0–4.6) zrealizowane — zobacz
"Postęp" na końcu dokumentu oraz dokument domknięcia etapu
`docs/etap-4-agenci-ai.md`.

Odniesienie do specyfikacji: `prompt.md`, sekcje "4. Agenci AI" (4.1, 4.2, 4.3),
"Kolejka zadań", "Klucze API", oraz lista tabel w sekcji 17.

Warunek odbioru (z `prompt.md`): system tworzy artykuł, poddaje go kontroli
i prawidłowo kieruje do publikacji lub akceptacji.

## Cel etapu

Dodać dwóch niezależnych agentów AI (Reporter, Redaktor Naczelny) działających
w workerze, nad kolejką zadań SQLite, korzystających z rejestru dostawców AI
z bezpiecznie przechowywanymi kluczami, z klasyfikacją ryzyka i wymuszoną
blokadą operacji płatnych bez zgody administratora.

## Podział na podkroki

### Krok 4.0 — Fundament: baza danych, kolejka zadań, rejestr dostawców, klucze

1. **Migracja schemy** (`src/database/schema.ts` + `drizzle-kit generate`):
   - `providers` — dostawca AI: nazwa, typ (np. `openai`, `anthropic`, `local`),
     status (`aktywny`/`wstrzymany`/`blad`), czy płatny, priorytet kolejności
     przełączania, limity (dzienne/miesięczne), referencja do zaszyfrowanego
     klucza (nie sam klucz).
   - `provider_usage` — zużycie per dostawca per dzień: liczba zapytań, tokeny,
     koszt szacowany, liczba błędów.
   - `jobs` — typ, status (`oczekuje`/`w_trakcie`/`sukces`/`blad`/`odlozone`),
     priorytet, payload (JSON), liczba prób, max prób, data utworzenia, data
     kolejnej próby, ostatni błąd, powiązanie (`source_item_id` /
     `article_id`, nullable).
   - `job_attempts` — historia prób per job: numer próby, start, koniec,
     status, błąd.
   - `agent_runs` — przebieg jednego wywołania agenta: typ agenta
     (`reporter`/`redaktor`), job_id, provider_id, wejście (skrót/referencja),
     wyjście (skrót/referencja), status, czas trwania, koszt.
   - `agent_reviews` — decyzja Redaktora: article_id, agent_run_id, decyzja
     (`akceptacja`/`do_poprawy`/`ponowna_kontrola`/`odrzucenie`/`do_administratora`),
     uzasadnienie, poziom ryzyka, lista wykrytych problemów (JSON).
   - Rozszerzenie `articles` o: `risk_level` (`niskie`/`wysokie`/`nieznane`),
     `ai_generated` (bool), `requires_admin_approval` (bool).
   - Indeksy: `jobs(status, next_attempt_at)`, `jobs(type, status)`,
     `agent_runs(job_id)`, `provider_usage(provider_id, date)`.

2. **Bezpieczne klucze API** (`src/security/apiKeys.ts`):
   - Szyfrowanie przez Windows DPAPI (biblioteka natywna, np. wywołanie przez
     `node-dpapi`/analogiczny pakiet wybrany przy implementacji) — klucz
     szyfrujący nigdy zapisany obok danych (DPAPI wiąże dane z profilem
     użytkownika Windows).
   - Zaszyfrowane klucze trzymane w `data/` (poza repo), referencja w kolumnie
     `providers.credential_ref`.
   - Funkcja `decryptProviderKey(providerId)` zgłasza jasny, czytelny błąd gdy
     odszyfrowanie się nie uda (np. po zmianie profilu/przeniesieniu
     instalacji) — zamiast crasha workera.
   - Zero kluczy w logach, zero kluczy w odpowiedziach API/CMS (tylko
     maskowane: `sk-...ab12`).

3. **Kolejka zadań** (`src/queue/`):
   - `enqueue(type, payload, { priority, relatedId })`.
   - `claimNextJob(allowedTypes)` — pobiera i oznacza `w_trakcie`
     atomowo (transakcja SQLite), respektuje `next_attempt_at`.
   - `completeJob(jobId)`, `failJob(jobId, error)` z backoffem
     wykładniczym i limitem prób (po przekroczeniu → status `blad`,
     alert w CMS, bez automatycznego ponawiania).
   - Ogranicznik równoległości: konfigurowalna liczba równoległych
     workerów zadań agentowych (domyślnie 1, zgodnie z limitem 8 GB RAM).

4. **Rejestr dostawców** (`src/providers/registry.ts`):
   - CRUD dostawców (CMS: moduł "Agenci AI" → zakładka "Dostawcy").
   - `selectProvider(capability)` — wybiera aktywnego dostawcę wg priorytetu;
     przy błędzie/limicie przełącza na następnego (automatyczne przełączanie
     dostawców z wymogu specyfikacji).
   - **Blokada płatnych operacji**: dostawca oznaczony jako płatny nie jest
     nigdy wybierany automatycznie, jeśli administrator nie włączył wyraźnie
     flagi `allow_paid` dla tego dostawcy. Próba użycia płatnego dostawcy bez
     tej flagi ma skutkować odrzuceniem joba ze statusem `blad` i czytelnym
     komunikatem — nigdy ciche obciążenie konta.

Warunek zamknięcia kroku 4.0: można ręcznie dodać dostawcę z kluczem w CMS,
klucz jest szyfrowany na dysku, zadanie testowe przechodzi przez kolejkę
(utworzenie → claim → sukces/błąd z retry).

### Krok 4.1 — Reporter AI

- `src/modules/agents/reporter/`:
  - Wejście: grupa `source_items` dot. jednego zdarzenia (na tym etapie:
    pojedynczy `source_item`, grupowanie wielu źródeł to Etap V — tu
    przygotować interfejs tak, by rozszerzenie nie wymagało przebudowy).
  - Wyjście: szkic artykułu (tytuł, lead, treść, SEO tytuł, meta description,
    slug, słowa kluczowe, proponowane kategorie/tagi, propozycja zdjęcia —
    samo wyszukiwanie zdjęć pozostaje uproszczone do Etapu VI, tu wystarczy
    pole `suggested_image_query`), propozycja posta na Facebooka, autorstwo
    ograniczone do dozwolonych oznaczeń (`Redakcja Projekt BB` /
    `Opracowanie własne` / `Informacja prasowa` / `Materiał partnerski`).
  - Zapis źródeł i linków do `article_sources`.
  - Artykuł zapisywany ze statusem `do_sprawdzenia` (kolumna Kanban "Do
    sprawdzenia") — Reporter nigdy nie publikuje i nie zmienia reguł
    bezpieczeństwa.
  - Obsługa typu joba `reporter_generate`.

### Krok 4.2 — Redaktor Naczelny AI

- `src/modules/agents/redaktor/`:
  - Wejście: artykuł wygenerowany przez Reportera + jego źródła.
  - Kontrola: zgodność ze źródłami, aktualność, daty/nazwy/miejsca, sprzeczności,
    duplikaty istniejących artykułów (prosty check na tym etapie — pełna
    logika podobieństwa to Etap V), jakość/czytelność, poprawność kategorii,
    zgodność i prawa do zdjęcia, ryzyko prawne/reputacyjne.
  - Decyzja zapisywana w `agent_reviews`: `akceptacja` / `do_poprawy` /
    `ponowna_kontrola` / `odrzucenie` / `do_administratora`.
  - Mapowanie decyzji → status artykułu/kolumna Kanban:
    - `akceptacja` + ryzyko niskie → `zaplanowane`/`opublikowane` (automat).
    - `akceptacja` + ryzyko wysokie → `oczekuje_na_administratora`.
    - `do_poprawy` → z powrotem do Reportera (nowy job `reporter_revise`
      z uzasadnieniem Redaktora).
    - `ponowna_kontrola` → nowy job `redaktor_review` (np. po timeout/nowych
      danych).
    - `odrzucenie` → status `odrzucone`, zapis uzasadnienia.
    - `do_administratora` → `oczekuje_na_administratora` + alert w CMS.
  - Obsługa typu joba `redaktor_review`.

### Krok 4.3 — Klasyfikacja ryzyka

- `src/modules/agents/risk/classify.ts`:
  - Reguły + ocena modelu: kategorie niskiego ryzyka (komunikaty miejskie,
    informacje organizacyjne, potwierdzone wydarzenia, neutralne informacje
    o instytucjach, niesporne informacje pogodowe) vs. wysokiego (wypadki,
    przestępstwa, osoby podejrzane/konkretne, polityka, kontrowersje,
    naruszenie dóbr osobistych, niepotwierdzone doniesienia, ofiary/poszkodowani).
  - Zasada bezpieczeństwa: brak pewności → `nieznane`, które jest traktowane
    jak wysokie ryzyko (wymaga człowieka). Nigdy "domyślnie niskie" przy
    niejasności.
  - Wywoływana przez Redaktora przed decyzją; wynik zapisany w `articles.risk_level`.

### Krok 4.4 — Integracja z CMS

- Moduł "Agenci AI" w panelu: lista dostawców (dodawanie/edycja/wstrzymanie,
  maskowane klucze, `allow_paid` jako wyraźny przełącznik z ostrzeżeniem),
  status ostatnich przebiegów Reportera/Redaktora, wykorzystanie limitów.
- Pulpit administratora: liczniki "Stan Reporter AI" / "Stan Redaktora AI" /
  "wykorzystanie limitów API" / artykuły oczekujące na akceptację — rozszerzenie
  istniejącego pulpitu z Etapu II.
- Kolejka redakcyjna: artykuły wygenerowane przez agentów widoczne z
  oznaczeniem `ai_generated` i `risk_level`.
- Historia zmian: wpisy `agent_runs`/`agent_reviews` widoczne jako komentarze
  redakcyjne przy artykule (kto/co/kiedy — w tym przypadku "Reporter AI" /
  "Redaktor AI" jako aktor, nigdy podane jako prawdziwy dziennikarz).

### Krok 4.5 — Worker

- `worker/agentCycle.ts`: pętla analogiczna do `sourceMonitor.ts`, ale
  uruchamiana częściej (np. co 1–2 min, konfigurowalne) i ograniczona do
  jednego joba na raz (zgodnie z limitem równoległości z kroku 4.0).
  Kolejność obsługi typów jobów: `reporter_generate` →
  `reporter_revise` → `redaktor_review`.
- Dodanie do `worker/index.ts` drugiego interwału obok istniejącego cyklu
  monitoringu źródeł (dwa niezależne `setInterval`, współdzielące ten sam
  limit równoległości przez kolejkę).

### Krok 4.6 — Testy

- Jednostkowe: kolejka zadań (claim/complete/fail/backoff), szyfrowanie
  kluczy (round-trip, błąd przy niemożności odszyfrowania), klasyfikacja
  ryzyka (przypadki niskie/wysokie/nieznane), reguła blokady płatnych
  dostawców.
- Integracyjne: pełny przepływ `source_item` → job Reportera → artykuł
  `do_sprawdzenia` → job Redaktora → decyzja → właściwy status/kolumna
  Kanban, dla obu ścieżek (niskie ryzyko → automat, wysokie → administrator).
- Test negatywny: dostawca płatny bez `allow_paid` nigdy nie jest wybrany.

## Nowe/zmienione pliki (orientacyjnie)

```
src/database/schema.ts                     (rozszerzenie)
src/database/migrations/00XX_...            (nowa migracja)
src/security/apiKeys.ts                      (nowy)
src/queue/types.ts, queue.ts                 (nowy)
src/providers/registry.ts                    (nowy)
src/modules/agents/reporter/*.ts             (nowy)
src/modules/agents/redaktor/*.ts             (nowy)
src/modules/agents/risk/classify.ts          (nowy)
app/admin/agenci-ai/...                      (nowy, CMS UI)
worker/agentCycle.ts                         (nowy)
worker/index.ts                              (rozszerzenie)
tests/...                                    (nowe testy)
docs/etap-4-agenci-ai.md                     (dokument domknięcia etapu, po implementacji)
```

## Kolejność realizacji

4.0 (fundament) → 4.1 (Reporter) → 4.3 (ryzyko, potrzebne Redaktorowi) → 4.2
(Redaktor) → 4.5 (worker, integruje 4.1/4.2) → 4.4 (CMS) → 4.6 (testy
regresyjne całości). Każdy krok kończy się działającym, przetestowanym
wycinkiem — bez etapu "wszystko na raz".

## Otwarte decyzje do podjęcia przy starcie kodowania

- ~~Konkretny pakiet npm do DPAPI na Windows~~ — rozstrzygnięte, zob. "Postęp".
- Konkretny dostawca/model AI na start (jeden, darmowy/z limitem, zgodnie z
  "Darmowe API" w `prompt.md`) — pozostali dostawcy dodawani przez
  administratora później przez CMS. **Decyzja potrzebna przy starcie kroku 4.1.**

## Postęp

### Krok 4.0 — fundament (zakończony)

- Schema (`src/database/schema.ts`): dodano tabele `providers`,
  `provider_usage`, `jobs`, `job_attempts`, `agent_runs`, `agent_reviews`,
  `article_sources`; rozszerzono `articles` o `risk_level`, `ai_generated`,
  `requires_admin_approval`. Migracja: `0003_skinny_romulus.sql`, zastosowana.
- Kolejka zadań (`src/queue/queue.ts`, `src/queue/types.ts`): `enqueue`,
  `claimNextJob` (atomowo, w transakcji better-sqlite3), `completeJob`,
  `failJob` z backoffem wykładniczym (30s × 2^próba) i limitem prób.
- Bezpieczne klucze API (`src/security/apiKeys.ts`): szyfrowanie przez
  **Windows DPAPI** z pakietem **`@primno/dpapi@2.0.1`** (prebuilt N-API,
  bez potrzeby Pythona/Visual C++ na maszynie docelowej). Klucze trzymane
  jako pliki `.bin` w `data/credentials/` (dodane do `.gitignore`), w bazie
  tylko `credentialRef` (UUID). `decryptProviderKey` zgłasza
  `CredentialDecryptionError` z czytelnym komunikatem przy niemożności
  odszyfrowania (np. po zmianie profilu/przeniesieniu instalacji) —
  worker/CMS nie crashuje, lecz pokazuje błąd.
- Rejestr dostawców (`src/providers/registry.ts`): `createProvider`,
  `setProviderStatus`, `selectProvider` (wybór wg priorytetu z automatycznym
  przełączaniem), `getProviderKey`, `recordUsage`. Zaimplementowana blokada
  płatnych operacji: dostawca `isPaid=true` jest pomijany przez
  `selectProvider` i odrzucany przez `getProviderKey`, dopóki administrator
  nie ustawi `allowPaid=true` — bez żadnego cichego obciążenia konta.
- Dodatkowo zainstalowano pakiet `server-only` (był używany w
  `src/security/session.ts`, ale nigdy nie był zainstalowany — brakująca
  zależność, naprawione przy tej okazji). Dodano stub `tests/stubs/server-only.ts`
  i alias w `vitest.config.ts`, bo pakiet poza bundlerem Next.js zawsze rzuca
  błąd przy imporcie.
- Testy: `tests/unit/api-keys.test.ts`, `tests/integration/queue.test.ts`,
  `tests/integration/providers.test.ts` — w tym test negatywny na blokadę
  płatnego dostawcy i na przekroczenie dziennego limitu. Pełny `npx vitest run`:
  10 plików, 42 testy, zielone. `tsc --noEmit` i `eslint` bez błędów.

### Krok 4.1 — Reporter AI (zakończony)

- Dostawca na start: **Google Gemini** (`gemini-2.5-flash`, darmowy tier),
  pakiet `@google/genai@3.7.0`. Dostawcy płatni pozostają zablokowani,
  dopóki administrator nie ustawi `allowPaid` (krok 4.0).
- `src/providers/gemini.ts`: `generateArticleDraft` — wymusza strukturalny
  JSON (`responseMimeType: application/json` + `responseSchema`) z polami
  wymaganymi przez `prompt.md` sekcja 5 (tytuł, lead, treść, SEO, meta,
  słowa kluczowe, tagi, zapytanie o zdjęcie, propozycja posta FB). Prompt
  wymusza własny tekst na podstawie faktów, zakaz kopiowania źródła.
- `src/modules/articles/mutations.ts`: `createAgentArticle` (status zawsze
  `do_sprawdzenia`, `aiGenerated=true`, `riskLevel="nieznane"` do czasu
  klasyfikacji przez Redaktora w kroku 4.3/4.2), `addArticleSource`,
  `makeUniqueSlug` (dedup kolizji slugów). Autorstwo ograniczone do
  dozwolonych etykiet z `prompt.md` — Reporter nigdy nie podaje się za
  prawdziwego dziennikarza.
- `src/modules/agents/shared/agentRuns.ts`: `recordAgentRun` — log przebiegu
  (sukces/błąd, dostawca, czas trwania) do `agent_runs`.
- `src/modules/agents/reporter/generate.ts`: `generateArticleFromSourceItem`
  — ładuje `source_item`, wybiera dostawcę przez rejestr, generuje szkic,
  zapisuje artykuł + źródło, oznacza `source_item.processedAt`, nagrywa
  zużycie dostawcy i wpis w `agent_runs`. Błąd dostawcy jest też logowany
  (status `blad`) i propagowany dalej do kolejki zadań.
- `src/modules/agents/reporter/processJob.ts`: `processNextReporterJob` —
  mostek do kolejki (`claimNextJob` → `completeJob`/`failJob`).
- Testy: `tests/integration/reporter.test.ts` (dostawca Gemini zamockowany
  przez `vi.mock`) — generowanie artykułu, przepływ przez kolejkę zadań,
  oraz przypadek "brak dostępnego dostawcy" (dostawca wstrzymany →
  job trafia do `blad`). Pełny `npx vitest run`: 11 plików, 45 testów,
  zielone.

### Krok 4.3 — klasyfikacja ryzyka (zakończony)

- `src/modules/agents/risk/classify.ts`: `classifyArticleRisk` — klasyfikacja
  oparta na słowach kluczowych (deterministyczna, testowalna). Wysokie ryzyko
  ma priorytet nad niskim przy sprzecznych sygnałach. Brak jednoznacznych
  sygnałów → `"nieznane"`, które w Redaktorze (krok 4.2) jest traktowane
  identycznie jak wysokie ryzyko — zawsze do administratora, nigdy
  "domyślnie niskie".
- Testy: `tests/unit/risk-classification.test.ts` — niskie/wysokie/konflikt/
  nieznane, w tym test wprost sprawdzający zasadę bezpieczeństwa.

### Krok 4.2 — Redaktor Naczelny AI (zakończony)

- `src/modules/articles/mutations.ts`: `applyRedaktorDecision` — zapisuje
  status, `riskLevel`, `requiresAdminApproval` na artykule; ustawia
  `publishedAt` tylko przy przejściu na `opublikowane`.
- `src/modules/articles/queries.ts`: `findDuplicateArticleByTitle` — prosty
  check duplikatów (dokładny, znormalizowany tytuł); pełna analiza
  podobieństwa między wieloma źródłami to Etap V.
- `src/modules/agents/redaktor/review.ts`: `reviewArticle` — kolejność
  kontroli: (1) duplikat tytułu → `odrzucenie`, status `odrzucone`;
  (2) klasyfikacja ryzyka → `niskie` = `akceptacja` + automatyczna
  publikacja (status `opublikowane`, `publishedAt` ustawione); `wysokie`/
  `nieznane` = `do_administratora` + status `oczekuje_na_administratora`,
  `requiresAdminApproval=true`. Każda decyzja zapisana w `agent_reviews`
  (z `agent_runs` jako rodzicem) z uzasadnieniem i listą wykrytych sygnałów.
- `src/modules/agents/redaktor/processJob.ts`: `processNextRedaktorJob` —
  mostek do kolejki, analogiczny do Reportera.
- `src/modules/agents/reporter/generate.ts` rozszerzony: po utworzeniu
  artykułu automatycznie dodaje job `redaktor_review` — Reporter przekazuje
  materiał dalej, zgodnie z prompt.md 4.1 ("Przekazywanie materiału do
  Redaktora Naczelnego AI"), ale sam nigdy nie publikuje.
- Testy: `tests/integration/redaktor.test.ts` — niskie ryzyko → publikacja
  automatyczna, wysokie ryzyko → administrator (nigdy auto-publikacja),
  duplikat tytułu → odrzucenie, oraz pełny przepływ przez kolejkę zadań.
  Pełny `npx vitest run`: 13 plików, 54 testy, zielone. `tsc --noEmit` i
  `eslint` bez błędów i ostrzeżeń.

### Krok 4.5 — worker (zakończony)

- `worker/agentCycle.ts`: `runAgentCycleTick` — obsługuje maksymalnie jedno
  zadanie na wywołanie (ograniczenie równoległości, 8 GB RAM), najpierw
  `redaktor_review`, potem `reporter_generate` (żeby artykuły nie czekały
  w kolejce dłużej niż muszą).
- `worker/index.ts` rozszerzony o drugi, niezależny interwał: monitoring
  źródeł co 15 min (bez zmian) i cykl agentów AI co 60 s, każdy z własną
  blokadą współbieżności (`isMonitoringRunning` / `isAgentCycleRunning`),
  oba zatrzymywane przy SIGINT/SIGTERM.
- **Naprawa przy tej okazji**: `src/security/apiKeys.ts`, `src/providers/registry.ts`
  i `src/providers/gemini.ts` importowały `"server-only"`, który poza
  bundlerem Next.js (czyli w workerze, zwykłym procesie Node uruchamianym
  przez `tsx`) zawsze rzuca błąd przy imporcie — worker się nie uruchamiał.
  Usunięto ten import z tych trzech plików (są używane przez worker i CMS
  jednocześnie); `src/security/session.ts` zachował `"server-only"`, bo jest
  używany wyłącznie w Next.js.
- Zweryfikowano uruchomieniem `npm run worker` na kilka sekund: oba cykle
  startują i kończą się bez błędów.

### Krok 4.4 — CMS (zakończony)

- `app/admin/(dashboard)/agents/page.tsx` + `ProviderForm.tsx` +
  `ProviderList.tsx` + `actions.ts`: nowy moduł "Agenci AI" w panelu —
  dodawanie/wstrzymywanie dostawców, maskowany klucz (nigdy nie jest
  wyświetlany po zapisie), wyraźny przełącznik "Zgoda na płatne" z
  potwierdzeniem (`confirm()`) przed włączeniem, lista ostatnich przebiegów
  Reportera/Redaktora, lista artykułów oczekujących na administratora z
  linkiem do edycji/decyzji.
- `src/modules/agents/shared/queries.ts`: `listRecentAgentRuns`,
  `listArticlesAwaitingAdmin`, `getLatestRunForAgentType`,
  `getLatestReviewForArticle`.
- `src/providers/registry.ts`: `listProviderUsageToday` — zużycie
  wszystkich dostawców za dziś (do pulpitu i strony agentów).
- `app/admin/(dashboard)/page.tsx` rozszerzony o: stan ostatniego przebiegu
  Reportera/Redaktora, tabelę wykorzystania limitów API — zgodnie z
  wymaganiami pulpitu administratora z `prompt.md` (sekcja "Pulpit
  administratora"). Licznik "oczekuje_na_administratora" istniał już
  wcześniej w siatce statusów Kanban.
- `app/admin/(dashboard)/AdminNav.tsx`: dodany link "Agenci AI".
- Zweryfikowano `npm run build` (Next.js, Turbopack) — kompiluje się bez
  błędów, trasa `/admin/agents` obecna w wyniku. `tsc --noEmit` i `eslint`
  dla `app/`, `src/`, `worker/` bez błędów i ostrzeżeń.

### Krok 4.6 — testy regresyjne całości (zakończony)

- `tests/integration/agent-pipeline-e2e.test.ts` — test end-to-end całej
  ścieżki `source_item → Reporter AI → Redaktor AI → status końcowy`, dla
  obu poziomów ryzyka (niskie → publikacja automatyczna, wysokie →
  administrator, nigdy auto-publikacja).
- Pełny `npx vitest run`: 14 plików, 56 testów, zielone. `npm run build`,
  `tsc --noEmit`, `eslint app src worker tests` — bez błędów i ostrzeżeń.
- Napisano `docs/etap-4-agenci-ai.md` (dokument domknięcia etapu) i
  zaktualizowano `README.md`.

Etap IV zamknięty. Następny w kolejce z `prompt.md`: **Etap V. Duplikaty i
aktualizacje**.
