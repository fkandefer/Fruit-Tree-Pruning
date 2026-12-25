const test = require('node:test');
const assert = require('node:assert');
['i18n', 'en', 'tree', 'judge', 'lesson', 'grow', 'fix', 'photo'].forEach((f) => require(`../js/${f}.js`));
const { Sad } = globalThis;
const { photo } = Sad;

/* Sztuczne zdjęcie drzewa z generatora: szum, jasne niebo, ciemne gałęzie. Dzięki temu znamy prawdę. */
function shoot(t, side) {
  const w = 700, h = 800, k = 680 / t.height, base = { x: w / 2, y: 770 }, a = new Uint8ClampedArray(w * h * 4);
  let s = 7;
  const noise = (n) => { s = (s * 1103515245 + 12345) & 0x7fffffff; return (s / 0x7fffffff - 0.5) * n; };
  const dot = (x, y, c, n) => { const i = (y * w + x) * 4, e = noise(n); for (let j = 0; j < 3; j++) a[i + j] = c[j] + e; a[i + 3] = 255; };
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) dot(x, y, y > base.y ? [70, 120, 60] : [180, 205, 228], 14);
  const at = (p) => ({ x: base.x + (side ? p.z : p.x) * k, y: base.y - p.y * k });
  t.branches.forEach((b) => {
    const m = Math.ceil(b.len * k);
    for (let j = 0; j <= m; j++) {
      const l = (b.len * j) / m, q = at(Sad.pointAt(b, l)), r = Math.max(0.7, Sad.radiusAt(b, l) * k);
      for (let y = Math.max(0, Math.floor(q.y - r)); y <= Math.min(h - 1, q.y + r); y++) for (let x = Math.max(0, Math.floor(q.x - r)); x <= Math.min(w - 1, q.x + r); x++) if (Math.hypot(x - q.x, y - q.y) <= r) dot(x, y, [95, 78, 62], 30);
    }
  });
  const ph = { w, h, base, top: at(t.top.pts[t.top.pts.length - 1]), lines: [] };
  ph.lines = photo.detect(ph, a, 0).lines;
  return ph;
}
const rebuild = (id, seed) => {
  const t = Sad.generate(id, seed), my = { species: t.species.id, age: Sad.START[id], height: t.top.pts[t.top.pts.length - 1].y, turn: 1, photos: [shoot(t, 0), shoot(t, 1)] };
  photo.match(my.photos);
  return { t, my };
};
const line = (id, parent, x0, y0, x1, y1, more) => Object.assign({ id, parent, pts: [{ x: x0, y: y0 }, { x: (x0 + x1) / 2, y: (y0 + y1) / 2 }, { x: x1, y: y1 }], r: 4, r1: 1 }, more);
/* Ręcznie zadane drzewo 4 m: 1 px = 1 cm, pień pośrodku. */
const hand = (front, side, more) => Object.assign({ species: 'jablon', age: 6, height: 400, turn: 1, photos: [front, side].map((l) => ({ w: 600, h: 500, base: { x: 300, y: 450 }, top: { x: 300, y: 50 }, lines: [Object.assign(line(0, -1, 300, 450, 300, 50), { r: 8 })].concat(l) })) }, more);
const only = (my) => { photo.match(my.photos); return photo.build(my); };

test('większość głównych gałęzi odtworzonych z dwóch zdjęć trafia na swoje miejsce', () => {
  let good = 0, all = 0;
  ['trzylatek', 'szesciolatek', 'grusza4', 'grusza10'].forEach((id) => [1, 2, 3].forEach((seed) => {
    const { t, my } = rebuild(id, seed), m = photo.build(my);
    const truth = t.branches.filter((b) => b.parent === 0 && b.len > 25).map((b) => b.pts[b.pts.length - 1]);
    m.branches.filter((b) => b.parent === 0 && b.src.front != null && b.src.side != null).forEach((b) => {
      const q = b.pts[b.pts.length - 1]; all++;
      if (truth.some((p) => Math.hypot(p.x - q.x, p.y - q.y, p.z - q.z) < t.height * 0.08)) good++;
    });
  }));
  assert.ok(all > 100 && good / all > 0.75, `${good}/${all}`);
});

test('drzewo ze zdjęć działa w ocenie, podpowiedziach, pokazie i upływie czasu', () => {
  ['okulant', 'szesciolatek', 'grusza10', 'sliwa3'].forEach((id) => {
    const m = photo.build(rebuild(id, 2).my), cuts = Sad.ideal(m);
    m.branches.forEach((b) => {
      assert.ok([b.len, b.r0, b.r1, b.collar, b.az].every(Number.isFinite) && b.len > 0, id);
      assert.ok(b.parent < b.id && b.s0 <= (b.parent < 0 ? 1 : m.branches[b.parent].len), id);
    });
    assert.ok(Number.isFinite(Sad.judge(m, cuts).score));
    Sad.judge(m, cuts).items.forEach((i) => assert.strictEqual(i.verdict, 'good', i.title));
    Sad.advise(m, cuts, []); Sad.lesson(m);
    let life = Sad.lifeStart('photo', 1, m);
    assert.strictEqual(life.me.age, Sad.START[id]);
    for (let i = 0; i < 6; i++) { life = Sad.lifeStep(life, i ? [] : cuts); assert.ok(Number.isFinite(life.me.total)); }
    assert.deepStrictEqual(photo.build(rebuild(id, 2).my).branches, m.branches);
  });
});

