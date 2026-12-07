# PROJEKT BB

## Specyfikacja funkcjonalna i techniczna, architektura oraz plan implementacji

**Wersja dokumentu:** 1.0  
**Status:** Projekt do zatwierdzenia  
**Środowisko:** Windows 11, lokalna instalacja  
**Nazwa robocza:** Projekt BB  
**Język:** polski

---

# 1. Cel projektu

Projekt BB to lokalny portal informacyjny poświęcony Bielsku-Białej i jej mieszkańcom.

System ma automatycznie monitorować lokalne źródła informacji, analizować nowe wiadomości, przygotowywać autorskie artykuły, kontrolować ich jakość i publikować materiały zgodnie z ustalonymi zasadami.

Projekt składa się z dwóch głównych części:

1. Publicznego portalu informacyjnego dla czytelników.
2. Rozbudowanego systemu CMS dla administratora i agentów AI.

Całość ma działać na komputerze użytkownika z Windows 11. Dane, artykuły, zdjęcia, baza danych i konfiguracja będą przechowywane lokalnie.

Nie planujemy na obecnym etapie hostingu, domeny ani publikowania portalu w internecie.

## Główne założenia

- Obszar informacyjny: Bielsko-Biała.
- Jeden administrator.
- Interfejs i dokumentacja w języku polskim.
- Next.js i TypeScript.
- SQLite jako baza danych.
- Lokalna analityka.
- Bezpłatne API AI i innych usług.
- Brak lokalnego uruchamiania dużych modeli AI.
- Automatyczne przełączanie dostawców AI.
- Bezwzględna blokada płatnych operacji.
- Uruchamianie i zatrzymywanie systemu za pomocą plików BAT.
- Oszczędne wykorzystanie pamięci RAM, z uwagi na dostępne 8 GB.

# 2. Zakres portalu

Portal będzie obejmował następujące działy:

1. Wiadomości lokalne.
2. Wypadki i zdarzenia.
3. Policja.
4. Samorząd i polityka lokalna.
5. Sport.
6. Kultura.
7. Wydarzenia.
8. Inwestycje i gospodarka.
9. Komunikacja i drogi.
10. Edukacja.
11. Zdrowie.
12. Pogoda.
13. Ogłoszenia.
14. Informacje dla mieszkańców.

Kategorie i tagi będą zarządzane w CMS. AI będzie proponować przypisanie kategorii, ale administrator będzie mógł je zmieniać.

# 3. Źródła informacji

System będzie monitorował:

- Urząd Miejski w Bielsku-Białej.
- Policję w Bielsku-Białej.
- Straż Pożarną.
- Starostwo Powiatowe.
- Lokalne instytucje i jednostki miejskie.
- Lokalne portale informacyjne.
- Lokalne kluby sportowe.
- Organizatorów wydarzeń.
- Kanały RSS portali informacyjnych.
- GDDKiA i informacje drogowe.
- Wojewódzkie Centrum Zarządzania Kryzysowego.

Media społecznościowe nie będą automatycznie monitorowane w pierwszej wersji.

## Monitoring

