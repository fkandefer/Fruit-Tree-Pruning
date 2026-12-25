**English** | [Polski](README.pl.md)

# Fruit Tree Pruning

[![Play in your browser](https://img.shields.io/badge/%E2%96%B6%20Play%20in%20your%20browser-2f7d4a?style=for-the-badge)](https://fkandefer.github.io/Fruit-Tree-Pruning/?lang=en)

A browser game: pick an apple, pear, plum or hazel of a given age, prune it, and find out
which cuts were good, which were bad, and why.

## Running it

Play [online](https://fkandefer.github.io/Fruit-Tree-Pruning/?lang=en), or download the repo and open `index.html` in a browser. No installation, no build step, no external dependencies.

The interface comes in English and Polish. Switch with the PL/EN toggle.

The "Show me how" mode performs the model pruning step by step and explains every cut.

The "Passing years" mode starts from a plant of any age on offer, from a sapling to a neglected old tree. Prune it, move on a year (or five), and see the harvest
(number of fruits and kilograms), what your decisions led to, and how your tree compares with two twins grown
from the same sapling: one pruned by the book, one never pruned. "Go back" returns you to the earlier winter
with your cuts in place, so you can try a different decision.

The "Hint" button suggests one cut at a time: how to spot the problem, where to cut, why, and what happens if you leave it.

After pruning, click any entry in the assessment to see on the tree what to do differently: green should be cut, blue should stay, the red line is your cut.

### My tree from photos

Add a photo of a leafless tree and mark the base of the trunk and the top. A second view, taken at 90 degrees, is optional: it adds depth and true angles,
and without it, hints that depend on an angle ask you to look at the branch from the side first. The program finds the branches, builds a 3D model
and shows on the photo where to cut and why. Draw what it misses and delete its mistakes. Works for apple, pear and plum trees with a single trunk.
The photos never leave the browser.

Branches can also be drawn without any photo. Handles rotate, stretch, bend and move the selected branch, and sliders set its angle and how far it leans forwards or backwards. A 3D preview shows the result at once.

Treat it as help, not a verdict: small twigs, disease and dead wood cannot be seen in a photo, and detection has so far been checked only on artificial photos from the generator.

A 175 cm tall gardener stands next to every tree, drawn to the same scale.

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
- `js/grow.js`: passing years: light in the crown, yield, growth, response to cuts
- `js/fix.js`: "what to do differently" for every entry of the assessment
- `js/photo.js`: finding branches in a photo, merging two views into a 3D tree, problems visible from shape
- `js/shots.js`: the "My tree from photos" screen
- `js/render.js`: canvas drawing
- `js/main.js`: interface
- `js/i18n.js`, `js/en.js`: language support and the English translation (keyed by the Polish text)

Tests: `node --test test/`

## Adding a species

In `js/grow.js`, add its yield and size curves to `LIFE` and `STAGE`. In `js/tree.js`, add it to `Sad.SPECIES`, add entries to `Sad.SCENARIOS` and functions to `make`.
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

### Yield and growth over time

- [Virginia Tech 422-021: Training and Pruning Apple Trees](https://pubs.ext.vt.edu/422/422-021/422-021.html): pruning delays fruiting of young trees and lowers yield of mature ones, regrowth is proportional to severity, flower buds need at least 30% of full sun, and heading branches every year cut cumulative yield from 750 to 618 lb per tree (the model is calibrated to this and `test/grow.test.js` checks it)
- [Cummins Nursery: Time to Productivity & Maturity](https://www.cumminsnursery.com/learn-trees/growing-trees/harvesting/time-to-productivity-maturity): apple and pear yields by age (a nursery, not a research trial)
- [UMaine Extension 2034: Plum Production](https://extension.umaine.edu/publications/2034e/): first crop in year 3, full production around year 8, 50–80 lb per tree
- [Oregon State AEB 0068](https://appliedecon.oregonstate.edu/sites/agscid7/files/oaeb/pdf/aeb0068.pdf): hazelnut yields by year (divided by 108 trees per acre)
- [Oregon State EM 9078](https://extension.oregonstate.edu/catalog/pub/em9078): regular pruning of hazels and biennial bearing
- [RHS: Renovation pruning](https://www.rhs.org.uk/fruit/apples/renovating-old-trees): cutting hard in one year provokes vigorous, fruitless regrowth

Approximations of mine, not taken from a source: how strongly crops alternate, the odds of disease and breakage, the change in fruit size,
how much light foliage absorbs, and the decline in old age. Weather, variety and soil are not modelled. Compare the trees with each other; do not read the kilograms as a forecast.
