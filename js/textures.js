/* ============================================================
   TEXTURES — superfícies, sprites e iluminação procedurais
   Estilo realista/escuro inspirado em caça a lendas.
   Tudo é gerado em canvas (nenhum asset externo necessário).
   ============================================================ */

const Tex = {
  canvases: {},
  patterns: {},
  glows: {},
  lightCanvas: null,
  lctx: null,
  grainPat: null,

  /* cor auxiliar para sombrear personagens */
  tint(hex, k, a) {
    const c = texHex(hex);
    const r = texClamp(c[0] * k, 0, 255) | 0;
    const g = texClamp(c[1] * k, 0, 255) | 0;
    const b = texClamp(c[2] * k, 0, 255) | 0;
    return a == null ? `rgb(${r},${g},${b})` : `rgba(${r},${g},${b},${a})`;
  }
};

const TEX_RAND = (() => {
  const a = new Float32Array(64 * 64);
  const r = mulberry32(1337);
  for (let i = 0; i < a.length; i++) a[i] = r();
  return a;
})();

function texRand(x, y) {
  return TEX_RAND[((y & 63) << 6) | (x & 63)];
}

function texHex(hex) {
  if (Array.isArray(hex)) return hex;
  let h = String(hex).replace('#', '');
  if (h.length === 3) h = h.split('').map(c => c + c).join('');
  const n = parseInt(h, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

const texClamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const texMix = (a, b, t) => [
  a[0] + (b[0] - a[0]) * t,
  a[1] + (b[1] - a[1]) * t,
  a[2] + (b[2] - a[2]) * t
];
const texShadeC = (c, k) => [
  texClamp(c[0] * k, 0, 255),
  texClamp(c[1] * k, 0, 255),
  texClamp(c[2] * k, 0, 255)
];
const texRgba = (c, a) =>
  `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`;
const texSmooth = t => t * t * (3 - 2 * t);

/* ruído de valor tileável (permite repetir o pattern sem emenda) */
function texField(size, cx, cy, seed, octaves) {
  const out = new Float32Array(size * size);
  let amp = 1, total = 0;
  for (let o = 0; o < octaves; o++) {
    const nx = Math.max(1, Math.round(cx * (1 << o)));
    const ny = Math.max(1, Math.round(cy * (1 << o)));
    const rng = mulberry32(seed + o * 1013);
    const grid = new Float32Array(nx * ny);
    for (let i = 0; i < grid.length; i++) grid[i] = rng();
    for (let y = 0; y < size; y++) {
      const fy = (y / size) * ny;
      const y0 = Math.floor(fy), ty = texSmooth(fy - y0), y1 = (y0 + 1) % ny;
      for (let x = 0; x < size; x++) {
        const fx = (x / size) * nx;
        const x0 = Math.floor(fx), tx = texSmooth(fx - x0), x1 = (x0 + 1) % nx;
        const v = lerp(
          lerp(grid[y0 * nx + x0], grid[y0 * nx + x1], tx),
          lerp(grid[y1 * nx + x0], grid[y1 * nx + x1], tx),
          ty
        );
        out[y * size + x] += v * amp;
      }
    }
    total += amp;
    amp *= 0.54;
  }
  for (let i = 0; i < out.length; i++) out[i] /= total;
  return out;
}

/* gera uma textura lit por relevo (heightmap -> normal fake) */
function texSurface(size, seed, cx, cy, relief, pal, after) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const g = c.getContext('2d');
  const base = texField(size, cx, cy, seed, 4);
  const det = texField(size, cx * 2 + 3, cy * 2 + 3, seed + 77, 3);
  const img = g.createImageData(size, size);
  const d = img.data;
  for (let y = 0; y < size; y++) {
    const ym = (y - 1 + size) % size, yp = (y + 1) % size;
    for (let x = 0; x < size; x++) {
      const xm = (x - 1 + size) % size, xp = (x + 1) % size;
      const i = y * size + x;
      const h = base[i], dt = det[i];
      const nx = base[y * size + xp] - base[y * size + xm];
      const ny = base[yp * size + x] - base[ym * size + x];
      const light = texClamp(0.52 - nx * relief - ny * relief * 0.9, 0, 1);
      const col = pal(h, dt, light);
      const grain = (texRand(x, y) - 0.5) * 9;
      const idx = i * 4;
      d[idx] = texClamp(col[0] + grain, 0, 255);
      d[idx + 1] = texClamp(col[1] + grain, 0, 255);
      d[idx + 2] = texClamp(col[2] + grain, 0, 255);
      d[idx + 3] = 255;
    }
  }
  g.putImageData(img, 0, 0);
  if (after) after(g, size);
  return c;
}

function texPattern(key, maker) {
  if (Tex.patterns[key]) return Tex.patterns[key];
  const cv = maker();
  const pat = ctx.createPattern(cv, 'repeat');
  Tex.patterns[key] = pat;
  return pat;
}

/* desenha um detalhe repetindo nas bordas do tile */
function texStampWrapped(size, x, y, fn) {
  for (const ox of [-size, 0, size]) {
    for (const oy of [-size, 0, size]) {
      const px = x + ox, py = y + oy;
      if (px > -24 && px < size + 24 && py > -24 && py < size + 24) fn(px, py);
    }
  }
}

/* ---------------- chão / terra ---------------- */
const TEX_GROUND = {
  forest: { lo: [14, 11, 7], base: [38, 29, 18], hi: [96, 76, 50], moss: [52, 92, 38], mossAmt: 0.72, seed: 101, relief: 4.0 },
  cave: { lo: [14, 10, 13], base: [48, 38, 40], hi: [108, 88, 82], moss: [160, 64, 38], mossAmt: 0.16, seed: 211, relief: 4.6 },
  witch: { lo: [14, 10, 19], base: [39, 30, 44], hi: [79, 61, 90], moss: [63, 49, 78], mossAmt: 0.34, seed: 307, relief: 3.8 },
  infernal: { lo: [12, 5, 4], base: [44, 23, 16], hi: [96, 48, 31], moss: [89, 54, 30], mossAmt: 0.16, seed: 401, relief: 4.2 },
  gold: { lo: [13, 11, 6], base: [46, 39, 23], hi: [109, 89, 44], moss: [85, 71, 36], mossAmt: 0.16, seed: 509, relief: 3.7 },
  mansion: { lo: [12, 8, 16], base: [40, 28, 44], hi: [88, 62, 92], moss: [62, 44, 68], mossAmt: 0.3, seed: 811, relief: 3.8 },
  hospital: { lo: [10, 12, 13], base: [36, 44, 44], hi: [88, 104, 100], moss: [58, 88, 82], mossAmt: 0.22, seed: 817, relief: 3.6 }
};

function texGroundCanvas(theme) {
  const cf = TEX_GROUND[theme] || TEX_GROUND.forest;
  const size = 256;
  const c = texSurface(size, cf.seed, 7, 7, cf.relief, (h, dt, light) => {
    let t = texClamp(h * 0.92 + dt * 0.24 - 0.06, 0, 1);
    let col = texMix(cf.lo, cf.base, texClamp(t * 1.7, 0, 1));
    col = texMix(col, cf.hi, Math.pow(t, 2.3) * 0.85);
    const m = texClamp((dt * 0.8 + h * 0.3 - 0.6) * 2.8, 0, 1) * cf.mossAmt;
    col = texMix(col, cf.moss, m);
    return texShadeC(col, 0.62 + light * 0.8);
  }, (g) => {
    const rng = mulberry32(cf.seed + 9);
    /* pedrinhas */
    for (let i = 0; i < 20; i++) {
      const x = rng() * size, y = rng() * size;
      const rx = 1.4 + rng() * 4.2, ry = 0.9 + rng() * 2.4;
      texStampWrapped(size, x, y, (px, py) => {
        g.fillStyle = 'rgba(0,0,0,0.35)';
        g.beginPath(); g.ellipse(px + 1, py + 1.5, rx, ry, 0, 0, 7); g.fill();
        const lg = g.createLinearGradient(px - rx, py - ry, px + rx, py + ry);
        lg.addColorStop(0, texRgba(cf.hi, 0.55));
        lg.addColorStop(1, texRgba(cf.lo, 0.7));
        g.fillStyle = lg;
        g.beginPath(); g.ellipse(px, py, rx, ry, 0, 0, 7); g.fill();
      });
    }
    /* raízes / fissuras */
    for (let i = 0; i < 12; i++) {
      const x = rng() * size, y = rng() * size, len = 18 + rng() * 48;
      g.strokeStyle = texRgba(cf.lo, 0.55);
      g.lineWidth = 0.8 + rng() * 1.2;
      g.beginPath();
      g.moveTo(x, y);
      g.bezierCurveTo(x + rng() * 18 - 9, y + len * 0.3, x + rng() * 22 - 11, y + len * 0.7, x + rng() * 26 - 13, y + len);
      g.stroke();
    }
    /* brilho de minério / brasa */
    if (theme === 'gold' || theme === 'infernal') {
      const col = theme === 'gold' ? 'rgba(255,214,120,0.6)' : 'rgba(255,112,44,0.55)';
      g.strokeStyle = col;
      g.lineWidth = 1;
      for (let i = 0; i < 5; i++) {
        const x = rng() * size, y = rng() * size;
        g.beginPath();
        g.moveTo(x, y);
        g.lineTo(x + rng() * 14 - 7, y + rng() * 10 - 5);
        g.stroke();
      }
    }
  });
  return c;
}

Tex.ground = theme => texPattern('ground_' + theme, () => texGroundCanvas(theme));

/* ---------------- casca / tronco ---------------- */
const TEX_BARK = {
  forest: { lo: [9, 6, 4], base: [36, 26, 17], hi: [99, 76, 48], moss: [66, 82, 44], mossAmt: 0.45, seed: 601, relief: 5.2 },
  witch: { lo: [10, 7, 13], base: [38, 29, 42], hi: [91, 74, 98], moss: [78, 60, 92], mossAmt: 0.3, seed: 607, relief: 5.0 },
  infernal: { lo: [8, 3, 2], base: [37, 19, 13], hi: [102, 52, 32], moss: [120, 60, 30], mossAmt: 0.18, seed: 613, relief: 5.4 },
  cave: { lo: [9, 12, 15], base: [34, 42, 48], hi: [84, 99, 104], moss: [48, 84, 88], mossAmt: 0.2, seed: 617, relief: 4.8 },
  gold: { lo: [11, 9, 5], base: [45, 37, 21], hi: [122, 98, 48], moss: [90, 74, 36], mossAmt: 0.14, seed: 619, relief: 4.9 },
  mansion: { lo: [10, 7, 12], base: [42, 31, 46], hi: [96, 78, 104], moss: [72, 54, 78], mossAmt: 0.26, seed: 823, relief: 4.6 }
};

function texBarkCanvas(theme) {
  const cf = TEX_BARK[theme] || TEX_BARK.forest;
  const size = 256;
  const c = texSurface(size, cf.seed, 18, 3, cf.relief, (h, dt, light) => {
    let t = texClamp(h * 1.35 - 0.2, 0, 1);
    let col = texMix(cf.lo, cf.base, texClamp(t * 1.8, 0, 1));
    col = texMix(col, cf.hi, Math.pow(t, 2.8) * 0.95);
    const m = texClamp((dt * 0.9 + h * 0.2 - 0.66) * 3.2, 0, 1) * cf.mossAmt;
    col = texMix(col, cf.moss, m);
    return texShadeC(col, 0.55 + light * 0.9);
  }, (g) => {
    const rng = mulberry32(cf.seed + 5);
    /* fissuras verticais */
    for (let i = 0; i < 14; i++) {
      const x = rng() * size;
      const y0 = rng() * 40, len = 90 + rng() * 150;
      g.strokeStyle = texRgba(cf.lo, 0.8);
      g.lineWidth = 0.8 + rng() * 2.2;
      g.beginPath();
      g.moveTo(x, y0);
      g.bezierCurveTo(x + rng() * 10 - 5, y0 + len * 0.33, x + rng() * 12 - 6, y0 + len * 0.66, x + rng() * 8 - 4, y0 + len);
      g.stroke();
      g.strokeStyle = texRgba(cf.hi, 0.18);
      g.lineWidth = 1;
      g.beginPath();
      g.moveTo(x + 1.5, y0);
      g.bezierCurveTo(x + 1.5 + rng() * 8 - 4, y0 + len * 0.35, x + 1.5 + rng() * 10 - 5, y0 + len * 0.7, x + 1.5 + rng() * 8 - 4, y0 + len);
      g.stroke();
    }
    /* nós na madeira */
    for (let i = 0; i < 4; i++) {
      const x = rng() * size, y = rng() * size, rx = 2 + rng() * 4;
      texStampWrapped(size, x, y, (px, py) => {
        g.strokeStyle = texRgba(cf.lo, 0.7);
        g.lineWidth = 1.2;
        for (let k = 0; k < 3; k++) {
          g.beginPath(); g.ellipse(px, py, rx + k * 2.2, rx * 0.55 + k * 1.4, 0, 0, 7); g.stroke();
        }
      });
    }
  });
  return c;
}

Tex.bark = theme => texPattern('bark_' + theme, () => texBarkCanvas(theme));

/* ---------------- pedra / rocha ---------------- */
const TEX_ROCK = {
  cave: { lo: [13, 7, 12], base: [52, 26, 36], hi: [116, 64, 80], vein: [255, 96, 66], seed: 701, relief: 6.0 },
  infernal: { lo: [10, 4, 3], base: [46, 25, 18], hi: [112, 58, 36], vein: [255, 112, 44], seed: 709, relief: 6.2 },
  gold: { lo: [12, 10, 5], base: [49, 41, 24], hi: [121, 99, 51], vein: [255, 214, 120], seed: 719, relief: 5.6 },
  forest: { lo: [11, 13, 9], base: [44, 50, 35], hi: [99, 112, 77], vein: [150, 190, 120], seed: 727, relief: 5.4 },
  witch: { lo: [12, 8, 16], base: [43, 33, 48], hi: [101, 82, 112], vein: [199, 155, 255], seed: 733, relief: 5.5 },
  hospital: { lo: [11, 12, 13], base: [44, 50, 52], hi: [104, 116, 116], vein: [160, 220, 220], seed: 839, relief: 5.0 }
};

function texRockCanvas(theme) {
  const key = 'rock_' + theme;
  if (Tex.canvases[key]) return Tex.canvases[key];
  const cf = TEX_ROCK[theme] || TEX_ROCK.cave;
  const size = 256;
  const c = texSurface(size, cf.seed, 6, 6, cf.relief, (h, dt, light) => {
    let t = texClamp(h * 1.1 + dt * 0.25 - 0.1, 0, 1);
    let col = texMix(cf.lo, cf.base, texClamp(t * 1.7, 0, 1));
    col = texMix(col, cf.hi, Math.pow(t, 2.6) * 0.9);
    return texShadeC(col, 0.6 + light * 0.78);
  }, (g) => {
    const rng = mulberry32(cf.seed + 3);
    /* rachaduras */
    for (let i = 0; i < 9; i++) {
      let x = rng() * size, y = rng() * size;
      g.strokeStyle = texRgba(cf.lo, 0.85);
      g.lineWidth = 0.8 + rng() * 1.6;
      g.beginPath(); g.moveTo(x, y);
      for (let s = 0; s < 4; s++) {
        x += rng() * 32 - 16;
        y += rng() * 32 - 16;
        g.lineTo(x, y);
      }
      g.stroke();
      g.strokeStyle = texRgba(cf.hi, 0.12);
      g.lineWidth = 1;
      g.beginPath(); g.moveTo(x + 1, y + 1); g.lineTo(x + rng() * 14 - 7, y + rng() * 14 - 7); g.stroke();
    }
    /* veios brilhantes */
    if (theme === 'gold' || theme === 'infernal' || theme === 'cave') {
      g.save();
      g.strokeStyle = texRgba(cf.vein, theme === 'cave' ? 0.35 : 0.55);
      g.shadowColor = texRgba(cf.vein, 0.65);
      g.shadowBlur = theme === 'cave' ? 4 : 8;
      g.lineWidth = 0.9 + rng();
      for (let i = 0; i < (theme === 'gold' ? 7 : 4); i++) {
        let x = rng() * size, y = rng() * size;
        g.beginPath(); g.moveTo(x, y);
        for (let s = 0; s < 3; s++) {
          x += rng() * 30 - 15; y += rng() * 18 - 9;
          g.lineTo(x, y);
        }
        g.stroke();
      }
      g.restore();
    }
    /* umidade */
    g.fillStyle = 'rgba(190,220,225,0.05)';
    for (let i = 0; i < 14; i++) {
      const x = rng() * size, y = rng() * size;
      g.beginPath(); g.ellipse(x, y, 1 + rng() * 5, 0.6 + rng() * 2, 0, 0, 7); g.fill();
    }
  });
  Tex.canvases[key] = c;
  return c;
}

Tex.rock = theme => texPattern('rock_' + theme, () => texRockCanvas(theme));

/* ---------------- plataformas de madeira / pedra ---------------- */
function texPlankCanvas(theme) {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 32;
  const g = c.getContext('2d');
  const rng = mulberry32(theme === 'witch' ? 813 : 809);
  const base = theme === 'witch' ? [42, 31, 49] : [56, 40, 24];
  const light = theme === 'witch' ? [111, 89, 124] : [118, 91, 55];
  const dark = theme === 'witch' ? [13, 9, 17] : [16, 11, 7];
  const planks = 4, pw = 256 / planks;
  for (let p = 0; p < planks; p++) {
    const x = p * pw;
    const tint = 0.82 + rng() * 0.36;
    const lg = g.createLinearGradient(0, 0, 0, 32);
    lg.addColorStop(0, texRgba(texShadeC(light, tint * 0.8), 1));
    lg.addColorStop(0.35, texRgba(texShadeC(base, tint), 1));
    lg.addColorStop(1, texRgba(texShadeC(dark, 1), 1));
    g.fillStyle = lg;
    g.fillRect(x, 0, pw, 32);
    /* veios */
    for (let i = 0; i < 22; i++) {
      const yy = 2 + rng() * 27;
      g.strokeStyle = texRgba(rng() > 0.5 ? dark : light, 0.12 + rng() * 0.16);
      g.lineWidth = 0.5 + rng() * 0.8;
      g.beginPath();
      g.moveTo(x + 2, yy);
      g.bezierCurveTo(x + pw * 0.3, yy + rng() * 3 - 1.5, x + pw * 0.65, yy + rng() * 3 - 1.5, x + pw - 2, yy + rng() * 2 - 1);
      g.stroke();
    }
    /* emenda */
    g.fillStyle = 'rgba(0,0,0,0.55)';
    g.fillRect(x, 0, 1.4, 32);
    g.fillStyle = texRgba(light, 0.13);
    g.fillRect(x + 1.4, 0, 1, 32);
    /* pregos */
    g.fillStyle = 'rgba(12,10,8,0.8)';
    g.beginPath(); g.arc(x + 5, 4, 1.2, 0, 7); g.fill();
    g.beginPath(); g.arc(x + pw - 5, 27, 1.2, 0, 7); g.fill();
  }
  /* topo com musgo / brilho */
  const moss = theme === 'witch' ? [75, 58, 92] : [63, 82, 42];
  const tg = g.createLinearGradient(0, 0, 0, 7);
  tg.addColorStop(0, texRgba(moss, 0.85));
  tg.addColorStop(1, texRgba(moss, 0));
  g.fillStyle = tg;
  g.fillRect(0, 0, 256, 7);
  /* sombra inferior */
  const sg = g.createLinearGradient(0, 24, 0, 32);
  sg.addColorStop(0, 'rgba(0,0,0,0)');
  sg.addColorStop(1, 'rgba(0,0,0,0.75)');
  g.fillStyle = sg;
  g.fillRect(0, 24, 256, 8);
  return c;
}

function texSlabCanvas(theme) {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 32;
  const g = c.getContext('2d');
  const rc = texRockCanvas(theme);
  g.drawImage(rc, 0, 0, 256, 44, 0, 0, 256, 32);
  const cf = TEX_ROCK[theme] || TEX_ROCK.cave;
  /* topo iluminado */
  const tg = g.createLinearGradient(0, 0, 0, 8);
  tg.addColorStop(0, texRgba(cf.hi, 0.55));
  tg.addColorStop(1, texRgba(cf.hi, 0));
  g.fillStyle = tg;
  g.fillRect(0, 0, 256, 8);
  /* musgo / limo na borda */
  if (theme === 'cave' || theme === 'forest') {
    g.fillStyle = theme === 'cave' ? 'rgba(70,140,140,0.22)' : 'rgba(80,110,60,0.3)';
    const rng = mulberry32(917);
    for (let i = 0; i < 46; i++) {
      const x = rng() * 256;
      g.beginPath(); g.ellipse(x, rng() * 3, 1 + rng() * 4, 0.6 + rng() * 1.4, 0, 0, 7); g.fill();
    }
  }
  /* sombra inferior */
  const sg = g.createLinearGradient(0, 20, 0, 32);
  sg.addColorStop(0, 'rgba(0,0,0,0)');
  sg.addColorStop(1, 'rgba(0,0,0,0.72)');
  g.fillStyle = sg;
  g.fillRect(0, 20, 256, 12);
  return c;
}

Tex.platform = theme => texPattern(
  'platform_' + theme,
  () => (theme === 'forest' || theme === 'witch') ? texPlankCanvas(theme) : texSlabCanvas(theme)
);

/* ---------------- texturas de criaturas / tecido ---------------- */
function texScalesCanvas() {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d');
  g.fillStyle = '#263b1c';
  g.fillRect(0, 0, 128, 128);
  const rng = mulberry32(1501);
  for (let y = 0; y < 128; y += 9) {
    for (let x = (y / 9 % 2) * 8; x < 128; x += 16) {
      const lg = g.createLinearGradient(x - 8, y, x + 8, y + 10);
      const v = 0.6 + rng() * 0.7;
      lg.addColorStop(0, `rgba(${68 * v | 0},${96 * v | 0},${45 * v | 0},0.8)`);
      lg.addColorStop(1, 'rgba(8,14,6,0.55)');
      g.fillStyle = lg;
      g.beginPath();
      g.moveTo(x - 8, y);
      g.quadraticCurveTo(x, y - 6, x + 8, y);
      g.quadraticCurveTo(x, y + 13, x - 8, y);
      g.fill();
      g.strokeStyle = 'rgba(6,10,5,0.5)';
      g.lineWidth = 1;
      g.stroke();
    }
  }
  return c;
}
Tex.scales = () => texPattern('scales', texScalesCanvas);

/* tecido neutro (cinza) para sobrepor a qualquer cor com 'overlay' */
function texWeaveCanvas() {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d');
  g.fillStyle = '#808080';
  g.fillRect(0, 0, 128, 128);
  const rng = mulberry32(1553);
  for (let i = 0; i < 2600; i++) {
    const x = rng() * 128, y = rng() * 128;
    const v = 96 + rng() * 70;
    g.fillStyle = `rgba(${v | 0},${v | 0},${v | 0},0.5)`;
    g.fillRect(x, y, 1, rng() > 0.4 ? 1 : 2);
  }
  for (let y = 0; y < 128; y += 2) {
    g.fillStyle = 'rgba(255,255,255,0.05)';
    g.fillRect(0, y, 128, 1);
  }
  for (let x = 0; x < 128; x += 3) {
    g.fillStyle = 'rgba(0,0,0,0.06)';
    g.fillRect(x, 0, 1, 128);
  }
  const lg = g.createLinearGradient(0, 0, 0, 128);
  lg.addColorStop(0, 'rgba(255,255,255,0.12)');
  lg.addColorStop(0.5, 'rgba(0,0,0,0)');
  lg.addColorStop(1, 'rgba(0,0,0,0.18)');
  g.fillStyle = lg;
  g.fillRect(0, 0, 128, 128);
  return c;
}
Tex.weave = () => texPattern('weave', texWeaveCanvas);

/* escamas neutras (cinza) para tingir com a cor do personagem */
function texScaleGrayCanvas() {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d');
  g.fillStyle = '#808080';
  g.fillRect(0, 0, 128, 128);
  const rng = mulberry32(1559);
  for (let y = 0; y < 128; y += 8) {
    for (let x = (y / 8 % 2) * 7; x < 128; x += 14) {
      const v = 105 + rng() * 60;
      const lg = g.createLinearGradient(x - 7, y, x + 7, y + 9);
      lg.addColorStop(0, `rgba(${v | 0},${v | 0},${v | 0},0.85)`);
      lg.addColorStop(1, 'rgba(22,22,22,0.55)');
      g.fillStyle = lg;
      g.beginPath();
      g.moveTo(x - 7, y);
      g.quadraticCurveTo(x, y - 5, x + 7, y);
      g.quadraticCurveTo(x, y + 11, x - 7, y);
      g.fill();
      g.strokeStyle = 'rgba(0,0,0,0.35)';
      g.lineWidth = 1;
      g.stroke();
    }
  }
  return c;
}
Tex.scaleGray = () => texPattern('scaleGray', texScaleGrayCanvas);

function texClothCanvas() {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d');
  const lg = g.createLinearGradient(0, 0, 128, 128);
  lg.addColorStop(0, '#2b1b3c');
  lg.addColorStop(0.5, '#372248');
  lg.addColorStop(1, '#1c1128');
  g.fillStyle = lg;
  g.fillRect(0, 0, 128, 128);
  const rng = mulberry32(1601);
  for (let i = 0; i < 900; i++) {
    const x = rng() * 128, y = rng() * 128;
    g.fillStyle = rng() > 0.5 ? 'rgba(120,90,150,0.08)' : 'rgba(0,0,0,0.12)';
    g.fillRect(x, y, 1, 1 + rng() * 4);
  }
  for (let x = 0; x < 128; x += 3) {
    g.fillStyle = 'rgba(0,0,0,0.06)';
    g.fillRect(x, 0, 1, 128);
  }
  return c;
}
Tex.cloth = () => texPattern('cloth', texClothCanvas);

function texCharredCanvas() {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d');
  const lg = g.createLinearGradient(0, 0, 128, 128);
  lg.addColorStop(0, '#3a1510');
  lg.addColorStop(0.6, '#210b08');
  lg.addColorStop(1, '#0e0504');
  g.fillStyle = lg;
  g.fillRect(0, 0, 128, 128);
  const rng = mulberry32(1701);
  for (let i = 0; i < 26; i++) {
    let x = rng() * 128, y = rng() * 128;
    g.strokeStyle = 'rgba(0,0,0,0.55)';
    g.lineWidth = 1 + rng() * 1.5;
    g.beginPath(); g.moveTo(x, y);
    for (let s = 0; s < 3; s++) {
      x += rng() * 18 - 9; y += rng() * 18 - 9;
      g.lineTo(x, y);
    }
    g.stroke();
  }
  g.save();
  g.strokeStyle = 'rgba(255,120,40,0.5)';
  g.shadowColor = 'rgba(255,90,20,0.7)';
  g.shadowBlur = 6;
  g.lineWidth = 1;
  for (let i = 0; i < 5; i++) {
    let x = rng() * 128, y = rng() * 128;
    g.beginPath(); g.moveTo(x, y);
    g.lineTo(x + rng() * 20 - 10, y + rng() * 20 - 10);
    g.stroke();
  }
  g.restore();
  return c;
}
Tex.charred = () => texPattern('charred', texCharredCanvas);

function texGoldCanvas() {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d');
  const lg = g.createLinearGradient(0, 0, 128, 128);
  lg.addColorStop(0, '#7a5f1e');
  lg.addColorStop(0.5, '#4b3a12');
  lg.addColorStop(1, '#241b08');
  g.fillStyle = lg;
  g.fillRect(0, 0, 128, 128);
  const rng = mulberry32(1801);
  g.save();
  g.strokeStyle = 'rgba(255,222,140,0.5)';
  g.shadowColor = 'rgba(255,210,110,0.65)';
  g.shadowBlur = 5;
  for (let i = 0; i < 7; i++) {
    let x = rng() * 128, y = rng() * 128;
    g.lineWidth = 0.8 + rng();
    g.beginPath(); g.moveTo(x, y);
    for (let s = 0; s < 3; s++) {
      x += rng() * 24 - 12; y += rng() * 14 - 7;
      g.lineTo(x, y);
    }
    g.stroke();
  }
  g.restore();
  for (let i = 0; i < 26; i++) {
    const x = rng() * 128, y = rng() * 128;
    g.fillStyle = 'rgba(255,232,160,0.55)';
    g.fillRect(x, y, 1, 1);
  }
  return c;
}
Tex.goldSurface = () => texPattern('goldSurface', texGoldCanvas);

/* ---------------- iluminação, névoa e grão de filme ---------------- */
Tex.lightBg = {
  forest:   { col: [2, 7, 5],   a: 0.47, lamp: [255, 224, 158] },
  cave:     { col: [19, 6, 14], a: 0.46, lamp: [255, 200, 170] },
  witch:    { col: [7, 2, 13],  a: 0.49, lamp: [214, 172, 255] },
  mansion:  { col: [16, 10, 26], a: 0.48, lamp: [255, 214, 160] },
  hospital: { col: [3, 7, 10],  a: 0.52, lamp: [180, 235, 245] },
  infernal: { col: [13, 3, 2],  a: 0.44, lamp: [255, 172, 96] },
  farm:     { col: [8, 7, 3],   a: 0.48, lamp: [255, 226, 140] },
  gold:     { col: [9, 7, 2],   a: 0.45, lamp: [255, 216, 128] }
};

Tex.ensureLighting = function () {
  if (this.lightCanvas) return;
  const c = document.createElement('canvas');
  c.width = W; c.height = H;
  this.lightCanvas = c;
  this.lctx = c.getContext('2d');

  /* grão de filme */
  const n = document.createElement('canvas');
  n.width = n.height = 128;
  const ng = n.getContext('2d');
  const img = ng.createImageData(128, 128);
  const rng = mulberry32(4242);
  for (let i = 0; i < img.data.length; i += 4) {
    const v = 120 + rng() * 135;
    img.data[i] = img.data[i + 1] = img.data[i + 2] = v;
    img.data[i + 3] = rng() * 60;
  }
  ng.putImageData(img, 0, 0);
  this.grainCanvas = n;
  this.grainPat = ctx.createPattern(n, 'repeat');
};

function texLightHole(g, x, y, rx, ry, strength, rot) {
  g.save();
  g.translate(x, y);
  if (rot) g.rotate(rot);
  g.scale(1, ry / rx);
  const rad = g.createRadialGradient(0, 0, 1, 0, 0, rx);
  rad.addColorStop(0, 'rgba(0,0,0,' + strength + ')');
  rad.addColorStop(0.45, 'rgba(0,0,0,' + strength * 0.72 + ')');
  rad.addColorStop(0.8, 'rgba(0,0,0,' + strength * 0.22 + ')');
  rad.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = rad;
  g.beginPath(); g.arc(0, 0, rx, 0, 7); g.fill();
  g.restore();
}

/* Versao leve da atmosfera: apenas veu escuro + luz do jogador.
   Evita composicoes caras (soft-light/overlay/lighter) em celulares fracos. */
Tex.atmosphereLite = function (theme, camX, p, time) {
  this.ensureLighting();
  const g = this.lctx;
  const cf = this.lightBg[theme] || this.lightBg.forest;
  g.clearRect(0, 0, W, H);
  g.globalCompositeOperation = 'source-over';
  g.fillStyle = 'rgba(' + cf.col[0] + ',' + cf.col[1] + ',' + cf.col[2] + ',' + cf.a + ')';
  g.fillRect(0, 0, W, H);
  if (p) {
    g.globalCompositeOperation = 'destination-out';
    const px = p.x + p.w / 2 - camX;
    const py = p.y + p.h * 0.5;
    texLightHole(g, px, py - 12, 235, 175, 0.92, 0);
  }
  g.globalCompositeOperation = 'source-over';
  ctx.drawImage(this.lightCanvas, 0, 0);
};

/* escurece a cena e abre a luz da lanterna / olhos */
Tex.atmosphere = function (theme, camX, p, time) {
  this.ensureLighting();
  const g = this.lctx;
  const cf = this.lightBg[theme] || this.lightBg.forest;
  g.clearRect(0, 0, W, H);

  /* véu escuro */
  g.globalCompositeOperation = 'source-over';
  g.fillStyle = `rgba(${cf.col[0]},${cf.col[1]},${cf.col[2]},${cf.a})`;
  g.fillRect(0, 0, W, H);

  /* cantos ainda mais escuros */
  const vg = g.createRadialGradient(W / 2, H * 0.52, H * 0.30, W / 2, H * 0.52, H * 0.95);
  vg.addColorStop(0, 'rgba(0,0,0,0)');
  vg.addColorStop(1, 'rgba(0,0,0,0.4)');
  g.fillStyle = vg;
  g.fillRect(0, 0, W, H);

  g.globalCompositeOperation = 'destination-out';

  let px = W / 2, py = H / 2;
  if (p) {
    px = p.x + p.w / 2 - camX;
    py = p.y + p.h * 0.5;
    /* halo de corpo */
    texLightHole(g, px, py - 12, 210, 160, 0.82, 0);
    /* cone da lanterna na direção da mira */
    const aim = p.aim || 0;
    const look = Math.cos(aim) >= 0 ? 1 : 1;
    g.save();
    g.translate(px, py - 26);
    g.rotate(aim);
    g.scale(1, 0.62);
    const cone = g.createRadialGradient(0, 0, 8, 0, 0, 430);
    cone.addColorStop(0, 'rgba(0,0,0,0.96)');
    cone.addColorStop(0.42, 'rgba(0,0,0,0.76)');
    cone.addColorStop(0.78, 'rgba(0,0,0,0.26)');
    cone.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = cone;
    g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, 430, -0.66, 0.66); g.closePath(); g.fill();
    g.restore();
    void look;
  }

  /* claridade em volta dos itens importantes e do chefe */
  if (typeof Game !== 'undefined' && Game) {
    if (Game.boss && !Game.boss.dead) {
      const bx = Game.boss.x - camX;
      const by = Game.boss.y + Game.boss.dy - Game.boss.h * 0.55;
      texLightHole(g, bx, by, 210, 180, 0.4, 0);
    }
    if (Game.player && Game.player.charId === 'renato' && Game.player.lantern !== false) {
      /* nada extra: o cone já cobre */
    }
  }

  g.globalCompositeOperation = 'source-over';
  ctx.drawImage(this.lightCanvas, 0, 0);

  /* luz quente aditiva (lanterna) */
  if (p) {
    const [r, gg, b] = cf.lamp;
    const px2 = p.x + p.w / 2 - camX;
    const py2 = p.y + p.h * 0.48;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const wg = ctx.createRadialGradient(px2, py2 - 10, 2, px2, py2 - 10, 190);
    wg.addColorStop(0, `rgba(${r},${gg},${b},0.16)`);
    wg.addColorStop(0.5, `rgba(${r},${gg},${b},0.05)`);
    wg.addColorStop(1, `rgba(${r},${gg},${b},0)`);
    ctx.fillStyle = wg;
    ctx.beginPath(); ctx.arc(px2, py2 - 10, 190, 0, 7); ctx.fill();
    ctx.globalCompositeOperation = 'source-over';
    ctx.restore();
  }

  /* color grading */
  ctx.save();
  ctx.globalCompositeOperation = 'soft-light';
  const grade = ctx.createLinearGradient(0, 0, 0, H);
  if (theme === 'infernal') {
    grade.addColorStop(0, 'rgba(90,20,10,0.55)');
    grade.addColorStop(0.6, 'rgba(30,10,5,0.2)');
    grade.addColorStop(1, 'rgba(255,90,20,0.35)');
  } else if (theme === 'gold') {
    grade.addColorStop(0, 'rgba(60,45,10,0.5)');
    grade.addColorStop(1, 'rgba(255,200,90,0.28)');
  } else if (theme === 'witch') {
    grade.addColorStop(0, 'rgba(45,15,70,0.5)');
    grade.addColorStop(1, 'rgba(120,60,160,0.22)');
  } else if (theme === 'cave') {
    grade.addColorStop(0, 'rgba(5,25,40,0.5)');
    grade.addColorStop(1, 'rgba(20,80,95,0.22)');
  } else {
    grade.addColorStop(0, 'rgba(5,25,18,0.5)');
    grade.addColorStop(1, 'rgba(40,90,55,0.24)');
  }
  ctx.fillStyle = grade;
  ctx.fillRect(0, 0, W, H);
  ctx.restore();

  /* grão de filme animado */
  /* grão de filme animado (mais leve para performance) */
  if (this.grainPat) {
    ctx.save();
    ctx.globalCompositeOperation = 'overlay';
    ctx.globalAlpha = 0.05;
    const ox = ((time * 18) % 128) | 0;
    const oy = ((time * 11) % 128) | 0;
    ctx.translate(-ox, -oy);
    ctx.fillStyle = this.grainPat;
    ctx.fillRect(0, 0, W + 128, H + 128);
    ctx.restore();
  }
  /* leve aberração / brilho nas bordas */
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const eg = ctx.createRadialGradient(W / 2, H / 2, H * 0.4, W / 2, H / 2, H * 0.9);
  eg.addColorStop(0, 'rgba(0,0,0,0)');
  eg.addColorStop(1, theme === 'infernal' ? 'rgba(80,16,4,0.12)' : 'rgba(10,16,24,0.14)');
  ctx.fillStyle = eg;
  ctx.fillRect(0, 0, W, H);
  ctx.restore();
};

