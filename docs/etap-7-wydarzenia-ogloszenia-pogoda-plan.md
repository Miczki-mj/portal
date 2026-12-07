# Etap VII. Wydarzenia, ogłoszenia i pogoda — plan implementacji

Status: **zakończony.** Zobacz dokument domknięcia etapu
`docs/etap-7-wydarzenia-ogloszenia-pogoda.md`.

Odniesienie: `prompt.md` — "10. Wydarzenia i ogłoszenia", "11. Pogoda i
alerty", "Etap VII".

Warunek odbioru: każdy moduł działa lokalnie i respektuje zasady
zatwierdzania.

## Moduły i kroki

### 1. Wydarzenia (`src/modules/events/`)

- Schema: tabela `events` — tytuł, opis, data/godzina, miejsce,
  organizator, link do źródła, `sourceId` (nullable — źródło automatyczne),
  `status` (`oczekuje`/`zatwierdzone`/`odrzucone`), `isTestData`.
- Zatwierdzone źródła (`sources.status = 'aktywne'` + nowa flaga
  `sources.autoApproveEvents`) mogą publikować wydarzenia automatycznie
  (status `zatwierdzone` od razu); pozostałe zawsze `oczekuje`.
- CMS (`/admin/events`): lista z filtrem po statusie, zatwierdzanie/
  odrzucanie, formularz ręcznego dodania.
- Portal (`/wydarzenia`): widok miesiąca (kalendarz) + widok listy, tylko
  `zatwierdzone`.

### 2. Ogłoszenia (`src/modules/classifieds/`)

- Schema: tabela `classifieds` — tytuł, treść, kategoria (praca/
  nieruchomości/usługi/motoryzacja/kupię/sprzedam/oddam za darmo), dane
  kontaktowe, status (`oczekuje`/`zatwierdzone`/`odrzucone`), powód
  odrzucenia, `isTestData`.
- Każde ogłoszenie zawsze wymaga akceptacji — brak ścieżki automatycznej
  publikacji (w przeciwieństwie do wydarzeń).
- Podstawowa ochrona przed spamem: limit długości, blokada linków poza
  dozwoloną listą wzorców (http(s) tylko, limit liczby linków w treści),
  honeypot pole w formularzu.
- Formularz zgłoszenia dostępny tylko lokalnie (zgodnie ze specyfikacją —
  "W pierwszej wersji formularz będzie lokalnie dostępny tylko w
  środowisku testowym"): strona publiczna działa, bez dodatkowej ochrony
  rate-limit (localhost only i tak, per pkt 18 "Dostęp").
- CMS (`/admin/classifieds`): kolejka moderacji z akceptacją/odrzuceniem
  i powodem.
- Portal (`/ogloszenia`): lista zatwierdzonych, filtrowanie po kategorii,
  formularz zgłoszenia nowego.

### 3. Pogoda (`src/modules/weather/`)

- Schema: tabela `weather_snapshots` — dane aktualne + prognoza (JSON),
  `fetchedAt`, `providerName`, `status`.
- Darmowe API: Open-Meteo (bez klucza, limit hojny, dane dla
  współrzędnych Bielska-Białej). Automatyczne przełączanie na inny
  endpoint tego samego dostawcy przy błędzie nie jest potrzebne — Open-Meteo
  nie wymaga klucza; zapasowy dostawca (gdyby zabrakło) pozostaje
  rozszerzeniem na przyszłość (brak drugiego darmowego API bez klucza o
  podobnym zakresie w zakresie tego etapu).
- Worker: nowy cykl `weatherCycle.ts` co godzinę, zapisuje snapshot,
  zachowuje **ostatnie poprawne dane** gdy pobranie się nie powiedzie
  (nigdy nie czyści starych danych przy błędzie).
- Portal: widżet pogody na stronie głównej (aktualne + 7 dni) z czasem
  ostatniej aktualizacji.

### 4. System kryzysowy / alerty (`src/modules/alerts/`)

- Schema: tabela `alerts` — treść, poziom (informacja/ostrzeżenie/alarm),
  źródło (jawne, wymagane), data publikacji, data wygaśnięcia, status
  (`aktywny`/`wygasly`/`odwolany`).
- Automatyczna publikacja tylko dla alertów z `sources` oznaczonych jako
  zatwierdzone oficjalne źródła kryzysowe (nowa flaga
  `sources.isCrisisSource`) — analogicznie do wydarzeń. Reszta wymaga
  zatwierdzenia administratora.
- Automatyczne wygaszanie: worker oznacza `wygasly` po przekroczeniu
  `expiresAt` (bez ręcznej interwencji).
- CMS (`/admin/alerts`): lista, tworzenie, odwoływanie, historia.
- Portal: pasek ostrzegawczy na stronie głównej (tylko aktywne) + osobna
  sekcja `/alerty` z historią.

## Decyzje techniczne

- **Open-Meteo** jako jedyny dostawca pogody na start — darmowy, bez
  klucza API, więc nie wymaga integracji z rejestrem dostawców z Etapu IV
  (ten rejestr służy płatnym/limitowanym dostawcom AI, nie zwykłym
  darmowym API pogodowym).
- **Flagi `autoApproveEvents` / `isCrisisSource` na `sources`** — reużywają
  istniejący mechanizm "zatwierdzone źródło" z Etapu III, zamiast
  tworzyć nowy system uprawnień od zera.
- **Brak rate-limitingu dla formularza ogłoszeń** — zgodnie z pkt 18
  ("Dostęp" — portal dostępny wyłącznie przez localhost), ryzyko spamu z
  zewnątrz nie istnieje w obecnym zakresie (brak publicznego dostępu).
