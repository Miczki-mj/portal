# Etap VIII: Reklamy i analityka — raport

## Zakres zrealizowany

**Baza danych** — `advertisers`, `campaigns`, `ads`, `ad_impressions`,
`ad_clicks`, `analytics_events` (migracja `0006_cuddly_dakota_north.sql`);
`articles` rozszerzone o `isSponsored`, `sponsorAdvertiserId`,
`sponsorCampaignId`.

**System reklamowy** (`src/modules/ads/`, `/admin/ads`) — reklamodawcy i
kampanie (CRUD, włącz/wyłącz, limit wyświetleń, terminy emisji, opcjonalne
dopasowanie do kategorii), kreacje reklamowe przypisane do jednego z
czterech miejsc (`baner`, `boks`, `miedzy_artykulami`, `w_artykule`),
obraz kreacji pochodzi z biblioteki mediów (Etap VI — ten sam mechanizm
licencji/WebP). `selectAdForPlacement` wybiera tylko aktywną kampanię w
oknie dat i poniżej limitu wyświetleń, preferując dopasowanie do kategorii
artykułu; wyświetlenie zapisywane po stronie serwera przy renderowaniu
(`AdSlot`), klik — przez trasę przekierowującą `/api/ads/click/[adId]`
(loguje tylko `adId` + czas, zero danych osobowych). Raport kampanii
(wyświetlenia/kliknięcia/CTR) w `/admin/ads` i na pulpicie analityki.

**Artykuły sponsorowane** — `setArticleSponsorship` zawsze wiąże
`isSponsored=true` z konkretnym reklamodawcą (nigdy stanu "sponsorowany,
ale nie wiadomo przez kogo"); panel w edycji artykułu
(`SponsorshipPanel.tsx`); jednoznaczna etykieta "Artykuł sponsorowany — X"
widoczna na stronie publicznej.

**AdSense** (`src/modules/ads/adsense.ts`) — domyślnie wyłączony moduł;
`getAdsenseConfig` zwraca `enabled=true` tylko gdy administrator **i**
włączył ustawienie **i** podał publisher ID — skrypt Google
(`AdsenseScript.tsx`) nigdy się nie wczytuje bez obu warunków.

**Lokalna analityka** (`src/modules/analytics/`, `/admin/analytics`) —
własny system bez zewnętrznego trackingu: `recordPageView` (artykuł +
kategoria + domena źródła ruchu z nagłówka `Referer`, nigdy pełny URL),
`recordReadTime` (lekki beacon `navigator.sendBeacon` przy opuszczeniu
strony artykułu, filtrujący wizyty krótsze niż 2s). Pulpit agreguje:
popularność artykułów, skuteczność kategorii, źródła ruchu, wyniki reklam,
efektywność agentów AI (reużycie `agent_runs` z Etapu IV — wskaźnik
sukcesu i średni czas trwania).

**Prywatność** — anonimowy `sessionId` generowany przez middleware
(ciasteczko `bb_session_id`, 30 minut, `httpOnly`), nigdy wiązany z
kontem; żadnych adresów IP czy pełnych URL referrerów w bazie — wyłącznie
zagregowane liczby i domeny.

## Decyzje techniczne

- **Middleware bez `node:crypto`** — Next.js uruchamia middleware w Edge
  Runtime, który nie wspiera modułów Node; naprawione przez globalne
  `crypto.randomUUID()` (Web Crypto API, dostępne w Edge).
- **Wyświetlenie reklamy liczone po stronie serwera** przy renderowaniu
  slotu, nie przez JS — mniej trackingu klienckiego niż typowy ad-tech.
- **Brak pełnego identyfikatora sesji w `localStorage`** — zgodnie z
  "ograniczyć zbieranie danych osobowych" i "wskaźniki będą miały
  charakter przybliżony" z `prompt.md`.
- **Obrazy kreacji z biblioteki mediów** — brak drugiego systemu
  przechowywania plików reklamowych.

## Testy

111/111 testów przechodzi (`npm test`), w tym nowe:
- integracyjne: system reklamowy (wybór aktywnej reklamy w oknie dat,
  odrzucenie wygasłej kampanii, respektowanie limitu wyświetleń, zapis
  kliknięcia), analityka (popularność artykułów i unikalne sesje, średni
  czas czytania, efektywność agentów AI), sponsoring artykułów (zawsze z
  reklamodawcą, czyszczenie przy usunięciu oznaczenia) i AdSense (wyłączony
  domyślnie, nie włącza się bez publisher ID).
- przy tej okazji naprawiono też drobny wyciek testowy z Etapu V
  (`tests/unit/similarity.test.ts` nie czyściło swojego pliku bazy).

`npm run build` (wszystkie nowe trasy obecne, w tym `/api/ads/click/[adId]`,
`/api/analytics/read-time`), `tsc --noEmit`, `eslint app src worker tests`
— bez błędów. `npm run worker` i `npm run dev` zweryfikowane manualnie —
strona główna i chronione trasy CMS odpowiadają poprawnie (200/307).

## Warunek odbioru (zgodnie z prompt.md, Etap VIII)

> Administrator może zarządzać kampaniami i analizować ich wyniki.

Potwierdzone: `/admin/ads` pozwala tworzyć/włączać/wyłączać kampanie i
kreacje z limitami i terminami emisji, a raport (wyświetlenia/kliknięcia/
CTR) oraz pulpit `/admin/analytics` dają pełny wgląd w wyniki — bez
opuszczania CMS.

## Znane ograniczenia / do dalszych etapów

- Brak archiwizacji starych `analytics_events` — przy bardzo długim
  działaniu tabela będzie rosła bez ograniczeń; archiwizacja/backup to
  Etap X.
- Dopasowanie reklam do kategorii jest jedyną formą targetowania
  (zgodnie ze specyfikacją — "bez profilowania czytelników"); brak
  targetowania geograficznego/czasowego poza terminami emisji kampanii.
- AdSense nie został przetestowany z prawdziwym kontem Google (brak
  takiego konta w tym środowisku) — zweryfikowana jest tylko logika
  blokady/odblokowania, nie faktyczne wyświetlanie reklam Google.
