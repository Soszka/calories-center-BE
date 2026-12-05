# Calories Center

Lokalna aplikacja Angular do prowadzenia dziennika posiłków, układania przepisów i śledzenia wagi. Jest punktem wyjścia do nauki Spring Boot i PostgreSQL. Każdy obszar ma osobny kontrakt dostępu do danych, dzięki czemu możesz podłączać API po jednym zasobie, zaczynając od produktów.

## Uruchomienie

Potrzebujesz Node.js z linii 22 (od 22.22.3), 24 (od 24.15.0) lub 26 oraz npm. W katalogu zawierającym `package.json` wykonaj:

```sh
npm ci
npm start
```

Otwórz [localhost:4200](http://localhost:4200). Przy pierwszym uruchomieniu aplikacja tworzy profil demonstracyjny, 28 produktów, 12 przepisów, 42 dni dziennika, 15 pomiarów wagi i dwie wersje celów. Daty przykładowych wpisów są liczone względem dnia inicjalizacji. Ikony i font są dołączone do aplikacji.

| Polecenie              | Wynik                                                            |
| ---------------------- | ---------------------------------------------------------------- |
| `npm test`             | Jednokrotne uruchomienie testów Vitest z Angular TestBed i jsdom |
| `npm run test:watch`   | Testy uruchamiane po zmianach w kodzie                           |
| `npm run typecheck`    | Ścisła kontrola typów aplikacji i testów                         |
| `npm run format:check` | Sprawdzenie formatowania przez Prettier                          |
| `npm run build`        | Produkcyjna aplikacja w `dist/calories-center-frontend/browser/` |

Przy serwowaniu produkcyjnego buildu skonfiguruj przekierowanie tras aplikacji do `index.html`. Używaj HTTPS lub localhost.

## Pięć widoków

| Widok              | Co możesz zrobić                                                                                                                                            |
| ------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Dashboard          | Wybrać dzień, sprawdzić spożycie, spalanie, rzeczywisty bilans, realizację celów makro i bilans siedmiu dni                                                 |
| Food Base          | Wyszukiwać, filtrować, sortować i stronicować produkty i przepisy. Dodawać, edytować, archiwizować i przywracać pozycje oraz przeliczać składniki na porcje |
| Diary              | Zapisywać produkty w gramach i przepisy w porcjach, zmieniać ilości, kopiować poprzedni dzień, uzupełniać spalanie i zamykać lub otwierać dzień             |
| Form & Analytics   | Prowadzić historię pomiarów, porównać przebieg wagi z trendem, sprawdzić tempo i prognozę oraz pobrać raport CSV                                            |
| Profile & Settings | Edytować profil i cele, przeglądać historię celów, obliczać BMR i TDEE, zmieniać motyw oraz kończyć i wznawiać sesję demo                                   |

## Organizacja kodu

Aplikacja używa standalone components, Angular Router z lazy loadingiem, Signals, Reactive Forms, RxJS i SCSS. Wykresy korzystają z HTML, CSS i SVG. Font Inter oraz ikony Lucide są instalowane przez npm.

| Miejsce                                     | Odpowiedzialność                                                                           |
| ------------------------------------------- | ------------------------------------------------------------------------------------------ |
| `src/app/features/`                         | Komponenty pięciu widoków, formularze i serwisy koordynujące operacje ekranu               |
| `src/app/layout/` i `src/app/app.routes.ts` | Powłoka aplikacji, nawigacja desktopowa i mobilna, trasy i sesja                           |
| `src/app/shared/`                           | Wybór produktów, dialogi, paginacja, datownik, walidatory i formatowanie                   |
| `src/app/core/models.ts` i `dates.ts`       | Typy domenowe, identyfikatory oraz operacje na datach kalendarzowych                       |
| `src/app/core/domain/`                      | Obliczenia żywieniowe, reguły dziennika, obowiązywanie celów, trend wagi i generowanie CSV |
| `src/app/core/data-access/`                 | Typowane kontrakty Observable, lokalne implementacje i rejestracja providerów              |
| `src/app/core/storage/`                     | Dane początkowe, schemat zapisu, serializacja i zapis operacji lokalnych                   |
| `src/styles/` i `src/styles.scss`           | Motywy, typografia, ikony i wspólne style                                                  |

### Reguły, które łączą widoki

- Produkt podaje wartości na 100 g. Składniki przepisu mają gramaturę dla całej receptury. Podział przez liczbę porcji odbywa się po zsumowaniu składników. Dopiero prezentacja zaokrągla wynik.
- Wpis do dziennika zapisuje identyfikator źródła, nazwę, ilość i ówczesne wartości jednostkowe. Zmiana ilości historycznego wpisu nadal korzysta z jego zapisanego przelicznika. Edycja produktu przelicza bieżące przepisy.
- Archiwizacja ukrywa pozycję w nowych wyborach. Istniejące przepisy zachowują składniki. Publiczny przepis wymaga publicznych produktów.
- Kopia dnia tworzy nowe identyfikatory posiłków i wpisów, zachowując ilości i dane historyczne. Odbiorcą może być wyłącznie pusty, otwarty dzień. Zamknięcie blokuje zmiany spożycia. Spalanie można uzupełnić później.
- Bilans to spożycie minus suma aktywnych i spoczynkowych kalorii. Brak rekordu energii lub brak zapisu spożycia w otwartym dniu skutkuje brakiem bilansu. Zamknięty dzień z pustym dziennikiem oznacza potwierdzone zerowe spożycie. Statystyki tygodniowe biorą pod uwagę zamknięte dni z uzupełnionym spalaniem.
- Zmiana celów dodaje wersję od dzisiaj. Widoki wybierają ostatnią wersję obowiązującą w danej dacie. Przy zmianie docelowej wagi najnowszy pomiar wyznacza nową wagę początkową celu.
- Trend wykorzystuje regresję liniową po rzeczywistej liczbie dni między pomiarami. Wymaga co najmniej trzech pomiarów. Prognoza opiera się na tempie trendu i ostatnim pomiarze. Kalkulator Mifflina–St Jeora korzysta z najnowszej wagi, daty urodzenia, płci i wzrostu. Wybrany współczynnik aktywności daje szacunkowe TDEE.
- Raport CSV obejmuje daty z wpisem dziennika lub pomiarem w wybranym zakresie. Nieznane wartości pozostają pustymi polami. Raport zapisuje liczby z kropką dziesiętną, separatorem przecinkowym i kodowaniem UTF-8.

## Zapis lokalny i reset

Klucz `calories-center.data` przechowuje jeden dokument JSON z numerem schematu `version: 1`. Zapis obejmuje również motyw i stan lokalnej sesji. Adapter odczytuje aktualny stan, sprawdza jego strukturę, wykonuje operację na kopii i zapisuje całość po udanej walidacji. Błąd zapisu trafia do interfejsu. Mechanizm Web Locks szereguje zapisy z kart tego samego originu, a zdarzenie `storage` odświeża ich widoki.

Odświeżenie strony i wylogowanie zachowują dane. Magazyn jest przypisany do przeglądarki, protokołu, hosta i portu. W szczególności `localhost:4200` i `127.0.0.1:4200` mają osobne zestawy danych.

Aby świadomie odtworzyć demo, otwórz w narzędziach deweloperskich **Application → Local Storage**, wybierz adres aplikacji, usuń **wyłącznie klucz `calories-center.data`** i odśwież stronę. Ta operacja usuwa własne zmiany z tego demo. Przy nieczytelnym JSON lub nieobsługiwanej wersji aplikacja zachowuje zapis i udostępnia przycisk **Reset local demo** z potwierdzeniem.

## Pierwsze podłączenie Spring REST API

1. Zacznij od `ProductsApi` w `src/app/core/data-access/contracts.ts`. Kontrakt obejmuje stronę produktów, pobranie wskazanych identyfikatorów, zapis i zmianę statusu. `CatalogQuery` przenosi filtry, sortowanie, numer strony liczony od zera i jej rozmiar.
2. Napisz implementację HTTP tego kontraktu i dodaj `provideHttpClient()` do konfiguracji startowej. Mapowanie `Pageable`, DTO i identyfikatorów umieść w implementacji HTTP.
3. W `src/app/core/data-access/providers.ts` zmień provider `ProductsApi`. Pozostałe obszary mają własne providery. Lokalne przepisy i dziennik odczytują produkty przez wstrzyknięte `ProductsApi`. Po udanej mutacji zgłoś `DataChanges.notify()`, aby odświeżyć otwarte widoki.
4. Przy migracji zachowaj identyfikatory produktów lub przygotuj ich mapowanie wraz z istniejącymi odwołaniami w przepisach. Przenieś także regułę chroniącą publiczne przepisy przy zmianie widoczności składnika. Test w `local-api.spec.ts` pokazuje mieszany wariant z wymienionym providerem produktów i lokalnym dziennikiem.

Kolejne etapy obejmują trwały zapis w PostgreSQL, transakcje, autoryzację zasobów w Spring Security, tożsamość i hasła w Keycloak oraz przyjmowanie pomiarów ze Skrótów iOS. W aplikacji konto i widoczność są demonstracyjne. Apple Health ma stan **Not connected**, a źródło energii jest oznaczone jako demonstracyjne lub ręczne.
