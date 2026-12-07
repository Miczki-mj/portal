# Etap V. Duplikaty i aktualizacje — plan implementacji

Status: **zakończony.** Zobacz dokument domknięcia etapu
`docs/etap-5-duplikaty.md`.

Odniesienie do specyfikacji: `prompt.md`, sekcja "6. Wykrywanie duplikatów i
aktualizowanie artykułów" oraz "Etap V" w planie etapów.

Warunek odbioru: nowe źródło dotyczące istniejącego zdarzenia nie tworzy
automatycznie powtórnego artykułu.

## Kroki

1. **Analiza podobieństwa** (`src/modules/agents/dedup/similarity.ts`):
   porównanie znormalizowanych tokenów tytułu/streszczenia nowego
   `source_item` z tytułami artykułów utworzonych w ostatnich 14 dniach
   (bez `odrzucone`), metryka Jaccarda, próg dopasowania. Zwraca
   najlepsze dopasowanie powyżej progu albo `null`.
2. **Aktualizowanie artykułów**: Reporter AI (`generate.ts`) przed
   utworzeniem nowego artykułu sprawdza podobieństwo. Jeśli znajdzie
   dopasowanie, zamiast nowego artykułu woła `reporter/revise.ts` —
   generuje zmerge'owaną treść (Gemini, osobny prompt z istniejącą treścią
   + nowym faktem), zapisuje snapshot poprzedniej wersji
   (`article_versions`, bez `editedByUserId` — akcja agenta), aktualizuje
   artykuł, dopisuje nowe `article_sources`, ustawia status z powrotem na
   `do_sprawdzenia` i przekazuje do Redaktora (`redaktor_review`).
3. **Historia zmian**: każda aktualizacja zachowuje poprzednią wersję
   (nigdy nadpisanie bez śladu) — wykorzystuje istniejący mechanizm
   `article_versions` i UI `VersionHistory` z Etapu II.
4. **Obsługa sprzecznych informacji**: Redaktor (`redaktor/review.ts`)
   przy artykule mającym poprzednią wersję porównuje liczby powiązane ze
   słowami o ofiarach/rannych/zabitych (`src/modules/agents/redaktor/contradiction.ts`)
   między starą i nową treścią. Przy wykrytej sprzeczności decyzja to
   zawsze `do_administratora`, niezależnie od klasyfikacji ryzyka.
5. **Kolejka**: typ zadania `reporter_revise` (już w schemacie z Etapu IV,
   nieużywany) zyskuje realny handler — payload zmieniony na
   `{ articleId, sourceItemId }`.

## Decyzje techniczne

- Podobieństwo liczone tylko na tytule/streszczeniu (bez pełnej treści) —
  wystarczające dla przykładu ze specyfikacji (komunikaty o jednym
  zdarzeniu z różnych źródeł mają zwykle zbliżone tytuły); pełna analiza
  semantyczna (embeddingi) to nadbudowa, którą można dodać później bez
  zmiany interfejsu `findSimilarArticle`.
- Wykrywanie sprzeczności ograniczone do liczb ofiar/rannych/zabitych —
  najbardziej czułe przypadki z `prompt.md` ("informacje o ofiarach i
  poszkodowanych" jest wprost wysokiego ryzyka). Ogólna sprzeczność dat/
  miejsc pozostaje zadaniem Redaktora na poziomie promptu AI, nie reguł.