/* desenha uma forma preenchida com uma textura e sombreado vertical */
function texFillPath(pattern, path, x, y, h, shadeTop, shadeBottom) {
  ctx.save();
  path();
  ctx.clip();
  ctx.fillStyle = pattern;
  ctx.fillRect(x, y, 4000, h);
  const g = ctx.createLinearGradient(0, y, 0, y + h);
  g.addColorStop(0, shadeTop || 'rgba(255,255,255,0.10)');
  g.addColorStop(0.45, 'rgba(0,0,0,0)');
  g.addColorStop(1, shadeBottom || 'rgba(0,0,0,0.55)');
  ctx.fillStyle = g;
  ctx.fillRect(x, y, 4000, h);
  ctx.restore();
}

/* grão de filme para telas de menu / cutscene */
Tex.filmGrain = function (time, alpha) {
  this.ensureLighting();
  if (!this.grainPat) return;
  if (typeof Game !== 'undefined' && Game && Game.lowFx) return;
  ctx.save();
  ctx.globalCompositeOperation = 'overlay';
  ctx.globalAlpha = alpha == null ? 0.05 : alpha;
  const ox = (time * 97) % 128, oy = (time * 61) % 128;
  ctx.translate(-ox, -oy);
  ctx.fillStyle = this.grainPat;
  ctx.fillRect(0, 0, W + 128, H + 128);
  ctx.restore();
};

