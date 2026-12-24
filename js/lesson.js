/* Tryb pokazowy: z wzorcowego cięcia układa kolejne kroki lekcji. */
(function () {
  const Sad = globalThis.Sad;
  const { T } = Sad;

  const BASE = 'U nasady, tuż za obrączką, czyli zgrubieniem, z którego gałąź wyrasta. Ani równo z pniem, ani z czopem.';
  const GROUND = 'Tuż przy ziemi, bez zostawiania kikuta.';

  /* Kolejność jak w sadzie: najpierw zdrowie, potem kształt, na końcu przerzedzanie i wysokość.
     spot = po czym poznać, how = gdzie ciąć. */
  const GUIDE = [
    ['dead', 'Kora jest szara i matowa, nie ma ani jednego pąka, a gałązki łamią się z trzaskiem.', BASE],
    ['blight', 'Końcówka jest czarna, jakby ktoś ją opalił, i wiszą na niej zaschnięte liście.', 'Co najmniej 50 cm przed czarnym odcinkiem. Tu najbezpieczniej wyciąć całą gałąź u nasady.'],
    ['canker', 'Na korze jest zapadnięta, brunatna rana otoczona zgrubiałym wałkiem.', 'W zdrowym drewnie, przed raną. Tu u nasady gałęzi.'],
    ['gum', 'Z kory wypływają bursztynowe krople gumy.', 'W zdrowym drewnie, przed wyciekiem. Tu u nasady gałęzi.'],
    ['broken', 'Gałąź nagle załamuje się w dół, a w miejscu złamania widać jasne, poszarpane drewno.', 'W zdrowym drewnie, przed złamaniem. Tu u nasady.'],
    ['bigbud', 'Pąki są kuliste i rozdęte, wyraźnie większe od pozostałych.', 'U nasady całej gałązki.'],
    ['mummy', 'Brązowy, pomarszczony owoc z zeszłego roku nadal wisi na gałęzi.', 'Razem z krótkopędem, na którym wisi.'],
    ['sucker', 'Pęd wyrasta z samego dołu pnia, spod miejsca szczepienia, i pnie się prosto w górę.', 'Przy samym pniu, najniżej jak się da.'],
    ['low', 'Pęd wyrasta z pnia niżej niż ok. 50 cm nad ziemią.', BASE],
    ['lean', 'Pęd leży prawie poziomo, tuż nad trawą.', GROUND],
    ['competitor', 'Tuż pod wierzchołkiem rośnie drugi pęd, prawie równoległy do przewodnika i podobnie długi.', BASE],
    ['steep', 'Kąt między gałęzią a pniem jest bardzo ostry, wygląda jak wąska litera V.', BASE],
    ['thick', 'Gałąź w górnej części korony ma ponad połowę grubości przewodnika.', 'U nasady. Przy tak grubej gałęzi może też zostać krótki, skośny czop.'],
    ['old', 'Pęd jest wyraźnie grubszy i szary, a boczne gałązki ma tylko na samej górze.', GROUND],
    ['inward', 'Gałąź zawraca i rośnie w poprzek środka korony, zamiast na zewnątrz.', BASE],
    ['cross', 'Dwie gałęzie stykają się i ocierają o siebie. Wycina się tę, która rośnie w poprzek.', BASE],
    ['droop', 'Gałąź wygina się łukiem w dół, a na jej grzbiecie wyrosło młodsze, wzniesione odgałęzienie.', 'Tuż za młodszym odgałęzieniem: ono przejmie rolę końcówki.'],
    ['weak', 'Pęd jest cienki i o połowę niższy od pozostałych.', GROUND],
    ['sprout', 'Cienkie, proste, jednoroczne pędy wyrastające wprost z ziemi.', GROUND],
    ['water', 'Długi, gładki pęd wystrzeliwuje pionowo z grzbietu gałęzi.', 'U samej nasady. Skrócony wilk odbije kilkoma nowymi.'],
    ['top', 'Czub wyrósł wysoko ponad resztę korony i ją zacienia.', 'Tuż nad silną boczną gałęzią, która zostanie nowym wierzchołkiem.'],
    ['leader', 'Nad najwyższym pędem bocznym sterczy długi, goły odcinek przewodnika.', '30–70 cm nad najwyższym zostawionym pędem bocznym.'],
  ];

  function lesson(tree) {
    const cuts = Sad.ideal(tree), sc = tree.scenario, steps = [];
    const cutIds = new Set(cuts.map((c) => c.b));
    const removed = Math.round(Sad.removedFraction(tree, cuts) * 100);

    steps.push({ kind: 'text', title: `${T(tree.species.name)}, ${T(sc.age)}`, parts: [[null, T(sc.brief)], [null, T('Zanim padnie pierwsze cięcie, obejdź roślinę dookoła i poszukaj kłopotów.')]] });

    const healthy = tree.branches.filter((b) => b.parent === 0 && !b.tag && (b.kind === 'stem' || b.kind === 'limb'));
    steps.push({
      kind: 'text', title: tree.isBush ? T('Te pędy zostają') : T('Te gałęzie zostają'), glow: healthy.map((b) => b.id),
      parts: [[null, tree.isBush
        ? T('Młode, mocne pędy rozłożone dookoła i skierowane na zewnątrz. To szkielet krzewu i to one dadzą orzechy.')
        : tree.isVase
          ? T('Pięć głównych konarów rozłożonych jak miska. Środek zostaje pusty, żeby wpadało tam światło.')
          : T('Szeroki kąt, rozłożenie dookoła pnia, dół dłuższy niż góra. Na takich gałęziach rosną {0}, więc nie skracaj ich i nie wycinaj.', T(tree.species.fruit))]],
    });

    GUIDE.forEach(([type, spot, how]) => {
      const group = cuts.filter((c) => tree.branches[c.b].tag.type === type);
      if (!group.length) return;
      const p = Sad.info(tree, type);
      steps.push({
        kind: 'cut', type, cuts: group, title: p.name + (group.length > 1 ? ` (${group.length})` : ''),
        parts: [[T('Po czym poznać'), T(spot)], [T('Gdzie ciąć'), T(how)]], after: [T('Dlaczego'), p.why],
      });
    });

    const spare = sc.spare;
    if (spare) {
      const keep = Sad.keep(tree, cuts);
      const left = tree.branches.filter((b) => b.tag && b.tag.type === spare.type && !cutIds.has(b.id) && keep[b.id] > 0);
      if (left.length) steps.push({
        kind: 'text', title: spare.type === 'water' ? T('Kilka wilków zostaje') : T('Kilka odrostów zostaje'), glow: left.map((b) => b.id),
        parts: [[null, spare.type === 'water'
          ? T('Przy odmładzaniu nie wycina się wszystkich naraz. Te można przygiąć do poziomu i za kilka lat będą z nich nowe, owocujące gałęzie.')
          : T('To następcy. Za kilka lat zastąpią pędy, które się zestarzeją, więc co roku zostawia się dwa, trzy.')]],
      });
    }
    steps.push({
      kind: 'end', title: T('Gotowe'),
      parts: [[null, T('Zdjęte {0}% korony, a bezpieczna granica to ok. {1}%. Zdrowy szkielet został nietknięty.', removed, Math.round(sc.limit * 100))],
        [null, tree.isBush ? T('Spróbuj teraz przyciąć ten sam krzew samodzielnie.') : T('Spróbuj teraz przyciąć to samo drzewko samodzielnie.')]],
    });
    return steps;
  }

  Object.assign(Sad, { lesson, GUIDE });
})();
