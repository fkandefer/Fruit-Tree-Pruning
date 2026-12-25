[English](README.md) | **Polski**

# Przycinanie drzew owocowych

[![Zagraj w przeglądarce](https://img.shields.io/badge/%E2%96%B6%20Zagraj%20w%20przegl%C4%85darce-2f7d4a?style=for-the-badge)](https://fkandefer.github.io/Fruit-Tree-Pruning/?lang=pl)

Gra przeglądarkowa: wybierasz jabłoń, gruszę, śliwę albo leszczynę w różnym wieku, przycinasz ją,
a na koniec dowiadujesz się, które cięcia były dobre, które złe i dlaczego.

## Uruchomienie

Zagraj [online](https://fkandefer.github.io/Fruit-Tree-Pruning/?lang=pl) albo pobierz repo i otwórz `index.html` w przeglądarce. Bez instalacji, budowania i zewnętrznych zależności.

Interfejs jest po polsku i po angielsku. Język zmienisz przełącznikiem PL/EN.

Tryb „Pokaż mi, jak ciąć” sam wykonuje wzorcowe cięcie krok po kroku i tłumaczy każdy ruch.

Tryb „Upływ czasu” zaczyna od rośliny w wybranym wieku, od sadzonki po zaniedbane stare drzewo. Przytnij ją, przejdź o rok (albo o pięć) dalej i zobacz plon
(liczbę owoców i kilogramy), skutki swoich decyzji oraz porównanie z dwoma bliźniakami z tej samej sadzonki:
ciętym wzorcowo i nigdy nieciętym. „Cofnij czas” wraca do wcześniejszej zimy razem z Twoimi cięciami,
więc można sprawdzić inną decyzję.

Przycisk „Podpowiedź” proponuje po jednym cięciu: po czym poznać kłopot, gdzie ciąć, dlaczego i co się stanie, jeśli go zostawisz.

Po cięciu kliknij dowolny wpis w ocenie, żeby zobaczyć na drzewie, co zrobić inaczej: zielone było do wycięcia, niebieskie miało zostać, a czerwona kreska to Twoje cięcie.

### Moje drzewo ze zdjęć

Dodaj zdjęcie bezlistnego drzewa i wskaż na nim nasadę pnia oraz czubek. Drugie ujęcie, zrobione pod kątem 90 stopni, jest opcjonalne: daje głębię i prawdziwe kąty,
a bez niego podpowiedzi zależne od kąta każą najpierw obejrzeć gałąź z boku. Program znajdzie gałęzie, zbuduje model 3D
i pokaże na zdjęciu, gdzie ciąć i dlaczego. Czego nie złapie, to dorysujesz, a pomyłki usuniesz. Działa dla jabłoni, gruszy i śliwy z jednym pniem.
Zdjęcia nie opuszczają przeglądarki.

Gałęzie można też narysować bez żadnego zdjęcia. Zaznaczoną gałąź obrócisz, wydłużysz, wygniesz i przesuniesz uchwytami, a suwakami ustawisz jej kąt oraz wychylenie do przodu lub do tyłu. Podgląd 3D od razu pokazuje efekt.

To pomoc, nie wyrok: drobnych gałązek, chorób i martwego drewna ze zdjęcia nie widać, a wykrywanie sprawdzono dotąd tylko na sztucznych zdjęciach z generatora.

Obok każdego drzewa stoi sadownik o wzroście 175 cm, w tej samej skali co drzewo.

## Sterowanie

- klik w gałąź: cięcie (na telefonie pierwsze dotknięcie pokazuje cięcie, drugie tnie)
- przeciągnięcie albo strzałki: obrót drzewa
- kółko albo dwa palce: przybliżenie (pień zostaje na środku)
- przeciągnięcie prawym przyciskiem albo wciśniętym kółkiem, Shift + przeciągnięcie, dwa palce: przesunięcie widoku
- przycisk ⌖ albo pełne oddalenie: powrót na środek
- Ctrl/Cmd+Z: cofnięcie

## Pliki

- `js/tree.js`: generator drzew 3D (każde drzewko jest losowe) i opisy scenariuszy
- `js/judge.js`: zasady oceny i wyjaśnienia
- `js/lesson.js`: kroki trybu pokazowego
- `js/grow.js`: upływ czasu: światło w koronie, plon, przyrost, odpowiedź na cięcie
- `js/fix.js`: „co zrobić inaczej” dla każdego wpisu oceny
- `js/photo.js`: szukanie gałęzi na zdjęciu, łączenie dwóch ujęć w drzewo 3D, kłopoty widoczne z kształtu
- `js/shots.js`: ekran „Moje drzewo ze zdjęć”
- `js/render.js`: rysowanie na canvasie
- `js/main.js`: interfejs
- `js/i18n.js`, `js/en.js`: obsługa języków i angielskie tłumaczenie (kluczem jest polski tekst)

Testy generatora i oceny: `node --test test/`

## Nowy gatunek

W `js/grow.js` dodaj krzywe plonu i wzrostu do `LIFE` oraz `STAGE`. W `js/tree.js` dopisz go do `Sad.SPECIES`, dodaj wpisy w `Sad.SCENARIOS` i funkcje w `make`.
Odmienne wyjaśnienia trafiają do `LOCAL` w `js/judge.js`, a kolory kory do `BARK` w `js/render.js`.
Nowe teksty przetłumacz w `js/en.js`. Testy same sprawdzą, czy niczego nie brakuje, a wzorcowe cięcie dostaje 100 punktów i mieści się w limicie.

## Skąd zasady

Gra upraszcza prawdziwe cięcie zimowe; progi liczbowe są przybliżone. Główne źródła:

- [Penn State Extension: Fruit Tree Pruning, a Rules-based Approach](https://extension.psu.edu/fruit-tree-pruning-a-rules-based-approach) (gałąź grubsza niż połowa przewodnika do usunięcia)
- [UMass: Apple Tree Training and Pruning](https://www.umass.edu/agriculture-food-environment/fruit/fact-sheets/fr-h-2-2020-apple-tree-training-pruning) (skośny czop przy grubych gałęziach)
- [Murator: cięcie drzewek po posadzeniu](https://muratordom.pl/ogrod/pielegnacja-roslin/jak-przycinac-mlode-drzewka-owocowe-po-posadzeniu-instrukcja-krok-po-kroku-zdjecia-aa-SbdQ-NfxZ-mjWD.html)
- [Murator: odmładzanie starych drzew owocowych](https://muratordom.pl/ogrod/pielegnacja-roslin/jak-odmlodzic-stare-drzewa-owocowe-zrob-tak-a-znow-beda-obficie-owocowac-aa-Ev9a-nifm-dHub.html) (rozłożenie na 2–3 lata)
- [Murator: kalendarz cięcia](https://muratordom.pl/ogrod/porady-ogrodnicze/kalendarz-przycinania-drzew-owocowych-i-ozdobnych-kiedy-ciac-jablonie-wisnie-brzoskwinie-i-gatunki-egzotyczne-aa-FH4m-G6Xc-CrmR.html) (śliw nie tnie się zimą)
- [Murator: zaraza ogniowa](https://muratordom.pl/ogrod/pielegnacja-roslin/zaraza-ogniowa-jak-rozpoznac-i-zwalczac-zaraze-ogniowa-aa-KuvB-m863-ZUBB.html) (ok. 0,5 m zapasu)
- [Nasze Rośliny: przycinanie leszczyny](https://naszerosliny.pl/porady/przycinanie-leszczyny-kiedy-jak-i-po-co-to-robic/) (6–10 pędów, wymiana pędów starszych niż 7 lat)

### Plon i wzrost w czasie

- [Virginia Tech 422-021: Training and Pruning Apple Trees](https://pubs.ext.vt.edu/422/422-021/422-021.html): cięcie opóźnia owocowanie młodych drzew i obniża plon dojrzałych, odrost jest proporcjonalny do siły cięcia, pąki kwiatowe potrzebują co najmniej 30% pełnego słońca, a coroczne skracanie gałęzi obniżyło łączny plon z 750 do 618 funtów z drzewa (do tego skalibrowany jest model, pilnuje tego `test/grow.test.js`)
- [Cummins Nursery: Time to Productivity & Maturity](https://www.cumminsnursery.com/learn-trees/growing-trees/harvesting/time-to-productivity-maturity): plony jabłoni i gruszy według wieku (szkółka, nie badanie naukowe)
- [UMaine Extension 2034: Plum Production](https://extension.umaine.edu/publications/2034e/): pierwszy plon śliwy w 3. roku, pełnia ok. 8. roku, 50–80 funtów z drzewa
- [Oregon State AEB 0068](https://appliedecon.oregonstate.edu/sites/agscid7/files/oaeb/pdf/aeb0068.pdf): plony leszczyny rok po roku (podzielone przez 108 drzew na akr)
- [Oregon State EM 9078](https://extension.oregonstate.edu/catalog/pub/em9078): regularne cięcie leszczyny a owocowanie co drugi rok
- [RHS: Renovation pruning](https://www.rhs.org.uk/fruit/apples/renovating-old-trees): mocne cięcie w jednym roku wywołuje bujny, bezowocny odrost

Przybliżenia własne, bez źródła: siła wahań plonu co drugi rok, prawdopodobieństwo chorób i złamań, zmiana wielkości owoców,
pochłanianie światła przez liście i spadek plonu na starość. Pogoda, odmiana i gleba nie są uwzględnione. Porównuj drzewa między sobą i nie traktuj kilogramów jak prognozy.
