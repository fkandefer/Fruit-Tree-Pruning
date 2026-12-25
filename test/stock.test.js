const test = require('node:test');
const assert = require('node:assert');
['i18n', 'en', 'tree', 'judge', 'lesson', 'grow'].forEach((f) => require(`../js/${f}.js`));
const { Sad } = globalThis;
const SPECIES = ['jablon', 'grusza', 'sliwa'], STOCKS = Sad.STOCKS.map((s) => s.id);
function run(sp, stock, seed, to, plan) {
  let st = Sad.growStart(sp, seed, null, stock);
  while (st.age <= to && !st.over) st = Sad.growStep(st, plan(st));
  return st;
}
const mean = (f, n) => { let a = 0; for (let i = 1; i <= n; i++) a += f(i) / n; return a; };

test('wzorcowe cięcie dostaje 100 punktów na każdej podkładce', () => {
  STOCKS.forEach((stock) => Sad.SCENARIOS.filter((s) => Sad.scenarioFor(s.id, stock)).forEach((s) => {
    for (let seed = 1; seed <= 25; seed++) {
      const t = Sad.generate(s.id, seed, stock), r = Sad.judge(t, Sad.ideal(t));
      assert.strictEqual(t.stock, Sad.stockOf(s.species, stock));
      assert.ok(r.score === 100 && r.removed <= s.limit, `${stock} ${s.id}#${seed} ${r.score} ${r.removed}`);
      t.branches.forEach((b) => b.pts.forEach((p) => assert.ok(Number.isFinite(p.x + p.y + p.z))));
    }
  }));
});

test('podpowiedzi w symulacji działają na każdej podkładce', () => {
  ['karlowa', 'silna'].forEach((stock) => Sad.SCENARIOS.filter((s) => s.species !== 'leszczyna' && Sad.scenarioFor(s.id, stock)).forEach((s) => {
    let st = Sad.growStart(s.id, 2, null, stock);
    for (let i = 0; i < 4; i++) st = Sad.growStep(st, i % 2 ? Sad.yearPlan(st) : []);
    assert.strictEqual(st.tree.stock, stock);
    const plan = Sad.yearPlan(st), r = Sad.judge(st.tree, plan);
    assert.ok(r.removed <= st.tree.scenario.limit && !r.items.some((i) => i.verdict === 'bad'), `${stock} ${s.id}`);
  }));
});

test('im silniejsza podkładka, tym większe drzewo, grubsze konary, większy i późniejszy plon', () => {
  SPECIES.forEach((sp) => {
    const got = STOCKS.map((stock) => {
      const all = [1, 2, 3].map((seed) => run(sp, stock, seed, 18, Sad.yearPlan)), avg = (f) => all.reduce((a, st) => a + f(st) / 3, 0);
      const kg = (a, b) => avg((st) => st.hist.filter((h) => h.age >= a && h.age <= b).reduce((x, h) => x + h.kg, 0));
      return { high: avg((st) => st.tree.height), limb: avg((st) => Math.max(...st.tree.branches.filter((b) => b.parent === 0 && !b.tag).map((b) => b.r0))), late: kg(15, 18), early: kg(1, 7) };
    });
    ['high', 'limb', 'late'].forEach((k) => assert.ok(got[0][k] < got[1][k] && got[1][k] < got[2][k], `${sp} ${k} ${got.map((g) => g[k])}`));
    assert.ok(got[0].early > got[2].early, `${sp} pierwsze lata ${got.map((g) => g.early)}`);
    assert.ok(got[2].limb > got[1].limb * 1.5, `${sp} konary`);
  });
});

test('dorosłe jabłonie mieszczą się w wysokościach i plonach ze źródeł', () => {
  // Cummins: karłowa 2–3 buszle po 9 latach, półstandardowa 18–25 po 15 latach, siewka do 40 po 20 latach (buszel jabłek to ok. 18 kg); RHS: M9 2,4–3,6 m
  const kg = (stock, a, b) => mean((seed) => { const h = run('jablon', stock, seed, b, Sad.yearPlan).hist.filter((x) => x.age >= a); return h.reduce((x, y) => x + y.kg, 0) / h.length; }, 3);
  const dwarf = kg('karlowa', 11, 18), grand = kg('silna', 21, 26);
  assert.ok(dwarf >= 34 && dwarf <= 55, String(dwarf));
  assert.ok(grand >= 250 && grand <= 720, String(grand));
  const high = mean((seed) => run('jablon', 'karlowa', seed, 14, Sad.yearPlan).tree.height, 4);
  assert.ok(high >= 240 && high <= 360, String(high));
});

test('nawet zdziczałe drzewo ma granicę wysokości', () => {
  [['karlowa', 450], ['polkarlowa', 800], ['silna', 1100]].forEach(([stock, max]) => [1, 2, 3].forEach((seed) => {
    const h = run('jablon', stock, seed, 28, () => []).tree.height;
    assert.ok(h < max, `${stock}#${seed} ${h}`);
  }));
});

test('karłowa jabłoń ma palik zawsze, a leszczyna nie ma podkładki', () => {
  assert.ok(run('jablon', 'karlowa', 1, 14, () => []).tree.scenario.stake > 0);
  assert.strictEqual(run('jablon', 'silna', 1, 8, () => []).tree.scenario.stake, 0);
  assert.strictEqual(Sad.generate('leszczyna3', 1, 'silna').stock, 'polkarlowa');
  assert.strictEqual(Sad.scenarioFor('staruszka', 'karlowa'), null);
});
