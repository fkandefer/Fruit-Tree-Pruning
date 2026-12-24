// node --test
const test = require('node:test');
const assert = require('node:assert');
require('../js/i18n.js');
require('../js/tree.js');
require('../js/judge.js');
const { Sad } = globalThis;
const SEEDS = Array.from({ length: 150 }, (_, i) => i + 1);
const each = (f) => Sad.SCENARIOS.forEach((s) => SEEDS.forEach((seed) => f(Sad.generate(s.id, seed), s, seed)));

test('wzorcowe cięcie dostaje komplet punktów i mieści się w limicie', () => {
  each((t, s, seed) => {
    const r = Sad.judge(t, Sad.ideal(t));
    const why = `${s.id}#${seed} ${r.score} ${r.removed.toFixed(2)} ${r.missed.map((m) => m.title)} ${r.items.filter((i) => i.verdict !== 'good').map((i) => i.title)}`;
    assert.ok(r.score === 100, why);
    assert.ok(r.removed < s.limit - 0.02, why);
  });
});

test('brak cięć to brak punktów', () => {
  each((t, s) => assert.strictEqual(Sad.judge(t, []).score, 0, s.id));
});

test('zdrowe gałęzie nie łamią zasad, których uczy gra', () => {
  each((t, s, seed) => t.branches.forEach((b) => {
    if (b.tag || b.kind !== 'limb' || b.parent !== 0) return;
    const ratio = b.r0 / Sad.radiusAt(t.branches[0], b.s0);
    assert.ok(b.s0 >= 50, `${s.id}#${seed} za nisko`);
    assert.ok(ratio <= 0.61 && (['staruszka', 'sliwa20'].includes(s.id) || ratio < 0.5), `${s.id}#${seed} za gruba ${ratio}`);
  }));
});

test('ścięcie pnia zeruje wynik', () => {
  each((t) => t.isBush || assert.strictEqual(Sad.judge(t, [{ b: 0, s: 50 }]).fatal || Sad.judge(t, [{ b: 0, s: 50 }]).score === 0, true));
});

test('skrócony wilk to błąd, a poprawka u nasady go kasuje', () => {
  const t = Sad.generate('szesciolatek', 3);
  const w = t.branches.find((b) => b.tag && b.tag.type === 'water');
  const half = { b: w.id, s: w.len / 2 };
  assert.strictEqual(Sad.judge(t, [half]).items[0].verdict, 'bad');
  const r = Sad.judge(t, [half, { b: w.id, s: w.collar }]);
  assert.strictEqual(r.items.length, 1);
  assert.strictEqual(r.items[0].verdict, 'good');
  assert.strictEqual(r.corrected, 1);
});

test('cięcie za rakiem zostawia chorobę', () => {
  const t = Sad.generate('szesciolatek', 5);
  const c = t.branches.find((b) => b.tag && b.tag.type === 'canker');
  const r = Sad.judge(t, [{ b: c.id, s: c.tag.site + 5 }]);
  assert.strictEqual(r.items[0].verdict, 'bad');
  assert.ok(r.missed.some((m) => m.b === c.id));
});

test('zaraza ogniowa wymaga zapasu zdrowego drewna', () => {
  const t = Sad.generate('grusza10', 2);
  const b = t.branches.find((x) => x.tag && x.tag.type === 'blight');
  assert.strictEqual(Sad.judge(t, [{ b: b.id, s: b.tag.site - 10 }]).items[0].verdict, 'soso');
  assert.ok(Sad.judge(t, [{ b: b.id, s: b.tag.site - 10 }]).missed.some((m) => m.b === b.id));
  assert.strictEqual(Sad.judge(t, [{ b: b.id, s: b.collar }]).items[0].verdict, 'good');
});

test('leszczyna: wycięcie wszystkich odrostów kosztuje punkty', () => {
  const t = Sad.generate('leszczyna8', 2);
  const all = t.branches.filter((b) => b.tag).map((b) => ({ b: b.id, s: b.collar }));
  const r = Sad.judge(t, all);
  assert.strictEqual(r.short, 2);
  assert.ok(r.score < 100);
});