- Częstotliwość: co 15 minut.
- Obsługiwane metody: RSS, oficjalne API oraz analiza publicznie dostępnych stron [WWW](http://WWW).
- Oddzielne pobieranie informacji i generowanie artykułów.
- Wykrywanie zmian w źródłach.
- Wykrywanie duplikatów.
- Zapisywanie historii pobranych informacji.
- Rejestrowanie błędów i niedostępności źródeł.

System ma respektować warunki korzystania ze stron, ograniczenia dostępu, robots.txt tam, gdzie ma zastosowanie, oraz limity zapytań. Nie może obchodzić zabezpieczeń ani logować się do serwisów bez odpowiedniej autoryzacji.

## Obsługa awarii źródeł

W razie problemu system:

1. Ponawia próbę pobrania.
2. Rejestruje błąd.
3. Wyświetla alert w CMS.
4. Może zaproponować alternatywne oficjalne źródło.
5. Czeka na zatwierdzenie administratora przed dodaniem nowego źródła.

# 4. Agenci AI

System będzie posiadał dwóch niezależnych agentów.

## 4.1. Reporter AI

Zadania:

- Analiza nowych informacji.
- Wyszukiwanie powiązanych materiałów.
- Grupowanie informacji dotyczących tego samego zdarzenia.
- Przygotowywanie autorskich artykułów.
- Tworzenie tytułów i leadów.
- Przygotowywanie treści SEO.
- Proponowanie kategorii i tagów.
- Wyszukiwanie propozycji zdjęć.
- Przygotowywanie postów promujących artykuły.
- Zapisywanie źródeł i linków.
- Przekazywanie materiału do Redaktora Naczelnego AI.

Reporter nie może samodzielnie zmieniać reguł bezpieczeństwa ani omijać kontroli publikacji.

## 4.2. Redaktor Naczelny AI

Redaktor wykonuje niezależną kontrolę materiału.

Sprawdza:

- Zgodność tekstu ze źródłami.
- Aktualność informacji.
- Daty, nazwy i miejsca.
- Możliwe sprzeczności.
- Powtarzanie istniejących artykułów.
- Jakość i czytelność tekstu.
- Poprawność kategorii.
- Zgodność zdjęcia z artykułem.
- Prawa do wykorzystania zdjęcia.
- Ryzyko prawne i reputacyjne.

Możliwe decyzje:

- Akceptacja.
- Odesłanie do poprawy.
- Ponowna kontrola.
- Odrzucenie.
- Przekazanie do administratora.

Dwa modele AI nie stanowią gwarancji prawdziwości informacji. W przypadku poważnych zdarzeń i informacji o konkretnych osobach konieczna jest kontrola człowieka.

## 4.3. Poziomy ryzyka

System powinien klasyfikować artykuły według poziomu ryzyka.

**Niskie ryzyko:**

- Zwykłe komunikaty miejskie.
- Informacje organizacyjne.
- Potwierdzone wydarzenia.
- Neutralne informacje o instytucjach.
- Niesporne informacje pogodowe.

Po kontroli Redaktora AI mogą być publikowane automatycznie.

**Wysokie ryzyko:**

- Wypadki.
- Przestępstwa.
- Informacje o podejrzanych i konkretnych osobach.
- Polityka.
- Kontrowersje.
- Informacje mogące naruszać czyjeś dobra osobiste.
- Niepotwierdzone doniesienia.
- Informacje o ofiarach i poszkodowanych.

Wymagają zatwierdzenia administratora.

System powinien stosować zasadę: jeżeli nie potrafi wiarygodnie określić ryzyka, kieruje materiał do człowieka.

# 5. Zasady przygotowywania artykułów

Każdy artykuł powinien posiadać:

- Tytuł.
- Lead.
- Pełną treść.
- Tytuł SEO.
- Meta description.
- Przyjazny adres URL.
- Słowa kluczowe.
- Kategorie.
- Tagi.
- Zdjęcie główne, jeśli jest dostępne i legalne.
- Podpis zdjęcia.
- Autora lub rodzaj autorstwa.
- Źródła informacji.
- Linki do źródeł.
- Datę zdarzenia, jeśli jest znana.
- Datę utworzenia.
- Datę publikacji.
- Informację o aktualizacjach.
- Propozycję postu na Facebooka.

System ma tworzyć własne teksty na podstawie faktów. Nie może kopiować całych artykułów konkurencyjnych portali ani tworzyć tekstów będących ich substytutem.

Każda istotna informacja powinna mieć przypisane źródło. Trzeba odróżniać komunikat źródłowy od informacji niezależnie potwierdzonej.

## Autorstwo

Dozwolone oznaczenia:

- Redakcja Projekt BB.
- Opracowanie własne.
- Informacja prasowa.
- Materiał partnerski.

Nie wolno przedstawiać agentów AI jako prawdziwych dziennikarzy.

# 6. Wykrywanie duplikatów i aktualizowanie artykułów

System powinien łączyć informacje dotyczące tego samego zdarzenia.

Przykład:

Policja publikuje komunikat o utrudnieniach, urząd publikuje informację o objazdach, a zarządca drogi podaje termin zakończenia prac.

System powinien rozpoznać, że informacje dotyczą jednego zdarzenia.

Zamiast tworzyć trzy podobne artykuły, powinien:

1. Znaleźć istniejący materiał.
2. Porównać nowe informacje z dotychczasową treścią.
3. Przekazać zmiany Reporterowi AI.
4. Zaktualizować artykuł po kontroli Redaktora.
5. Zachować historię wersji.
6. Wskazać źródło każdej istotnej aktualizacji.

Nie wolno bez śladu nadpisywać wcześniejszych treści.

# 7. CMS

Panel administracyjny będzie rozbudowanym systemem redakcyjnym.

## Główne moduły

1. Pulpit administratora.
2. Kolejka artykułów.
3. Edytor artykułów.
4. Agenci AI.
5. Monitoring źródeł.
6. Kategorie i tagi.
7. Biblioteka zdjęć.
8. Wydarzenia.
9. Ogłoszenia.
10. System reklamowy.
11. Statystyki.
12. Historia zmian.
13. Dzienniki działania.
14. Ustawienia.
15. Diagnostyka i kopie zapasowe.

## Kolejka redakcyjna

Widok Kanban z kolumnami:

- Nowe.
- W opracowaniu.
- Do sprawdzenia.
- Do poprawy.
- Oczekuje na administratora.
- Zaplanowane.
- Opublikowane.
- Odrzucone.

Powinna umożliwiać filtrowanie, wyszukiwanie i podgląd artykułów.

## Edytor

Nowoczesny edytor wizualny obsługujący:

- Nagłówki.
- Akapity.
- Pogrubienie i kursywę.
- Listy.
- Cytaty.
- Linki.
- Zdjęcia.
- Podpisy.
- Wyróżnione fragmenty.
- Podgląd artykułu.

## Historia zmian

Każda wersja artykułu powinna być zachowana.

Administrator powinien mieć możliwość:

- Porównywania wersji.
- Przywracania poprzedniej wersji.
- Przeglądania komentarzy redakcyjnych.
- Sprawdzania, kto i kiedy zmienił artykuł.
- Sprawdzania zmian wykonanych przez agentów AI.

## Pulpit administratora

Pulpit powinien prezentować:

- Liczbę artykułów w kolejce.
- Materiały wymagające akceptacji.
- Stan Reporter AI.
- Stan Redaktora AI.
- Wykorzystanie dostępnych limitów API.
- Problemy ze źródłami.
- Błędy systemowe.
- Najnowsze publikacje.
- Statystyki ruchu.
- Statystyki reklam.
- Informacje o kopiach zapasowych.

# 8. Funkcje czytelnika

Portal będzie udostępniał:

- Wyszukiwarkę po tytułach i treści.
- Kategorie.
- Najnowsze wiadomości.
- Najpopularniejsze artykuły.
- Powiązane artykuły.
- Udostępnianie materiałów.
- Responsywny układ mobilny.
- Powiadomienia o najważniejszych wydarzeniach.
- Pogodę.
- Kalendarz wydarzeń.
- Ogłoszenia mieszkańców.
- Ostrzeżenia i komunikaty kryzysowe.

Komentarze, newsletter i konta czytelników nie wchodzą do pierwszej wersji.

## Strona główna

Nowoczesny portal lokalny w układzie hybrydowym:

- Główny materiał.
- Najważniejsze wiadomości.
- Najnowsze artykuły.
- Sekcje tematyczne.
- Pogoda.
- Wydarzenia.
- Ogłoszenia.
- Najpopularniejsze materiały.
- Reklamy.

## Strona artykułu

- Tytuł.
- Lead.
- Data.
- Autor lub oznaczenie redakcji.
- Zdjęcie główne.
- Treść.
- Źródła.
- Informacja o aktualizacji.
- Powiązane artykuły.
- Udostępnianie.

# 9. Zdjęcia i multimedia

## Kolejność pozyskiwania zdjęć

1. Archiwum redakcji.
2. Oficjalne zdjęcia miasta i instytucji.
3. Materiały od organizatorów.
4. Legalne darmowe banki zdjęć.

Nie wolno traktować każdego zdjęcia znalezionego w internecie jako dostępnego do publikacji.

Każde zdjęcie musi mieć zapisane:

- Źródło.
- Autora.
- Licencję lub podstawę wykorzystania.
- Podpis.
- Opis alternatywny.
- Datę pozyskania.

Brak odpowiednich danych powinien blokować automatyczne wykorzystanie zdjęcia.

AI może proponować fotografie i sprawdzać ich dopasowanie, ale materiały dotyczące konkretnych osób i wrażliwych zdarzeń powinny trafiać do administratora.

Nie generujemy zdjęć udających prawdziwe fotografie dokumentujące wydarzenia.

## Biblioteka zdjęć

Pełna biblioteka z:

- Uploadem.
- Folderami.
- Wyszukiwaniem.
- Tagami.
- Podglądem.
- Metadanymi.
- Historią użycia.
- Informacjami o licencji.

## Optymalizacja

- Generowanie WebP.
- Tworzenie miniatur.
- Kilka rozmiarów zdjęć.
- Zachowanie oryginału.
- Ograniczanie wielkości plików.

## Wideo

Obsługa legalnego osadzania filmów z zewnętrznych serwisów oraz dodawania linków.

# 10. Wydarzenia i ogłoszenia

## Wydarzenia

Oficjalne, zatwierdzone źródła mogą dostarczać wydarzenia automatycznie.

Pozostałe wydarzenia wymagają akceptacji.

Kalendarz powinien mieć:

- Widok miesiąca.
- Widok listy.
- Datę i godzinę.
- Miejsce.
- Opis.
- Organizatora.
- Link do źródła.
- Status zatwierdzenia.

## Ogłoszenia

Mieszkańcy będą mogli przesyłać ogłoszenia do publikacji.

Każde ogłoszenie wymaga akceptacji administratora.

Kategorie:

- Praca.
- Nieruchomości.
- Usługi.
- Motoryzacja.
- Kupię.
- Sprzedam.
- Oddam za darmo.

Ogłoszenia muszą mieć system moderacji i możliwość odrzucenia. Należy ograniczyć przesyłanie spamu, złośliwych linków i niedozwolonych treści.

W pierwszej wersji formularz będzie lokalnie dostępny tylko w środowisku testowym. Publiczne przyjmowanie ogłoszeń wymagałoby późniejszego udostępnienia portalu w internecie.

# 11. Pogoda i alerty

## Pogoda

Portal ma prezentować:

- Aktualne warunki.
- Temperaturę.
- Opady.
- Wiatr.
- Prognozę na 7 dni.
- Ostrzeżenia pogodowe.

Dane mają pochodzić z dostępnych bezpłatnych API. System ma przechowywać ostatnie poprawne dane lokalnie i pokazywać czas ich aktualizacji.

Jeśli dostawca przestanie działać, system powinien spróbować innego dostępnego źródła.

## System kryzysowy

- Pasek ostrzegawczy na stronie głównej.
- Osobna sekcja alertów.
- Historia alertów.
- Jawne źródło informacji.
- Data i godzina publikacji.
- Kontrola aktualności.
- Automatyczne wygaszanie nieaktualnych alertów.

Automatyczna publikacja ma dotyczyć wyłącznie odpowiednio skonfigurowanych, oficjalnych komunikatów. Nie należy samodzielnie tworzyć alarmów na podstawie niepotwierdzonych informacji.

# 12. System reklamowy

CMS ma posiadać pełny system reklamowy.

## Funkcje

- Baza reklamodawców.
- Dane kontaktowe firm.
- Kampanie.
- Miejsca reklamowe.
- Terminy emisji.
- Włączanie i wyłączanie reklam.
- Limity wyświetleń.
- Banery.
- Boksy lokalnych firm.
- Reklamy między artykułami.
- Reklamy w artykułach.
- Artykuły sponsorowane.
- Raporty kampanii.

## Artykuły sponsorowane

Każdy taki materiał musi być jednoznacznie oznaczony jako sponsorowany lub reklamowy.

System powinien przechowywać dane reklamodawcy i okres emisji.

## AdSense

Integracja z Google AdSense będzie osobnym, domyślnie wyłączonym modułem.

Można ją włączyć po uzyskaniu konta i akceptacji serwisu przez Google.

## Dopasowanie reklam

Reklamy będą dopasowywane do tematyki artykułu i kategorii, bez profilowania czytelników.

## Prywatność

System powinien uwzględniać wymagane zgody na pliki cookie i technologie reklamowe. Nie należy uruchamiać zewnętrznego śledzenia bez odpowiedniej podstawy prawnej.

# 13. Integracje

## Facebook

Przygotować moduł oficjalnej integracji Meta.

Wybrane kategorie będą mogły być publikowane automatycznie po spełnieniu wymagań API. Pozostałe wymagają akceptacji administratora.

Moduł ma być domyślnie wyłączony.

Jeśli bezpłatna i zgodna z zasadami Meta integracja nie będzie dostępna, system ma generować gotowe posty do ręcznego skopiowania.

Nie wolno automatyzować logowania do interfejsu Facebooka ani obchodzić ograniczeń API.

## Powiadomienia

Wyłącznie wewnątrz CMS:

- Nowe artykuły.
- Materiały do zatwierdzenia.
- Błędy agentów.
- Problemy ze źródłami.
- Wykorzystanie limitów.
- Problemy systemowe.

## Usługi zewnętrzne

Wyłącznie oficjalne bezpłatne API.

Nie wolno wykonywać płatnych zapytań.

# 14. System dostawców AI

System powinien posiadać rejestr dostawców AI.

Przykładowe usługi do oceny:

- Google Gemini.
- Groq.
- Cerebras.
- Inni dostawcy oferujący oficjalny bezpłatny dostęp API.

Lista ma być konfigurowalna. Nie należy zakładać, że każda z tych usług zawsze będzie oferować darmowy dostęp.

## Zasady działania

1. Administrator dodaje klucze API.
2. System sprawdza dostępność dostawców.
3. Dobiera model do zadania.
4. Wysyła zapytanie do pierwszego dostępnego dostawcy.
5. Po błędzie lub osiągnięciu limitu próbuje kolejnego.
6. Zapisuje wykorzystanie limitu.
7. Jeśli nie ma dostępnego dostawcy, zadanie trafia do kolejki oczekujących.

## Bezwzględna blokada płatności

System musi posiadać centralny mechanizm kontroli kosztów.

Każde zapytanie przed wysłaniem musi przejść sprawdzenie:

- Czy dostawca jest dozwolony?
- Czy plan jest bezpłatny?
- Czy konfiguracja nie dopuszcza płatnego rozliczenia?
- Czy zadanie mieści się w limicie?
- Czy istnieje dostępny budżet zerowy?

Jeśli nie można potwierdzić bezpłatności, zapytanie nie jest wysyłane.

Nie wolno automatycznie przechodzić na płatny plan.

Ważne: bezpłatne API mają zmienne limity, dostępność i warunki. Projekt nie może gwarantować nieprzerwanej pracy AI. Przy braku limitów zadania czekają na ich odnowienie.

# 15. Architektura techniczna

## Główne technologie

- Next.js.
- TypeScript.
- React.
- SQLite.
- Drizzle ORM.
- Zod do walidacji danych.
- Edytor wizualny zgodny z React.
- Biblioteka komponentów UI.
- System testów jednostkowych i integracyjnych.
- Playwright do testów przeglądarkowych.

Wersje bibliotek należy dobrać w momencie implementacji, korzystając z aktualnych stabilnych wydań i przypinając ich wersje w projekcie.

## Architektura modułowa

System powinien zostać podzielony na:

1. Portal.
2. CMS.
3. API aplikacji.
4. Bazę danych.
5. Monitoring źródeł.
6. Kolejkę zadań.
7. Reportera AI.
8. Redaktora AI.
9. System publikacji.
10. Bibliotekę mediów.
11. System reklamowy.
12. Pogodę.
13. Wydarzenia.
14. Ogłoszenia.
15. Analitykę.
16. Diagnostykę.
17. Backup.

## Procesy

Aplikacja internetowa i procesy w tle powinny działać oddzielnie.

Next.js odpowiada za portal, CMS i API.

Worker odpowiada za:

- Monitoring źródeł.
- Analizę nowych informacji.
- Obsługę agentów AI.
- Przetwarzanie artykułów.
- Pobieranie i optymalizację zdjęć.
- Aktualizację pogody.
- Obsługę zaplanowanych zadań.

Dzięki temu długotrwałe operacje nie będą blokować interfejsu.

## Kolejka zadań

W pierwszej wersji wystarczy kolejka oparta na SQLite.

Każde zadanie powinno mieć:

- Typ.
- Status.
- Priorytet.
- Datę utworzenia.
- Liczbę prób.
- Datę kolejnej próby.
- Informację o błędzie.
- Powiązanie ze źródłem lub artykułem.

Należy ograniczyć równoległość zadań, aby komputer z 8 GB RAM nie został przeciążony.

# 16. Struktura katalogów

Proponowana struktura:

```
projekt-bb/
│
├── app/
│   ├── (portal)/
│   ├── admin/
│   └── api/
│
├── src/
│   ├── modules/
│   │   ├── articles/
│   │   ├── sources/
│   │   ├── agents/
│   │   ├── media/
│   │   ├── events/
│   │   ├── classifieds/
│   │   ├── ads/
│   │   ├── weather/
│   │   ├── analytics/
│   │   ├── alerts/
│   │   └── backups/
│   │
│   ├── database/
│   ├── security/
│   ├── queue/
│   ├── providers/
│   ├── shared/
│   └── config/
│
├── worker/
│
├── scripts/
│
├── tests/
│
├── data/
│   ├── database/
│   ├── media/
│   ├── backups/
│   ├── logs/
│   └── cache/
│
├── docs/
│
├── START_BB.bat
├── STOP_BB.bat
├── package.json
├── tsconfig.json
└── README.md
```

Dane lokalne i sekrety nie mogą trafić do repozytorium Git.

# 17. Baza danych

Główne tabele:

- users
- sessions
- articles
- article_versions
- article_sources
- sources
- source_fetches
- source_items
- events
- classifieds
- categories
- tags
- article_tags
- media
- media_licenses
- agent_runs
- agent_reviews
- jobs
- job_attempts
- providers
- provider_usage
- ads
- advertisers
- campaigns
- ad_placements
- ad_impressions
- ad_clicks
- weather_snapshots
- alerts
- notifications
- analytics_events
- audit_logs
- app_settings
- backup_history

Baza musi posiadać migracje, indeksy, klucze obce i ograniczenia spójności.

Nie należy zapisywać całych obrazów w bazie. Pliki będą przechowywane na dysku, a w bazie znajdą się ich metadane i ścieżki.

# 18. Bezpieczeństwo

## Dostęp

Portal i CMS dostępne wyłącznie przez [localhost](http://localhost).

Serwer ma nasłuchiwać na adresie loopback, a nie na wszystkich interfejsach sieciowych.

Nie należy konfigurować publicznego dostępu ani udostępniania w LAN.

## Administrator

- Jedno konto.
- Login i hasło.
- Bezpieczne haszowanie hasła.
- Ograniczenie prób logowania.
- Sesje z bezpiecznymi ustawieniami.
- Automatyczne wylogowanie po bezczynności.

## Klucze API

Klucze mają być przechowywane poza repozytorium.

Preferowane rozwiązanie: szyfrowanie z użyciem mechanizmu Windows DPAPI lub innego rozwiązania, w którym klucz szyfrujący nie jest zapisany obok zaszyfrowanych danych.

System powinien informować o braku możliwości odszyfrowania kluczy po zmianie profilu użytkownika lub przeniesieniu instalacji.

## Bezpieczeństwo aplikacji

Należy uwzględnić:

- Walidację danych wejściowych.
- Ochronę przed SQL injection.
- Ochronę przed XSS.
- Ochronę CSRF tam, gdzie jest wymagana.
- Bezpieczne uploadowanie plików.
- Ograniczenie typów i rozmiarów plików.
- Ochronę przed SSRF przy pobieraniu zasobów zewnętrznych.
- Kontrolę adresów URL.
- Ograniczenia liczby zapytań.
- Rejestrowanie operacji administratora.

# 19. Analityka

Własny lokalny system analityczny.

Mierzone dane:

- Wyświetlenia artykułów.
- Liczba sesji.
- Czas czytania.
- Źródła ruchu.
- Popularność artykułów.
- Skuteczność kategorii.
- Wyniki reklam.
- Statystyki kampanii.
- Efektywność agentów AI.

Należy ograniczyć zbieranie danych osobowych. System nie powinien tworzyć rozbudowanych profili czytelników.

Wskaźniki użytkowników i sesji będą miały charakter przybliżony, jeśli nie będzie stosowane pełne śledzenie.

# 20. Archiwizacja i backup

Artykuły starsze niż rok mają trafiać do archiwum, ale pozostawać dostępne.

Backup ręczny na żądanie powinien obejmować:

- Bazę danych.
- Zdjęcia.
- Pliki artykułów, jeśli występują poza bazą.
- Konfigurację bez jawnych kluczy.
- Informacje o wersji aplikacji.

Kopia powinna mieć datę, wersję i raport zawartości.

System powinien umożliwiać odtworzenie danych z kopii.

Przywracanie powinno być poprzedzone kopią aktualnego stanu.

# 21. Uruchamianie

## START_BB.bat

Uruchamia:

1. Kontrolę środowiska.
2. Sprawdzenie konfiguracji.
3. Sprawdzenie bazy danych.
4. Proces Next.js.
5. Workera.
6. Lokalny portal i CMS.

## STOP_BB.bat

Powinien bezpiecznie zatrzymać procesy, zapisać stan zadań i nie pozostawiać działających procesów w tle.

Uruchamianie musi być odporne na ponowne kliknięcie pliku START.

System nie powinien wymagać Dockera.

# 22. Wydajność

Komputer ma 8 GB RAM, dlatego priorytetem jest lekka praca.

Zasady:

- Brak lokalnych dużych modeli AI.
- Ograniczona liczba równoległych zadań.
- Kolejkowanie zapytań AI.
- Ograniczenie wielkości pobieranych stron.
- Optymalizacja zdjęć.
- Paginacja list.
- Indeksy SQLite.
- Ograniczenie rozmiaru cache.
- Możliwość zatrzymania workera bez wyłączania portalu.
- Ograniczenie częstotliwości ciężkich operacji.

# 23. Testy

Projekt powinien mieć pełny zestaw testów.

## Testy jednostkowe

- Walidacja artykułów.
- Klasyfikacja ryzyka.
- Dobór dostawcy AI.
- Blokada płatnych zapytań.
- Obsługa duplikatów.
- Reguły publikacji.
- Kontrola licencji zdjęć.

## Testy integracyjne

- Baza danych.
- API.
- Kolejka.
- Monitoring RSS.
- Agenci.
- Publikacja.
- Backup.
- Analityka.

## Testy przeglądarkowe

- Logowanie.
- Pulpit CMS.
- Edytor.
- Kolejka Kanban.
- Publikacja artykułu.
- Wyszukiwarka.
- Strona główna.
- Widok artykułu.
- Urządzenia mobilne.

## Testy bezpieczeństwa

- Nieautoryzowany dostęp.
- Niepoprawne dane.
- Niebezpieczne pliki.
- Próby dostępu do niedozwolonych adresów.
- Brak kluczy API.
- Wyczerpanie limitów.
- Próba wykonania płatnego zapytania.

# 24. Aktualizacje

Aktualizacje ręczne.

Przed aktualizacją:

1. Wykonanie backupu.
2. Sprawdzenie wersji.
3. Wprowadzenie migracji bazy.
4. Testy.
5. Możliwość wycofania aktualizacji.

# 25. Plan implementacji

Budowa będzie etapowa. Nie należy zlecać Claude Code stworzenia całego systemu jednorazowo.

## Etap I. Fundament projektu

- Utworzenie repozytorium.
- Next.js i TypeScript.
- Konfiguracja środowiska.
- SQLite.
- Migracje.
- Podstawowa struktura modułów.
- Logowanie administratora.
- Dokumentacja techniczna.

Warunek odbioru: aplikacja uruchamia się lokalnie i zapisuje dane w SQLite.

## Etap II. Portal i CMS

- Strona główna.
- Widok artykułu.
- Kategorie.
- Wyszukiwarka.
- Logowanie.
- Pulpit administratora.
- Edytor wizualny.
- Kolejka Kanban.
- Historia wersji.

Warunek odbioru: administrator może ręcznie utworzyć, edytować i opublikować artykuł.

## Etap III. Monitoring źródeł

- Rejestr źródeł.
- RSS.
- Pobieranie publicznych stron.
- Harmonogram 15 minut.
- Wykrywanie zmian.
- Obsługa błędów.
- Historia pobrań.

Warunek odbioru: system potrafi pobrać i zapisać nową informację.

## Etap IV. Agenci AI

- Rejestr dostawców.
- Bezpieczne klucze.
- Kolejka zadań.
- Reporter AI.
- Redaktor Naczelny AI.
- Klasyfikacja ryzyka.
- Automatyczne przełączanie dostawców.
- Blokada płatnych operacji.

Warunek odbioru: system tworzy artykuł, poddaje go kontroli i prawidłowo kieruje do publikacji lub akceptacji.

## Etap V. Duplikaty i aktualizacje

- Grupowanie zdarzeń.
- Analiza podobieństwa.
- Aktualizowanie artykułów.
- Historia zmian.
- Obsługa sprzecznych informacji.

Warunek odbioru: nowe źródło dotyczące istniejącego zdarzenia nie tworzy automatycznie powtórnego artykułu.

## Etap VI. Media i zdjęcia

- Biblioteka zdjęć.
- Upload.
- Metadane.
- Licencje.
- Dopasowywanie zdjęć.
- WebP.
- Miniatury.
- Osadzanie filmów.

Warunek odbioru: artykuł może korzystać wyłącznie z fotografii spełniającej warunki wykorzystania.

## Etap VII. Wydarzenia, ogłoszenia i pogoda

- Kalendarz.
- Import wydarzeń.
- Moderacja ogłoszeń.
- Pogoda.
- Alerty kryzysowe.

Warunek odbioru: każdy moduł działa lokalnie i respektuje zasady zatwierdzania.

## Etap VIII. Reklamy i analityka

- Reklamodawcy.
- Kampanie.
- Miejsca reklamowe.
- Artykuły sponsorowane.
- Statystyki reklam.
- Analityka portalu.
- Moduł AdSense.

Warunek odbioru: administrator może zarządzać kampaniami i analizować ich wyniki.

## Etap IX. Integracje

- Moduł Meta.
- Przygotowywanie postów.
- Obsługa API pogodowych.
- Dostawcy AI.
- Limity.
- Powiadomienia.

Warunek odbioru: integracje nie wykonują płatnych operacji i mają obsługę błędów.

## Etap X. Stabilizacja i uruchamianie

- Testy pełne.
- Bezpieczeństwo.
- Backup.
- Diagnostyka.
- START_BB.bat.
- STOP_BB.bat.
- Dokumentacja.
- Testy wydajności.

Warunek odbioru: kompletny system uruchamia się i zatrzymuje lokalnie bez Dockera.

# 26. Zasady pracy z Claude Code

Claude Code powinien:

1. Przeczytać całą specyfikację.
2. Przed rozpoczęciem etapu sprawdzić istniejący kod.
3. Nie tworzyć niepotrzebnych modułów.
4. Pracować etapami.
5. Nie przechodzić do następnego etapu bez testów poprzedniego.
6. Nie usuwać działających funkcji bez uzasadnienia.
7. Nie zmieniać zaakceptowanej architektury samodzielnie.
8. Dokumentować decyzje techniczne.
9. Zgłaszać problemy zamiast ukrywać błędy.
10. Nie uruchamiać płatnych usług.
11. Nie używać fikcyjnych danych jako prawdziwych wiadomości.
12. Nie publikować testowych artykułów jako rzeczywistych.

# 27. Ograniczenia i ryzyka

## Darmowe API

Dostępność bezpłatnych usług może się zmieniać. Nie ma gwarancji stałej dostępności ani nieograniczonej liczby zapytań.

## Jakość AI

Modele mogą popełniać błędy. Kontrola przez drugiego agenta zmniejsza ryzyko, ale nie daje pewności prawdziwości.

## Prawa autorskie

Dostępność artykułu lub zdjęcia na stronie internetowej nie oznacza prawa do jego wykorzystania.

## RODO i prywatność

Lokalne przechowywanie danych nie zwalnia z obowiązków prawnych. Jeżeli portal zostanie udostępniony publicznie, zakres obowiązków będzie wymagał ponownej analizy.

## Wydajność

8 GB RAM wystarczy do lekkiej lokalnej aplikacji i komunikacji z zewnętrznymi API, ale nie gwarantuje płynnej pracy wielu ciężkich procesów równolegle.

## Lokalny charakter projektu

Portal nie będzie dostępny dla mieszkańców z internetu, dopóki użytkownik nie zdecyduje o osobnym wdrożeniu. Formularz ogłoszeń również nie będzie publicznie dostępny w obecnym środowisku.

# 28. Kryterium ukończenia projektu

Projekt można uznać za gotowy, gdy:

- Portal działa lokalnie.
- CMS działa lokalnie.
- Administrator może zarządzać artykułami.
- Monitoring pobiera informacje ze źródeł.
- Agenci przygotowują i sprawdzają artykuły.
- System blokuje płatne zapytania.
- Wysokie ryzyko wymaga zatwierdzenia.
- Zdjęcia mają kontrolę praw.
- Duplikaty są wykrywane.
- Wydarzenia i ogłoszenia działają.
- Pogoda i alerty działają.
- System reklamowy działa.
- Analityka zapisuje dane lokalnie.
- Backup można wykonać i odtworzyć.
- System uruchamia się i zatrzymuje plikami BAT.
- Testy przechodzą poprawnie.
- Dokumentacja jest kompletna.

---

# CZĘŚĆ II. PROMPTY DLA CLAUDE CODE

Poniższe prompty należy stosować kolejno. Nie należy wysyłać ich wszystkich jednocześnie.

## Prompt 0. Analiza i przygotowanie

```
Przeczytaj kompletną specyfikację Projektu BB.

Nie rozpoczynaj jeszcze implementacji.

Twoim zadaniem jest:
1. Przeanalizować wymagania funkcjonalne i techniczne.
2. Wskazać sprzeczności i niejasności.
3. Ocenić wykonalność na Windows 11 z 8 GB RAM.
4. Zaproponować ostateczny podział modułów.
5. Przygotować strukturę katalogów.
6. Zaproponować schemat bazy SQLite.
7. Wskazać ryzyka techniczne i bezpieczeństwa.
8. Przygotować listę zależności.

Nie zmieniaj wymagań użytkownika bez przedstawienia uzasadnienia.
Nie korzystaj z płatnych usług.
Nie uruchamiaj lokalnych dużych modeli AI.

Przedstaw raport i czekaj na zatwierdzenie.
```

## Prompt 1. Fundament projektu

```
Rozpocznij Etap I Projektu BB.

Zbuduj fundament aplikacji:
- Next.js,
- TypeScript,
- SQLite,
- Drizzle ORM,
- migracje,
- podstawową architekturę modułową,
- konfigurację środowiska,
- podstawowy system logowania administratora.

Zadbaj o:
- uruchamianie lokalne,
- brak dostępu z sieci LAN,
- poprawną strukturę katalogów,
- walidację danych,
- dokumentację.

Nie implementuj jeszcze agentów AI, monitoringu ani reklam.

Po zakończeniu:
1. Uruchom testy.
2. Sprawdź migracje.
3. Sprawdź działanie logowania.
4. Przedstaw listę utworzonych plików.
5. Opisz sposób uruchomienia.
6. Zgłoś problemy.

Nie przechodź do kolejnego etapu bez potwierdzenia.
```

## Prompt 2. Portal i CMS

```
Zrealizuj Etap II Projektu BB.

Zbuduj:
- nowoczesną stronę główną,
- stronę artykułu,
- kategorie,
- wyszukiwarkę,
- responsywny układ,
- jasny CMS,
- pulpit administratora,
- edytor wizualny,
- kolejkę Kanban,
- statusy artykułów,
- historię wersji,
- możliwość przywracania poprzednich wersji.

Interfejs ma być po polsku.

Nie dodawaj jeszcze automatyzacji AI.

Przygotuj dane demonstracyjne i oznacz je jako testowe.

Przeprowadź testy i przedstaw raport.
Nie przechodź dalej bez zatwierdzenia.
```

## Prompt 3. Monitoring źródeł

```
Zrealizuj Etap III Projektu BB.

Zbuduj system monitorowania źródeł:
- RSS,
- publiczne strony WWW,
- oficjalne API,
- harmonogram co 15 minut,
- zapis pobranych informacji,
- wykrywanie zmian,
- historię pobrań,
- obsługę błędów,
- alerty w CMS.

Uwzględnij ograniczenia dostępu, robots.txt tam, gdzie ma zastosowanie, i limity zapytań.

Nie obchodź zabezpieczeń stron.
Nie pobieraj danych z prywatnych kont.

Nowe źródła dodane przez AI wymagają akceptacji administratora.

Oddziel pobieranie informacji od tworzenia artykułów.

Przeprowadź testy i przedstaw raport.
```

## Prompt 4. Agenci AI i dostawcy

```
Zrealizuj Etap IV Projektu BB.

Zbuduj:
1. Rejestr dostawców AI.
2. Bezpieczne przechowywanie kluczy API.
3. Mechanizm doboru modeli.
4. Automatyczne przełączanie dostawców.
5. Kolejkę zadań.
6. Reportera AI.
7. Redaktora Naczelnego AI.
8. Klasyfikację ryzyka.
9. Reguły automatycznej publikacji.
10. Kontrolę limitów.

Wykorzystuj wyłącznie oficjalne bezpłatne API.

Każde zapytanie musi przejść przez centralną kontrolę kosztów.

Jeśli bezpłatność nie jest potwierdzona, zablokuj zapytanie.

Nigdy nie przechodź na płatny plan.

Reporter tworzy artykuły, Redaktor sprawdza je niezależnie.

Materiały wysokiego ryzyka wymagają akceptacji administratora.

Nie traktuj oceny drugiego modelu jako gwarancji prawdziwości.

Przygotuj testy, w tym testy blokady płatnych operacji.
```

## Prompt 5. Duplikaty i aktualizacje

```
Zrealizuj Etap V Projektu BB.

Dodaj inteligentne wykrywanie duplikatów.

System powinien:
- porównywać nowe informacje z istniejącymi artykułami,
- grupować informacje dotyczące jednego zdarzenia,
- wykrywać podobieństwo semantyczne,
- aktualizować istniejące materiały,
- zachowywać historię wersji,
- zapisywać źródła nowych informacji,
- obsługiwać sprzeczne informacje.

Nie nadpisuj artykułów bez zachowania poprzedniej wersji.

W przypadkach niepewnych kieruj materiał do administratora.

Przetestuj różne źródła opisujące to samo zdarzenie.
```

## Prompt 6. Zdjęcia i multimedia

```
Zrealizuj Etap VI Projektu BB.

Zbuduj:
- bibliotekę mediów,
- upload zdjęć,
- foldery,
- wyszukiwanie,
- metadane,
- autorów,
- źródła,
- licencje,
- podpisy,
- teksty alternatywne,
- optymalizację WebP,
- miniatury,
- obsługę filmów z legalnych zewnętrznych źródeł.

Nie traktuj zdjęcia znalezionego w internecie jako automatycznie dostępnego do publikacji.

Brak danych o prawach do zdjęcia ma blokować jego automatyczne wykorzystanie.

Nie generuj fotografii przedstawianych jako dokumentacja rzeczywistych wydarzeń.

Zachowuj oryginały i historię użycia zdjęć.
```

## Prompt 7. Wydarzenia, ogłoszenia i pogoda

```
Zrealizuj Etap VII Projektu BB.

Zbuduj:
- kalendarz wydarzeń,
- import wydarzeń z oficjalnych źródeł,
- kolejkę akceptacji wydarzeń,
- system ogłoszeń mieszkańców,
- moderację ogłoszeń,
- moduł pogodowy,
- prognozę 7-dniową,
- system alertów.

Wykorzystuj wyłącznie bezpłatne, oficjalne API.

Przechowuj ostatnie poprawne dane pogodowe.

Każde wydarzenie powinno mieć źródło.

Nie publikuj niepotwierdzonych ostrzeżeń jako oficjalnych alertów.

Przygotuj testy wszystkich modułów.
```

## Prompt 8. Reklamy i analityka

```
Zrealizuj Etap VIII Projektu BB.

Zbuduj:
- bazę reklamodawców,
- kampanie,
- miejsca reklamowe,
- banery,
- boksy lokalnych firm,
- artykuły sponsorowane,
- harmonogramy emisji,
- statystyki reklam,
- lokalną analitykę portalu.

Artykuły sponsorowane muszą być wyraźnie oznaczone.

Dopasowuj reklamy do tematyki artykułu, bez profilowania czytelników.

Przygotuj osobny, domyślnie wyłączony moduł AdSense.

Nie zakładaj, że integracja AdSense zostanie zaakceptowana.

Uwzględnij wymagane zgody i ochronę prywatności.
```

## Prompt 9. Integracje zewnętrzne

```
Zrealizuj Etap IX Projektu BB.

Przygotuj:
- moduł oficjalnej integracji Meta,
- generowanie postów na Facebooka,
- możliwość automatycznej publikacji wybranych kategorii,
- akceptację pozostałych postów,
- rejestr dostawców pogodowych,
- obsługę limitów API,
- powiadomienia w CMS.

Integracja Meta ma być domyślnie wyłączona.

Nie automatyzuj logowania do Facebooka.
Nie obchodź limitów API.
Jeśli legalna bezpłatna publikacja nie jest dostępna, pozostaw możliwość ręcznego kopiowania postów.

Nie wykonuj płatnych zapytań.
```

## Prompt 10. Stabilizacja i uruchamianie

```
Zrealizuj Etap X Projektu BB.

Przygotuj:
- START_BB.bat,
- STOP_BB.bat,
- kontrolę środowiska,
- diagnostykę,
- ręczny backup,
- odtwarzanie kopii,
- pełne testy,
- testy bezpieczeństwa,
- testy wydajności,
- dokumentację po polsku.

Aplikacja ma działać lokalnie na Windows 11 bez Dockera.

Zoptymalizuj działanie pod komputer z 8 GB RAM.

Sprawdź:
- czy portal działa,
- czy CMS działa,
- czy worker działa,
- czy procesy zatrzymują się poprawnie,
- czy backup można odtworzyć,
- czy system nie wykonuje płatnych zapytań,
- czy nie ma błędów krytycznych.

Na koniec przygotuj raport końcowy.
```

---

# 29. Zasada nadrzędna

Claude Code ma traktować tę specyfikację jako główny dokument projektu.

Nie powinien samodzielnie:

- zmieniać technologii,
- dodawać płatnych usług,
- uruchamiać płatnych API,
- publikować treści wysokiego ryzyka,
- usuwać historii artykułów,
- wykorzystywać zdjęć bez praw,
- udostępniać aplikacji w sieci,
- pomijać testów.

Każdy etap ma być zakończony testami, raportem i możliwością zatwierdzenia przez administratora.

**Koniec specyfikacji Projektu BB.**





# PROMPT UI/UX. Projekt graficzny Projektu BB

Przeanalizuj specyfikację Projektu BB i przygotuj kompletny projekt graficzny całego portalu oraz CMS.

Nie rozpoczynaj jeszcze implementacji backendu ani agentów AI.

Twoim zadaniem jest zaprojektowanie profesjonalnego portalu informacyjnego dla Bielska-Białej.

## Wymagania wizualne

Portal ma wyglądać jak nowoczesny, profesjonalny serwis informacyjny.

Nie może przypominać:

- Zwykłego bloga.
- Domyślnego szablonu WordPress.
- Generycznego panelu administracyjnego.
- Automatycznie wygenerowanej strony bez przemyślanej hierarchii.

Zaprojektuj spójny system wizualny obejmujący cały portal.

## Przygotuj projekty następujących widoków

1. Strona główna.
2. Strona kategorii.
3. Strona artykułu.
4. Wyszukiwarka.
5. Archiwum.
6. Kalendarz wydarzeń.
7. Szczegóły wydarzenia.
8. Lista ogłoszeń.
9. Szczegóły ogłoszenia.
10. Pogoda.
11. Alerty kryzysowe.
12. Panel główny CMS.
13. Kolejka Kanban.
14. Edytor artykułów.
15. Biblioteka zdjęć.
16. Zarządzanie reklamami.
17. Statystyki.
18. Ustawienia.

## Strona główna

Zaprojektuj układ hybrydowy z:

- Wyraźnym nagłówkiem i logo.
- Menu kategorii.
- Dużym artykułem głównym.
- Najważniejszymi wiadomościami.
- Listą najnowszych artykułów.
- Sekcjami tematycznymi.
- Pogodą.
- Wydarzeniami.
- Ogłoszeniami.
- Reklamami.
- Stopką.

## Styl

Samodzielnie zaproponuj:

- Paletę kolorów.
- Typografię.
- Rozmiary nagłówków.
- Odstępy.
- Kształty kart.
- Styl zdjęć.
- Wygląd ikon.
- Wygląd przycisków.

Stylistyka powinna być nowoczesna, czytelna i elegancka.

Możesz subtelnie nawiązać do Bielska-Białej, ale nie przesadzaj z motywami lokalnymi.

Logo ma być tymczasowe i łatwe do późniejszej wymiany.

## Wersja mobilna

Przygotuj osobne układy mobilne i tabletowe.

Nie ograniczaj się do zmniejszenia wersji desktopowej.

## CMS

Panel ma być jasny, uporządkowany i profesjonalny.

Priorytetem jest wygoda codziennej pracy administratora.

## Sposób pracy

1. Najpierw przedstaw koncepcję wizualną.
2. Następnie zaproponuj paletę kolorów i typografię.
3. Przygotuj makiety wszystkich najważniejszych widoków.
4. Zbuduj system wspólnych komponentów.
5. Przygotuj prototyp strony głównej, artykułu i CMS.
6. Sprawdź responsywność.
7. Przedstaw gotowy projekt do akceptacji.

Nie przechodź do pełnej implementacji bez zatwierdzenia projektu wizualnego.

Nie zmieniaj przyjętej architektury technicznej.

Wykorzystuj lekkie rozwiązania odpowiednie dla Windows 11 i 8 GB RAM.

Wszystkie elementy interfejsu mają być po polsku.

Przygotuj dokumentację decyzji projektowych w katalogu docs/design/.