# Etap II: Portal i CMS — raport

## Zakres zrealizowany

**Baza danych** — dodano tabele: `categories`, `tags`, `article_tags`, `articles`,
`article_versions` (migracja `0001_known_the_stranger.sql`). Pole
`articles.is_test_data` oznacza materiały demonstracyjne — widoczne jako
etykieta "TESTOWE"/"MATERIAŁ TESTOWY" w CMS i na portalu.

**Portal publiczny** (`app/(portal)/`):
- Strona główna z materiałem wyróżnionym i listą najnowszych (`force-dynamic`,
  dane zawsze aktualne — patrz "Decyzje techniczne").
- Strona kategorii (`/kategoria/[slug]`).
- Strona artykułu (`/artykul/[slug]`) z meta SEO, licznikiem odsłon,
  artykułami powiązanymi, oznaczeniem aktualizacji.
- Wyszukiwarka (`/szukaj`) po tytule i treści.
- Responsywny layout z nawigacją kategorii.

**CMS** (`app/admin/(dashboard)/`):
- Pulpit z liczbą artykułów w każdym statusie.
- Kolejka redakcyjna — widok Kanban z 8 kolumnami statusów (pkt 7 specyfikacji),
  zmiana statusu z poziomu karty.
- Edytor artykułu (Tiptap): nagłówki, pogrubienie, kursywa, listy, cytaty.
- Formularz: tytuł, lead, treść, slug (auto-generowany z tytułu, edytowalny),
  kategoria, tagi, autorstwo (4 dozwolone oznaczenia z pkt 5), sekcja SEO
  (tytuł SEO, meta description, słowa kluczowe), data zdarzenia.
- Historia wersji: każdy zapis tworzy wpis w `article_versions`; możliwość
  przywrócenia poprzedniej wersji z potwierdzeniem.
- Minimalne zarządzanie kategoriami (lista + dodawanie) — pełny moduł
  kategorii/tagów z edycją/usuwaniem zostanie rozbudowany, gdy będzie
  potrzebny (np. przy pracach AI nad przypisywaniem kategorii).

**Dane demonstracyjne** — `npm run db:seed-demo` tworzy 14 kategorii z pkt 2
specyfikacji oraz 3 artykuły oznaczone `isTestData = true`, jawnie opisane
jako testowe w interfejsie (zgodnie z pkt 26.12: nie publikujemy testowych
artykułów jako rzeczywistych — oznaczenie jest widoczne dla czytelnika).

## Decyzje techniczne

- **Brak automatyzacji AI** — zgodnie z promptem, kategorię i status artykułu
  ustawia wyłącznie administrator przez formularz.
- **Strona główna wymuszona jako `force-dynamic`** — Next.js domyślnie
  prerenderowałby `/` statycznie przy braku parametrów dynamicznych, co
  zamroziłoby listę artykułów na czas builda. Dla CMS-driven portalu dane
  muszą być odczytywane przy każdym żądaniu.
- **Sortowanie historii wersji po `id`, nie po `created_at`** — SQLite
  `current_timestamp` ma rozdzielczość sekundową; dwa zapisy w tej samej
  sekundzie dawały niejednoznaczną kolejność. Wykryte przez test
  integracyjny przywracania wersji (patrz "Błędy znalezione i naprawione").
- **Treść artykułu renderowana przez `dangerouslySetInnerHTML` bez sanityzacji
  HTML** — treść pochodzi wyłącznie od zalogowanego administratora (jedyne
  konto, pkt 18), nie od użytkowników publicznych, więc nie jest to w tym
  etapie granica bezpieczeństwa wymagająca sanityzacji. Gdy w Etapie IV
  pojawi się treść generowana przez AI, warto rozważyć sanityzację (np.
  DOMPurify) jako dodatkową warstwę ochronną — odnotowane jako zadanie na
  przyszłość, nie zrobione teraz.
- **Kategorie i tagi — tylko minimalny moduł** — pełne zarządzanie (edycja,
  usuwanie, reorganizacja) odłożone do etapu, w którym będzie realnie
  potrzebne, zgodnie z zasadą "nie twórz niepotrzebnych modułów".

## Błędy znalezione i naprawione (przez testy, przed raportem)

1. **`slugify` gubił polskie "ł"/"Ł"** — `String.prototype.normalize("NFD")`
   nie rozkłada tej litery (to osobny znak Unicode, nie litera ze znakiem
   diakrytycznym), więc trafiała do filtra usuwającego niedozwolone znaki i
   znikała całkowicie (np. "stało" → "stao"). Naprawione przez explicit
   mapowanie `ł→l`, `Ł→L` przed normalizacją. Wykryte przez
   `tests/unit/article-validation.test.ts`.
2. **Niejednoznaczna kolejność historii wersji** — `ORDER BY created_at DESC`
   zwracał wersje w nieprzewidywalnej kolejności, gdy dwie powstały w tej
   samej sekundzie, co powodowało przywracanie złej wersji. Naprawione przez
   sortowanie po `id DESC` (monotonicznie rosnący klucz). Wykryte przez
   `tests/integration/articles.test.ts`.
3. **Zduplikowana logika slugify** w trzech miejscach (walidacja, mutacje,
   seed) — scalona do jednej funkcji w `src/shared/validation/article.ts`,
   żeby poprawka błędu nr 1 obowiązywała wszędzie.

## Testy

18/18 testów przechodzi (`npm test`):
- jednostkowe: hashowanie hasła, walidacja logowania, walidacja artykułu i `slugify`,
- integracyjne: logowanie i blokada konta (Etap I), cykl życia artykułu —
  tworzenie, publikacja (ustawienie `publishedAt`), przywracanie wersji.

`npm run build` i `npm run lint` — bez błędów.

## Weryfikacja ręczna

Uruchomiono serwer deweloperski i sprawdzono: stronę główną (artykuł
testowy widoczny), stronę kategorii (200), stronę artykułu (200),
wyszukiwarkę (znajduje artykuł testowy), oraz że `/admin/articles` bez
sesji poprawnie przekierowuje do logowania (middleware z Etapu I działa
również na nowych podtrasach CMS).

## Warunek odbioru (zgodnie z promptem 2)

> Administrator może ręcznie utworzyć, edytować i opublikować artykuł.

Potwierdzone: formularz tworzenia (`/admin/articles/new`), edycji
(`/admin/articles/[id]`) z zapisem historii wersji i możliwością jej
przywrócenia, zmiana statusu do "opublikowane" ustawia `publishedAt` i
artykuł staje się widoczny na portalu publicznym.

## Znane ograniczenia / do dalszych etapów

- Brak monitoringu źródeł i agentów AI — Etapy III–IV.
- Biblioteka zdjęć nie istnieje — artykuły na tym etapie nie mają zdjęcia
  głównego (pkt 9 — Etap VI).
- Reklamy, pogoda, wydarzenia, ogłoszenia — kolejne etapy.
