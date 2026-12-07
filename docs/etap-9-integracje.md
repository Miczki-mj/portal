# Etap IX: Integracje — raport

## Zakres zrealizowany

**Powiadomienia w CMS** (`src/modules/notifications/`, migracja
`0007_slippery_groot.sql`) — tabela `notifications` z sześcioma typami ze
specyfikacji (`nowy_artykul`, `do_zatwierdzenia`, `blad_agenta`,
`problem_zrodla`, `limit_wykorzystania`, `problem_systemowy`).
Podłączone do istniejących modułów bez zmiany ich zachowania:
- Reporter AI (`generate.ts`) → `nowy_artykul` po utworzeniu artykułu.
- Redaktor AI (`review.ts`) → `do_zatwierdzenia` przy obu ścieżkach
  prowadzących do administratora (wysokie ryzyko i sprzeczne informacje).
- `processJob.ts` Reportera i Redaktora → `blad_agenta`, ale tylko gdy
  zadanie **wyczerpało** wszystkie próby (`failJob` zwraca teraz `boolean`
  — czy zadanie trafiło do statusu `blad`), nie przy każdej przejściowej
  nieudanej próbie.
- `fetchAndStoreSource` → `problem_zrodla` od trzeciego błędu pod rząd
  (żeby nie zalewać administratora alertami o jednorazowych
  niedostępnościach).
- `recordUsage` w rejestrze dostawców AI → `limit_wykorzystania` w
  momencie przekroczenia dziennego limitu (jednorazowo, przy przejściu
  progu).
- `worker/index.ts` (każdy cykl) i `worker/weatherCycle.ts` →
  `problem_systemowy` przy nieobsłużonym błędzie.
- CMS: dzwonek z licznikiem nieprzeczytanych w `AdminNav`,
  `/admin/notifications` (lista, oznaczanie jako przeczytane/wszystkie
  przeczytane, link do powiązanego miejsca).

**Moduł Meta / Facebook** (`src/modules/facebook/`, `src/providers/facebook.ts`,
tabela `facebook_posts`) — **domyślnie wyłączony**
(`app_settings.facebook_enabled = false`). `preparePostForArticle`
działa zawsze, niezależnie od włączenia modułu — po akceptacji artykułu
przez Redaktora (ścieżka niskiego ryzyka) tworzy gotowy post (z pola
`articles.facebookPostDraft`, wygenerowanego przez Reportera AI w Etapie
IV) ze statusem `do_opublikowania`, widoczny w `/admin/facebook` z
przyciskiem "Kopiuj". `maybeAutoPublishToFacebook` publikuje automatycznie
**tylko** gdy moduł jest włączony, administrator skonfigurował Page ID i
token (szyfrowany DPAPI — reużycie `src/security/apiKeys.ts`), i kategoria
artykułu jest na wyraźnie dozwolonej liście — wyłącznie przez oficjalne
Graph API (`POST /{page-id}/feed`), nigdy przez automatyzację logowania do
interfejsu Facebooka. Każdy błąd Graph API jest przechwycony, zapisany w
`facebook_posts.errorMessage` (status `blad`) i zgłoszony jako
powiadomienie — nigdy nie przerywa workera.

**Pozostałe integracje** (dostawcy AI — Etap IV, API pogodowe — Etap VII)
— bez zmian w logice domenowej; dodano tylko powiadomienia o limitach i
błędach jako część tego etapu.

## Decyzje techniczne

- **`failJob` zwraca teraz `boolean`** (wcześniej `void`) — sygnalizuje,
  czy zadanie ostatecznie wyczerpało próby, żeby powiadomienie o błędzie
  agenta trafiało do administratora raz, przy ostatecznej porażce, nie
  przy każdym ponowieniu z backoffem.
- **Token Facebooka szyfrowany tym samym mechanizmem co klucze AI**
  (`storeProviderKey`/`decryptProviderKey` z Etapu IV) — jeden
  zweryfikowany sposób przechowywania sekretów w projekcie.
- **Treść posta FB generowana przez Reportera AI, przechowywana na
  artykule** (`articles.facebookPostDraft`) — Etap IV już produkował to
  pole w szkicu, ale nigdzie go nie zapisywał; teraz jest trwałe i
  dostępne dla tego modułu bez ponownego wywoływania AI.
- **Brak prawdziwego konta Facebook/Meta App Review w tym środowisku** —
  ścieżka automatycznej publikacji przetestowana z zamockowanym `fetch`
  do `graph.facebook.com`; weryfikacja z prawdziwym kontem to zadanie
  administratora przy wdrożeniu.

## Testy

120/120 testów przechodzi (`npm test`), w tym nowe:
- integracyjne: powiadomienia (tworzenie, liczenie nieprzeczytanych,
  oznaczanie jako przeczytane — pojedynczo i wszystkie), moduł Facebook
  (wyłączony domyślnie, przygotowanie posta niezależnie od stanu modułu,
  brak posta gdy artykuł go nie wygenerował, brak auto-publikacji gdy
  moduł wyłączony, auto-publikacja tylko dla dozwolonej kategorii z
  włączonym modułem, błąd Graph API przechwycony i zapisany bez wyjątku).

`npm run build` (trasy `/admin/notifications`, `/admin/facebook`
obecne), `tsc --noEmit`, `eslint app src worker tests` — bez błędów.
`npm run worker` i `npm run dev` zweryfikowane manualnie.

## Warunek odbioru (zgodnie z prompt.md, Etap IX)

> Integracje nie wykonują płatnych operacji i mają obsługę błędów.

Potwierdzone: Graph API Facebooka (publikacja na stronie) jest bezpłatne
w ramach standardowych uprawnień strony; każda integracja (Facebook,
pogoda, dostawcy AI) ma przechwytywanie błędów, które nigdy nie crashuje
workera, i zgłasza problem do administratora przez system powiadomień
zamiast krzyczeć do logów w ciszy.

## Znane ograniczenia / do dalszych etapów

- Brak realnej weryfikacji z kontem Facebook Developer — logika jest
  gotowa i przetestowana, ale nigdy nie uderzyła w prawdziwe Graph API.
- Powiadomienia nie mają jeszcze mechanizmu archiwizacji/czyszczenia
  starych wpisów — przy długim działaniu tabela `notifications` będzie
  rosła; archiwizacja to zakres Etapu X.
- `problem_systemowy` z cyklu pogody/workera może powtarzać się przy
  długotrwałej awarii (raz na cykl) — brak deduplikacji powiadomień o tym
  samym, wciąż trwającym problemie.
