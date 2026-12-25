/* Generator drzew. Jednostki: centymetry, oś y do góry, pień rośnie w (0, y, 0).
   Drzewo to lista gałęzi; każda zna rodzica i miejsce przyczepu (s0 = odległość wzdłuż rodzica). */
(function () {
  const Sad = (globalThis.Sad = globalThis.Sad || {});

  function rng(seed) {
    let a = seed >>> 0;
    const f = () => {
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
    f.r = (lo, hi) => lo + (hi - lo) * f();
    f.pick = (arr) => arr[Math.floor(f() * arr.length)];
    return f;
  }

  const DEG = Math.PI / 180;
  const add3 = (a, b, k) => ({ x: a.x + b.x * k, y: a.y + b.y * k, z: a.z + b.z * k });
  const sub3 = (a, b) => add3(a, b, -1);
  const len3 = (a) => Math.hypot(a.x, a.y, a.z);
  const norm = (a) => { const l = len3(a) || 1; return { x: a.x / l, y: a.y / l, z: a.z / l }; };
  const dirOf = (az, angle) => ({
    x: Math.sin(angle * DEG) * Math.cos(az),
    y: Math.cos(angle * DEG),
    z: Math.sin(angle * DEG) * Math.sin(az),
  });

  function pointAt(b, s) {
    const n = b.pts.length - 1;
    const f = Math.max(0, Math.min(1, s / b.len)) * n;
    const i = Math.min(n - 1, Math.floor(f));
    return add3(b.pts[i], sub3(b.pts[i + 1], b.pts[i]), f - i);
  }
  function dirAt(b, s) {
    const n = b.pts.length - 1;
    const i = Math.min(n - 1, Math.floor(Math.max(0, Math.min(1, s / b.len)) * n));
    return norm(sub3(b.pts[i + 1], b.pts[i]));
  }
  function radiusAt(b, s) {
    const f = Math.max(0, Math.min(1, s / b.len));
    let r = b.r1 + (b.r0 - b.r1) * Math.pow(1 - f, 0.85);
    if (b.graft) r *= 1 + 0.28 * Math.exp(-Math.pow((s - b.graft) / 3, 2));
    return r;
  }

  /* Pąki siedzą co kilka centymetrów i obiegają pęd: u jabłoni, gruszy i śliwy co 2/5 obrotu, u leszczyny na przemian po dwóch stronach.
     u = kierunek, w którym pąk patrzy, prostopadły do pędu. */
  const BUD = { first: 5, gap: 4.5 };
  const cross3 = (a, b) => ({ x: a.y * b.z - a.z * b.y, y: a.z * b.x - a.x * b.z, z: a.x * b.y - a.y * b.x });
  function budAt(tree, b, i) {
    const s = BUD.first + BUD.gap * i, d = dirAt(b, s), a = b.shape * 6.283 + i * (tree.species && tree.species.id === 'leszczyna' ? Math.PI : 2.513);
    const e = norm(cross3(d, Math.abs(d.y) < 0.95 ? { x: 0, y: 1, z: 0 } : { x: 1, y: 0, z: 0 })), f = cross3(d, e);
    return { i, s, d, u: add3({ x: e.x * Math.cos(a), y: e.y * Math.cos(a), z: e.z * Math.cos(a) }, f, Math.sin(a)) };
  }
  /* Ostatni pąk poniżej miejsca s, czyli ten, z którego ruszy wzrost po cięciu. */
  function lastBud(tree, b, s) {
    const i = Math.floor((s - 0.3 - BUD.first) / BUD.gap);
    if (i < 0) return null;
    const bud = budAt(tree, b, i);
    return b.parent >= 0 && b.kind !== 'stem' && bud.s < (b.collar || 0) + 1 ? null : bud;
  }
  /* Nowy pęd odchodzi od starego pod kątem ok. 40° w stronę, w którą patrzy pąk. */
  const budDir = (bud, angle) => add3({ x: bud.d.x * Math.cos(angle * DEG), y: bud.d.y * Math.cos(angle * DEG), z: bud.d.z * Math.cos(angle * DEG) }, bud.u, Math.sin(angle * DEG));
  /* Strona pąka: 1 na zewnątrz korony, -1 do środka, 0 w bok. */
  function budSide(b, bud) {
    const p = pointAt(b, bud.s), r = Math.hypot(p.x, p.z);
    if (b.parent < 0 || b.mono || r < 3) return 0;
    const out = { x: (p.x / r) * 0.7, y: -0.7, z: (p.z / r) * 0.7 }, k = out.x * bud.d.x + out.y * bud.d.y + out.z * bud.d.z;
    const v = norm(add3(out, bud.d, -k)), c = v.x * bud.u.x + v.y * bud.u.y + v.z * bud.u.z;
    return c > 0.5 ? 1 : c < -0.5 ? -1 : 0;
  }

  /* Charakter drzewa: stałe cechy z jego numeru, te same przez całe życie. Dzięki nim każde rośnie po swojemu.
     lean: pochylenie pnia, bend: jego wygięcie, side(az): z której strony korona jest mocniejsza, fade: wiek, w którym przewodnik bez cięcia
     zaczyna przegrywać z konarami, tops: ile konarów go zastąpi, year(age): lepsze i gorsze lata. */
  const mix = (n) => { const x = Math.sin(n * 78.233 + 37.719) * 43758.5453; return x - Math.floor(x); };
  const bell = (n) => (mix(n) + mix(n + 0.37) + mix(n + 0.71) - 1.5) * 2; // z grubsza rozkład normalny
  const FADE = { jablon: [5, 9], grusza: [9, 15], sliwa: [4, 8], leszczyna: [99, 99] };
  function nature(seed, species) {
    const h = (k) => mix(seed * 3.17 + k * 11.3), az = h(1) * 6.283, tilt = (1 + 6 * h(2) * h(2)) * DEG, strong = h(3) * 6.283, [a, b] = FADE[species];
    return {
      lean: { x: Math.cos(az) * tilt, z: Math.sin(az) * tilt }, bend: 0.012 + 0.03 * h(4), turn: h(5) * 6.283,
      side: (x) => 1 + (0.1 + 0.2 * h(6)) * Math.cos(x - strong), fade: a + (b - a) * h(7), tops: 2 + Math.floor(h(8) * 2.99), year: (age) => Math.exp(0.13 * bell(seed + age * 5.3)),
    };
  }
  /* Siła gałęzi względem sąsiadek i to, jak bardzo jest pokrętna. */
  const vigor = (b) => Math.exp(0.27 * bell(b.shape * 97));
  const twisty = (b) => 0.7 + 1.1 * mix(b.shape * 53);

  /* Miejsce prawidłowego cięcia u nasady: tuż za obrączką, poza grubością rodzica. */
  function collar(tree, b) {
    if (b.parent < 0) return 0;
    const p = tree.branches[b.parent];
    const d = dirAt(b, 0), e = dirAt(p, b.s0);
    const cos = d.x * e.x + d.y * e.y + d.z * e.z;
    const sin = Math.max(0.4, Math.sqrt(Math.max(0, 1 - cos * cos)));
    return Math.min(radiusAt(p, b.s0) / sin + 0.25 * b.r0, b.len * 0.3);
  }

  class Tree {
    constructor(id, seed) {
      this.id = id;
      this.seed = seed;
      this.rand = rng(seed * 7919 + id.length * 131 + id.charCodeAt(0));
      this.branches = [];
    }

    add(parent, s0, o) {
      const R = this.rand;
      const p = parent;
      const rp = p ? radiusAt(p, s0) : 0;
      const len = o.len + rp;
      const n = o.n || Math.max(3, Math.min(9, Math.round(len / 14)));
      let pos = o.at ? o.at : p ? pointAt(p, s0) : { x: 0, y: 0, z: 0 };
      let dir = o.dir || dirOf(o.az || 0, o.angle || 0);
      const pts = [pos];
      const w = o.wobble == null ? 0.1 : o.wobble, k = { x: 0, y: 0, z: 0 };
      // odchylenia ciągną się przez kilka odcinków: gałąź wygina się łagodnymi łukami, a nie drży
      const drift = (c, m) => (k[c] = 0.65 * k[c] + R.r(-w, w) * 0.75 * m);
      for (let i = 0; i < n; i++) {
        pos = add3(pos, dir, len / n);
        pts.push(pos);
        dir = norm({
          x: dir.x + drift('x', 1),
          y: dir.y + (o.up || 0) / n + drift('y', 0.7),
          z: dir.z + drift('z', 1),
        });
      }
      const b = {
        id: this.branches.length, parent: p ? p.id : -1, s0, len, pts,
        r0: o.r, r1: o.r1 || Math.min(o.r * 0.45, 0.35), kind: o.kind, age: o.age || 1,
        az: o.az || 0, kids: [], tag: o.tag || null, dead: false, shape: R(),
      };
      this.branches.push(b);
      if (p) p.kids.push(b.id);
      return b;
    }

    trunk(o) {
      this.top = this.add(null, 0, Object.assign({ kind: 'trunk', n: 48, wobble: 0.012, az: 0, angle: 0 }, o));
      // żaden pień nie jest idealnie prosty; młody, przywiązany do palika, prawie
      const N = nature(this.seed, Sad.SCENARIOS.find((s) => s.id === this.id).species), k = Math.min(1, 0.3 + (o.age || 1) * 0.06), H = this.top.len;
      this.top.pts.forEach((p) => {
        const sway = H * N.bend * k * (Math.sin((p.y / H) * 4.2 + N.turn) - Math.sin(N.turn));
        p.x += p.y * N.lean.x * k + sway * Math.cos(N.turn * 2.3); p.z += p.y * N.lean.z * k + sway * Math.sin(N.turn * 2.3);
      });
      return this.top;
    }

    /* Zdrowa gałąź: boczne przyrosty na płask i krótkopędy z pąkami kwiatowymi. */
    limb(parent, s, o) {
      const R = this.rand;
      const b = this.add(parent, s, Object.assign({ kind: 'limb', wobble: 0.09, up: 0.15 }, o));
      this.dress(b, o);
      return b;
    }
    dress(b, o) {
      const R = this.rand;
      let side = R() < 0.5 ? 1 : -1;
      const shoots = o.shoots || 0, spurs = o.spurs || 0;
      const from = o.from || 0.25;
      for (let i = 0; i < shoots; i++) {
        const f = from + (0.95 - from) * Math.pow((i + R.r(0.1, 0.9)) / shoots, 0.75); // gęściej ku końcowi
        side = -side;
        this.add(b, b.len * f, {
          kind: 'shoot', az: b.az + side * R.r(0.7, 1.15), angle: R.r(...(o.fork || [62, 92])), len: R.r(11, 34) * (o.long || 1) * (1.1 - f * 0.5),
          r: Math.min(0.32, radiusAt(b, b.len * f) * 0.7), up: 0.2, age: 1,
        });
      }
      for (let i = 0; i < spurs; i++) {
        const f = 0.15 + 0.8 * ((i + R.r(0.1, 0.9)) / spurs);
        this.add(b, b.len * f, {
          kind: 'spur', az: b.az + R.r(-2.2, 2.2), angle: R.r(25, 100), len: R.r(2.5, 6), n: 2,
          r: Math.min(0.32, radiusAt(b, b.len * f) * 0.7), r1: 0.2, age: 3,
        });
      }
    }

    sucker() {
      const R = this.rand;
      return this.add(this.top, R.r(2, 7), {
        kind: 'shoot', az: R.r(0, 6.28), angle: R.r(22, 34), len: R.r(45, 75), r: 0.45, up: 0.7, age: 1, tag: { type: 'sucker' },
      });
    }
    water(host, f, lenK) {
      const R = this.rand;
      return this.add(host, host.len * f, {
        kind: 'shoot', az: R.r(0, 6.28), angle: R.r(3, 11), len: R.r(60, 95) * (lenK || 1),
        r: Math.min(0.65, radiusAt(host, host.len * f) * 0.8), up: 0.3, wobble: 0.035, age: 1, tag: { type: 'water' },
      });
    }
    subtree(b, out) {
      out = out || [];
      out.push(b);
      b.kids.forEach((k) => this.subtree(this.branches[k], out));
      return out;
    }
    /* Gałąź celująca w inną gałąź, żeby naprawdę się o nią ocierała. */
    cross(hosts) {
      let best = null;
      for (const a of hosts) for (const c of hosts) {
        if (a === c || a.tag || c.tag) continue;
        for (const fa of [0.35, 0.5]) for (const fc of [0.45, 0.6, 0.75]) {
          const d = len3(sub3(pointAt(c, c.len * fc), pointAt(a, a.len * fa)));
          const cost = Math.abs(d - 38) + this.rand() * 14;
          if (d > 18 && (!best || cost < best.cost)) best = { a, c, fa, fc, d, cost };
        }
      }
      if (!best) return null;
      const from = pointAt(best.a, best.a.len * best.fa), to = pointAt(best.c, best.c.len * best.fc);
      const b = this.add(best.a, best.a.len * best.fa, {
        kind: 'limb', dir: norm(sub3(to, from)), len: best.d + 20, wobble: 0,
        r: Math.min(0.8, radiusAt(best.a, best.a.len * best.fa) * 0.7), age: 2,
        tag: { type: 'cross', partner: best.c.id, touch: best.fc * best.c.len },
      });
      b.az = Math.atan2(to.z - from.z, to.x - from.x);
      this.dress(b, { shoots: 1, spurs: 1, from: 0.5 });
      return b;
    }
    inward(host) {
      const f = 0.55;
      const from = pointAt(host, host.len * f);
      const d = Math.hypot(from.x, from.z);
      const b = this.add(host, host.len * f, {
        kind: 'limb', dir: norm({ x: -from.x, y: d * 0.55, z: -from.z }), len: d * 1.35, wobble: 0.03,
        r: Math.min(0.75, radiusAt(host, host.len * f) * 0.7), age: 2, tag: { type: 'inward' },
      });
      b.az = host.az + Math.PI;
      this.dress(b, { shoots: 2, spurs: 1 });
      return b;
    }
    /* Usuwa potomków spełniających warunek (tylko podczas generowania). */
    strip(b, test) {
      b.kids = b.kids.filter((k) => {
        const c = this.branches[k];
        if (!test(c)) return true;
        this.subtree(c).forEach((x) => (x.gone = true));
        return false;
      });
    }
    kill(b) {
      let i = 0;
      this.strip(b, (c) => c.kind === 'spur' || i++ % 2 === 1);
      this.subtree(b).forEach((x) => { x.dead = true; x.tag = null; });
      b.tag = { type: 'dead' };
    }
    canker(b) { b.tag = { type: 'canker', site: b.len * this.rand.r(0.32, 0.45) }; }
    gum(b) { b.tag = { type: 'gum', site: b.len * this.rand.r(0.34, 0.48) }; }
    blight(b) { b.tag = { type: 'blight', site: b.len * 0.62 }; }
    /* Krzew: niewidoczna karpa, z której pędy wyrastają wprost z ziemi. */
    bush() {
      this.isBush = true;
      this.top = this.add(null, 0, { kind: 'trunk', len: 6, n: 3, r: 1, r1: 1, wobble: 0, angle: 0 });
    }
    stem(az, ring, o) {
      const b = this.add(this.top, 1, Object.assign({
        kind: 'stem', az, at: { x: Math.cos(az) * ring, y: 0, z: Math.sin(az) * ring }, wobble: 0.035, up: -0.12,
      }, o));
      this.dress(b, Object.assign({ fork: [32, 58], long: 1.5, from: 0.3 }, o));
      return b;
    }
    /* Boczna gałązka z pąkami rozdętymi przez wielkopąkowca. */
    bigbud(host) {
      const f = this.rand.r(0.4, 0.55);
      const b = this.add(host, host.len * f, {
        kind: 'limb', az: host.az + this.rand.r(-1, 1), angle: 48, len: 62, r: 0.6, age: 2, up: 0.2, tag: { type: 'bigbud' },
      });
      this.dress(b, { shoots: 3, fork: [35, 60] });
      return b;
    }
    snap(b) {
      const site = b.len * 0.5;
      this.strip(b, (c) => c.s0 > site * 0.9);
      const n = b.pts.length - 1, k = Math.ceil(n * 0.5), step = b.len / n;
      const h = dirAt(b, site);
      for (let i = k + 1; i <= n; i++) b.pts[i] = add3(b.pts[i - 1], norm({ x: h.x * 0.35, y: -1, z: h.z * 0.35 }), step);
      b.tag = { type: 'broken', site: (k / n) * b.len };
    }
    droop(parent, s, o) {
      const R = this.rand;
      const b = this.add(parent, s, Object.assign({ kind: 'limb', wobble: 0.05, up: -1.5 }, o));
      const rs = b.len * 0.38;
      const rep = this.add(b, rs, {
        kind: 'limb', az: b.az + R.r(-0.4, 0.4), angle: R.r(58, 68), len: o.len * 0.42, r: radiusAt(b, rs) * 0.62, up: 0.1, age: 3,
      });
      this.dress(rep, { shoots: 2, spurs: 2 });
      this.dress(b, { shoots: 1, spurs: 5, from: 0.55 });
      b.tag = { type: 'droop', rep: rep.id };
      return b;
    }
    mummy(host) {
      const R = this.rand;
      const f = R.r(0.5, 0.85);
      return this.add(host, host.len * f, {
        kind: 'spur', az: host.az + R.r(-1.5, 1.5), angle: R.r(70, 110), len: 6, n: 2, r: 0.3, r1: 0.22, age: 3, tag: { type: 'mummy' },
      });
    }
    finish() {
      const map = new Map();
      const kept = this.branches.filter((b) => !b.gone);
      kept.forEach((b, i) => map.set(b.id, i));
      kept.forEach((b) => {
        b.id = map.get(b.id);
        b.parent = b.parent < 0 ? -1 : map.get(b.parent);
        b.kids = b.kids.map((k) => map.get(k));
        if (b.tag && b.tag.partner != null) b.tag.partner = map.get(b.tag.partner);
        if (b.tag && b.tag.rep != null) b.tag.rep = map.get(b.tag.rep);
      });
      this.branches = kept;
      this.height = Math.max(...kept.map((b) => Math.max(...b.pts.map((p) => p.y))));
      // wszystko za ogniskiem zarazy jest już porażone
      kept.forEach((b) => {
        const p = kept[b.parent];
        b.burnt = !!p && (p.burnt || (!!p.tag && p.tag.type === 'blight' && b.s0 > p.tag.site));
      });
      kept.forEach((b) => (b.collar = collar(this, b)));
      return this;
    }
  }

  const GOLD = 2.39996;
  /* Równomiernie rozłożone zdrowe gałęzie: na dole długie, u góry krótkie. */
  function whorl(t, n, lo, hi, o) {
    const R = t.rand, out = [], N = nature(t.seed, Sad.SCENARIOS.find((x) => x.id === t.id).species), gap = n > 1 ? (hi - lo) / (n - 1) : 0;
    let az = R.r(0, 6.28);
    for (let i = 0; i < n; i++) {
      const f = n > 1 ? i / (n - 1) : 0;
      // gałęzie wyrastają grupkami, z nierównymi przerwami, a silniejsze sąsiadują ze słabszymi
      const s = lo + (hi - lo) * f + (i && i < n - 1 ? R.r(-0.75, 0.75) * gap : 0), strong = R.r(0.74, 1.2);
      const len = (o.len[0] + (o.len[1] - o.len[0]) * f) * strong * N.side(az);
      out.push(t.limb(t.top, s, {
        az, angle: R.r(o.angle[0], o.angle[1]), len, age: Math.max(1, Math.round(o.age * (1 - f * 0.6))),
        r: Math.min((o.r[0] + (o.r[1] - o.r[0]) * f) * (0.4 + 0.6 * strong), radiusAt(t.top, s) * (o.cap || 0.42)),
        shoots: Math.round(o.shoots * (1 - f * 0.4)), spurs: Math.round(o.spurs * (1 - f * 0.5)), up: (o.up == null ? 0.15 : o.up) + R.r(-0.05, 0.6), // końce ciągną do światła
      }));
      az += GOLD + R.r(-0.6, 0.6);
    }
    return out;
  }
  const mid = (arr, a, b) => arr.filter((x, i) => !x.tag && i >= arr.length * a && i < arr.length * b);

  const make = {
    okulant(t) {
      const R = t.rand, top = 100;
      t.trunk({ len: 195, r: 0.95, r1: 0.3, age: 1 });
      t.top.graft = 13;
      const limbs = whorl(t, 6, 62, top, { len: [44, 28], r: [0.4, 0.32], angle: [62, 80], age: 1, shoots: 0, spurs: 0, cap: 0.45, up: 0.2 });
      let az = R.r(0, 6.28);
      for (let i = 0; i < 2; i++) {
        t.limb(t.top, R.r(22, 28) + i * 13, { az, angle: R.r(55, 70), len: R.r(24, 36), r: 0.34, age: 1 }).tag = { type: 'low' };
        az += R.r(2, 3);
      }
      t.add(t.top, top + 7, { kind: 'limb', az: R.r(0, 6.28), angle: 17, len: 62, r: 0.5, up: 0.2, wobble: 0.04, age: 1, tag: { type: 'competitor' } });
      if (R() < 0.6) t.sucker(); else t.snap(R.pick(mid(limbs, 0.2, 0.8)));
      t.top.tag = { type: 'leader', zone: [top + 27, top + 72], ideal: top + 42 };
    },
    trzylatek(t) {
      const R = t.rand;
      t.trunk({ len: 275, r: 2.2, r1: 0.35, age: 3 });
      t.top.graft = 13;
      const limbs = whorl(t, 10, 60, 185, { len: [82, 42], r: [0.85, 0.5], angle: [66, 82], age: 3, shoots: 3, spurs: 2 });
      whorl(t, 4, 200, 232, { len: [26, 16], r: [0.35, 0.3], angle: [60, 75], age: 1, shoots: 0, spurs: 0 });
      t.add(t.top, 218, { kind: 'limb', az: R.r(0, 6.28), angle: 15, len: 58, r: 0.55, up: 0.2, wobble: 0.04, age: 1, tag: { type: 'competitor' } });
      const st = t.limb(t.top, R.r(95, 125), { az: R.r(0, 6.28), angle: 23, len: 105, r: 0.95, up: 0.25, age: 2, shoots: 3, spurs: 0 });
      st.tag = { type: 'steep' };
      t.limb(t.top, R.r(28, 40), { az: R.r(0, 6.28), angle: 72, len: 52, r: 0.6, age: 2, shoots: 2 }).tag = { type: 'low' };
      t.sucker();
      t.cross(limbs);
      if (R() < 0.5) t.snap(R.pick(mid(limbs, 0.5, 1)));
    },
    szesciolatek(t) {
      const R = t.rand;
      t.trunk({ len: 335, r: 3.7, r1: 0.4, age: 6 });
      t.top.graft = 14;
      const limbs = whorl(t, 16, 66, 265, { len: [118, 48], r: [1.45, 0.6], angle: [70, 88], age: 5, shoots: 4, spurs: 6 });
      whorl(t, 4, 280, 308, { len: [28, 18], r: [0.35, 0.3], angle: [62, 78], age: 1, shoots: 0, spurs: 0 });
      const s = R.r(205, 228);
      t.limb(t.top, s, { az: R.r(0, 6.28), angle: 58, len: 98, r: radiusAt(t.top, s) * 0.7, age: 4, shoots: 4, spurs: 3 }).tag = { type: 'thick' };
      t.canker(R.pick(mid(limbs, 0.15, 0.5)));
      t.cross(mid(limbs, 0, 0.8));
      t.inward(R.pick(mid(limbs, 0.1, 0.5)));
      const hosts = mid(limbs, 0, 0.6);
      for (let i = 0; i < 3; i++) t.water(hosts[(i * 2 + 1) % hosts.length], R.r(0.25, 0.5), 0.85);
      if (R() < 0.6) t.sucker();
      t.add(t.top, 292, { kind: 'limb', az: R.r(0, 6.28), angle: 16, len: 55, r: 0.55, up: 0.2, wobble: 0.04, age: 1, tag: { type: 'competitor' } });
    },
    pietnastolatek(t) {
      const R = t.rand;
      t.trunk({ len: 385, r: 6.6, r1: 0.6, age: 15 });
      const limbs = whorl(t, 17, 80, 310, { len: [158, 60], r: [2.4, 0.8], angle: [70, 88], age: 10, shoots: 5, spurs: 9, up: 0.05 });
      whorl(t, 4, 325, 358, { len: [36, 22], r: [0.4, 0.3], angle: [62, 78], age: 2, shoots: 0, spurs: 1 });
      let az = R.r(0, 6.28);
      for (let i = 0; i < 2; i++) {
        t.droop(t.top, 100 + i * 45 + R.r(-6, 6), { az, angle: 74, len: 135 - i * 10, r: 2, age: 11 });
        az += R.r(2.4, 3.4);
      }
      const s = R.r(240, 265);
      t.limb(t.top, s, { az: R.r(0, 6.28), angle: 56, len: 110, r: radiusAt(t.top, s) * 0.68, age: 7, shoots: 4, spurs: 4 }).tag = { type: 'thick' };
      t.canker(R.pick(mid(limbs, 0.2, 0.5)));
      t.kill(R.pick(mid(limbs, 0.05, 0.5)));
      t.cross(mid(limbs, 0, 0.8));
      t.inward(R.pick(mid(limbs, 0.1, 0.5)));
      const hosts = mid(limbs, 0, 0.7);
      for (let i = 0; i < 5; i++) t.water(hosts[(i * 2 + 1) % hosts.length], R.r(0.2, 0.5));
      for (let i = 0; i < 2; i++) t.mummy(R.pick(mid(limbs, 0, 0.7)));
    },
    staruszka(t) {
      const R = t.rand;
      t.trunk({ len: 530, r: 14, r1: 0.9, age: 40, wobble: 0.02 });
      const big = whorl(t, 6, 125, 235, { len: [225, 190], r: [6.2, 5], angle: [54, 64], age: 35, shoots: 0, spurs: 5, up: 0.25, cap: 0.6 });
      const subs = [];
      big.forEach((k) => {
        let side = R() < 0.5 ? 1 : -1;
        for (let i = 0; i < 4; i++) {
          const f = 0.36 + i * 0.17 + R.r(-0.02, 0.02);
          side = -side;
          subs.push(t.limb(k, k.len * f, {
            az: k.az + side * R.r(0.75, 1.1), angle: R.r(64, 82), len: R.r(82, 105) * (1.12 - f * 0.4),
            r: radiusAt(k, k.len * f) * 0.42, age: 14, shoots: 4, spurs: 6, up: 0.05,
          }));
        }
      });
      const upper = whorl(t, 8, 265, 405, { len: [150, 80], r: [3, 1.4], angle: [60, 76], age: 18, shoots: 5, spurs: 7 });
      whorl(t, 5, 432, 500, { len: [62, 32], r: [0.8, 0.4], angle: [48, 66], age: 6, shoots: 2, spurs: 2 });
      const last = upper[upper.length - 1].s0;
      t.top.tag = { type: 'top', zone: [last, last + 14], ideal: last + 3.5 };
      const two = subs.filter((b, i) => i % 4 < 2), out = subs.filter((b, i) => i % 4 >= 2);
      const take = (arr) => R.pick(arr.filter((b) => !b.tag));
      t.kill(take(two)); t.kill(take(out)); t.kill(take(upper.slice(0, 5)));
      t.canker(take(two));
      t.snap(take(out));
      const k = R.pick(big);
      t.droop(k, k.len * 0.55, { az: k.az, angle: 80, len: 120, r: 1.8, age: 20 });
      t.cross(subs); t.cross(subs.concat(upper.slice(0, 4)));
      t.inward(take(two));
      for (let i = 0; i < 10; i++) t.water(big[i % 6], R.r(0.22, 0.75), 1.15);
      for (let i = 0; i < 3; i++) t.mummy(take(subs));
      t.sucker(); t.sucker();
    },
  };

  /* ---------- grusza ---------- */
  Object.assign(make, {
    grusza4(t) {
      const R = t.rand;
      t.trunk({ len: 310, r: 2.6, r1: 0.35, age: 4 });
      t.top.graft = 13;
      const limbs = whorl(t, 11, 62, 215, { len: [84, 40], r: [0.95, 0.5], angle: [56, 70], age: 4, shoots: 3, spurs: 2, up: 0.3 });
      whorl(t, 4, 232, 268, { len: [26, 16], r: [0.35, 0.3], angle: [52, 66], age: 1, shoots: 0, spurs: 0 });
      t.add(t.top, 250, { kind: 'limb', az: R.r(0, 6.28), angle: 13, len: 62, r: 0.55, up: 0.2, wobble: 0.04, age: 1, tag: { type: 'competitor' } });
      let az = R.r(0, 6.28);
      for (let i = 0; i < 2; i++) {
        t.limb(t.top, 92 + i * 52 + R.r(-8, 8), { az, angle: 20, len: 105 - i * 20, r: 0.95 - i * 0.2, up: 0.25, age: 2, shoots: 2, spurs: 0 }).tag = { type: 'steep' };
        az += R.r(2.2, 3.6);
      }
      t.limb(t.top, R.r(28, 40), { az: R.r(0, 6.28), angle: 66, len: 50, r: 0.6, age: 2, shoots: 2 }).tag = { type: 'low' };
      t.sucker();
      t.cross(limbs);
    },
    grusza10(t) {
      const R = t.rand;
      t.trunk({ len: 400, r: 5.2, r1: 0.5, age: 10 });
      const limbs = whorl(t, 17, 72, 325, { len: [138, 50], r: [1.9, 0.7], angle: [58, 74], age: 8, shoots: 4, spurs: 8, up: 0.25 });
      whorl(t, 4, 342, 374, { len: [32, 20], r: [0.4, 0.3], angle: [54, 68], age: 1, shoots: 0, spurs: 0 });
      const s = R.r(248, 272);
      t.limb(t.top, s, { az: R.r(0, 6.28), angle: 48, len: 105, r: radiusAt(t.top, s) * 0.7, age: 6, shoots: 4, spurs: 3 }).tag = { type: 'thick' };
      t.blight(R.pick(mid(limbs, 0, 0.35)));
      t.cross(mid(limbs, 0, 0.8));
      t.inward(R.pick(mid(limbs, 0.1, 0.5)));
      const hosts = mid(limbs, 0, 0.7);
      for (let i = 0; i < 5; i++) t.water(hosts[(i * 2 + 1) % hosts.length], R.r(0.2, 0.5));
      t.add(t.top, 356, { kind: 'limb', az: R.r(0, 6.28), angle: 14, len: 58, r: 0.55, up: 0.2, wobble: 0.04, age: 1, tag: { type: 'competitor' } });
      t.mummy(R.pick(mid(limbs, 0, 0.7)));
    },
    grusza35(t) {
      const R = t.rand;
      t.trunk({ len: 600, r: 13, r1: 0.9, age: 35, wobble: 0.015 });
      const limbs = whorl(t, 19, 120, 470, { len: [205, 95], r: [4.6, 1.5], angle: [46, 60], age: 28, shoots: 6, spurs: 10, up: 0.3, cap: 0.48 });
      whorl(t, 5, 498, 570, { len: [60, 30], r: [0.8, 0.4], angle: [42, 58], age: 6, shoots: 2, spurs: 2 });
      limbs.slice(0, 9).forEach((k) => [0.4, 0.58, 0.74].forEach((f, i) => t.limb(k, k.len * f, {
        az: k.az + (i % 2 ? -1 : 1) * R.r(0.7, 1.05), angle: R.r(54, 72), len: R.r(58, 76), r: radiusAt(k, k.len * f) * 0.45, age: 9, shoots: 2, spurs: 5, up: 0.15,
      })));
      const last = limbs[limbs.length - 1].s0;
      t.top.tag = { type: 'top', zone: [last, last + 14], ideal: last + 3.5 };
      const take = (a, b) => R.pick(mid(limbs, a, b));
      t.kill(take(0.1, 0.5)); t.kill(take(0.4, 0.8));
      t.blight(take(0, 0.5));
      t.droop(t.top, R.r(150, 190), { az: R.r(0, 6.28), angle: 66, len: 150, r: 2.6, age: 22 });
      t.snap(take(0.4, 0.9));
      t.cross(mid(limbs, 0, 0.7)); t.inward(take(0.1, 0.5));
      const hosts = mid(limbs, 0, 0.6);
      for (let i = 0; i < 8; i++) t.water(hosts[i % hosts.length], R.r(0.2, 0.6), 1.1);
      for (let i = 0; i < 3; i++) t.mummy(take(0, 0.8));
    },

    /* ---------- śliwa ---------- */
    sliwa3(t) {
      const R = t.rand;
      t.trunk({ len: 250, r: 2.1, r1: 0.35, age: 3 });
      t.top.graft = 13;
      const limbs = whorl(t, 9, 60, 170, { len: [84, 44], r: [0.85, 0.5], angle: [58, 74], age: 3, shoots: 3, spurs: 3 });
      whorl(t, 4, 184, 214, { len: [26, 16], r: [0.35, 0.3], angle: [54, 70], age: 1, shoots: 0, spurs: 0 });
      t.add(t.top, 198, { kind: 'limb', az: R.r(0, 6.28), angle: 15, len: 54, r: 0.52, up: 0.2, wobble: 0.04, age: 1, tag: { type: 'competitor' } });
      t.limb(t.top, R.r(92, 118), { az: R.r(0, 6.28), angle: 21, len: 98, r: 0.95, up: 0.25, age: 2, shoots: 3, spurs: 0 }).tag = { type: 'steep' };
      t.limb(t.top, R.r(28, 40), { az: R.r(0, 6.28), angle: 68, len: 48, r: 0.58, age: 2, shoots: 2 }).tag = { type: 'low' };
      t.sucker(); t.sucker();
      t.cross(limbs);
    },
    sliwa8(t) {
      const R = t.rand;
      t.trunk({ len: 330, r: 4.6, r1: 0.45, age: 8 });
      const limbs = whorl(t, 14, 68, 262, { len: [132, 54], r: [1.7, 0.7], angle: [58, 76], age: 7, shoots: 4, spurs: 9, up: 0.15 });
      whorl(t, 4, 276, 306, { len: [30, 18], r: [0.38, 0.3], angle: [54, 70], age: 1, shoots: 0, spurs: 1 });
      const s = R.r(195, 218);
      t.limb(t.top, s, { az: R.r(0, 6.28), angle: 50, len: 98, r: radiusAt(t.top, s) * 0.7, age: 5, shoots: 4, spurs: 3 }).tag = { type: 'thick' };
      t.gum(R.pick(mid(limbs, 0.1, 0.5)));
      t.cross(mid(limbs, 0, 0.8));
      t.inward(R.pick(mid(limbs, 0.1, 0.5)));
      const hosts = mid(limbs, 0, 0.7);
      for (let i = 0; i < 3; i++) t.water(hosts[(i * 2 + 1) % hosts.length], R.r(0.2, 0.5), 0.9);
      for (let i = 0; i < 3; i++) t.mummy(R.pick(mid(limbs, 0, 0.8)));
      t.sucker(); t.sucker();
    },
    sliwa20(t) {
      const R = t.rand;
      t.isVase = true;
      t.trunk({ len: 112, r: 9, r1: 7, age: 20, wobble: 0.02 });
      const big = whorl(t, 5, 74, 106, { len: [235, 215], r: [4.4, 4], angle: [40, 50], age: 18, shoots: 0, spurs: 5, up: 0.2, cap: 0.6 });
      const subs = [];
      big.forEach((k) => {
        let side = R() < 0.5 ? 1 : -1;
        for (let i = 0; i < 5; i++) {
          const f = 0.3 + i * 0.145 + R.r(-0.02, 0.02);
          side = -side;
          subs.push(t.limb(k, k.len * f, {
            az: k.az + side * R.r(0.7, 1.1), angle: R.r(58, 78), len: R.r(74, 96) * (1.12 - f * 0.4),
            r: radiusAt(k, k.len * f) * 0.45, age: 9, shoots: 4, spurs: 6, up: 0.05,
          }));
        }
      });
      const inner = subs.filter((b, i) => i % 5 < 3), out = subs.filter((b, i) => i % 5 >= 3);
      const take = (arr) => R.pick(arr.filter((b) => !b.tag));
      t.kill(take(inner)); t.kill(take(out));
      t.gum(take(inner)); t.snap(take(out));
      t.cross(subs); t.cross(subs);
      t.inward(take(inner));
      for (let i = 0; i < 7; i++) t.water(big[i % 5], R.r(0.22, 0.65), 1.05);
      for (let i = 0; i < 5; i++) t.mummy(take(subs));
      t.sucker(); t.sucker(); t.sucker();
    },

    /* ---------- leszczyna ---------- */
    leszczyna1(t) {
      const R = t.rand, n = 5;
      t.bush();
      let az = R.r(0, 6.28);
      for (let i = 0; i < n; i++) {
        t.stem(az, R.r(3, 6), { angle: R.r(11, 24), len: R.r(98, 128), r: R.r(0.55, 0.7), age: 1 });
        az += 6.283 / n + R.r(-0.2, 0.2);
      }
      for (let i = 0; i < 2; i++) t.stem(R.r(0, 6.28), R.r(2, 6), { angle: R.r(8, 26), len: R.r(42, 60), r: 0.32, age: 1, tag: { type: 'weak' } });
    },
    leszczyna3(t) {
      const R = t.rand, n = 7;
      t.bush();
      let az = R.r(0, 6.28);
      const good = [];
      for (let i = 0; i < n; i++) {
        good.push(t.stem(az, R.r(8, 13), { angle: R.r(14, 25), len: R.r(150, 185), r: R.r(1, 1.2), age: 3, shoots: 5, spurs: 2 }));
        az += 6.283 / n + R.r(-0.12, 0.12);
      }
      for (let i = 0; i < 4; i++) t.stem(R.r(0, 6.28), R.r(2, 9), { angle: R.r(4, 24), len: R.r(55, 82), r: 0.42, age: 1, tag: { type: 'weak' } });
      t.stem(az + 0.4, 12, { angle: 74, up: 0.12, len: 120, r: 0.9, age: 2, shoots: 2, tag: { type: 'lean' } });
      t.cross(good);
      t.snap(R.pick(good.filter((b) => !b.tag)));
    },
    leszczyna8(t) {
      const R = t.rand, n = 8;
      t.bush();
      let az = R.r(0, 6.28);
      const good = [];
      for (let i = 0; i < n; i++) {
        good.push(t.stem(az, R.r(12, 20), { angle: R.r(13, 25), len: R.r(255, 310), r: R.r(1.7, 2.2), age: 4 + (i % 3), shoots: 9, spurs: 9 }));
        az += 6.283 / n + R.r(-0.1, 0.1);
      }
      for (let i = 0; i < 2; i++) t.stem(R.r(0, 6.28), R.r(4, 9), { angle: R.r(5, 11), len: 330, r: 3.9, age: 10, shoots: 4, spurs: 5, from: 0.6, tag: { type: 'old' } });
      for (let i = 0; i < 6; i++) t.stem(R.r(0, 6.28), R.r(14, 26), { angle: R.r(6, 24), len: R.r(85, 130), r: 0.5, age: 1, tag: { type: 'sprout' } });
      t.stem(az + 0.4, 18, { angle: 73, up: 0.1, len: 170, r: 1.3, age: 4, shoots: 3, spurs: 2, tag: { type: 'lean' } });
      t.cross(good); t.inward(R.pick(good));
      t.bigbud(R.pick(good));
    },
    leszczyna20(t) {
      const R = t.rand, n = 9;
      t.bush();
      let az = R.r(0, 6.28);
      const good = [];
      for (let i = 0; i < n; i++) {
        good.push(t.stem(az, R.r(18, 30), { angle: R.r(12, 25), len: R.r(300, 370), r: R.r(2, 2.7), age: 4 + (i % 4), shoots: 14, spurs: 11 }));
        az += 6.283 / n + R.r(-0.1, 0.1);
      }
      for (let i = 0; i < 3; i++) t.stem(R.r(0, 6.28), R.r(4, 14), { angle: R.r(5, 14), len: R.r(400, 450), r: R.r(5.2, 6.4), age: 14 + i * 2, shoots: 5, spurs: 7, from: 0.62, tag: { type: 'old' } });
      t.kill(t.stem(R.r(0, 6.28), 12, { angle: 10, len: 290, r: 2.6, age: 12, shoots: 6 }));
      for (let i = 0; i < 8; i++) t.stem(R.r(0, 6.28), R.r(18, 36), { angle: R.r(5, 22), len: R.r(85, 130), r: 0.55, age: 1, tag: { type: 'sprout' } });
      t.stem(az + 0.4, 24, { angle: 74, up: 0.1, len: 210, r: 1.7, age: 6, shoots: 4, spurs: 3, tag: { type: 'lean' } });
      t.cross(good); t.cross(good);
      t.inward(R.pick(good)); t.inward(R.pick(good));
      t.bigbud(R.pick(good)); t.bigbud(R.pick(good));
      t.snap(R.pick(good.filter((b) => !b.tag)));
    },
  });

  Sad.SPECIES = [
    { id: 'jablon', name: 'Jabłoń', fruit: 'jabłka', intro: 'Koniec lutego, jabłonie jeszcze śpią. Tniemy je przed ruszeniem soków, w dzień bez mrozu.' },
    { id: 'grusza', name: 'Grusza', fruit: 'gruszki', intro: 'Początek marca. Grusza pnie się prosto w górę, więc walczymy głównie ze stromymi gałęziami i wilkami.' },
    { id: 'sliwa', name: 'Śliwa', fruit: 'śliwki', spring: true, intro: 'Wczesna wiosna, sucho, pąki nabrzmiewają. Śliwy nie tnie się zimą: rany goją się wtedy wolno i wchodzi przez nie srebrzystość liści.' },
    { id: 'leszczyna', name: 'Leszczyna', fruit: 'orzechy', intro: 'Luty, na leszczynie wiszą już kotki. To krzew, nie drzewo: zamiast przewodnika ma kilka pędów z ziemi i to je się stopniowo wymienia.' },
  ];

  /* limit: jaką część żywej korony można bezpiecznie zdjąć w jednym roku. */
  Sad.SCENARIOS = [
    { id: 'okulant', species: 'jablon', wide: 0.7, stake: 130, name: 'Okulant po posadzeniu', age: '1 rok', limit: 0.5,
      brief: 'Drzewko prosto ze szkółki, świeżo wkopane. Trzeba wybrać, z czego powstanie korona.',
      tips: ['Czysty pień do ok. 50 cm: niżej nic nie zostaje.', 'Jeden przewodnik, bez pędu, który się z nim ściga.', 'Przewodnik skraca się 30–70 cm nad najwyższym zostawionym pędem bocznym.', 'Pędy boczne o szerokim kącie zostają i nie są skracane.'] },
    { id: 'trzylatek', species: 'jablon', wide: 0.9, stake: 180, name: 'Młode drzewko', age: '3 lata', limit: 0.35,
      brief: 'Korona dopiero się układa. Im mniej cięcia, tym szybciej pojawią się jabłka.',
      tips: ['Wytnij to, co psuje kształt, i na tym koniec.', 'Ostre rozwidlenia łamią się pod owocami.', 'Płaskie gałęzie zawiązują pąki kwiatowe, strome idą w drewno.', 'Zdrowych pędów jednorocznych nie skracaj.'] },
    { id: 'szesciolatek', species: 'jablon', wide: 1.05, name: 'Wrzeciono wchodzące w owocowanie', age: '6 lat', limit: 0.32,
      brief: 'Drzewo ma już swoją formę. Teraz chodzi o światło i o to, by góra nie przerosła dołu.',
      tips: ['Gałąź grubsza niż połowa przewodnika w tym miejscu: do wycięcia.', 'Korona ma być stożkiem, z najdłuższymi gałęziami na dole.', 'Wilki wycinaj u nasady, nigdy w połowie.', 'Zapadnięta, brunatna kora z wałkiem dookoła to rak.'] },
    { id: 'pietnastolatek', species: 'jablon', wide: 1.2, name: 'Drzewo w pełni owocowania', age: '15 lat', limit: 0.33,
      brief: 'Rodzi co roku, ale drewno się starzeje. Trzeba je wymieniać na młodsze, kawałek po kawałku.',
      tips: ['Zwisającą, wysłużoną gałąź odmłodź cięciem tuż za młodszym odgałęzieniem.', 'Szare drewno bez pąków jest martwe.', 'Zeszłoroczne, zaschnięte owoce to źródło brunatnej zgnilizny.', 'Krótkopędy z grubymi pąkami to przyszłe jabłka: zostają.'] },
    { id: 'staruszka', species: 'jablon', wide: 1.6, name: 'Zaniedbana stara jabłoń', age: 'ok. 40 lat', limit: 0.33, spare: { type: 'water', n: 3 },
      brief: 'Nikt jej nie ciął od lat. Wszystkiego naraz naprawić się nie da: odmładzanie rozkłada się na 2–3 lata.',
      tips: ['Najpierw martwe, chore i złamane, potem krzyżujące się.', 'Nie więcej niż ok. 1/3 korony w jednym roku.', 'Dwa, trzy wilki mogą zostać: przydadzą się na nowe gałęzie.', 'Koronę obniża się nad boczną gałęzią, nie w dowolnym miejscu.', 'Grubych zdrowych konarów nie ruszaj.'] },

    { id: 'grusza4', species: 'grusza', name: 'Młoda grusza', age: '4 lata', limit: 0.36, wide: 0.9, stake: 190,
      brief: 'Grusza z natury rośnie stromo. Teraz decyduje się, czy będzie miała jeden przewodnik i szerokie kąty.',
      tips: ['Zostaw jeden wierzchołek.', 'Gałęzie rosnące niemal równolegle do pnia wytnij u nasady.', 'Czysty pień do ok. 50 cm.', 'Mocne cięcie młodej gruszy opóźnia owocowanie, więc nie przesadzaj.'] },
    { id: 'grusza10', species: 'grusza', name: 'Owocująca grusza', age: '10 lat', limit: 0.33, wide: 1.1,
      brief: 'Rodzi, ale ciągle ucieka w górę. Przyjrzyj się też końcówkom gałęzi: coś tu jest nie tak.',
      tips: ['Czarne, jakby opalone końcówki z zaschniętymi liśćmi to zaraza ogniowa.', 'Zarazę wycinaj z zapasem ok. 50 cm zdrowego drewna albo z całą gałęzią.', 'Gałąź grubsza niż połowa przewodnika: do wycięcia.', 'Wilki tylko u nasady.'] },
    { id: 'grusza35', species: 'grusza', name: 'Stara, wysoka grusza', age: 'ok. 35 lat', limit: 0.34, wide: 1.4, spare: { type: 'water', n: 3 },
      brief: 'Wyrosła na sześć metrów i owocuje głównie na czubku. Obniż ją i oczyść, ale nie wszystko naraz.',
      tips: ['Najpierw chore, martwe i złamane.', 'Wierzchołek obniż tuż nad silną boczną gałęzią.', 'Nie więcej niż ok. 1/3 korony w jednym roku.', 'Dwa, trzy wilki mogą zostać na nowe gałęzie.'] },

    { id: 'sliwa3', species: 'sliwa', name: 'Młoda śliwa', age: '3 lata', limit: 0.36, wide: 0.9, stake: 170,
      brief: 'Drewno śliwy jest kruche, więc kąty rozwidleń są tu ważniejsze niż u jabłoni.',
      tips: ['Ostre rozwidlenia usuń teraz, póki rany są małe.', 'Odrosty z podkładki wycinaj przy samej ziemi.', 'Czysty pień do ok. 50 cm.', 'Zdrowych pędów nie skracaj.'] },
    { id: 'sliwa8', species: 'sliwa', name: 'Śliwa w pełni owocowania', age: '8 lat', limit: 0.33, wide: 1.1,
      brief: 'Zostały na niej zeszłoroczne śliwki, a z jednej gałęzi coś wycieka.',
      tips: ['Bursztynowa guma na korze to znak chorego drewna: tnij przed nią.', 'Zaschnięte śliwki zarażają nowe owoce, więc usuń wszystkie.', 'Śliwa lubi umiarkowane cięcie.', 'Białe pąki to przyszłe owoce.'] },
    { id: 'sliwa20', species: 'sliwa', name: 'Stara śliwa o otwartej koronie', age: '20 lat', limit: 0.33, wide: 1.4, spare: { type: 'water', n: 2 },
      brief: 'Nie ma przewodnika, tylko pięć konarów rozłożonych jak miska. Środek ma pozostać pusty i jasny.',
      tips: ['Nie ruszaj pięciu głównych konarów: duże rany śliwa goi bardzo źle.', 'Wszystko, co wraca do środka, wytnij.', 'Martwe, gumujące i złamane gałęzie usuń w pierwszej kolejności.', 'Poszukaj odrostów przy pniu.'] },

    { id: 'leszczyna1', species: 'leszczyna', name: 'Leszczyna po posadzeniu', age: '1 rok', limit: 0.5, wide: 0.7,
      brief: 'Świeżo posadzona, z kilkoma pędami z ziemi. Teraz decydujesz: krzew czy drzewko z jednym pniem.',
      tips: ['Krzew: zostaw mocne pędy rozłożone dookoła, a cienkie wytnij przy samej ziemi.', 'Jeden pień: zostaw najmocniejszy i najprostszy pęd, a wszystkie pozostałe wytnij przy samej ziemi.', 'Przyszły pień skróć po posadzeniu na wysokości ok. 75–90 cm. W trybie „Upływ czasu” z roku na rok się wyprostuje.', 'Przy krzewie mocnych pędów nie skracaj.'] },
    { id: 'leszczyna3', species: 'leszczyna', name: 'Młody krzew', age: '3 lata', limit: 0.36, wide: 0.9,
      brief: 'Krzew wypuścił więcej pędów, niż potrzebuje. Wybierz szkielet.',
      tips: ['Zostaw 6–10 najsilniejszych pędów rozłożonych dookoła.', 'Cienkie i słabe wytnij przy samej ziemi.', 'Pęd leżący tuż nad ziemią do niczego się nie przyda.', 'Mocnych pędów nie skracaj.'] },
    { id: 'leszczyna8', species: 'leszczyna', name: 'Owocujący krzew', age: '8 lat', limit: 0.36, wide: 1.1, spare: { type: 'sprout', n: 2, must: true },
      brief: 'Pierwsze pędy już się starzeją. Czas zacząć ich wymianę na młode.',
      tips: ['Pędy starsze niż ok. 7–8 lat wytnij przy ziemi. Wiek zobaczysz po najechaniu.', 'Z cienkich odrostów zostaw dwa na wymianę, resztę wytnij.', 'Kuliste, rozdęte pąki to wielkopąkowiec: wytnij taką gałązkę.', 'Środek krzewu ma być widny.'] },
    { id: 'leszczyna20', species: 'leszczyna', name: 'Zagęszczony stary krzew', age: '20 lat', limit: 0.38, wide: 1.4, spare: { type: 'sprout', n: 3, must: true },
      brief: 'Gąszcz: stare grube pędy, las odrostów i ciemny środek. Orzechy zostały tylko na obrzeżach.',
      tips: ['Najstarsze, grube pędy wytnij przy samej ziemi.', 'Zostaw trzy odrosty: zastąpią wycięte pędy.', 'Usuń to, co martwe, złamane, leżące i rosnące do środka.', 'Kuliste, rozdęte pąki wytnij razem z gałązką.'] },
  ];

  /* ---------- podkładki ---------- */
  /* Podkładka decyduje o wielkości drzewa. Półkarłowa to drzewa z make; karłowa to te same drzewa, pomniejszone;
     silna ma własny pokrój: wysoki pień i kilka wielkich konarów. Leszczyna rośnie na własnych korzeniach. */
  const HALF = 'polkarlowa';
  /* Wysokość drzewa karłowego względem półkarłowego w danym wieku. */
  const SMALL = {
    jablon: { okulant: 0.9, trzylatek: 0.82, szesciolatek: 0.76, pietnastolatek: 0.72 },
    grusza: { grusza4: 0.9, grusza10: 0.85 },
    sliwa: { sliwa3: 0.85, sliwa8: 0.72 },
  };
  /* Skaluje gotowe drzewo. Przy pomniejszaniu dolne gałęzie zostają na swojej wysokości, żeby pień był dalej czysty. */
  function resize(t, k) {
    const B = t.branches, low = k < 1 ? 60 : 0, H = B[0].len, old = B.map((b) => b.pts[0]);
    const onTrunk = (s) => (s <= low ? s : low + ((s - low) * (k * H - low)) / (H - low));
    B.forEach((b) => {
      const p = B[b.parent], f = b.parent < 0 ? onTrunk : (s) => s * k;
      if (p) b.s0 = p.parent < 0 ? onTrunk(b.s0) : b.s0 * k;
      const from = old[b.id], to = p ? (b.len *= k, pointAt(p, b.s0)) : (b.len *= k, from);
      b.pts = b.pts.map((q) => add3(to, sub3(q, from), k));
      b.r0 *= k; b.r1 = Math.max(0.2, b.r1 * k);
      const g = b.tag;
      if (!g) return;
      if (g.site != null) g.site *= k;
      if (g.zone) { g.zone = g.zone.map(f); g.ideal = f(g.ideal); }
      if (g.touch != null) g.touch *= k;
    });
  }
  /* Drzewo na silnej podkładce. big: konary [ile, od, do wysokości], subs: odgałęzienia każdego konara, upper: słabsze gałęzie nad nimi. */
  const BIG = {
    okulant: { len: 240, r: 1.1, age: 1, big: [5, 124, 158], long: [44, 30], thick: [0.42, 0.34], shoots: 0, spurs: 0 },
    trzylatek: { len: 330, r: 2.9, age: 3, big: [6, 122, 222], long: [98, 56], thick: [1.25, 0.75], shoots: 4, spurs: 2, twigs: [252, 288] },
    szesciolatek: { len: 440, r: 5, age: 6, big: [6, 122, 258], long: [172, 118], thick: [2.5, 1.7], shoots: 3, spurs: 4, subs: [3, 62], upper: [4, 300, 372, [84, 46], [1, 0.6]], twigs: [392, 418] },
    pietnastolatek: { len: 580, r: 10, age: 15, big: [6, 124, 300], long: [272, 205], thick: [5.6, 4], shoots: 1, spurs: 5, subs: [5, 112], upper: [6, 350, 500, [165, 78], [2.6, 1.1]], twigs: [525, 560] },
    staruszka: { len: 720, r: 21, age: 40, big: [6, 128, 310], long: [372, 290], thick: [11, 8.2], shoots: 0, spurs: 4, subs: [7, 150], upper: [8, 380, 590, [235, 105], [5, 1.8]], twigs: [630, 690] },
    grusza4: { len: 360, r: 3, age: 4, big: [6, 122, 250], long: [92, 52], thick: [1.25, 0.75], shoots: 4, spurs: 2, twigs: [282, 320] },
    grusza10: { len: 560, r: 7.2, age: 10, big: [6, 122, 310], long: [205, 150], thick: [3.6, 2.5], shoots: 2, spurs: 5, subs: [4, 80], upper: [6, 355, 470, [115, 55], [1.6, 0.8]], twigs: [500, 538] },
    grusza35: { len: 800, r: 19, age: 35, big: [7, 126, 390], long: [315, 235], thick: [9, 6.2], shoots: 0, spurs: 5, subs: [6, 122], upper: [8, 440, 670, [185, 85], [3.8, 1.5]], twigs: [705, 765] },
    sliwa3: { len: 300, r: 2.6, age: 3, big: [5, 120, 205], long: [94, 56], thick: [1.15, 0.7], shoots: 4, spurs: 3, twigs: [230, 262] },
    sliwa8: { len: 450, r: 6.2, age: 8, big: [6, 120, 262], long: [190, 128], thick: [3.2, 2.1], shoots: 2, spurs: 6, subs: [4, 76], upper: [5, 300, 385, [92, 50], [1.3, 0.7]], twigs: [402, 430] },
  };
  const WIDE = { jablon: [58, 72], grusza: [42, 56], sliwa: [48, 62] };
  function big(t, o) {
    const R = t.rand, sp = Sad.SCENARIOS.find((s) => s.id === t.id).species, angle = WIDE[sp], old = o.age >= 30, young = o.age < 5;
    t.trunk({ len: o.len, r: o.r, r1: young ? 0.35 : 0.6, age: o.age, wobble: 0.014 });
    if (o.age < 7) t.top.graft = 13;
    const [n, lo, hi] = o.big, main = whorl(t, n, lo, hi, { len: o.long, r: o.thick, angle, age: o.age, shoots: o.shoots, spurs: o.spurs, up: 0.3, cap: 0.62 });
    const subs = [];
    if (o.subs) main.forEach((k) => {
      let side = R() < 0.5 ? 1 : -1;
      for (let i = 0; i < o.subs[0]; i++) {
        const f = 0.3 + (0.6 * (i + R.r(0.2, 0.8))) / o.subs[0]; side = -side;
        subs.push(t.limb(k, k.len * f, { az: k.az + side * R.r(0.65, 1.1), angle: R.r(54, 78), len: o.subs[1] * R.r(0.8, 1.15) * (1.15 - f * 0.45), r: radiusAt(k, k.len * f) * 0.46,
          age: Math.ceil(o.age * 0.5), shoots: o.age > 8 ? 4 : 2, spurs: o.age > 8 ? 6 : 3, up: 0.15 }));
      }
    });
    const upper = o.upper ? whorl(t, o.upper[0], o.upper[1], o.upper[2], { len: o.upper[3], r: o.upper[4], angle, age: Math.ceil(o.age * 0.45), shoots: 4, spurs: 5, up: 0.2 }) : [];
    if (o.twigs) whorl(t, 4, o.twigs[0], o.twigs[1], { len: [34, 20], r: [0.4, 0.3], angle: [50, 68], age: 1, shoots: 0, spurs: 0 });
    const take = (l) => R.pick(l.filter((b) => !b.tag)), sick = { jablon: 'canker', grusza: 'blight', sliwa: 'gum' }[sp], first = Math.max(...main.map((b) => b.s0));
    const rival = (s, len) => t.add(t.top, s, { kind: 'limb', az: R.r(0, 6.28), angle: 16, len, r: 0.55, up: 0.2, wobble: 0.04, age: 1, tag: { type: 'competitor' } });
    // pień ma być czysty do 120 cm, więc pędy pod koroną są zbędne
    if (young) for (let i = 0; i < 2; i++) t.limb(t.top, 50 + i * 30 + R.r(-6, 6), { az: R.r(0, 6.28), angle: R.r(58, 72), len: o.age === 1 ? R.r(24, 34) : R.r(32, 44), r: o.age === 1 ? 0.34 : 0.55, age: Math.min(2, o.age) }).tag = { type: 'low' };
    if (o.age === 1) {
      rival(first + 7, 60); if (R() < 0.6) t.sucker();
      t.top.tag = { type: 'leader', zone: [first + 27, first + 72], ideal: first + 42 };
      return;
    }
    if (young) {
      rival(o.twigs[0] + 14, 58); t.sucker(); t.cross(main);
      t.limb(t.top, R.r(150, 180), { az: R.r(0, 6.28), angle: 21, len: 112, r: 1, up: 0.25, age: 2, shoots: 3, spurs: 0 }).tag = { type: 'steep' };
      return;
    }
    t[sick](take(subs)); t.cross(subs); t.inward(take(subs));
    for (let i = 0, m = old ? 10 : o.age > 9 ? 7 : 4; i < m; i++) t.water(main[(i * 2 + 1) % main.length], R.r(0.2, 0.6), old ? 1.2 : 1);
    if (o.age > 7) { t.kill(take(subs)); for (let i = 0; i < 2; i++) t.mummy(take(subs)); }
    if (o.age < 11) rival(o.twigs[0] + 10, 60);
    if (R() < 0.6 || old) t.sucker();
    if (old) {
      t.kill(take(subs)); t.kill(take(upper.slice(0, 5))); t.snap(take(subs)); t.cross(subs); t.mummy(take(subs));
      const k = R.pick(main), last = upper[upper.length - 1].s0;
      t.droop(k, k.len * 0.5, { az: k.az, angle: 78, len: 150, r: 2.4, age: 20 });
      t.top.tag = { type: 'top', zone: [last, last + 14], ideal: last + 3.5 };
    }
  }

  Sad.STOCKS = [
    { id: 'karlowa', name: 'Karłowa', label: 'podkładka karłowa', about: {
      jablon: 'Np. M9. Dorosła ma ok. 2,5–3 m, rodzi już od 2.–3. roku, ale daje tylko ok. 40 kg rocznie i całe życie potrzebuje palika.',
      grusza: 'Np. pigwa C. Dorosła ma ok. 3,5 m, zaczyna rodzić trochę wcześniej i potrzebuje podpory przez całe życie.',
      sliwa: 'Np. Pixy. Drzewo jest o ok. jedną trzecią mniejsze, więc zbierasz z ziemi, ale plon też jest mniejszy.' } },
    { id: HALF, name: 'Półkarłowa', label: 'podkładka półkarłowa', about: {
      jablon: 'Np. M26 albo słabiej rosnące drzewo na MM106. Dorosła ma ok. 4 m i daje ok. 100 kg rocznie. Palik tylko za młodu.',
      grusza: 'Np. pigwa A. Dorosła ma ok. 4–5 m i daje ok. 100 kg rocznie.',
      sliwa: 'Np. St. Julien A. Dorosła ma ok. 3,5–4 m i daje ok. 30 kg rocznie.' } },
    { id: 'silna', name: 'Silnie rosnąca', label: 'podkładka silnie rosnąca', about: {
      jablon: 'Np. siewka Antonówki. Wielkie drzewo o grubych konarach na wysokim pniu: na jabłka czekasz dłużej, ale potem daje ok. 300 kg rocznie i żyje najdłużej.',
      grusza: 'Siewka gruszy. Wielkie drzewo, dorosłe ma ok. 8 m. Na gruszki czekasz dłużej, za to potem zbierasz ich najwięcej.',
      sliwa: 'Np. siewka ałyczy. Dorosła ma ok. 6 m, grube konary i wysoki pień. Do prowadzenia bez pośpiechu, z dużym plonem z drzewa.' } },
  ];
  /* Co podkładka zmienia w opisach scenariuszy. */
  const CLEAR = 'Czysty pień do ok. 120 cm: korona ma być wysoko.', FRAME = 'Korona opiera się na 5–7 konarach rozłożonych dookoła pnia. Ich nie ruszaj.', RIVAL = 'Gałąź w górze korony, która dorównuje grubością przewodnikowi, jest do wycięcia.';
  const TIPS = { 'Czysty pień do ok. 50 cm: niżej nic nie zostaje.': CLEAR, 'Czysty pień do ok. 50 cm.': CLEAR, 'Korona ma być stożkiem, z najdłuższymi gałęziami na dole.': FRAME,
    'Gałąź grubsza niż połowa przewodnika w tym miejscu: do wycięcia.': RIVAL, 'Gałąź grubsza niż połowa przewodnika: do wycięcia.': RIVAL };
  const TALL = {
    szesciolatek: { name: 'Młode drzewo z pierwszymi konarami', brief: 'Wybrane teraz gałęzie za kilkanaście lat będą grubymi konarami. Na owoce trzeba jeszcze chwilę poczekać.' },
    grusza35: { brief: 'Wyrosła na osiem metrów i owocuje głównie na czubku. Obniż ją i oczyść, ale nie wszystko naraz.' },
  };
  const STAKED = 'Palik zostaje na całe życie: korzenie podkładki karłowej same nie utrzymają drzewa z owocami.';
  Sad.STOCK_TEXTS = [CLEAR, FRAME, RIVAL, STAKED, ...Object.values(TALL).flatMap((t) => [t.name, t.brief])];
  /* Podkładka, która naprawdę obowiązuje: leszczyna jej nie ma. */
  Sad.stockOf = (species, stock) => (species === 'leszczyna' || !Sad.STOCKS.some((s) => s.id === stock) ? HALF : stock);
  /* Scenariusz dopasowany do podkładki albo null, gdy takich drzew nie ma: karłowe nie dożywają późnej starości. */
  Sad.scenarioFor = function (id, stock) {
    const s = Sad.SCENARIOS.find((x) => x.id === id);
    stock = Sad.stockOf(s.species, stock);
    if (stock === 'karlowa') {
      if (!SMALL[s.species][id]) return null;
      return s.species === 'sliwa' ? s : Object.assign({}, s, { stake: Math.round(200 * SMALL[s.species][id]), tips: s.tips.concat(STAKED) });
    }
    return stock === 'silna' ? Object.assign({}, s, TALL[id], { tips: s.tips.map((t) => TIPS[t] || t) }) : s;
  };

  Sad.generate = function (id, seed, stock) {
    const t = new Tree(id, seed), kind = Sad.SCENARIOS.find((s) => s.id === id).species;
    stock = Sad.stockOf(kind, stock);
    if (!Sad.scenarioFor(id, stock)) stock = HALF;
    if (stock === 'silna' && BIG[id]) big(t, BIG[id]); else make[id](t);
    if (stock === 'karlowa') resize(t, SMALL[kind][id]); else if (stock === 'silna' && t.isVase) resize(t, 1.3);
    t.stock = stock;
    t.scenario = Sad.scenarioFor(id, stock);
    t.species = Sad.SPECIES.find((s) => s.id === kind);
    return t.finish();
  };
  Object.assign(Sad, { nature, vigor, twisty, BUD, budAt, lastBud, budDir, budSide, pointAt, dirAt, radiusAt, Tree, GOLD, dirOf, norm, add3 });
})();