/* pequenos tufos de mato / detritos no topo das plataformas */
function texTopDetails(x, y, w, theme) {
  const seed = (x * 13 + y * 7) | 0;
  const rng = mulberry32(seed + 3);
  ctx.save();
  if (theme === 'forest' || theme === 'witch') {
    const c1 = theme === 'witch' ? '#5b4374' : '#3f7a2e';
    const c2 = theme === 'witch' ? '#8f6bb0' : '#78b24a';
    for (let i = 0; i < w / 13; i++) {
      const px = x + 4 + rng() * (w - 8);
      const hh = 3 + rng() * 8;
      ctx.strokeStyle = rng() > 0.5 ? c1 : c2;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(px, y + 1);
      ctx.quadraticCurveTo(px + (rng() - 0.5) * 4, y - hh * 0.6, px + (rng() - 0.5) * 7, y - hh);
      ctx.stroke();
    }
    /* folhinhas */
    const leaf = theme === 'witch' ? 'rgba(160,120,200,0.35)' : 'rgba(120,190,80,0.4)';
    for (let i = 0; i < w / 46; i++) {
      const px = x + 6 + rng() * (w - 12);
      ctx.fillStyle = leaf;
      ctx.beginPath();
      ctx.ellipse(px, y - 1, 2.6 + rng() * 2, 1.1, rng() * 3, 0, 7);
      ctx.fill();
    }
  } else {
    const c = theme === 'infernal' ? 'rgba(255,120,50,0.5)' : theme === 'gold' ? 'rgba(255,220,120,0.5)' : theme === 'cave' ? 'rgba(240,110,80,0.45)' : 'rgba(140,200,210,0.35)';
    for (let i = 0; i < w / 30; i++) {
      const px = x + rng() * w;
      ctx.fillStyle = c;
      ctx.fillRect(px, y - rng() * 2, 1 + rng() * 2, 1 + rng() * 2);
    }
  }
  ctx.restore();
}

