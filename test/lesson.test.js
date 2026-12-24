const test = require('node:test');
const assert = require('node:assert');
['i18n', 'tree', 'judge', 'lesson'].forEach((f) => require(`../js/${f}.js`));
const { Sad } = globalThis;

test('lekcja obejmuje całe wzorcowe cięcie i daje 100 punktów', () => {
  Sad.SCENARIOS.forEach((s) => {
    for (let seed = 1; seed <= 60; seed++) {
      const t = Sad.generate(s.id, seed), steps = Sad.lesson(t);
      const cuts = steps.flatMap((x) => x.cuts || []);
      assert.strictEqual(cuts.length, Sad.ideal(t).length, s.id);
      assert.strictEqual(Sad.judge(t, cuts).score, 100, s.id);
      steps.forEach((x) => x.parts.concat(x.after ? [x.after] : []).forEach((p) => assert.ok(p[1] && !/undefined/.test(p[1]))));
    }
  });
});

test('każdy rodzaj problemu ma opis w lekcji', () => {
  assert.deepStrictEqual(Sad.GUIDE.map((g) => g[0]).sort(), Object.keys(Sad.PROBLEMS).sort());
});
