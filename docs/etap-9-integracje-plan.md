# Etap IX. Integracje — plan implementacji

Status: **zakończony.** Zobacz dokument domknięcia etapu
`docs/etap-9-integracje.md`.

Odniesienie: `prompt.md` — "13. Integracje" (Facebook, Powiadomienia,
Usługi zewnętrzne), "Etap IX".

Warunek odbioru: integracje nie wykonują płatnych operacji i mają obsługę
błędów.

## Kroki

### 1. Powiadomienia w CMS (fundament)

- Schema: tabela `notifications` — typ (`nowy_artykul`/`do_zatwierdzenia`/
  `blad_agenta`/`problem_zrodla`/`limit_wykorzystania`/`problem_systemowy`),
  tytuł, treść, link (opcjonalna ścieżka w CMS), `isRead`, data.
- `src/modules/notifications/`: `createNotification`, `listNotifications`
  (nieprzeczytane najpierw), `markAsRead`, `markAllAsRead`,
  `countUnreadNotifications`.
- Źródła powiadomień (podłączone do istniejących modułów, bez zmiany ich
  zewnętrznego zachowania):
  - Reporter AI tworzy artykuł → `nowy_artykul`.
  - Redaktor AI kieruje do administratora → `do_zatwierdzenia`.
  - Błąd w `processJob` (Reporter/Redaktor) → `blad_agenta`.
  - Błąd pobrania źródła (`fetchAndStoreSource`) → `problem_zrodla`.
  - Dostawca AI osiąga dzienny limit (`recordUsage`) → `limit_wykorzystania`.
  - Nieobsłużony błąd cyklu workera → `problem_systemowy`.
- CMS: dzwonek z licznikiem w `AdminNav`, strona `/admin/notifications`
  (lista, oznaczanie jako przeczytane, link do powiązanego miejsca).

### 2. Moduł Meta (Facebook) — domyślnie wyłączony

- Schema: tabela `facebook_posts` — artykuł, treść posta (z
  `suggestedImageQuery`/`facebookPost` wygenerowanego przez Reportera w
  Etapie IV), status (`do_opublikowania`/`opublikowany_automatycznie`/
  `opublikowany_recznie`/`blad`), czy automatyczny.
- `app_settings`: `facebook_enabled` (domyślnie `false`),
  `facebook_page_id`, `facebook_access_token` (zaszyfrowany DPAPI —
  reużycie `src/security/apiKeys.ts` z Etapu IV), lista kategorii z
  dozwoloną automatyczną publikacją.
- `src/modules/facebook/`: `preparePostForArticle` (zawsze tworzy wpis
  `do_opublikowania` z gotowym tekstem do skopiowania — działa niezależnie
  od tego, czy moduł jest włączony); `publishToFacebook` (wywołanie
  oficjalnego Graph API `POST /{page-id}/feed`, **tylko** gdy
  `facebook_enabled=true` i kategoria artykułu jest na liście
  auto-publikacji; każdy błąd przechwycony, zapisany, nigdy nie crashuje
  workera) — zgodnie z "Nie wolno automatyzować logowania do interfejsu
  Facebooka ani obchodzić ograniczeń API": wyłącznie HTTPS do
  `graph.facebook.com` z tokenem podanym ręcznie przez administratora.
- CMS (`/admin/facebook`): włącznik modułu, token/page ID, lista kategorii
  z auto-publikacją, lista przygotowanych postów z przyciskiem "Kopiuj"
  i oznaczeniem "Opublikowano ręcznie".
- Worker: po zaakceptowaniu artykułu (Redaktor → `akceptacja`) automatycznie
  wywołuje `preparePostForArticle`; jeśli moduł włączony i kategoria
  dozwolona — także `publishToFacebook`.

### 3. Pozostałe integracje (przegląd, bez nowego kodu domenowego)

- **Dostawcy AI**: już zaimplementowane w Etapie IV (rejestr, limity,
  blokada płatnych operacji) — tu dodane tylko powiadomienia o
  wykorzystaniu limitu (patrz krok 1).
- **API pogodowe**: już zaimplementowane w Etapie VII (Open-Meteo,
  zachowanie ostatnich poprawnych danych przy błędzie) — bez zmian.

## Decyzje techniczne

- **Brak prawdziwego konta Facebook/Meta App Review w tym środowisku** —
  ścieżka automatycznej publikacji jest zaimplementowana i testowana z
  zamockowanym `fetch` do `graph.facebook.com`; weryfikacja z prawdziwym
  kontem pozostaje zadaniem administratora przy wdrożeniu.
- **Token dostępu szyfrowany tym samym mechanizmem co klucze AI** (DPAPI) —
  jeden, już zweryfikowany sposób bezpiecznego przechowywania sekretów w
  projekcie, zamiast budować drugi.
- **Powiadomienia wyłącznie wewnątrz CMS** (żadnych e-maili/push) —
  dosłownie zgodnie z `prompt.md`.
