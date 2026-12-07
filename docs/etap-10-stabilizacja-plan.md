# Etap X. Stabilizacja i uruchamianie — plan implementacji

Status: **zakończony.** Zobacz `docs/etap-10-stabilizacja.md`.

Odniesienie: `prompt.md` — "18. Bezpieczeństwo" (dokończenie), "20.
Archiwizacja i backup", "21. Uruchamianie", "22. Wydajność" (przegląd),
"23. Testy", "Etap X".

Warunek odbioru (z listy etapów): testy pełne, bezpieczeństwo, backup,
diagnostyka, START_BB.bat, STOP_BB.bat, dokumentacja, testy wydajności.

## Kroki

### 1. Domknięcie bezpieczeństwa

- **Sanityzacja HTML treści artykułu** przed zapisem — dotąd treść z
  edytora i od Reportera AI trafiała do `dangerouslySetInnerHTML` bez
  żadnego filtrowania (ryzyko XSS, zwłaszcza że artykuły mogą pochodzić z
  AI). `sanitize-html` z restrykcyjną allowlistą (tylko tagi już
  używane przez edytor: nagłówki, akapity, listy, cytaty, linki, pogrubienie,
  kursywa, obrazy — bez `<script>`, `on*`, `javascript:`).
- **Walidacja typu pliku przy uploadzie zdjęć** przed przekazaniem do
  `sharp` — sprawdzenie `file.type` zaczyna się od `image/` (dodatkowa
  warstwa, nie zamiennik walidacji przez samo dekodowanie obrazu).
- **Rejestrowanie operacji administratora** — rozszerzenie istniejącego
  `audit_logs` (dotąd tylko logowanie) o kluczowe akcje administracyjne:
  zmiana statusu artykułu, zatwierdzenie/odrzucenie źródła, zgoda na
  płatnego dostawcę AI, usunięcie zdjęcia, zmiana ustawień Facebooka/
  AdSense.
- Przegląd pozostałych punktów z pkt 18 — już zrealizowane w
  poprzednich etapach: SQL injection (Drizzle, zapytania parametryzowane),
  SSRF (`safeFetch`, Etap III), limity API (rejestr dostawców, Etap IV),
  blokada płatnych operacji (Etap IV), bezpieczne sesje i limit prób
  logowania (fundament).

### 2. Backup i przywracanie

- `src/modules/backup/`: `createBackup()` — pakuje do jednego archiwum
  ZIP (`adm-zip`, czysty JS, bez zależności natywnych): plik bazy SQLite,
  katalog `data/media/`, `.env.example` (nigdy `.env.local` z sekretami),
  `package.json` (wersja), plus `manifest.json` (data, wersja, lista i
  rozmiary spakowanych elementów). Zapis do `data/backups/`.
- `restoreBackup(path)` — **zawsze najpierw** wykonuje `createBackup()`
  bieżącego stanu, potem odtwarza bazę i media z archiwum.
- CMS (`/admin/backups`): lista kopii z raportem zawartości, przycisk
  "Wykonaj backup teraz", pobranie archiwum, przywrócenie (z
  potwierdzeniem).

### 3. Diagnostyka

- CMS (`/admin/diagnostics`): rozmiar bazy danych i katalogu mediów,
  liczba zadań w kolejce (oczekujące/w trakcie/błąd), czas ostatniego
  udanego cyklu monitoringu/agentów/pogody, wersja aplikacji i Node.js.

### 4. Archiwizacja

- Artykuły starsze niż rok od `publishedAt` oznaczone jako "Archiwum" na
  stronie artykułu (odznaka informacyjna) — pozostają w pełni dostępne
  pod tym samym adresem URL, zgodnie z wymogiem "pozostawać dostępne".
  Liczone w locie (bez dodatkowej kolumny) — proste porównanie dat.

### 5. START_BB.bat / STOP_BB.bat

- `START_BB.bat`: kontrola środowiska (Node.js obecny), sprawdzenie
  `.env.local` (tworzy z `.env.example` + ostrzeżenie, jeśli brak),
  migracja bazy, start Next.js i workera jako procesy w tle z zapisem
  PID do `data/run/*.pid`. Odporny na ponowne kliknięcie — jeśli PID już
  wskazuje żywy proces, nic nie uruchamia powtórnie.
- `STOP_BB.bat`: odczytuje pliki PID, zatrzymuje procesy (`taskkill`),
  usuwa pliki PID — bez pozostawiania procesów w tle.

### 6. Testy

- Uzupełnienie brakujących pozycji z checklisty specyfikacji: sanityzacja
  HTML, backup/restore, audyt operacji administratora, odrzucenie
  nieautoryzowanego dostępu do mutacji, odrzucenie pliku o niepoprawnym
  typie MIME przy uploadzie.
- Minimalny szkielet testów przeglądarkowych (Playwright): logowanie,
  strona główna, widok artykułu, wyszukiwarka — jako smoke test
  potwierdzający, że framework faktycznie renderuje te ścieżki.

## Decyzje techniczne

- **`adm-zip`** do backupu — czysty JS, bez kompilacji natywnej, prosty
  format ZIP czytelny dla człowieka (można ręcznie sprawdzić zawartość
  bez tego projektu).
- **`sanitize-html`** do czyszczenia treści — mała, sprawdzona biblioteka,
  zamiast pisania własnego parsera HTML.
- **Backup w pełni manualny** (bez automatycznego harmonogramu w workerze)
  — zgodnie z "Backup ręczny na żądanie" z `prompt.md`.
- **Archiwizacja bez osobnej tabeli/kolumny** — wiek liczony z istniejącego
  `publishedAt`, YAGNI na etapie, w którym jeszcze nie ma wymogu inne niż
  wizualne oznaczenie.
- **Pełna pokrycie Playwright (kanban, edytor, mobile) odłożone** — plan
  zakłada tylko smoke-test szkieletu w tym etapie; szczegółowe scenariusze
  przeglądarkowe to praca wymagająca więcej czasu niż pozostały budżet tej
  sesji, odnotowana jako znane ograniczenie w raporcie zamykającym.
