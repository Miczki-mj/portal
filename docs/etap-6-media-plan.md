# Etap VI. Media i zdjęcia — plan implementacji

Status: **zakończony.** Zobacz dokument domknięcia etapu
`docs/etap-6-media.md`.

Odniesienie: `prompt.md` — "Kolejność pozyskiwania zdjęć", "Biblioteka
zdjęć", "Optymalizacja", "Wideo", "Etap VI".

Warunek odbioru: artykuł może korzystać wyłącznie z fotografii spełniającej
warunki wykorzystania.

## Kroki

1. **Schema**: tabele `media`, `media_licenses` (jedna licencja per plik —
   źródło, autor, podstawa wykorzystania/licencja, data pozyskania),
   `media_usages` (historia użycia — który artykuł, kiedy przypięto/
   odpięto). `articles.featuredMediaId` (nullable FK) — zdjęcie główne.
   Plik fizyczny w `data/media/`, w bazie tylko metadane i ścieżka
   (zgodnie z pkt 17 — "Nie należy zapisywać całych obrazów w bazie").
2. **Upload i optymalizacja** (`sharp`): przy uploadzie — zachowanie
   oryginału, generowanie WebP w kilku rozmiarach (miniatura, średni,
   pełny), limit rozmiaru wejściowego.
3. **Egzekwowanie licencji**: zapis zdjęcia bez źródła/autora/podstawy
   licencji/podpisu/opisu alternatywnego jest niemożliwy — walidacja
   Zod wymusza te pola przy uploadzie. Przypięcie zdjęcia do artykułu
   (`featuredMediaId`) jest zablokowane dla zdjęć bez kompletnych
   metadanych (sam fakt istnienia rekordu `media_licenses` to już
   gwarancja kompletności, bo pola są wymagane przy tworzeniu).
4. **Biblioteka zdjęć w CMS** (`/admin/media`): upload, lista z
   wyszukiwaniem po tytule/tagach, podgląd, metadane, historia użycia.
5. **Dopasowywanie zdjęć przez Reportera AI**: Reporter (Etap IV) ma już
   `suggestedImageQuery`; teraz szuka w istniejącej bibliotece zdjęć po
   tagach/tytule dopasowania do tego zapytania (prosta analiza tekstowa,
   nie wyszukiwanie w internecie — "Nie wolno traktować każdego zdjęcia
   znalezionego w internecie jako dostępnego do publikacji"). Gdy brak
   dopasowania, artykuł zostaje bez zdjęcia głównego — nigdy nie pobiera
   zdjęcia z sieci automatycznie. Materiały dot. konkretnych osób zawsze
   wymagają ręcznego przypięcia przez administratora (Reporter nie
   przypina zdjęć do artykułów o wysokim ryzyku).
6. **Wideo**: pole `articles.videoEmbedUrl` — walidacja do zamkniętej listy
   domen (YouTube, Vimeo, Facebook Watch), bezpieczne osadzenie (iframe z
   ograniczonym `sandbox`) na stronie artykułu.
7. **Strona artykułu**: renderuje zdjęcie główne (webp, `<picture>` z kilkoma
   rozmiarami) z wymaganym opisem alternatywnym i podpisem/źródłem; jeśli
   brak zdjęcia — layout bez niego (nigdy placeholder sugerujący istnienie
   zdjęcia, którego nie ma).

## Decyzje techniczne

- **`sharp@0.35.6`** do przetwarzania obrazów — ma prebuildy dla Windows,
  brak potrzeby kompilacji na maszynie docelowej.
- **Dopasowywanie AI ograniczone do własnej biblioteki** — zgodnie z
  zasadą "kolejność pozyskiwania zdjęć" (archiwum redakcji jest pierwsze
  w kolejności) i zakazem traktowania zdjęć z internetu jako gotowych do
  użycia. Integracja z legalnymi bankami zdjęć (pkt 4 kolejności) to
  rozszerzenie na przyszłość, nie blokuje warunku odbioru tego etapu.