test('linia trawy nie zostaje wzięta za gałąź', () => {
  const ph = shoot(Sad.generate('szesciolatek', 1), 0);
  ph.lines.slice(1).forEach((l) => assert.ok(!l.pts.every((p) => p.y > ph.base.y - 30), String(l.id)));
});

test('dwa ujęcia dają prawdziwy kąt i kierunek', () => {
  // na obu zdjęciach odchodzi o 60 cm, w górę o 80: naprawdę 85 cm w bok
  const my = hand([line(1, 0, 300, 250, 360, 170)], [line(5, 0, 300, 250, 360, 170)]), b = only(my).branches[1], tip = b.pts[b.pts.length - 1];
  [[tip.x, 60], [tip.z, 60], [tip.y, 280]].forEach(([v, want]) => assert.ok(Math.abs(v - want) < 2, `${v} ${want}`));
  assert.ok(!b.tag);
  const back = only(hand([line(1, 0, 300, 250, 360, 170)], [line(5, 0, 300, 250, 360, 170)], { turn: -1 })).branches[1];
  assert.ok(back.pts[back.pts.length - 1].z < -58);
});

test('stroma gałąź jest pewna dopiero wtedy, gdy widać ją na obu zdjęciach', () => {
  const both = only(hand([line(1, 0, 300, 280, 325, 160)], [line(1, 0, 300, 280, 310, 160)]));
  assert.strictEqual(both.branches[1].tag.type, 'steep');
  const one = only(hand([line(1, 0, 300, 280, 325, 160)], []));
  assert.ok(!one.branches[1].tag);
  assert.deepStrictEqual(one.unsure, [{ b: 1, type: 'steep' }]);
  assert.strictEqual(photo.checks(one).length, 2);
});

test('zaznaczone kłopoty trafiają do podpowiedzi, a „zdrowa” wyłącza ocenę z kształtu', () => {
  const as = (flag, species) => only(hand([line(1, 0, 300, 280, 325, 160, { flag, at: 0.5 })], [line(1, 0, 300, 280, 310, 160)], { species: species || 'jablon' })).branches[1].tag;
  assert.strictEqual(as('ok'), null);
  assert.strictEqual(as('dead').type, 'dead');
  assert.strictEqual(as('broken').type, 'broken');
  assert.deepStrictEqual(['jablon', 'grusza', 'sliwa'].map((s) => as('sick', s).type), ['canker', 'blight', 'gum']);
  assert.ok(Math.abs(as('sick').site / 123 - 0.5) < 0.02);
});

test('dorysowana linia łapie się najbliższej gałęzi, a usunięcie zabiera też jej odgałęzienia', () => {
  const my = hand([line(1, 0, 300, 250, 420, 200)], []), F = my.photos[0];
  const l = photo.draw(F, [{ x: 372, y: 218 }, { x: 375, y: 180 }, { x: 378, y: 140 }], null);
  assert.strictEqual(l.parent, 1);
  assert.strictEqual(photo.draw(F, [{ x: 550, y: 60 }, { x: 590, y: 20 }], null), null);
  photo.remove(F, 1, my.photos[1]);
  assert.deepStrictEqual(F.lines.map((x) => x.id), [0]);
});

test('ręczna zmiana pary rozłącza poprzednią i nie wraca przy ponownym łączeniu', () => {
  const my = hand([line(1, 0, 300, 250, 360, 200), line(2, 0, 300, 160, 360, 120)], [line(7, 0, 300, 250, 340, 200)]), [F, S] = my.photos;
  photo.match(my.photos);
  assert.strictEqual(F.lines[1].pair, 7);
  photo.setPair(my.photos, 0, 1, 0);
  photo.match(my.photos);
  assert.ok(!F.lines[1].pair && !S.lines[1].pair);
  photo.setPair(my.photos, 0, 2, 7);
  assert.strictEqual(S.lines[1].pair, 2);
});

