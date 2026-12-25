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

  const spotFor = (tree, type, spot) => T(type === 'low' && tree.stock === 'silna' ? 'Pęd wyrasta z pnia niżej niż ok. 120 cm nad ziemią, pod właściwą koroną.' : spot);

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
        parts: [[T('Po czym poznać'), spotFor(tree, type, spot)], [T('Gdzie ciąć'), T(how)]], after: [T('Dlaczego'), p.why],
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

  /* Uzasadnienia przed cięciem: opisy z PROBLEMS mówią o cięciu już wykonanym. */
  const REASON = {
    competitor: 'Drzewo ma mieć jeden wyraźny wierzchołek. Ten pęd ściga się z przewodnikiem i zabiera mu siłę.',
    thick: 'Tak silna gałąź u góry zabiera wzrost przewodnikowi i zacienia dół. Po jej wycięciu światło dotrze do niższych pięter.',
    cross: 'Tarcie otwiera w korze rany, przez które wchodzą choroby. Wycięcie jednej z gałęzi kończy ocieranie i rozluźnia koronę.',
    inward: 'Środek ma być jasny i przewiewny: liście szybciej schną po deszczu, a światło dociera do gałęzi, które rodzą.',
    canker: 'Usuniesz całe ognisko infekcji, zanim zarazi inne gałęzie. Wyciętą gałąź najlepiej spalić.',
    blight: 'Usuniesz bakterie razem z zapasem zdrowego drewna, bo w środku sięgają dalej, niż widać. Gałąź spal, a sekator odkaź przed następnym cięciem.',
    gum: 'Guma wycieka tam, gdzie choruje drewno pod korą. Cięcie przed tym miejscem usunie cały chory odcinek.',
    mummy: 'Zaschnięty owoc przechowuje zarodniki brunatnej zgnilizny. Zdejmując go teraz, chronisz tegoroczne owoce.',
    lean: 'Orzechy z leżącego pędu gniją w trawie i trudno je zebrać. Po wycięciu siła pójdzie w pędy, które rosną w górę.',
    bigbud: 'W rozdętych pąkach zimują tysiące szpecieli. Wycięte przed wiosną nie rozejdą się po krzewie. Gałązkę spal.',
  };

  /* Podpowiedzi: co jeszcze warto wyciąć po dotychczasowych cięciach, od najpilniejszego.
     full = coś zostało, ale nie mieści się już w bezpiecznej granicy na ten rok. */
  const CHECK = 'Kąt odczytany z jednego zdjęcia może mylić. Stań z boku drzewa: jeśli gałąź wyraźnie odchyla się do przodu albo do tyłu, zostaw ją.';
  function advise(tree, plan, cuts) {
    const keep = Sad.keep(tree, cuts), before = Sad.removedFraction(tree, cuts), sun = tree.sim ? Sad.light(tree).of : [];
    const weight = (c) => { const g = tree.branches[c.b].tag; return g ? Sad.PROBLEMS[g.type].w : 0; };
    const one = Sad.lone(tree, keep); // został jeden pęd: to przyszły pień, więc go nie ruszamy
    const left = plan.filter((c) => {
      const g = tree.branches[c.b].tag;
      if (one && c.b === one.id) return false;
      return keep[c.b] > c.s + 0.5 && !(g && g.partner != null && keep[g.partner] < g.touch);
    }).sort((a, b) => weight(b) - weight(a));
    const out = [];
    left.forEach((cut) => {
      const takes = Sad.removedFraction(tree, cuts.concat(cut)) - before;
      if (before + takes > tree.scenario.limit) return;
      const g = tree.branches[cut.b].tag, percent = Math.round(takes * 100);
      const cost = percent < 1 ? T('To cięcie zabierze mniej niż 1% korony.') : T('To cięcie zabierze ok. {0}% korony.', percent);
      if (g) {
        const p = Sad.info(tree, g.type), [, spot, how] = GUIDE.find((x) => x[0] === g.type);
        out.push({ cut, title: p.name, parts: [...(g.check ? [[T('Zanim zetniesz'), T(CHECK)]] : []), [T('Po czym poznać'), spotFor(tree, g.type, spot)], [T('Gdzie ciąć'), T(how)], [T('Dlaczego warto'), REASON[g.type] ? T(REASON[g.type]) : p.why], [T('Co, jeśli zostawisz'), p.left], [null, cost]] });
      } else {
        out.push({ cut, title: T('Drobna gałązka w gęstym miejscu'), parts: [
          [T('Po czym poznać'), T('Rośnie w zagęszczonej części korony i dostaje ok. {0}% pełnego słońca.', Math.round((sun[cut.b] == null ? 1 : sun[cut.b]) * 100))],
          [T('Gdzie ciąć'), T(BASE)],
          [T('Dlaczego warto'), T('Lekkie prześwietlanie co roku wpuszcza światło do środka. Pąki kwiatowe i duże owoce potrzebują co najmniej 30% pełnego słońca.')],
          [T('Co, jeśli zostawisz'), T('W tym roku nic złego. Bez prześwietlania korona z czasem się zagęści, a plon zacznie skakać co drugi rok.')],
          [null, cost]] });
      }
    });
    return { list: out, full: left.length > out.length };
  }

  Object.assign(Sad, { lesson, advise, GUIDE, REASON });
})();
