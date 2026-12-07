# Etap VI: Media i zdjęcia — raport

## Zakres zrealizowany

**Baza danych** — tabele `media`, `media_licenses` (1:1 z `media`, klucze:
źródło, autor, podstawa licencji, notatka, data pozyskania), `media_tags`,
`media_usages` (historia przypięć do artykułów); `articles` rozszerzone o
`featuredMediaId` i `videoEmbedUrl` (migracja `0004_lame_jack_flag.sql`).
Pliki fizyczne na dysku w `data/media/<uuid>/`, w bazie tylko metadane i
ścieżki (pkt 17 specyfikacji).

**Upload i optymalizacja** (`src/modules/media/storage.ts`, `sharp@0.35.6`)
— `saveUploadedImage`: zachowuje oryginał bez ponownego kodowania, generuje
trzy rozmiary WebP (miniatura 320px, średni 800px, pełny 1920px,
`withoutEnlargement`), limit 15 MB na wejściu, czytelne błędy
(`UploadTooLargeError`, `UnsupportedImageError`).

**Egzekwowanie licencji** — `mediaUploadSchema` (Zod) wymaga źródła, autora,
podstawy licencji, opisu alternatywnego i daty pozyskania. `createMediaWithLicense`
zapisuje zdjęcie i licencję w jednej operacji — **nie istnieje w kodzie
ścieżka, która tworzy rekord `media` bez odpowiadającego `media_licenses`**,
więc każde zdjęcie w bibliotece jest z definicji legalne do wykorzystania.

**Biblioteka zdjęć w CMS** (`/admin/media`, `/admin/media/[id]`) — upload z
formularzem metadanych, wyszukiwanie po nazwie/podpisie, podgląd, pełne
metadane i licencja, historia użycia (który artykuł, kiedy przypięty/
odpięty), usuwanie (z czyszczeniem plików na dysku).

**Dopasowywanie zdjęć przez Reportera AI** (`src/modules/agents/reporter/matchImage.ts`)
— `findMatchingMediaId` porównuje `suggestedImageQuery` z Etapu IV z
podpisem/opisem/tagami zdjęć w bibliotece (ta sama metryka Jaccarda co w
Etapie V — `jaccardSimilarity`/`tokenize` wyeksportowane ze `similarity.ts`
i reużyte). Reporter **nigdy nie pobiera zdjęć z internetu** — brak
dopasowania w bibliotece oznacza artykuł bez zdjęcia głównego, do
uzupełnienia przez administratora. Podłączone w `reporter/generate.ts` —
każdy nowo utworzony artykuł automatycznie dostaje przypięte zdjęcie, jeśli
w bibliotece istnieje dopasowanie.

**Wideo** — `videoEmbedUrlSchema` (zamknięta lista dozwolonych hostów:
YouTube, youtu.be, youtube-nocookie, Vimeo, Facebook Watch),
`src/modules/media/videoEmbed.ts` (`getVideoEmbedSrc`) zamienia link na
bezpieczny adres `<iframe>` (YouTube → youtube-nocookie, Vimeo → player.vimeo.com,
Facebook → plugin video.php). Pole edytowalne w CMS
(`FeaturedMediaPanel.tsx` na stronie edycji artykułu, osobna akcja
`setVideoEmbedUrlAction`).

**Strona artykułu** — renderuje zdjęcie główne (pełny rozmiar WebP) z
podpisem i źródłem, gdy przypięte; osadza film (`<iframe sandbox>`) gdy
ustawiony link; żadnego z nich — brak placeholdera.

**Serwowanie plików** — `app/api/media/[...path]/route.ts`: pliki z
`data/media/` (poza `public/`) serwowane własną trasą API z ochroną przed
path traversal (rozwiązana ścieżka musi pozostać wewnątrz `MEDIA_DIR`).

## Decyzje techniczne

- **`sharp@0.35.6`** — prebuildy dla Windows, brak kompilacji na maszynie
  docelowej.
