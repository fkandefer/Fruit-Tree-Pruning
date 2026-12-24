# Przycinanie jabłoni

Gra przeglądarkowa: wybierasz jabłoń w sadzie (1 rok, 3, 6, 15 albo ok. 40 lat), przycinasz ją,
a na koniec dowiadujesz się, które cięcia były dobre, które złe i dlaczego.

## Uruchomienie

Otwórz `index.html` w przeglądarce. Bez instalacji, budowania i zewnętrznych zależności.

GitHub Pages: Settings → Pages → Deploy from a branch → `main`, katalog `/ (root)`.

## Sterowanie

- klik w gałąź: cięcie (na telefonie pierwsze dotknięcie pokazuje cięcie, drugie tnie)
- przeciągnięcie albo strzałki: obrót drzewa
- kółko albo dwa palce: przybliżenie (pień zostaje na środku)
- Shift + przeciągnięcie: przesunięcie na boki przy przybliżeniu
- Ctrl/Cmd+Z: cofnięcie

## Pliki

- `js/tree.js`: generator drzew 3D (każde drzewko jest losowe) i opisy scenariuszy
- `js/judge.js`: zasady oceny i wyjaśnienia
- `js/render.js`: rysowanie na canvasie
- `js/main.js`: interfejs

Testy generatora i oceny: `node --test test/`

## Skąd zasady

Gra upraszcza prawdziwe cięcie zimowe; progi liczbowe są przybliżone. Główne źródła:

- [Penn State Extension: Fruit Tree Pruning, a Rules-based Approach](https://extension.psu.edu/fruit-tree-pruning-a-rules-based-approach) (gałąź grubsza niż połowa przewodnika do usunięcia)
- [UMass: Apple Tree Training and Pruning](https://www.umass.edu/agriculture-food-environment/fruit/fact-sheets/fr-h-2-2020-apple-tree-training-pruning) (skośny czop przy grubych gałęziach)
- [Murator: cięcie drzewek po posadzeniu](https://muratordom.pl/ogrod/pielegnacja-roslin/jak-przycinac-mlode-drzewka-owocowe-po-posadzeniu-instrukcja-krok-po-kroku-zdjecia-aa-SbdQ-NfxZ-mjWD.html)
- [Murator: odmładzanie starych drzew owocowych](https://muratordom.pl/ogrod/pielegnacja-roslin/jak-odmlodzic-stare-drzewa-owocowe-zrob-tak-a-znow-beda-obficie-owocowac-aa-Ev9a-nifm-dHub.html) (rozłożenie na 2–3 lata)
