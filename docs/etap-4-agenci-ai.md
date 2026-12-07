# Etap IV: Agenci AI — raport

## Zakres zrealizowany

**Baza danych** — dodano tabele `providers`, `provider_usage`, `jobs`,
`job_attempts`, `agent_runs`, `agent_reviews`, `article_sources`
(migracja `0003_skinny_romulus.sql`), oraz rozszerzono `articles` o
`risk_level`, `ai_generated`, `requires_admin_approval`, zgodnie z pkt 17
specyfikacji.

**Kolejka zadań** (`src/queue/`) — oparta na SQLite, zgodnie z pkt
"Kolejka zadań": `enqueue`, `claimNextJob` (atomowo w transakcji
better-sqlite3 — dwa równoległe wywołania nigdy nie pobiorą tego samego
joba), `completeJob`, `failJob` z backoffem wykładniczym (30s × 2^próba) i
limitem prób. Worker przetwarza maksymalnie jedno zadanie agenta na
wywołanie (ograniczenie równoległości, 8 GB RAM).

**Bezpieczne klucze API** (`src/security/apiKeys.ts`) — szyfrowanie przez
Windows DPAPI (`@primno/dpapi@2.0.1`, prebuilt, bez Pythona/Visual C++ na
maszynie docelowej), powiązane z profilem użytkownika Windows — klucz
szyfrujący nie jest zapisany obok danych. Klucze trzymane jako pliki `.bin`
w `data/credentials/` (poza repo), w bazie tylko `credentialRef`.
`decryptProviderKey` zgłasza czytelny błąd (`CredentialDecryptionError`)
przy niemożności odszyfrowania (zmiana profilu/przeniesienie instalacji),
zamiast crashować worker/CMS.

**Rejestr dostawców** (`src/providers/registry.ts`) — CRUD dostawców,
`selectProvider` z automatycznym przełączaniem wg priorytetu,
`recordUsage`/`listProviderUsageToday`. **Blokada płatnych operacji**:
dostawca `isPaid=true` jest zawsze pomijany przez `selectProvider` i
odrzucany przez `getProviderKey`, dopóki administrator nie ustawi
`allowPaid=true` w CMS (z potwierdzeniem) — żadne konto nie zostaje
obciążone po cichu.

**Reporter AI** (`src/modules/agents/reporter/`, prompt.md 4.1) — analizuje
jeden `source_item`, wywołuje Google Gemini (`gemini-2.5-flash`, darmowy
tier) z wymuszonym strukturalnym JSON, tworzy własny tekst na podstawie
faktów (zakaz kopiowania źródła — wymuszony w prompcie), zapisuje tytuł,
lead, treść, SEO, meta description, słowa kluczowe, tagi, propozycję
zdjęcia i posta na Facebooka. Artykuł zawsze trafia ze statusem
`do_sprawdzenia`, `aiGenerated=true` — Reporter nigdy nie publikuje sam i
automatycznie przekazuje materiał dalej (enqueue `redaktor_review`).
Autorstwo ograniczone do dozwolonych etykiet z pkt 5/"Autorstwo".

**Klasyfikacja ryzyka** (`src/modules/agents/risk/classify.ts`, prompt.md
4.3) — deterministyczna klasyfikacja na słowach kluczowych; wysokie ryzyko
ma priorytet nad niskim przy sprzecznych sygnałach; brak jednoznacznych
sygnałów → `"nieznane"`, traktowane jak wysokie ryzyko (zasada
bezpieczeństwa: nigdy "domyślnie niskie").

**Redaktor Naczelny AI** (`src/modules/agents/redaktor/`, prompt.md 4.2) —
niezależna kontrola: (1) prosty check duplikatów po dokładnym tytule →
`odrzucenie`; (2) klasyfikacja ryzyka → `niskie` = `akceptacja` +
automatyczna publikacja, `wysokie`/`nieznane` = `do_administratora` +
status `oczekuje_na_administratora`. Każda decyzja zapisana w
`agent_reviews` z uzasadnieniem i listą sygnałów.

**Worker** (`worker/agentCycle.ts`, `worker/index.ts`) — drugi, niezależny
interwał (co 60s) obok istniejącego monitoringu źródeł (co 15 min), każdy z
własną blokadą współbieżności, oba zatrzymywane przy SIGINT/SIGTERM.

**CMS** (`/admin/agents`) — rejestr dostawców (dodawanie, wstrzymywanie,
maskowane klucze, przełącznik "Zgoda na płatne" z potwierdzeniem), lista
ostatnich przebiegów agentów, lista artykułów oczekujących na
administratora z linkiem do decyzji. Pulpit administratora (`/admin`)
rozszerzony o stan ostatniego przebiegu Reportera/Redaktora i tabelę
wykorzystania limitów API.

## Decyzje techniczne

