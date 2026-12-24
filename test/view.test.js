const test = require('node:test');
const assert = require('node:assert');
['i18n', 'tree', 'judge', 'render'].forEach((f) => require(`../js/${f}.js`));
const { Sad } = globalThis;

test('zoom nie spycha drzewa na bok, a oddalenie wraca do pełnego widoku', () => {
  const v = new Sad.View({ getContext: () => ({}) });
  v.w = 1500; v.h = 800;
  v.setTree(Sad.generate('szesciolatek', 1));
  v.layout({ t: 66, r: 10, b: 104, l: 290 });
  const { cx, gy } = v;
  [100, 700, 300].forEach((y) => { v.zoomAt(y, 1.5); assert.strictEqual(v.cx, cx); });
  v.px = 200; v.layout();
  assert.strictEqual(v.cx, cx + 200);
  for (let i = 0; i < 6; i++) v.zoomAt(650, 1 / 1.4);
  assert.strictEqual(v.cx, cx);
  assert.strictEqual(v.gy, gy);
});
