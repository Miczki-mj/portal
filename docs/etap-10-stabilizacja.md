# Etap X. Stabilizacja i uruchamianie

Status: **zakończony.**

Zrealizowano zgodnie z `docs/etap-10-stabilizacja-plan.md`.

## 1. Domknięcie bezpieczeństwa

- Sanityzacja HTML treści artykułu (`src/shared/sanitizeArticleHtml.ts`,
  `sanitize-html`) — już istniała, pokryta testami jednostkowymi.
- Walidacja typu pliku przy uploadzie zdjęć — `file.type.startsWith("image/")`
  w `app/admin/(dashboard)/media/actions.ts`, jako dodatkowa warstwa przed
  dekodowaniem przez `sharp`.
- Rejestr operacji administratora — `src/security/auditLog.ts`
  (`logAdminAction`), wpięty w: zmianę statusu artykułu, zatwierdzenie/
  wstrzymanie źródła, zgodę na płatnego dostawcę AI, usunięcie zdjęcia,
  zmianę ustawień Facebooka i AdSense.

## 2. Backup i przywracanie

- `src/modules/backups/backup.ts`: `createBackup()` pakuje bazę SQLite
  (po `wal_checkpoint(TRUNCATE)`), katalog `data/media/`, `.env.example`
  i manifest (`manifest.json`) do archiwum ZIP w `data/backups/`
  (`adm-zip`).
- `restoreBackup(filename)` — zawsze najpierw wykonuje `createBackup()`
  bieżącego stanu ("backup bezpieczeństwa"), potem nadpisuje bazę i media.
  Zamyka połączenie SQLite — **po przywróceniu wymagany jest restart
  aplikacji** (CMS wyraźnie o tym informuje).
- CMS: `/admin/backups` — lista kopii z zawartością manifestu, przycisk
  "Wykonaj backup teraz", pobranie (`/api/backups/[filename]`),
  przywrócenie z potwierdzeniem (`confirm()` + serwerowa walidacja nazwy
  pliku przeciw path traversal).

## 3. Diagnostyka

- `src/modules/diagnostics/queries.ts` + `/admin/diagnostics`: rozmiar
  bazy i katalogu mediów, liczba zadań w kolejce wg statusu, czas
  ostatniego udanego cyklu monitoringu źródeł / agentów / pogody, wersja
  aplikacji i Node.js.

## 4. Archiwizacja

- Strona artykułu (`app/(portal)/artykul/[slug]/page.tsx`) pokazuje
  odznakę "Archiwum", gdy `publishedAt` jest starszy niż rok — liczone w
  locie, bez dodatkowej kolumny w bazie. Artykuł pozostaje pod tym samym
  adresem URL.

## 5. START_BB.bat / STOP_BB.bat

- `START_BB.bat`: kontrola Node.js, utworzenie `.env.local` z
  `.env.example` jeśli brak, migracja bazy, uruchomienie `next dev` i
  workera jako procesów w tle z PID zapisanym w `data/run/*.pid`.
  Odporny na ponowne kliknięcie (sprawdza, czy proces o danym PID żyje).
- `STOP_BB.bat`: odczytuje PID, zatrzymuje drzewo procesów
  (`taskkill /T /F`), usuwa pliki PID.

## 6. Testy

- `tests/integration/backup.test.ts` — tworzenie archiwum, zawartość
  manifestu, `listBackups()`, odrzucenie path traversal w
  `backupFilePath()`, pełny cykl `restoreBackup()`.
- Istniejące testy sanityzacji HTML i walidacji uploadu (Etap VI)
  pokrywają pozostałe pozycje checklisty.
- Pełny zestaw: `npm test` — 129/129 testów przechodzi.
- `tests/e2e/smoke.spec.ts` (Playwright) — logowanie (poprawne i
  błędne), strona główna → artykuł, widok artykułu (treść + kategoria),
  wyszukiwarka. Uruchomienie: `npm run test:e2e` (wymaga jednorazowo
  `npx playwright install chromium`). Baza testowa jest migrowana i
  zasilana przez `tests/e2e/seed.ts`, uruchamiany jako pierwszy krok
  `webServer.command` w `playwright.config.ts` — sekwencyjnie przed
  `next dev`, nie jako `globalSetup` (jego kolejność względem startu
  serwera nie jest gwarantowana).
- Test e2e logowania ujawnił realny błąd: `requireSession()` próbowało
  zapisać ciasteczko sesji (`touchSession`) również przy wywołaniu z
  layoutu CMS (Server Component), co Next.js odrzuca poza Server
  Action/Route Handler. Naprawione w `src/security/session.ts` —
  `touchSession()` pomija zapis, gdy jest wywoływane w kontekście, który
  nie pozwala na modyfikację ciasteczek (licznik bezczynności odświeży
  się przy najbliższej akcji serwerowej).

## Znane ograniczenia

- Przywrócenie backupu wymaga ręcznego restartu aplikacji (zamykane jest
  połączenie SQLite procesu) — zaakceptowana konsekwencja prostoty
  rozwiązania dla lokalnego, jednoużytkownikowego narzędzia.
- Szczegółowe scenariusze przeglądarkowe (kanban, edytor wizualny, pełny
  przegląd mobile) pozostają poza zakresem — zrealizowano tylko smoke
  test szkieletu, zgodnie z planem etapu.
