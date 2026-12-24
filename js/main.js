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
    startLabels();
    if (tree) relabel();
  }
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
  function plant(sp) {
    const list = Sad.SCENARIOS.filter((s) => s.species === sp.id);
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
    if (growing) $('season').textContent = T(growing.intro);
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
    view.setTree(Sad.generate(sc.id, seed));
    el.onclick = () => (how === 'lesson' ? startLesson : open)(sc.id, seed);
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
  let tree, id, seed, cuts, hover, falling, report, mode, sel, idealCuts, lesson = null, run = 0;

  function open(newId, newSeedValue) {
    id = newId; seed = newSeedValue; run++; lesson = null; spin = null;
    $('lesson').hidden = true; $('play').classList.remove('learning');
    tree = Sad.generate(id, seed);
    cuts = []; hover = null; falling = []; report = null; mode = 'mine'; sel = null;
    $('start').hidden = true; $('play').hidden = false; $('report').hidden = true;
    $('tools').hidden = $('help').hidden = false;
    labels();
    $('lim').style.left = tree.scenario.limit * 100 * GAUGE + '%';
    setHelp(!small.matches);
    hint(matchMedia('(pointer: coarse)').matches ? HINT_TOUCH : HINT_MOUSE);
    view.setTree(tree); view.yaw = 0.4; view.resize();
    refresh();
  }
  const GAUGE = 1.6; // cały pasek = 62% korony
  function setHelp(on) { $('helpToggle').setAttribute('aria-expanded', on); $('helpBody').hidden = !on; }
  $('helpToggle').onclick = () => setHelp($('helpBody').hidden);
  const HINT_TOUCH = 'Dotknij gałęzi, żeby zobaczyć cięcie, i jeszcze raz, żeby ciąć. Jeden palec obraca, dwa przesuwają i przybliżają.';
  const HINT_MOUSE = 'Kliknij gałąź, żeby ciąć. Lewy przycisk obraca, prawy przesuwa widok, kółko przybliża.';
  let hinted = '';
  function hint(t) { hinted = t; $('hint').textContent = t && T(t); }
  function labels() {
    const sc = tree.scenario;
    $('treeName').textContent = T(sc.name); $('treeAge').textContent = `${T(tree.species.name)}, ${T(sc.age)}`;
    $('brief').textContent = T(sc.brief);
    $('tips').replaceChildren(...sc.tips.map((t) => { const li = document.createElement('li'); li.textContent = T(t); return li; }));
    $('lim').title = T('Bezpieczna granica na jeden rok');
  }
  /* Zmiana języka w trakcie gry: cięcia zostają, podmieniają się tylko teksty. */
  function relabel() {
    labels(); hint(hinted); $('tip').hidden = true;
    if (report) { const keepMode = mode; showReport(); setMode(keepMode); }
    if (lesson) { lesson.steps = Sad.lesson(tree); showAuto(); step(lesson.i); }
  }

  function inset() {
    if (lesson && small.matches) return { t: 62, r: 10, b: view.h * 0.42 + 6, l: 10 };
    if (report) return small.matches ? { t: 62, r: 0, b: view.h * 0.54, l: 0 } : { t: 64, r: Math.min(430, view.w * 0.44), b: 10, l: 0 };
    // równe marginesy: drzewo stoi na środku ekranu, a ściąga go nie zasłania
    const side = small.matches ? 10 : lesson ? Math.min(324, view.w * 0.3) : Math.min(290, view.w * 0.2);
    return { t: 66, r: side, b: 104, l: side };
  }
  function refresh() {
    const f = Sad.removedFraction(tree, cuts);
    $('gone').textContent = Math.round(f * 100) + '%';
    $('fill').style.width = Math.min(100, f * 100 * GAUGE) + '%';
    $('gauge').classList.toggle('over', f > tree.scenario.limit);
    $('undo').disabled = !cuts.length;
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
    const shown = report && mode === 'ideal' ? idealCuts : report ? Sad.effective(tree, cuts) : cuts;
    const keep = Sad.keep(tree, shown);
    if (report && mode === 'mine') report.items.forEach((i, n) => v.overlay(i.cut, null, Sad.COL[i.verdict], sel === 'c' + n ? 0.85 : 0.3));
    v.drawTree(keep, shown);
    if (report && mode === 'mine') drawReport(keep);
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
    falling = falling.filter((f) => now - f.t0 < 650);
    falling.forEach((f) => {
      const t = Math.max(0, now - f.t0) / 650;
      g.save(); g.translate(0, t * t * v.h * 0.5);
      v.overlay(f.cut, f.keep, '#5b4334', 1 - t); g.restore();
    });
    if (falling.length || spin || (lesson && hover && !calm.matches)) paint();
  }
  function drawReport(keep) {
    const v = view;
    report.missed.forEach((m, n) => {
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
  let button = 0, moved = 0, pinch = 0, touchAim = null;
  const pos = (e) => { const r = stage.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };

  /* W trybie pokazowym cięcie wskazuje lekcja, więc obrót i zoom go nie gaszą. */
  function unaim() { if (!lesson) hover = null; touchAim = null; $('tip').hidden = true; }
  function aim(p, tol) {
    if (lesson) return paint();
    view.layout(inset());
    const h = report ? null : view.pick(p.x, p.y, Sad.keep(tree, cuts), tol);
    hover = h;
    stage.classList.toggle('aim', !!h);
    const tip = $('tip');
    tip.hidden = !h;
    if (h) {
      describe(h, tip);
      const w = tip.offsetWidth, hh = tip.offsetHeight;
      tip.style.transform = `translate(${p.x + 18 + w > view.w ? Math.max(4, p.x - w - 18) : p.x + 18}px, ${Math.max(62, Math.min(view.h - hh - 8, p.y - hh - 14))}px)`;
    }
    paint();
  }
  /* Tylko fakty, które widać przy drzewie: ocena przychodzi dopiero na końcu. */
  function describe(h, tip) {
    const b = tree.branches[h.b], d = 2 * Sad.radiusAt(b, h.s);
    const at = Sad.place(tree, cuts.concat(h), h);
    const where = b.parent < 0 ? T('Cięcie na wysokości {0} cm', Math.round(Sad.pointAt(b, h.s).y))
      : at.at === 'base' ? T(b.kind === 'stem' ? 'Cięcie przy samej ziemi' : 'Cięcie przy nasadzie, za obrączką') : at.at === 'lateral' ? T('Cięcie tuż za odgałęzieniem') : T(b.kind === 'stem' ? 'Cięcie {0} cm od ziemi' : 'Cięcie {0} cm od nasady', Math.max(1, Math.round(h.s - b.collar)));
    const lines = [where, T('Średnica {0}, {1}', Sad.cm(d), T(d < 2.5 ? 'sekator' : d < 4.5 ? 'nożyce dwuręczne' : 'piła'))];
    if (b.kind === 'stem') lines.push(b.age === 1 ? T('Wiek: 1 rok') : T(b.age < 5 ? 'Wiek: ok. {0} lata' : 'Wiek: ok. {0} lat', b.age));
    if (b.parent === 0 && b.kind === 'limb' && !tree.isVase) {
      lines.push(T('Grubość: {0}% przewodnika', Math.round((100 * b.r0) / Sad.radiusAt(tree.branches[0], b.s0))));
    }
    const t = document.createElement('b');
    t.textContent = Sad.label(b);
    tip.replaceChildren(t, ...lines.flatMap((l, i) => (i ? [document.createElement('br'), l] : [l])));
  }
  function doCut(h) {
    if (!calm.matches) falling.push({ cut: h, keep: Sad.keep(tree, cuts), t0: performance.now() });
    cuts.push(h); hover = null; touchAim = null; $('tip').hidden = true; hint('');
    refresh();
  }

  stage.addEventListener('pointerdown', (e) => {
    stage.setPointerCapture(e.pointerId);
    pointers.set(e.pointerId, pos(e));
    button = e.button;
    if (pointers.size === 1) moved = 0; else { moved = 99; pinch = 0; }
  });
  stage.addEventListener('pointermove', (e) => {
    const p = pos(e), old = pointers.get(e.pointerId);
    if (!old) { if (e.pointerType === 'mouse') aim(p, 9); return; }
    const dx = p.x - old.x, dy = p.y - old.y;
    if (pointers.size === 1) {
      moved += Math.hypot(dx, dy);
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
    const p = pos(e), tap = pointers.size === 1 && moved < 6;
    pointers.delete(e.pointerId); pinch = 0;
    stage.classList.remove('pan');
    if (!tap || lesson || button !== 0) return;
    if (report) {
      if (mode !== 'mine') return;
      const near = markers().map((m) => ({ m, d: Math.hypot(m.p.x - p.x, m.p.y - p.y) })).sort((a, b) => a.d - b.d)[0];
      if (near && near.d < 22) select(near.m.key, true);
      return;
    }
    if (e.pointerType === 'mouse') { aim(p, 9); if (hover) doCut(hover); return; }
    // dotyk: pierwsze dotknięcie pokazuje, drugie w pobliżu tnie
    if (touchAim && hover && Math.hypot(p.x - touchAim.x, p.y - touchAim.y) < 32) { doCut(hover); return; }
    aim(p, 20); touchAim = hover ? p : null;
  });
  stage.addEventListener('pointercancel', (e) => { pointers.delete(e.pointerId); pinch = 0; stage.classList.remove('pan'); });
  stage.addEventListener('contextmenu', (e) => e.preventDefault());
  // bez tego wciśnięte kółko włącza w przeglądarce autoprzewijanie
  stage.addEventListener('mousedown', (e) => { if (e.button === 1) e.preventDefault(); });
  stage.addEventListener('pointerleave', () => { if (!touchAim) { unaim(); paint(); } });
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
  function undo() { if (report || lesson || !cuts.length) return; cuts.pop(); falling = []; hover = null; refresh(); }
  addEventListener('keydown', (e) => {
    if ($('play').hidden) return;
    if ((e.ctrlKey || e.metaKey) && e.key === 'z') { e.preventDefault(); undo(); }
    else if (e.shiftKey && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) { unaim(); spin = null; view.px += e.key === 'ArrowLeft' ? 60 : -60; paint(); }
    else if (e.key === 'ArrowLeft') turn((spin ? spin.to : view.yaw) - 0.35);
    else if (e.key === 'ArrowRight') turn((spin ? spin.to : view.yaw) + 0.35);
  });

  /* ---------- pokaz krok po kroku ---------- */
  const sleep = (ms) => new Promise((ok) => setTimeout(ok, ms));
  $('showMe').onclick = () => startLesson(id, seed);
  $('lAgain').onclick = () => startLesson(id, seed);
  $('lOther').onclick = () => startLesson(id, newSeed());
  $('lTry').onclick = () => open(id, seed);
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
  function startLesson(newId, s) {
    open(newId, s);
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
    const bush = tree.isBush;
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
  $('done').onclick = showReport;
  function showReport() {
    report = Sad.judge(tree, cuts);
    idealCuts = Sad.ideal(tree);
    const r = report, out = [];
    hover = null; falling = []; sel = null; $('tip').hidden = true; hint('');
    $('score').textContent = r.score; $('grade').textContent = grade(r);
    $('summary').textContent = T('Rozwiązane problemy: {0} z {1}. Zdjęte {2}% korony, bezpieczna granica to ok. {3}%.', r.solved, r.total, Math.round(r.removed * 100), Math.round(r.limit * 100));
    const note = (t, bad) => { const p = document.createElement('p'); p.className = 'note' + (bad ? ' bad' : ''); p.textContent = t; out.push(p); };
    if (r.over > 0 && !r.fatal) note(T('Za dużo naraz. Korzenie zostały te same, więc cała ich siła pójdzie w nieliczne pąki i latem wystrzeli las wilków. Resztę lepiej rozłożyć na kolejne lata.'), true);
    const group = (v, head) => {
      const l = r.items.map((i, n) => [i, n]).filter(([i]) => i.verdict === v);
      if (!l.length) return;
      const h = document.createElement('h3'); h.textContent = `${head} (${l.length})`; out.push(h);
      l.forEach(([i, n]) => out.push(item('c' + n, n + 1, `var(--${v})`, i.title, i.text)));
    };
    group('bad', T('Złe cięcia')); group('soso', T('Ujdzie')); group('good', T('Dobre cięcia'));
    if (r.missed.length) {
      const h = document.createElement('h3'); h.textContent = T('Przeoczone ({0})', r.missed.length); out.push(h);
      r.missed.forEach((m, n) => out.push(item('m' + n, '!', '#7a2b8a', m.title, m.text)));
    } else if (!r.fatal) note(T('Nic nie zostało przeoczone.'));
    if (r.short > 0 && r.items.length) note(T('Zabrakło odrostów na wymianę: powinny zostać {0}. Bez nich nie będzie czym zastąpić starzejących się pędów.', tree.scenario.spare.n));
    else if (tree.isBush && r.spared.length && r.items.length) note(T('Zostawione odrosty to dobry ruch: za kilka lat zastąpią najstarsze pędy.'));
    else if (r.spared.length && r.items.length) note(T('Na drzewie: {0}. Przy odmładzaniu to w porządku: da się je przygiąć i zrobić z nich nowe gałęzie.', plural(r.spared.length, 'zostawiony wilk', 'zostawione wilki', 'zostawionych wilków')));
    if (r.corrected) note(T('{0} późniejszym, bliżej nasady: liczy się tylko efekt końcowy.', plural(r.corrected, 'cięcie poprawione', 'cięcia poprawione', 'cięć poprawionych')));
    $('list').replaceChildren(...out); $('list').scrollTop = 0;
    $('tools').hidden = $('help').hidden = true; $('report').hidden = false;
    stage.classList.remove('aim');
    view.reset(); setMode('mine');
  }
  function setMode(m) {
    mode = m;
    document.querySelectorAll('.modes button').forEach((b) => b.setAttribute('aria-pressed', b.dataset.mode === m));
    paint();
  }
  document.querySelectorAll('.modes button').forEach((b) => (b.onclick = () => setMode(b.dataset.mode)));
  /* Wybór z listy obraca drzewo tak, by miejsce cięcia było z przodu i z boku pnia. */
  function select(key, fromTree) {
    sel = key;
    document.querySelectorAll('.item').forEach((e) => {
      const on = e.dataset.key === key;
      e.classList.toggle('on', on);
      if (on && fromTree) e.scrollIntoView({ block: 'nearest', behavior: calm.matches ? 'auto' : 'smooth' });
    });
    if (mode !== 'mine') setMode('mine');
    if (fromTree) return paint();
    const b = tree.branches[key[0] === 'c' ? report.items[+key.slice(1)].cut.b : report.missed[+key.slice(1)].b];
    const a = b.pts[b.pts.length - 1];
    if (Math.hypot(a.x, a.z) < 5) return paint();
    // yaw, przy którym czubek gałęzi patrzy w prawo i lekko do widza
    const want = Math.atan2(a.z, a.x) - 0.5;
    const diff = Math.atan2(Math.sin(want - view.yaw), Math.cos(want - view.yaw));
    turn(view.yaw + diff);
  }
  $('retry').onclick = () => open(id, seed);
  $('another').onclick = () => open(id, newSeed());
  $('back').onclick = () => { run++; lesson = null; $('play').hidden = true; $('start').hidden = false; tree = null; drawStart(); };

  addEventListener('resize', () => {
    if ($('play').hidden) return drawStart();
    view.resize(); paint();
  });
  plant(Sad.SPECIES[0]);
  setLang(readLang());
  drawStart();
  /* Do podglądu w konsoli i testów w przeglądarce. */
  Sad.debug = () => ({ view, tree, cuts, report, lesson });
})();