test('jedno zdjęcie wystarcza, a rady zależne od kąta każą sprawdzić go na żywo', () => {
  ['okulant', 'szesciolatek', 'grusza10', 'sliwa3'].forEach((id) => {
    const { my } = rebuild(id, 1);
    my.photos = [shoot(Sad.generate(id, 1), 0), null];
    photo.match(my.photos);
    const m = photo.build(my), cuts = Sad.ideal(m);
    assert.ok(m.branches.length > 5 && m.branches.some((b) => Math.abs(b.pts[b.pts.length - 1].z) > 15), id);
    Sad.judge(m, cuts).items.forEach((i) => assert.strictEqual(i.verdict, 'good', i.title));
    let life = Sad.lifeStart('photo', 1, m);
    for (let i = 0; i < 4; i++) life = Sad.lifeStep(life, i ? [] : cuts);
    assert.ok(Number.isFinite(life.me.total));
  });
  const one = (...lines) => { const my = hand(lines, []); my.photos[1] = null; return only(my); };
  const side = line(2, 0, 300, 260, 420, 220), steep = one(line(1, 0, 300, 280, 340, 170), side, line(3, 0, 300, 200, 200, 170), line(4, 0, 300, 230, 180, 200), line(5, 0, 300, 160, 390, 130));
  assert.deepStrictEqual(steep.branches[1].tag, { type: 'steep', check: true });
  assert.ok(Sad.advise(steep, Sad.ideal(steep), []).list[0].parts[0][0] === 'Zanim zetniesz');
  // krótka i pozornie stroma pewnie celuje w aparat
  const short = one(line(1, 0, 300, 280, 312, 245), side);
  assert.ok(!short.branches[1].tag);
  assert.deepStrictEqual(short.unsure, [{ b: 1, type: 'steep' }]);
});

test('ustawianie kąta i wychylenia: gałąź słucha suwaków, a odgałęzienia idą za nią', () => {
  const my = { species: 'jablon', age: 6, height: 420, turn: 1 }, ph = photo.blank(my);
  my.photos = [ph, null];
  const l = photo.draw(ph, [{ x: 455, y: 500 }, { x: 560, y: 460 }, { x: 650, y: 430 }], null), kid = photo.draw(ph, [{ x: 560, y: 462 }, { x: 565, y: 400 }, { x: 570, y: 350 }], null);
  l.depth = kid.depth = 0;
  const size = () => Math.hypot(l.pts.at(-1).x - l.pts[0].x, l.pts.at(-1).y - l.pts[0].y), before = size(), joint = photo.nearest(l.pts, kid.pts[0]).f;
  for (const a of [20, 60, 90, 140]) {
    photo.setAngle(ph, l.id, a);
    assert.ok(Math.abs(photo.angleOf(ph, l.id) - a) <= 1 && Math.abs(size() - before) < 1, String(a));
    const n = photo.nearest(l.pts, kid.pts[0]);
    assert.ok(n.d < 0.5 && Math.abs(n.f - joint) < 0.02);
    assert.ok(Math.abs(photo.realAngle(photo.build(my), photo.build(my).branches[1]) - a) <= 1);
  }
  photo.setAngle(ph, l.id, 20);
  assert.strictEqual(photo.build(my).branches[1].tag.type, 'steep');
  assert.ok(!photo.build(my).branches[1].tag.check);
  // wychylona mocno do przodu przestaje być stroma i celuje w patrzącego
  l.depth = 60;
  const b = photo.build(my).branches[1];
  assert.ok(!b.tag && b.pts.at(-1).z > 50 && photo.realAngle(photo.build(my), b) > 55);
});

test('uchwyty: koniec obraca, środek wygina, nasada przenosi na inną gałąź, ale nie na własne odgałęzienie', () => {
  const my = { species: 'jablon', age: 6, height: 420 }, ph = photo.blank(my);
  const a = photo.draw(ph, [{ x: 450, y: 600 }, { x: 550, y: 570 }, { x: 650, y: 540 }], null), b = photo.draw(ph, [{ x: 450, y: 400 }, { x: 350, y: 380 }, { x: 250, y: 360 }], null);
  const kid = photo.draw(ph, [{ x: 350, y: 381 }, { x: 345, y: 340 }, { x: 340, y: 300 }], null), end = (l) => l.pts[l.pts.length - 1];
  photo.move(ph, a.id, 'tip', { x: 600, y: 400 });
  assert.ok(Math.hypot(end(a).x - 600, end(a).y - 400) < 0.01);
  photo.move(ph, a.id, 'mid', { x: 560, y: 520 });
  assert.ok(photo.nearest(a.pts, { x: 560, y: 520 }).d < 3 && Math.hypot(end(a).x - 600, end(a).y - 400) < 0.01);
  assert.ok(a.pts.every((p, i) => !i || p.x > a.pts[i - 1].x - 1), 'bez haczyka przy pniu');
  photo.move(ph, b.id, 'base', kid.pts[2]);
  assert.notStrictEqual(b.parent, kid.id);
  photo.move(ph, b.id, 'base', { x: 598, y: 402 });
  assert.strictEqual(b.parent, a.id);
  assert.ok(photo.nearest(b.pts, kid.pts[0]).d < 0.5);
  my.photos = [ph, null];
  assert.strictEqual(photo.build(my).branches.length, 4);
});
