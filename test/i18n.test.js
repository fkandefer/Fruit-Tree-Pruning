const test = require('node:test');
const assert = require('node:assert');
['i18n', 'en', 'tree', 'judge', 'lesson', 'grow', 'fix', 'photo'].forEach((f) => require(`../js/${f}.js`));
const { Sad } = globalThis;
const keys = require('./keys.js')();
const holes = (s) => (s.match(/\{\d\}/g) || []).sort().join();

test('każdy polski tekst ma angielskie tłumaczenie, bez nieużywanych wpisów', () => {
  assert.deepStrictEqual(keys.filter((k) => !(k in Sad.EN)), []);
  assert.deepStrictEqual(Object.keys(Sad.EN).filter((k) => !keys.includes(k)), []);
  Object.entries(Sad.EN).forEach(([pl, en]) => {
    assert.strictEqual(holes(en), holes(pl), pl);
    assert.ok(!/[ąćęłńóśźż]/i.test(en), en);
  });
});

test('ocena i lekcja po angielsku nie przepuszczają polskiego tekstu', () => {
  Sad.lang = 'en';
  try {
    Sad.SCENARIOS.forEach((s) => {
      for (let seed = 1; seed <= 12; seed++) {
        const t = Sad.generate(s.id, seed, Sad.STOCKS[seed % 3].id), texts = [];
        Sad.lesson(t).forEach((x) => { texts.push(x.title); x.parts.concat(x.after ? [x.after] : []).forEach((p) => texts.push(p[0] || '', p[1])); });
        // każda gałąź cięta osobno, w trzech miejscach
        t.branches.forEach((b) => [b.collar, b.collar + 5, b.len * 0.6].forEach((at) => {
          if (at >= b.len) return;
          const r = Sad.judge(t, [{ b: b.id, s: at }]);
          texts.push(Sad.label(b));
          r.items.concat(r.missed).forEach((i) => texts.push(i.title, i.text));
        }));
        texts.forEach((x) => assert.ok(!/[ąćęłńóśźż]|undefined/i.test(x), x));
      }
    });
    assert.deepStrictEqual([...Sad.missing], []);
  } finally { Sad.lang = 'pl'; }
});
