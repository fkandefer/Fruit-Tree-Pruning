**English** | [Polski](README.pl.md)

# Fruit Tree Pruning

Learn to prune fruit trees before you pick up the secateurs. Choose an apple, pear, plum or hazel, cut it your way,
and the game explains which cuts helped, which did harm, and what will grow from them in a few years.

[![Play in your browser](https://img.shields.io/badge/%E2%96%B6%20Play%20in%20your%20browser-2f7d4a?style=for-the-badge)](https://fkandefer.github.io/Fruit-Tree-Pruning/?lang=en)

![Start screen: five apple trees of different ages, each with a gardener for scale](docs/en/start.jpg)

- **15 plants** of different ages, from a freshly planted tree to a neglected 40-year-old apple; each one is generated anew
- **Three rootstocks**: dwarf, semi-dwarf and vigorous, from a small staked tree to a big one with thick limbs
- **Every cut assessed**, with an explanation and a view on the tree of what to do differently
- **Passing years**: harvest, disease and regrowth year after year
- **Your own tree** from a photo or a drawing
- In English and Polish, on desktop and phone, with nothing to install and no account

## How it plays

### Cut, and take a hint when you are unsure

Rotate the tree, click a branch, slide the marked cut if needed, and cut. The bar at the top tracks how much of the crown can safely go in one year.
The "Hint" button suggests one cut at a time: how to spot the problem, where to cut, why, and what happens if you leave it.
The "Show me how" mode performs the whole model pruning step by step.

![Hint: a branch with canker highlighted in green, with a note on where and why to cut](docs/en/hint.jpg)

### Get a score and see what to improve

Click any entry and the tree shows what to do differently: green should be cut, blue should stay, the red line is your cut.

![Score 39 out of 100: a healthy branch cut in half, with advice to leave it whole](docs/en/report.jpg)

### Find out what grows from it

In the "Passing years" mode you move on by one year or five. You see the number of fruits and kilograms, what your decisions led to,
and how your tree compares with two twins grown from the same sapling: one pruned by the book, one never pruned.
A tree you never prune runs wild: water sprouts and small twigs multiply, the inside darkens and dies, and the harvest drops.
Every tree grows its own way: its own lean, a stronger and a weaker side, strong and weak branches. Light is worked out separately for every shoot and bud: in the sun they grow strongly, in deep shade hardly at all. Tips turn towards the light, limbs bend under fruit, and without pruning the leader gives way to a few limbs and the crown spreads.
A shortened branch regrows from the last bud below the cut, the way that bud faces. An arrow on the marked cut shows it in advance.
While you cut, crates with last year's harvest stand next to the tree, so you can see how much fruit there was.
You can start a hazel in its first year after planting. Keep one stem and it grows as a small tree: the trunk straightens year by year, and suckers from the ground have to be removed.
You choose the rootstock on the start screen. A dwarf one gives a small tree that bears early but little. A vigorous one gives a big tree on a tall trunk: the first crop comes later, but once mature it bears several times more. Hazel has no rootstock.
"Go back" returns you to the earlier winter, so you can try a different decision.

![Passing years: an apple tree in fruit, the harvest in kilograms and a chart for three trees](docs/en/years.jpg)

### Upload or draw your own tree

Add a photo of a leafless tree, mark the base of the trunk and the top, and the program looks for the branches and shows on the photo where to cut and why.
Draw any branches it misses and set each one at any angle, forwards and backwards included. You can also draw a whole tree without a photo.

![Editor: a photo of a tree with numbered branches, one selected, with angle sliders](docs/en/my-tree.jpg)

*The screenshot uses an artificial photo made with the game's own generator.*

- One photo is enough. A second one, taken at 90 degrees, adds depth and true angles. Without it, hints that depend on an angle ask you to look at the branch from the side first.
- Works for apple, pear and plum trees with a single trunk.
- The photos never leave the browser.
- Treat it as help, not a verdict: the program cannot recognise small twigs, disease or dead wood in a photo, and detection has so far been checked only on artificial photos.

### On a phone too

<img src="docs/en/phone.jpg" width="280" alt="The game on a phone: a hint below the tree">

## Running it

Play [online](https://fkandefer.github.io/Fruit-Tree-Pruning/?lang=en), or download the repo and open `index.html` in a browser. There is no build step and no external dependencies.
Switch languages with the PL/EN toggle.

## Controls

- click or tap a branch: mark a cut
- drag the marked cut: slide it along the same branch, never onto another (up/down arrows: 1 cm at a time)
- click the marked cut, "Cut here" or Enter: make the cut; click elsewhere or Esc: cancel
- "Cheat sheet" and × on the hint at the bottom: close the help (the game remembers); "?" brings the hints back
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
- `js/shots.js`: the "My tree" screen: photo, drawing and adjusting branches
- `js/render.js`: canvas drawing
- `js/main.js`: interface
- `js/i18n.js`, `js/en.js`: language support and the English translation (keyed by the Polish text)

Tests: `node --test test/`

The version number is shown in the corner of the start screen. The game compares it with `version.json` on the server and says whether it is the latest.
After every change in `js/`, `css/` or `index.html`, run `node tools/version.js` before committing: it raises that number and refreshes the file addresses so browsers do not use old ones.

## Adding a species

In `js/grow.js`, add its yield and size curves to `LIFE` and `STAGE`, and those for rootstocks to `ROOT`. In `js/tree.js`, add it to `Sad.SPECIES`, add entries to `Sad.SCENARIOS`, functions to `make`, and rootstocks to `SMALL`, `BIG` and `Sad.STOCKS`.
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
- [Cummins Nursery: Time to Productivity & Maturity](https://www.cumminsnursery.com/learn-trees/growing-trees/harvesting/time-to-productivity-maturity): apple and pear yields by age and rootstock (a nursery, not a research trial)
- [Penn State: spacings and yields on various rootstocks](https://extension.psu.edu/home-orchards-table-4-3-apple-and-pear-tree-spacings-on-various-rootstocks): tree size relative to a seedling and yield per tree after 10 years
- [RHS: Rootstocks](https://www.rhs.org.uk/advice/beginners-guide/fruit-basics/rootstocks): heights of apples, pears and plums on common rootstocks
- [University of Minnesota](https://fruit.umn.edu/getting-to-the-root-of-it): size of trees on seedling roots, pruned and unpruned
- [University of Maryland FS-2022-0638](https://extension.umd.edu/resource/all-about-apple-rootstocks-fs-2022-0638): which apple rootstocks need support
- [UMaine Extension 2034: Plum Production](https://extension.umaine.edu/publications/2034e/): first crop in year 3, full production around year 8, 50–80 lb per tree
- [Oregon State AEB 0068](https://appliedecon.oregonstate.edu/sites/agscid7/files/oaeb/pdf/aeb0068.pdf): hazelnut yields by year (divided by 108 trees per acre)
- [Oregon State EM 9078](https://extension.oregonstate.edu/catalog/pub/em9078): regular pruning of hazels and biennial bearing
- [Oregon State EM 9077](https://extension.oregonstate.edu/catalog/em-9077-growing-hazelnuts-pacific-northwest-orchard-design): shortening a newly planted hazel to 76–91 cm
- [Murator: hazel on a trunk](https://muratordom.pl/zakladanie-ogrodu/owoce-i-warzywa-w-ogrodzie/leszczyna-krzew-adny-i-pozyteczny,29_613.html) (one main stem, suckers removed every year) and [varieties and training](https://muratordom.pl/ogrod/rosliny/orzechy-laskowe-z-ogrodu-jakie-wybrac-odmiany-leszczyny-na-orzechy-laskowe-aa-cHLw-Y5po-XCwu.html) (clear trunk up to 50–60 cm), both in Polish
- [Annals of Forest Science 2019](https://annforsci.biomedcentral.com/articles/10.1007/s13595-019-0899-7): how tilted young trees return to vertical (tropical species, not hazel)
- [UConn: Apple Trees, Pruning Techniques](https://homegarden.cahnr.uconn.edu/?p=336): a neglected crown fills with small branches crowding one another
- [MAppleT (Costes et al. 2008)](https://www.algorithmicbotany.org/papers/mapplet.fpb2008.pdf): a growth model of apple: buds every 144°, bending of branches and wood stiffness, types of shoots
- [Palubicki et al. 2009](https://www.algorithmicbotany.org/papers/selforg.sig2009.small.pdf): self-organizing trees: buds compete for light and shaded branches are shed
- [Natural England](https://publications.naturalengland.org.uk/file/84036): what an unpruned fruit tree looks like (an umbrella of live branches outside, bare below)
- [RHS: Renovation pruning](https://www.rhs.org.uk/fruit/apples/renovating-old-trees): cutting hard in one year provokes vigorous, fruitless regrowth

Approximations of mine, not taken from a source: lifespan on each rootstock, yields of plum on dwarf and vigorous rootstocks and of pear on Quince C, the 120 cm clear trunk on vigorous rootstocks, how strongly crops alternate, the odds of disease and breakage, the change in fruit size, how fast a hazel trunk straightens, how strongly branch tips turn upwards and how fast an unpruned tree runs wild, differences between trees and branches, how much of a bend stays for good, how much a shoot slows down in shade (the 30% threshold itself is from a source) and how much crop a tree with a hollow centre loses, the age at which the leader is lost, the spacing of buds and the angle at which shoots leave them,
how much light foliage absorbs, and the decline in old age. Weather, variety and soil are not modelled. Compare the trees with each other; do not read the kilograms as a forecast.
