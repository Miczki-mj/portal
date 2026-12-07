# Etap VII: Wydarzenia, ogłoszenia i pogoda — raport

## Zakres zrealizowany

**Baza danych** — tabele `events`, `classifieds`, `weather_snapshots`,
`alerts` (migracja `0005_curved_blockbuster.sql`); `sources` rozszerzone o
`autoApproveEvents` i `isCrisisSource` — reużycie istniejącego mechanizmu
"zatwierdzone źródło" z Etapu III dla nowych automatyzacji.

**Wydarzenia** (`src/modules/events/`) — `createEventFromSource` publikuje
automatycznie (`status: zatwierdzone`) tylko gdy źródło ma
`autoApproveEvents=true`; każde inne wydarzenie (ręczne lub z
niezweryfikowanego źródła) zawsze zaczyna jako `oczekuje`. CMS
(`/admin/events`) — formularz ręcznego dodania, lista z akceptacją/
odrzuceniem/usunięciem. Portal (`/wydarzenia`) — widok listy
pogrupowany po miesiącach, tylko zatwierdzone i nadchodzące.

**Ogłoszenia** (`src/modules/classifieds/`) — `createClassified` zawsze
tworzy wpis ze statusem `oczekuje` — nie istnieje ścieżka automatycznej
publikacji. Ochrona przed spamem: limit jednego linku w treści
(`classifiedInputSchema`) + pole-pułapka (honeypot) w formularzu publicznym
(`/ogloszenia`) — wypełnione automatem pole powoduje ciche odrzucenie bez
informowania bota. CMS (`/admin/classifieds`) — moderacja z akceptacją,
odrzuceniem z zapisanym powodem, usuwaniem. Portal — lista zatwierdzonych
z filtrem po 7 kategoriach ze specyfikacji + formularz zgłoszenia.

**Pogoda** (`src/modules/weather/`) — Open-Meteo (darmowe, bez klucza API),
reużycie `safeFetch` z Etapu III (ochrona SSRF). `runWeatherCycle` w
workerze (co godzinę) zapisuje nowy snapshot; przy błędzie **nie czyści**
poprzednich danych — `getLatestWeather` zawsze zwraca najnowszy zapisany
wpis z czasem jego pobrania. Widżet na stronie głównej: aktualne warunki +
prognoza 7-dniowa + czas ostatniej aktualizacji.

**System kryzysowy** (`src/modules/alerts/`) — `createAlert` wymaga jawnego
pola `source`; `expireOutdatedAlerts` (wołane co minutę w workerze)
automatycznie oznacza przeterminowane alerty jako `wygasly` bez
interwencji administratora. Pasek ostrzegawczy (`CrisisAlertBar`) na
stronie głównej portalu pokazuje najbardziej poważny aktywny alert;
`/alerty` — pełna historia (aktywne/wygasłe/odwołane). CMS (`/admin/alerts`)
— tworzenie, odwoływanie, historia.

## Decyzje techniczne

- **Open-Meteo bez integracji z rejestrem dostawców AI** — rejestr z Etapu
  IV służy płatnym/limitowanym dostawcom AI; Open-Meteo jest darmowe i bez
  klucza, więc osobny, prostszy moduł `src/modules/weather/provider.ts`
  jest właściwym poziomem abstrakcji.
- **Widok "miesiąca" dla wydarzeń zrealizowany jako lista pogrupowana po
  miesiącach**, nie interaktywny grid kalendarza — pokrywa funkcjonalnie
  wymaganie (przegląd po miesiącach) bez budowania komponentu kalendarza,
  który nie był jeszcze gdzie indziej używany w projekcie.
- **Brak rate-limitingu na formularzu ogłoszeń** — portal i tak jest
  dostępny wyłącznie przez localhost (pkt 18 specyfikacji), więc ryzyko
  zewnętrznego spamu nie istnieje w obecnym zakresie; honeypot wystarcza
  jako podstawowa ochrona przed prostymi botami testowanymi lokalnie.
- **`sources.autoApproveEvents` / `isCrisisSource` jako proste flagi**,
  nie osobny system uprawnień — konsystentne z już istniejącym modelem
  "zatwierdzone źródło" (`sources.status`).

## Testy

101/101 testów przechodzi (`npm test`), w tym nowe:
- jednostkowe: `classifiedInputSchema` (limit linków, kategorie).
- integracyjne: wydarzenia (auto-publikacja tylko z autoryzowanego źródła,
  filtrowanie nadchodzących/zatwierdzonych), ogłoszenia (zawsze `oczekuje`,
  zatwierdzanie/odrzucanie z powodem, filtrowanie po kategorii), pogoda
  (zapis snapshotu z zamockowanym `safeFetch`, zachowanie ostatnich
  poprawnych danych po błędzie pobrania), alerty (aktywny → pasek,
  odwołanie → poza listą aktywnych ale w historii, automatyczne
  wygaszanie przeterminowanych).

`npm run build` (wszystkie nowe trasy obecne), `tsc --noEmit`, `eslint app
src worker tests` — bez błędów. `npm run worker` zweryfikowany manualnie
(cykl pogody wykonał żywe zapytanie do Open-Meteo i zapisał snapshot).
Publiczne trasy (`/`, `/wydarzenia`, `/ogloszenia`, `/alerty`) zwracają 200,
chronione trasy CMS poprawnie przekierowują nieautoryzowanych (307).

## Warunek odbioru (zgodnie z prompt.md, Etap VII)

> Każdy moduł działa lokalnie i respektuje zasady zatwierdzania.

Potwierdzone: wydarzenia i alerty publikują się automatycznie wyłącznie z
oznaczonych, zatwierdzonych źródeł (reszta wymaga akceptacji); ogłoszenia
nigdy nie publikują się automatycznie; pogoda działa w pełni lokalnie
(dane cache'owane w bazie, widoczne nawet gdy dostawca jest tymczasowo
niedostępny).

## Znane ograniczenia / do dalszych etapów

- Import wydarzeń z zatwierdzonych źródeł RSS/WWW nie jest jeszcze
  podłączony do monitoringu źródeł (Etap III) — `createEventFromSource`
  istnieje i jest przetestowane, ale nic jeszcze go nie wywołuje
  automatycznie z cyklu monitoringu; wymagałoby rozpoznawania, które
  elementy źródła są wydarzeniami (poza zakresem tego etapu — Reporter AI
  tworzy artykuły, nie wydarzenia).
- Brak drugiego, zapasowego darmowego dostawcy pogody — jeśli Open-Meteo
  przestanie działać na dłużej, portal będzie pokazywał coraz starsze dane
  (z widocznym czasem aktualizacji, więc czytelnik wie, że są nieaktualne).
- Widok "miesiąca" dla wydarzeń to pogrupowana lista, nie interaktywny
  kalendarz z nawigacją między miesiącami.
