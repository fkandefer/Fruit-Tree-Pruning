const test = require('node:test');
const assert = require('node:assert');
['i18n', 'en', 'tree', 'judge', 'lesson', 'grow'].forEach((f) => require(`../js/${f}.js`));
const { Sad } = globalThis;
const SEEDS = [1, 2, 3, 4, 5, 6, 7, 8];
const stems = (t) => t.branches.filter((b) => b.kind === 'stem' && !b.dead);
/* Zostaje jeden, najbardziej pochylony z mocnych pędów. */
const toOne = (t) => { const best = stems(t).filter((b) => !b.tag).sort((a, b) => Sad.lean(b) - Sad.lean(a))[0]; return stems(t).filter((b) => b !== best).map((b) => ({ b: b.id, s: b.collar })); };

test('leszczyna na jeden pęd z roku na rok się pionuje', () => {
  ['leszczyna1', 'leszczyna3'].forEach((id) => SEEDS.forEach((seed) => {
    let st = Sad.growStart(id, seed);
    const cuts = toOne(st.tree), first = Sad.judge(st.tree, cuts);
    assert.ok(!first.items.some((i) => i.verdict === 'bad') && !first.over && first.score >= 90, `${id}#${seed} ${first.score}`);
    st = Sad.growStep(st, cuts);
    let last = Sad.lean(Sad.mono(st.tree));
    for (let i = 0; i < 6; i++) {
      st = Sad.growStep(st, Sad.yearPlan(st));
      const m = Sad.mono(st.tree), now = Sad.lean(m);
      assert.ok(now <= last + 0.7, `${id}#${seed} rok ${st.age}: ${last} → ${now}`);
      // boczne gałęzie dalej wyrastają z pnia
      m.kids.forEach((k) => { const b = st.tree.branches[k], p = Sad.pointAt(m, b.s0); assert.ok(Math.hypot(p.x - b.pts[0].x, p.y - b.pts[0].y, p.z - b.pts[0].z) < 0.01); });
      last = now;
    }
    assert.ok(last < 3, `${id}#${seed}: ${last}`);
    assert.strictEqual(stems(st.tree).filter((b) => !b.tag).length, 1);
  }));
});

test('jeden pień cięty wzorcowo rodzi tyle, ile podaje źródło', () => {
  let all = 0, n = 0;
  SEEDS.forEach((seed) => {
    let life = Sad.lifeStart('leszczyna1', seed);
    life = Sad.lifeStep(life, toOne(life.me.tree));
    assert.ok(Sad.mono(life.model.tree), 'wzorzec idzie za Twoją formą');
    assert.ok(!Sad.mono(life.wild.tree));
    let st = life.model;
    while (st.age <= 20) st = Sad.growStep(st, Sad.yearPlan(st));
    st.hist.filter((h) => h.age >= 13).forEach((h) => { all += h.kg; n++; });
  });
  assert.ok(all / n > 9 && all / n < 15, String(all / n));
});

test('krzew zostaje krzewem, a skrócenie pnia po posadzeniu jest dobrym cięciem', () => {
  let st = Sad.growStart('leszczyna1', 2);
  for (let i = 0; i < 5; i++) st = Sad.growStep(st, Sad.yearPlan(st));
  assert.ok(!Sad.mono(st.tree) && stems(st.tree).filter((b) => !b.tag).length >= 5);
  const t = Sad.generate('leszczyna1', 2), cuts = toOne(t), left = stems(t).find((b) => !cuts.some((c) => c.b === b.id));
  const head = (s) => Sad.judge(t, cuts.concat({ b: left.id, s })).items.find((i) => i.cut.b === left.id).verdict;
  assert.strictEqual(head(84), 'good'); assert.strictEqual(head(45), 'bad');
});

test('ścięcie jedynego pnia to błąd, a leszczyna wraca do formy krzewu', () => {
  let st = Sad.growStart('leszczyna1', 3);
  st = Sad.growStep(st, toOne(st.tree));
  const m = Sad.mono(st.tree);
  st = Sad.growStep(st, [{ b: m.id, s: m.collar }]);
  assert.strictEqual(st.rep.items[0].verdict, 'bad');
  assert.ok(!Sad.mono(st.tree) && !st.over && stems(st.tree).length > 1);
});
