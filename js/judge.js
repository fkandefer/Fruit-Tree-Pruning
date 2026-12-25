/* Ocena cięć. Cięcie = { b: id gałęzi, s: odległość od nasady w cm }.
   Oceniany jest stan końcowy, więc kolejność cięć nie ma znaczenia,
   a cięcie poprawione późniejszym (bliżej nasady) nie liczy się osobno. */
(function () {
  const Sad = globalThis.Sad;
  const { radiusAt, T } = Sad;

  const PROBLEMS = {
    leader: { w: 1, name: 'Za długi przewodnik',
      why: 'Skrócony przewodnik wybije pędy na właściwej wysokości, a drzewko z przyciętymi korzeniami łatwiej się przyjmie.',
      left: 'Nieskrócony po posadzeniu przewodnik ogołaca się: pąki w środkowej części śpią i zostaje pusty odcinek bez gałęzi.' },
    top: { w: 1.5, name: 'Za wysoki wierzchołek',
      why: 'Korona jest niższa, światło dociera do dołu, a boczna gałąź przejmuje rolę wierzchołka, więc nie wybije pęk wilków.',
      left: 'Wysoki czub zacienia resztę korony, a owoców z tej wysokości i tak nikt wygodnie nie zbierze.' },
    low: { w: 1.5, name: 'Pęd za nisko na pniu',
      why: 'Tak nisko owoce leżałyby na ziemi i łapały choroby z rozbryzgów. Pień do ok. 50 cm ma być czysty.',
      left: 'Rośnie za nisko: owoce będą dotykać ziemi, a gałąź przeszkodzi w koszeniu i odchwaszczaniu.' },
    sucker: { w: 1.5, name: 'Odrost z podkładki',
      why: 'Wyrasta spod miejsca szczepienia, więc to nie jest Twoja odmiana. Zabierałby tylko wodę i pokarm.',
      left: 'To pęd podkładki, nie odmiany. Nieusunięty potrafi z czasem zagłuszyć część szlachetną.' },
    competitor: { w: 2, name: 'Konkurent przewodnika',
      why: 'Rósł prawie równolegle do przewodnika i ścigał się z nim. Teraz drzewo ma jeden wyraźny wierzchołek.',
      left: 'Drzewo będzie miało dwa wierzchołki z ostrym rozwidleniem, które po latach rozedrze się pod ciężarem owoców.' },
    steep: { w: 2, name: 'Gałąź pod zbyt ostrym kątem',
      why: 'W tak ostrym rozwidleniu kora wrasta między gałąź a pień i połączenie jest słabe. Stroma gałąź rośnie w drewno zamiast owocować.',
      left: 'Ostry kąt to słabe zrośnięcie: przy pierwszym dużym plonie gałąź może się odłamać razem z kawałkiem pnia.' },
    thick: { w: 2, name: 'Za gruba gałąź w górze korony',
      why: 'Miała ponad połowę grubości przewodnika. Tak silna gałąź u góry zabiera wzrost przewodnikowi i zacienia dół.',
      left: 'Jest grubsza niż połowa przewodnika w tym miejscu. Zdominuje górę, a dolne gałęzie zaczną zamierać z braku światła.' },
    water: { w: 1, name: 'Wilk',
      why: 'Silny pionowy pęd prawie nie owocuje, a zagęszcza i zacienia koronę.',
      left: 'Pionowy, silny pęd. Za rok będzie dwa razy grubszy i zacieni gałęzie, które naprawdę rodzą.' },
    cross: { w: 1.5, name: 'Gałąź krzyżująca się',
      why: 'Ocierała się o sąsiednią gałąź. Takie otarcia to otwarte rany, przez które wchodzi rak i zgorzel.',
      left: 'Ociera się o sąsiadkę. Na wietrze obie zedrą sobie korę i otworzą drogę chorobom.' },
    inward: { w: 1.5, name: 'Gałąź rosnąca do środka',
      why: 'Rosła z powrotem ku pniowi. Środek korony ma być przewiewny, bo wilgoć sprzyja parchowi.',
      left: 'Wraca do środka korony: będzie tam ciemno i wilgotno, czyli idealnie dla parcha.' },
    dead: { w: 2, name: 'Martwa gałąź',
      why: 'Szare drewno bez pąków już nie ożyje, a jest siedliskiem grzybów i szkodników.',
      left: 'Jest sucha: bez pąków, z odchodzącą korą. Grzyby przejdą z niej na żywe drewno.' },
    canker: { w: 2.5, name: 'Gałąź z rakiem',
      why: 'Cięcie wypadło w zdrowym drewnie, przed zrakowaceniem, więc ognisko infekcji zniknęło. Taką gałąź najlepiej spalić.',
      left: 'Zapadnięta, brunatna rana otoczona wałkiem to rak drzew owocowych. Zarodniki zarażą kolejne gałęzie i mogą dojść do pnia.' },
    broken: { w: 2, name: 'Złamana gałąź',
      why: 'Postrzępione złamanie się nie zabliźni, a gładkie cięcie w zdrowym drewnie tak.',
      left: 'Złamanie zostało. Poszarpana rana nie zarośnie i zacznie próchnieć.' },
    droop: { w: 1.5, name: 'Zwisająca, wysłużona gałąź',
      why: 'Obwisłe, stare drewno daje drobne owoce w cieniu. Usunięte, robi miejsce młodszym przyrostom.',
      left: 'Końcówka zwisa i starzeje się: owoce będą drobne i słabo wybarwione. Warto ją odmłodzić.' },
    mummy: { w: 0.5, name: 'Zmumifikowany owoc',
      why: 'Zaschnięty owoc przechowuje zarodniki brunatnej zgnilizny. Razem z nim zniknęło źródło infekcji.',
      left: 'Zaschnięty owoc z zeszłego roku wiosną zacznie rozsiewać brunatną zgniliznę.' },
  };

  Object.assign(PROBLEMS, {
    blight: { w: 2.5, name: 'Gałąź z zarazą ogniową', disease: 'zarazą',
      why: 'Cięcie wypadło z dużym zapasem zdrowego drewna, więc bakterie zniknęły razem z gałęzią. Spal ją, a sekator odkaź przed następnym cięciem.',
      left: 'Czarne, jakby opalone końcówki to zaraza ogniowa. Bakterie schodzą w dół gałęzi i potrafią zabić całą gruszę w jeden sezon.' },
    gum: { w: 2.5, name: 'Gałąź z gumozą', disease: 'wyciekiem gumy',
      why: 'Guma wycieka tam, gdzie drewno pod korą choruje, często od raka bakteryjnego. Cięcie przed tym miejscem usunęło chory odcinek.',
      left: 'Bursztynowy wyciek gumy oznacza chore drewno pod korą. Gałąź będzie zamierać, a infekcja przejdzie dalej.' },
    old: { w: 2, name: 'Za stary pęd',
      why: 'Po 7–8 latach pęd leszczyny owocuje coraz słabiej i tylko na końcach. Wycięty przy ziemi robi miejsce i światło dla młodych.',
      left: 'Gruby, stary pęd rodzi już mało, a zacienia młodsze. Co roku wycina się 2–3 najstarsze.' },
    sprout: { w: 1, name: 'Nadmiarowy odrost',
      why: 'Odrosty z ziemi zagęszczają krzew i zabierają wodę. Potrzeba tylko kilku, na wymianę starych pędów.',
      left: 'Za dużo cienkich odrostów. Za dwa lata zrobi się z nich gąszcz bez orzechów.' },
    weak: { w: 1, name: 'Słaby, cienki pęd',
      why: 'Taki pęd nigdy nie dogoni reszty, tylko zagęszcza krzew. Siła pójdzie teraz w mocne pędy szkieletowe.',
      left: 'Cienki pęd nie nadaje się na szkielet krzewu, a zabiera światło i wodę mocniejszym.' },
    lean: { w: 1.5, name: 'Pokładający się pęd',
      why: 'Leżał tuż nad ziemią: orzechy gniłyby w trawie, a zbiór i koszenie byłyby udręką.',
      left: 'Leży prawie na ziemi. Orzechy będą gnić w trawie, a pęd może się sam ukorzenić i rozsadzić krzew.' },
    bigbud: { w: 1.5, name: 'Gałązka z wielkopąkowcem',
      why: 'W rozdętych, kulistych pąkach zimują tysiące szpecieli. Wycięte przed wiosną nie rozejdą się po krzewie. Gałązkę spal.',
      left: 'Kuliste, rozdęte pąki są pełne szpecieli. Wiosną wyjdą i zasiedlą kolejne, a z takich pąków nie będzie orzechów.' },
  });
  /* To, co dany gatunek zmienia w wyjaśnieniach. */
  const LOCAL = {
    grusza: {
      steep: { why: 'Grusza sama z siebie rośnie stromo, a tak ostre rozwidlenie jest słabe i wrasta w nie kora. Stroma gałąź idzie w drewno zamiast w gruszki.' },
    },
    sliwa: {
      steep: { why: 'Drewno śliwy jest kruche i ostre rozwidlenia rozdzierają się pod owocami. Teraz rana jest mała, za kilka lat byłaby groźna.',
        left: 'Śliwy łamią się wyjątkowo łatwo. To ostre rozwidlenie rozedrze się przy pierwszym obfitym plonie.' },
      sucker: { why: 'Śliwy na podkładkach z ałyczy dają mnóstwo odrostów, a to nie jest Twoja odmiana. W ogrodzie najlepiej je wyłamać lub wyciąć przy samym korzeniu.' },
      inward: { why: 'Rosła z powrotem do środka. Przewiewna, jasna korona szybciej schnie po deszczu, a to najlepsza ochrona przed brunatną zgnilizną.',
        left: 'Wraca do środka korony: będzie tam ciemno i wilgotno, czyli idealnie dla brunatnej zgnilizny.' },
      mummy: { why: 'Zaschnięta śliwka przechowuje zarodniki brunatnej zgnilizny. Razem z nią zniknęło źródło infekcji.' },
      dead: { why: 'Szare drewno bez pąków już nie ożyje. U śliwy to także siedlisko grzyba powodującego srebrzystość liści.' },
    },
    leszczyna: {
      cross: { why: 'Ocierała się o sąsiedni pęd i raniła jego korę. Krzew jest teraz luźniejszy.' },
      inward: { why: 'Rosła do środka krzewu. Leszczyna zawiązuje orzechy tylko tam, gdzie dochodzi światło.',
        left: 'Zagęszcza środek krzewu. W cieniu leszczyna nie zawiązuje orzechów.' },
      dead: { name: 'Martwy pęd' },
      broken: { name: 'Złamany pęd' },
    },
  };
  /* Leszczyna prowadzona na jeden pień. */
  LOCAL.pien = {
    sprout: { name: 'Odrost przy pniu',
      why: 'Przy jednym pniu odrosty z ziemi są zbędne: zabierają mu wodę i światło, a po kilku latach zrobiłyby z drzewka z powrotem krzew.',
      left: 'Odrost konkuruje z pniem i co roku jest grubszy. Wytnij go przy samej ziemi, póki jest cienki.' },
    low: { why: 'Pień leszczyny do ok. 50–60 cm ma być czysty. Łatwiej wtedy zbierać orzechy i wycinać odrosty.',
      left: 'Rośnie za nisko: przeszkodzi w zbiorze orzechów i w wycinaniu odrostów przy ziemi.' },
  };
  /* Silna podkładka: korona zaczyna się wyżej. */
  LOCAL.silna = {
    low: { why: 'Korona dużego drzewa ma się zaczynać ok. 120 cm nad ziemią. Pęd z tego miejsca zrobiłby się z czasem konarem, pod którym nie da się przejść ani kosić.',
      left: 'Rośnie za nisko. Za kilka lat będzie grubym konarem tuż nad ziemią, a jego wycięcie zostawi dużą ranę na pniu.' },
  };
  const info = (tree, type) => {
    const p = Object.assign({}, PROBLEMS[type], (LOCAL[tree.species.id] || {})[type], tree.isBush && mono(tree) ? LOCAL.pien[type] : null, tree.stock === 'silna' ? LOCAL.silna[type] : null);
    p.fem = /^(Gałąź|Gałązka)|^\S*[aą] /.test(p.name);
    ['name', 'why', 'left', 'disease'].forEach((f) => { if (p[f]) p[f] = T(p[f]); });
    return p;
  };

  /* Masa ulistniona: liczą się cienkie, żywe odcinki, bo to one niosą liście. */
  function mass(b, s) {
    if (b.dead) return 0;
    if (b.kind === 'spur') return s < b.len * 0.9 ? 4 : 0;
    let m = 0;
    const n = 10;
    for (let i = 0; i < n; i++) {
      const x = ((i + 0.5) / n) * b.len;
      if (x >= s && radiusAt(b, x) < 1.3) m += b.len / n;
    }
    return m;
  }

  /* Pień leszczyny prowadzonej na jeden pęd (oznacza go js/grow.js). */
  const mono = (tree) => tree.branches.find((b) => b.mono && !b.dead && !b.gone);
  /* Pęd, który po tych cięciach zostaje na młodym krzewie sam, czyli przyszły pień. */
  function lone(tree, k) {
    if (!tree.isBush || mono(tree)) return null;
    const stems = tree.branches.filter((b) => b.kind === 'stem' && !b.dead), left = stems.filter((b) => k[b.id] > 30);
    return left.length === 1 && stems.length > 1 && stems.every((b) => b.age <= 4) ? left[0] : null;
  }
  /* Przy jednym pniu korona to tylko to, co rośnie na nim: usunięte pędy z ziemi nie liczą się do granicy. */
  function outside(tree, k) {
    const one = tree.isBush && (mono(tree) || lone(tree, k)), out = [];
    if (one && k[one.id] > 0) tree.branches.forEach((b) => (out[b.id] = b.kind === 'stem' ? b !== one : !!out[b.parent]));
    return out;
  }

  /* Dla każdej gałęzi: do jakiej długości została (0 = zniknęła). */
  function keep(tree, cuts) {
    const k = tree.branches.map((b) => b.len + 1);
    cuts.forEach((c) => (k[c.b] = Math.min(k[c.b], c.s)));
    // rodzic ma zawsze mniejsze id, więc jeden przebieg wystarcza
    tree.branches.forEach((b) => { if (b.parent >= 0 && b.s0 > k[b.parent]) k[b.id] = 0; });
    return k;
  }
  function removedFraction(tree, cuts) {
    const k = keep(tree, cuts), out = outside(tree, k);
    let all = 0, gone = 0;
    tree.branches.forEach((b) => { if (out[b.id]) return; all += mass(b, 0); gone += mass(b, k[b.id]); });
    return all ? gone / all : 0;
  }
  function effective(tree, cuts) {
    const k = keep(tree, cuts), seen = new Set();
    return cuts.filter((c) => {
      if (k[c.b] !== c.s || seen.has(c.b)) return false;
      seen.add(c.b);
      return true;
    });
  }

  const usable = (b) => !b.tag && !b.dead && b.kind !== 'spur' && b.len > 8;

  /* Gdzie na gałęzi wypadło cięcie: base | lateral | stub | mid */
  function place(tree, cuts, c) {
    const b = tree.branches[c.b];
    const d = c.s - b.collar;
    if (b.parent >= 0 && d <= Math.max(0.8, b.r0 * 0.9)) return { at: 'base' };
    const k = keep(tree, cuts);
    const r = radiusAt(b, c.s);
    for (const id of b.kids) {
      const x = tree.branches[id];
      const gap = c.s - x.s0;
      if (gap >= 0 && gap <= Math.max(3, r * 2.5) && usable(x) && x.r0 >= r * 0.3 && k[id] > x.len * 0.5) return { at: 'lateral', to: id };
    }
    return { at: b.parent >= 0 && d < Math.max(8, Math.min(16, b.len * 0.15)) ? 'stub' : 'mid' };
  }

  const cm = (x) => (x < 10 ? x.toFixed(1).replace('.', Sad.lang === 'pl' ? ',' : '.') : Math.round(x)) + ' cm';

  const label = (b) => T(rawLabel(b));
  function rawLabel(b) {
    if (b.kind === 'trunk') return 'Przewodnik';
    if (b.kind === 'spur') return 'Krótkopęd';
    if (b.mono) return 'Pień';
    if (b.kind === 'stem') return b.age === 1 ? 'Odrost z ziemi' : 'Pęd szkieletowy';
    if (b.kind === 'shoot' || b.age === 1) return 'Pęd jednoroczny';
    return b.r0 >= 3.5 ? 'Konar' : 'Gałąź';
  }

  const STUB_COLLAR = 'Został czop. Nie zabliźni się, tylko zaschnie, a próchnica zejdzie nim w głąb drzewa. Tnij tuż za obrączką, czyli zgrubieniem u nasady.';

  const STUB_STEM = 'Został kikut nad ziemią. Będzie próchniał i wypuści gęstą miotłę słabych pędów. Pędy leszczyny wycina się tuż przy ziemi.';

  function judgeCut(tree, cuts, c, total) {
    const b = tree.branches[c.b];
    const STUB = T(b.kind === 'stem' ? STUB_STEM : STUB_COLLAR);
    const fruit = T(tree.species.fruit);
    const pos = place(tree, cuts, c);
    const k = keep(tree, [c]);
    let healthy = 0, all = 0;
    const solved = [];
    const inTag = tree.branches.map(() => false);
    tree.branches.forEach((x) => {
      inTag[x.id] = (x.tag && !x.tag.zone) || (x.parent >= 0 && inTag[x.parent]);
      if (k[x.id] >= x.len) return;
      const m = mass(x, k[x.id]);
      all += m;
      if (!inTag[x.id]) healthy += m;
      if (x.tag && x.id !== b.id && !x.tag.zone && k[x.id] === 0) solved.push(x.id);
    });
    const res = (verdict, title, text, extra) =>
      Object.assign({ cut: c, pos, verdict, title, text, healthy: healthy / total, all: all / total, solved, fatal: false, flaw: true }, extra);
    const good = (title, text) => res('good', title, text, { solved: solved.concat(b.id), flaw: false, healthy: 0 });
    const soso = (title, text, own) => res('soso', title, text, { solved: own ? solved.concat(b.id) : solved, healthy: own ? 0 : healthy / total });
    const bad = (title, text, extra) => res('bad', title, text, extra);

    const one = lone(tree, keep(tree, cuts));
    if (one && b === one) {
      if (b.age === 1 && c.s >= 70 && c.s <= 100) return good(T('Przyszły pień skrócony po posadzeniu'), T('Dobra wysokość: tuż pod cięciem wybiją pędy na pierwsze konary, a krzew z przyciętymi korzeniami łatwiej się przyjmie.'));
    } else if (one && b.kind === 'stem' && pos.at === 'base') {
      return good(T('Pęd ustąpił miejsca pniowi'), T('Prowadzisz leszczynę na jeden pień, więc pozostałe pędy z ziemi są zbędne. Cała siła pójdzie teraz w ten, który został.'));
    }
    if (b.mono && pos.at === 'base') return bad(T('Ścięty jedyny pień'), T('Leszczyna odbije odrostami z ziemi, ale kilka lat pracy przepadło, a prowadzenie trzeba zacząć od nowa.'));

    if (b.tag) {
      const t = b.tag, p = info(tree, t.type);
      const gone = T(p.fem ? '{0} usunięta' : '{0} usunięty', p.name);
      if (t.zone) {
        if (c.s >= t.zone[0] && c.s <= t.zone[1]) {
          return t.type === 'top' ? good(T('Obniżenie korony nad boczną gałęzią'), p.why) : good(T('Skrócenie przewodnika'), p.why);
        }
        if (c.s > t.zone[1]) {
          return t.type === 'top'
            ? soso(T('Wierzchołek ścięty w przypadkowym miejscu'), T('Kierunek dobry, ale bez silnej bocznej gałęzi tuż pod cięciem drzewo odpowie miotłą wilków. Cięcie powinno wypaść zaraz nad gałęzią, która przejmie rolę wierzchołka.'))
            : soso(T('Przewodnik skrócony za wysoko'), T('Trochę za ostrożnie: do 30–70 cm nad najwyższym pędem bocznym. Powyżej zostanie ogołocony odcinek bez gałęzi.'), true);
        }
      } else if (t.site != null) {
        if (c.s >= t.site) {
          if (p.disease) return bad(T('Cięcie za {0}', p.disease), T('Chory odcinek został na drzewie i infekcja pójdzie dalej. Trzeba ciąć bliżej nasady, w zdrowym drewnie.'));
          return bad(t.type === 'canker' ? T('Cięcie za rakiem') : T('Cięcie za złamaniem'),
            t.type === 'canker' ? T('Zrakowaciały odcinek został na drzewie, więc choroba pójdzie dalej. Trzeba ciąć bliżej pnia, w zdrowym drewnie.') : T('Złamane miejsce zostało na drzewie. Trzeba ciąć bliżej nasady, przed złamaniem.'));
        }
        if (t.type === 'blight' && pos.at !== 'base' && c.s > t.site - 45) {
          return soso(T('Zaraza ogniowa: za mały zapas'), T('Bakterie są w drewnie dalej, niż widać z zewnątrz. Cięcie powinno wypaść ok. 50 cm przed czarnym odcinkiem albo u nasady gałęzi.'));
        }
        if (pos.at === 'base' || pos.at === 'lateral') return good(gone, p.why);
        return soso(T('{0}: został kikut', p.name), T('Uszkodzona część zniknęła, i to najważniejsze.') + ' ' + STUB, true);
      } else if (t.type === 'droop') {
        if (pos.at === 'lateral') return good('Odmłodzenie na młodsze odgałęzienie', p.why + ' ' + T('Młodsze odgałęzienie przejmie jej miejsce: to wzorcowy sposób.'));
        if (pos.at === 'base') return soso(T('Zwisająca gałąź wycięta w całości'), T('Dopuszczalne, ale kosztowne: rosło na niej młodsze, wzniesione odgałęzienie. Cięcie tuż za nim odmłodziłoby gałąź bez dużej rany na pniu.'), true);
        return soso(T('Zwisająca gałąź skrócona w przypadkowym miejscu'), T('Skracaj zawsze tuż za odgałęzieniem, które przejmie wzrost. Tu został goły odcinek, który zaschnie albo wybije wilkami.'));
      } else if (t.type === 'mummy' || pos.at === 'base') {
        return good(gone, p.why);
      } else if (pos.at === 'stub') {
        if (t.type === 'thick') return good(T('Za gruba gałąź ścięta na krótki czop'), p.why + ' ' + T('Krótki skośny czop jest przy tak grubych gałęziach celowy: z jego dolnej strony wybije słabszy pęd zastępczy.'));
        return soso(T('{0}: został czop', p.name), T('Wybór słuszny, wykonanie gorsze.') + ' ' + (t.type === 'water' ? T('Z czopu po wilku w jedno lato wybije kilka nowych. Tnij tuż przy nasadzie.') : STUB), true);
      } else if (t.type === 'water') {
        return bad(T('Wilk skrócony zamiast wycięty'), T('Skrócenie tylko go pobudza: spod cięcia wybije kilka równie silnych pędów i zrobi się miotła. Wilki wycina się u samej nasady.'));
      } else if (t.type === 'dead') {
        return bad(T('Martwa gałąź tylko skrócona'), T('Reszta martwego drewna została na drzewie razem z grzybami. Tnij do żywego, czyli u nasady.'));
      } else {
        return bad(T('{0}: tylko skrócenie', p.name), T('Dobrze wypatrzony kłopot, ale samo skrócenie go nie rozwiązuje, a silne cięcie pobudzi gałąź do wzrostu.') + ' ' + p.left);
      }
    }

    if (b.kind === 'trunk') {
      const f = tree.isVase ? 0 : c.s / b.len;
      if (b.tag && b.tag.type === 'leader' && f >= 0.4) return bad(T('Przewodnik skrócony za nisko'), T('Poszła też część pędów, z których miała powstać korona, albo zostało nad nimi za mało przewodnika. Cięcie powinno wypaść 30–70 cm nad najwyższym zostawionym pędem bocznym.'));
      if (f < 0.6) return bad(T('Ścięty pień'), T('To koniec tego drzewa w obecnej formie. Korona straciła oś, a z kikuta wybije gąszcz wilków.'), { fatal: true });
      return bad(T('Skrócony przewodnik'), T('Wierzchołek hamuje pędy pod sobą. Po jego ścięciu kilka z nich naraz ruszy pionowo i zamiast jednego przewodnika będzie miotła.'));
    }

    const cross = tree.branches.find((x) => x.tag && x.tag.partner === b.id && c.s < x.tag.touch);
    if (cross) solved.push(cross.id);
    if (solved.length && healthy < all * 0.35) {
      return soso(T('Problem usunięty z naddatkiem'), T('Razem z kłopotliwym pędem poszło trochę zdrowego drewna. Wystarczyło cięcie u nasady samego winowajcy.'));
    }
    if (cross) return bad(T('Z krzyżującej się pary wycięta ta lepsza'), T('Ocieranie zniknęło, ale zostać miała ta gałąź: rośnie na zewnątrz i zajmuje swoje miejsce w koronie. Winna była ta druga, wciskająca się w poprzek.'));
    if (solved.length) {
      const names = [...new Set(solved.map((i) => info(tree, tree.branches[i].tag.type).name.toLowerCase()))].join(', ');
      return bad(T('Zdrowa gałąź poświęcona'), T('Był tu problem ({0}), ale wystarczyło usunąć tylko jego. Przy okazji poszło zdrowe drewno, które mogło owocować.', names));
    }
    if (b.kind === 'spur') return bad(T('Wycięty krótkopęd'), T('Pąki na nim to pąki kwiatowe, czyli przyszłe {0}. Krótkopędów się nie rusza, chyba że drzewo jest nimi przeładowane.', fruit));
    if (b.kind === 'shoot') {
      if (pos.at === 'base') return res('soso', T('Prześwietlenie drobnym cięciem'), T('Ani błąd, ani konieczność. Ten pęd rósł płasko i za 2–3 lata by owocował. Kilka takich cięć w gęstym miejscu nie szkodzi.'), { flaw: false });
      return bad(T('Skrócony pęd jednoroczny'), T('Skracanie zdrowych przyrostów pobudza wzrost i opóźnia owocowanie. Zostaw taki pęd w całości albo wytnij go u nasady.'));
    }
    if (tree.sim && pos.at === 'base' && b.r0 < 0.7 && b.kind === 'limb') return res('soso', T('Prześwietlenie drobnym cięciem'), T('Drobna boczna gałązka. Parę takich cięć w gęstym miejscu wpuszcza światło, ale każde zabiera też trochę pąków kwiatowych.'), { flaw: false });
    if (pos.at === 'lateral') return res('soso', T('Skrócenie na odgałęzienie'), T('Technicznie poprawne, bo boczny pęd przejmie wzrost, ale ta gałąź była zdrowa i nie wymagała skracania.'));
    if (pos.at === 'base') {
      if (b.kind === 'stem') return bad(T('Wycięty zdrowy pęd szkieletowy'), T('Był młody, mocny i rósł na zewnątrz. To takie pędy dają najwięcej orzechów, więc wycina się najstarsze, a nie te.'));
      return bad(rawLabel(b) === 'Konar' ? T('Wycięty zdrowy konar') : T('Wycięta zdrowa gałąź'),
        rawLabel(b) === 'Konar' ? T('To szkielet drzewa. Tak wielka rana będzie się goić latami, a zanim się zamknie, wejdzie w nią próchnica.')
          : T('Szeroki kąt, dobre miejsce, nic jej nie dolegało. To na takich gałęziach rosną {0}, a po jej stracie zostaje luka w koronie.', fruit));
    }
    return bad(b.kind === 'stem' ? T('Zdrowy pęd ucięty w połowie') : T('Zdrowa gałąź ucięta w połowie'), pos.at === 'stub' ? (b.kind === 'stem' ? T('Pęd był zdrowy.') : T('Gałąź była zdrowa.')) + ' ' + STUB
      : T('Zdrowych gałęzi i pędów nie skraca się w przypadkowym miejscu: pod cięciem wybije kilka silnych nowych, a owocowanie się opóźni.'));
  }

  function resolvedSet(tree, cuts, items) {
    const k = keep(tree, cuts), done = new Set();
    items.forEach((i) => i.solved.forEach((id) => done.add(id)));
    tree.branches.forEach((b) => {
      if (!b.tag) return;
      if (k[b.id] === 0) done.add(b.id);
      if (b.tag.partner != null && k[b.tag.partner] < b.tag.touch) done.add(b.id);
    });
    return done;
  }

  function judge(tree, allCuts) {
    const cuts = effective(tree, allCuts);
    const total = tree.branches.reduce((a, b) => a + mass(b, 0), 0);
    const items = cuts.map((c) => judgeCut(tree, cuts, c, total));
    const done = resolvedSet(tree, cuts, items);
    const removed = removedFraction(tree, cuts);
    const limit = tree.scenario.limit;
    const problems = tree.branches.filter((b) => b.tag);
    const touched = new Set(cuts.map((c) => c.b));

    const one = lone(tree, keep(tree, cuts));
    let missed = problems.filter((b) => !done.has(b.id) && b !== one);
    const spareOf = (!one && tree.scenario.spare) || { type: '', n: 0 };
    let spare = spareOf.n;
    const spared = missed.filter((b) => b.tag.type === spareOf.type && !touched.has(b.id) && spare-- > 0);
    missed = missed.filter((b) => !spared.includes(b));

    const sumW = (l) => l.reduce((a, b) => a + PROBLEMS[b.tag.type].w, 0);
    const need = sumW(problems) - sumW(spared);
    // Oszczędzone wilki nie dają punktów za bezczynność: liczą się tylko przy realnej pracy.
    // W symulacji zaległości z wielu lat nie mieszczą się w jednym cięciu: kto doszedł do granicy, resztę ma prawo zostawić.
    const full = !!tree.sim && removed > limit - 0.12;
    let score = need && !full ? (100 * (need - sumW(missed))) / need : 100;
    items.forEach((i) => {
      if (i.verdict === 'bad') score -= 4 + Math.min(30, i.healthy * 120);
      else if (i.verdict === 'soso' && i.flaw) score -= 2;
    });
    // leszczyna: bez kilku młodych odrostów nie ma czym zastąpić starych pędów
    const short = spareOf.must ? spareOf.n - spared.length : 0;
    score -= short * 4;
    const over = Math.max(0, removed - limit);
    score -= over * 250;
    const fatal = items.some((i) => i.fatal);
    if (fatal) score = 0;
    score = Math.max(0, Math.min(100, Math.round(score)));

    return {
      items, score, removed, limit, over, fatal, full, spared, short,
      corrected: allCuts.length - cuts.length,
      total: problems.length - spared.length, solved: problems.length - spared.length - missed.length,
      missed: missed.map((b) => ({ b: b.id, title: info(tree, b.tag.type).name, text: info(tree, b.tag.type).left })),
    };
  }

  /* Właściwe miejsce cięcia dla gałęzi z problemem. */
  function rightCut(tree, b) {
    const t = b.tag;
    if (t.zone) return { b: b.id, s: t.ideal };
    if (t.type === 'droop') { const r = tree.branches[t.rep]; return { b: b.id, s: r.s0 + r.r0 + 0.5 }; }
    return { b: b.id, s: b.collar };
  }
  /* Wzorcowe cięcie: każdy problem usunięty we właściwym miejscu. */
  function ideal(tree) {
    const cuts = tree.branches.filter((b) => b.tag).map((b) => rightCut(tree, b));
    const spareOf = tree.scenario.spare || { type: '', n: 0 };
    let spare = spareOf.n;
    return effective(tree, cuts.filter((c) => !(tree.branches[c.b].tag.type === spareOf.type && spare-- > 0)));
  }

  /* Wzorzec na jeden rok: najpilniejsze cięcia, dopóki mieszczą się w bezpiecznej granicy. */
  function plan(tree) {
    const w = (c) => PROBLEMS[tree.branches[c.b].tag.type].w;
    const out = [];
    ideal(tree).sort((a, b) => w(b) - w(a)).forEach((c) => {
      if (removedFraction(tree, out.concat(c)) < tree.scenario.limit - 0.03) out.push(c);
    });
    return effective(tree, out);
  }

  Object.assign(Sad, { mono, lone, outside, mass, plan, rightCut, PROBLEMS, LOCAL, info, keep, effective, removedFraction, place, judge, ideal, label, cm });
})();