- **Dostawca startowy: Google Gemini** (darmowy tier) — zgodnie z pkt
  "Darmowe API". Inni dostawcy (w tym płatni) dodawani później przez
  administratora przez CMS; mechanizm blokady płatnych operacji działa
  niezależnie od konkretnego dostawcy.
- **`server-only` usunięty z modułów współdzielonych z workerem**
  (`src/security/apiKeys.ts`, `src/providers/registry.ts`,
  `src/providers/gemini.ts`) — ten pakiet działa tylko wewnątrz bundlera
  Next.js; w workerze (zwykły proces Node, `tsx`) zawsze rzucał błąd przy
  imporcie i blokował start. Przy tej samej okazji doinstalowano sam pakiet
  `server-only` do `package.json` — był używany w `src/security/session.ts`,
  ale nigdy nie był zainstalowany (brakująca zależność).
- **Prosty check duplikatów w Redaktorze** (dokładny, znormalizowany
  tytuł) — pełna analiza podobieństwa między wiele źródeł (grupowanie
  zdarzeń, aktualizacje artykułów) to zakres Etapu V; na tym etapie
  wystarcza prosty mechanizm, żeby nie budować funkcji bez pokrycia
  testami przed czasem.
- **Niskie ryzyko → publikacja natychmiastowa** (status `opublikowane`),
  nie `zaplanowane` — zgodnie z prompt.md: "Po kontroli Redaktora AI mogą
  być publikowane automatycznie". Kolumna "Zaplanowane" w Kanbanie zostaje
  zarezerwowana na publikację z datą w przyszłości (nie zbudowano w tym
  etapie — brak jeszcze mechanizmu planowania publikacji w ogóle).

## Testy

56/56 testów przechodzi (`npm test`), w tym nowe:
- jednostkowe: kolejka zadań nie jest tu (integracyjna, patrz niżej),
  szyfrowanie/odszyfrowanie kluczy DPAPI (round-trip, błąd przy nieznanej
  referencji, maskowanie), klasyfikacja ryzyka (niskie/wysokie/konflikt/
  nieznane, w tym test zasady bezpieczeństwa).
- integracyjne: kolejka zadań (claim/complete/fail/backoff, brak
  podwójnej rezerwacji), rejestr dostawców (blokada płatnych bez zgody,
  automatyczne przełączanie na darmowego, limit dzienny), Reporter AI
  (generowanie artykułu z zamockowanym dostawcą, przepływ przez kolejkę,
  przypadek "brak dostępnego dostawcy"), Redaktor AI (niskie ryzyko →
  publikacja, wysokie ryzyko → administrator, duplikat → odrzucenie,
  przepływ przez kolejkę), oraz end-to-end całej ścieżki
  `source_item → Reporter → Redaktor → status końcowy` dla obu poziomów
  ryzyka.

`npm run build` i `npx eslint app src worker tests` — bez błędów i
ostrzeżeń. `npm run worker` zweryfikowany manualnie (oba cykle startują i
kończą się bez błędów).

## Warunek odbioru (zgodnie z prompt.md, Etap IV)

> System tworzy artykuł, poddaje go kontroli i prawidłowo kieruje do
> publikacji lub akceptacji.

Potwierdzone testem end-to-end (`tests/integration/agent-pipeline-e2e.test.ts`):
dla niskiego ryzyka artykuł trafia automatycznie do statusu `opublikowane`;
dla wysokiego ryzyka trafia do `oczekuje_na_administratora` i nigdy nie
publikuje się automatycznie, zgodnie z zasadą "dwa modele AI nie stanowią
gwarancji prawdziwości informacji" (prompt.md 4.2).

## Znane ograniczenia / do dalszych etapów

- Brak grupowania wielu `source_items` dotyczących jednego zdarzenia w
  jeden artykuł (Reporter przetwarza jeden element na raz) — pełne
  grupowanie i aktualizowanie istniejących artykułów to Etap V.
- Check duplikatów w Redaktorze jest uproszczony (dokładny tytuł) — pełna
  analiza podobieństwa treści to Etap V.
- Reporter proponuje tylko zapytanie do wyszukania zdjęcia
  (`suggestedImageQuery`), nie samo zdjęcie — wyszukiwanie i biblioteka
  zdjęć to Etap VI.
- Propozycja posta na Facebooka jest generowana i zapisywana w szkicu, ale
  nic jej jeszcze nie publikuje — integracja z Facebookiem to Etap IX.
- `ponowna_kontrola` i `do_poprawy` jako decyzje Redaktora są
  zaimplementowane w typach (`agentReviews.decision`), ale obecny Redaktor
  nigdy ich nie wybiera (tylko akceptacja/odrzucenie/do_administratora) —
  pełna logika rewizji artykułu po poprawkach administratora/Reportera
  zostanie dodana wraz z Etapem V (aktualizacje artykułów).
