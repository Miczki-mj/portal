# Etap V: Duplikaty i aktualizacje — raport

## Zakres zrealizowany

**Analiza podobieństwa** (`src/modules/agents/dedup/similarity.ts`) —
`findSimilarArticle` porównuje tokeny tytułu i streszczenia nowego
`source_item` z artykułami utworzonymi w ostatnich 14 dniach (bez
`odrzucone`), metryką Jaccarda (`jaccardSimilarity`), próg dopasowania 0.4.
Zwraca najlepsze dopasowanie powyżej progu albo `null`.

**Grupowanie zdarzeń i aktualizowanie artykułów** — `generate.ts` (Reporter
AI) przed utworzeniem nowego artykułu zawsze sprawdza podobieństwo nowego
elementu źródła do istniejących artykułów. Gdy znajdzie dopasowanie, zamiast
tworzyć nowy artykuł woła `src/modules/agents/reporter/revise.ts`
(`updateArticleFromSourceItem`), który:
- generuje zmerge'owaną treść przez Gemini (`generateArticleUpdate` w
  `src/providers/gemini.ts` — osobny prompt z instrukcją zachowania
  niesprzecznych faktów i oznaczenia rozbieżności, gdy się pojawią),
- zapisuje poprzednią treść jako wersję historyczną
  (`updateArticleFromAgentRevision` w `articles/mutations.ts`, bez
  `editedByUserId` — akcja agenta, nigdy nadpisanie bez śladu),
- dopisuje nowe `article_sources` (źródło każdej aktualizacji jest
  wskazane),
- zwraca artykuł do statusu `do_sprawdzenia` i ponownie przekazuje do
  Redaktora AI (`redaktor_review`).

**Historia zmian** — wykorzystuje istniejący mechanizm `article_versions` i
UI `VersionHistory` z Etapu II; administrator widzi każdą automatyczną
aktualizację z notatką ("Automatyczna aktualizacja przez Reportera AI: ...").

**Obsługa sprzecznych informacji** (`src/modules/agents/redaktor/contradiction.ts`)
— `detectCasualtyContradiction` porównuje liczby powiązane ze słowami o
ofiarach/rannych/zabitych/poszkodowanych między poprzednią a nową wersją
artykułu. Przy wykrytej sprzeczności Redaktor AI (`review.ts`) zawsze
kieruje materiał do administratora (`do_administratora`, ryzyko wymuszone
na `wysokie`), niezależnie od wyniku klasyfikacji ryzyka.

**Kolejka** — typ zadania `reporter_revise` (istniał w schemacie od Etapu
IV, nieużywany) zyskał realny handler w `reporter/processJob.ts`; payload
zmieniony na `{ articleId, sourceItemId }`.

## Decyzje techniczne

- **Podobieństwo tylko na tytule/streszczeniu**, nie pełnej treści —
  wystarczające dla przykładu ze specyfikacji (komunikaty o jednym
  zdarzeniu z różnych źródeł mają zbliżone słownictwo w tytule). Interfejs
  `findSimilarArticle` pozwala później podmienić metrykę (np. embeddingi)
  bez zmian w Reporterze.
- **Próg podobieństwa 0.4** dobrany empirycznie tak, by nie łączyć
  przypadkowo niezwiązanych artykułów (polska odmiana słów ogranicza
  dosłowne dopasowania tokenów — metryka Jaccarda jest z tego powodu
  świadomie permisywna, nie wymaga identycznych form wyrazów, tylko
  częściowego nakładania się rdzeni, które akurat się nie odmieniają).
- **Wykrywanie sprzeczności ograniczone do liczb ofiar/rannych/zabitych** —
  najbardziej czuły przypadek z `prompt.md` ("informacje o ofiarach i
  poszkodowanych" jest wprost wysokiego ryzyka). Ogólna sprzeczność dat czy
  miejsc pozostaje zadaniem samego promptu AI (Gemini ma instrukcję
  oznaczania rozbieżności w treści), nie reguły deterministycznej —
  pokrycie każdej możliwej sprzeczności regułami wykracza poza ten etap.
- **Reporter sam wykrywa duplikat i wywołuje rewizję synchronicznie**
  (bez dodatkowego przeskoku przez kolejkę) — prostsze i wciąż testowalne;
  typ zadania `reporter_revise` i jego handler zostają w kolejce na
  przyszłość (np. ręczne wywołanie rewizji), ale normalna ścieżka
  automatyczna nie wymaga dodatkowego zadania w kolejce.

## Testy

64/64 testów przechodzi (`npm test`), w tym nowe:
- jednostkowe: `jaccardSimilarity` (identyczne/brak przecięcia/puste/
  częściowe), `detectCasualtyContradiction` (zgodność, sprzeczność, brak
  liczb ofiar w ogóle).
- integracyjne: `tests/integration/dedup-update.test.ts` — drugie źródło
  (zarządca drogi) dotyczące tego samego zdarzenia co pierwsze (policja)
  aktualizuje istniejący artykuł zamiast tworzyć drugi; poprzednia treść
  zachowana w historii wersji.

`npm run build`, `tsc --noEmit`, `eslint app src worker tests` — bez
błędów i ostrzeżeń. `npm run worker` zweryfikowany manualnie.

## Warunek odbioru (zgodnie z prompt.md, Etap V)

> Nowe źródło dotyczące istniejącego zdarzenia nie tworzy automatycznie
> powtórnego artykułu.

Potwierdzone testem integracyjnym `dedup-update.test.ts`: po przetworzeniu
drugiego źródła liczba artykułów w bazie pozostaje równa 1, a treść
artykułu jest zaktualizowana.

## Znane ograniczenia / do dalszych etapów

- Dopasowanie oparte na prostych tokenach słownych — synonimy i zupełnie
  inne sformułowania tego samego zdarzenia mogą nie zostać rozpoznane jako
  duplikat (fałszywy negatyw, czyli powstanie osobny artykuł). Ulepszenie
  (np. embeddingi semantyczne) możliwe bez zmiany interfejsu.
- Wykrywanie sprzeczności dotyczy tylko liczb ofiar/rannych — sprzeczne
  daty, miejsca czy nazwiska nie są wykrywane deterministycznie (zależą od
  jakości promptu AI).
- Brak UI do przeglądania, które źródła złożyły się na dany artykuł w
  czasie (lista `article_sources` nie ma jeszcze własnego widoku w CMS) —
  widoczna tylko przez historię wersji i notatki redakcyjne.
