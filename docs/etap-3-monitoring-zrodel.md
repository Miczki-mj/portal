# Etap III: Monitoring źródeł — raport

## Zakres zrealizowany

**Baza danych** — dodano tabele `sources`, `source_fetches`, `source_items`
(migracja `0002_equal_ulik.sql`), zgodnie z pkt 17 specyfikacji.

**Pobieranie danych:**
- `src/modules/sources/fetchers/rss.ts` — pobieranie i parsowanie kanałów RSS
  (`rss-parser`), rozdzielone na czystą funkcję parsującą (`parseRssXml`,
  testowalną bez sieci) i wrapper sieciowy (`fetchRssSource`).
- `src/modules/sources/fetchers/page.ts` — pobieranie publicznych stron WWW:
  wyciąga tytuł i tekst strony jako jeden "element" źródła (bez
  specyficznego dla każdej witryny scrapowania — każda strona ma inną
  strukturę, budowanie parserów per-witryna wykracza poza ten etap).
- `src/providers/http/safeFetch.ts` — bezpieczne pobieranie z ochroną SSRF
  (blokada adresów prywatnych/loopback przez rozwiązanie DNS przed
  połączeniem), limitem czasu (15s) i limitem rozmiaru odpowiedzi (5 MB —
  z uwagi na 8 GB RAM).
- `src/modules/sources/robots.ts` — respektowanie `robots.txt` (reguły
  `Disallow`/`Allow` dla `User-agent: *`), z cache na 1h per domena.

**Wykrywanie duplikatów i zmian** — `src/modules/sources/hash.ts` (SHA-256 z
tytułu, opisu i linku) + unikalny indeks `(source_id, external_id)`: nowy
`external_id` → nowy wpis; ten sam `external_id` z innym hashem → aktualizacja
(wykryto zmianę); ten sam hash → `status: brak_zmian`.

**Harmonogram** — `worker/index.ts`: osobny proces, cykl co 15 minut,
zabezpieczenie przed nakładającymi się cyklami (`isRunning`), graceful
shutdown na SIGINT/SIGTERM. `worker/sourceMonitor.ts` iteruje aktywne
źródła sekwencyjnie z 2s odstępem (ochrona przed zalewaniem zapytaniami).

**Obsługa błędów** — każdy błąd pobrania zapisywany w `source_fetches`
(status "blad" + treść błędu), licznik `consecutive_errors` na źródle,
alerty widoczne w CMS (sekcja "Alerty" na górze listy monitoringu). Worker
nie przestaje działać po błędzie jednego źródła — kontynuuje pozostałe i
spróbuje ponownie w następnym cyklu (retry przez naturalny harmonogram).

**CMS** (`/admin/sources`) — rejestr źródeł (dodawanie, wstrzymywanie,
usuwanie, ręczne "Pobierz teraz"), historia pobrań, alerty błędów.

## Decyzje techniczne

- **Dodawanie źródeł wymaga akceptacji administratora** — zgodnie z pkt 94-102
  specyfikacji. Na tym etapie (brak jeszcze agentów AI) admin dodaje źródła
  bezpośrednio przez formularz CMS i same stają się aktywne — mechanizm
  `oczekuje_na_akceptacje` jest przygotowany w schemacie (`SOURCE_STATUSES`)
  na Etap IV, gdy AI będzie mogło proponować nowe źródła.
- **Brak per-witrynowego scrapowania** — dla typu "strona WWW" system
  przechowuje całą treść strony jako jeden element i wykrywa zmiany przez
  hash. Precyzyjne wydzielanie poszczególnych komunikatów ze stron HTML
  wymagałoby reguł dla każdej witryny z osobna — nie budowano tego teraz
  (YAGNI), zostanie dodane przy konkretnych źródłach, gdy będą znane.
- **SSRF — znane ograniczenie**: `safeFetch` weryfikuje adres IP hosta przed
  połączeniem, ale nie re-weryfikuje przekierowań (redirect) pod tym samym
  kątem. Odnotowane jako zadanie do przeglądu bezpieczeństwa w Etapie X.
- **Worker jako osobny proces** (`npm run worker`), zgodnie z architekturą
  z pkt 15 — monitoring nie blokuje Next.js/CMS.

## Testy

32/32 testów przechodzi (`npm test`), w tym nowe:
- jednostkowe: `hashContent`, `parseRssXml`, `extractPageItem`,
  `parseRobotsTxt`, ochrona SSRF (`isPrivateOrLoopbackIp`), walidacja
  formularza źródła.
- integracyjne: `fetchAndStoreSource` z wstrzykiwanym fetcherem (bez
  prawdziwej sieci w testach automatycznych) — nowe elementy, wykrywanie
  braku zmian (dedup), rejestrowanie błędu i narastanie
  `consecutive_errors`.

**Weryfikacja na żywym źródle (manualna, poza zestawem testów
automatycznych)** — pobranie prawdziwego kanału RSS (publiczny feed NASA)
potwierdziło pełny przepływ: SSRF-safe fetch → robots.txt → parsowanie →
zapis 10 elementów (`sukces`) → powtórne pobranie wykryło brak zmian
(`brak_zmian`, 0 nowych). Dane testowe usunięte z bazy po weryfikacji.

`npm run build` i `npm run lint` — bez błędów.

## Warunek odbioru (zgodnie z promptem 3)

> System potrafi pobrać i zapisać nową informację.

Potwierdzone testem integracyjnym i live smoke testem opisanym wyżej.

## Znane ograniczenia / do dalszych etapów

- Brak agentów AI analizujących pobrane `source_items` i tworzących
  artykuły — Etap IV połączy monitoring z Reporterem AI.
- Brak mechanizmu proponowania alternatywnego źródła przy trwałej awarii
  (opcjonalne w specyfikacji — "może zaproponować") — do rozważenia przy AI.
- `source_items` nie są jeszcze widoczne w żadnym UI poza liczbami w
  historii pobrań — pełny podgląd elementów źródła doda się, gdy Reporter
  AI zacznie je przetwarzać (Etap IV), żeby nie budować UI bez odbiorcy.
