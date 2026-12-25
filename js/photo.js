/* Własne drzewo ze zdjęć: szukanie gałęzi na zdjęciu, łączenie dwóch ujęć (co 90 stopni) w drzewo 3D
   i rozpoznawanie kłopotów z samego kształtu. Bez DOM-u, więc da się to testować w Node.

   Zdjęcie: { w, h, base: {x, y}, top: {x, y}, lines: [linia] }, wszystko w pikselach.
   Linia:   { id, parent, pts, r, r1, pair, alone, flag, at, depth }, depth = wychylenie ze zdjęcia w stopniach
            (dodatnie do patrzącego, brak = nie wiadomo); linia o id 0 to pień, pts[0] leży na osi rodzica. */
(function () {
  const Sad = globalThis.Sad;
  const { T, Tree, norm, pointAt, dirAt, radiusAt } = Sad;
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

  /* ---------- łamane 2D ---------- */
  function lengths(pts) {
    const l = [0];
    for (let i = 1; i < pts.length; i++) l.push(l[i - 1] + dist(pts[i - 1], pts[i]));
    return l;
  }
  function at(pts, f) {
    const l = lengths(pts), s = clamp(f, 0, 1) * l[l.length - 1];
    let i = 1;
    while (i < pts.length - 1 && l[i] < s) i++;
    const k = (s - l[i - 1]) / (l[i] - l[i - 1] || 1), a = pts[i - 1], b = pts[i];
    return { x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k };
  }
  /* Najbliższe miejsce na łamanej: { d: odległość, f: ułamek długości }. */
  function nearest(pts, p) {
    const l = lengths(pts), all = l[l.length - 1] || 1;
    let best = { d: Infinity, f: 0 };
    for (let i = 1; i < pts.length; i++) {
      const a = pts[i - 1], b = pts[i], dx = b.x - a.x, dy = b.y - a.y;
      const k = clamp(((p.x - a.x) * dx + (p.y - a.y) * dy) / (dx * dx + dy * dy || 1), 0, 1);
      const d = Math.hypot(p.x - a.x - dx * k, p.y - a.y - dy * k);
      if (d < best.d) best = { d, f: (l[i - 1] + (l[i] - l[i - 1]) * k) / all };
    }
    return best;
  }
  const resample = (pts, n) => Array.from({ length: n + 1 }, (x, i) => at(pts, i / n));
  function smooth(pts, r) {
    return pts.map((p, i) => {
      const k = Math.min(r, i, pts.length - 1 - i);
      let x = 0, y = 0;
      for (let j = i - k; j <= i + k; j++) { x += pts[j].x; y += pts[j].y; }
      return { x: x / (2 * k + 1), y: y / (2 * k + 1) };
    });
  }
  const tall = (ph) => Math.max(1, ph.base.y - ph.top.y);

  /* ---------- drewno a tło ---------- */
  /* Kora jest ciemna w kanale niebieskim także w słońcu, a niebo i chmury są w nim jasne. */
  function wood(ph, rgba, sens) {
    const { w, h, base } = ph, H = tall(ph);
    const x0 = Math.max(0, Math.floor(base.x - H * 1.1)), x1 = Math.min(w, Math.ceil(base.x + H * 1.1)), y1 = Math.min(h, Math.ceil(base.y));
    const v = new Float32Array(w * h), hist = new Array(256).fill(0);
    let count = 0;
    for (let y = 0; y < y1; y++) for (let x = x0; x < x1; x++) {
      const i = y * w + x, g = 0.7 * rgba[i * 4 + 2] + 0.3 * rgba[i * 4 + 1];
      v[i] = g; hist[g | 0]++; count++;
    }
    // próg Otsu i średnia jasność obu grup
    let sum = 0, best = -1, dark = 0, light = 255, n = 0, s = 0;
    hist.forEach((c, i) => (sum += c * i));
    for (let i = 0; i < 255; i++) {
      n += hist[i]; s += hist[i] * i;
      if (!n || n === count) continue;
      const a = s / n, b = (sum - s) / (count - n), q = n * (count - n) * (a - b) * (a - b);
      if (q > best) { best = q; dark = a; light = b; }
    }
    // średnia z otoczenia wyłapuje cienkie gałązki, które przy ogólnym progu giną w niebie
    const W = w + 1, int = new Float64Array(W * (y1 + 1));
    for (let y = 0; y < y1; y++) { let row = 0; for (let x = 0; x < w; x++) { row += v[y * w + x]; int[(y + 1) * W + x + 1] = int[y * W + x + 1] + row; } }
    const R = Math.max(6, Math.round(H * 0.03)), gap = light - dark;
    const main = dark + gap * (0.5 + 0.2 * sens), step = gap * (0.2 - 0.12 * sens), cap = dark + gap * (0.85 + 0.1 * sens);
    const mask = new Uint8Array(w * h);
    let on = 0;
    for (let y = 0; y < y1; y++) for (let x = x0; x < x1; x++) {
      // tuż nad ziemią liczy się tylko pień: trawa i linia gruntu to nie gałęzie
      if (y > base.y - H * 0.045 && Math.abs(x - base.x) > H * 0.05) continue;
      const i = y * w + x, a = Math.max(x0, x - R), b = Math.min(x1, x + R + 1), c = Math.max(0, y - R), d = Math.min(y1, y + R + 1);
      const mean = (int[d * W + b] - int[c * W + b] - int[d * W + a] + int[c * W + a]) / ((b - a) * (d - c));
      if (v[i] < main || (v[i] < mean - step && v[i] < cap)) { mask[i] = 1; on++; }
    }
    return { mask, share: on / count, contrast: gap };
  }
  /* Odległość do najbliższego piksela o wartości `to` (metryka 3-4). */
  function distance(mask, w, h, to) {
    const d = new Float32Array(w * h), a = 1, b = 4 / 3;
    for (let i = 0; i < d.length; i++) d[i] = mask[i] === to ? 0 : 1e6;
    const min = (i, j, c) => { if (d[j] + c < d[i]) d[i] = d[j] + c; };
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = y * w + x;
      if (x) min(i, i - 1, a);
      if (y) { min(i, i - w, a); if (x) min(i, i - w - 1, b); if (x < w - 1) min(i, i - w + 1, b); }
    }
    for (let y = h - 1; y >= 0; y--) for (let x = w - 1; x >= 0; x--) {
      const i = y * w + x;
      if (x < w - 1) min(i, i + 1, a);
      if (y < h - 1) { min(i, i + w, a); if (x) min(i, i + w - 1, b); if (x < w - 1) min(i, i + w + 1, b); }
    }
    return d;
  }
  /* Najtańsze drogi od nasady pnia. Środkiem gałęzi idzie się tanio, przez małe przerwy drogo. */
  function flood(thick, near, w, h, start) {
    const N = w * h, cost = new Float32Array(N).fill(Infinity), from = new Int32Array(N).fill(-1), len = new Float32Array(N);
    const heap = [], key = [];
    const push = (i, k) => {
      let n = heap.length; heap.push(i); key.push(k);
      while (n) { const p = (n - 1) >> 1; if (key[p] <= k) break; heap[n] = heap[p]; key[n] = key[p]; n = p; }
      heap[n] = i; key[n] = k;
    };
    const pop = () => {
      const i = heap[0], k = key[0], li = heap.pop(), lk = key.pop(), m = heap.length;
      if (m) {
        let n = 0;
        for (;;) { let c = 2 * n + 1; if (c >= m) break; if (c + 1 < m && key[c + 1] < key[c]) c++; if (key[c] >= lk) break; heap[n] = heap[c]; key[n] = key[c]; n = c; }
        heap[n] = li; key[n] = lk;
      }
      return [i, k];
    };
    cost[start] = 0; push(start, 0);
    while (heap.length) {
      const [i, k] = pop();
      if (k > cost[i]) continue;
      const x = i % w, y = (i / w) | 0;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        const X = x + dx, Y = y + dy;
        if ((!dx && !dy) || X < 0 || Y < 0 || X >= w || Y >= h) continue;
        const j = Y * w + X;
        if (near[j] > 2.4) continue;
        const l = dx && dy ? Math.SQRT2 : 1, c = Math.fround(k + l * (thick[j] ? 1 + 6 / thick[j] : 16));
        if (c < cost[j]) { cost[j] = c; from[j] = i; len[j] = len[i] + l; push(j, c); }
      }
    }
    return { from, len, cost };
  }

  /* ---------- gałęzie na zdjęciu ---------- */
  const MOST = 45; // więcej linii na jednym zdjęciu nikt nie sprawdzi
  function detect(ph, rgba, sens) {
    const { w, h } = ph, H = tall(ph), { mask, share, contrast } = wood(ph, rgba, sens || 0);
    const thick = distance(mask, w, h, 0), near = distance(mask, w, h, 1);
    const P = (i) => ({ x: i % w, y: (i / w) | 0 });
    const find = (p, ok) => {
      const R = Math.round(H * 0.06); let best = -1, bd = Infinity;
      for (let y = Math.max(0, Math.round(p.y) - R); y <= Math.min(h - 1, p.y + R); y++) for (let x = Math.max(0, Math.round(p.x) - R); x <= Math.min(w - 1, p.x + R); x++) {
        const i = y * w + x, d = Math.hypot(x - p.x, y - p.y);
        if (mask[i] && d < bd && ok(i)) { bd = d; best = i; }
      }
      return best;
    };
    const straight = () => ({ id: 0, parent: -1, pts: resample([ph.base, ph.top], 12), r: H * 0.012, r1: H * 0.002 });
    const start = find(ph.base, () => true);
    const fail = { lines: [straight()], share, contrast, poor: true, thick };
    if (start < 0 || contrast < 18) return fail;
    const { from, len, cost } = flood(thick, near, w, h, start);
    const end = find(ph.top, (i) => cost[i] < Infinity);
    if (end < 0 || len[end] < H * 0.5) return fail;

    const owner = new Int32Array(w * h).fill(-1), covered = new Uint8Array(w * h), raw = [];
    const stamp = (path) => path.forEach((i) => {
      const r = thick[i] * 1.35 + Math.max(2.5, H * 0.009), p = P(i), q = Math.ceil(r);
      for (let y = Math.max(0, p.y - q); y <= Math.min(h - 1, p.y + q); y++) for (let x = Math.max(0, p.x - q); x <= Math.min(w - 1, p.x + q); x++) if (Math.hypot(x - p.x, y - p.y) <= r) covered[y * w + x] = 1;
    });
    const walk = (i) => { const path = []; while (i >= 0 && owner[i] < 0) { path.push(i); i = from[i]; } return { path: path.reverse(), join: i }; };
    const take = (path, parent, join) => {
      const id = raw.length;
      raw.push({ id, parent, join, path, depth: parent < 0 ? 0 : raw[parent].depth + 1 });
      path.forEach((i) => (owner[i] = id));
      stamp(path);
    };
    take(walk(end).path, -1, -1);
    const order = [];
    for (let i = 0; i < cost.length; i++) if (mask[i] && cost[i] < Infinity && !covered[i]) order.push(i);
    order.sort((a, b) => len[b] - len[a]);
    const shortest = Math.max(9, H * 0.05);
    for (const i of order) {
      if (covered[i] || raw.length > MOST) continue;
      const { path, join } = walk(i), parent = owner[join];
      // długość liczy się od brzegu rodzica, nie od jego osi
      const free = path.filter((j) => Math.hypot(P(j).x - P(join).x, P(j).y - P(join).y) > thick[join] + 1);
      if (free.length < shortest || raw[parent].depth > 2) { stamp(path); continue; }
      take(path, parent, join);
    }

    const lines = raw.map((l) => {
      const all = smooth(l.path.map(P), Math.max(2, Math.round(H * 0.008))), n = all.length;
      let k = 0; // tu kończy się rodzic: grubość mierzymy dopiero dalej
      const wide = (a, b) => { const m = n - k, s = l.path.slice(k + Math.floor(m * a), k + Math.max(Math.floor(m * a) + 1, Math.ceil(m * b))).map((j) => thick[j]).sort((x, y) => x - y); return Math.max(0.5, s[s.length >> 1] - 0.4); };
      let pts = all;
      if (l.parent >= 0) {
        // przy pniu droga skręca wzdłuż jego osi: ten kawałek odcinamy i przedłużamy gałąź po prostej
        const host = raw[l.parent].path.map(P), R = thick[l.join];
        while (k < n - 4 && Math.min(...host.map((q) => dist(q, all[k]))) < R + 1) k++;
        pts = all.slice(k);
        const a = pts[0], b = pts[Math.min(pts.length - 1, Math.max(4, Math.round(H * 0.035)))], d = dist(a, b) || 1;
        const ux = (a.x - b.x) / d, uy = (a.y - b.y) / d;
        let join = { d: Infinity };
        for (let s = 0; s < R * 5 + 6; s++) {
          const q = { x: a.x + ux * s, y: a.y + uy * s }, m = Math.min(...host.map((z) => dist(z, q)));
          if (m < join.d - 0.2) join = { d: m, q };
          if (m < 1.2) break;
        }
        pts = [at(host, nearest(host, join.q || a).f)].concat(pts);
      }
      return { id: l.id, parent: l.parent, pts, r: wide(l.parent < 0 ? 0.04 : 0.12, 0.4), r1: wide(0.75, 1), auto: true };
    });
    joinCrossings(lines, H);
    const kept = lines.filter((l) => !l.gone);
    kept.forEach((l) => (l.pts = resample(l.pts, l.id ? clamp(Math.round(lengths(l.pts).pop() / (H * 0.045)), 3, 12) : 24)));
    return { lines: kept, share, contrast, poor: share > 0.4 || kept.length < 3, thick };
  }
  /* Gdy gałęzie się mijają, dalsza połowa jednej trafia do drugiej. Poznajemy to po tym, że w miejscu
     przyczepu kończy się inna gałąź, a obie części leżą na jednej prostej. */
  function joinCrossings(lines, H) {
    const dir = (a, b) => { const d = dist(a, b) || 1; return { x: (b.x - a.x) / d, y: (b.y - a.y) / d }; };
    lines.forEach((c) => {
      if (c.parent <= 0 || c.gone) return;
      const X = c.pts[0], go = dir(X, at(c.pts, 0.4)), hostR = lines[c.parent].r;
      const part = lines.filter((a) => a.id && !a.gone && a !== c && a.id !== c.parent && a.parent !== c.id).map((a) => {
        const tip = a.pts[a.pts.length - 1], d = dist(tip, X), t = dir(at(a.pts, 0.5), tip);
        return { a, d, cos: t.x * go.x + t.y * go.y };
      }).filter((m) => m.d < hostR + H * 0.03 && m.cos > 0.9).sort((p, q) => p.d - q.d)[0];
      if (!part) return;
      part.a.pts = part.a.pts.concat(c.pts.slice(1)); part.a.r1 = c.r1;
      lines.forEach((x) => { if (x.parent === c.id) x.parent = part.a.id; });
      c.gone = true;
    });
  }

  /* ---------- edycja linii ---------- */
  /* Dorysowana linia: zaczyna się na najbliższej istniejącej gałęzi, grubość bierze ze zdjęcia. */
  function draw(ph, pts, thick) {
    const H = tall(ph), all = lengths(pts).pop();
    if (all < H * 0.03) return null;
    const host = ph.lines.map((l) => Object.assign({ l }, nearest(l.pts, pts[0]))).sort((a, b) => (a.d - a.l.r) - (b.d - b.l.r))[0];
    if (host.d > H * 0.12 + host.l.r) return null;
    const joint = at(host.l.pts, host.f), hostR = host.l.r + (host.l.r1 - host.l.r) * host.f;
    let line = resample(smooth(pts, 2), clamp(Math.round(all / (H * 0.045)), 3, 12));
    if (dist(joint, line[0]) > 1) line = resample([joint].concat(line), line.length - 1); else line[0] = joint;
    let r = hostR * 0.45;
    if (thick) {
      const seen = line.slice(1, 1 + Math.ceil(line.length / 2)).map((p) => thick[Math.round(p.y) * ph.w + Math.round(p.x)] || 0).sort((a, b) => a - b);
      const m = seen[seen.length >> 1];
      if (m > 0.8 && m < hostR) r = m;
    }
    const l = { id: 1 + Math.max(...ph.lines.map((x) => x.id)), parent: host.l.id, pts: line, r, r1: Math.max(0.5, r * 0.4), auto: false };
    ph.lines.push(l);
    return l;
  }
  /* Zmiana kształtu gałęzi: odgałęzienia zostają w swoich miejscach i obracają się razem z nią. */
  function reshape(ph, l, pts, turn) {
    const kids = ph.lines.filter((c) => c.parent === l.id).map((c) => ({ c, f: nearest(l.pts, c.pts[0]).f }));
    l.pts = pts; l.auto = false;
    kids.forEach(({ c, f }) => {
      const to = at(pts, f), from = c.pts[0], cos = Math.cos(turn), sin = Math.sin(turn);
      reshape(ph, c, c.pts.map((p) => { const x = p.x - from.x, y = p.y - from.y; return { x: to.x + x * cos - y * sin, y: to.y + x * sin + y * cos }; }), turn);
    });
  }
  const family = (ph, id) => ph.lines.filter((l) => l.parent === id).reduce((a, l) => a.concat(family(ph, l.id)), [id]);
  /* Przeciąganie uchwytu: 'tip' obraca i wydłuża, 'mid' wygina, 'base' przesuwa miejsce wyrastania. */
  function move(ph, id, part, to) {
    const l = ph.lines.find((x) => x.id === id), a = l.pts[0], b = l.pts[l.pts.length - 1];
    if (part === 'tip') {
      const old = dist(a, b) || 1, size = dist(a, to);
      if (size < tall(ph) * 0.02) return;
      const turn = Math.atan2(to.y - a.y, to.x - a.x) - Math.atan2(b.y - a.y, b.x - a.x), k = size / old, cos = Math.cos(turn) * k, sin = Math.sin(turn) * k;
      reshape(ph, l, l.pts.map((p) => ({ x: a.x + (p.x - a.x) * cos - (p.y - a.y) * sin, y: a.y + (p.x - a.x) * sin + (p.y - a.y) * cos })), turn);
    } else if (part === 'mid') {
      const m = at(l.pts, 0.5), s = lengths(l.pts), all = s[s.length - 1] || 1;
      reshape(ph, l, l.pts.map((p, i) => { const w = Math.sin((Math.PI * s[i]) / all); return { x: p.x + (to.x - m.x) * w, y: p.y + (to.y - m.y) * w }; }), 0);
    } else {
      const own = family(ph, id), host = ph.lines.filter((x) => !own.includes(x.id)).map((x) => Object.assign({ x }, nearest(x.pts, to))).sort((p, q) => (p.d - p.x.r) - (q.d - q.x.r))[0];
      const s = at(host.x.pts, host.f);
      l.parent = host.x.id;
      reshape(ph, l, l.pts.map((p) => ({ x: p.x + s.x - a.x, y: p.y + s.y - a.y })), 0);
    }
  }
  /* Kąt między gałęzią a jej rodzicem, tak jak widać go na zdjęciu: 0 = równolegle, 90 = prostopadle. */
  function heading(ph, l) {
    const host = ph.lines.find((x) => x.id === l.parent), f = nearest(host.pts, l.pts[0]).f, u = at(host.pts, Math.max(0, f - 0.04)), v = at(host.pts, Math.min(1, f + 0.04)), b = l.pts[l.pts.length - 1];
    const d = Math.atan2(b.y - l.pts[0].y, b.x - l.pts[0].x) - Math.atan2(v.y - u.y, v.x - u.x);
    return Math.atan2(Math.sin(d), Math.cos(d)); // znak mówi, po której stronie rodzica
  }
  const angleOf = (ph, id) => Math.round((Math.abs(heading(ph, ph.lines.find((l) => l.id === id))) * 180) / Math.PI);
  function setAngle(ph, id, deg) {
    const l = ph.lines.find((x) => x.id === id), now = heading(ph, l), turn = (now < 0 ? -1 : 1) * (deg * Math.PI) / 180 - now, a = l.pts[0], b = l.pts[l.pts.length - 1];
    const x = b.x - a.x, y = b.y - a.y, cos = Math.cos(turn), sin = Math.sin(turn);
    move(ph, id, 'tip', { x: a.x + x * cos - y * sin, y: a.y + x * sin + y * cos });
  }
  function remove(ph, id, other) {
    if (!id) return;
    ph.lines.filter((l) => l.parent === id).forEach((l) => remove(ph, l.id, other));
    ph.lines = ph.lines.filter((l) => l.id !== id);
    if (other) other.lines.forEach((l) => { if (l.pair === id) l.pair = null; });
  }

  /* ---------- łączenie dwóch zdjęć ---------- */
  /* Ta sama gałąź na obu zdjęciach zaczyna się i kończy na tej samej wysokości. */
  function match(photos) {
    if (!photos[1]) return;
    const [A, B] = photos, H = photos.map(tall);
    const look = (ph, k) => ph.lines.filter((l) => l.id && !l.pair && !l.alone).map((l) => {
      const y = (p) => (ph.base.y - p.y) / H[k];
      return { l, y0: y(l.pts[0]), y1: y(l.pts[l.pts.length - 1]), r: l.r / H[k], main: l.parent === 0 };
    });
    const a = look(A, 0), b = look(B, 1), all = [];
    a.forEach((p) => b.forEach((q) => {
      const d0 = Math.abs(p.y0 - q.y0), d1 = Math.abs(p.y1 - q.y1);
      if (d0 < 0.07 && d1 < 0.12) all.push({ p, q, cost: d0 + d1 + 0.05 * Math.abs(Math.log(p.r / q.r)) + (p.main === q.main ? 0 : 0.05) });
    }));
    all.sort((x, y) => x.cost - y.cost);
    all.forEach((m) => {
      if (m.p.l.pair || m.q.l.pair) return;
      // dwa podobne kandydaty: para jest zgadywana i trzeba o tym powiedzieć
      const rival = all.some((o) => o !== m && (o.p === m.p || o.q === m.q) && !(o.p.l.pair || o.q.l.pair) && o.cost < m.cost + 0.025);
      m.p.l.pair = m.q.l.id; m.q.l.pair = m.p.l.id;
      m.p.l.guess = m.q.l.guess = rival;
    });
  }
  function setPair(photos, side, id, other) {
    const mine = photos[side].lines.find((l) => l.id === id), them = photos[1 - side].lines;
    const free = (l) => { if (l) { l.pair = null; l.alone = true; l.guess = false; } };
    free(them.find((l) => l.id === mine.pair)); free(mine);
    const next = them.find((l) => l.id === other);
    if (!next) return;
    free(photos[side].lines.find((l) => l.id === next.pair));
    mine.pair = next.id; next.pair = mine.id; mine.alone = next.alone = false;
  }

  /* ---------- drzewo 3D ---------- */
  const SICK = { jablon: 'canker', grusza: 'blight', sliwa: 'gum' };
  /* my: { species, age, height (cm), turn: 1 albo -1, photos: [przód, bok albo null] }
     Bez zdjęcia z boku głębia jest umowna: gałęzie odchylamy na przemian do przodu i do tyłu,
     żeby korona nie była płaska, ale kąty oceniamy tylko z tego, co widać. */
  function build(my, seed) {
    const [F, S] = my.photos, kF = my.height / tall(F), kS = S ? my.height / tall(S) : 0, t = new Tree('photo', seed || 1);
    const line = (ph, id) => ph.lines.find((l) => l.id === id);
    const flat = (ph, k, sign) => (p) => ({ a: (p.x - ph.base.x) * k * sign, y: (ph.base.y - p.y) * k });
    const front = flat(F, kF, 1), side = S && flat(S, kS, my.turn || 1);
    let lean = 1;
    const made = new Map(), unsure = [];

    const put = (parent, s0, pts, o) => {
      const b = t.add(parent, s0, { len: 10, r: o.r, r1: o.r1, kind: o.kind, age: o.age, az: 0, dir: { x: 0, y: 1, z: 0 }, wobble: 0, n: pts.length - 1 });
      // odcinki muszą być równe, bo miejsca na gałęzi liczy się po długości
      const l = [0];
      for (let i = 1; i < pts.length; i++) l.push(l[i - 1] + Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y, pts[i].z - pts[i - 1].z));
      const all = l[l.length - 1], n = b.pts.length - 1;
      b.pts = Array.from({ length: n + 1 }, (x, j) => {
        const s = (all * j) / n;
        let i = 1;
        while (i < pts.length - 1 && l[i] < s) i++;
        const k = (s - l[i - 1]) / (l[i] - l[i - 1] || 1), a = pts[i - 1], c = pts[i];
        return { x: a.x + (c.x - a.x) * k, y: a.y + (c.y - a.y) * k, z: a.z + (c.z - a.z) * k };
      });
      b.len = all;
      const tip = b.pts[n], foot = b.pts[0];
      b.az = Math.atan2(tip.z - foot.z, tip.x - foot.x);
      return b;
    };
    const mix = (f, s, n) => Array.from({ length: n + 1 }, (x, i) => {
      const p = f && front(at(f.pts, i / n)), q = s && side(at(s.pts, i / n));
      return { x: p ? p.a : 0, y: p && q ? (p.y + q.y) / 2 : (p || q).y, z: q ? q.a : 0 };
    });
    const mean = (f, s, k) => (f && s ? (f[k] * kF + s[k] * kS) / 2 : f ? f[k] * kF : s[k] * kS);
    const age = (r) => clamp(r < 0.45 ? 1 : Math.round(1 + r * 3), 1, my.age);

    const f0 = line(F, 0), s0 = S && line(S, 0), axis = mix(f0, s0, 32), foot = axis[0];
    const trunkR = Math.max(0.7, mean(f0, s0, 'r'));
    t.top = put(null, 0, axis.map((p) => ({ x: p.x - foot.x, y: p.y - foot.y, z: p.z - foot.z })), { r: trunkR * 1.12, r1: clamp(mean(f0, s0, 'r1'), 0.3, 1), kind: 'trunk', age: my.age });
    made.set('f0', t.top); made.set('s0', t.top);

    const branch = (ph, l) => {
      const key = (ph === F ? 'f' : 's') + l.id;
      if (made.has(key)) return made.get(key);
      const twin = l.pair ? line(ph === F ? S : F, l.pair) : null;
      // o rodzicu decyduje przód, a gdy gałąź widać tylko z boku, to bok
      if (twin && ph === S) return branch(F, twin);
      const f = ph === F ? l : null, s = ph === S ? l : twin;
      const up = line(ph, l.parent) || line(ph, 0), parent = branch(ph, up);
      // wychylenie ustawione ręcznie zastępuje drugie zdjęcie
      const set = !twin && l.depth != null, out = set ? Math.tan((clamp(l.depth, -75, 75) * Math.PI) / 180) * lengths(l.pts).pop() * (ph === F ? kF : kS) : 0;
      const place = clamp(nearest(up.pts, l.pts[0]).f, 0.01, 0.97) * parent.len, joint = pointAt(parent, place);
      const pts = mix(f, s, Math.max(4, l.pts.length)), a = pts[0];
      if (set) pts.forEach((p, i) => { const o = (out * i) / (pts.length - 1); if (ph === F) p.z = o; else p.x = -(my.turn || 1) * o; });
      else if (!S) { if (parent === t.top) lean = -lean; pts.forEach((p) => (p.z = lean * 0.7 * Math.abs(p.x - a.x))); }
      const host = radiusAt(parent, place), r = clamp(mean(f, s, 'r'), 0.2, host * 0.95);
      const b = put(parent, place, pts.map((p) => ({ x: p.x - a.x + joint.x, y: p.y - a.y + joint.y, z: p.z - a.z + joint.z })),
        { r, r1: clamp(mean(f, s, 'r1'), 0.12, Math.min(0.35, r)), kind: 'limb', age: age(r) });
      if (b.age === 1 && !ph.lines.some((x) => x.parent === l.id)) b.kind = 'shoot';
      b.src = { front: f ? f.id : null, side: s ? s.id : null };
      b.guess = !!twin && !!l.guess; b.set = set;
      const said = l.flag ? l : twin && twin.flag ? twin : null;
      if (said) { b.flag = said.flag; b.spot = said.at == null ? 0.4 : said.at; }
      made.set(key, b);
      return b;
    };
    F.lines.forEach((l) => l.id && branch(F, l));
    if (S) S.lines.forEach((l) => l.id && branch(S, l));

    t.photo = true;
    t.species = Sad.SPECIES.find((s) => s.id === my.species);
    t.stock = Sad.stockOf(my.species, my.stock);
    t.single = !S; t.drawn = !!F.blank;
    t.branches.forEach((b) => diagnose(t, b, my, unsure));
    if (my.age === 1) {
      const high = Math.max(0, ...t.branches.filter((b) => b.parent === 0).map((b) => b.s0));
      if (high && t.top.len > high + 45) t.top.tag = { type: 'leader', zone: [high + 27, Math.min(t.top.len, high + 72)], ideal: high + 42 };
    }
    t.finish();
    t.scenario = Object.assign(Sad.scenario(t, my.age), { name: F.blank ? 'Twoje narysowane drzewo' : 'Twoje drzewo ze zdjęć', stake: 0,
      brief: F.blank ? 'Drzewo zbudowane z Twojego rysunku. Podpowiedzi oceniają kąty, grubości i miejsca gałęzi dokładnie tak, jak je ustawiono.' : 'Drzewo odtworzone z Twoich zdjęć. Podpowiedzi opierają się tylko na tym, co na nich widać, więc każde cięcie sprawdź jeszcze na żywo.' });
    t.unsure = unsure.map((u) => ({ b: u.b.id, type: u.type }));
    return t;
  }

  /* ---------- kłopoty widoczne z kształtu ---------- */
  const flatAngle = (d, e) => (Math.acos(clamp(d.x * e.x + d.y * e.y + d.z * e.z, -1, 1)) * 180) / Math.PI;
  function diagnose(t, b, my, unsure) {
    if (b.parent < 0) return;
    const thick = Sad.life(my.species, my.stock).thick, p = t.branches[b.parent], tip = b.pts[b.pts.length - 1], foot = b.pts[0];
    const seen = (d) => (t.single && !b.set ? norm({ x: d.x, y: d.y, z: 0 }) : d);
    const head = pointAt(b, b.len * 0.45), go = seen(norm({ x: head.x - foot.x, y: head.y - foot.y, z: head.z - foot.z }));
    const angle = flatAngle(go, seen(dirAt(p, b.s0))), lean = flatAngle(go, { x: 0, y: 1, z: 0 });
    // z jednego zdjęcia gałąź celująca w aparat wygląda na stromą, więc kątom ufamy dopiero przy pewnej parze
    // na jednym zdjęciu gałąź celująca w aparat jest też wyraźnie krótsza od sąsiednich: takiej nie ufamy
    const long = () => {
      const size = (x) => { const q = x.pts[x.pts.length - 1]; return Math.hypot(q.x - x.pts[0].x, q.y - x.pts[0].y); };
      if (b.parent) return size(b) > 35;
      const l = t.branches.filter((x) => x.parent === 0 && x !== b && Math.abs(x.s0 - b.s0) < my.height * 0.25).map(size).sort((x, y) => x - y);
      return size(b) > (l.length ? 0.7 * l[l.length >> 1] : 35);
    };
    // linia zlepiona z dwóch mijających się pędów jest załamana, a prawdziwy wilk prosty na całej długości
    const plumb = () => [0, 0.5].every((f) => {
      const u = pointAt(b, b.len * f), v = pointAt(b, b.len * (f + 0.5));
      return flatAngle(seen(norm({ x: v.x - u.x, y: v.y - u.y, z: v.z - u.z })), { x: 0, y: 1, z: 0 }) < 18;
    });
    const sure = b.set || b.src.front != null && b.src.side != null && !b.guess;
    const tag = (type) => (b.tag = { type }), doubt = (type) => unsure.push({ b, type }), claim = (type) => (sure ? tag(type) : t.single && long() ? (b.tag = { type, check: true }) : doubt(type));
    const near = () => {
      let best = null;
      t.branches.forEach((o) => {
        if (o === b || o.parent < 0 || o.id === b.parent || o.parent === b.id) return;
        for (let i = 2; i <= 10; i++) for (let j = 1; j <= 10; j++) {
          const u = pointAt(b, (b.len * i) / 10), v = pointAt(o, (o.len * j) / 10), d = Math.hypot(u.x - v.x, u.y - v.y, t.single && !b.set ? 0 : u.z - v.z);
          if (!best || d < best.d) best = { d, o, s: (o.len * j) / 10 };
        }
      });
      return best;
    };

    if (b.flag === 'ok') return;
    if (b.flag === 'dead') { t.subtree(b).forEach((x) => { x.dead = true; x.tag = null; }); return void tag('dead'); }
    if (b.dead) return;
    if (b.flag === 'sick' || b.flag === 'broken') return void (b.tag = { type: b.flag === 'broken' ? 'broken' : SICK[my.species], site: clamp(b.spot, 0.12, 0.95) * b.len });
    if (b.flag === 'cross') { const o = near(); if (o) { b.tag = { type: 'cross', partner: o.o.id, touch: o.s }; return; } }
    if (b.flag === 'water' || b.flag === 'sucker') return void tag(b.flag);

    if (b.parent === 0) {
      const f = b.s0 / p.len, host = radiusAt(p, b.s0);
      if (b.s0 < 15 && lean < 55) return void tag('sucker');
      if (b.s0 < 45) return void tag('low');
      if (angle < 28 && f > 0.6 && tip.y > t.top.pts[t.top.pts.length - 1].y - my.height * 0.18) return void claim('competitor');
      if (f > thick[0] && my.age > 3 && b.r0 > host * (thick[1] + 0.04) && b.r0 > 1 && b.len > my.height * 0.12) return void (b.guess ? doubt : tag)('thick');
      if (angle < (my.species === 'grusza' ? 27 : 32)) return void claim('steep');
    } else {
      const hostLean = flatAngle(seen(dirAt(p, b.s0)), { x: 0, y: 1, z: 0 });
      if (lean < 20 && plumb() && hostLean > 35 && b.len > 35 && b.r0 < 1.6) return void claim('water');
      const out = Math.hypot(foot.x, foot.z);
      if (out > 40 && Math.hypot(tip.x, tip.z) < out * 0.55 && b.len > 30) return void (sure ? tag : doubt)('inward');
    }
    // zwisający koniec: tylko gdy jest młodsze odgałęzienie, na które można skrócić
    if (b.len > 70 && my.age > 7 && dirAt(b, b.len * 0.95).y < -0.45) {
      const rep = b.kids.map((k) => t.branches[k]).filter((k) => k.s0 > b.len * 0.2 && k.s0 < b.len * 0.7 && k.len > 20 && !k.tag && k.pts[k.pts.length - 1].y > k.pts[0].y && k.r0 >= radiusAt(b, k.s0) * 0.35)[0];
      if (rep) { b.tag = { type: 'droop', rep: rep.id }; return; }
    }
    if (sure) { const o = near(); if (o && o.d < 7 && o.o.id < b.id) doubt('cross'); }
  }

  /* Czego ze zdjęć nie da się rozstrzygnąć: teksty do pokazania przy drzewie. */
  function checks(tree) {
    const out = [], name = (b) => (b.src.front != null ? b.src.front : 'B' + b.src.side);
    // te same numery, które widać na zdjęciach w edytorze
    const n = (...types) => tree.unsure.filter((u) => types.includes(u.type)).map((u) => name(tree.branches[u.b])).join(', ');
    if (tree.single && !tree.drawn) out.push(T('Jedno zdjęcie nie pokazuje głębi, więc w modelu jest ona umowna. Gałęzie rosnące do Ciebie i od Ciebie obejrzyj z boku.'));
    const steep = n('steep', 'competitor', 'water', 'inward');
    if (steep) out.push(T('Gałęzie, które mogą rosnąć za stromo albo do środka: nr {0}. Widać je pewnie tylko na jednym zdjęciu, więc kąt oceń na żywo.', steep));
    if (n('thick')) out.push(T('Gałęzie, które mogą być za grube w górze korony: nr {0}. Porównaj je z przewodnikiem.', n('thick')));
    if (n('cross')) out.push(T('Gałęzie, które mogą ocierać się o sąsiednie: nr {0}. Na zdjęciach mogą się tylko mijać.', n('cross')));
    out.push(T('Martwe drewno, choroby i zaschnięte owoce poznasz tylko z bliska. Martwe i chore gałęzie zaznacz w edytorze, żeby trafiły do podpowiedzi.'));
    return out;
  }

  /* Prawdziwy kąt między gałęzią a rodzicem w modelu 3D, w stopniach. */
  function realAngle(tree, b) {
    const a = b.pts[0], z = b.pts[b.pts.length - 1];
    return Math.round(flatAngle(norm({ x: z.x - a.x, y: z.y - a.y, z: z.z - a.z }), dirAt(tree.branches[b.parent], b.s0)));
  }
  /* Puste płótno z samym pniem, do rysowania bez zdjęcia. */
  function blank(my) {
    const ph = { w: 900, h: 1000, blank: true, base: { x: 450, y: 920 }, top: { x: 450, y: 80 }, lines: [] }, k = 840 / my.height;
    ph.lines.push({ id: 0, parent: -1, pts: resample([ph.base, ph.top], 24), r: (Sad.curve(Sad.life(my.species, my.stock).trunk, my.age) * k) / 1.12, r1: 0.4 * k });
    return ph;
  }

  Sad.photo = { move, setAngle, angleOf, realAngle, blank, detect, draw, remove, match, setPair, build, checks, at, nearest, tall };
})();
