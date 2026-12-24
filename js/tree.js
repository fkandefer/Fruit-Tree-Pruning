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
      let pos = p ? pointAt(p, s0) : { x: 0, y: 0, z: 0 };
      let dir = o.dir || dirOf(o.az || 0, o.angle || 0);
      const pts = [pos];
      const w = o.wobble == null ? 0.1 : o.wobble;
      for (let i = 0; i < n; i++) {
        pos = add3(pos, dir, len / n);
        pts.push(pos);
        dir = norm({
          x: dir.x + R.r(-w, w),
          y: dir.y + (o.up || 0) / n + R.r(-w, w) * 0.7,
          z: dir.z + R.r(-w, w),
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
      this.height = pointAt(this.top, this.top.len).y;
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
        const f = from + (0.92 - from) * ((i + R.r(0.2, 0.8)) / shoots);
        side = -side;
        this.add(b, b.len * f, {
          kind: 'shoot', az: b.az + side * R.r(0.7, 1.15), angle: R.r(62, 92), len: R.r(14, 30) * (1.1 - f * 0.5),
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
      kept.forEach((b) => (b.collar = collar(this, b)));
      return this;
    }
  }

  const GOLD = 2.39996;
  /* Równomiernie rozłożone zdrowe gałęzie: na dole długie, u góry krótkie. */
  function whorl(t, n, lo, hi, o) {
    const R = t.rand, out = [];
    let az = R.r(0, 6.28);
    for (let i = 0; i < n; i++) {
      const f = n > 1 ? i / (n - 1) : 0;
      const s = lo + (hi - lo) * f + (i ? R.r(-2.5, 2.5) : 0);
      const len = (o.len[0] + (o.len[1] - o.len[0]) * f) * R.r(0.92, 1.08);
      out.push(t.limb(t.top, s, {
        az, angle: R.r(o.angle[0], o.angle[1]), len, age: Math.max(1, Math.round(o.age * (1 - f * 0.6))),
        r: Math.min(o.r[0] + (o.r[1] - o.r[0]) * f, radiusAt(t.top, s) * (o.cap || 0.42)),
        shoots: Math.round(o.shoots * (1 - f * 0.4)), spurs: Math.round(o.spurs * (1 - f * 0.5)), up: o.up,
      }));
      az += GOLD + R.r(-0.2, 0.2);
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

  /* limit: jaką część żywej korony można bezpiecznie zdjąć w jednym roku. */
  Sad.SCENARIOS = [
    { id: 'okulant', name: 'Okulant po posadzeniu', age: '1 rok', limit: 0.5,
      brief: 'Drzewko prosto ze szkółki, świeżo wkopane. Trzeba wybrać, z czego powstanie korona.',
      tips: ['Czysty pień do ok. 50 cm: niżej nic nie zostaje.', 'Jeden przewodnik, bez pędu, który się z nim ściga.', 'Przewodnik skraca się 30–70 cm nad najwyższym zostawionym pędem bocznym.', 'Pędy boczne o szerokim kącie zostają i nie są skracane.'] },
    { id: 'trzylatek', name: 'Młode drzewko', age: '3 lata', limit: 0.35,
      brief: 'Korona dopiero się układa. Im mniej cięcia, tym szybciej pojawią się jabłka.',
      tips: ['Wytnij to, co psuje kształt, i na tym koniec.', 'Ostre rozwidlenia łamią się pod owocami.', 'Płaskie gałęzie zawiązują pąki kwiatowe, strome idą w drewno.', 'Zdrowych pędów jednorocznych nie skracaj.'] },
    { id: 'szesciolatek', name: 'Wrzeciono wchodzące w owocowanie', age: '6 lat', limit: 0.3,
      brief: 'Drzewo ma już swoją formę. Teraz chodzi o światło i o to, by góra nie przerosła dołu.',
      tips: ['Gałąź grubsza niż połowa przewodnika w tym miejscu: do wycięcia.', 'Korona ma być stożkiem, z najdłuższymi gałęziami na dole.', 'Wilki wycinaj u nasady, nigdy w połowie.', 'Zapadnięta, brunatna kora z wałkiem dookoła to rak.'] },
    { id: 'pietnastolatek', name: 'Drzewo w pełni owocowania', age: '15 lat', limit: 0.33,
      brief: 'Rodzi co roku, ale drewno się starzeje. Trzeba je wymieniać na młodsze, kawałek po kawałku.',
      tips: ['Zwisającą, wysłużoną gałąź odmłodź cięciem tuż za młodszym odgałęzieniem.', 'Szare drewno bez pąków jest martwe.', 'Zeszłoroczne, zaschnięte owoce to źródło brunatnej zgnilizny.', 'Krótkopędy z grubymi pąkami to przyszłe jabłka: zostają.'] },
    { id: 'staruszka', name: 'Zaniedbana stara jabłoń', age: 'ok. 40 lat', limit: 0.33, waterSpare: 3,
      brief: 'Nikt jej nie ciął od lat. Wszystkiego naraz naprawić się nie da: odmładzanie rozkłada się na 2–3 lata.',
      tips: ['Najpierw martwe, chore i złamane, potem krzyżujące się.', 'Nie więcej niż ok. 1/3 korony w jednym roku.', 'Dwa, trzy wilki mogą zostać: przydadzą się na nowe gałęzie.', 'Koronę obniża się nad boczną gałęzią, nie w dowolnym miejscu.', 'Grubych zdrowych konarów nie ruszaj.'] },
  ];

  Sad.generate = function (id, seed) {
    const t = new Tree(id, seed);
    make[id](t);
    t.scenario = Sad.SCENARIOS.find((s) => s.id === id);
    return t.finish();
  };
  Object.assign(Sad, { pointAt, dirAt, radiusAt });
})();
