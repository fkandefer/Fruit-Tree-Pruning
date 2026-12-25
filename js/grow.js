/* Upływ czasu: z drzewa i cięć tej zimy liczy plon lata i drzewo na następną zimę.
   Kierunki zależności i krzywe plonu pochodzą ze źródeł (SOURCES). Współczynniki oznaczone „przybliżenie"
   dobrano tak, by model zgadzał się z tym, co źródła opisują tylko słowami. */
(function () {
  const Sad = globalThis.Sad;
  const { T, Tree, GOLD, radiusAt, pointAt, dirAt, norm, add3 } = Sad;

  const SOURCES = {
    vt: ['Virginia Tech 422-021: Training and Pruning Apple Trees', 'https://pubs.ext.vt.edu/422/422-021/422-021.html'],
    cummins: ['Cummins Nursery: Time to Productivity & Maturity', 'https://www.cumminsnursery.com/learn-trees/growing-trees/harvesting/time-to-productivity-maturity'],
    maine: ['UMaine Extension 2034: Plum Production', 'https://extension.umaine.edu/publications/2034e/'],
    psu: ['Penn State: tree spacings on various rootstocks', 'https://extension.psu.edu/home-orchards-table-4-3-apple-and-pear-tree-spacings-on-various-rootstocks'],
    rhsRoots: ['RHS: Rootstocks', 'https://www.rhs.org.uk/advice/beginners-guide/fruit-basics/rootstocks'],
    umn: ['University of Minnesota: How rootstocks influence apple trees', 'https://fruit.umn.edu/getting-to-the-root-of-it'],
    osu: ['Oregon State EM 9078: Hazelnut Training and Pruning', 'https://extension.oregonstate.edu/catalog/pub/em9078'],
    osuYield: ['Oregon State AEB 0068: Hazelnut Orchard Budget', 'https://appliedecon.oregonstate.edu/sites/agscid7/files/oaeb/pdf/aeb0068.pdf'],
    osuPlant: ['Oregon State EM 9077: Hazelnut Orchard Design', 'https://extension.oregonstate.edu/catalog/em-9077-growing-hazelnuts-pacific-northwest-orchard-design'],
    murator: ['Murator: leszczyna, krzew ładny i pożyteczny', 'https://muratordom.pl/zakladanie-ogrodu/owoce-i-warzywa-w-ogrodzie/leszczyna-krzew-adny-i-pozyteczny,29_613.html'],
    tilt: ['Annals of Forest Science 2019 (76:78)', 'https://annforsci.biomedcentral.com/articles/10.1007/s13595-019-0899-7'],
    uconn: ['UConn: Apple Trees, Pruning Techniques', 'https://homegarden.cahnr.uconn.edu/?p=336'],
    rhs: ['RHS: Renovation pruning', 'https://www.rhs.org.uk/fruit/apples/renovating-old-trees'],
  };

  /* Plon w kg z drzewa w kolejnych latach po posadzeniu, przy normalnym prowadzeniu.
     Jabłoń: podkładka półkarłowa; grusza: dolna granica dla karłowej (5 buszli); leszczyna: funty z akra / 108 drzew.
     Spadek u schyłku życia to przybliżenie. */
  const LIFE = {
    jablon: { from: 'okulant', age: 1, end: 60, grams: 180, src: 'cummins',
      yield: [[2, 0], [3, 1.8], [4, 5.4], [5, 8.2], [6, 13.6], [7, 27], [8, 45], [9, 72], [10, 109], [25, 109], [40, 75], [60, 40]],
      height: [[1, 195], [3, 275], [6, 335], [15, 385], [40, 530]], reach: [[1, 44], [3, 82], [6, 118], [15, 158], [40, 225]],
      trunk: [[1, 0.95], [3, 2.2], [6, 3.7], [15, 6.6], [40, 14]], angle: [68, 84], steep: 0.1, sucker: 0.25 },
    grusza: { from: 'grusza4', age: 4, end: 55, grams: 180, src: 'cummins',
      yield: [[4, 0], [5, 6.8], [6, 14], [7, 27], [8, 45], [9, 72], [10, 105], [30, 105], [40, 85], [55, 55]],
      height: [[4, 310], [10, 400], [35, 600]], reach: [[4, 84], [10, 138], [35, 205]],
      trunk: [[4, 2.6], [10, 5.2], [35, 13]], angle: [56, 70], steep: 0.25, sucker: 0.2 },
    sliwa: { from: 'sliwa3', age: 3, end: 35, grams: 35, src: 'maine',
      yield: [[2, 0], [3, 4.5], [4, 9], [5, 13.6], [6, 18], [7, 23], [8, 29], [18, 29], [25, 14], [35, 5]],
      height: [[3, 250], [8, 330], [25, 430]], reach: [[3, 84], [8, 132], [25, 200]],
      trunk: [[3, 2.1], [8, 4.6], [25, 10]], angle: [60, 75], steep: 0.15, sucker: 0.55 },
    leszczyna: { from: 'leszczyna3', age: 3, end: 40, grams: 3.5, src: 'osuYield',
      yield: [[2, 0], [3, 0.3], [4, 1.2], [5, 1.9], [6, 2.5], [7, 4.6], [8, 5], [9, 6.7], [10, 8.4], [11, 9.7], [12, 13.4], [30, 13.4]],
      stem: [[1, 110], [2, 145], [3, 170], [6, 280], [9, 330], [16, 430]], stemR: [[1, 0.5], [2, 0.8], [3, 1.1], [6, 2], [9, 2.7], [16, 5.5]] },
  };
  /* Wiek, od którego startuje każda z roślin do wyboru. */
  const START = { okulant: 1, trzylatek: 3, szesciolatek: 6, pietnastolatek: 15, staruszka: 40, grusza4: 4, grusza10: 10, grusza35: 35, sliwa3: 3, sliwa8: 8, sliwa20: 20, leszczyna1: 1, leszczyna3: 3, leszczyna8: 8, leszczyna20: 20 };
  function curve(tab, x) {
    if (x <= tab[0][0]) return tab[0][1];
    for (let i = 1; i < tab.length; i++) {
      const [a, u] = tab[i - 1], [b, v] = tab[i];
      if (x <= b) return u + ((v - u) * (x - a)) / (b - a);
    }
    return tab[tab.length - 1][1];
  }
  /* Opóźnienie owocowania (w latach) młodej rośliny. Skalibrowane na tabeli 1 z Virginia Tech 422-021:
     coroczne skracanie gałęzi obniżyło łączny plon z 750 do 618 funtów z drzewa (test/grow.test.js). */
  const YOUNG = { cut: 0.3, head: 0.062, heal: 1 };
  const UP = 0.045; // jak mocno koniec gałęzi skręca ku górze na każdym odcinku przyrostu (przybliżenie)
  const FRAME = [[1, 3], [3, 6], [6, 9], [10, 12]];
  /* Podkładki: krzywe, które różnią się od półkarłowej (LIFE). Wysokości: RHS i University of Minnesota, plony: Cummins i Penn State.
     Przebieg krzywych między tymi punktami, śliwa i długość życia to przybliżenia. Pozostałe pola opisują pokrój:
     clear: do jakiej wysokości pień jest czysty, gap: co ile cm nowe gałęzie na przewodniku, frame: ile konarów niesie koronę,
     dome: 0 stożek, 1 kopuła, limb/sub: grubość konarów i odgałęzień względem nosiciela, side: najdłuższe odgałęzienie konara,
     fill: gęstość odgałęzień, rise: o ile wyżej ucieka przewodnik bez cięcia, roof: ile razy wyższe od ciętego może być całe drzewo zdziczałe,
     bright: jaka część korony wzorcowego drzewa jest oświetlona (wielka korona ma zawsze ciemniejszy środek), power: siła wilków,
     hollow: jaką część plonu traci zdziczałe drzewo, bo rodzi już tylko na obrzeżu, a środek ma pusty. */
  const scale = (tab, ks) => tab.map(([x, y], i) => [x, y * (ks[i] == null ? ks[ks.length - 1] : ks[i])]);
  const FORM = { clear: 50, gap: [13, 17, 24], frame: FRAME, dome: 0, limb: [0.3, 0.12], sub: 0.45, side: 90, spread: 0.5, fill: 0, rise: 0.16, roof: 1.6, bright: 0.89, hollow: 0.15, power: 1, thick: [0.5, 0.51], busy: 1200, late: 0 };
  const GRAND = { clear: 120, gap: [24, 36, 52], frame: [[1, 3], [3, 4], [10, 6]], dome: 0.65, limb: [0.44, 0.14], sub: 0.52, side: 230, spread: 0.55, fill: 1, rise: 0.25, roof: 1.45, bright: 0.86, hollow: 0.32, power: 1.1, thick: [0.72, 0.72], busy: 2200, late: 3 };
  const J = LIFE.jablon, P = LIFE.grusza, S = LIFE.sliwa;
  const ROOT = {
    karlowa: {
      jablon: { roof: 1.35, power: 0.7, end: 30, yield: [[1, 0], [2, 1], [3, 4], [4, 8], [5, 13.6], [6, 20], [7, 28], [8, 36], [9, 45], [20, 45], [30, 20]],
        height: scale(J.height, [0.9, 0.82, 0.76, 0.72, 0.58]), reach: scale(J.reach, [0.9, 0.82, 0.74, 0.66, 0.5]), trunk: scale(J.trunk, [0.9, 0.82, 0.76, 0.72, 0.5]) },
      grusza: { roof: 1.4, power: 0.8, end: 35, yield: [[3, 0], [4, 4], [5, 10], [6, 18], [7, 30], [8, 45], [10, 63], [25, 63], [35, 30]],
        height: scale(P.height, [0.9, 0.85, 0.65]), reach: scale(P.reach, [0.9, 0.82, 0.62]), trunk: scale(P.trunk, [0.9, 0.85, 0.62]) },
      sliwa: { roof: 1.4, power: 0.75, end: 28, yield: [[2, 0], [3, 5], [4, 9], [5, 13], [6, 16], [8, 20], [18, 20], [28, 6]],
        height: scale(S.height, [0.85, 0.72, 0.66]), reach: scale(S.reach, [0.85, 0.72, 0.66]), trunk: scale(S.trunk, [0.85, 0.72, 0.66]) },
    },
    silna: {
      jablon: Object.assign({}, GRAND, { end: 80, yield: [[4, 0], [5, 1.8], [6, 5.4], [7, 8.2], [8, 13.6], [9, 27], [11, 65], [15, 180], [20, 340], [45, 340], [60, 230], [80, 120]],
        height: [[1, 240], [3, 330], [6, 440], [15, 580], [40, 720]], reach: [[1, 46], [3, 98], [6, 172], [15, 272], [40, 380]], trunk: [[1, 1.1], [3, 2.9], [6, 5], [15, 10], [40, 21]], angle: [56, 72] }),
      grusza: Object.assign({}, GRAND, { end: 85, yield: [[6, 0], [7, 6.8], [8, 14], [9, 27], [10, 45], [12, 95], [16, 200], [22, 270], [60, 270], [85, 130]],
        height: [[4, 360], [10, 560], [35, 800]], reach: [[4, 92], [10, 205], [35, 320]], trunk: [[4, 3], [10, 7.2], [35, 19]], angle: [44, 58] }),
      sliwa: Object.assign({}, GRAND, { end: 42, late: 1, yield: [[3, 0], [4, 4.5], [5, 9], [6, 16], [8, 30], [12, 55], [25, 55], [42, 12]],
        height: [[3, 300], [8, 430], [25, 510]], reach: [[3, 94], [8, 190], [25, 265]], trunk: [[3, 2.6], [8, 6.2], [25, 14]], angle: [50, 66] }),
    },
  };
  /* Krzywe i pokrój dla gatunku na danej podkładce. */
  const life = (species, stock) => Object.assign({}, FORM, LIFE[species], (ROOT[Sad.stockOf(species, stock)] || {})[species]);
  const TYPICAL = 1.12; // krzywe plonu dotyczą drzew ciętych co roku, więc niecięte startuje trochę wyżej
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));

  /* Co się może wydarzyć: [ton, tytuł, opis, źródło, co zrobić inaczej]. */
  const EVENTS = {
    first: ['good', 'Pierwszy plon', 'Roślina weszła w owocowanie. Od teraz część sił idzie w owoce zamiast w drewno.', null, 'Nic nie musisz zmieniać. Zostawiaj zdrowe gałęzie, bo to na nich będą kolejne owoce.'],
    young: ['good', 'Młode drzewo mało cięte szybciej rodzi', 'Każde cięcie młodego drzewa opóźnia owocowanie, więc zostawienie mu zdrowych gałęzi przyspieszyło pierwsze plony.', 'vt', 'Tak trzymaj: przez pierwsze lata wycinaj tylko to, co choruje albo psuje kształt.'],
    delay: ['bad', 'Owocowanie się odsuwa', 'Zdjęte {0}% korony młodej rośliny. Odpowie głównie nowymi pędami zamiast pąków kwiatowych, więc pełne plony przyjdą później.', 'vt', 'Młodej roślinie zabieraj mniej: wytnij tylko pędy, które sprawiają kłopot, a zdrowe zostaw w całości.'],
    heading: ['bad', 'Pod cięciami wybiły nowe pędy', 'Skrócone gałęzie i pędy: {0}. Pod każdym takim cięciem rusza kilka pędów, które nie owocują. W doświadczeniu coroczne skracanie gałęzi obniżyło plon młodych jabłoni o ok. 15%.', 'vt', 'Nie skracaj gałęzi w przypadkowym miejscu. Zdrowe zostaw w całości, a te, które przeszkadzają, wytnij u nasady.'],
    budIn: ['soso', 'Nowy pęd poszedł do środka', 'Skrócone gałęzie, na których ostatni pąk pod cięciem patrzył do środka korony: {0}. Wzrost rusza zawsze z tego pąka i w jego stronę.', null, 'Jeśli już skracasz, tnij tuż nad pąkiem zwróconym na zewnątrz. Przy zaznaczaniu cięcia strzałka pokazuje, dokąd pójdzie nowy pęd.'],
    regrow: ['soso', 'Drzewo odpowiedziało wilkami', 'Zdjęte {0}% korony, nowe wilki: {1}. Siła odrastania jest proporcjonalna do tego, ile wycięto, a korzenie zostały te same.', 'vt', 'Nowe wilki wytnij teraz u samej nasady, póki są cienkie. Im mniej zdejmiesz naraz, tym mniej ich odrośnie.'],
    regrowMax: ['bad', 'Las wilków po zbyt mocnym cięciu', 'Zdjęte {0}% korony, nowe wilki: {1}. Tak silne cięcie naraz daje bujny, bezowocny odrost. Dlatego większe zmiany rozkłada się na 2–3 zimy.', 'rhs', 'Rozłóż takie cięcie na 2–3 zimy: najpierw to, co martwe, chore i złamane, a reszta za rok.'],
    smaller: ['soso', 'Mniej pąków, mniejszy plon', 'Razem z gałęziami zniknęła część pąków kwiatowych: ok. {0}% tegorocznych owoców. Korona odbuduje je w kilka lat.', 'vt', 'Jeśli zależy Ci na tegorocznym plonie, oszczędź zdrowe gałęzie. Wycięcie tych, które sprawiają kłopot, i tak jest warte tej straty.'],
    sproutsBack: ['soso', 'Krzew wypuścił odrosty', 'Nowe pędy z ziemi: {0}. Dwa najlepsze zostaw na następców, resztę wytnij.', null, 'Zostaw dwa mocne odrosty, a resztę wytnij przy samej ziemi.'],
    monoStart: ['good', 'Leszczyna na jeden pień', 'Został jeden pęd i to z niego powstanie pień. Od teraz rośnie jak drzewko: korona zaczyna się ok. 50–60 cm nad ziemią, a każdy odrost z ziemi jest zbędny.', 'murator', 'Nic nie musisz zmieniać. Co zimę wycinaj odrosty z ziemi i pędy na dole pnia, a w koronie zostaw 3–5 głównych gałęzi.'],
    upright: ['good', 'Pień się prostuje', 'Odchylenie od pionu zmalało z {0}° do {1}°. Młody, cienki pień rośnie wierzchołkiem prosto w górę, a po górnej stronie pochyłości wytwarza drewno, które go podciąga.', 'tilt', 'Nic nie musisz zmieniać. Im grubszy pień, tym wolniej się prostuje, więc pęd na pień wybieraj wcześnie.'],
    sproutsMono: ['soso', 'Odrosty przy pniu', 'Nowe pędy z ziemi: {0}. Leszczyna wypuszcza je co roku i próbuje wrócić do formy krzewu.', 'murator', 'Wytnij wszystkie przy samej ziemi, póki są cienkie. Przy jednym pniu nie zostawia się następców.'],
    light: ['good', 'Światło dociera do środka', 'Dość słońca dostaje {0}% korony. Pąki kwiatowe i duże owoce potrzebują co najmniej 30% pełnego słońca.', 'vt', 'Tak trzymaj: lepiej lekko prześwietlać co zimę niż rzadko i mocno.'],
    shade: ['bad', 'Środek korony tonie w cieniu', '{0}% korony dostaje mniej niż 30% słońca. W takim miejscu nie powstają pąki kwiatowe, a owoce są drobne i blade.', 'vt', 'Prześwietl koronę: najpierw wilki i gałęzie rosnące do środka, potem drobne gałązki w gęstych miejscach.'],
    thicket: ['bad', 'Korona dziczeje', 'Kolejny rok bez porządnego cięcia. Końce gałęzi pną się w górę, z ich grzbietów wybijają wilki, a drobne gałązki tłoczą się i zabierają sobie światło.', 'uconn', 'Nie naprawiaj wszystkiego naraz: przez 2–3 zimy wycinaj wilki, gałęzie krzyżujące się i te, które rosną do środka.'],
    shadeDead: ['bad', 'Zacieniona gałąź zamarła', 'Drugi rok z rzędu miała za mało światła, żeby się utrzymać. Tak łysieje dół i środek zagęszczonej korony.', 'osu', 'Wytnij martwą gałąź u nasady i prześwietlaj koronę co roku, zanim kolejne stracą światło.'],
    offYear: ['soso', 'Rok odpoczynku', 'Po obfitym roku zawiązało się mniej pąków kwiatowych. Regularne cięcie rozkłada plon równiej.', 'osu', 'Tnij trochę każdej zimy. Lekkie, regularne prześwietlanie wyrównuje plon między latami.'],
    onYear: ['soso', 'Rok urodzaju, ale owoce drobne', 'Na zagęszczonej roślinie zawiązało się bardzo dużo owoców. Są małe, a wysiłek odbije się na przyszłym roku.', 'osu', 'Prześwietl koronę tej zimy: owoców będzie mniej, ale większych, a następny rok nie będzie pusty.'],
    leaderLeft: ['bad', 'Goły odcinek na przewodniku', 'Przewodnik nie został skrócony, więc nowe gałęzie wybiły dopiero pod samym czubkiem. Pod nimi została luka.', null, 'Po posadzeniu skróć przewodnik 30–70 cm nad najwyższym zostawionym pędem bocznym.'],
    leaderCut: ['good', 'Nowe piętro gałęzi', 'Po skróceniu przewodnika pąki tuż pod cięciem ruszyły i korona zaczyna się na właściwej wysokości.', 'vt', 'Nic nie musisz zmieniać. W kolejnych latach przewodnika już nie skracaj.'],
    topCut: ['bad', 'Kilka wierzchołków zamiast jednego', 'Ścięty czubek przestał hamować pędy pod sobą. Ruszyło kilka naraz i ścigają się o miejsce przewodnika.', 'vt', 'Czubka nie trzeba było ruszać. Teraz zostaw jeden, najprostszy pęd, a pozostałe z tej miotły wytnij u nasady.'],
    stub: ['bad', 'Czopy zaschły', 'Zostawione czopy: {0}. Nie zarosły, tylko obumarły, a przez martwe drewno łatwo wchodzi choroba.', null, 'Tnij tuż za obrączką, czyli zgrubieniem u nasady. Zaschnięte czopy usuń tej zimy w ten sam sposób.'],
    waterOld: ['bad', 'Niewycięte wilki zgrubiały', 'Wilki z zeszłych lat: {0}. Są dłuższe i grubsze, a rosną pionowo, więc zacieniają gałęzie, które rodzą.', null, 'Wytnij je u samej nasady, najlepiej już w pierwszym roku. Nie skracaj, bo odbiją kilkoma nowymi.'],
    broke: ['bad', 'Rozwidlenie pękło pod owocami', 'Gałąź pod ostrym kątem była słabo zrośnięta z pniem i nie utrzymała plonu.', null, 'Wytnij złamaną gałąź u nasady. Ostre rozwidlenia usuwaj, póki są młode i rana jest mała.'],
    crossWound: ['bad', 'Otarcie zamieniło się w ranę', 'Krzyżujące się gałęzie zdarły korę i weszła przez nią choroba.', null, 'Wytnij chorą gałąź i tę, która się ociera. Krzyżujące się usuwaj, zanim zedrą korę.'],
    spread: ['bad', 'Choroba przeszła dalej', 'Niewycięte ognisko zaraziło kolejną gałąź.', null, 'Wytnij wszystkie zaznaczone ogniska jeszcze tej zimy. Choroby nie zostawia się na później.'],
    sickDead: ['bad', 'Chora gałąź obumarła', 'Ognisko nie zostało wycięte i odcięło gałąź od wody.', null, 'Wytnij martwą gałąź u nasady i sprawdź, czy choroba nie przeszła na sąsiednie.'],
    sick: ['soso', 'Nowa infekcja', 'Zdarza się nawet w dobrze prowadzonym sadzie. Wytnij ją tej zimy, zanim się rozniesie.', null, 'To nie Twój błąd. Wytnij chorą gałąź w zdrowym drewnie, zanim zarazi następne.'],
    suckerLeft: ['bad', 'Odrost z podkładki rośnie w siłę', 'To nie jest Twoja odmiana, a zabiera wodę i pokarm szlachetnej części.', null, 'Wytnij odrost przy samym pniu, najniżej jak się da, i powtarzaj to co roku.'],
    tall: ['soso', 'Wierzchołek uciekł w górę', 'Drzewo przerosło swoje dolne piętra. Obniż je tuż nad silną boczną gałęzią.', null, 'Obniż drzewo cięciem tuż nad silną boczną gałęzią, która zostanie nowym wierzchołkiem.'],
    oldStem: ['soso', 'Pędy się zestarzały', 'Najstarsze pędy krzewu rodzą coraz słabiej. Wymieniaj po dwa rocznie, zamiast wszystkich naraz.', null, 'Wytnij najstarsze pędy przy samej ziemi i zostaw dwa młode odrosty na ich miejsce.'],
    dead: ['bad', 'To koniec tego drzewa', 'Bez pnia nie ma korony, a więc i owoców. Cofnij rok i spróbuj inaczej.', null, 'Pnia nie skraca się nigdy tak nisko. Cofnij czas i zostaw przewodnik.'],
  };

  const eventText = (e) => T(EVENTS[e.id][2], ...e.args);

  /* ---------- światło ---------- */
  const CELL = 30, DIRS = [[0, 1, 0, 2]].concat([0, 1, 2, 3, 4, 5].map((i) => [Math.cos(i * 1.047) * 0.7, 0.72, Math.sin(i * 1.047) * 0.7, 1]));
  const ABSORB = 0.0055; // przybliżenie: ile światła zabiera cm ulistnionego pędu w komórce 30 cm
  /* Ile pełnego słońca dostaje każda gałąź (0..1) i jaka część korony ma powyżej 30%. */
  function light(tree) {
    const grid = new Map(), pts = [], key = (x, y, z) => x * 1e6 + y * 1e3 + z;
    const cell = (v) => Math.floor(v / CELL) + 400;
    tree.branches.forEach((b) => {
      if (b.dead || b.burnt || b.parent < 0) return;
      const n = b.kind === 'spur' ? 1 : Math.max(1, Math.round(b.len / 15));
      for (let i = 0; i < n; i++) {
        const s = b.kind === 'spur' ? b.len : ((i + 0.5) / n) * b.len;
        if (radiusAt(b, s) >= 1.3) continue;
        const p = pointAt(b, s), m = b.kind === 'spur' ? 4 : b.len / n;
        pts.push({ b, p, m });
        const k = key(cell(p.x), cell(p.y), cell(p.z));
        grid.set(k, (grid.get(k) || 0) + m);
      }
    });
    /* Światło w dowolnym miejscu korony (0..1), nie tylko średnio na całej gałęzi. */
    const at = (p) => {
      let l = 0, w = 0;
      DIRS.forEach(([dx, dy, dz, dw]) => {
        let d = 0;
        for (let i = 1; i < 14; i++) d += grid.get(key(cell(p.x + dx * CELL * i), cell(p.y + dy * CELL * i), cell(p.z + dz * CELL * i))) || 0;
        l += dw * Math.exp(-ABSORB * d * (tree.isBush ? 1.9 : 3)); w += dw;
      });
      return l / w;
    };
    const sum = tree.branches.map(() => [0, 0]);
    let all = 0, lit = 0;
    pts.forEach(({ b, p, m }) => {
      const l = at(p);
      sum[b.id][0] += l * m; sum[b.id][1] += m;
      if (idle(b)) return;
      all += m;
      if (l >= 0.3) lit += m;
    });
    /* Skąd w danym miejscu dochodzi najwięcej światła: tam rosną końce pędów. */
    const toward = (p) => {
      const v = { x: 0, y: 0, z: 0 };
      DIRS.forEach(([dx, dy, dz, dw]) => {
        let d = 0;
        for (let i = 1; i < 6; i++) d += grid.get(key(cell(p.x + dx * CELL * i), cell(p.y + dy * CELL * i), cell(p.z + dz * CELL * i))) || 0;
        const l = dw * Math.exp(-ABSORB * d * 3); v.x += dx * l; v.y += dy * l; v.z += dz * l;
      });
      return norm(v);
    };
    return { of: sum.map(([a, m]) => (m ? a / m : 1)), share: all ? lit / all : 1, toward, at };
  }
  /* Ile rośnie pęd przy danym świetle, względem dobrze oświetlonego (1): w głębokim cieniu prawie nic, w pełnym słońcu najwięcej.
     Próg 30% jest ze źródeł, dokładny kształt krzywej to przybliżenie. */
  const SUNNY = [[0.08, 0.05], [0.2, 0.2], [0.3, 0.42], [0.5, 0.85], [0.7, 1.1], [1, 1.4]];
  const thrive = (l) => curve(SUNNY, l);
  const NOFRUIT = ['water', 'sucker', 'sprout', 'weak'];
  const idle = (b) => !!b.tag && NOFRUIT.includes(b.tag.type);

  /* ---------- wiek i scenariusz ---------- */
  const years = (n) => (n === 1 ? T('1 rok') : T(Sad.lang === 'pl' && n % 10 > 1 && n % 10 < 5 && (n % 100 < 12 || n % 100 > 14) ? '{0} lata' : '{0} lat', n));
  const STAGE = {
    jablon: [[1, 'okulant'], [2, 'trzylatek'], [6, 'szesciolatek'], [13, 'pietnastolatek'], [32, 'staruszka']],
    grusza: [[4, 'grusza4'], [8, 'grusza10'], [28, 'grusza35']],
    sliwa: [[3, 'sliwa3'], [7, 'sliwa8']],
    leszczyna: [[1, 'leszczyna1'], [2, 'leszczyna3'], [6, 'leszczyna8'], [16, 'leszczyna20']],
  };
  function scenario(tree, age) {
    const stage = tree.isVase ? 'sliwa20' : STAGE[tree.species.id].filter(([a], i) => !i || a <= age).pop()[1];
    const base = Sad.scenarioFor(stage, tree.stock) || Sad.SCENARIOS.find((s) => s.id === stage), always = tree.stock === 'karlowa' && base.stake;
    if (tree.isBush && Sad.mono(tree)) return {
      id: base.id, species: base.species, wide: 1, years: age, name: 'Leszczyna na jeden pień', age: '', stake: 0, limit: age <= 4 ? 0.35 : 0.33,
      brief: 'Kolejna zima. Pień z roku na rok się prostuje, a z ziemi wybijają odrosty. Możesz też nic nie ciąć.',
      tips: ['Wszystkie odrosty z ziemi wytnij przy samej ziemi, co roku.', 'Pień do ok. 50–60 cm ma być czysty.', 'W koronie wystarczy 3–5 głównych gałęzi rozłożonych dookoła.', 'Pnia już nie skracaj.'],
    };
    return {
      id: base.id, species: base.species, wide: 1, years: age, name: 'Twoje drzewo w czasie', age: '', stake: always || (age < 6 && !tree.isBush ? base.stake || 180 : 0),
      limit: age <= 1 ? 0.5 : tree.isBush ? 0.38 : age <= 4 ? 0.35 : 0.33,
      brief: 'Kolejna zima. Rozejrzyj się, co wyrosło, i zdecyduj, co z tym zrobić. Możesz też nic nie ciąć.',
      tips: base.tips, spare: tree.isBush && age > 3 ? { type: 'sprout', n: 2, must: age >= 5 } : tree.isBush ? undefined : base.spare,
    };
  }

  /* ---------- przebudowa gałęzi ---------- */
  function clone(tree, seed) {
    const t = new Tree(tree.id, seed);
    t.branches = JSON.parse(JSON.stringify(tree.branches));
    ['isBush', 'isVase', 'species', 'stock'].forEach((k) => (t[k] = tree[k]));
    t.top = t.branches[0]; t.sim = true;
    return t;
  }
  function truncate(b, s) {
    const n = Math.max(1, Math.ceil(s / (b.len / (b.pts.length - 1)))), pts = [];
    for (let i = 0; i <= n; i++) pts.push(pointAt(b, (s * i) / n));
    b.r1 = Math.max(0.12, radiusAt(b, s));
    b.pts = pts; b.len = s; b.carry = 0;
  }
  /* Przyrost na końcu, całymi odcinkami, żeby miejsca przyczepu bocznych gałęzi się nie przesuwały. */
  function extend(t, b, cm, wobble, up, sky) {
    if (b.done) return; // wzrost przejęła boczna gałąź albo pod cięciem nie było pąka
    const step = Math.max(b.len / (b.pts.length - 1), 3);
    if (step !== b.len / (b.pts.length - 1)) return void (b.r1 = Math.min(b.r1, 0.35));
    b.carry = (b.carry || 0) + Math.max(0, cm);
    let dir = dirAt(b, b.len);
    if (sky && !b.bud && b.carry >= step && t.rand() < 0.22) {
      // koniec pędu zakwitł albo przemarzł i przedłuża go pąk boczny: stąd załamania na starych gałęziach
      const bud = Sad.lastBud(t, b, b.len + 0.3);
      if (bud && Sad.budSide(b, bud) >= 0) dir = Sad.budDir(bud, t.rand.r(14, 32));
    }
    const k = b.sway || (b.sway = { x: 0, y: 0, z: 0 }), drift = (c, m) => (k[c] = 0.65 * k[c] + t.rand.r(-wobble, wobble) * m);
    const axis = b.parent < 0 || b.mono ? 0.7 : 1; // przewodnik po załamaniu na pąku wraca do pionu
    while (b.carry >= step) {
      b.carry -= step;
      if (b.bud) { dir = b.bud; b.bud = null; } // pierwszy odcinek po cięciu idzie tam, gdzie patrzy pąk
      else {
        const to = b.parent < 0 ? t.nat.lean : { x: 0, z: 0 }, g = sky ? 0.055 : 0;
        dir = norm({ x: dir.x * axis + to.x * (1 - axis) + (sky ? sky.x * g : 0) + drift('x', 1), y: dir.y + (dir.y > 0.85 ? Math.min(up, 0.01) : up) + (sky && dir.y < 0.85 ? sky.y * g : 0) + drift('y', 0.6),
          z: dir.z * axis + to.z * (1 - axis) + (sky ? sky.z * g : 0) + drift('z', 1) });
      }
      b.pts.push(add3(b.pts[b.pts.length - 1], dir, step));
      b.len += step;
    }
    b.r1 = Math.min(b.r1, 0.35);
  }
  /* Odchylenie od pionu w stopniach, od nasady do czubka. */
  const lean = (b) => { const a = b.pts[0], z = b.pts[b.pts.length - 1]; return (Math.atan2(Math.hypot(z.x - a.x, z.z - a.z), z.y - a.y) * 180) / Math.PI; };
  /* Pień leszczyny zbliża się do pionu: każdy odcinek zachowuje długość i traci część pochylenia (left = ile go zostaje),
     a boczne gałęzie przesuwają się razem z miejscem przyczepu. */
  function straighten(t, b, left) {
    const at = b.kids.map((k) => pointAt(b, t.branches[k].s0)), pts = [b.pts[0]];
    const n = b.pts.length - 1, step = b.len / n;
    for (let i = 1; i <= n; i++) {
      const a = b.pts[i - 1], z = b.pts[i], tilt = Math.atan2(Math.hypot(z.x - a.x, z.z - a.z), z.y - a.y) * left, az = Math.atan2(z.z - a.z, z.x - a.x);
      pts.push(add3(pts[i - 1], { x: Math.sin(tilt) * Math.cos(az), y: Math.cos(tilt), z: Math.sin(tilt) * Math.sin(az) }, step));
    }
    b.pts = pts;
    b.kids.forEach((k, i) => {
      const d = add3(pointAt(b, t.branches[k].s0), at[i], -1);
      t.subtree(t.branches[k]).forEach((x) => (x.pts = x.pts.map((p) => add3(p, d, 1))));
    });
  }
  /* Konary uginają się pod własnym ciężarem i owocami, a część ugięcia zostaje na stałe. Moment siły i sztywność drewna (E = 1,1 GPa) jak w MAppleT;
     ile z ugięcia się utrwala (soft), to przybliżenie. */
  function sag(t, b, weight, soft) {
    const n = b.pts.length - 1, ds = b.len / n, kids = b.kids.map((k) => t.branches[k]).filter((x) => !x.gone), at = kids.map((x) => pointAt(b, x.s0));
    const load = b.pts.map((p, i) => ({ p, m: i ? Math.PI * Math.pow(radiusAt(b, (i - 0.5) * ds), 2) * ds * 0.001 + b.fruit / n : 0 }));
    kids.forEach((x, i) => load.push({ p: at[i], m: weight[x.id] }));
    const pts = [b.pts[0]];
    let turn = 0;
    for (let i = 1; i <= n; i++) {
      const a = b.pts[i - 1], z = b.pts[i], d = norm(add3(z, a, -1)), flat = Math.hypot(d.x, d.z) || 0.001;
      if (i > 1 && i < n * 0.8) {
        let M = 0;
        load.forEach((q) => { const arm = ((q.p.x - a.x) * d.x + (q.p.z - a.z) * d.z) / flat; if (arm > 0) M += q.m * 9.81 * arm; });
        turn += Math.min(0.026, (soft * M * ds) / (1.1e5 * Math.PI * Math.pow(radiusAt(b, (i - 1) * ds), 4) / 4));
      }
      const now = Math.atan2(d.y, flat), tilt = Math.min(now, Math.max(-0.3, now - Math.min(turn, 0.09) * Math.min(1, (1 - i / n) / 0.35))); // sam koniec prostuje się z powrotem ku światłu
      pts.push(add3(pts[i - 1], { x: (d.x / flat) * Math.cos(tilt), y: Math.sin(tilt), z: (d.z / flat) * Math.cos(tilt) }, ds));
    }
    b.pts = pts;
    kids.forEach((x, i) => { const d = add3(pointAt(b, x.s0), at[i], -1); t.subtree(x).forEach((y) => (y.pts = y.pts.map((p) => add3(p, d, 1)))); });
  }
  /* Pąk, który obudzi się na nowy pęd: najchętniej bliżej końca, z boku lub z wierzchu, a nie od środka korony. */
  function wake(t, b, kids, gap, inner, sun) {
    const R = t.rand;
    for (let i = 0; i < 9; i++) {
      const s = b.len * (1 - (1 - inner) * R() * R() - 0.03), bud = Sad.lastBud(t, b, s + 0.3);
      if (!bud || radiusAt(b, bud.s) >= 5 || kids.some((k) => Math.abs(k.s0 - bud.s) < gap)) continue;
      if ((bud.u.y < -0.6 || Sad.budSide(b, bud) < 0) && R() < 0.75) continue;
      if (R() > 0.9 * thrive(sun.at(pointAt(b, bud.s)))) continue; // w cieniu większość pąków śpi dalej
      return bud;
    }
    return null;
  }
  /* Po cięciu wzrost rusza z ostatniego pąka, a kawałek nad nim zasycha. */
  function regrow(t, b) {
    b.bud = null; b.done = false;
    const cut = b.len, bud = Sad.lastBud(t, b, cut);
    if (!bud) { b.done = true; return null; }
    const top = { s: bud.s, d: dirAt(b, cut), l: cut - bud.s, r: radiusAt(b, cut) };
    truncate(b, bud.s);
    b.kids.forEach((k) => { const x = t.branches[k]; x.s0 = Math.min(x.s0, b.len); });
    b.scars = (b.scars || []).filter((c) => c.s < b.len).concat(top);
    b.bud = Sad.budDir(bud, 40); b.woke = true;
    return bud;
  }
  const drop = (t, b) => {
    t.subtree(b).forEach((x) => (x.gone = true));
    if (b.parent >= 0) t.branches[b.parent].kids = t.branches[b.parent].kids.filter((k) => k !== b.id);
  };

  /* ---------- jeden rok ---------- */
  /* id: scenariusz (np. 'pietnastolatek') albo gatunek, czyli jego najmłodsza roślina; mine: gotowe drzewo ze zdjęć. */
  function start(id, seed, mine, stock) {
    const from = LIFE[id] ? LIFE[id].from : id, tree = mine ? clone(mine, seed) : Sad.generate(from, seed, stock), age = mine ? mine.scenario.years : START[from], own = (mine || tree).scenario;
    if (mine) { tree.finish(); tree.scenario = own; }
    tree.sim = true;
    tree.scenario = Object.assign(scenario(tree, age), { limit: own.limit, stake: own.stake, brief: own.brief, tips: own.tips, spare: own.spare }, mine ? { name: own.name } : {});
    // zaniedbane stare rośliny startują już zagęszczone
    const dense = age >= 20 ? 0.7 : age >= 8 ? 0.3 : 0, neglect = age >= 20 ? 0.4 : 0;
    return { tree, seed, age, fresh: curve(life(tree.species.id, tree.stock).yield, age - 1) <= 0.2, crown: 1, dense, neglect, on: seed % 2 === 0, delay: 0, total: 0, hist: [], events: [], over: false };
  }

  function step(st, allCuts) {
    const old = st.tree, L = life(old.species.id, old.stock), age = st.age, bush = !!old.isBush;
    const cuts = Sad.effective(old, allCuts), rep = Sad.judge(old, cuts);
    const t = clone(old, st.seed * 31 + age * 977), R = t.rand, B = t.branches, N = (t.nat = Sad.nature(st.seed, old.species.id));
    const events = [], tell = (id, args, b) => events.push({ id, args: args || [], branch: b || null, year: age });
    const live = (b) => !b.gone && !b.dead;

    /* 1. Cięcie. */
    const keep = Sad.keep(old, cuts);
    let all = 0, lost = 0;
    /* Leszczyna na jeden pień: świeżo wybrany pęd albo pień z poprzednich lat. */
    const chosen = Sad.lone(old, keep), out = !chosen || age === 1 ? Sad.outside(old, keep) : [];
    const under = []; // czy gałąź siedzi na pędzie, który i tak nie rodzi
    old.branches.forEach((b) => {
      under[b.id] = idle(b) || (b.parent >= 0 && under[b.parent]);
      if (under[b.id] || out[b.id]) return;
      // jabłoń, grusza i śliwa rodzą głównie na krótkopędach starszego drewna, leszczyna na pędach jednorocznych
      const bears = bush ? 1 : b.kind === 'spur' ? 5 : b.age === 1 ? 0.1 : 0.25;
      const w = bears * (b.tag && b.tag.type === 'old' ? 0.25 : b.tag && !b.tag.zone ? 0.6 : 1); // stary pęd leszczyny i tak rodzi słabo
      all += Sad.mass(b, 0) * w; lost += Sad.mass(b, keep[b.id]) * w;
    });
    lost = all ? lost / all : 0;
    const heads = [], stubs = [], lateral = [], from = [];
    let leader = '';
    rep.items.forEach((i) => {
      const b = B[i.cut.b], at = i.pos.at;
      if (b.parent < 0) leader = i.verdict === 'good' || (b.tag && b.tag.type === 'leader' && i.verdict === 'soso') ? 'ok' : 'bad';
      else if (at === 'mid' && !b.dead && i.verdict !== 'good') heads.push(b);
      else if (at === 'stub') stubs.push(b);
      if (at === 'base') keep[b.id] = 0;
      if (at === 'lateral') lateral[b.id] = B[i.pos.to];
    });
    B.forEach((b) => {
      if (b.gone) return;
      if (keep[b.id] <= 0) return drop(t, b);
      if (keep[b.id] < b.len) {
        const s = keep[b.id];
        truncate(b, s);
        const heir = lateral[b.id];
        if (heir && keep[heir.id] > 0) { b.done = true; heir.lead = true; } else if (!b.dead) from[b.id] = regrow(t, b);
        const g = b.tag;
        if (g && g.type === 'blight' && s > g.site - 45) g.site = b.len * 0.7; // bakterie były już dalej, niż było widać
        else if (g && g.site != null && s <= g.site) b.tag = null;
        else if (g && (g.type === 'droop' || g.type === 'cross')) b.tag = null;
      }
    });
    const removed = rep.removed;
    const pole = chosen ? B[chosen.id] : Sad.mono(t); // pień leszczyny po cięciu
    if (chosen) { pole.mono = true; pole.tag = null; tell('monoStart', [], pole); }

    /* 2. Lato: światło i plon. */
    const sun = light({ isBush: bush, branches: B.map((b) => (b.gone ? Object.assign({}, b, { dead: true }) : b)) });
    let delay = st.delay;
    const youngEnd = (LIFE[old.species.id].age > 3 ? 9 : 7) + L.late;
    if (age <= youngEnd) {
      const limbs = Math.max(6, B.filter((b) => b.parent === 0 && live(b)).length);
      delay = clamp(delay + YOUNG.cut * (lost - 0.08) + YOUNG.head * Math.min(1, heads.length / limbs), -0.6, 3);
    }
    let dense = st.dense;
    if (age >= 6) dense = clamp(dense + (removed < 0.04 ? 0.14 : removed < 0.08 ? 0.02 : -0.2), 0, 1);
    // zaniedbanie 0..1: rośnie, gdy zostają kłopoty i prawie nic nie wycięto, a porządne cięcie je cofa
    const tended = removed >= 0.06 || rep.missed.length <= 2;
    const neglect = clamp((st.neglect || 0) + (tended ? -0.3 : age < 6 ? 0.07 : 0.2), 0, 1), crowded = B.length > L.busy;
    const swing = dense > 0.3 ? 0.45 * dense : 0; // przybliżenie: jak mocno plon skacze co drugi rok
    const alt = st.on ? 1 + swing * 0.35 : 1 - swing;
    const ill = B.filter((b) => !b.gone && b.tag && ['canker', 'blight', 'gum', 'bigbud'].includes(b.tag.type)).length;
    const rot = B.filter((b) => !b.gone && b.tag && b.tag.type === 'mummy').length;
    const health = 1 - Math.min(0.35, ill * 0.04 + rot * 0.015);
    // ile głównych gałęzi (pędów) niesie koronę wobec tego, ile w tym wieku powinno
    const mains = B.filter((b) => b.parent === (pole ? pole.id : 0) && live(b) && !idle(b) && b.kind !== 'spur').length;
    const frame = Math.min(1, mains / (pole ? 4 : bush ? 6 : old.isVase ? 5 : curve(L.frame, age)));
    const crown = st.crown * (1 - lost), sunny = 0.25 + 0.75 * Math.min(1, sun.share / L.bright);
    const fatal = rep.fatal || !B.some((b) => b.parent === 0 && live(b));
    const kg = fatal && !bush ? 0 : curve(L.yield, age - delay) * crown * (bush ? 1.25 : TYPICAL) * frame * sunny * alt * health * (bush ? 1 : 1 - L.hollow * Math.max(0, neglect - 0.25) / 0.75);
    // przybliżenie: owoc mniejszy w cieniu i przy przeładowaniu, trochę większy po przerzedzeniu
    const grams = L.grams * (0.7 + 0.3 * sunny) * (st.on ? 1 - 0.3 * swing : 1) * (1 + 0.1 * Math.min(1, removed / 0.25));
    const harvest = { age, kg, grams, count: Math.round((kg * 1000) / grams), sun: sun.share };
    const hist = st.hist.concat(harvest), total = st.total + kg;

    if (fatal && !bush) {
      tell('dead');
      const keepAll = t.finish(); keepAll.scenario = scenario(t, age + 1);
      return { tree: keepAll, seed: st.seed, fresh: st.fresh, age: age + 1, crown: 0, dense: 0, neglect: 0, on: true, delay, total, hist, events, rep, over: true };
    }
    if (st.fresh && kg > 0.2 && !st.hist.some((h) => h.kg > 0.2)) tell('first');
    if (kg > 0.2 && age >= 3 && delay < -0.1 && st.delay >= -0.1) tell('young');
    if (age <= youngEnd && lost > 0.2) tell('delay', [Math.round((chosen ? lost : removed) * 100)]);
    else if (lost > 0.12 && kg > 1) tell('smaller', [Math.round(lost * 100)]);
    if (swing && kg > 1) tell(st.on ? 'onYear' : 'offYear');
    if (neglect >= 0.4 && !tended && !bush) tell('thicket');
    if (sun.share < L.bright - 0.12) tell('shade', [Math.round((1 - sun.share) * 100)]);
    else if (age > 5 && removed > 0.04 && st.hist.length && sun.share > st.hist[st.hist.length - 1].sun + 0.02) tell('light', [Math.round(sun.share * 100)]);

    /* 3. Przyrost. */
    const next = age + 1, vigor = (1 + removed) * N.year(age), sky = (b) => sun.toward(b.pts[b.pts.length - 1]);
    // bez cięcia przewodnik z czasem ustępuje kilku górnym konarom, a korona robi się szeroka i okrągła
    const loss = bush ? 0 : neglect * clamp((age - N.fade) / 4, 0, 1), wide = { jablon: 0.75, grusza: 0.65, sliwa: 0.5, leszczyna: 0 }[old.species.id] * neglect;
    const limbs = () => B.filter((b) => b.parent === (pole ? pole.id : 0) && live(b) && !b.tag && b.kind === 'limb' && b.len > 45);
    const trunk = t.top;
    let trunkGrow = 0;
    const bareLeader = trunk.tag && trunk.tag.type === 'leader' && !leader;
    trunk.tag = null;
    if (!bush && !old.isVase) {
      const goal = curve(L.height, next) * (1 + L.rise * neglect);
      trunkGrow = (clamp((goal - trunk.len) * (age < 4 ? 0.8 : 0.35), 0, 60) + Math.max(0, curve(L.height, next) - curve(L.height, age)) * 0.6 + 7) * N.year(age) * (1 - 0.9 * loss);
      extend(t, trunk, trunkGrow, 0.012, 0.03);
      trunk.r0 = Math.max(trunk.r0, curve(L.trunk, next));
      if (loss > 0.15) {
        const tops = B.filter((b) => b.co && live(b)).length;
        const next = B.filter((b) => b.parent === 0 && live(b) && !b.co && !b.tag && b.kind === 'limb' && b.len > 40 && b.s0 > trunk.len * 0.35 && b.s0 < trunk.len * 0.85).sort((a, b) => Sad.vigor(b) - Sad.vigor(a))[0];
        if (next && tops < N.tops) next.co = true;
      }
    }
    trunk.age++;
    // wysokość ma granicę: im bliżej niej, tym krótsze przyrosty
    const roof = bush ? 1e9 : curve(L.height, next) * (1.12 + (L.roof - 1.12) * neglect), air = (b) => clamp((roof - b.pts[b.pts.length - 1].y) / (roof * 0.15), 0, 1);
    const depth = [];
    B.slice(1).forEach((b) => {
      depth[b.id] = b.parent === 0 ? 1 : depth[b.parent] + 1;
      if (b.gone) return;
      b.age++;
      if (b.dead || b.burnt) return;
      const type = b.tag && b.tag.type, p = B[b.parent];
      if (b.kind === 'spur' || type === 'broken') return;
      if (b === pole) {
        // przybliżenie: cienki pień traci w rok połowę pochylenia, gruby coraz mniej
        const was = lean(b);
        straighten(t, b, clamp(0.4 + 0.1 * b.r0, 0.45, 0.95));
        extend(t, b, (curve(L.stem, b.age) - b.len) * 0.7 * vigor, 0.012, 0.35);
        b.r0 = Math.max(b.r0, curve(L.stemR, b.age) * 1.5); // sam niesie całą koronę, więc jest grubszy niż pęd krzewu
        if (Math.round(was) > Math.round(lean(b)) && was >= 3) tell('upright', [Math.round(was), Math.round(lean(b))], b);
        return;
      }
      if (b.kind === 'stem') {
        extend(t, b, (curve(L.stem, b.age) * clamp(Sad.vigor(b), 0.75, 1.2) - b.len) * 0.7 * vigor * Math.min(1.1, 0.35 + 0.75 * thrive(sun.at(b.pts[b.pts.length - 1]))), 0.03 * Sad.twisty(b), -0.012);
        b.r0 = Math.max(b.r0, curve(L.stemR, b.age) * (type === 'weak' ? 0.6 : clamp(Sad.vigor(b), 0.7, 1.3)));
        return;
      }
      b.kind = 'limb';
      const host = radiusAt(p, b.s0), f = b.s0 / p.len, own = Sad.vigor(b), w = 0.04 * Sad.twisty(b);
      const lit = thrive(sun.at(b.pts[b.pts.length - 1])), room = 0.55 + 0.45 * lit; // światło przy końcu pędu: ile urośnie w tym roku i jak daleko w ogóle dojdzie
      if (type === 'water' || type === 'sucker') {
        if (b.len < (210 + 140 * neglect) * L.power) extend(t, b, R.r(30, 45) * L.power * air(b) * lit, 0.03, 0.03);
        b.r0 = Math.max(b.r0, Math.min(b.r0 * 1.6, type === 'sucker' ? 3 : host * 0.8));
      } else if (type === 'cross' || type === 'inward') b.r0 = Math.max(b.r0, Math.min(b.r0 * 1.15, host * 0.6));
      else if (type === 'competitor') { extend(t, b, trunkGrow, 0.02, 0.02); b.r0 = Math.max(b.r0, Math.min(b.r0 * 1.7, host * 0.85)); }
      else if (b.parent === 0) {
        const cone = 1.08 - 0.68 * f, dome = 1.02 - 0.5 * Math.abs(f - 0.5);
        const reach = curve(L.reach, next) * (cone + (dome - cone) * Math.max(loss, L.dome)) * (type === 'low' ? 0.7 : 1) * N.side(b.az) * (0.35 + 0.65 * own) * (1 + wide) * room;
        // końce rosną najsilniej, zwłaszcza w górze korony, i skręcają ku światłu
        const tip = b.len < reach * (1.1 + 0.4 * neglect) ? (8 + 16 * neglect) * (0.7 + 0.8 * f) : 0;
        const free = b.co && b.pts[b.pts.length - 1].y < curve(L.height, next) * (1 + L.rise * neglect);
        extend(t, b, Math.max(free ? 34 * own : 0, tip * own, clamp((reach - b.len) * 0.45, 0, 45)) * vigor * lit * air(b), w, type === 'steep' ? 0 : b.co ? 0.07 : UP, sky(b));
        b.r0 = Math.max(b.r0, Math.min(b.r0 * 1.35 + 0.05, host * (b.co ? 0.75 : b.strong || type === 'thick' ? 0.66 : type === 'steep' ? 0.55 : L.limb[0] + L.limb[1] * Math.min(1.3, own))));
      } else if (p === pole) {
        const reach = type === 'low' ? 60 : Math.min(175, p.len * 0.55 * (1.15 - 0.65 * f)) * (0.4 + 0.6 * own);
        extend(t, b, clamp((reach * room - b.len) * 0.45, 0, 45) * vigor * lit, w, UP, sky(b));
        b.r0 = Math.max(b.r0, Math.min(b.r0 * 1.35 + 0.05, host * 0.45));
      } else {
        // boczne bliżej końca gałęzi rosną mocniej niż te przy pniu
        const reach = Math.min(L.side, p.len * L.spread * (0.55 + 0.5 * f)) * (depth[b.id] > 2 ? 0.5 : 1) * (1 + 0.5 * neglect);
        extend(t, b, Math.max(b.woke ? R.r(14, 26) : 0, clamp((reach * room * own * (b.lead ? 1.6 : 1) - b.len) * 0.35, 0, L.fill ? 38 : 28)) * vigor * lit * air(b), w * 1.2, UP * 0.7, sky(b));
        b.r0 = Math.max(b.r0, Math.min(b.r0 * (L.fill ? 1.3 : 1.2), host * L.sub));
      }
    });

    B.forEach((b) => (b.woke = false));

    /* Ciężar drewna i owoców ugina konary. */
    if (!bush || pole) {
      const weight = [], rubs = new Set(B.filter((b) => !b.gone && b.tag && b.tag.partner != null).flatMap((b) => [b.parent, b.tag.partner]));
      const main = B.filter((b) => b.parent === (pole ? pole.id : 0) && live(b) && b.kind === 'limb'), span = main.reduce((a, b) => a + b.len, 0) || 1;
      for (let i = B.length - 1; i > 0; i--) { const b = B[i]; weight[i] = b.gone ? 0 : Math.PI * Math.pow((b.r0 + b.r1) / 2, 2) * b.len * 0.001 + b.kids.reduce((a, k) => a + (weight[k] || 0), 0); }
      const soft = { jablon: 0.17, grusza: 0.07, sliwa: 0.11, leszczyna: 0.08 }[old.species.id];
      main.forEach((b) => { b.fruit = (kg * b.len) / span; if (!b.co && b.len > 45 && !rubs.has(b.id) && !(b.tag && ['droop', 'broken', 'steep', 'competitor'].includes(b.tag.type))) sag(t, b, weight, soft); });
    }

    /* Nowe przyrosty i krótkopędy. */
    B.slice(1).forEach((b) => {
      const type = b.tag && b.tag.type;
      if (!live(b) || b.burnt || b.kind === 'spur' || b.kind === 'shoot' || b.len < 26 || depth[b.id] > (L.fill || (neglect > 0.5 && !bush && !crowded) ? 3 : 2)) return;
      if (['sucker', 'broken', 'sprout', 'cross', 'inward', 'low'].includes(type) || (type === 'water' && b.age < 3)) return;
      const kids = b.kids.map((k) => B[k]).filter((k) => !k.gone), main = depth[b.id] === 1 || b.parent === (pole ? pole.id : -1);
      const spurs = kids.filter((k) => k.kind === 'spur').length, shoots = kids.length - spurs;
      const wantSh = main ? Math.min(b === pole ? 9 : b.kind === 'stem' ? 12 : L.fill ? 9 : 6, Math.round(b.len / 26)) : b.len > 40 ? (L.fill && depth[b.id] === 2 ? Math.min(4, Math.round(b.len / 32)) : 1) : 0;
      const extra = crowded || b.kind === 'stem' ? 0 : Math.round((main ? 6 : 2.6) * neglect); // niecięte drobne gałązki tylko się mnożą
      const wantSp = type === 'steep' || type === 'water' ? 1 : main ? Math.min(L.fill ? 8 : 11, Math.round(b.len / 14)) : L.fill && depth[b.id] === 2 ? Math.min(6, 2 + Math.round(b.len / 25)) : 3;
      const free = (gap) => { for (let i = 0; i < 6; i++) { const f = R.r(0.25, 0.92); if (radiusAt(b, b.len * f) < 5 && !kids.some((k) => Math.abs(k.s0 - b.len * f) < gap)) return f; } return 0; };
      for (let i = 0; i < Math.min(2 + (extra > 2), wantSh + extra - shoots); i++) {
        if (b !== pole) {
          const stem = b.kind === 'stem', bud = wake(t, b, kids, stem ? 8 : 6, stem ? 0.4 : 0.3, sun); if (!bud || (!bush && pointAt(b, bud.s).y > roof)) continue;
          const f = bud.s / b.len, dir = Sad.budDir(bud, stem ? R.r(28, 52) : R.r(40, 68) - 14 * f);
          kids.push(t.add(b, bud.s, { kind: 'shoot', dir, az: Math.atan2(dir.z, dir.x), len: Math.max(6, R.r(12, 34) * (stem ? 1.45 : 0.6 + 0.9 * f) * Math.min(1.3, 0.25 + 0.75 * thrive(sun.at(pointAt(b, bud.s))))), r: Math.min(0.32, radiusAt(b, bud.s) * 0.7), up: 0.3, age: 1 }));
          continue;
        }
        const f = free(8); if (!f) continue;
        {
          const low = b.len * f < 50;
          if (low && R() < 0.6) continue; // dół pnia budzi się rzadziej
          const kin = kids.filter((k) => k.kind !== 'spur'), az = kin.length ? kin[kin.length - 1].az + GOLD + R.r(-0.3, 0.3) : R.r(0, 6.28);
          kids.push(t.add(b, b.len * f, { kind: 'shoot', az, angle: R.r(42, 62), len: R.r(26, 42), r: Math.min(0.4, radiusAt(b, b.len * f) * 0.6), up: 0.2, age: 1, tag: low ? { type: 'low' } : null }));
          continue;
        }
      }
      for (let i = 0; i < Math.min(3, wantSp - spurs); i++) {
        const f = free(3); if (!f || R() > 2 * thrive(sun.at(pointAt(b, b.len * f)))) continue;
        t.add(b, b.len * f, { kind: 'spur', az: b.az + R.r(-2.2, 2.2), angle: R.r(25, 100), len: R.r(2.5, 6), n: 2, r: Math.min(0.32, radiusAt(b, b.len * f) * 0.7), r1: 0.2, age: 1 });
      }
    });

    /* 4. Odpowiedź na cięcia. */
    heads.slice(0, 16).forEach((b) => {
      if (b.gone) return;
      // najwyższy pąk przedłużył gałąź, a budzą się też następne pod nim, każdy w swoją stronę
      const first = from[b.id]; if (!first) return;
      const thin = radiusAt(b, first.s) < 0.5;
      for (let i = first.i - 1, n = thin ? 1 : 1 + Math.round(R()); i >= Math.max(0, first.i - 6) && n > 0; i--) {
        const bud = Sad.budAt(t, b, i);
        if (bud.s < b.collar + 1) break;
        if (!thin && bud.u.y < -0.2) continue; // na grubej gałęzi wilki dają pąki z wierzchu, dolne śpią dalej
        const dir = Sad.budDir(bud, thin ? 42 : 50); n--;
        t.add(b, bud.s, { kind: 'shoot', dir, az: Math.atan2(dir.z, dir.x), len: thin ? R.r(12, 22) : R.r(50, 85), r: Math.max(0.2, Math.min(0.5, radiusAt(b, bud.s) * 0.7)), up: thin ? 0.3 : 1.6, wobble: 0.04, age: 1, tag: thin ? null : { type: 'water' } });
      }
    });
    if (heads.length) tell('heading', [heads.length], heads.find((b) => !b.gone));
    const inner = heads.filter((b) => !b.gone && from[b.id] && Sad.budSide(old.branches[b.id], from[b.id]) < 0);
    if (inner.length) tell('budIn', [inner.length], inner[0]);
    let dried = 0;
    stubs.forEach((b) => {
      if (b.gone) return;
      const type = b.tag && b.tag.type;
      if (type === 'thick') { b.tag = null; b.strong = false; return; }
      t.kill(b); if (b.kind !== 'stem') dried++;
    });
    if (dried) tell('stub', [dried], stubs.find((b) => !b.gone));
    if (leader === 'bad') {
      const first = from[0];
      for (let i = 1; first && i <= 3 && first.i - i >= 0; i++) { const bud = Sad.budAt(t, trunk, first.i - i); t.add(trunk, bud.s, { kind: 'limb', az: Math.atan2(bud.u.z, bud.u.x), angle: R.r(14, 22), len: R.r(45, 65), r: 0.5, up: 0.2, wobble: 0.04, age: 1, tag: { type: 'competitor' } }); }
      tell('topCut', [], trunk);
    }

    const vase = old.isVase;
    if (!bush) {
      /* Nowe gałęzie na świeżym odcinku przewodnika. */
      const mine = B.filter((b) => b.parent === 0 && live(b) && !(b.tag && ['sucker', 'low'].includes(b.tag.type)));
      let s = Math.max(L.clear, ...mine.map((b) => b.s0)), az = (mine.length ? mine[mine.length - 1].az : 0) + GOLD;
      if (bareLeader) { s = Math.max(s + 45, trunk.len - 55); tell('leaderLeft', [], trunk); } else if (leader === 'ok' && age === 1) tell('leaderCut', [], trunk);
      const gap = L.gap[age < 5 ? 0 : age < 12 ? 1 : 2];
      // pąki budzą się głównie tuż pod szczytem zeszłorocznego przyrostu, więc gałęzie stoją grupkami, a pod nimi zostają przerwy
      const lo = s + 6, hi = trunk.len - 14, count = vase ? 0 : Math.max(0, Math.round((hi - s) / gap)), spots = [];
      for (let i = 0; i < count; i++) spots.push(hi - (hi - lo) * Math.pow((i + R.r(0.1, 0.9)) / count, 1.35));
      for (const at of spots.sort((a, b) => a - b)) {
        s = at;
        // z kilku pąków wygrywa ten, który ma najwięcej miejsca dookoła
        const near = B.filter((b) => b.parent === 0 && live(b) && Math.abs(b.s0 - s) < 45), free = (x) => Math.min(3.2, ...near.map((b) => Math.abs(Math.atan2(Math.sin(b.az - x), Math.cos(b.az - x)))));
        az = [0, 1, 2].map(() => R.r(0, 6.28)).sort((a, b) => free(b) - free(a))[0];
        const steep = R() < L.steep && age > 1;
        const b = t.add(trunk, s, { kind: 'limb', az, angle: steep ? R.r(18, 25) : R.r(...L.angle), len: R.r(20, 32) + (steep ? 20 : 0), r: Math.min(0.42, radiusAt(trunk, s) * 0.42), up: 0.15, wobble: 0.06, age: 1, tag: steep ? { type: 'steep' } : null });
        b.strong = !steep && age > 2 && R() < 0.14;
      }
      // ogołocony przewodnik potrafi obudzić śpiące pąki, ale powoli
      if (!vase && mains < curve(L.frame, age) && age > 1 && age < 45) {
        const f = R.r(0.25, 0.7), at = Math.max(L.clear + 5, trunk.len * f);
        t.add(trunk, at, { kind: 'limb', az: R.r(0, 6.28), angle: R.r(...L.angle), len: R.r(20, 32), r: Math.min(0.4, radiusAt(trunk, at) * 0.4), up: 0.15, wobble: 0.06, age: 1 });
      }
      if (!vase && R() < (age < 9 ? 0.45 : 0.15) && leader !== 'bad' && !B.some((b) => live(b) && b.tag && b.tag.type === 'competitor')) {
        t.add(trunk, trunk.len - R.r(45, 55), { kind: 'limb', az: R.r(0, 6.28), angle: 15, len: 50, r: Math.min(0.5, radiusAt(trunk, trunk.len - 50) * 0.7), up: 0.2, wobble: 0.04, age: 1, tag: { type: 'competitor' } });
      }
      B.forEach((b) => { if (!vase && live(b) && !b.tag && b.parent === 0 && b.s0 > trunk.len * L.thick[0] && b.r0 > L.thick[1] * radiusAt(trunk, b.s0)) b.tag = { type: 'thick' }; });

      /* Wilki: tym więcej, im mocniejsze cięcie. */
      const hosts = limbs().filter((b) => vase || b.s0 < trunk.len * 0.75);
      const n = hosts.length ? Math.min(14, Math.round((removed * (age < 8 ? 5 : 13) + (removed > rep.limit ? 3 : 0)) * R.r(0.85, 1.15) + (age > 4 ? R.r(0, 0.9) : 0) + (crowded ? 0 : neglect * 6))) : 0;
      // bez cięcia wilki wybijają z grzbietów konarów, tym więcej, im bardziej drzewo zdziczało
      // z dwóch miejsc wygrywa to, do którego dochodzi więcej światła
      const spot = (i) => { const h = hosts[i % hosts.length], f = R.r(0.2, 0.6); return { h, f, l: sun.at(pointAt(h, h.len * f)) }; };
      for (let i = 0; i < n; i++) { const a = spot(i * 2 + age), b = spot(i * 2 + age + 1), w = a.l > b.l ? a : b; t.water(w.h, w.f, 0.85 * L.power * (0.6 + 0.4 * Math.min(1, thrive(w.l)))); }
      if (n > 1 && removed > 0.08) tell(rep.over > 0 ? 'regrowMax' : 'regrow', [Math.round(removed * 100), n], B[B.length - 1]);
      // przy odmładzaniu kilka zostawionych wilków po trzech latach staje się nowymi gałęziami
      const spare = old.scenario.spare;
      if (spare && spare.type === 'water') B.filter((b) => live(b) && b.age >= 3 && b.tag && b.tag.type === 'water').slice(0, spare.n).forEach((b) => (b.tag = null));
      const fat = B.filter((b) => live(b) && b.age > 1 && b.tag && b.tag.type === 'water');
      if (fat.length > (spare && spare.type === 'water' ? spare.n : 0)) tell('waterOld', [fat.length], fat[0]);

      const suckers = B.filter((b) => live(b) && b.tag && b.tag.type === 'sucker');
      if (suckers.length) tell('suckerLeft', [], suckers[0]);
      if (suckers.length < 3 && R() < L.sucker) t.sucker();
    } else {
      /* Krzew: odrosty zostawione w zeszłym roku wchodzą do szkieletu. */
      const stems = B.filter((b) => b.kind === 'stem' && live(b) && b !== pole);
      let good = stems.filter((b) => !b.tag).length;
      if (pole) {
        // przy jednym pniu każdy pęd z ziemi jest odrostem, a pędy na dole pnia są zbędne
        stems.forEach((b) => { if (!b.tag || b.tag.type === 'weak') b.tag = { type: 'sprout' }; });
        B.forEach((b) => { if (b.parent === pole.id && live(b) && !b.tag && b.kind !== 'spur' && b.s0 < 50) b.tag = { type: 'low' }; });
        const hosts = limbs();
        for (let i = 0, k = hosts.length ? Math.round(removed * 10) : 0; i < Math.min(4, k); i++) t.water(hosts[(i * 2 + age) % hosts.length], R.r(0.2, 0.6), 0.85);
      } else stems.filter((b) => b.tag && b.tag.type === 'sprout').forEach((b) => (b.tag = good++ < 10 ? null : { type: 'weak' }));
      if (!pole) stems.filter((b) => !b.tag && b.age >= 8).sort((a, b) => b.age - a.age).slice(0, Math.max(0, 2 - stems.filter((b) => b.tag && b.tag.type === 'old').length))
        .forEach((b, i) => { b.tag = { type: 'old' }; if (!i) tell('oldStem', [], b); });
      const n = clamp(Math.round((3 + R() + removed * 5) * sun.share), 2, Math.max(2, 30 - stems.length)), ring = Math.min(26, 10 + age);
      for (let i = 0; i < n; i++) t.stem(R.r(0, 6.28), R.r(ring * 0.4, ring), { angle: R.r(6, 24), len: R.r(75, 110), r: 0.5, age: 1, tag: { type: 'sprout' } });
      tell(pole ? 'sproutsMono' : 'sproutsBack', [n], B[B.length - 1]);
    }

    /* 5. Niewyleczone kłopoty i zwykły pech. */
    const tagged = (...types) => B.filter((b) => live(b) && b.tag && types.includes(b.tag.type));
    const pickLimb = () => { const l = bush && !pole ? B.filter((b) => b.kind === 'stem' && live(b) && !b.tag && b.age > 1) : limbs().filter((b) => !b.co); return l.length ? R.pick(l) : null; };
    const DIS = { jablon: 'canker', grusza: 'blight', sliwa: 'gum' }[old.species.id];
    const infect = (b, id) => { if (b && b.len > 40) { t[DIS](b); tell(id, [], b); } };
    if (kg > 6) tagged('steep', 'competitor').forEach((b) => { if (b.age > 3 && R() < 0.3) { t.snap(b); tell('broke', [], b); } });
    if (DIS) {
      tagged(DIS).forEach((b) => {
        b.ill = (b.ill || 0) + 1;
        if (b.ill >= 2) { t.kill(b); tell('sickDead', [], b); }
        if (R() < 0.3) infect(pickLimb(), 'spread');
      });
      if (tagged('cross').some((b) => b.age > 2 && R() < 0.3)) infect(pickLimb(), 'crossWound');
      else if (age > 3 && R() < 0.07 + 0.12 * Math.min(4, dried)) infect(pickLimb(), 'sick');
      if (kg > 3 && R() < 0.3 + 0.12 * rot) { const h = pickLimb(); if (h) t.mummy(h); }
    } else if (R() < 0.1 && tagged('bigbud').length < 3) { const h = pickLimb(); if (h && h.len > (pole ? 80 : 120)) t.bigbud(h); }
    if (age >= 3 && tagged('cross').length < 4 + 6 * neglect && R() < 0.3 + 0.5 * neglect) t.cross(bush && !pole ? B.filter((b) => b.kind === 'stem' && live(b) && b.age > 1) : limbs());
    if (age >= 4 && tagged('inward').length < 3 + 5 * neglect && R() < 0.22 + 0.5 * neglect) { const h = pickLimb(); if (h && Math.hypot(h.pts[h.pts.length - 1].x, h.pts[h.pts.length - 1].z) > 40) t.inward(h); }

    /* 6. Cień zabija gałęzie dopiero po dwóch latach. */
    let killed = 0;
    B.forEach((b) => {
      if (!live(b) || b.kind === 'spur' || b.parent < 0 || b === pole || b.age < 3) return;
      b.dark = sun.of[b.id] != null && sun.of[b.id] < 0.2 ? (b.dark || 0) + 1 : 0;
      // cienkie gałązki po prostu odpadają
      if (b.dark >= 2 && b.parent > 0 && b.kind !== 'stem' && !b.tag && b.r0 <= 0.5 && sun.of[b.id] < 0.13) return drop(t, b);
      if (b.age < 4) return;
      if (b.dark >= 2 && !b.tag && killed < 2 && (b.parent === 0 || b.r0 > 0.5)) { t.kill(b); killed++; if (killed === 1) tell('shadeDead', [], b); }
    });

    if (!bush && !vase && next >= 6 && trunk.len > curve(L.height, next) * 1.12) {
      const goal = curve(L.height, next) * 0.88;
      const to = limbs().filter((b) => b.s0 > trunk.len * 0.6 && b.s0 < trunk.len * 0.92).sort((a, b) => Math.abs(a.s0 - goal) - Math.abs(b.s0 - goal))[0];
      if (to) { trunk.tag = { type: 'top', zone: [to.s0, to.s0 + 14], ideal: to.s0 + 3.5 }; tell('tall', [], trunk); }
    }

    // drobne martwe drewno po kilku latach samo opada
    B.forEach((b) => { if (!b.gone && b.dead) { b.dry = (b.dry || 0) + 1; if (b.dry > (b.r0 < 1.2 ? 2 : 4) && b.r0 < 3) drop(t, b); } });

    /* 7. Porządki: numeracja i oznaczenia, które straciły sens. */
    B.forEach((b) => {
      const g = b.tag;
      if (g && g.partner != null && (B[g.partner].gone || B[g.partner].len < g.touch)) b.tag = null;
      if (g && g.rep != null && B[g.rep].gone) b.tag = null;
    });
    t.finish();
    t.scenario = scenario(t, next);
    // wilki mogły w tym samym roku zamrzeć razem z gałęzią, na której rosły
    if (!B.some((b) => live(b) && b.tag && b.tag.type === 'water')) events.splice(0, events.length, ...events.filter((e) => e.id !== 'waterOld'));
    events.forEach((e) => { e.branch = e.branch && !e.branch.gone ? e.branch.id : null; });
    return {
      tree: t, seed: st.seed, fresh: st.fresh, age: next, crown: crown + (1 - crown) * (age <= youngEnd ? YOUNG.heal : bush ? 1 : 0.4), dense, neglect, on: !st.on, delay, total, hist, events, rep,
      over: next > L.end,
    };
  }

  /* Wzorcowy rok: usunąć kłopoty, a w owocującej koronie dołożyć drobne prześwietlenie w najciemniejszych miejscach. */
  function yearPlan(st, one) {
    const tree = st.tree, cuts = one ? toPole(tree) : Sad.plan(tree);
    if (tree.isBush || st.age < 6) return cuts;
    const sun = light(tree).of, B = tree.branches;
    const small = B.filter((b) => b.parent > 0 && b.kind === 'limb' && !b.tag && !b.dead && !B[b.parent].tag && b.r0 < 0.7 && b.len > 12)
      .sort((a, b) => sun[a.id] - sun[b.id]);
    while (small.length && Sad.removedFraction(tree, cuts) < 0.1) { const b = small.shift(); cuts.push({ b: b.id, s: b.collar }); }
    return Sad.effective(tree, cuts);
  }

  /* Przejście na jeden pień: zostaje najmocniejszy i najprostszy pęd, po posadzeniu skrócony na wysokość przyszłej korony. */
  function toPole(tree) {
    const stems = tree.branches.filter((b) => b.kind === 'stem' && !b.dead), rank = (b) => (b.tag ? 100 : 0) + lean(b) - b.r0 * 10;
    const best = stems.slice().sort((a, b) => rank(a) - rank(b))[0];
    const cuts = tree.branches.filter((b) => b.kind === 'stem' && b !== best).map((b) => ({ b: b.id, s: b.collar }));
    if (best.age === 1 && best.len > 90) cuts.push({ b: best.id, s: 84 });
    return cuts;
  }

  /* Trzy drzewa z tej samej sadzonki: Twoje, cięte wzorcowo i nigdy niecięte. */
  function lifeStart(id, seed, mine, stock) {
    return { me: start(id, seed, mine, stock), model: start(id, seed, mine, stock), wild: start(id, seed, mine, stock) };
  }
  function lifeStep(life, cuts) {
    const me = step(life.me, cuts), m = life.model;
    // wzorcowe drzewo prowadzimy w tej samej formie co Twoje, żeby porównanie miało sens
    const one = me.events.some((e) => e.id === 'monoStart') && !Sad.mono(m.tree) && !!m.tree.isBush;
    return { me, model: step(m, yearPlan(m, one)), wild: step(life.wild, []) };
  }

  Object.assign(Sad, { lean, scenario, curve, LIFE, life, START, EVENTS, SOURCES, light, years, yearPlan, eventText, growStart: start, growStep: step, lifeStart, lifeStep });
})();
