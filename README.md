# Projekt BB

[![CI](https://github.com/Miczki-mj/portal/actions/workflows/ci.yml/badge.svg)](https://github.com/Miczki-mj/portal/actions/workflows/ci.yml)
[![License: Apache 2.0](https://img.shields.io/badge/License-Apache%202.0-blue.svg)](LICENSE)

Lokalny portal informacyjny dla Bielska-Białej z CMS i agentami AI. Pełna specyfikacja: `prompt.md`.

## Status

**Etap I: Fundament projektu — zakończony.** Zobacz `docs/etap-1-fundament.md`.

**Etap II: Portal i CMS — zakończony.** Strona główna, kategorie, artykuł,
wyszukiwarka, kolejka Kanban, edytor wizualny, historia wersji. Zobacz
`docs/etap-2-portal-i-cms.md`.

**Etap III: Monitoring źródeł — zakończony.** Rejestr źródeł RSS/WWW,
harmonogram co 15 minut (worker), ochrona SSRF, respektowanie robots.txt,
wykrywanie duplikatów, historia i alerty błędów. Zobacz
`docs/etap-3-monitoring-zrodel.md`.

**Etap IV: Agenci AI — zakończony.** Rejestr dostawców z bezpiecznymi
kluczami (DPAPI) i blokadą płatnych operacji, kolejka zadań, Reporter AI
(Google Gemini), klasyfikacja ryzyka, Redaktor Naczelny AI, worker,
panel "Agenci AI" w CMS. Zobacz `docs/etap-4-agenci-ai.md`.

**Etap V: Duplikaty i aktualizacje — zakończony.** Analiza podobieństwa
nowych informacji do istniejących artykułów, automatyczne aktualizowanie
artykułu (z zachowaniem historii wersji) zamiast tworzenia duplikatu,
wykrywanie sprzecznych informacji o ofiarach/rannych. Zobacz
`docs/etap-5-duplikaty.md`.

**Etap VI: Media i zdjęcia — zakończony.** Biblioteka zdjęć z wymuszonymi
licencjami, upload z generowaniem WebP (miniatura/średni/pełny),
dopasowywanie zdjęć przez Reportera AI wyłącznie z własnej biblioteki,
legalne osadzanie wideo (YouTube/Vimeo/Facebook). Zobacz
`docs/etap-6-media.md`.

**Etap VII: Wydarzenia, ogłoszenia i pogoda — zakończony.** Kalendarz
wydarzeń z automatyczną publikacją tylko z zatwierdzonych źródeł,
moderowane ogłoszenia (7 kategorii, ochrona przed spamem), pogoda z
Open-Meteo z zachowaniem ostatnich poprawnych danych, system kryzysowy z
automatycznym wygaszaniem alertów. Zobacz
`docs/etap-7-wydarzenia-ogloszenia-pogoda.md`.

**Etap VIII: Reklamy i analityka — zakończony.** Pełny system reklamowy
(reklamodawcy, kampanie, kreacje, raporty CTR), artykuły sponsorowane z
jednoznacznym oznaczeniem, domyślnie wyłączony moduł AdSense, własna
lokalna analityka (popularność, kategorie, źródła ruchu, efektywność
agentów AI) bez zewnętrznego trackingu. Zobacz
`docs/etap-8-reklamy-analityka.md`.

**Etap IX: Integracje — zakończony.** System powiadomień wewnątrz CMS
(nowe artykuły, błędy agentów, problemy źródeł, limity, problemy
systemowe), domyślnie wyłączony moduł Meta/Facebook z generowaniem
gotowych postów do skopiowania i opcjonalną automatyczną publikacją przez
oficjalne Graph API. Zobacz `docs/etap-9-integracje.md`.

**Etap X: Stabilizacja i uruchamianie — zakończony.** Sanityzacja HTML i
walidacja uploadu, pełny rejestr operacji administratora, backup i
przywracanie (ZIP, panel `/admin/backups`), panel diagnostyki
(`/admin/diagnostics`), odznaka "Archiwum" dla starszych artykułów,
`START_BB.bat` / `STOP_BB.bat`, smoke testy Playwright. Zobacz
`docs/etap-10-stabilizacja.md`.

## Wymagania

- Node.js 20+ (zweryfikowano na Node 24)
- Windows 11 (projekt lokalny, serwer nasłuchuje wyłącznie na `127.0.0.1`)

## Pierwsze uruchomienie

```bash
npm install
cp .env.example .env.local
# edytuj .env.local, ustaw SESSION_SECRET na losowy ciąg min. 32 znaki

npm run db:migrate

# utworzenie konta administratora (interaktywnie)
npm run db:seed-admin

# opcjonalnie: kategorie + artykuły testowe do podglądu portalu
npm run db:seed-demo

npm run dev
```

Portal i CMS będą dostępne pod `http://127.0.0.1:3000`. Panel administratora:
`http://127.0.0.1:3000/admin`.

Alternatywnie, po pierwszej konfiguracji (`.env.local`, migracja, konto
administratora), do codziennego uruchamiania i zatrzymywania służą
`START_BB.bat` i `STOP_BB.bat` (uruchamiają/zatrzymują Next.js i workera
jako procesy w tle, bez konieczności trzymania otwartego terminala).

## Skrypty

| Skrypt | Opis |
|---|---|
| `npm run dev` | Serwer deweloperski (tylko 127.0.0.1) |
| `npm run build` | Build produkcyjny |
| `npm run start` | Start produkcyjny (tylko 127.0.0.1) |
| `npm run db:generate` | Generowanie migracji na podstawie `src/database/schema.ts` |
| `npm run db:migrate` | Zastosowanie migracji do lokalnej bazy SQLite |
| `npm run db:seed-admin` | Utworzenie/zmiana hasła konta administratora |
| `npm run db:seed-demo` | Kategorie z pkt 2 specyfikacji + artykuły testowe (oznaczone jako testowe) |
| `npm run worker` | Worker monitoringu źródeł (osobny proces, cykl co 15 min) |
| `npm test` | Testy jednostkowe i integracyjne (vitest) |
| `npm run test:e2e` | Smoke testy przeglądarkowe (Playwright) — wymaga jednorazowo `npx playwright install chromium` |

## Struktura katalogów

Patrz `prompt.md`, sekcja 16. Katalog `data/` nigdy nie trafia do repozytorium
(zawiera bazę danych, media, backupy, logi — patrz `.gitignore`).

## Licencja

Ten projekt jest dostępny na licencji [Apache License 2.0](LICENSE).

## Wkład

Issues i pull requesty są mile widziane. Przed większymi zmianami otwórz
najpierw issue, aby przedyskutować proponowane zmiany.
