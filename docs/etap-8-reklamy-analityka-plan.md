# Etap VIII. Reklamy i analityka — plan implementacji

Status: **zakończony.** Zobacz dokument domknięcia etapu
`docs/etap-8-reklamy-analityka.md`.

Odniesienie: `prompt.md` — "12. System reklamowy", "19. Analityka".

Warunek odbioru: administrator może zarządzać kampaniami i analizować ich
wyniki.

## Kroki

### 1. Schema

- `advertisers` — nazwa, dane kontaktowe (e-mail/telefon), notatki.
- `campaigns` — reklamodawca, nazwa, data startu/końca, aktywność, limit
  wyświetleń, opcjonalne dopasowanie do kategorii (bez profilowania
  czytelnika — dopasowanie do tematyki treści, nie do osoby).
- `ads` — kreacja: kampania, typ miejsca (`baner`/`boks`/`miedzy_artykulami`/
  `w_artykule`), obraz (z biblioteki mediów — reużycie Etapu VI), link
  docelowy, aktywność.
- `ad_impressions`, `ad_clicks` — log wyświetleń/kliknięć (tylko
  `adId` + czas, zero danych osobowych).
- `analytics_events` — własny lokalny system analityczny: typ zdarzenia
  (`page_view`/`read_time`/`ad_impression`/`ad_click`), powiązany
  artykuł/kategoria/reklama, wartość (np. czas czytania w sekundach),
  anonimowy `sessionId` (losowy, krótkotrwały, nigdy nie zapisywany przy
  koncie/profilu), źródło ruchu (tylko domena z `Referer`, nigdy pełny URL).
- `articles` rozszerzone o `isSponsored`, `sponsorAdvertiserId`,
  `sponsorCampaignId` — artykuł sponsorowany musi mieć jawne oznaczenie.

### 2. System reklamowy

- CMS (`/admin/ads`): reklamodawcy (CRUD), kampanie (CRUD, włącz/wyłącz,
  limit wyświetleń, terminy emisji), kreacje reklamowe (przypisanie do
  miejsca, obraz z biblioteki, link), raport kampanii (wyświetlenia/
  kliknięcia/CTR).
- Wybór reklamy do wyświetlenia (`src/modules/ads/selection.ts`):
  tylko aktywne kampanie w oknie dat, poniżej limitu wyświetleń,
  dopasowane do kategorii artykułu gdy ustawione (inaczej ogólne).
  Wyświetlenie = wpis w `ad_impressions`, bez identyfikacji czytelnika.
- Kliknięcie: trasa przekierowująca `/api/ads/click/[adId]` — zapisuje
  klik, przekierowuje (302) na `targetUrl`.
- Artykuły sponsorowane: panel w edycji artykułu (reklamodawca + kampania
  + wymagana etykieta "Artykuł sponsorowany"), widoczne jednoznacznie na
  stronie artykułu.
- AdSense: domyślnie wyłączony moduł (`app_settings` klucz
  `adsense_enabled` + `adsense_publisher_id`), włączany tylko ręcznie
  przez administratora w CMS; bez konta/zgody Google skrypt się nie
  wczytuje.

### 3. Analityka

- `src/modules/analytics/`: `recordPageView` (artykuł + kategoria + źródło
  ruchu z nagłówka `Referer`, tylko domena), `recordReadTime` (czas na
  stronie, zgłaszany przez lekki beacon przy opuszczeniu strony),
  `recordAdImpression`/`recordAdClick`.
- CMS (`/admin/analytics`): popularność artykułów, skuteczność kategorii,
  źródła ruchu, wyniki reklam/kampanii, efektywność agentów AI (reużycie
  `agent_runs` z Etapu IV — wskaźnik sukcesu i średni czas).
- Prywatność: `sessionId` losowy, przechowywany tylko w ciasteczku
  sesyjnym (bez wiązania z kontem), żadnych adresów IP czy pełnych URL
  referrerów w bazie — wyłącznie zagregowane liczby.

## Decyzje techniczne

- **Wyświetlenie reklamy liczone po stronie serwera przy renderowaniu
  slotu** (nie przez JS), żeby uniknąć dodatkowego trackingu klienckiego
  poza tym, co jest konieczne dla czasu czytania.
- **Obrazy kreacji reklamowych z biblioteki mediów (Etap VI)** — ten sam
  mechanizm licencji/WebP, zamiast budować drugi system przechowywania
  plików.
- **Brak pełnego identyfikowania sesji (np. przez trwałe `localStorage`
  ID)** — zgodnie z "ograniczyć zbieranie danych osobowych" i "wskaźniki
  będą miały charakter przybliżony" z `prompt.md`.
