const test = require('node:test');
const assert = require('node:assert');
['i18n', 'en', 'tree', 'judge', 'lesson', 'grow'].forEach((f) => require(`../js/${f}.js`));
const { Sad } = globalThis;
const dot = (a, b) => a.x * b.x + a.y * b.y + a.z * b.z;
const LIST = ['trzylatek', 'grusza4', 'sliwa3', 'leszczyna3'];

test('pąki są prostopadłe do pędu i obiegają go dookoła, u leszczyny naprzemian', () => {
  LIST.forEach((id) => {
    const t = Sad.generate(id, 2), b = t.branches.find((x) => x.parent === 0 && x.len > 70 && !x.tag);
    for (let i = 0; i < 8; i++) { const k = Sad.budAt(t, b, i); assert.ok(Math.abs(dot(k.u, k.d)) < 1e-6 && Math.abs(Math.hypot(k.u.x, k.u.y, k.u.z) - 1) < 1e-6); }
    const turn = dot(Sad.budAt(t, b, 3).u, Sad.budAt(t, b, 4).u);
    assert.ok(id === 'leszczyna3' ? turn < -0.9 : turn > -0.95 && turn < -0.6, `${id} ${turn}`);
  });
});

test('po skróceniu wzrost rusza z ostatniego pąka i w jego stronę, a nie z miejsca cięcia', () => {
  let checked = 0;
  LIST.forEach((id) => [1, 2, 3].forEach((seed) => {
    const st = Sad.growStart(id, seed);
    st.tree.branches.filter((b) => b.parent === 0 && !b.tag && b.len > 60 && b.kind !== 'trunk').forEach((b) => [0.55, 0.62, 0.7].forEach((f) => {
      const cut = { b: b.id, s: b.len * f };
      if (Sad.place(st.tree, [cut], cut).at !== 'mid') return;
      const bud = Sad.lastBud(st.tree, b, cut.s), next = Sad.growStep(st, [cut]).tree;
      // gałąź po roku: to samo miejsce u nasady
      const now = next.branches.find((x) => x.parent === 0 && Math.hypot(x.pts[0].x - b.pts[0].x, x.pts[0].y - b.pts[0].y, x.pts[0].z - b.pts[0].z) < 1e-6 && Math.abs(x.shape - b.shape) < 1e-9);
      if (!now || now.dead) return;
      assert.ok(bud.s < cut.s && cut.s - bud.s < 5);
      const scar = now.scars[now.scars.length - 1];
      assert.ok(Math.abs(scar.s - bud.s) < 1e-6);
      if (now.len < bud.s + 5) return;
      assert.ok(dot(Sad.dirAt(now, bud.s + 1), bud.u) > 0.5, `${id}#${seed} ${dot(Sad.dirAt(now, bud.s + 1), bud.u)}`);
      checked++;
    }));
  }));
  assert.ok(checked > 40, String(checked));
});

test('po cięciu za odgałęzieniem gałąź już się nie wydłuża, rośnie odgałęzienie', () => {
  let n = 0;
  [1, 2, 3, 4].forEach((seed) => {
    const st = Sad.growStart('szesciolatek', seed), t = st.tree;
    t.branches.filter((b) => b.parent === 0 && !b.tag && b.kind === 'limb' && b.len > 70).forEach((b) => b.kids.map((k) => t.branches[k]).filter((x) => x.kind !== 'spur' && x.len > 12).forEach((x) => {
      const cut = { b: b.id, s: x.s0 + x.r0 + 0.5 };
      if (Sad.place(t, [cut], cut).at !== 'lateral') return;
      const now = Sad.growStep(st, [cut]).tree.branches.find((y) => y.shape === b.shape);
      if (!now || now.dead) return;
      assert.ok(Math.abs(now.len - cut.s) < 1e-6); n++;
    }));
  });
  assert.ok(n > 10, String(n));
});
