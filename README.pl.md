[English](README.md) | **Polski**

# Przycinanie drzew owocowych

[![Zagraj w przeglądarce](https://img.shields.io/badge/%E2%96%B6%20Zagraj%20w%20przegl%C4%85darce-2f7d4a?style=for-the-badge)](https://fkandefer.github.io/przycinanie-jabloni/?lang=pl)

Gra przeglądarkowa: wybierasz jabłoń, gruszę, śliwę albo leszczynę w różnym wieku, przycinasz ją,
a na koniec dowiadujesz się, które cięcia były dobre, które złe i dlaczego.

## Uruchomienie

Zagraj [online](https://fkandefer.github.io/przycinanie-jabloni/?lang=pl) albo pobierz repo i otwórz `index.html` w przeglądarce. Bez instalacji, budowania i zewnętrznych zależności.

Interfejs jest po polsku i po angielsku. Język zmienisz przełącznikiem PL/EN.

Tryb „Pokaż mi, jak ciąć” sam wykonuje wzorcowe cięcie krok po kroku i tłumaczy każdy ruch.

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
- `js/render.js`: rysowanie na canvasie
- `js/main.js`: interfejs
- `js/i18n.js`, `js/en.js`: obsługa języków i angielskie tłumaczenie (kluczem jest polski tekst)

Testy generatora i oceny: `node --test test/`

## Nowy gatunek

W `js/tree.js` dopisz go do `Sad.SPECIES`, dodaj wpisy w `Sad.SCENARIOS` i funkcje w `make`.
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
