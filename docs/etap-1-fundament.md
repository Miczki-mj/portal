# Etap I: Fundament projektu — raport

## Zakres zrealizowany

- Next.js 16 (App Router) + TypeScript, Tailwind CSS.
- SQLite poprzez `better-sqlite3` + Drizzle ORM, tryb WAL, `foreign_keys = ON`.
- Migracje Drizzle Kit (`drizzle.config.ts`, `src/database/migrations/`).
- Schemat bazy na tym etapie: `users`, `sessions`, `app_settings`, `audit_logs`
  (pozostałe tabele z pkt 17 specyfikacji zostaną dodane w etapach, które ich
  faktycznie potrzebują — zgodnie z zasadą "nie twórz niepotrzebnych modułów").
- Struktura katalogów modułowych zgodna z sekcją 16 specyfikacji.
- Logowanie administratora:
  - Hasło haszowane argon2id (`src/security/password.ts`).
  - Blokada konta na 15 minut po 5 nieudanych próbach (`src/security/auth.ts`).
  - Sesje `iron-session`, httpOnly, sameSite=lax, auto-wylogowanie po
    30 min bezczynności (konfigurowalne przez `SESSION_IDLE_TIMEOUT_MINUTES`).
  - Middleware (`middleware.ts`) blokuje dostęp do `/admin/*` bez ciasteczka sesji.
  - Dziennik audytu logowań (`audit_logs`).
- Walidacja danych wejściowych formularza logowania przez Zod.
- Wymuszenie `HOST=127.0.0.1` na poziomie `src/config/env.ts` (rzuca błąd przy
  próbie innej wartości) oraz w skryptach `dev`/`start` (`next dev -H 127.0.0.1`).

## Decyzje techniczne

- **Cache Components (Next.js 16) wyłączone** w `next.config.ts`. Ta
  eksperymentalna funkcja wymagałaby oznaczania każdej strony z dostępem do
  `cookies()` i wprowadzała niepotrzebną złożoność na tym etapie; klasyczny
  model renderowania jest wystarczający i prostszy w utrzymaniu.
- **tsx + `node --env-file`** do uruchamiania skryptów CLI (migracje, seed
  administratora) z aliasami ścieżek `@/*` — bez dodawania pełnego `ts-node`
  ani `dotenv` jako zależności.
- **Brak plików `START_BB.bat` / `STOP_BB.bat` na tym etapie** — należą do
  Etapu X (Stabilizacja i uruchamianie), gdzie worker i pełny cykl życia
  procesów będą już zdefiniowane. Na tym etapie uruchomienie odbywa się przez
  `npm run dev`.

## Testy

- `tests/unit/password.test.ts` — hashowanie i weryfikacja hasła.
- `tests/unit/validation.test.ts` — walidacja formularza logowania.
- `tests/integration/auth.test.ts` — pełny przepływ `attemptLogin` na
  prawdziwej bazie SQLite: logowanie poprawne, nieudane, blokada konta po
  5 próbach.

Wynik: `npm test` → 9/9 testów przechodzi.

## Weryfikacja ręczna

- `npm run build` — kompiluje się bez błędów (jedno nieszkodliwe ostrzeżenie
  Turbopack o trasowaniu plików, nieistotne dla lokalnego wdrożenia bez
  trybu `standalone`).
- `npm run dev` — serwer wystawiony na `127.0.0.1:3000`; `/admin` bez sesji
  przekierowuje (307) na `/admin/login`; `/admin/login` zwraca 200.

## Znane ograniczenia / do dalszych etapów

- Brak jeszcze modułów CMS (kolejka Kanban, edytor) — Etap II.
- Brak workera, monitoringu źródeł, agentów AI — Etapy III–IV.
- Pliki startowe BAT, diagnostyka i backup — Etap X.

## Warunek odbioru (zgodnie z promptem 1)

> Aplikacja uruchamia się lokalnie i zapisuje dane w SQLite.

Potwierdzone: konto administratora zapisane w `data/database/*.sqlite`,
logowanie weryfikowane względem tych danych, sesja i audyt zapisywane w bazie.
