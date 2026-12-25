(function () {
  const Sad = globalThis.Sad;
  const { T } = Sad;
  const $ = (id) => document.getElementById(id);
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const small = matchMedia('(max-width: 760px)');
  const newSeed = () => 1 + Math.floor(Math.random() * 99999);

  /* ---------- język ---------- */
  // teksty wpisane w index.html: zapamiętujemy polskie oryginały i podmieniamy w miejscu
  const statics = [];
  (function collect() {
    const w = document.createTreeWalker(document.body, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT);
    while (w.nextNode()) {
      const n = w.currentNode;
      if (n.nodeType === 3) {
        const p = n.parentElement;
        if (/\p{L}/u.test(n.data) && !p.closest('script, .lang')) statics.push([n.data.trim(), (s) => (n.data = s + (n.nextSibling ? ' ' : ''))]);
      } else {
        ['aria-label', 'title'].forEach((a) => { if (n.hasAttribute(a) && !n.closest('.lang')) statics.push([n.getAttribute(a), (s) => n.setAttribute(a, s)]); });
      }
    }
    statics.push([document.title, (s) => (document.title = s)]);
  })();
  function readLang() {
    const q = new URLSearchParams(location.search).get('lang');
    let saved = null;
    try { saved = localStorage.getItem('lang'); } catch (e) { /* tryb prywatny */ }
    const l = q || saved || (navigator.language || '').slice(0, 2);
    return l === 'pl' ? 'pl' : 'en';
  }
  function setLang(l) {
    Sad.lang = l;
    document.documentElement.lang = l;
    statics.forEach(([key, put]) => put(T(key)));
    document.querySelectorAll('.lang button').forEach((b) => b.setAttribute('aria-pressed', b.dataset.lang === l));
    startLabels(); showVersion();
    if (tree) relabel();
    if (Sad.shots) Sad.shots.show();
  }
  /* Numer wersji w rogu. Najnowszy numer bierzemy z serwera z pominięciem pamięci przeglądarki, więc widać, czy to na pewno nowa gra. */
  const VERSION = $('version').dataset.version;
  let newest = null;
  function showVersion() {
    const old = newest && newest !== VERSION;
    $('version').disabled = !old;
    $('version').textContent = old ? T('Masz wersję {0}, jest już {1}. Odśwież', VERSION, newest) : newest ? T('Wersja {0}, najnowsza', VERSION) : T('Wersja {0}', VERSION);
  }
  function checkVersion() {
    if (!location.protocol.startsWith('http')) return; // gra otwarta z dysku
    fetch('version.json?t=' + Date.now(), { cache: 'no-store' }).then((r) => (r.ok ? r.json() : null)).then((v) => { if (v && v.version) { newest = v.version; showVersion(); } }).catch(() => { /* bez sieci zostaje sam numer */ });
  }
  // nowy adres omija stronę zapamiętaną przez przeglądarkę
  $('version').onclick = () => { const u = new URL(location.href); u.searchParams.set('v', newest); location.replace(u); };
  document.addEventListener('visibilitychange', () => { if (!document.hidden) checkVersion(); });
  checkVersion();
  document.querySelectorAll('.lang button').forEach((b) => {
    b.onclick = () => {
      try { localStorage.setItem('lang', b.dataset.lang); } catch (e) { /* tryb prywatny */ }
      // ?lang= z linku ma ustąpić ręcznemu wyborowi, także po odświeżeniu
      try { if (location.search) history.replaceState(null, '', location.pathname); } catch (e) { /* file:// */ }
      setLang(b.dataset.lang);
    };
  });

  /* ---------- sad: wybór drzewka ---------- */
  const bg = new Sad.View($('startBg'));
  let picks = [], growing = null, how = 'play';
  document.querySelectorAll('#how button').forEach((b) => {
    b.onclick = () => {
      how = b.dataset.how;
      document.querySelectorAll('#how button').forEach((x) => x.setAttribute('aria-pressed', x === b));
    };
  });
  Sad.SPECIES.forEach((sp) => {
    const b = document.createElement('button');
    b.dataset.id = sp.id;
    b.onclick = () => { plant(sp); drawStart(); };
    $('species').append(b);
  });
  /* Podkładka: decyduje o wielkości drzewa, jego pokroju, plonie i tym, kiedy zacznie rodzić. */
  let stock = 'polkarlowa';
  Sad.STOCKS.forEach((s) => {
    const b = document.createElement('button');
    b.dataset.id = s.id;
    b.onclick = () => { stock = s.id; plant(growing); drawStart(); };
    $('stock').append(b);
  });
  function plant(sp) {
    const list = Sad.SCENARIOS.filter((s) => s.species === sp.id).map((s) => Sad.scenarioFor(s.id, stock)).filter(Boolean);
    $('stock').hidden = $('stockInfo').hidden = sp.id === 'leszczyna';
    document.querySelectorAll('#stock button').forEach((b) => b.setAttribute('aria-pressed', b.dataset.id === stock));
    document.querySelectorAll('#species button').forEach((b) => b.setAttribute('aria-pressed', b.dataset.id === sp.id));
    growing = sp;
    bg.spring = sp.spring;
    $('row').replaceChildren();
    $('row').style.setProperty('--cols', list.map((s) => s.wide + 'fr').join(' '));
    picks = list.map(addPick);
    startLabels();
  }
  function startLabels() {
    document.querySelectorAll('#species button').forEach((b, i) => (b.textContent = T(Sad.SPECIES[i].name)));
    document.querySelectorAll('#stock button').forEach((b, i) => (b.textContent = T(Sad.STOCKS[i].name)));
    if (growing) $('season').textContent = T(growing.intro);
    if (growing && growing.id !== 'leszczyna') {
      const s = Sad.STOCKS.find((x) => x.id === stock), b = document.createElement('b'), name = T(s.label);
      b.textContent = name[0].toUpperCase() + name.slice(1) + '. ';
      $('stockInfo').replaceChildren(b, T(s.about[growing.id]));
    }
    picks.forEach((p) => p.label());
  }
  function addPick(sc) {
    const el = document.createElement('button');
    el.className = 'pick';
    const c = document.createElement('canvas');
    const s = document.createElement('span'), b = document.createElement('b'), m = document.createElement('small');
    const label = () => { b.textContent = T(sc.age); m.textContent = T(sc.name); };
    s.append(b, m); el.append(c, s); $('row').append(el);
    const view = new Sad.View(c), seed = newSeed();
    view.setTree(Sad.generate(sc.id, seed, stock));
    el.onclick = () => ({ play: open, lesson: startLesson, life: openLife }[how](sc.id, seed));
    return { view, el, label };
  }
  function drawStart() {
    bg.resize(); bg.g.setTransform(bg.d, 0, 0, bg.d, 0, 0); bg.background(true);
    // wspólna skala dla wszystkich drzew, z lekkim podbiciem najmniejszych
    picks.forEach(({ view: v }) => {
      v.resize(); v.layout({ t: 0, r: 0, b: 0, l: 0 });
      const grow = Math.pow(v.tree.height / 530, -0.45);
      v.k = Math.min(v.k, ((v.h * 0.9) / 530) * grow);
      v.gy = v.h - 12;
      v.g.setTransform(v.d, 0, 0, v.d, 0, 0); v.g.clearRect(0, 0, v.w, v.h);
      v.ground(); v.drawTree();
    });
  }

  /* ---------- cięcie ---------- */
  const view = new Sad.View($('stage'));
  view.label = true;
  let tree, id, seed, cuts, hover, falling, report, mode, sel, idealCuts, lesson = null, run = 0;
  let life = null, season = null, advice = null, own = null; // own: dane drzewa ze zdjęć (js/shots.js)
  let aimed = null; // zaznaczone cięcie, które czeka na przesunięcie albo potwierdzenie
  let fixes = {}, detail = null; // „co zrobić inaczej” dla każdego wpisu i to, co teraz widać na drzewie // tryb „Upływ czasu”

  Sad.openMine = (my) => { $('mine').hidden = true; open('photo', 1, my); };
  const sprout = () => (own ? Sad.photo.build(own, seed) : Sad.generate(id, seed, stock));
  function open(newId, newSeedValue, mine) {
    own = mine || null; id = newId; seed = newSeedValue; run++; lesson = null; spin = null;
    $('lesson').hidden = true; $('play').classList.remove('learning');
    life = null;
    enter(sprout());
  }
  function enter(newTree) {
    tree = newTree; spin = null;
    cuts = []; hover = null; aimed = null; falling = []; report = null; season = null; advice = null; mode = 'mine'; sel = null; detail = null; fixes = {};
    $('start').hidden = true; $('play').hidden = false; $('report').hidden = $('year').hidden = true;
    $('showMe').hidden = !!life; $('advice').hidden = true; $('play').classList.remove('advising'); $('ask').setAttribute('aria-pressed', false);
    $('tools').hidden = $('help').hidden = false;
    $('goLife').hidden = !own || !!life; $('lOther').hidden = !!own; $('another').textContent = T(own ? 'Popraw gałęzie' : 'Nowe drzewko');
    labels();
    $('lim').style.left = tree.scenario.limit * 100 * GAUGE + '%';
    setHelp(!closed('help') && (!small.matches || !!(own && !life)));
    hint(matchMedia('(pointer: coarse)').matches ? HINT_TOUCH : HINT_MOUSE);
    view.setTree(tree); view.yaw = 0.4; view.resize();
    refresh();
  }
  const GAUGE = 1.6; // cały pasek = 62% korony
  /* Zamknięta ściąga i wskazówki zostają zamknięte także przy następnych drzewach i po powrocie do gry. */
  const shut = {};
  function closed(key, set) {
    if (set != null) { shut[key] = set; try { if (set) localStorage.setItem('shut-' + key, 1); else localStorage.removeItem('shut-' + key); } catch (e) { /* tryb prywatny: działa do zamknięcia karty */ } }
    if (shut[key] == null) try { shut[key] = !!localStorage.getItem('shut-' + key); } catch (e) { shut[key] = false; }
    return shut[key];
  }
  function setHelp(on) { $('help').classList.toggle('shut', !on); $('helpToggle').setAttribute('aria-expanded', on); $('helpBody').hidden = !on; }
  $('helpToggle').onclick = () => { const on = $('helpBody').hidden; closed('help', !on); setHelp(on); };
  const HINT_TOUCH = 'Dotknij gałęzi, żeby zaznaczyć cięcie. Potem przeciągnij je wzdłuż gałęzi albo utnij. Jeden palec obraca, dwa przesuwają i przybliżają.';
  const HINT_MOUSE = 'Kliknij gałąź, żeby zaznaczyć cięcie. Lewy przycisk obraca, prawy przesuwa widok, kółko przybliża.';
  const HINT_ONE = 'Został jeden pęd, więc prowadzisz leszczynę na jeden pień. Usunięte pędy z ziemi nie liczą się do granicy.';
  const HINT_AIM = 'Przesuwaj cięcie wzdłuż tej gałęzi, potem kliknij je albo wybierz „Tnij tutaj”. Kliknięcie poza gałęzią kasuje zaznaczenie.';
  let hinted = '';
  /* Wskazówki o sterowaniu można wyłączyć na stałe (zostaje „?”), a pozostałe komunikaty tylko zamknąć. */
  const basic = (t) => [HINT_TOUCH, HINT_MOUSE, HINT_AIM].includes(t);
  function hint(t) {
    hinted = t;
    const off = basic(t) && closed('hint');
    $('hint').textContent = t && !off ? T(t) : '';
    $('hintBox').hidden = !t; $('hintBox').classList.toggle('shut', off);
    $('hintOff').hidden = off; $('hintOn').hidden = !off;
  }
  $('hintOff').onclick = () => { if (basic(hinted)) { closed('hint', true); hint(hinted); } else hint(''); };
  $('hintOn').onclick = () => { closed('hint', false); hint(hinted); };
  const rootName = () => (tree.isBush ? '' : ', ' + T(Sad.STOCKS.find((s) => s.id === tree.stock).label));
  function labels() {
    const sc = tree.scenario;
    $('treeName').textContent = T(sc.name); $('treeAge').textContent = `${T(tree.species.name)}, ${life ? Sad.years(life.now.me.age) : own ? Sad.years(sc.years) : T(sc.age)}${rootName()}`;
    $('done').textContent = T(life ? 'Rok później' : 'Gotowe, oceń');
    $('brief').textContent = T(sc.brief);
    $('tips').replaceChildren(...sc.tips.map((t) => { const li = document.createElement('li'); li.textContent = T(t); return li; }));
    $('checks').hidden = !tree.unsure;
    if (tree.unsure) $('checkList').replaceChildren(...Sad.photo.checks(tree).map((t) => { const li = document.createElement('li'); li.textContent = t; return li; }));
    $('lim').title = T('Bezpieczna granica na jeden rok');
  }
  /* Zmiana języka w trakcie gry: cięcia zostają, podmieniają się tylko teksty. */
  function relabel() {
    $('another').textContent = T(own ? 'Popraw gałęzie' : 'Nowe drzewko');
    labels(); hint(hinted); $('tip').hidden = true;
    if (season) showYear();
    if (advice) showAdvice(advice.i);
    if (report) { const keepMode = mode; showReport(); setMode(keepMode); }
    if (lesson) { lesson.steps = Sad.lesson(tree); showAuto(); step(lesson.i); }
  }

  function inset() {
    if ((lesson || advice) && small.matches) return { t: 62, r: 10, b: view.h * 0.42 + 6, l: 10 };
    if (report || season) return small.matches ? { t: 62, r: 0, b: view.h * 0.54, l: 0 } : { t: 64, r: Math.min(430, view.w * 0.44), b: 10, l: 0 };
    // równe marginesy: drzewo stoi na środku ekranu, a ściąga go nie zasłania
    const side = small.matches ? 10 : lesson || advice ? Math.min(324, view.w * 0.3) : Math.min(290, view.w * 0.2);
    return { t: 66, r: side, b: small.matches ? 150 : 104, l: side };
  }
  function refresh() {
    const f = Sad.removedFraction(tree, cuts);
    $('gone').textContent = Math.round(f * 100) + '%';
    $('fill').style.width = Math.min(100, f * 100 * GAUGE) + '%';
    $('gauge').classList.toggle('over', f > tree.scenario.limit);
    $('undo').disabled = !cuts.length;
    if (cuts.length && !report && !season && !lesson && Sad.lone(tree, Sad.keep(tree, cuts))) hint(HINT_ONE);
    paint();
  }

  let queued = false;
  function paint() { if (!queued) { queued = true; requestAnimationFrame(draw); } }
  function draw(now) {
    queued = false;
    if (!tree || $('play').hidden) return;
    const v = view, g = v.g;
    if (spin) {
      const t = Math.min(1, (now - spin.t0) / (spin.cam ? 700 : 450)), e = 1 - Math.pow(1 - t, 3);
      v.yaw = spin.from + (spin.to - spin.from) * e;
      if (spin.cam) ['zoom', 'px', 'py'].forEach((p) => { v[p] = spin.start[p] + (spin.cam[p] - spin.start[p]) * e; });
      if (t >= 1) spin = null;
    }
    v.layout(inset());
    g.setTransform(v.d, 0, 0, v.d, 0, 0);
    v.background(); v.ground();
    const past = life && !season && !lesson && life.now.me.hist.slice(-1)[0];
    if (past) v.crates(past.kg, [T('Zeszły rok: {0} kg', num(past.kg)), past.count ? `${T(tree.species.fruit)}: ${num(past.count, 0)}` : T('bez owoców'), ...(past.count && !small.matches ? [T('pełna skrzynka to {0} kg', Sad.CRATE.kg[tree.species.id])] : [])]);
    const shown = report && mode === 'ideal' ? idealCuts : report ? Sad.effective(tree, cuts) : cuts;
    const keep = Sad.keep(tree, shown);
    if (report && mode === 'mine' && !detail) report.items.forEach((i, n) => v.overlay(i.cut, null, Sad.COL[i.verdict], sel === 'c' + n ? 0.85 : 0.3));
    v.drawTree(keep, shown);
    if (report && mode === 'mine') drawReport(keep);
    if (season) {
      if (season.scene === 'after') v.summer(season.over ? 0 : season.harvest.count);
      if (detail) drawFix(keep);
    }
    const tipCut = advice && advice.now && advice.now.cut;
    if (tipCut) {
      v.overlay(tipCut, keep, Sad.COL.good, calm.matches ? 0.6 : 0.5 - 0.3 * Math.cos((now - advice.lit) / 380));
      v.blade(tree.branches[tipCut.b], tipCut.s, Sad.COL.good);
    }
    if (lesson && lesson.glow) {
      g.save(); g.globalAlpha = 0.8; g.lineCap = 'round';
      lesson.glow.forEach((n) => { const b = tree.branches[n]; if (keep[n] > 0) v.line(v.path(b, b.collar, Math.min(keep[n], b.len)), Sad.COL.good, 0.9, 3, 0, 0); });
      g.restore();
    }
    if (!report && hover) {
      // w lekcji podświetlenie pulsuje, żeby było widać, co gałęzi dolega
      const a = !lesson ? 0.72 : calm.matches ? 0.35 : 0.3 - 0.3 * Math.cos((now - lesson.lit) / 380);
      v.overlay(hover, keep, Sad.COL.cut, a);
      v.blade(tree.branches[hover.b], hover.s, Sad.COL.cut);
    }
    pinTip(keep);
    falling = falling.filter((f) => now - f.t0 < 650);
    falling.forEach((f) => {
      const t = Math.max(0, now - f.t0) / 650;
      g.save(); g.translate(0, t * t * v.h * 0.5);
      v.overlay(f.cut, f.keep, '#5b4334', 1 - t); g.restore();
    });
    if (falling.length || spin || ((lesson && hover || tipCut) && !calm.matches)) paint();
  }
  /* Niebieskie miało zostać, zielone było do wycięcia, czerwona kreska to Twoje cięcie. */
  function drawFix(keep) {
    const v = view, d = detail;
    d.mark.forEach((c) => v.overlay(c, null, Sad.COL.soso, 0.85));
    d.stay.forEach((c) => v.overlay(c, null, Sad.COL.stay, 0.85));
    d.cut.forEach((c) => v.overlay(c, null, Sad.COL.good, 0.8));
    d.mine.forEach((c) => v.blade(tree.branches[c.b], c.s, Sad.COL.cut));
    d.cut.forEach((c) => v.blade(tree.branches[c.b], c.s, Sad.COL.good));
  }
  function drawReport(keep) {
    const v = view;
    if (detail) drawFix(keep);
    else report.missed.forEach((m, n) => {
      const b = tree.branches[m.b], on = sel === 'm' + n;
      const from = b.tag.zone ? b.tag.zone[1] : b.tag.site != null ? Math.min(b.tag.site, keep[b.id]) : 0;
      v.g.save(); v.g.setLineDash([7, 6]); v.g.lineCap = 'butt'; v.g.globalAlpha = on ? 1 : 0.75; v.g.strokeStyle = '#7a2b8a'; v.g.lineWidth = on ? 5 : 3;
      const lim = Math.min(keep[b.id], b.len);
      if (lim > from) { v.g.beginPath(); v.path(b, from, lim).forEach((p, i) => (i ? v.g.lineTo(p.x, p.y) : v.g.moveTo(p.x, p.y))); v.g.stroke(); }
      v.g.restore();
    });
    const marks = markers();
    marks.filter((m) => m.key !== sel).forEach((m) => v.marker(m.p, m.t, m.c));
    marks.filter((m) => m.key === sel).forEach((m) => v.marker(m.p, m.t, m.c, true));
  }
  function anchor(key) {
    const n = +key.slice(1);
    if (key[0] === 'c') { const c = report.items[n].cut; return Sad.pointAt(tree.branches[c.b], c.s); }
    const b = tree.branches[report.missed[n].b], t = b.tag;
    return Sad.pointAt(b, t.zone ? t.ideal : t.site != null ? t.site : b.len * 0.55);
  }
  function markers() {
    return report.items.map((i, n) => ({ key: 'c' + n, t: String(n + 1), c: Sad.COL[i.verdict] }))
      .concat(report.missed.map((m, n) => ({ key: 'm' + n, t: '!', c: '#7a2b8a' })))
      .map((m) => Object.assign(m, { p: view.project(anchor(m.key)) }));
  }

  /* ---------- wskaźnik: celowanie, obrót, zoom ---------- */
  const stage = $('stage'), pointers = new Map();
  let button = 0, moved = 0, pinch = 0, slide = null;
  const pos = (e) => { const r = stage.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };

  /* W trybie pokazowym cięcie wskazuje lekcja, więc obrót i zoom go nie gaszą. */
  function unaim() { if (!lesson) hover = null; if (!aimed) $('tip').hidden = true; }
  function aim(p, tol) {
    if (lesson) return paint();
    view.layout(inset());
    if (aimed) {
      stage.classList.remove('aim');
      stage.classList.toggle('grab', grabs(p, 28) || along(p, 12));
      return paint();
    }
    const h = report || season ? null : view.pick(p.x, p.y, Sad.keep(tree, cuts), tol);
    hover = h;
    stage.classList.toggle('aim', !!h);
    const tip = $('tip');
    tip.hidden = !h;
    if (h) { describe(h, tip); placeTip(p); }
    paint();
  }
  function placeTip(p, up) {
    const tip = $('tip'), w = tip.offsetWidth, hh = tip.offsetHeight;
    tip.style.transform = `translate(${p.x + 18 + w > view.w ? Math.max(4, p.x - w - 18) : p.x + 18}px, ${Math.max(62, Math.min(view.h - hh - 8, p.y - hh - (up || 14)))}px)`;
  }
  /* Zaznaczone cięcie: opis i przycisk trzymają się go także przy obrocie i zbliżeniu. */
  const spotOf = (c) => view.project(Sad.pointAt(tree.branches[c.b], c.s));
  const grabs = (p, tol) => { if (!aimed) return false; view.layout(inset()); const q = spotOf(aimed); return Math.hypot(p.x - q.x, p.y - q.y) < tol; };
  /* Czy wskaźnik jest przy gałęzi z zaznaczonym cięciem, w dowolnym jej miejscu. */
  const along = (p, tol) => { const q = spotOf(view.slide(aimed, p.x, p.y, Sad.keep(tree, cuts))); return Math.hypot(p.x - q.x, p.y - q.y) < tol; };
  function mark(h) {
    aimed = h; hover = null; stage.classList.remove('aim', 'grab');
    if (h) hint(HINT_AIM); else $('tip').hidden = true;
    paint();
  }
  function pinTip(keep) {
    const on = !!aimed && !report && !season && !lesson, go = $('cutNow');
    if (on) {
      const b = tree.branches[aimed.b], p = spotOf(aimed);
      view.overlay(aimed, keep, Sad.COL.cut, 0.72);
      view.blade(b, aimed.s, Sad.COL.cut); view.grip(b, aimed.s, Sad.COL.cut);
      const bud = !b.dead && Sad.place(tree, cuts.concat(aimed), aimed).at === 'mid' && Sad.lastBud(tree, b, aimed.s);
      if (bud) view.budHint(b, bud, Sad.COL.good);
      $('tip').hidden = false; describe(aimed, $('tip')); placeTip(p, 60); // wyżej, żeby nie zasłaniał gałęzi, po której się przesuwa
      go.hidden = !!(slide && slide.on);
      const w = go.offsetWidth, x = p.x + 30 + w > view.w ? p.x - w - 30 : p.x + 30;
      go.style.transform = `translate(${Math.max(4, Math.min(view.w - w - 4, x))}px, ${Math.max(62, Math.min(view.h - go.offsetHeight - 8, p.y + 14))}px)`;
    } else go.hidden = true;
  }
  $('cutNow').onclick = () => { if (aimed) doCut(aimed); };
  /* Tylko fakty, które widać przy drzewie: ocena przychodzi dopiero na końcu. */
  function describe(h, tip) {
    const b = tree.branches[h.b], d = 2 * Sad.radiusAt(b, h.s);
    const at = Sad.place(tree, cuts.concat(h), h);
    const where = b.parent < 0 ? T('Cięcie na wysokości {0} cm', Math.round(Sad.pointAt(b, h.s).y))
      : at.at === 'base' ? T(b.kind === 'stem' ? 'Cięcie przy samej ziemi' : 'Cięcie przy nasadzie, za obrączką') : at.at === 'lateral' ? T('Cięcie tuż za odgałęzieniem') : T(b.kind === 'stem' ? 'Cięcie {0} cm od ziemi' : 'Cięcie {0} cm od nasady', Math.max(1, Math.round(h.s - b.collar)));
    const bud = at.at === 'mid' ? Sad.lastBud(tree, b, h.s) : null, side = bud ? Sad.budSide(b, bud) : 0;
    const lines = [where, T('Średnica {0}, {1}', Sad.cm(d), T(d < 2.5 ? 'sekator' : d < 4.5 ? 'nożyce dwuręczne' : 'piła'))];
    if (b.kind === 'stem') lines.push(b.age === 1 ? T('Wiek: 1 rok') : T(b.age < 5 ? 'Wiek: ok. {0} lata' : 'Wiek: ok. {0} lat', b.age));
    if (b.parent === 0 && b.kind === 'limb' && !tree.isVase) {
      lines.push(T('Grubość: {0}% przewodnika', Math.round((100 * b.r0) / Sad.radiusAt(tree.branches[0], b.s0))));
    }
    if (bud && b.parent >= 0 && !b.dead) lines.push(side > 0 ? T('Ostatni pąk: na zewnątrz') : side < 0 ? T('Ostatni pąk: do środka') : T('Ostatni pąk: w bok'));
    if (at.at === 'lateral') lines.push(T('Wzrost przejmie boczna gałąź'));
    const t = document.createElement('b');
    t.textContent = Sad.label(b);
    tip.replaceChildren(t, ...lines.flatMap((l, i) => (i ? [document.createElement('br'), l] : [l])));
  }
  function doCut(h) {
    if (!calm.matches) falling.push({ cut: h, keep: Sad.keep(tree, cuts), t0: performance.now() });
    cuts.push(h); hover = null; aimed = null; slide = null; stage.classList.remove('grab'); $('tip').hidden = true; hint('');
    refresh();
    if (advice) showAdvice(advice.i);
  }

  stage.addEventListener('pointerdown', (e) => {
    stage.setPointerCapture(e.pointerId);
    pointers.set(e.pointerId, pos(e));
    button = e.button;
    if (pointers.size === 1) moved = 0; else { moved = 99; pinch = 0; }
    slide = null;
    if (aimed && pointers.size === 1 && button === 0 && !e.shiftKey && !lesson && !report && !season) {
      const p = pos(e), mouse = e.pointerType === 'mouse';
      // przesunięcie względem środka cięcia, żeby po złapaniu nie skakało pod wskaźnik
      if (grabs(p, mouse ? 28 : 38)) { const q = spotOf(aimed); slide = { x: q.x - p.x, y: q.y - p.y, on: false, hit: grabs(p, mouse ? 16 : 30) }; spin = null; }
      // złapana w innym miejscu ta sama gałąź: cięcie przychodzi pod wskaźnik
      else if (along(p, mouse ? 12 : 24)) { slide = { x: 0, y: 0, on: false, hit: false }; spin = null; }
    }
  });
  stage.addEventListener('pointermove', (e) => {
    const p = pos(e), old = pointers.get(e.pointerId);
    if (!old) { if (e.pointerType === 'mouse') aim(p, 9); return; }
    const dx = p.x - old.x, dy = p.y - old.y;
    if (pointers.size === 1) {
      moved += Math.hypot(dx, dy);
      if (slide) {
        if (moved < 4) return;
        slide.on = true; moved = 99;
        aimed = view.slide(aimed, p.x + slide.x, p.y + slide.y, Sad.keep(tree, cuts));
        pointers.set(e.pointerId, p);
        return paint();
      }
      if (moved < 6) return;
      unaim(); spin = null;
      // prawy przycisk, wciśnięte kółko albo Shift: przesuwanie; lewy: obrót
      const pan = button !== 0 || e.shiftKey;
      stage.classList.toggle('pan', pan);
      if (pan) view.px += dx; else view.yaw += dx * 0.008;
      if (view.zoom > 1) view.py += dy;
    }
    pointers.set(e.pointerId, p);
    if (pointers.size === 2) {
      const [a, b] = [...pointers.values()], d = Math.hypot(a.x - b.x, a.y - b.y);
      if (pinch) view.zoomAt((a.y + b.y) / 2, d / pinch, true);
      pinch = d; view.px += dx / 2; view.py += dy / 2;
    }
    paint();
  });
  stage.addEventListener('pointerup', (e) => {
    const p = pos(e), tap = pointers.size === 1 && moved < 6, held = slide;
    slide = null; if (held) paint();
    pointers.delete(e.pointerId); pinch = 0;
    stage.classList.remove('pan');
    if (!tap || lesson || button !== 0) return;
    if (season) return;
    if (report) {
      if (mode !== 'mine') return;
      const near = markers().map((m) => ({ m, d: Math.hypot(m.p.x - p.x, m.p.y - p.y) })).sort((a, b) => a.d - b.d)[0];
      if (near && near.d < 22) select(near.m.key, true);
      return;
    }
    // pierwsze kliknięcie zaznacza cięcie, kliknięcie w zaznaczone tnie, a w inne miejsce tej samej gałęzi przenosi
    view.layout(inset());
    if (held && held.hit) return doCut(aimed);
    if (held) { aimed = view.slide(aimed, p.x, p.y, Sad.keep(tree, cuts)); return paint(); }
    // cięcie trzyma się swojej gałęzi: kliknięcie poza nią tylko je kasuje, nigdy nie przenosi na inną
    if (aimed) return mark(null);
    mark(view.pick(p.x, p.y, Sad.keep(tree, cuts), e.pointerType === 'mouse' ? 9 : 20));
  });
  stage.addEventListener('pointercancel', (e) => { pointers.delete(e.pointerId); pinch = 0; slide = null; stage.classList.remove('pan'); paint(); });
  stage.addEventListener('contextmenu', (e) => e.preventDefault());
  // bez tego wciśnięte kółko włącza w przeglądarce autoprzewijanie
  stage.addEventListener('mousedown', (e) => { if (e.button === 1) e.preventDefault(); });
  stage.addEventListener('pointerleave', () => { unaim(); paint(); });
  stage.addEventListener('wheel', (e) => {
    e.preventDefault(); spin = null;
    const p = pos(e);
    if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) view.px -= e.deltaX;
    else view.zoomAt(p.y, Math.exp(-Math.max(-60, Math.min(60, e.deltaY)) * 0.006));
    aim(p, 9);
  }, { passive: false });

  let spin = null;
  function turn(to) {
    unaim();
    if (calm.matches) view.yaw = to; else spin = { from: view.yaw, to, t0: performance.now() };
    paint();
  }
  const zoomBtn = (f) => { unaim(); spin = null; view.zoomAt(view.h / 2, f); paint(); };
  $('left').onclick = () => turn((spin ? spin.to : view.yaw) - 0.7);
  $('right').onclick = () => turn((spin ? spin.to : view.yaw) + 0.7);
  $('zin').onclick = () => zoomBtn(1.4);
  $('zout').onclick = () => zoomBtn(1 / 1.4);
  $('center').onclick = () => { unaim(); spin = null; view.reset(); paint(); };
  $('undo').onclick = undo;
  function undo() { if (report || season || lesson || !cuts.length) return; cuts.pop(); falling = []; hover = null; mark(null); refresh(); if (advice) showAdvice(0); }
  addEventListener('keydown', (e) => {
    if ($('play').hidden) return;
    if (aimed && !report && !season && !lesson) {
      if (e.key === 'Escape') return mark(null);
      if (e.key === 'Enter' && !(e.target.closest && e.target.closest('button'))) { e.preventDefault(); return doCut(aimed); }
      if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
        const b = tree.branches[aimed.b], hi = Math.min(Sad.keep(tree, cuts)[b.id], b.len) - 0.5;
        e.preventDefault();
        aimed = { b: b.id, s: Math.max(b.parent < 0 ? 4 : b.collar, Math.min(hi, aimed.s + (e.key === 'ArrowUp' ? 1 : -1))) };
        return paint();
      }
    }
    if ((e.ctrlKey || e.metaKey) && e.key === 'z') { e.preventDefault(); undo(); }
    else if (e.shiftKey && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) { unaim(); spin = null; view.px += e.key === 'ArrowLeft' ? 60 : -60; paint(); }
    else if (e.key === 'ArrowLeft') turn((spin ? spin.to : view.yaw) - 0.35);
    else if (e.key === 'ArrowRight') turn((spin ? spin.to : view.yaw) + 0.35);
  });

  /* ---------- podpowiedź: jedno cięcie i jego uzasadnienie ---------- */
  $('ask').onclick = () => (advice ? closeAdvice() : openAdvice());
  $('aClose').onclick = closeAdvice;
  $('aNext').onclick = () => showAdvice(advice.i + 1);
  $('aDo').onclick = () => doCut(advice.now.cut);
  function openAdvice() {
    advice = { plan: life ? Sad.yearPlan(life.now.me) : Sad.ideal(tree), i: 0, now: null, lit: 0 };
    $('play').classList.add('advising'); $('ask').setAttribute('aria-pressed', true);
    $('help').hidden = true; $('advice').hidden = false; hint('');
    showAdvice(0);
  }
  function closeAdvice() {
    advice = null;
    $('play').classList.remove('advising'); $('ask').setAttribute('aria-pressed', false);
    $('advice').hidden = true; $('help').hidden = false;
    camera();
  }
  function showAdvice(i) {
    const { list, full } = Sad.advise(tree, advice.plan, cuts), h = document.createElement('h2');
    advice.i = list.length ? i % list.length : 0;
    advice.now = list[advice.i] || null; advice.lit = performance.now();
    const a = advice.now;
    $('aStep').textContent = a ? T('Podpowiedź {0} z {1}', advice.i + 1, list.length) : T('Podpowiedź');
    h.textContent = a ? a.title : full ? T('Na ten rok wystarczy') : T('Nic więcej nie trzeba');
    const parts = a ? a.parts : [[null, full
      ? T('Zostało jeszcze coś do zrobienia, ale następne cięcie przekroczyłoby bezpieczną granicę. Resztę odłóż na kolejną zimę, inaczej drzewo odpowie wilkami.')
      : T('Nie widać już cięć, które wyraźnie pomogą. Każde następne zabierałoby zdrowe drewno i przyszłe owoce.')]];
    $('aBody').replaceChildren(h, ...parts.map(para)); $('aBody').scrollTop = 0;
    $('aDo').disabled = !a; $('aNext').disabled = list.length < 2;
    // drzewo ze zdjęć: to samo miejsce pokazujemy też na zdjęciu, dopóki drzewo nie urosło w symulacji
    $('aShot').hidden = !(a && own && !(life && life.past.length));
    if (!$('aShot').hidden) { const cap = Sad.shots.crop($('aPhoto'), tree, a.cut); $('aCap').textContent = cap; $('aShot').hidden = !cap; }
    camera(a && a.cut);
  }

  /* ---------- pokaz krok po kroku ---------- */
  const sleep = (ms) => new Promise((ok) => setTimeout(ok, ms));
  $('showMe').onclick = () => startLesson(id, seed, own);
  $('lAgain').onclick = () => startLesson(id, seed, own);
  $('lOther').onclick = () => startLesson(id, newSeed());
  $('lTry').onclick = () => open(id, seed, own);
  $('lPrev').onclick = () => step(lesson.i - 1);
  $('lNext').onclick = () => step(lesson.i + 1);
  $('lAuto').onclick = () => {
    lesson.auto = !lesson.auto; showAuto();
    if (lesson.auto && lesson.done) step(lesson.i + 1);
  };
  function showAuto() {
    $('lAuto').textContent = T(lesson.auto ? 'Pauza' : 'Odtwarzaj');
    $('lAuto').setAttribute('aria-pressed', lesson.auto);
  }
  function startLesson(newId, s, mine) {
    open(newId, s, mine);
    lesson = { steps: Sad.lesson(tree), i: 0, auto: true, glow: null, done: false };
    $('play').classList.add('learning');
    $('help').hidden = true; $('lesson').hidden = false; hint('');
    showAuto(); step(0);
  }
  function para([head, text]) {
    const p = document.createElement('p');
    if (head) { const b = document.createElement('b'); b.textContent = head; p.append(b); }
    p.append(text);
    return p;
  }
  /* Kamera: obrót do gałęzi i zbliżenie na miejsce cięcia (bez argumentu: cała roślina). */
  function camera(c) {
    view.layout(inset());
    let to = view.yaw + (c ? 0 : 0.5);
    const cam = { zoom: 1, px: 0, py: 0 };
    if (c) {
      const b = tree.branches[c.b], tip = b.pts[b.pts.length - 1], p = Sad.pointAt(b, c.s);
      if (Math.hypot(tip.x, tip.z) > 5) {
        const d = Math.atan2(tip.z, tip.x) - 0.5 - view.yaw;
        to = view.yaw + Math.atan2(Math.sin(d), Math.cos(d));
      }
      const box = inset(), h = view.h - box.t - box.b, half = (view.w - box.l - box.r) * 0.4;
      cam.zoom = 1.7;
      const k = (view.k / view.zoom) * cam.zoom, x = (p.x * Math.cos(to) + p.z * Math.sin(to)) * k;
      cam.px = Math.abs(x) > half ? Math.sign(x) * half - x : 0;
      cam.py = p.y * k - h * 0.45;
    }
    if (calm.matches) { view.yaw = to; Object.assign(view, cam); }
    else spin = { from: view.yaw, to, cam, start: { zoom: view.zoom, px: view.px, py: view.py }, t0: performance.now() };
    paint();
  }
  async function step(n) {
    const L = lesson, me = ++run, live = () => run === me && lesson === L;
    n = Math.max(0, Math.min(L.steps.length - 1, n));
    const st = L.steps[n];
    L.i = n; L.done = false; L.glow = st.glow || null;
    hover = null; falling = [];
    cuts = L.steps.slice(0, n).flatMap((s) => s.cuts || []);
    $('lStep').textContent = T('Krok {0} z {1}', n + 1, L.steps.length);
    const h = document.createElement('h2'); h.textContent = st.title;
    $('lBody').replaceChildren(h, ...st.parts.map(para)); $('lBody').scrollTop = 0;
    $('lPrev').disabled = n === 0;
    // nawigacja stoi zawsze w tym samym miejscu; na końcu tylko gaśnie
    $('lNext').disabled = $('lAuto').disabled = st.kind === 'end'; $('lEnd').hidden = st.kind !== 'end';
    refresh();
    let read = st.parts.reduce((a, p) => a + p[1].length, 0) * 45;
    if (st.kind === 'cut') {
      for (let i = 0; i < st.cuts.length; i++) {
        camera(st.cuts[i]);
        await sleep(750); if (!live()) return;
        hover = st.cuts[i]; L.lit = performance.now(); paint();
        // pierwsze cięcie czeka, aż da się przeczytać opis; następne idą szybciej
        await sleep(i ? 700 : Math.max(2500, read)); if (!live()) return;
        doCut(st.cuts[i]);
        await sleep(800); if (!live()) return;
      }
      $('lBody').append(para(st.after));
      $('lBody').scrollTop = $('lBody').scrollHeight;
      read = st.after[1].length * 45;
    } else camera();
    if (st.kind === 'end') return;
    await sleep(1500 + read); if (!live()) return;
    L.done = true;
    if (L.auto) step(n + 1);
  }

  /* ---------- ocena ---------- */
  const plural = (n, a, b, c) => n + ' ' + T(n === 1 ? a : Sad.lang === 'en' ? c : n % 10 > 1 && n % 10 < 5 && (n % 100 < 12 || n % 100 > 14) ? b : c);
  function grade(r) {
    const bush = tree.isBush && !Sad.mono(tree);
    if (r.fatal) return T('Tego drzewa już nie ma');
    if (r.score >= 90) return T('Ręka sadownika');
    if (r.score >= 75) return T('Dobra robota');
    if (r.score >= 55) return T(bush ? 'Krzew na tym skorzysta' : 'Drzewo na tym skorzysta');
    if (r.score >= 30) return T('Jest nad czym popracować');
    if (!cuts.length) return T('Sekator został w kieszeni');
    return T(bush ? 'Krzew odchoruje to cięcie' : 'Drzewo odchoruje to cięcie');
  }
  function item(key, mark, color, title, text) {
    const el = document.createElement('button');
    el.className = 'item'; el.dataset.key = key; el.style.setProperty('--c', color);
    const i = document.createElement('i'), d = document.createElement('div'), b = document.createElement('b'), s = document.createElement('span');
    i.textContent = mark; b.textContent = title; s.textContent = text;
    d.append(b, s); el.append(i, d);
    el.onclick = () => select(key);
    return el;
  }
  /* Wpis z odpowiedzią na pytanie „co zrobić inaczej”: rozwija się i pokazuje to na drzewie. */
  function fixable(key, mark, color, title, text, fix) {
    const el = item(key, mark, color, title, text), box = el.querySelector('div');
    fixes[key] = fix;
    const span = (cls, t) => { const s = document.createElement('span'); s.className = cls; s.textContent = t; return s; };
    const f = span('fix', ''), h = document.createElement('b');
    h.textContent = T('Co zrobić inaczej'); f.append(h, fix.text);
    [['cut', 'good', T('Tu ciąć')], ['stay', 'stay', T('To powinno zostać')], ['mine', 'cut', T('Twoje cięcie')]].forEach(([k, col, name]) => {
      if (!fix[k].length) return;
      const s = span('key', name); s.style.setProperty('--k', Sad.COL[col]); f.append(s);
    });
    box.append(span('more', fix.cut.length || fix.stay.length ? T('Pokaż, co zrobić inaczej') : T('Pokaż na drzewie')), f);
    return el;
  }
  $('done').onclick = () => (life ? pass(cuts, 1) : showReport());
  function showReport() {
    if (advice) closeAdvice();
    spin = null;
    report = Sad.judge(tree, cuts);
    idealCuts = Sad.ideal(tree);
    const r = report, out = [];
    hover = null; aimed = null; falling = []; sel = null; $('tip').hidden = true; hint('');
    $('score').textContent = r.score; $('grade').textContent = grade(r);
    $('summary').textContent = T('Rozwiązane problemy: {0} z {1}. Zdjęte {2}% korony, bezpieczna granica to ok. {3}%.', r.solved, r.total, Math.round(r.removed * 100), Math.round(r.limit * 100));
    const note = (t, bad) => { const p = document.createElement('p'); p.className = 'note' + (bad ? ' bad' : ''); p.textContent = t; out.push(p); };
    fixes = {}; detail = null;
    if (r.over > 0 && !r.fatal) out.push(fixable('o', '!', 'var(--bad)', T('Za dużo naraz'), T('Korzenie zostały te same, więc cała ich siła pójdzie w nieliczne pąki i latem wystrzeli las wilków. Resztę lepiej rozłożyć na kolejne lata.'), Sad.fix.tooMuch(tree, r)));
    const group = (v, head) => {
      const l = r.items.map((i, n) => [i, n]).filter(([i]) => i.verdict === v);
      if (!l.length) return;
      const h = document.createElement('h3'); h.textContent = `${head} (${l.length})`; out.push(h);
      l.forEach(([i, n]) => out.push(fixable('c' + n, n + 1, `var(--${v})`, i.title, i.text, Sad.fix.item(tree, i))));
    };
    group('bad', T('Złe cięcia')); group('soso', T('Ujdzie')); group('good', T('Dobre cięcia'));
    if (r.missed.length) {
      const h = document.createElement('h3'); h.textContent = T('Przeoczone ({0})', r.missed.length); out.push(h);
      r.missed.forEach((m, n) => out.push(fixable('m' + n, '!', '#7a2b8a', m.title, m.text, Sad.fix.missed(tree, m))));
    } else if (!r.fatal) note(T('Nic nie zostało przeoczone.'));
    if (r.short > 0 && r.items.length) out.push(fewSprouts(tree, r));
    else if (tree.isBush && r.spared.length && r.items.length) note(T('Zostawione odrosty to dobry ruch: za kilka lat zastąpią najstarsze pędy.'));
    else if (r.spared.length && r.items.length) note(T('Na drzewie: {0}. Przy odmładzaniu to w porządku: da się je przygiąć i zrobić z nich nowe gałęzie.', plural(r.spared.length, 'zostawiony wilk', 'zostawione wilki', 'zostawionych wilków')));
    if (r.corrected) note(T('{0} późniejszym, bliżej nasady: liczy się tylko efekt końcowy.', plural(r.corrected, 'cięcie poprawione', 'cięcia poprawione', 'cięć poprawionych')));
    $('list').replaceChildren(...out); $('list').scrollTop = 0;
    $('tools').hidden = $('help').hidden = true; $('report').hidden = false;
    stage.classList.remove('aim');
    view.reset(); setMode('mine');
  }
  const fewSprouts = (t, r) => fixable('s', '!', 'var(--bad)', T('Zabrakło odrostów na wymianę'), T('Powinny zostać {0}. Bez nich nie będzie czym zastąpić starzejących się pędów.', t.scenario.spare.n), Sad.fix.tooFew(t, r));
  function setMode(m) {
    mode = m;
    if (m !== 'mine') { sel = null; detail = null; document.querySelectorAll('.item.on').forEach((e) => e.classList.remove('on')); }
    document.querySelectorAll('.modes button').forEach((b) => b.setAttribute('aria-pressed', b.dataset.mode === m));
    paint();
  }
  document.querySelectorAll('.modes button').forEach((b) => (b.onclick = () => setMode(b.dataset.mode)));
  /* Wybór z listy obraca drzewo tak, by miejsce cięcia było z przodu i z boku pnia. */
  function select(key, fromTree) {
    // drugie kliknięcie zwija wpis
    if (!fromTree && sel === key) key = null;
    sel = key; detail = (key && fixes[key]) || null;
    if (season) scene(detail ? detail.scene : 'after');
    document.querySelectorAll('.item').forEach((e) => {
      const on = e.dataset.key === key;
      e.classList.toggle('on', on);
      if (on && fromTree) e.scrollIntoView({ block: 'nearest', behavior: calm.matches ? 'auto' : 'smooth' });
    });
    if (report && mode !== 'mine') setMode('mine');
    const spot = detail && (detail.cut[0] || detail.stay[0] || detail.mine[0] || detail.mark[0]);
    if (fromTree || !spot) return paint();
    const b = tree.branches[spot.b];
    const a = b.pts[b.pts.length - 1];
    if (Math.hypot(a.x, a.z) < 5) return paint();
    // yaw, przy którym czubek gałęzi patrzy w prawo i lekko do widza
    const want = Math.atan2(a.z, a.x) - 0.5;
    const diff = Math.atan2(Math.sin(want - view.yaw), Math.cos(want - view.yaw));
    turn(view.yaw + diff);
  }
  $('retry').onclick = () => open(id, seed, own);
  $('another').onclick = () => (own ? editMine() : open(id, newSeed()));
  $('openMine').onclick = () => Sad.shots.open();
  $('mBack').onclick = () => { $('mine').hidden = true; $('start').hidden = false; drawStart(); };
  $('goLife').onclick = () => openLife(id, seed, own);
  function editMine() { run++; lesson = null; life = null; season = null; tree = null; Sad.shots.open(); }
  $('back').onclick = () => { if (own) return editMine(); run++; lesson = null; life = null; season = null; $('play').hidden = true; $('start').hidden = false; tree = null; drawStart(); };

  /* ---------- upływ czasu ---------- */
  function openLife(newId, newSeedValue, mine) {
    own = mine || null; id = newId; seed = newSeedValue; run++; lesson = null; spin = null;
    $('lesson').hidden = true; $('play').classList.remove('learning');
    const now = Sad.lifeStart(id, seed, own && sprout(), stock);
    life = { now, past: [] };
    enter(now.me.tree);
  }
  /* Mija n lat: pierwsza zima z podanymi cięciami, następne bez cięcia. */
  function pass(yearCuts, n) {
    life.past.push({ now: life.now, cuts: yearCuts });
    const events = [];
    let first = null;
    for (let i = 0; i < n && !life.now.me.over; i++) {
      life.now = Sad.lifeStep(life.now, i ? [] : yearCuts);
      const me = life.now.me;
      if (!i) first = me.rep;
      // po kilku latach gałąź mogła dostać inny numer, więc wskazujemy tylko te z ostatniego roku
      events.forEach((e) => (e.branch = null));
      me.events.forEach((e) => { const j = events.findIndex((x) => x.id === e.id); if (j >= 0) events.splice(j, 1); events.push(Object.assign({}, e)); });
    }
    const me = life.now.me, yaw = view.yaw, was = life.past[life.past.length - 1].now.me;
    enter(me.tree); view.yaw = yaw;
    const rank = { bad: 0, soso: 1, good: 2 };
    events.sort((a, b) => rank[Sad.EVENTS[a.id][0]] - rank[Sad.EVENTS[b.id][0]]);
    season = { scene: 'after', before: { tree: was.tree, rep: first, cuts: yearCuts, age: was.age }, events, rep: first, n, harvest: me.hist[me.hist.length - 1], over: events.some((e) => e.id === 'dead') };
    showYear();
  }
  /* Panel roku pokazuje albo drzewo po roku, albo to z chwili cięcia. */
  function scene(name) {
    if (season.scene === name) return;
    season.scene = name;
    const old = name === 'before', yaw = view.yaw;
    tree = old ? season.before.tree : life.now.me.tree;
    cuts = old ? season.before.cuts : [];
    spin = null; view.setTree(tree); view.yaw = yaw;
    $('treeAge').textContent = `${T(tree.species.name)}, ${Sad.years(old ? season.before.age : life.now.me.age)}${rootName()}`;
    hint(old ? HINT_BEFORE : '');
    refresh();
  }
  const HINT_BEFORE = 'Drzewo z poprzedniej zimy, tuż po Twoim cięciu.';
  const num = (x, d) => x.toLocaleString(Sad.lang === 'pl' ? 'pl-PL' : 'en-GB', { maximumFractionDigits: d == null ? (x < 10 ? 1 : 0) : d });
  const kg = (x) => num(x) + ' kg';
  const SERIES = [['me', '#b8331f', 'Twoje'], ['model', '#2a6fb0', 'Cięte wzorcowo'], ['wild', '#9a6a00', 'Nigdy niecięte']];
  function showYear() {
    if (sel) { sel = null; detail = null; scene('after'); }
    fixes = {};
    const me = life.now.me, h = season.harvest, out = [], none = T('jeszcze bez owoców');
    hint(''); $('tip').hidden = true;
    const el = (tag, text, cls) => { const e = document.createElement(tag); if (text != null) e.textContent = text; if (cls) e.className = cls; return e; };
    $('yCount').textContent = num(h.count, 0); $('yUnit').textContent = T(tree.species.fruit);
    $('yTitle').textContent = T('Sezon {0}: {1}', h.age, h.kg < 0.05 ? none : kg(h.kg));
    $('ySummary').textContent = (h.count ? T('Średnio {0} g sztuka.', num(h.grams)) + ' ' : '')
      + T('Razem od początku: Twoje {0}, cięte wzorcowo {1}, nigdy niecięte {2}.', kg(me.total), kg(life.now.model.total), kg(life.now.wild.total));
    const head = (t) => out.push(el('h3', t));
    if (me.over) { const p = el('p', season.over ? T('Cofnij rok i spróbuj inaczej.') : T('Drzewo doszło do końca symulacji. Możesz cofnąć rok albo wrócić do sadu i zacząć od nowej sadzonki.'), 'note' + (season.over ? ' bad' : '')); out.push(p); }

    head(T('Do czego to doprowadziło'));
    season.events.forEach((e, n) => {
      const [tone, title, , src] = Sad.EVENTS[e.id];
      const it = fixable('e' + n, tone === 'good' ? '✓' : tone === 'bad' ? '!' : '•', `var(--${tone})`, T(title), Sad.eventText(e), Sad.fix.event(e, season.before, me));
      const meta = [season.n > 1 ? T('Sezon {0}', e.year) : '', src ? T('Źródło: {0}', Sad.SOURCES[src][0]) : ''].filter(Boolean).join(' · ');
      if (meta) it.querySelector('.more').before(el('span', meta, 'meta'));
      out.push(it);
    });
    if (!season.events.length) out.push(el('p', T('Spokojny rok: nic się nie zepsuło i nic nagle nie wyrosło.'), 'note'));

    if (me.hist.length > 1) {
      head(T('Plon rok po roku (kg)'));
      out.push(chart(el), table(el));
    }
    const r = season.rep, old = season.before.tree;
    // takie same wpisy łączymy w jeden, a na drzewie pokazujemy wszystkie naraz
    const groups = (list, fixOf) => {
      const map = new Map();
      list.forEach((x) => {
        const f = fixOf(x), k = x.title + x.text + f.text, g = map.get(k);
        if (!g) map.set(k, { x, f, n: 1 });
        else { g.n++; ['mine', 'cut', 'stay'].forEach((p) => g.f[p].push(...f[p])); }
      });
      return [...map.values()];
    };
    if (r.items.length) {
      head(T('Twoje cięcia ({0})', r.items.length));
      if (r.over > 0 && !r.fatal) out.push(fixable('o', '!', 'var(--bad)', T('Za dużo naraz'), T('Zdjęte {0}% korony, a bezpieczna granica to ok. {1}%.', Math.round(r.removed * 100), Math.round(r.limit * 100)), Sad.fix.tooMuch(old, r)));
      if (r.short > 0) out.push(fewSprouts(old, r));
      const rank = { bad: 0, soso: 1, good: 2 };
      groups(r.items, (i) => Sad.fix.item(old, i)).sort((a, b) => rank[a.x.verdict] - rank[b.x.verdict])
        .forEach(({ x, f, n }, j) => out.push(fixable('g' + j, x.verdict === 'good' ? '✓' : x.verdict === 'bad' ? '!' : '•', `var(--${x.verdict})`, x.title + (n > 1 ? ` (${n})` : ''), x.text, f)));
    }
    if (r.missed.length) {
      head(T('Zostawione kłopoty ({0})', r.missed.length));
      groups(r.missed, (m) => Sad.fix.missed(old, m)).forEach(({ x, f, n }, j) => out.push(fixable('m' + j, '!', '#7a2b8a', x.title + (n > 1 ? ` (${n})` : ''), x.text, f)));
    }
    const d = el('details'); d.append(el('summary', T('Skąd te liczby')));
    d.append(el('p', T('Krzywe plonu oraz główne skutki cięcia i światła pochodzą ze źródeł poniżej. Siła niektórych efektów to przybliżenie, a pogoda, odmiana i gleba nie są uwzględnione, więc porównuj drzewa między sobą, zamiast traktować kilogramy jak prognozę.')));
    const ul = el('ul');
    Object.values(Sad.SOURCES).forEach(([name, url]) => { const li = el('li'), a = el('a', name); a.href = url; a.target = '_blank'; a.rel = 'noopener'; li.append(a); ul.append(li); });
    d.append(ul); out.push(d);

    $('yList').replaceChildren(...out); $('yList').scrollTop = 0;
    $('tools').hidden = $('help').hidden = true; $('year').hidden = false;
    $('yNext').disabled = $('yFive').disabled = me.over;
    stage.classList.remove('aim');
    view.reset(); paint();
  }
  function table(el) {
    const d = el('details'), t = el('table'), tr = (cells, tag) => { const r = el('tr'); cells.forEach((c) => r.append(el(tag, c))); t.append(r); };
    tr([T('Sezon'), ...SERIES.map((s) => T(s[2]))], 'th');
    life.now.me.hist.forEach((h, i) => tr([h.age, ...SERIES.map(([k]) => num(life.now[k].hist[i].kg))], 'td'));
    d.append(el('summary', T('Pokaż tabelę')), t);
    return d;
  }
  function chart(el) {
    const NS = 'http://www.w3.org/2000/svg', W = 380, H = 150, l = 30, r = 10, t = 10, b = 20;
    const node = (tag, at, text) => { const e = document.createElementNS(NS, tag); Object.entries(at).forEach(([k, v]) => e.setAttribute(k, v)); if (text != null) e.textContent = text; return e; };
    const hist = SERIES.map(([k]) => life.now[k].hist), n = hist[0].length;
    const top = Math.max(1, ...hist.flat().map((h) => h.kg)), raw = top / 3, p10 = Math.pow(10, Math.floor(Math.log10(raw)));
    const tick = [1, 2, 5, 10].map((m) => m * p10).find((m) => m >= raw), max = Math.ceil(top / tick) * tick;
    const X = (i) => l + ((W - l - r) * i) / (n - 1), Y = (v) => H - b - ((H - t - b) * v) / max;
    const box = el('div', null, 'chart'), legend = el('div', null, 'legend'), wrap = el('div');
    SERIES.forEach(([, c, name]) => { const s = el('span'), i = el('i'); i.style.setProperty('--c', c); s.append(i, T(name)); legend.append(s); });
    const svg = node('svg', { viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': T('Plon rok po roku (kg)') });
    for (let v = 0; v <= max + 1e-9; v += tick) svg.append(node('line', { x1: l, x2: W - r, y1: Y(v), y2: Y(v), stroke: '#d6ccae' }), node('text', { x: l - 6, y: Y(v) + 4, 'text-anchor': 'end' }, num(v)));
    const every = Math.ceil(n / 8);
    hist[0].forEach((h, i) => { if (i % every === 0) svg.append(node('text', { x: X(i), y: H - 5, 'text-anchor': 'middle' }, h.age)); });
    const cross = node('line', { y1: t, y2: H - b, stroke: '#5c5a45', visibility: 'hidden' });
    svg.append(cross);
    // Twoje drzewo rysujemy na wierzchu
    [2, 1, 0].forEach((s) => {
      svg.append(node('polyline', { points: hist[s].map((h, i) => `${X(i)},${Y(h.kg)}`).join(' '), fill: 'none', stroke: SERIES[s][1], 'stroke-width': 2, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' }));
      svg.append(node('circle', { cx: X(n - 1), cy: Y(hist[s][n - 1].kg), r: 4, fill: SERIES[s][1], stroke: '#f1ead6', 'stroke-width': 2 }));
    });
    const tip = el('output'); tip.hidden = true;
    wrap.append(svg); wrap.style.position = 'relative'; wrap.append(tip); box.append(legend, wrap);
    svg.onpointermove = (e) => {
      const q = svg.getBoundingClientRect(), i = Math.max(0, Math.min(n - 1, Math.round((((e.clientX - q.left) / q.width) * W - l) / ((W - l - r) / (n - 1)))));
      cross.setAttribute('x1', X(i)); cross.setAttribute('x2', X(i)); cross.setAttribute('visibility', 'visible');
      tip.hidden = false;
      tip.replaceChildren(T('Sezon {0}', hist[0][i].age), ...SERIES.flatMap(([, , name], s) => [document.createElement('br'), `${T(name)}: ${kg(hist[s][i].kg)}`]));
      const px = (X(i) / W) * q.width;
      tip.style.left = (px > q.width / 2 ? Math.max(0, px - tip.offsetWidth - 8) : px + 8) + 'px';
    };
    svg.onpointerleave = () => { tip.hidden = true; cross.setAttribute('visibility', 'hidden'); };
    return box;
  }
  $('yNext').onclick = () => { const yaw = view.yaw; enter(life.now.me.tree); view.yaw = yaw; paint(); };
  $('yFive').onclick = () => pass([], 5);
  $('yBack').onclick = () => {
    const p = life.past.pop(), yaw = view.yaw;
    life.now = p.now;
    enter(life.now.me.tree); view.yaw = yaw;
    cuts = p.cuts.slice(); // cięcia wracają, można je cofnąć i wybrać inaczej
    refresh();
  };

  addEventListener('resize', () => {
    if (!$('start').hidden) return drawStart();
    if ($('play').hidden) return;
    view.resize(); paint();
  });
  plant(Sad.SPECIES[0]);
  setLang(readLang());
  drawStart();
  /* Do podglądu w konsoli i testów w przeglądarce. */
  Sad.debug = () => ({ view, tree, cuts, report, lesson, life, season, advice, aimed });
})();
