const test = require('node:test');
const assert = require('node:assert');
['i18n', 'en', 'tree', 'judge', 'lesson', 'grow'].forEach((f) => require(`../js/${f}.js`));
const { Sad } = globalThis;
const SPECIES = Object.keys(Sad.LIFE);
const sum = (h) => h.reduce((a, x) => a + x.kg, 0);
/* Prowadzi roślinę do podanego wieku; plan(stan) zwraca cięcia. */
function run(sp, seed, to, plan, check) {
  let st = Sad.growStart(sp, seed);
  while (st.age <= to && !st.over) { st = Sad.growStep(st, plan(st)); if (check) check(st); }
  return st;
}

test('drzewo po każdym roku jest spójne', () => {
  SPECIES.forEach((sp) => [1, 2, 3].forEach((seed) => [Sad.yearPlan, () => []].forEach((plan) => {
    run(sp, seed, 20, plan, (st) => {
      st.tree.branches.forEach((b, i) => {
        assert.strictEqual(b.id, i);
        assert.ok(b.parent < i);
        if (b.parent >= 0) assert.ok(st.tree.branches[b.parent].kids.includes(i));
        assert.ok(b.len > 0 && b.r0 > 0 && b.r1 > 0 && b.pts.length > 1, `${sp} ${b.kind}`);
        b.pts.forEach((p) => assert.ok(Number.isFinite(p.x + p.y + p.z)));
        if (b.tag && b.tag.partner != null) assert.ok(st.tree.branches[b.tag.partner]);
      });
      st.events.forEach((e) => { assert.ok(Sad.EVENTS[e.id]); assert.ok(!/undefined|NaN|\{\d/.test(Sad.eventText(e)), e.id); assert.ok(e.branch == null || st.tree.branches[e.branch]); });
      const h = st.hist[st.hist.length - 1];
      assert.ok(h.kg >= 0 && Number.isInteger(h.count));
    });
  })));
});

test('ten sam start i te same cięcia dają ten sam wynik, a poprzedni rok się nie zmienia', () => {
  const st = Sad.growStart('jablon', 4), before = JSON.stringify(st.tree.branches);
  const a = Sad.growStep(st, Sad.yearPlan(st)), b = Sad.growStep(st, Sad.yearPlan(st));
  assert.strictEqual(JSON.stringify(a.tree.branches), JSON.stringify(b.tree.branches));
  assert.strictEqual(JSON.stringify(st.tree.branches), before);
});

test('wzorcowo cięte drzewo mieści się w plonach ze źródeł', () => {
  // [gatunek, wiek od, do, kg od, do]: Cummins (jabłoń półkarłowa ok. 6 buszli, grusza od 5 buszli), UMaine (50–80 funtów), Oregon State (ok. 13 kg)
  [['jablon', 5, 5, 6, 11], ['jablon', 12, 20, 85, 120], ['grusza', 12, 20, 85, 180], ['sliwa', 9, 16, 22, 37], ['leszczyna', 13, 20, 9, 15]].forEach(([sp, a, b, lo, hi]) => {
    let all = 0, n = 0;
    for (let seed = 1; seed <= 6; seed++) run(sp, seed, b, Sad.yearPlan).hist.forEach((h) => { if (h.age >= a) { all += h.kg; n++; } });
    assert.ok(all / n >= lo && all / n <= hi, `${sp} ${a}–${b}: ${all / n}`);
  });
});

test('coroczne skracanie gałęzi obniża plon młodej jabłoni jak w doświadczeniu (15–18%)', () => {
  // obie grupy pielęgnowane tak samo, różni je tylko skracanie
  let free = 0, headed = 0;
  const heads = (st) => (st.age < 2 || st.age > 7 ? [] : st.tree.branches.filter((b) => b.parent === 0 && b.kind === 'limb' && !b.dead && b.len > 25).map((b) => ({ b: b.id, s: b.len * 0.88 })));
  for (let seed = 1; seed <= 20; seed++) {
    free += sum(run('jablon', seed, 8, Sad.yearPlan).hist);
    headed += sum(run('jablon', seed, 8, (st) => { const plan = Sad.yearPlan(st); return plan.concat(heads(st).filter((c) => !plan.some((x) => x.b === c.b))); }).hist);
  }
  const loss = 1 - headed / free;
  assert.ok(loss > 0.1 && loss < 0.22, String(loss));
});

test('niecięte rodzi szybciej, ale po latach przegrywa z ciętym', () => {
  SPECIES.filter((s) => s !== 'leszczyna').forEach((sp) => {
    let early = 0, late = 0;
    for (let seed = 1; seed <= 8; seed++) {
      const start = Sad.LIFE[sp].age, wild = run(sp, seed, 20, () => []).hist, model = run(sp, seed, 20, Sad.yearPlan).hist;
      const part = (h, a, b) => sum(h.filter((x) => x.age >= a && x.age <= b));
      early += part(wild, start, start + 1) - part(model, start, start + 1);
      late += part(model, 12, 20) - part(wild, 12, 20);
    }
    assert.ok(early >= 0, `${sp} początek ${early}`);
    assert.ok(late > 0, `${sp} później ${late}`);
  });
});

test('im mocniejsze cięcie, tym więcej wilków', () => {
  let light = 0, hard = 0;
  for (let seed = 1; seed <= 15; seed++) {
    const st = run('jablon', seed, 9, Sad.yearPlan);
    const limbs = st.tree.branches.filter((b) => b.parent === 0 && b.kind === 'limb' && !b.tag && b.len > 45);
    const water = (n) => Sad.growStep(st, limbs.slice(-n).map((b) => ({ b: b.id, s: b.collar }))).tree.branches.filter((b) => b.tag && b.tag.type === 'water' && b.age === 1).length;
    light += water(1); hard += water(8);
  }
  assert.ok(hard > light * 1.5, `${light} ${hard}`);
});

test('ścięcie pnia kończy grę', () => {
  const st = Sad.growStep(Sad.growStart('jablon', 1), [{ b: 0, s: 40 }]);
  assert.ok(st.over);
  assert.ok(st.events.some((e) => e.id === 'dead'));
});

test('symulacja rusza z każdego wieku do wyboru', () => {
  Sad.SCENARIOS.forEach((s) => [1, 2, 3].forEach((seed) => {
    let me = Sad.growStart(s.id, seed), wild = me;
    assert.strictEqual(me.age, Sad.START[s.id]);
    for (let i = 0; i < 8; i++) {
      const plan = Sad.yearPlan(me);
      assert.ok(Sad.removedFraction(me.tree, plan) <= me.tree.scenario.limit, s.id);
      me = Sad.growStep(me, plan); wild = Sad.growStep(wild, []);
      assert.ok(!me.over && !wild.over, s.id);
    }
    const kg = (st) => sum(st.hist.slice(-4));
    assert.ok(kg(me) > 0, s.id);
    if (Sad.START[s.id] >= 8) assert.ok(kg(me) > kg(wild) * 0.9, `${s.id}#${seed} ${kg(me)} ${kg(wild)}`);
    if (Sad.START[s.id] > 5) assert.ok(!me.events.concat(wild.events).some((e) => e.id === 'first'));
  }));
});

test('podpowiedzi prowadzą do dobrego cięcia i mieszczą się w granicy', () => {
  Sad.SCENARIOS.forEach((s) => [1, 2, 3, 4].forEach((seed) => [false, true].forEach((sim) => {
    const st = sim ? Sad.growStep(Sad.growStart(s.id, seed), []) : null;
    const tree = sim ? st.tree : Sad.generate(s.id, seed), plan = sim ? Sad.yearPlan(st) : Sad.ideal(tree), cuts = [];
    for (let i = 0; i < 200; i++) {
      const a = Sad.advise(tree, plan, cuts).list[0];
      if (!a) break;
      a.parts.forEach((p) => assert.ok(p[1] && !/undefined|NaN|\{\d/.test(p[1])));
      cuts.push(a.cut);
    }
    const r = Sad.judge(tree, cuts);
    assert.strictEqual(Sad.advise(tree, plan, cuts).list.length, 0);
    assert.ok(r.removed <= tree.scenario.limit, s.id);
    assert.ok(!r.items.some((i) => i.verdict === 'bad'), `${s.id}#${seed} ${r.items.filter((i) => i.verdict === 'bad').map((i) => i.title)}`);
    if (!sim) assert.strictEqual(r.score, 100);
  })));
});

test('końce gałęzi rosną ku górze', () => {
  SPECIES.filter((s) => s !== 'leszczyna').forEach((sp) => {
    let base = 0, tip = 0, n = 0;
    for (let seed = 1; seed <= 4; seed++) run(sp, seed, 14, Sad.yearPlan).tree.branches.filter((b) => b.parent === 0 && b.kind === 'limb' && !b.tag && b.len > 80).forEach((b) => { base += Sad.dirAt(b, 5).y; tip += Sad.dirAt(b, b.len - 1).y; n++; });
    assert.ok(tip / n > base / n + 0.2, `${sp} ${base / n} → ${tip / n}`);
  });
});

test('nigdy niecięte drzewo dziczeje: wilki, tłok i ciemny środek', () => {
  SPECIES.filter((s) => s !== 'leszczyna').forEach((sp) => {
    const kg = [0, 0];
    for (let seed = 1; seed <= 4; seed++) {
      const wild = run(sp, seed, 14, () => []), model = run(sp, seed, 14, Sad.yearPlan);
      const last = (st) => st.hist[st.hist.length - 1], bad = (st) => st.tree.branches.filter((b) => b.tag).length;
      assert.ok(bad(wild) > bad(model) * 3 && bad(wild) >= 20, `${sp}#${seed} ${bad(wild)} ${bad(model)}`);
      assert.ok(last(wild).sun < last(model).sun - 0.15, `${sp}#${seed} światło ${last(wild).sun} ${last(model).sun}`);
      kg[0] += sum(wild.hist.slice(-4)); kg[1] += sum(model.hist.slice(-4)); // cztery lata, bo plon skacze co drugi rok
      assert.ok(wild.tree.height > model.tree.height, `${sp}#${seed} wysokość`);
    }
    assert.ok(kg[0] < kg[1] * 0.75, `${sp} plon ${kg}`);
  });
});

test('każde drzewo rośnie po swojemu, a to samo zawsze tak samo', () => {
  const sd = (a) => { const m = a.reduce((x, y) => x + y, 0) / a.length; return Math.sqrt(a.reduce((x, y) => x + (y - m) ** 2, 0) / a.length) / m; };
  SPECIES.filter((s) => s !== 'leszczyna').forEach((sp) => {
    const tilts = [];
    let uneven = 0;
    for (let seed = 1; seed <= 5; seed++) {
      const t = run(sp, seed, 12, Sad.yearPlan).tree, limbs = t.branches.filter((b) => b.parent === 0 && b.kind === 'limb' && !b.tag && !b.dead && b.len > 30);
      const at = limbs.map((b) => b.s0).sort((a, b) => a - b), gaps = at.slice(1).map((x, i) => x - at[i]);
      assert.ok(sd(limbs.map((b) => b.len)) > 0.2, `${sp}#${seed} długości ${sd(limbs.map((b) => b.len))}`);
      uneven += sd(gaps) / 5;
      tilts.push(Sad.lean(t.top).toFixed(1));
    }
    assert.ok(uneven > 0.42, `${sp} odstępy ${uneven}`);
    assert.ok(new Set(tilts).size > 3, `${sp} pnie ${tilts}`);
  });
});

test('stare drzewo bez cięcia robi się szersze niż cięte', () => {
  const half = (t) => { const x = t.branches.filter((b) => !b.dead).flatMap((b) => b.pts.map((p) => Math.hypot(p.x, p.z))).sort((a, b) => a - b); return x[Math.floor(x.length * 0.95)]; };
  SPECIES.filter((s) => s !== 'leszczyna').forEach((sp) => {
    let wild = 0, model = 0;
    for (let seed = 1; seed <= 4; seed++) { wild += half(run(sp, seed, 15, () => []).tree); model += half(run(sp, seed, 15, Sad.yearPlan).tree); }
    assert.ok(wild > model * 1.15, `${sp} ${wild} ${model}`);
  });
});

test('pędy w słońcu rosną dużo mocniej niż w cieniu', () => {
  SPECIES.filter((s) => s !== 'leszczyna').forEach((sp) => ['karlowa', 'polkarlowa', 'silna'].forEach((stock) => {
    const dark = [], bright = [], buds = [0, 0], hosts = [0, 0];
    for (let seed = 1; seed <= 3; seed++) {
      let st = Sad.growStart(sp, seed, null, stock);
      while (st.age < 14) {
        const next = Sad.growStep(st, []), sun = Sad.light(st.tree), old = new Map(st.tree.branches.map((b) => [b.shape, b]));
        next.tree.branches.forEach((b) => {
          const o = old.get(b.shape), at = (x, s) => sun.at(Sad.pointAt(x, s));
          if (b.dead || b.kind === 'spur' || b.parent < 0) return;
          if (o) { if (!b.tag && b.age < 7 && b.len >= o.len) { const l = at(o, o.len); if (l < 0.25) dark.push(b.len - o.len); else if (l > 0.7) bright.push(b.len - o.len); } if (o.kind !== 'spur') hosts[at(o, o.len * 0.7) > 0.5 ? 1 : 0]++; return; }
          const p = old.get(next.tree.branches[b.parent].shape);
          if (p && p.parent >= 0 && b.kind === 'shoot' && !b.tag) buds[at(p, p.len * 0.7) > 0.5 ? 1 : 0]++;
        });
        st = next;
      }
    }
    const mean = (a) => a.reduce((x, y) => x + y, 0) / a.length;
    assert.ok(dark.length > 20 && bright.length > 20 && mean(bright) > mean(dark) * 5, `${sp} ${stock} ${mean(dark)} ${mean(bright)}`);
    assert.ok(buds[1] / hosts[1] > (buds[0] / hosts[0]) * 2, `${sp} ${stock} pąki ${buds} ${hosts}`);
  }));
});
