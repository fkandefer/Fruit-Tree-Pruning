/* Rysowanie sadu i drzewa na canvasie: szkielet 3D rzutowany prostopadle, obracany wokół pnia. */
(function () {
  const Sad = globalThis.Sad;
  const { radiusAt, pointAt, add3, BUD, budAt, budDir } = Sad;
  const TAU = Math.PI * 2;

  const COL = {
    sky: '#c3cfd0', far: '#9fafa8', mid: '#84968a', grass: '#8c9660', grassDark: '#7a8551', soil: '#7d6a50',
    good: '#2f7d4a', soso: '#c98a12', bad: '#c23a26', cut: '#d8361f', stay: '#2a6fb0', wood: '#ecd3a2',
  };
  const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const SKY = hex(COL.sky);
  /* Dalsze gałęzie lekko giną w mgle: to daje poczucie głębi. */
  const fog = (rgb, f) => `rgb(${rgb.map((c, i) => Math.round(c + (SKY[i] - c) * f)).join(',')})`;

  /* Kora: [ciemny, podstawowy, światło] dla przyrostów, młodych gałęzi i starego drewna. */
  const BARK = {
    grusza: [[[66, 52, 30], [116, 92, 54], [156, 132, 88]], [[54, 46, 38], [94, 80, 66], [130, 115, 98]], [[42, 37, 33], [80, 72, 64], [114, 105, 95]]],
    sliwa: [[[66, 30, 40], [112, 58, 68], [152, 98, 104]], [[50, 36, 40], [88, 66, 70], [126, 102, 104]], [[38, 32, 36], [72, 62, 66], [108, 96, 99]]],
    leszczyna: [[[88, 66, 42], [146, 114, 76], [184, 154, 114]], [[76, 60, 44], [130, 106, 80], [168, 145, 116]], [[62, 56, 48], [108, 99, 86], [146, 136, 121]]],
  };
  function bark(b, sp) {
    if (b.burnt) return [[26, 20, 18], [48, 38, 34], [78, 64, 56]];
    if (b.dead) return [[104, 99, 92], [158, 152, 142], [190, 185, 175]];
    if (b.tag && b.tag.type === 'sucker') return [[62, 62, 34], [112, 112, 62], [147, 146, 92]];
    if (BARK[sp] && !b.dead) return BARK[sp][b.age === 1 || b.kind === 'shoot' ? 0 : b.age <= (sp === 'leszczyna' ? 7 : 4) ? 1 : 2];
    if (b.kind === 'shoot' || b.age === 1) return [[74, 38, 30], [128, 70, 54], [168, 108, 86]];
    if (b.age <= 4) return [[62, 44, 34], [110, 82, 62], [146, 116, 91]];
    return [[52, 42, 34], [98, 82, 67], [134, 117, 98]];
  }

  /* Sadownik dla skali: stopy w (x, y), k = piksele na centymetr. */
  const PERSON = 175;
  function person(g, x, y, k) {
    const at = (cx, cy) => [x + cx * k, y - cy * k];
    const limb = (color, wide, ...pts) => { g.strokeStyle = color; g.lineWidth = wide * k; g.beginPath(); pts.forEach((p, i) => (i ? g.lineTo(...at(...p)) : g.moveTo(...at(...p)))); g.stroke(); };
    const oval = (color, cx, cy, rx, ry) => { g.fillStyle = color; g.beginPath(); g.ellipse(...at(cx, cy), rx * k, ry * k, 0, 0, TAU); g.fill(); };
    g.save(); g.lineCap = g.lineJoin = 'round';
    oval('#00000026', 0, 0, 30, 4);
    limb('#3d3a30', 13, [-7, 82], [-9, 44], [-10, 7]); limb('#3d3a30', 13, [7, 82], [9, 44], [10, 7]);
    limb('#4a3226', 9, [-10, 5], [-15, 5]); limb('#4a3226', 9, [10, 5], [15, 5]);
    // jedna ręka na biodrze, druga opuszczona
    limb('#48697f', 9, [-16, 134], [-29, 112], [-17, 94]); limb('#48697f', 9, [16, 134], [23, 112], [24, 94]);
    oval('#d6a57e', 24, 87, 5, 6);
    limb('#4f7389', 30, [0, 130], [0, 92]);
    limb('#d6a57e', 9, [0, 146], [0, 152]);
    oval('#d6a57e', 0, 158, 10, 12);
    oval('#c9a552', 0, 164, 21, 4); oval('#d8b765', 0, 168, 11, 7);
    g.restore();
  }

  const rnd = (n) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
  /* Owoc: kolor, połysk i promień w cm. */
  const FRUIT = { jablon: ['#b8331f', '#e2745a', 3.7], grusza: ['#b9a53a', '#e0d27c', 3.8], sliwa: ['#4b3a78', '#8a7ab8', 2], leszczyna: ['#8a5a2b', '#c4935a', 1.6] };
  function fruit(g, sp, x, y, r) {
    const [dark, shine] = FRUIT[sp], pear = sp === 'grusza';
    g.fillStyle = dark; g.beginPath(); g.ellipse(x, y, r * (pear ? 0.8 : 1), r * (pear ? 1.2 : 1), 0, 0, TAU); g.fill();
    g.fillStyle = shine; g.beginPath(); g.arc(x - r * 0.3, y - r * 0.3, r * 0.3, 0, TAU); g.fill();
  }

  /* Skrzynka na zbiory: szerokość i wysokość w cm oraz ile kg owoców danego gatunku się w niej mieści. */
  const CRATE = { w: 50, h: 28, kg: { jablon: 15, grusza: 15, sliwa: 10, leszczyna: 5 } };
  /* Na ile skrzynek rozkłada się plon; ostatnia bywa niepełna. Bez plonu stoi jedna pusta. */
  function fills(sp, kg) {
    const all = kg / CRATE.kg[sp], out = [];
    for (let left = all; left > 0.005; left--) out.push(Math.min(1, left));
    return out.length ? out : [0];
  }
  function crate(g, sp, x, y, k, fill, seed) {
    const w = CRATE.w * k, h = CRATE.h * k, r = FRUIT[sp][2] * k, plank = (px, py, pw, ph, c) => { g.fillStyle = c; g.fillRect(px, py, pw, ph); };
    plank(x - w / 2, y - h, w, h, '#4a3320');
    if (fill > 0) {
      // pełna skrzynka jest z lekką górką; niżej owoce widać między deskami
      const cols = Math.floor((w - 4 * k) / (r * 1.9)), rows = Math.max(1, Math.round((h * fill) / (r * 1.7)));
      for (let i = 0; i < rows + (fill > 0.95 ? 1 : 0); i++) for (let j = 0; j < cols; j++) {
        const heap = i >= rows;
        if (heap && (j < cols * 0.15 || j >= cols * 0.85)) continue;
        const n = seed * 97 + i * 31 + j;
        fruit(g, sp, x + (j - (cols - 1) / 2) * r * 1.9 + (rnd(n) - 0.5) * r * 0.5, y - 2 * k - r - i * r * 1.7 + (rnd(n + 0.5) - 0.5) * r * 0.5, r);
      }
    }
    // pod dolną deską zostaje szpara, żeby było widać też resztkę na dnie
    [0.99, 0.69, 0.39].forEach((f) => { plank(x - w / 2, y - h * f, w, h * 0.14, '#b98d56'); plank(x - w / 2, y - h * (f - 0.12), w, h * 0.03, '#8c6538'); });
    plank(x - w / 2, y - h * 0.05, w, h * 0.05, '#8c6538');
    [-1, 1].forEach((s) => plank(x + s * (w / 2 - 2 * k) - 2 * k, y - h, 4 * k, h, '#9c7343'));
  }

  class View {
    constructor(canvas) {
      this.canvas = canvas;
      this.g = canvas.getContext('2d');
      this.yaw = 0.4;
      this.reset();
    }
    reset() { this.zoom = 1; this.px = 0; this.py = 0; }
    setTree(tree) {
      this.tree = tree;
      this.reach = 40;
      tree.branches.forEach((b) => b.pts.forEach((p) => { this.reach = Math.max(this.reach, Math.hypot(p.x, p.z)); }));
      this.reset();
    }
    resize() {
      const r = this.canvas.getBoundingClientRect(), d = Math.min(2, globalThis.devicePixelRatio || 1);
      this.w = r.width; this.h = r.height; this.d = d;
      this.canvas.width = Math.round(r.width * d); this.canvas.height = Math.round(r.height * d);
    }
    /* inset: miejsce zajęte przez panele { t, r, b, l } */
    layout(inset) {
      this.inset = inset = inset || this.inset || { t: 0, r: 0, b: 0, l: 0 };
      const w = Math.max(80, this.w - inset.l - inset.r), h = Math.max(80, this.h - inset.t - inset.b);
      const base = Math.min((h * 0.86) / Math.max(PERSON + 10, this.tree.height), (w * 0.94) / (this.reach * 2));
      this.k = base * this.zoom;
      // w bok najdalej tak, by na środku znalazł się koniec najdłuższej gałęzi
      const grow = this.k - base, side = this.reach * this.k;
      this.px = Math.max(-side, Math.min(side, this.px));
      this.py = Math.max(0, Math.min(this.tree.height * grow, this.py));
      this.cx = inset.l + w / 2 + this.px;
      this.gy = inset.t + h * 0.93 + this.py;
    }
    project(p) {
      const c = Math.cos(this.yaw), s = Math.sin(this.yaw);
      return { x: this.cx + (p.x * c + p.z * s) * this.k, y: this.gy - p.y * this.k, d: p.z * c - p.x * s };
    }
    /* W pionie zoom podąża za kursorem, w poziomie pień trzyma się środka. */
    zoomAt(y, f, free) {
      const z = Math.max(1, Math.min(9, this.zoom * f));
      f = z / this.zoom;
      this.zoom = z;
      this.px *= f;
      this.py += (this.gy - y) * (f - 1);
      if (z === 1 && !free) this.reset();
      this.layout();
    }

    background(plain) {
      const { g, w, h } = this;
      const hz = plain ? h * 0.66 : this.gy - 26 - 34 * Math.min(2, this.zoom);
      g.fillStyle = COL.sky; g.fillRect(0, 0, w, h);
      const off = (this.yaw / TAU) * 1600;
      const ridge = (col, y, amp, sp, f) => {
        g.fillStyle = col; g.beginPath(); g.moveTo(0, h);
        for (let x = 0; x <= w + 12; x += 12) {
          const u = ((x + off * sp) / 1600) * TAU;
          g.lineTo(x, y - amp * (0.5 + 0.3 * Math.sin(u * f) + 0.2 * Math.sin(u * f * 2 + 1.7)));
        }
        g.lineTo(w, h); g.fill();
      };
      ridge('#b3c1bf', hz, 74, 1, 1);
      ridge(COL.far, hz, 34, 1, 3);
      // odległe rzędy sadu
      g.strokeStyle = COL.mid; g.lineCap = 'round';
      for (let row = 0; row < 2; row++) {
        const step = 40 + row * 40, H = 24 + row * 22, yy = hz + 3 + row * 9;
        g.lineWidth = 1.2 + row * 0.8;
        const m = ((off * (row + 1)) % step + step) % step;
        g.beginPath();
        for (let x = -m; x < w + step; x += step) {
          g.moveTo(x, yy); g.lineTo(x, yy - H);
          for (let j = 0; j < 4; j++) {
            const y = yy - H * (0.32 + j * 0.17), l = H * (0.42 - j * 0.08);
            g.moveTo(x - l, y - l * 0.45); g.lineTo(x, y); g.lineTo(x + l, y - l * 0.4);
          }
        }
        g.stroke();
      }
      const spring = this.tree ? this.tree.species.spring : this.spring;
      g.fillStyle = spring ? '#7f9f56' : COL.grass; g.fillRect(0, hz + 2, w, h);
      g.fillStyle = spring ? '#6c8c48' : COL.grassDark;
      for (let i = 0; i < 90; i++) {
        const q = (i * 0.61803) % 1, y = hz + 8 + q * q * (h - hz), sp = 1 + q * 2;
        const x = ((((i * 197.3 - off * sp) % (w + 60)) + w + 60) % (w + 60)) - 30;
        g.fillRect(x, y, 8 + q * 22, 1 + q * 1.5);
      }
    }
    /* Zaraz za koroną, a gdy brakuje miejsca, przy brzegu widoku. Nie obraca się z drzewem. */
    personX() {
      const half = (this.w - this.inset.l - this.inset.r) / 2 / (this.k / this.zoom);
      return Math.max(45, Math.min(this.reach + 40, half - 32));
    }
    ground() {
      const { g } = this;
      const r = Math.max(26, this.reach * 0.55) * this.k;
      g.fillStyle = COL.soil;
      g.beginPath(); g.ellipse(this.cx, this.gy, r, Math.max(5, r * 0.09), 0, 0, TAU); g.fill();
      const stake = this.tree.scenario.stake;
      if (stake) {
        // palik
        const a = this.project({ x: -7, y: 0, z: -6 }), b = this.project({ x: -7, y: stake, z: -6 });
        g.lineCap = 'butt'; g.lineWidth = 4.5 * this.k; g.strokeStyle = '#a58a5f';
        g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(b.x, b.y); g.stroke();
      }
      const x = this.cx + this.personX() * this.k;
      person(g, x, this.gy, this.k);
      if (this.label && PERSON * this.k > 80) {
        g.font = '600 12px system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'bottom'; g.fillStyle = '#23281f';
        g.fillText(PERSON + ' cm', x, this.gy - (PERSON + 4) * this.k);
      }
    }

    /* Zbiory z zeszłego lata w skrzynkach po drugiej stronie drzewa niż sadownik. lines: podpis nad skrzynkami. */
    crates(kg, lines) {
      const { g, k } = this, sp = this.tree.species.id, list = fills(sp, kg), step = CRATE.w + 3;
      const half = (this.w - this.inset.l - this.inset.r) / 2 / (k / this.zoom);
      const cols = Math.min(list.length, Math.max(1, Math.min(list.length > 12 ? 5 : 3, Math.floor((half - 14) / step)))), wide = cols * step;
      const mid = Math.max(wide / 2 + 14, Math.min(this.reach + 20 + wide / 2, half - wide / 2)), x0 = this.cx - mid * k;
      g.fillStyle = '#00000026'; g.beginPath(); g.ellipse(x0, this.gy, (wide / 2 + 5) * k, 4 * k, 0, 0, TAU); g.fill();
      list.forEach((f, i) => {
        const row = Math.floor(i / cols), inRow = Math.min(cols, list.length - row * cols);
        crate(g, sp, x0 + ((i % cols) - (inRow - 1) / 2) * step * k, this.gy - row * CRATE.h * k, k, f, i + 1);
      });
      const font = (i) => (g.font = `${i ? 500 : 700} 12px system-ui, sans-serif`);
      const w = Math.max(...lines.map((t, i) => { font(i); return g.measureText(t).width; })) + 14, h = lines.length * 15 + 8;
      const x = Math.max(w / 2 + 4, x0), y = this.gy - (Math.ceil(list.length / cols) * CRATE.h + 8) * k - h;
      g.fillStyle = '#f1ead6e6'; g.fillRect(x - w / 2, y, w, h);
      g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#23281f';
      lines.forEach((t, i) => { font(i); g.fillText(t, x, y + 12 + i * 15); });
    }

    /* Kopczyk ziemi zasłaniający dół pnia. */
    mound() {
      if (this.tree.isBush) return;
      const { g } = this, r = Math.max(5, this.tree.branches[0].r0 * 2.1 * this.k), y = this.gy;
      g.fillStyle = COL.soil; g.beginPath();
      g.moveTo(this.cx - r, y); g.quadraticCurveTo(this.cx, y - r * 0.5, this.cx + r, y);
      g.quadraticCurveTo(this.cx, y + r * 1.1, this.cx - r, y); g.fill();
    }

    /* Odcinek gałęzi od s0 do s1 jako lista rzutowanych punktów z promieniem. */
    path(b, s0, s1) {
      const n = b.pts.length - 1, out = [];
      const put = (s) => { const p = this.project(pointAt(b, s)); p.r = radiusAt(b, s) * this.k; p.s = s; out.push(p); };
      put(s0);
      for (let i = 1; i < n; i++) { const s = (i / n) * b.len; if (s > s0 + 0.01 && s < s1 - 0.01) put(s); }
      put(Math.min(s1, b.len));
      return out;
    }
    line(pts, style, wf, min, dx, dy) {
      const { g } = this;
      g.strokeStyle = style;
      for (let i = 1; i < pts.length; i++) {
        const a = pts[i - 1], b = pts[i];
        g.lineWidth = Math.max(min, (a.r + b.r) * wf);
        g.beginPath(); g.moveTo(a.x + dx * a.r, a.y + dy * a.r); g.lineTo(b.x + dx * b.r, b.y + dy * b.r); g.stroke();
      }
    }
    branch(b, s0, s1) {
      if (b.parent < 0 && this.tree.isBush) return;
      const { g, k } = this;
      const pts = this.path(b, s0, s1);
      const depth = pts.reduce((a, p) => a + p.d, 0) / pts.length / this.reach;
      const f = Math.max(0, Math.min(0.42, 0.16 - depth * 0.26));
      const [dark, base, light] = bark(b, this.tree.species.id);
      g.lineCap = 'round';
      this.line(pts, fog(dark, f), 1, 1.1, 0, 0);
      const thick = b.r0 * k;
      if (thick > 1.1) {
        this.line(pts, fog(base, f), 0.74, 0.7, -0.12, -0.12);
        if (thick > 2) this.line(pts, fog(light, f), 0.26, 0.5, -0.38, -0.26);
      }
      if (thick > 7 && b.kind !== 'shoot') {
        // spękania kory
        g.strokeStyle = fog(dark, f); g.lineWidth = Math.max(0.6, 0.18 * k); g.globalAlpha = 0.5; g.beginPath();
        for (let s = Math.max(s0, 3), i = 0; s < s1; s += 5.5, i++) {
          const r = radiusAt(b, s); if (r * k < 5) break;
          const p = this.project(pointAt(b, s)), q = this.project(pointAt(b, Math.min(b.len, s + 4)));
          const o = (((i * 0.618 + b.shape) % 1) - 0.5) * 1.3 * r * k;
          const L = Math.hypot(q.x - p.x, q.y - p.y) || 1, nx = -(q.y - p.y) / L, ny = (q.x - p.x) / L;
          g.moveTo(p.x + nx * o, p.y + ny * o); g.lineTo(q.x + nx * o * 0.8, q.y + ny * o * 0.8);
        }
        g.stroke(); g.globalAlpha = 1;
      }
      // zaschnięty kawałek nad pąkiem, z którego ruszył wzrost
      (b.scars || []).forEach((c) => {
        if (c.s > s1) return;
        const a = this.project(pointAt(b, c.s)), e = this.project(add3(pointAt(b, c.s), c.d, Math.max(c.l, 0.8)));
        g.lineCap = 'butt'; g.strokeStyle = fog([120, 112, 98], f); g.lineWidth = Math.max(1.2, 2 * c.r * k); g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(e.x, e.y); g.stroke();
      });
      this.buds(b, s0, s1, f);
      const t = b.tag;
      if (t && t.type === 'canker' && t.site >= s0 && t.site <= s1) this.canker(b, t.site, f);
      if (t && t.type === 'gum' && t.site >= s0 && t.site <= s1) this.gum(b, t.site);
      if (t && t.type === 'blight' && t.site < s1) this.line(this.path(b, Math.max(s0, t.site), s1), '#231a17', 1.02, 1.2, 0, 0);
      if (b.burnt && b.kind === 'shoot' || (t && t.type === 'blight' && s1 >= b.len)) this.scorched(b, s1);
      if (t && t.type === 'mummy' && s1 >= b.len) {
        const p = pts[pts.length - 1], r = Math.max(2.5, 2.6 * k);
        g.fillStyle = '#3b241c'; g.beginPath(); g.ellipse(p.x, p.y + r * 0.8, r * 0.85, r, 0.2, 0, TAU); g.fill();
        g.fillStyle = '#7a5442';
        [[-0.3, 0.5], [0.25, 0.9], [-0.1, 1.2]].forEach(([x, y]) => { g.beginPath(); g.arc(p.x + x * r, p.y + y * r, r * 0.16, 0, TAU); g.fill(); });
      }
      if (t && t.type === 'broken' && t.site > s0 && t.site < s1) {
        const p = this.project(pointAt(b, t.site)), r = Math.max(2, radiusAt(b, t.site) * k * 1.5);
        g.fillStyle = COL.wood; g.beginPath();
        g.moveTo(p.x - r, p.y + r * 0.4); g.lineTo(p.x - r * 0.5, p.y - r * 1.3); g.lineTo(p.x, p.y - r * 0.3);
        g.lineTo(p.x + r * 0.6, p.y - r * 1.5); g.lineTo(p.x + r, p.y + r * 0.4); g.fill();
      }
    }
    gum(b, s) {
      const { g, k } = this, r = Math.max(2.2, radiusAt(b, s) * k * 0.9);
      [[-2.5, 0.75], [0, 1.15], [2, 0.65]].forEach(([d, m]) => {
        const p = this.project(pointAt(b, s + d)), y = p.y + radiusAt(b, s) * k * 0.7;
        g.fillStyle = '#8a4208'; g.beginPath(); g.ellipse(p.x, y + r * m * 0.5, r * m * 0.8, r * m * 1.15, 0, 0, TAU); g.fill();
        g.fillStyle = '#e08a1e'; g.beginPath(); g.ellipse(p.x, y + r * m * 0.45, r * m * 0.58, r * m * 0.9, 0, 0, TAU); g.fill();
        g.fillStyle = '#ffd98a'; g.beginPath(); g.arc(p.x - r * m * 0.2, y + r * m * 0.1, r * m * 0.2, 0, TAU); g.fill();
      });
    }
    /* Zaschnięte, czarne liście wiszące na porażonych końcówkach. */
    scorched(b, s1) {
      const { g, k } = this, L = Math.max(4, 5 * k);
      g.fillStyle = '#2b1c16';
      [0.7, 0.85, 1].forEach((f, i) => {
        if (b.len * f > s1) return;
        const p = this.project(pointAt(b, b.len * f)), o = (i % 2 ? 1 : -1) * L * 0.3;
        g.beginPath(); g.moveTo(p.x, p.y);
        g.quadraticCurveTo(p.x + o + L * 0.35, p.y + L * 0.5, p.x + o, p.y + L);
        g.quadraticCurveTo(p.x + o - L * 0.3, p.y + L * 0.5, p.x, p.y); g.fill();
      });
    }
    buds(b, s0, s1, f) {
      if (b.dead || b.burnt) return;
      const { g, k } = this, sp = this.tree.species.id;
      if (sp === 'leszczyna' && b.kind === 'spur') {
        // kotki
        if (s1 < b.len) return;
        const p = this.project(b.pts[b.pts.length - 1]), n = 2 + (b.shape > 0.5);
        g.lineCap = 'round'; g.strokeStyle = fog([196, 172, 78], f); g.lineWidth = Math.max(1.3, 0.62 * k);
        g.beginPath();
        for (let i = 0; i < n; i++) { const x = p.x + (i - (n - 1) / 2) * 1.1 * k; g.moveTo(x, p.y); g.lineTo(x + 0.3 * k, p.y + (4 + ((i + b.shape) % 1) * 2) * k); }
        g.stroke();
        return;
      }
      const mite = b.tag && b.tag.type === 'bigbud' || (b.parent >= 0 && this.tree.branches[b.parent].tag && this.tree.branches[b.parent].tag.type === 'bigbud');
      if (mite) {
        for (let s = b.kind === 'shoot' ? 6 : 14, i = 0; s < s1; s += 8, i++) {
          const p = this.project(pointAt(b, s)), r = Math.max(2, 1.15 * k), x = p.x + (i % 2 ? 1 : -1) * r * 0.7;
          g.fillStyle = fog([112, 84, 46], f); g.beginPath(); g.arc(x, p.y - r * 0.5, r, 0, TAU); g.fill();
          g.fillStyle = fog([176, 164, 98], f); g.beginPath(); g.arc(x - r * 0.15, p.y - r * 0.65, r * 0.68, 0, TAU); g.fill();
        }
        return;
      }
      if (sp === 'sliwa' && b.kind === 'spur' && !b.tag) {
        if (s1 < b.len) return;
        const p = this.project(b.pts[b.pts.length - 1]), r = Math.max(1.3, 0.62 * k);
        [[-1, 0], [0.9, -0.5], [0, -1.3]].forEach(([x, y]) => {
          g.fillStyle = fog([246, 243, 232], f * 0.6); g.beginPath(); g.arc(p.x + x * r, p.y + y * r, r, 0, TAU); g.fill();
        });
        g.fillStyle = fog([122, 146, 82], f); g.beginPath(); g.arc(p.x, p.y, r * 0.7, 0, TAU); g.fill();
        return;
      }
      if (b.kind === 'spur') {
        if (b.tag || s1 < b.len) return;
        const p = this.project(b.pts[b.pts.length - 1]), r = Math.max(1.3, 0.62 * k);
        g.fillStyle = fog([150, 104, 84], f); g.beginPath(); g.arc(p.x, p.y, r, 0, TAU); g.fill();
        if (k > 2.5) { g.fillStyle = fog([205, 176, 152], f); g.beginPath(); g.arc(p.x - r * 0.3, p.y - r * 0.3, r * 0.4, 0, TAU); g.fill(); }
      } else if ((b.kind === 'shoot' || b.age === 1) && k > 1.6) {
        g.fillStyle = fog([92, 48, 38], f);
        for (let i = 0, s = BUD.first; s < s1; s += BUD.gap, i++) {
          if (s < s0) continue;
          const p = this.project(add3(pointAt(b, s), budAt(this.tree, b, i).u, radiusAt(b, s) + 0.15));
          g.beginPath(); g.arc(p.x, p.y, Math.max(0.8, 0.3 * k), 0, TAU); g.fill();
        }
      }
    }
    canker(b, s, f) {
      const { g, k } = this;
      const p = this.project(pointAt(b, s)), q = this.project(pointAt(b, s + 3)), r = Math.max(3, radiusAt(b, s) * k * 1.7);
      g.save(); g.translate(p.x, p.y); g.rotate(Math.atan2(q.y - p.y, q.x - p.x));
      const e = (rx, ry, c) => { g.fillStyle = c; g.beginPath(); g.ellipse(0, 0, rx, ry, 0, 0, TAU); g.fill(); };
      e(r * 1.9, r, fog([134, 98, 74], f)); e(r * 1.45, r * 0.7, fog([92, 32, 22], f)); e(r * 0.8, r * 0.34, '#24100c');
      g.restore();
    }
    wound(b, s) {
      const { g } = this;
      const p = this.project(pointAt(b, s)), q = this.project(pointAt(b, Math.max(0, s - 2)));
      const r = Math.max(1.8, radiusAt(b, s) * this.k * 1.05);
      g.save(); g.translate(p.x, p.y); g.rotate(Math.atan2(p.y - q.y, p.x - q.x));
      g.fillStyle = '#6b4a2c'; g.beginPath(); g.ellipse(0, 0, r * 0.62, r, 0, 0, TAU); g.fill();
      g.fillStyle = COL.wood; g.beginPath(); g.ellipse(0, 0, r * 0.46, r * 0.8, 0, 0, TAU); g.fill();
      g.restore();
    }

    order() {
      const c = Math.cos(this.yaw), s = Math.sin(this.yaw);
      return this.tree.branches.map((b) => {
        const m = b.pts[b.pts.length >> 1];
        return { b, z: b.parent < 0 ? 0 : m.z * c - m.x * s };
      }).sort((a, b) => a.z - b.z);
    }
    drawTree(keep, cuts) {
      const at = new Map((cuts || []).map((c) => [c.b, c.s]));
      this.order().forEach(({ b }) => {
        const k = keep ? keep[b.id] : b.len + 1;
        if (k <= 0) return;
        // po cięciu przy obrączce zostaje sam pierścień, bez udawanego czopa
        const p = this.tree.branches[b.parent];
        const flush = p && !this.tree.isBush && k <= b.collar + 0.5;
        this.branch(b, flush ? Math.min(k * 0.8, radiusAt(p, b.s0) * 0.85) : 0, Math.min(k, b.len));
        if (k < b.len && at.has(b.id)) this.wound(b, k);
      });
      this.mound();
    }
    /* Koniec lata: liście na cienkich gałązkach i owoce. count = ile naprawdę jest na drzewie. */
    summer(count) {
      const { g, k, tree } = this, sp = tree.species.id, sites = [];
      const L = Math.max(2.2, (sp === 'leszczyna' ? 5 : 3.6) * k);
      const greens = [[72, 104, 52], [92, 126, 60], [112, 146, 74]];
      let left = 5000;
      tree.branches.forEach((b) => {
        if (b.dead || b.burnt || b.parent < 0) return;
        const gap = b.kind === 'spur' ? b.len : 9;
        for (let s = b.kind === 'spur' ? b.len : 5, i = 0; s <= b.len && left > 0; s += gap, i++) {
          if (radiusAt(b, s) > 1.3) continue;
          left--;
          const p = this.project(pointAt(b, s)), h = rnd(b.id * 13.7 + i);
          const f = Math.max(0, Math.min(0.4, 0.14 - (p.d / this.reach) * 0.24));
          g.fillStyle = fog(greens[Math.floor(h * 3)], f);
          g.beginPath(); g.ellipse(p.x + (h - 0.5) * L * 2.4, p.y + (rnd(h * 99) - 0.4) * L * 1.8, L, L * 0.55, h * 6.28, 0, TAU); g.fill();
          const t = b.tag && b.tag.type;
          if ((b.kind === 'spur' || (sp === 'leszczyna' && s > b.len * 0.5)) && !t) sites.push({ h: rnd(b.id * 3.1 + i * 7), p, f });
        }
      });
      const r = Math.max(2, FRUIT[sp][2] * k);
      sites.sort((a, b) => a.h - b.h);
      const n = Math.min(count, 420);
      for (let i = 0; i < n && sites.length; i++) {
        const q = sites[i % sites.length];
        fruit(g, sp, q.p.x + (rnd(i + q.h) - 0.5) * r * 2.4, q.p.y + r * (0.8 + rnd(i * 2.3)), r);
      }
    }
    /* Wszystko, co odpada przy danym cięciu, jednym kolorem. */
    overlay(cut, keepNow, style, alpha) {
      const { g } = this;
      const k = Sad.keep(this.tree, [cut]);
      g.save(); g.globalAlpha = alpha; g.lineCap = 'round';
      this.tree.branches.forEach((b) => {
        const lim = keepNow ? Math.min(keepNow[b.id], b.len) : b.len;
        if (k[b.id] >= lim) return;
        this.line(this.path(b, k[b.id], lim), style, 1, 1.4, 0, 0);
      });
      g.restore();
    }
    blade(b, s, color) {
      const { g } = this;
      const p = this.project(pointAt(b, s)), q = this.project(pointAt(b, Math.max(0, s - 2))), e = this.project(pointAt(b, s + 2));
      const L = Math.hypot(e.x - q.x, e.y - q.y) || 1, nx = -(e.y - q.y) / L, ny = (e.x - q.x) / L;
      const r = radiusAt(b, s) * this.k + 9;
      g.lineCap = 'butt';
      [['#fffaf0', 5], [color, 2.5]].forEach(([c, w]) => {
        g.strokeStyle = c; g.lineWidth = w;
        g.beginPath(); g.moveTo(p.x - nx * r, p.y - ny * r); g.lineTo(p.x + nx * r, p.y + ny * r); g.stroke();
      });
    }
    /* Strzałki po obu stronach zaznaczonego cięcia: można je przesunąć wzdłuż gałęzi. */
    grip(b, s, color) {
      const { g } = this, p = this.project(pointAt(b, s)), q = this.project(pointAt(b, Math.max(0, s - 2))), e = this.project(pointAt(b, Math.min(b.len, s + 2)));
      const L = Math.hypot(e.x - q.x, e.y - q.y) || 1, x = (e.x - q.x) / L, y = (e.y - q.y) / L;
      [1, -1].forEach((k) => {
        g.beginPath(); g.moveTo(p.x + x * k * 22, p.y + y * k * 22);
        g.lineTo(p.x + x * k * 11 - y * 8, p.y + y * k * 11 + x * 8); g.lineTo(p.x + x * k * 11 + y * 8, p.y + y * k * 11 - x * 8); g.closePath();
        g.fillStyle = color; g.fill(); g.lineWidth = 2; g.lineJoin = 'round'; g.strokeStyle = '#fffaf0'; g.stroke();
      });
    }
    /* Ostatni pąk pod cięciem i strzałka tam, dokąd pójdzie z niego nowy pęd. */
    budHint(b, bud, color) {
      const { g } = this, at = add3(pointAt(b, bud.s), bud.u, radiusAt(b, bud.s)), p = this.project(at);
      const e = this.project(add3(at, budDir(bud, 40), 1)), n = Math.hypot(e.x - p.x, e.y - p.y) || 0.01, L = Math.max(14, 46 * Math.min(1, n / this.k));
      const x = (e.x - p.x) / n, y = (e.y - p.y) / n, q = { x: p.x + x * L, y: p.y + y * L };
      g.lineCap = 'round';
      [['#fffaf0', 6], [color, 3]].forEach(([c, w]) => {
        g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(p.x, p.y); g.lineTo(q.x, q.y);
        g.moveTo(q.x - x * 8 - y * 6, q.y - y * 8 + x * 6); g.lineTo(q.x, q.y); g.lineTo(q.x - x * 8 + y * 6, q.y - y * 8 - x * 6); g.stroke();
      });
      g.beginPath(); g.arc(p.x, p.y, 5, 0, TAU); g.fillStyle = color; g.fill(); g.lineWidth = 2; g.strokeStyle = '#fffaf0'; g.stroke();
    }
    marker(p, text, color, on) {
      const { g } = this, r = on ? 15 : 11;
      g.beginPath(); g.arc(p.x, p.y, r, 0, TAU); g.fillStyle = color; g.fill();
      g.lineWidth = on ? 3 : 2; g.strokeStyle = '#fffaf0'; g.stroke();
      g.fillStyle = '#fff'; g.font = `700 ${on ? 14 : 11}px system-ui, sans-serif`;
      g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, p.x, p.y + 0.5);
    }

    /* Najbliższa widoczna gałąź pod kursorem i miejsce cięcia (z przyciąganiem). */
    pick(x, y, keep, tol) {
      let best = null;
      this.tree.branches.forEach((b) => {
        if (this.tree.isBush && (b.parent < 0 || b.kind === 'spur')) return;
        const lim = Math.min(keep[b.id], b.len);
        const lo = b.collar * 0.6;
        if (lim <= lo) return;
        const pts = this.path(b, lo, lim);
        for (let i = 1; i < pts.length; i++) {
          const a = pts[i - 1], c = pts[i], dx = c.x - a.x, dy = c.y - a.y;
          const t = Math.max(0, Math.min(1, ((x - a.x) * dx + (y - a.y) * dy) / (dx * dx + dy * dy || 1)));
          const r = a.r + (c.r - a.r) * t, d = Math.hypot(a.x + dx * t - x, a.y + dy * t - y) - r;
          if (d > tol) continue;
          const score = d > 0 ? d : -1 + r * 0.01 - (a.d / this.reach) * 0.3;
          if (!best || score < best.score) best = { score, b, s: a.s + (c.s - a.s) * t };
        }
      });
      if (!best) return null;
      return this.snap(best.b, best.s, keep, 11);
    }
    /* Przesuwa zaznaczone cięcie do punktu tej samej gałęzi najbliższego wskaźnikowi. */
    slide(cut, x, y, keep) {
      const b = this.tree.branches[cut.b], lo = b.parent < 0 ? 4 : b.collar, hi = Math.min(keep[b.id], b.len) - 0.5;
      const n = Math.max(8, Math.ceil((hi - lo) / 0.5));
      let best = cut.s, near = Infinity;
      for (let i = 0; i <= n; i++) {
        const s = lo + ((hi - lo) * i) / n, p = this.project(pointAt(b, s)), d = Math.hypot(p.x - x, p.y - y);
        if (d < near) { near = d; best = s; }
      }
      return this.snap(b, best, keep, 6) || cut;
    }
    /* Przyciąga cięcie do obrączki albo miejsca tuż za odgałęzieniem, jeśli leżą bliżej niż near pikseli. */
    snap(b, at, keep, near) {
      let s = Math.max(b.parent < 0 ? 4 : b.collar, at);
      const here = this.project(pointAt(b, s));
      const snaps = b.parent < 0 ? [] : [b.collar];
      b.kids.forEach((id) => {
        const c = this.tree.branches[id];
        if (c.kind !== 'spur' && c.len > 8 && keep[id] > c.len * 0.5) snaps.push(c.s0 + c.r0 + 0.5);
      });
      snaps.forEach((v) => {
        if (v >= Math.min(keep[b.id], b.len)) return;
        const p = this.project(pointAt(b, v)), d = Math.hypot(p.x - here.x, p.y - here.y);
        if (d < near) { near = d; s = v; }
      });
      // w pozostałych miejscach tnie się tuż nad najbliższym pąkiem
      if (!snaps.includes(s) && b.kind !== 'spur' && s - b.collar > 3) {
        const v = BUD.first + BUD.gap * Math.max(0, Math.round((s - 0.7 - BUD.first) / BUD.gap)) + 0.7;
        if (v > b.collar + 1 && v < Math.min(keep[b.id], b.len) - 0.3) s = v;
      }
      if (s >= Math.min(keep[b.id], b.len) - 0.3) return null;
      return { b: b.id, s };
    }
  }

  Object.assign(Sad, { View, COL, person, CRATE, fills });
})();
