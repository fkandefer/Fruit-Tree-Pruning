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

test('zaznaczone cięcie przesuwa się tylko wzdłuż swojej gałęzi, od nasady do końca', () => {
  const v = new Sad.View({ getContext: () => ({}) }), t = Sad.generate('trzylatek', 2);
  v.w = 1200; v.h = 800; v.setTree(t); v.layout({ t: 66, r: 200, b: 104, l: 200 });
  const keep = Sad.keep(t, []);
  t.branches.filter((b) => b.kind === 'limb' && b.len > 60).forEach((b) => {
    v.yaw = Math.atan2(b.pts[b.pts.length - 1].z, b.pts[b.pts.length - 1].x); // gałąź bokiem do widza
    [0.3, 0.6, 0.9].forEach((f) => {
      const p = v.project(Sad.pointAt(b, b.len * f)), c = v.slide({ b: b.id, s: b.len * 0.5 }, p.x, p.y, keep), q = v.project(Sad.pointAt(b, c.s));
      assert.strictEqual(c.b, b.id);
      assert.ok(Math.hypot(p.x - q.x, p.y - q.y) < 8);
    });
    const base = v.project(b.pts[0]), end = v.project(b.pts[b.pts.length - 1]);
    assert.ok(v.slide({ b: b.id, s: 30 }, base.x, base.y, keep).s >= b.collar);
    assert.ok(v.slide({ b: b.id, s: 30 }, end.x, end.y, keep).s < b.len);
  });
});

test('skrzynki mieszczą dokładnie zeszłoroczny plon', () => {
  Object.entries(Sad.CRATE.kg).forEach(([sp, full]) => {
    [0.3, 5, 29, 109].forEach((kg) => {
      const list = Sad.fills(sp, kg);
      assert.ok(Math.abs(list.reduce((a, f) => a + f * full, 0) - kg) < 0.1, `${sp} ${kg}`);
      assert.ok(list.slice(0, -1).every((f) => f === 1));
    });
    assert.deepStrictEqual(Sad.fills(sp, 0), [0]);
  });
});