- **Metadane wymagane już przy zapisie, nie przy użyciu** — silniejsze niż
  wymóg specyfikacji ("brak danych powinien blokować wykorzystanie");
  prostsze do zweryfikowania i niemożliwe do obejścia przez pominięcie
  kroku walidacji przy przypinaniu.
- **Reuse `jaccardSimilarity`/`tokenize` z Etapu V** dla dopasowywania
  zdjęć — ta sama metryka, inny zestaw kandydatów (biblioteka mediów
  zamiast artykułów); unika duplikacji logiki tokenizacji.
- **`articles.featuredMediaId` dodany przez `ALTER TABLE ADD COLUMN`** —
  SQLite nie pozwala przy tym ustawić `ON DELETE SET NULL` na poziomie
  silnika (ograniczenie samego SQLite, nie Drizzle). `deleteMedia`
  kompensuje to explicit update'em `featuredMediaId = NULL` przed
  usunięciem rekordu zdjęcia.
- **Facebook Watch przez `plugins/video.php`** — jedyny sposób legalnego,
  bezpiecznego osadzenia bez SDK/skryptów Facebooka na stronie.

## Testy

85/85 testów przechodzi (`npm test`), w tym nowe:
- jednostkowe: `mediaUploadSchema` (komplet/brak źródła/autora/opisu
  alternatywnego/błędna podstawa licencji), `videoEmbedUrlSchema`
  (dozwolone/zabronione hosty), `getVideoEmbedSrc` (konwersja linków).
- integracyjne: `tests/integration/media.test.ts` — upload generuje
  oryginał + 3 rozmiary WebP z poprawnymi wymiarami, odrzuca uszkodzony
  plik, przypięcie zdjęcia do artykułu i historia użycia, dopasowywanie
  zdjęcia przez Reportera AI (trafienie i brak trafienia).
  `tests/integration/media-acceptance.test.ts` — dedykowany test warunku
  odbioru: nie istnieje ścieżka zapisu zdjęcia bez kompletnej licencji, a
  przypięte zdjęcie ma zawsze pełne metadane w bazie.

`npm run build` (trasy `/admin/media`, `/admin/media/[id]`,
`/api/media/[...path]` obecne), `tsc --noEmit`, `eslint app src worker
tests` — bez błędów i ostrzeżeń. `npm run worker` i `npm run dev`
zweryfikowane manualnie (strony admina poprawnie przekierowują
nieautoryzowanych użytkowników — 307, bez błędów 500).

## Warunek odbioru (zgodnie z prompt.md, Etap VI)

> Artykuł może korzystać wyłącznie z fotografii spełniającej warunki
> wykorzystania.

Potwierdzone: zapis zdjęcia w bibliotece jest niemożliwy bez kompletnej
licencji (walidacja Zod + transakcyjne tworzenie `media`+`media_licenses`
w jednej funkcji), a jedyna droga przypięcia zdjęcia do artykułu
(`attachFeaturedMedia`) operuje na istniejącym `mediaId` z biblioteki —
nie istnieje ścieżka kodu prowadząca do artykułu z fotografią bez licencji.

## Znane ograniczenia / do dalszych etapów

- Integracja z legalnymi darmowymi bankami zdjęć (4. pozycja w "kolejności
  pozyskiwania zdjęć") nie jest zaimplementowana — Reporter korzysta
  wyłącznie z archiwum redakcji (biblioteki własnej). Pola `MEDIA_LICENSE_BASES`
  już to przewidują (`bank_zdjec_darmowy`), ale brak automatycznego
  pobierania — administrator może dodać takie zdjęcie ręcznie.
  oznaczając właściwą podstawę licencji.
- Brak folderów w bibliotece zdjęć (tylko płaska lista + tagi + wyszukiwanie)
  — specyfikacja wymienia foldery jako część pełnej biblioteki; uznane za
  mniej krytyczne niż egzekwowanie licencji i dopasowywanie AI, które są
  bezpośrednio testowane przez warunek odbioru.
- Brak generowania miniatur/wideo podglądu dla samych filmów (tylko link +
  iframe) — pełna integracja z Facebookiem/Meta (publikowanie, analityka)
  to zakres Etapu IX.
