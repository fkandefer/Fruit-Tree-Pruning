/* Ekran „Moje drzewo ze zdjęć": wgranie dwóch zdjęć, wskazanie pnia, poprawianie znalezionych gałęzi.
   Zdjęcia zostają w przeglądarce: nic nie jest nigdzie wysyłane. */
(function () {
  const Sad = globalThis.Sad;
  const { T, photo } = Sad;
  const $ = (id) => document.getElementById(id);
  const MAX = 1200, KEY = 'myTree';
  const canvas = $('shot'), g = canvas.getContext('2d');
  const imgs = [null, null], thick = [null, null];
  let my = { species: 'jablon', stock: 'polkarlowa', age: 6, height: 350, turn: 1, photos: [null, null] };
  let drag = null, editing = null, model = null; // drag: chwycony uchwyt, editing: stan sprzed ruchu suwaka, model: podgląd 3D
  let side = 0, tool = 'pick', sel = 0, spot = 0, form = true, past = [], sens = [0, 0], poor = [false, false], cam = { z: 1, x: 0, y: 0 }, stroke = null, busy = false;

  const ph = () => my.photos[side];
  const line = (id, s) => my.photos[s == null ? side : s].lines.find((l) => l.id === id);
  const el = (tag, text, cls) => { const e = document.createElement(tag); if (text != null) e.textContent = text; if (cls) e.className = cls; return e; };
  const name = (l, s) => (s === 0 ? String(l.id) : l.pair ? String(l.pair) : 'B' + l.id);
  const marked = (p) => !!(p && p.base && p.top && p.lines.length);
  const ready = () => marked(my.photos[0]) && (!my.photos[1] || marked(my.photos[1])); // drugie zdjęcie jest opcjonalne
  const single = () => !my.photos[1];

  /* ---------- zapis w tej przeglądarce ---------- */
  function save() { try { localStorage.setItem(KEY, JSON.stringify(my)); } catch (e) { /* brak miejsca albo tryb prywatny: zostaje do zamknięcia karty */ } }
  async function restore() {
    let old = null;
    try { old = JSON.parse(localStorage.getItem(KEY)); } catch (e) { return; }
    if (!old || !old.photos || !Sad.SPECIES.some((s) => s.id === old.species)) return;
    try { for (let i = 0; i < 2; i++) if (old.photos[i]) imgs[i] = await picture(old.photos[i].url); } catch (e) { return; }
    my = old;
    form = !my.photos[0];
    if (!form && my.photos[0].blank && my.photos[0].lines.length < 2) tool = 'draw';
  }
  const picture = (url) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = url; });

  /* ---------- formularz ---------- */
  async function load(i, file) {
    if (!file) return;
    $('mError').textContent = '';
    const src = URL.createObjectURL(file);
    try {
      const raw = await picture(src), k = Math.min(1, MAX / Math.max(raw.naturalWidth, raw.naturalHeight)), c = document.createElement('canvas');
      c.width = Math.round(raw.naturalWidth * k); c.height = Math.round(raw.naturalHeight * k);
      c.getContext('2d').drawImage(raw, 0, 0, c.width, c.height);
      const url = c.toDataURL('image/jpeg', 0.82);
      imgs[i] = await picture(url); thick[i] = null; sens[i] = 0; past = [];
      my.photos[i] = { w: c.width, h: c.height, url, base: null, top: null, lines: [] };
      const other = my.photos[1 - i];
      if (other) other.lines.forEach((l) => { l.pair = null; l.alone = false; });
      save(); show();
    } catch (e) {
      $('mError').textContent = T('Nie udało się otworzyć tego pliku. Zapisz zdjęcie jako JPG albo PNG i spróbuj ponownie.');
    } finally { URL.revokeObjectURL(src); }
  }
  [0, 1].forEach((i) => ($('mFile' + i).onchange = (e) => { load(i, e.target.files[0]); e.target.value = ''; }));
  $('mGo').onclick = () => start(false);
  // rysunek zastępuje zdjęcia, więc gdy jest co stracić, pytamy drugim kliknięciem
  let sure = false;
  $('mBlank').onclick = () => {
    if (my.photos[0] && my.photos[0].blank) return start(false);
    if (my.photos.some(Boolean) && !sure) { sure = true; $('mBlank').textContent = T('Kliknij jeszcze raz: usunie dodane zdjęcia'); return; }
    start(true);
  };
  function start(drawn) {
    const age = Math.round(+$('mAge').value), height = Math.round(parseFloat($('mHeight').value) * 100), end = Sad.life($('mSpecies').value, $('mStock').value).end;
    let bad = '';
    if (!my.photos[0] && my.photos[1]) { my.photos.reverse(); imgs.reverse(); thick.reverse(); } // jedyne zdjęcie to zawsze przód
    if (!drawn && !my.photos[0]) bad = T('Dodaj zdjęcie drzewa.');
    else if (!(age >= 1 && age < end)) bad = T('Podaj wiek od 1 do {0} lat.', end - 1);
    else if (!(height >= 80 && height <= 1200)) bad = T('Podaj wysokość od 0,8 do 12 metrów.');
    $('mError').textContent = bad;
    if (bad) return;
    Object.assign(my, { species: $('mSpecies').value, stock: $('mStock').value, age, height, turn: +$('mTurn').value });
    form = false; side = marked(my.photos[0]) && !ready() ? 1 : 0; sel = 0; cam = { z: 1, x: 0, y: 0 };
    if (drawn) return sheet();
    tool = my.photos[0].blank ? 'draw' : 'pick';
    save(); show();
  }
  /* Kartka zamiast zdjęcia: niebo, trawa i sam pień. */
  async function sheet() {
    const p = photo.blank(my), c = document.createElement('canvas'), x = c.getContext('2d');
    c.width = p.w; c.height = p.h;
    x.fillStyle = '#c3cfd0'; x.fillRect(0, 0, p.w, p.h); x.fillStyle = '#8c9660'; x.fillRect(0, p.base.y, p.w, p.h);
    p.url = c.toDataURL('image/jpeg', 0.8);
    imgs[0] = await picture(p.url); imgs[1] = null; thick[0] = thick[1] = null; past = []; poor = [false, false];
    my.photos = [p, null]; side = 0; tool = 'draw';
    save(); show();
  }
  // wpisane dane mają przetrwać dodanie zdjęcia i zmianę języka
  $('mSpecies').onchange = (e) => { my.species = e.target.value; };
  $('mStock').onchange = (e) => { my.stock = e.target.value; };
  $('mTurn').onchange = (e) => { my.turn = +e.target.value; };
  $('mAge').onchange = (e) => { my.age = Math.round(+e.target.value) || my.age; };
  $('mHeight').onchange = (e) => { my.height = Math.round(parseFloat(e.target.value) * 100) || my.height; };
  $('mNoSide').onclick = () => {
    my.photos[1] = imgs[1] = thick[1] = null; past = []; side = 0; sel = 0;
    if (my.photos[0]) my.photos[0].lines.forEach((l) => { l.pair = null; l.alone = l.guess = false; });
    save(); show();
  };
  $('mForm').onclick = () => { form = true; show(); };

  /* ---------- szukanie gałęzi ---------- */
  function pixels(i) {
    const p = my.photos[i], c = document.createElement('canvas');
    c.width = p.w; c.height = p.h;
    const x = c.getContext('2d', { willReadFrequently: true });
    x.drawImage(imgs[i], 0, 0, p.w, p.h);
    return x.getImageData(0, 0, p.w, p.h).data;
  }
  function search() {
    busy = true; show();
    // przeglądarka musi zdążyć pokazać napis, zanim zacznie się liczenie
    setTimeout(() => {
      const p = ph(), hand = p.lines.filter((l) => l.id && !l.auto), d = photo.detect(p, pixels(side), sens[side]);
      my.photos[1 - side] && my.photos[1 - side].lines.forEach((l) => { l.pair = null; l.alone = false; });
      p.lines = d.lines; if (d.lines.length > 1) p.top = d.lines[0].pts[d.lines[0].pts.length - 1]; thick[side] = d.thick; poor[side] = d.poor;
      // to, co dorysowano ręcznie, zostaje po ponownym szukaniu
      hand.forEach((l) => {
        // poprawiona ręcznie linia zastępuje tę samą, znalezioną od nowa
        const H = photo.tall(p), end = (a, i) => a.pts[i < 0 ? a.pts.length - 1 : 0], far = (a, b, i) => Math.hypot(end(a, i).x - end(b, i).x, end(a, i).y - end(b, i).y) > H * 0.06;
        const same = p.lines.find((o) => o.id && o.auto && !far(o, l, 0) && !far(o, l, -1));
        if (same) return void Object.assign(same, { pts: l.pts, flag: l.flag, at: l.at, r: l.r, r1: l.r1, depth: l.depth, auto: false });
        const n = photo.draw(p, l.pts, d.thick); if (n) Object.assign(n, { flag: l.flag, at: l.at, r: l.r, r1: l.r1, depth: l.depth }); });
      if (ready()) photo.match(my.photos);
      busy = false; sel = 0; tool = 'pick';
      save(); show();
    }, 40);
  }
  const thickness = () => thick[side] || (thick[side] = photo.detect(ph(), pixels(side), sens[side]).thick);
  function change(fn) {
    past.push(JSON.stringify(my.photos.map((p) => p && p.lines))); if (past.length > 60) past.shift();
    fn(); save(); show();
  }
  $('mUndo').onclick = undo;
  function undo() {
    if (!past.length) return;
    const l = JSON.parse(past.pop());
    my.photos.forEach((p, i) => { if (p) p.lines = l[i]; });
    if (sel && !line(sel)) sel = 0;
    save(); show();
  }
  addEventListener('keydown', (e) => {
    if ($('mine').hidden || form || /INPUT|SELECT/.test(e.target.tagName)) return;
    if ((e.ctrlKey || e.metaKey) && e.key === 'z') { e.preventDefault(); undo(); }
    else if ((e.key === 'Delete' || e.key === 'Backspace') && sel) $('mDrop').click();
  });

  /* ---------- panel ---------- */
  const FLAGS = [['', 'Oceń z kształtu'], ['ok', 'Zdrowa, zostaje'], ['dead', 'Martwa'], ['broken', 'Złamana w dotkniętym miejscu'], ['cross', 'Ociera się o inną'], ['water', 'Wilk'], ['sucker', 'Odrost z podkładki']];
  const SICK = { jablon: 'Rak w dotkniętym miejscu', grusza: 'Zaraza ogniowa w dotkniętym miejscu', sliwa: 'Wyciek gumy w dotkniętym miejscu' };
  const options = (box, list, value) => { box.replaceChildren(...list.map(([v, t]) => { const o = el('option', t); o.value = v; return o; })); box.value = value; };
  function show() {
    $('mStart').hidden = !form; $('mEdit').hidden = form; canvas.hidden = form;
    options($('mSpecies'), Sad.SPECIES.filter((s) => s.id !== 'leszczyna').map((s) => [s.id, T(s.name)]), my.species);
    options($('mStock'), Sad.STOCKS.map((s) => [s.id, T(s.name)]), Sad.stockOf(my.species, my.stock));
    options($('mTurn'), [['1', T('W lewo, z drzewem po prawej ręce')], ['-1', T('W prawo, z drzewem po lewej ręce')]], String(my.turn));
    [0, 1].forEach((i) => { const p = my.photos[i], t = $('mThumb' + i); t.hidden = !p; if (p && t.src !== p.url) t.src = p.url; });
    $('mNoSide').hidden = $('mTurnRow').hidden = single();
    sure = false; $('mBlank').textContent = my.photos[0] && my.photos[0].blank ? T('Wróć do rysunku') : T('Narysuj drzewo bez zdjęcia');
    if (form) { $('mAge').value = my.age; $('mHeight').value = my.height / 100; return; }
    const p = ph(), step = !p.base ? 'base' : !p.top ? 'top' : 'edit', l = sel && line(sel);
    $('mSide').hidden = single();
    document.querySelectorAll('#mSide button').forEach((b) => b.setAttribute('aria-pressed', +b.dataset.side === side));
    document.querySelectorAll('#mTool button').forEach((b) => b.setAttribute('aria-pressed', b.dataset.tool === tool));
    $('mTool').hidden = $('mTools').hidden = step !== 'edit' || busy; $('mSensRow').hidden = !!p.blank;
    $('mRedo').textContent = p.blank ? T('Usuń wszystkie gałęzie') : T('Wskaż pień od nowa'); $('mBranch').hidden = !l || busy;
    $('mTitle').textContent = busy ? T('Szukam gałęzi…') : step === 'base' ? T('Dotknij miejsca, gdzie pień wychodzi z ziemi') : step === 'top' ? T('Teraz dotknij samego czubka drzewa')
      : l ? T('Gałąź {0}', name(l, side)) : p.blank ? T('Narysuj gałęzie') : T('Popraw to, czego program nie złapał');
    $('mText').textContent = busy ? '' : step !== 'edit' ? T('Te dwa punkty ustalają skalę i oś drzewa. Zdjęcie przybliżysz kółkiem albo dwoma palcami.')
      : l ? (tool === 'pick' ? T('Przeciągnij koniec, żeby zmienić kąt i długość, środek, żeby wygiąć, a nasadę, żeby przesunąć gałąź po pniu.') : T('Przełącz na „Wskaż i ustaw”, żeby przeciągać jej koniec, środek i nasadę.')) : tool === 'draw' ? T('Przeciągnij po gałęzi od nasady do końca. Zacznij tam, gdzie wyrasta z pnia albo z innej gałęzi.')
        : single() ? T('Dotknij linii, żeby ją usunąć albo opisać. Brakujące gałęzie dorysuj.')
        : T('Dotknij linii, żeby ją usunąć albo opisać. Ten sam numer na obu zdjęciach to ta sama gałąź. Pomarańczowe widać tylko tutaj, żółte mają niepewną parę.');
    $('mWarn').textContent = step === 'edit' && poor[side] && !busy ? T('Program słabo widzi to drzewo: przeszkadza tło, liście, mały kontrast albo źle wskazany pień. Wskaż pień od nowa, dorysuj gałęzie ręcznie albo zrób zdjęcie bezlistnego drzewa na tle nieba.') : '';
    $('mSens').value = sens[side]; $('mUndo').disabled = !past.length;
    $('mNext').textContent = single() || (ready() && side === 1) ? T('Pokaż podpowiedzi') : side ? T('Zdjęcie z przodu') : T('Dalej: zdjęcie z boku');
    // sam pień to za mało: brak podpowiedzi wyglądałby jak „drzewo jest w porządku”
    $('mNext').disabled = busy || step !== 'edit' || p.lines.length < 2;
    if (l) {
      $('mFlagRow').hidden = $('mDrop').hidden = !l.id; $('mPairRow').hidden = !l.id || single();
      if (l.id) {
        const other = my.photos[1 - side], list = marked(other) ? other.lines.filter((x) => x.id).map((x) => [String(x.id), side ? String(x.id) : name(x, 1)]) : [];
        options($('mPair'), [['', T('Nie widać jej tam')], ...list], l.pair ? String(l.pair) : '');
        const twin = l.pair && line(l.pair, 1 - side);
        options($('mFlag'), FLAGS.concat([['sick', SICK[my.species]]]).map(([v, t]) => [v, T(t)]), l.flag || (twin && twin.flag) || '');
      }
      $('mAngles').hidden = !l.id;
      if (l.id) angles();
      $('mWide').textContent = T('Grubość: ok. {0}', Sad.cm(2 * l.r * (my.height / photo.tall(p))));
    }
    resize(); preview();
  }
  document.querySelectorAll('#mSide button').forEach((b) => (b.onclick = () => go(+b.dataset.side)));
  document.querySelectorAll('#mTool button').forEach((b) => (b.onclick = () => { tool = b.dataset.tool; sel = 0; show(); }));
  function go(s) {
    if (busy) return;
    // na drugim zdjęciu od razu widać tę samą gałąź
    const l = sel && line(sel); sel = (l && l.pair) || 0;
    side = s; cam = { z: 1, x: 0, y: 0 }; show();
  }
  $('mSens').onchange = (e) => { past.push(JSON.stringify(my.photos.map((p) => p && p.lines))); sens[side] = +e.target.value; search(); };
  $('mRedo').onclick = () => { const p = ph(); if (p.blank) return change(() => { p.lines = p.lines.slice(0, 1); sel = 0; }); change(() => { p.base = p.top = null; photoClear(p); }); past = []; show(); };
  const view = new Sad.View($('mView'));
  view.yaw = 0.6;
  const photoClear = (p) => { p.lines = []; sel = 0; if (!single()) my.photos[1 - side].lines.forEach((l) => { l.pair = null; l.alone = false; }); };
  $('mDrop').onclick = () => change(() => { photo.remove(ph(), sel, my.photos[1 - side]); sel = 0; });
  $('mDone').onclick = () => { sel = 0; show(); };
  $('mPair').onchange = (e) => change(() => photo.setPair(my.photos, side, sel, +e.target.value));
  $('mFlag').onchange = (e) => change(() => {
    const l = line(sel), twin = l.pair && line(l.pair, 1 - side);
    if (twin) twin.flag = '';
    l.flag = e.target.value; l.at = spot;
  });
  /* ---------- kąty ---------- */
  function angles() {
    const l = line(sel), a = photo.angleOf(ph(), sel), b = model && model.branches.find((x) => x.src && x.src[side ? 'side' : 'front'] === sel);
    $('mAngle').value = a; $('mAngleText').textContent = T('Kąt od pnia lub gałęzi: {0}°', a);
    $('mDepthRow').hidden = !!l.pair;
    $('mDepth').value = l.depth || 0;
    $('mDepthText').textContent = l.depth == null ? T('Do tyłu lub do przodu: nie ustawiono') : l.depth > 0 ? T('Do przodu, w Twoją stronę: {0}°', l.depth) : l.depth < 0 ? T('Do tyłu, od Ciebie: {0}°', -l.depth) : T('Ani do przodu, ani do tyłu: 0°');
    $('mReal').textContent = b && (l.pair || l.depth != null) ? T('Prawdziwy kąt w przestrzeni: {0}°', photo.realAngle(model, b)) : '';
  }
  const slide = (id, fn) => {
    $(id).oninput = (e) => {
      if (!editing) { editing = JSON.stringify(my.photos.map((p) => p && p.lines)); past.push(editing); }
      ph().lines = JSON.parse(editing)[side]; fn(+e.target.value);
      paint(); preview(); angles();
    };
    $(id).onchange = () => { editing = null; save(); show(); };
  };
  slide('mAngle', (v) => photo.setAngle(ph(), sel, v));
  slide('mDepth', (v) => { line(sel).depth = Math.abs(v) < 3 ? 0 : v; });
  /* Podgląd 3D: to samo drzewo, które trafi do podpowiedzi. */
  function preview() {
    const box = $('mPreview');
    box.hidden = form || busy || !marked(my.photos[0]);
    model = box.hidden ? null : photo.build(Object.assign({}, my, { photos: [my.photos[0], marked(my.photos[1]) ? my.photos[1] : null] }));
    if (!model) return;
    const yaw = view.yaw; view.setTree(model); view.yaw = yaw; view.resize(); turntable();
    if (sel) angles();
  }
  function turntable() {
    const g3 = view.g, b = sel && model.branches.find((x) => x.src && x.src[side ? 'side' : 'front'] === sel);
    view.layout({ t: 6, r: 6, b: 4, l: 6 });
    g3.setTransform(view.d, 0, 0, view.d, 0, 0); g3.fillStyle = '#c3cfd0'; g3.fillRect(0, 0, view.w, view.h);
    view.ground(); view.drawTree();
    if (b) view.overlay({ b: b.id, s: 0 }, null, Sad.COL.cut, 0.9);
  }
  let spinX = null;
  $('mView').onpointerdown = (e) => { spinX = e.clientX; $('mView').setPointerCapture(e.pointerId); };
  $('mView').onpointermove = (e) => { if (spinX == null || !model) return; view.yaw += (e.clientX - spinX) * 0.012; spinX = e.clientX; turntable(); };
  $('mView').onpointerup = $('mView').onpointercancel = () => { spinX = null; };

  const wider = (k) => () => change(() => { const l = line(sel); l.r *= k; const t = l.pair && line(l.pair, 1 - side); if (t) t.r *= k; });
  $('mThin').onclick = wider(1 / 1.15); $('mFat').onclick = wider(1.15);
  $('mNext').onclick = () => { if (!single() && (side === 0 || !ready())) return go(1 - side); photo.match(my.photos); save(); Sad.openMine(my); };

  /* ---------- zdjęcie na ekranie ---------- */
  let W = 0, H = 0, D = 1;
  function resize() {
    const r = canvas.getBoundingClientRect(); D = Math.min(2, devicePixelRatio || 1); W = r.width; H = r.height;
    canvas.width = Math.round(W * D); canvas.height = Math.round(H * D); paint();
  }
  const scale = () => Math.min(W / ph().w, H / ph().h) * cam.z;
  const out = (p) => { const k = scale(), c = ph(); return { x: W / 2 + cam.x + (p.x - c.w / 2) * k, y: H / 2 + cam.y + (p.y - c.h / 2) * k }; };
  const into = (q) => { const k = scale(), c = ph(); return { x: Math.max(0, Math.min(c.w - 1, (q.x - W / 2 - cam.x) / k + c.w / 2)), y: Math.max(0, Math.min(c.h - 1, (q.y - H / 2 - cam.y) / k + c.h / 2)) }; };
  function trace(pts, color, width, dash) {
    g.lineJoin = g.lineCap = 'round'; g.setLineDash(dash || []);
    [['#16211acc', width + 2.5], [color, width]].forEach(([c, w]) => { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); pts.map(out).forEach((p, i) => (i ? g.lineTo(p.x, p.y) : g.moveTo(p.x, p.y))); g.stroke(); });
    g.setLineDash([]);
  }
  function paint() {
    if ($('mine').hidden || form || !ph() || !imgs[side] || !W) return;
    const p = ph(), k = scale(), o = out({ x: 0, y: 0 });
    g.setTransform(D, 0, 0, D, 0, 0); g.fillStyle = '#16211a'; g.fillRect(0, 0, W, H);
    g.drawImage(imgs[side], o.x, o.y, p.w * k, p.h * k);
    // na kartce stoi sadownik, a na prawdziwym zdjęciu skalę daje podana wysokość
    if (p.blank) { const f = out({ x: p.base.x + 300, y: p.base.y }), cm = (photo.tall(p) / my.height) * k; Sad.person(g, f.x, f.y, cm); }
    const color = (l) => (!l.id ? '#f1ead6' : l.id === sel ? '#ff5a3c' : l.guess && l.pair ? '#ffe066' : l.pair || single() ? '#7ec8ff' : '#ffa53d');
    p.lines.filter((l) => l.id !== sel || !sel).concat(sel ? line(sel) || [] : []).forEach((l) => trace(l.pts, color(l), l.id === sel && sel ? 4 : 2.2));
    g.font = '600 12px system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    p.lines.forEach((l) => {
      if (!l.id) return;
      const q = out(photo.at(l.pts, 0.8)), t = name(l, side) + (l.flag && l.flag !== 'ok' ? ' !' : ''), w = g.measureText(t).width + 9;
      g.fillStyle = '#16211ae0'; g.fillRect(q.x - w / 2, q.y - 8, w, 16); g.fillStyle = color(l); g.fillText(t, q.x, q.y + 0.5);
    });
    [p.base, p.top].forEach((m) => { if (!m) return; const q = out(m); g.beginPath(); g.arc(q.x, q.y, 6, 0, 7); g.fillStyle = '#c23a26'; g.fill(); g.lineWidth = 2; g.strokeStyle = '#fff'; g.stroke(); });
    grips().forEach((h) => { g.beginPath(); g.arc(h.x, h.y, 8, 0, 7); g.fillStyle = h.part === 'tip' ? '#ff5a3c' : '#fff'; g.fill(); g.lineWidth = 2.5; g.strokeStyle = h.part === 'tip' ? '#fff' : '#ff5a3c'; g.stroke(); });
    if (stroke) trace(stroke, '#ff5a3c', 4);
  }
  const fingers = new Map(); let moved = 0, gap = 0;
  const pos = (e) => { const r = canvas.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
  /* Uchwyty zaznaczonej gałęzi. */
  const grips = () => {
    const l = tool === 'pick' && sel && line(sel);
    return l ? [['tip', 1], ['mid', 0.5], ['base', 0]].map(([part, f]) => Object.assign({ part }, out(photo.at(l.pts, f)))) : [];
  };
  const drawing = () => tool === 'draw' && ph().base && ph().top;
  function zoom(q, f) {
    const z = Math.max(1, Math.min(8, cam.z * f)); f = z / cam.z;
    cam.x = (cam.x + W / 2 - q.x) * f + q.x - W / 2; cam.y = (cam.y + H / 2 - q.y) * f + q.y - H / 2; cam.z = z;
    if (z === 1) cam.x = cam.y = 0;
  }
  canvas.addEventListener('pointerdown', (e) => {
    if (busy) return;
    canvas.setPointerCapture(e.pointerId); fingers.set(e.pointerId, pos(e));
    if (fingers.size > 1) { if (drag) release(); stroke = null; moved = 99; gap = 0; } else {
      moved = 0;
      const q = pos(e), h = e.button === 0 && grips().map((x) => ({ part: x.part, d: Math.hypot(x.x - q.x, x.y - q.y) })).sort((a, b) => a.d - b.d)[0];
      if (h && h.d < (e.pointerType === 'mouse' ? 13 : 22)) drag = { part: h.part, was: JSON.stringify(my.photos.map((p) => p && p.lines)) };
      if (drawing() && e.button === 0) stroke = [into(pos(e))]; }
  });
  canvas.addEventListener('pointermove', (e) => {
    const old = fingers.get(e.pointerId); if (!old) return;
    const q = pos(e); moved += Math.hypot(q.x - old.x, q.y - old.y); fingers.set(e.pointerId, q);
    if (fingers.size === 2) {
      const [a, b] = [...fingers.values()], d = Math.hypot(a.x - b.x, a.y - b.y);
      cam.x += (q.x - old.x) / 2; cam.y += (q.y - old.y) / 2;
      if (gap) zoom({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }, d / gap);
      gap = d;
    } else if (drag) {
      if (moved > 4) { ph().lines = JSON.parse(drag.was)[side]; photo.move(ph(), sel, drag.part, into(q)); drag.on = true; preview(); }
    } else if (stroke) stroke.push(into(q));
    else if (moved > 6 && cam.z > 1) { cam.x += q.x - old.x; cam.y += q.y - old.y; }
    paint();
  });
  function release() { if (drag.on) { past.push(drag.was); save(); } drag = null; }
  canvas.addEventListener('pointerup', (e) => {
    if (!fingers.delete(e.pointerId)) return;
    if (drag && drag.on) { release(); return show(); }
    drag = null;
    const q = pos(e), p = ph(), s = stroke; gap = 0; stroke = null;
    if (s && moved > 12) {
      const map = p.blank ? null : thickness(); let l = null;
      change(() => { l = photo.draw(p, s, map); if (l && p.blank) l.depth = 0; if (l && ready()) photo.match(my.photos); });
      if (l) { sel = l.id; spot = 0.4; show(); } else { past.pop(); show(); $('mText').textContent = T('Ta linia nie zaczyna się przy żadnej gałęzi. Zacznij rysować tam, gdzie gałąź wyrasta.'); }
      return;
    }
    if (moved > 6 || e.button !== 0) return paint();
    const m = into(q);
    if (!p.base) { p.base = m; save(); return show(); }
    if (!p.top) {
      if (p.base.y - m.y < p.h * 0.15) { $('mText').textContent = T('Czubek musi być wyraźnie wyżej niż nasada pnia. Dotknij jeszcze raz.'); return; }
      p.top = m; return search();
    }
    if (tool === 'draw' && p.blank && moved > 6) return;
    const near = p.lines.map((l) => Object.assign({ l }, photo.nearest(l.pts, m))).sort((a, b) => a.d - b.d)[0];
    tool = 'pick';
    if (near && near.d * scale() < 18 && near.l.id) { sel = near.l.id; spot = near.f; } else sel = 0;
    show();
  });
  canvas.addEventListener('pointercancel', (e) => { fingers.delete(e.pointerId); if (drag) release(); stroke = null; gap = 0; paint(); });
  canvas.addEventListener('wheel', (e) => { e.preventDefault(); zoom(pos(e), Math.exp(-Math.max(-60, Math.min(60, e.deltaY)) * 0.006)); paint(); }, { passive: false });
  addEventListener('resize', () => { if (!$('mine').hidden && !form) resize(); });

  /* ---------- wycinek zdjęcia z miejscem cięcia ---------- */
  /* Zwraca podpis albo '' gdy tej gałęzi nie ma na zdjęciach. */
  function crop(box, tree, cut) {
    const b = tree.branches[cut.b], src = b.parent < 0 ? { front: 0, side: 0 } : b.src;
    if (!src) return '';
    const f = cut.s / b.len, seen = [src.front, src.side].map((id, s) => (id == null ? null : { s, l: line(id, s) })).filter((x) => x && x.l)
      .sort((x, y) => reach(y) - reach(x))[0];
    if (!seen) return '';
    const p = my.photos[seen.s], q = photo.at(seen.l.pts, f), w = box.clientWidth, h = box.clientHeight, d = Math.min(2, devicePixelRatio || 1);
    const k = h / (photo.tall(p) * 0.45), c = box.getContext('2d');
    box.width = w * d; box.height = h * d;
    c.setTransform(d, 0, 0, d, 0, 0); c.fillStyle = '#16211a'; c.fillRect(0, 0, w, h);
    const X = (z) => w / 2 + (z.x - q.x) * k, Y = (z) => h / 2 + (z.y - q.y) * k;
    c.drawImage(imgs[seen.s], X({ x: 0 }), Y({ y: 0 }), p.w * k, p.h * k);
    // to, co odpadnie
    c.beginPath(); for (let i = 0; i <= 12; i++) { const z = photo.at(seen.l.pts, f + ((1 - f) * i) / 12); if (i) c.lineTo(X(z), Y(z)); else c.moveTo(X(z), Y(z)); }
    c.lineCap = 'round'; c.lineWidth = 5; c.strokeStyle = '#2f7d4acc'; c.stroke();
    const n = photo.at(seen.l.pts, Math.min(1, f + 0.08)), a = Math.atan2(n.y - q.y, n.x - q.x) + Math.PI / 2, r = Math.max(9, seen.l.r * k * 1.8);
    [['#fff', 7], ['#d8361f', 4]].forEach(([col, wide]) => { c.beginPath(); c.moveTo(w / 2 - Math.cos(a) * r, h / 2 - Math.sin(a) * r); c.lineTo(w / 2 + Math.cos(a) * r, h / 2 + Math.sin(a) * r); c.lineWidth = wide; c.strokeStyle = col; c.stroke(); });
    if (p.blank) return seen.l.id ? T('Na Twoim rysunku, gałąź {0}. Czerwona kreska: tu ciąć.', name(seen.l, 0)) : T('Na Twoim rysunku, przewodnik. Czerwona kreska: tu ciąć.');
    return seen.s ? T('Na zdjęciu z boku, gałąź {0}. Czerwona kreska: tu ciąć.', name(seen.l, 1)) : seen.l.id ? T('Na zdjęciu z przodu, gałąź {0}. Czerwona kreska: tu ciąć.', name(seen.l, 0)) : T('Na zdjęciu z przodu, przewodnik. Czerwona kreska: tu ciąć.');
  }
  const reach = (x) => { const p = x.l.pts, k = photo.tall(my.photos[x.s]); return Math.hypot(p[p.length - 1].x - p[0].x, p[p.length - 1].y - p[0].y) / k; };

  let loaded = null;
  async function open() {
    $('start').hidden = $('play').hidden = true; $('mine').hidden = false;
    await (loaded = loaded || restore());
    show();
  }
  Sad.shots = { open, crop, show: () => { if (!$('mine').hidden) show(); }, state: () => ({ my, side, sel }) };
})();
