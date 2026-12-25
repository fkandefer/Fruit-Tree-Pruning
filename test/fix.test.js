const test = require('node:test');
const assert = require('node:assert');
['i18n', 'en', 'tree', 'judge', 'lesson', 'grow', 'fix'].forEach((f) => require(`../js/${f}.js`));
const { Sad } = globalThis;
const ok = (f) => { assert.ok(f.text && !/undefined|NaN|\{\d/.test(f.text), f.text); assert.ok(['before', 'after'].includes(f.scene)); };

test('zastosowanie rady naprawia każde złe cięcie', () => {
  Sad.SCENARIOS.forEach((s) => [1, 2, 3, 4, 5].forEach((seed) => {
    const t = Sad.generate(s.id, seed);
    t.branches.forEach((b) => [b.collar, b.collar + 6, b.len * 0.5, b.len * 0.9].forEach((at) => {
      if (at >= b.len || at <= 0) return;
      Sad.judge(t, [{ b: b.id, s: at }]).items.forEach((i) => {
        const f = Sad.fix.item(t, i), why = `${s.id}#${seed} ${i.title}`;
        ok(f);
        if (i.flaw) assert.ok(f.cut.length || f.stay.length, why);
        // rada = wykonać zielone cięcia zamiast własnych
        if (i.flaw) assert.ok(!Sad.judge(t, f.cut).items.some((x) => x.verdict !== 'good'), why);
      });
    }));
    Sad.judge(t, []).missed.forEach((m) => {
      const f = Sad.fix.missed(t, m);
      ok(f);
      assert.strictEqual(Sad.judge(t, f.cut).items[0].verdict, 'good', m.title);
    });
  }));
});

test('odłożenie wskazanych cięć mieści się w granicy', () => {
  const t = Sad.generate('szesciolatek', 2);
  const cuts = t.branches.filter((b) => b.parent === 0).slice(0, 14).map((b) => ({ b: b.id, s: b.collar })), r = Sad.judge(t, cuts);
  assert.ok(r.over > 0);
  const stay = Sad.fix.tooMuch(t, r).stay;
  assert.ok(stay.length && stay.length < r.items.length);
  assert.ok(Sad.removedFraction(t, cuts.filter((c) => !stay.some((x) => x.b === c.b))) <= r.limit);
});

test('każde zdarzenie w upływie czasu ma radę, która pasuje do pokazywanego drzewa', () => {
  Sad.SCENARIOS.forEach((s) => [1, 2, 3].forEach((seed) => ['none', 'rough'].forEach((style) => {
    let st = Sad.growStart(s.id, seed);
    for (let y = 0; y < 8 && !st.over; y++) {
      const cuts = style === 'none' ? [] : st.tree.branches.filter((b) => b.parent >= 0 && b.kind !== 'spur' && b.id % 5 === y % 5).map((b) => ({ b: b.id, s: b.len * (b.id % 2 ? 0.5 : 0.12) + 1 })).filter((c) => c.s < st.tree.branches[c.b].len);
      const next = Sad.growStep(st, cuts), before = { tree: st.tree, rep: next.rep };
      next.events.forEach((e) => {
        const f = Sad.fix.event(e, before, next), tree = f.scene === 'before' ? st.tree : next.tree;
        ok(f);
        f.cut.concat(f.stay, f.mine, f.mark).forEach((c) => assert.ok(tree.branches[c.b] && c.s <= tree.branches[c.b].len, e.id));
        if (['waterOld', 'suckerLeft', 'tall', 'heading', 'stub', 'spread', 'sick', 'broke', 'leaderLeft'].includes(e.id)) assert.ok(f.cut.length + f.stay.length + f.mark.length, e.id);
      });
      st = next;
    }
  })));
});
