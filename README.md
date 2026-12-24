**English** | [Polski](README.pl.md)

# Fruit Tree Pruning

[![Play in your browser](https://img.shields.io/badge/%E2%96%B6%20Play%20in%20your%20browser-2f7d4a?style=for-the-badge)](https://fkandefer.github.io/przycinanie-jabloni/?lang=en)

A browser game: pick an apple, pear, plum or hazel of a given age, prune it, and find out
which cuts were good, which were bad, and why.

## Running it

Play [online](https://fkandefer.github.io/przycinanie-jabloni/?lang=en), or download the repo and open `index.html` in a browser. No installation, no build step, no external dependencies.

The interface comes in English and Polish. Switch with the PL/EN toggle.

The "Show me how" mode performs the model pruning step by step and explains every cut.

## Controls

- click a branch: cut (on a phone, the first tap previews the cut and the second makes it)
- drag or arrow keys: rotate the tree
- wheel or two fingers: zoom (the trunk stays centred)
- drag with the right button or the pressed wheel, Shift + drag, or two fingers: pan the view
- the ⌖ button, or zooming all the way out: back to the centre
- Ctrl/Cmd+Z: undo

## Files

- `js/tree.js`: 3D tree generator (every tree is random) and scenario descriptions
- `js/judge.js`: scoring rules and explanations
- `js/lesson.js`: steps of the demonstration mode
- `js/render.js`: canvas drawing
- `js/main.js`: interface
- `js/i18n.js`, `js/en.js`: language support and the English translation (keyed by the Polish text)

Tests: `node --test test/`

## Adding a species

In `js/tree.js`, add it to `Sad.SPECIES`, add entries to `Sad.SCENARIOS` and functions to `make`.
Species-specific explanations go into `LOCAL` in `js/judge.js`, bark colours into `BARK` in `js/render.js`.
Translate new texts in `js/en.js`. The tests check that nothing is missing, and that the model pruning scores 100 points and stays within the limit.

## Where the rules come from

The game simplifies real pruning, and its numeric thresholds are approximate. Main sources:

- [Penn State Extension: Fruit Tree Pruning, a Rules-based Approach](https://extension.psu.edu/fruit-tree-pruning-a-rules-based-approach) (remove branches thicker than half the leader)
- [UMass: Apple Tree Training and Pruning](https://www.umass.edu/agriculture-food-environment/fruit/fact-sheets/fr-h-2-2020-apple-tree-training-pruning) (bevel cut on thick branches)
- [Murator: pruning after planting](https://muratordom.pl/ogrod/pielegnacja-roslin/jak-przycinac-mlode-drzewka-owocowe-po-posadzeniu-instrukcja-krok-po-kroku-zdjecia-aa-SbdQ-NfxZ-mjWD.html) (in Polish)
- [Murator: renovating old fruit trees](https://muratordom.pl/ogrod/pielegnacja-roslin/jak-odmlodzic-stare-drzewa-owocowe-zrob-tak-a-znow-beda-obficie-owocowac-aa-Ev9a-nifm-dHub.html) (spread over 2–3 years, in Polish)
- [Murator: pruning calendar](https://muratordom.pl/ogrod/porady-ogrodnicze/kalendarz-przycinania-drzew-owocowych-i-ozdobnych-kiedy-ciac-jablonie-wisnie-brzoskwinie-i-gatunki-egzotyczne-aa-FH4m-G6Xc-CrmR.html) (no winter pruning for plums, in Polish)
- [Murator: fire blight](https://muratordom.pl/ogrod/pielegnacja-roslin/zaraza-ogniowa-jak-rozpoznac-i-zwalczac-zaraze-ogniowa-aa-KuvB-m863-ZUBB.html) (about 0.5 m of margin, in Polish)
- [Nasze Rośliny: pruning hazel](https://naszerosliny.pl/porady/przycinanie-leszczyny-kiedy-jak-i-po-co-to-robic/) (6–10 stems, replace those older than 7 years, in Polish)
