/* ============================================================
   UTIL — constantes, helpers, input, save, cenários de fundo
   ============================================================ */
const W = 960, H = 540;
const GRAV = 2100, JUMP = 780, MAXFALL = 960;

const canvas = document.getElementById('game');
/* Canvas com as opcoes PADRAO. Evitamos 'desynchronized' e 'alpha:false':
   em GPUs de celulares de entrada (WebView Android) esses modos podem
   desenhar o jogo sem ele aparecer na tela, resultando em tela preta. */
const ctx = canvas.getContext('2d');

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const lerp = (a, b, t) => a + (b - a) * t;
const sign = v => (v < 0 ? -1 : v > 0 ? 1 : 0);
const rnd = (a = 0, b = 1) => a + Math.random() * (b - a);
const rndInt = (a, b) => Math.floor(rnd(a, b + 1));
const pick = arr => arr[Math.floor(Math.random() * arr.length)];
const dist = (x1, y1, x2, y2) => Math.hypot(x2 - x1, y2 - y1);
const overlap = (a, b) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
const approach = (v, t, s) => (v < t ? Math.min(v + s, t) : Math.max(v - s, t));

function mulberry32(a) {
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function wrapText(text, maxWidth, font) {
  ctx.font = font;
  const words = String(text).split(' ');
  const lines = [];
  let line = '';
  for (const w of words) {
    const test = line ? line + ' ' + w : w;
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line); line = w;
    } else line = test;
  }
  if (line) lines.push(line);
  return lines;
}

/* ---------------- input ---------------- */
const Input = {
  keys: {}, pressed: {}, mouse: { x: W / 2, y: H / 2, down: false, clicked: false },
  /* controles de toque (celular/tablet). Ative com ?touch=1 para testar no PC. */
  touchMode: false,
  touchHeld: {},
  touchPointers: {},
  touchButtons: [
    { id: 'left', x: 70, y: 468, r: 34, code: 'KeyA', label: '◀' },
    { id: 'right', x: 152, y: 468, r: 34, code: 'KeyD', label: '▶' },
    { id: 'jump', x: 842, y: 462, r: 40, code: 'Space', label: 'PULAR' },
    { id: 'fire', x: 918, y: 386, r: 35, code: 'KeyJ', label: 'TIRO' },
    { id: 'knife', x: 748, y: 500, r: 28, code: 'KeyK', label: 'FACA' },
    { id: 'grenade', x: 800, y: 394, r: 28, code: 'KeyG', label: 'GRN' },
    { id: 'swap', x: 900, y: 300, r: 25, code: 'KeyQ', label: 'Q' },
    { id: 'pause', x: 922, y: 126, r: 22, code: 'Escape', label: 'II' }
  ],
  init() {
    const coarse = window.matchMedia ? window.matchMedia('(pointer: coarse)').matches : false;
    const hasTouch = (navigator.maxTouchPoints || 0) > 0 || 'ontouchstart' in window;
    this.touchMode = !!(hasTouch && (coarse || 'ontouchstart' in window));
    try {
      const q = new URLSearchParams(location.search).get('touch');
      if (q === '1') this.touchMode = true;
      if (q === '0') this.touchMode = false;
    } catch (e) {}

    window.addEventListener('keydown', e => {
      if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Tab'].indexOf(e.code) !== -1) e.preventDefault();
      if (!e.repeat) this.pressed[e.code] = true;
      this.keys[e.code] = true;
      AudioSys.resume();
    });
    window.addEventListener('keyup', e => { this.keys[e.code] = false; });
    window.addEventListener('blur', () => { this.keys = {}; this.mouse.down = false; });
    canvas.addEventListener('mousemove', e => this.setMouse(e));
    canvas.addEventListener('mousedown', e => {
      if (e.button === 0) {
        this.setMouse(e);
        this.mouse.down = true;
        this.mouse.clicked = true;
        AudioSys.resume();
      }
    });
    window.addEventListener('mouseup', e => { if (e.button === 0) this.mouse.down = false; });
    canvas.addEventListener('contextmenu', e => e.preventDefault());
    if (this.touchMode) this.initTouch();
  },
  initTouch() {
    const posOf = t => {
      const r = canvas.getBoundingClientRect();
      return {
        x: (t.clientX - r.left) * (W / r.width),
        y: (t.clientY - r.top) * (H / r.height)
      };
    };
    const playing = () => typeof Game !== 'undefined' && Game.state === 'play';
    const buttonAt = (x, y) => {
      for (const b of this.touchButtons) {
        if (Math.hypot(x - b.x, y - b.y) <= b.r + 12) return b;
      }
      return null;
    };
    const pressedByOther = (btn, id) => {
      for (const k of Object.keys(this.touchPointers)) {
        if (k !== String(id) && this.touchPointers[k] === btn) return true;
      }
      return false;
    };
    const press = btn => {
      this.touchHeld[btn.id] = true;
      this.keys[btn.code] = true;
      this.pressed[btn.code] = true;
    };
    const release = btn => {
      this.touchHeld[btn.id] = false;
      this.keys[btn.code] = false;
    };
    const down = t => {
      AudioSys.resume();
      const pos = posOf(t);
      const btn = playing() ? buttonAt(pos.x, pos.y) : null;
      if (btn) {
        this.touchPointers[t.identifier] = btn;
        press(btn);
      } else {
        this.mouse.x = pos.x;
        this.mouse.y = pos.y;
        this.mouse.clicked = true;
      }
    };
    const move = t => {
      const id = String(t.identifier);
      const pos = posOf(t);
      const btn = playing() ? buttonAt(pos.x, pos.y) : null;
      const prev = this.touchPointers[id];
      if (prev === btn) return;
      if (prev && !pressedByOther(prev, id)) release(prev);
      if (btn) { this.touchPointers[id] = btn; press(btn); }
      else delete this.touchPointers[id];
    };
    const up = t => {
      const id = String(t.identifier);
      const btn = this.touchPointers[id];
      if (!btn) return;
      delete this.touchPointers[id];
      if (!pressedByOther(btn, id)) release(btn);
    };

    canvas.addEventListener('touchstart', e => {
      e.preventDefault();
      for (const t of e.changedTouches) down(t);
    }, { passive: false });
    canvas.addEventListener('touchmove', e => {
      e.preventDefault();
      for (const t of e.changedTouches) move(t);
    }, { passive: false });
    const end = e => {
      e.preventDefault();
      for (const t of e.changedTouches) up(t);
    };
    canvas.addEventListener('touchend', end, { passive: false });
    canvas.addEventListener('touchcancel', end, { passive: false });
    /* iOS: evita zoom por gesto de pinça durante o jogo */
    document.addEventListener('gesturestart', e => e.preventDefault(), { passive: false });
    window.addEventListener('touchstart', () => AudioSys.resume(), { passive: true });
  },
  setMouse(e) {
    const r = canvas.getBoundingClientRect();
    this.mouse.x = (e.clientX - r.left) * (W / r.width);
    this.mouse.y = (e.clientY - r.top) * (H / r.height);
  },
  /* ponto interno (960x540) -> botão virtual; usado também pelos testes */
  touchButtonAt(x, y) {
    for (const b of this.touchButtons) {
      if (Math.hypot(x - b.x, y - b.y) <= b.r + 12) return b;
    }
    return null;
  },
  hit(code) { return !!this.pressed[code]; },
  down(...codes) { return codes.some(c => !!this.keys[c]); },
  endFrame() { this.pressed = {}; this.mouse.clicked = false; }
};

function resizeCanvas() {
  const s = Math.min(window.innerWidth / W, window.innerHeight / H);
  canvas.style.width = Math.round(W * s) + 'px';
  canvas.style.height = Math.round(H * s) + 'px';
}

/* ---------------- save ---------------- */
const SAVE_KEY = 'lendasdamata_save_v1';
let saveData = loadSave();

function loadSave() {
  const base = {
    chapter: 0, stars: {}, muted: false, tts: false, trexShown: false,
    coins: 0, skin: 'classico', skins: ['classico']
  };
  let raw = null;
  try { raw = JSON.parse(localStorage.getItem(SAVE_KEY)); } catch (e) {}
  if (!raw || typeof raw !== 'object') return base;

  const stars = {};
  if (raw.stars && typeof raw.stars === 'object') {
    for (const key of Object.keys(raw.stars)) {
      const v = parseInt(raw.stars[key], 10);
      if (Number.isFinite(v)) stars[key] = v & 7;
    }
  }
  const ch = parseInt(raw.chapter, 10);
  const coins = parseInt(raw.coins, 10);

  const validSkins = SKINS.map(s => s.id);
  let skins = Array.isArray(raw.skins)
    ? raw.skins.filter(function(id){ return validSkins.indexOf(id) !== -1; })
    : [];
  if (skins.indexOf('classico') === -1) skins.push('classico');
  let skin = validSkins.indexOf(raw.skin) !== -1 ? raw.skin : 'classico';
  if (skins.indexOf(skin) === -1) skin = 'classico';

  return {
    chapter: clamp(Number.isFinite(ch) ? ch : 0, 0, LEVELS.length),
    stars,
    muted: !!raw.muted,
    tts: !!raw.tts,
    trexShown: !!raw.trexShown,
    coins: clamp(Number.isFinite(coins) ? coins : 0, 0, 9999999),
    skin,
    skins
  };
}
function persist() {
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(saveData)); } catch (e) {}
}
function addCoins(n) {
  const value = Math.max(0, Math.round(n || 0));
  if (!value) return 0;
  saveData.coins = clamp((saveData.coins || 0) + value, 0, 9999999);
  persist();
  return value;
}
function bitCount(n) {
  let c = 0, v = n | 0;
  while (v) { c += v & 1; v >>>= 1; }
  return c;
}
function totalStars() {
  const obj = saveData.stars || {};
  let a = 0;
  for (const k in obj) { if (Object.prototype.hasOwnProperty.call(obj, k)) a += bitCount(obj[k]); }
  return a;
}
function computeUnlocked() {
  const list = [];
  const reached = Math.max(0, Math.min(saveData.chapter, CHAPTER_UNLOCKS.length - 1));
  for (let i = 0; i <= reached; i++) list.push(CHAPTER_UNLOCKS[i]);
  if (totalStars() >= 15) list.push('trex');
  return list;
}

/* ---------------- paletas / cenários ---------------- */
const PALETTES = {
  forest: {
    sky: ['#040a07', '#0a1610', '#13221a'], ground: '#191f16', top: '#2f4a28',
    edge: '#3d5c33', rock: '#232a1d', accent: '#7fae6a', fog: 'rgba(130,175,140,0.05)',
    glow: '#a9c98f', lava: null
  },
  cave: {
    sky: ['#04060a', '#0a1014', '#121a20'], ground: '#181e24', top: '#33464f',
    edge: '#46606b', rock: '#202932', accent: '#69d3e0', fog: 'rgba(120,200,220,0.04)',
    glow: '#69d3e0', lava: null
  },
  witch: {
    sky: ['#070310', '#110820', '#1b0f2c'], ground: '#1b1324', top: '#3a2850',
    edge: '#51366e', rock: '#241a30', accent: '#c79bff', fog: 'rgba(170,120,220,0.05)',
    glow: '#c79bff', lava: null
  },
  infernal: {
    sky: ['#0c0202', '#1b0604', '#2b0a04'], ground: '#1d0f0b', top: '#4a2018',
    edge: '#6b2c1e', rock: '#271410', accent: '#ff7a3a', fog: 'rgba(255,120,60,0.05)',
    glow: '#ff8a4a', lava: '#ff5a1e'
  },
  mansion: {
    sky: ['#090806', '#14110e', '#1d1814'], ground: '#1f1a16', top: '#4a3f35',
    edge: '#66564a', rock: '#2a2521', accent: '#d4b07a', fog: 'rgba(180,150,110,0.04)',
    glow: '#e0b46a', lava: null
  },
  hospital: {
    sky: ['#05080b', '#0b1218', '#111b22'], ground: '#1a2024', top: '#52606a',
    edge: '#6f808c', rock: '#20282d', accent: '#9ad7e6', fog: 'rgba(140,200,220,0.05)',
    glow: '#b8f0ff', lava: null
  },
  farm: {
    sky: ['#070906', '#10150f', '#182016'], ground: '#211c14', top: '#5a4a2a',
    edge: '#7a6538', rock: '#2a2418', accent: '#d8c06a', fog: 'rgba(180,170,90,0.05)',
    glow: '#f0d86a', lava: null
  },
  gold: {
    sky: ['#070603', '#100e07', '#1b1710'], ground: '#1a170f', top: '#4a3d1c',
    edge: '#6b5a26', rock: '#231f14', accent: '#ffd97a', fog: 'rgba(255,220,120,0.04)',
    glow: '#ffd97a', lava: null
  }
};

const BackdropCache = {};

function getBackdrop(theme) {
  if (BackdropCache[theme]) return BackdropCache[theme];
  const rng = mulberry32(theme.length * 7919 + 101);
  const bd = { theme, layers: [], motes: [], stars: [] };

  for (let i = 0; i < 70; i++) bd.stars.push({ x: rng() * 1400, y: rng() * 260, s: 0.5 + rng() * 1.5, a: 0.2 + rng() * 0.6 });
  for (let i = 0; i < 26; i++) bd.motes.push({ x: rng() * 1500, y: rng() * 480, s: 0.7 + rng() * 2, sp: 4 + rng() * 16, ph: rng() * 7 });

  if (theme === 'forest' || theme === 'witch') {
    const cols = theme === 'forest'
      ? ['#0b1710', '#0f1e14', '#14261a']
      : ['#0e0718', '#150b22', '#1d102c'];
    for (let L = 0; L < 3; L++) {
      const items = [];
      const n = theme === 'forest' ? 22 - L * 3 : 12 - L * 2;
      for (let i = 0; i < n; i++) {
        items.push({
          x: rng() * 1500,
          w: (theme === 'forest' ? 26 : 18) + rng() * (60 - L * 8),
          h: 130 + rng() * (210 - L * 40),
          tilt: (rng() - 0.5) * 0.25
        });
      }
      bd.layers.push({ kind: theme === 'forest' ? 'pine' : 'trunk', f: 0.14 + L * 0.13, color: cols[L], items });
    }
    bd.moon = { x: 760, y: 92, r: 46 };
  } else if (theme === 'cave') {
    for (let L = 0; L < 3; L++) {
      const items = [];
      for (let i = 0; i < 18; i++) items.push({ x: rng() * 1500, w: 18 + rng() * 60, h: 50 + rng() * 160 });
      bd.layers.push({ kind: 'stalactite', f: 0.12 + L * 0.14, color: ['#0c1217', '#101920', '#16222a'][L], items });
    }
    bd.crystals = [];
    for (let i = 0; i < 14; i++) bd.crystals.push({ x: rng() * 1500, y: 300 + rng() * 140, h: 18 + rng() * 46, ph: rng() * 7 });
  } else if (theme === 'infernal') {
    for (let L = 0; L < 3; L++) {
      const items = [];
      for (let i = 0; i < 12; i++) items.push({ x: rng() * 1500, w: 70 + rng() * 120, h: 80 + rng() * 180 });
      bd.layers.push({ kind: 'peak', f: 0.1 + L * 0.14, color: ['#170604', '#1f0805', '#290b06'][L], items });
    }
    bd.embers = [];
    for (let i = 0; i < 34; i++) bd.embers.push({ x: rng() * 1400, y: rng() * 480, s: 1 + rng() * 2, sp: 14 + rng() * 32, ph: rng() * 8 });
  } else if (theme === 'gold') {
    for (let L = 0; L < 2; L++) {
      const items = [];
      for (let i = 0; i < 14; i++) items.push({ x: rng() * 1500, w: 20 + rng() * 60, h: 60 + rng() * 190 });
      bd.layers.push({ kind: 'column', f: 0.12 + L * 0.16, color: ['#120f08', '#1a1610'][L], items });
    }
    bd.crystals = [];
    for (let i = 0; i < 20; i++) bd.crystals.push({ x: rng() * 1500, y: 250 + rng() * 210, h: 16 + rng() * 54, ph: rng() * 7, gold: true });
  } else if (theme === 'mansion') {
    for (let L = 0; L < 3; L++) {
      const items = [];
      for (let i = 0; i < 10; i++) items.push({ x: rng() * 1500, w: 90 + rng() * 140, h: 130 + rng() * 170, roof: 30 + rng() * 40 });
      bd.layers.push({ kind: 'mansion', f: 0.10 + L * 0.14, color: ['#120f0d','#191412','#221b18'][L], items });
    }
    bd.moon = { x: 760, y: 92, r: 40 };
  } else if (theme === 'hospital') {
    for (let L = 0; L < 3; L++) {
      const items = [];
      for (let i = 0; i < 11; i++) items.push({ x: rng() * 1500, w: 80 + rng() * 120, h: 140 + rng() * 180 });
      bd.layers.push({ kind: 'hospital', f: 0.10 + L * 0.14, color: ['#0b1116','#121a20','#182228'][L], items });
    }
  } else if (theme === 'farm') {
    for (let L = 0; L < 3; L++) {
      const items = [];
      for (let i = 0; i < 16; i++) items.push({ x: rng() * 1500, w: 18 + rng() * 26, h: 100 + rng() * 150 });
      bd.layers.push({ kind: 'corn', f: 0.12 + L * 0.14, color: ['#0f140d','#161d13','#1d2618'][L], items });
    }
    bd.moon = { x: 760, y: 92, r: 44 };
  }
  BackdropCache[theme] = bd;
  return bd;
}

function drawBackdrop(theme, camX, time) {
  const pal = PALETTES[theme] || PALETTES.forest;
  const bd = getBackdrop(theme);
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, pal.sky[0]);
  g.addColorStop(0.62, pal.sky[1]);
  g.addColorStop(1, pal.sky[2]);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);

  if (bd.stars.length) {
    for (const s of bd.stars) {
      const x = ((s.x - camX * 0.03) % 1400 + 1400) % 1400 - 150;
      ctx.globalAlpha = s.a * (0.65 + 0.35 * Math.sin(time * 1.4 + s.x));
      ctx.fillStyle = '#dfe8d0';
      ctx.fillRect(x, s.y, s.s, s.s);
    }
    ctx.globalAlpha = 1;
  }

  if (bd.moon) {
    const mx = bd.moon.x - camX * 0.04;
    const mg = ctx.createRadialGradient(mx, bd.moon.y, 8, mx, bd.moon.y, 130);
    mg.addColorStop(0, 'rgba(200,220,190,0.30)');
    mg.addColorStop(1, 'rgba(200,220,190,0)');
    ctx.fillStyle = mg;
    ctx.beginPath(); ctx.arc(mx, bd.moon.y, 130, 0, 7); ctx.fill();
    ctx.fillStyle = '#cfd8bf';
    ctx.beginPath(); ctx.arc(mx, bd.moon.y, bd.moon.r, 0, 7); ctx.fill();
    ctx.fillStyle = 'rgba(60,80,60,0.25)';
    ctx.beginPath(); ctx.arc(mx - 13, bd.moon.y - 10, 9, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.arc(mx + 16, bd.moon.y + 12, 13, 0, 7); ctx.fill();
  }

  for (const layer of bd.layers) {
    ctx.fillStyle = layer.color;
    const span = 1500;
    for (const it of layer.items) {
      const off = layer.f * camX;
      let x = ((it.x - off) % span + span) % span - 170;
      for (let k = 0; k < 2; k++) {
        const xx = x + k * span;
        if (xx > W + 200) continue;
        if (layer.kind === 'pine') drawPine(xx, it, pal);
        else if (layer.kind === 'trunk') drawTrunk(xx, it, pal, layer.f, theme);
        else if (layer.kind === 'stalactite') drawStalactite(xx, it, pal);
        else if (layer.kind === 'peak') drawPeak(xx, it, pal);
        else if (layer.kind === 'column') drawColumn(xx, it, pal);
        else if (layer.kind === 'mansion') drawMansion(xx, it, layer.color);
        else if (layer.kind === 'hospital') drawHospital(xx, it, layer.color);
        else if (layer.kind === 'corn') drawCorn(xx, it, layer.color);
      }
    }
  }

  if (bd.crystals) {
    for (const c of bd.crystals) {
      const x = ((c.x - camX * 0.42) % 1500 + 1500) % 1500 - 170;
      const pulse = 0.5 + 0.5 * Math.sin(time * 1.6 + c.ph);
      const col = c.gold ? pal.glow : pal.glow;
      ctx.globalAlpha = 0.10 + pulse * 0.13;
      const rg = ctx.createRadialGradient(x, c.y, 2, x, c.y, c.h * 2.2);
      rg.addColorStop(0, col); rg.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = rg;
      ctx.beginPath(); ctx.arc(x, c.y, c.h * 2.2, 0, 7); ctx.fill();
      ctx.globalAlpha = 0.55 + pulse * 0.3;
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.moveTo(x, c.y - c.h);
      ctx.lineTo(x + c.h * 0.28, c.y);
      ctx.lineTo(x, c.y + c.h * 0.2);
      ctx.lineTo(x - c.h * 0.28, c.y);
      ctx.closePath();
      ctx.fill();
      ctx.globalAlpha = 1;
    }
  }

  // névoa de profundidade (afasta as silhuetas)
  const hazeCol = theme === 'infernal' ? '132,58,32'
    : theme === 'witch' ? '86,54,110'
    : theme === 'cave' ? '52,86,98'
    : theme === 'gold' ? '112,92,40' : '58,86,62';
  const depth = ctx.createLinearGradient(0, H * 0.42, 0, H);
  depth.addColorStop(0, 'rgba(' + hazeCol + ',0)');
  depth.addColorStop(0.55, 'rgba(' + hazeCol + ',0.10)');
  depth.addColorStop(1, 'rgba(' + hazeCol + ',0.26)');
  ctx.fillStyle = depth;
  ctx.fillRect(0, H * 0.42, W, H * 0.58);

  // feixes de luz (lua / frestas)
  if (theme === 'forest' || theme === 'witch') {
    const beamCol = theme === 'forest' ? '190,220,170' : '190,150,240';
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 4; i++) {
      const bx = 120 + i * 240 + Math.sin(time * 0.18 + i) * 30;
      const sway = Math.sin(time * 0.26 + i * 1.7) * 0.06;
      ctx.save();
      ctx.translate(bx, -40);
      ctx.rotate(0.24 + sway);
      const lg = ctx.createLinearGradient(0, 0, 0, 420);
      lg.addColorStop(0, 'rgba(' + beamCol + ',0.075)');
      lg.addColorStop(0.6, 'rgba(' + beamCol + ',0.028)');
      lg.addColorStop(1, 'rgba(' + beamCol + ',0)');
      ctx.fillStyle = lg;
      ctx.beginPath();
      ctx.moveTo(-14, 0); ctx.lineTo(14, 0);
      ctx.lineTo(86, 420); ctx.lineTo(-52, 420);
      ctx.closePath(); ctx.fill();
      ctx.restore();
    }
    ctx.restore();
  }

  // névoa rente ao chão
  const gf = ctx.createLinearGradient(0, H - 170, 0, H - 30);
  gf.addColorStop(0, 'rgba(' + hazeCol + ',0)');
  gf.addColorStop(0.6, 'rgba(' + hazeCol + ',0.12)');
  gf.addColorStop(1, 'rgba(' + hazeCol + ',0.2)');
  ctx.fillStyle = gf;
  ctx.fillRect(0, H - 170, W, 140);

  // névoa / faixas
  for (let i = 0; i < 4; i++) {
    const y = 170 + i * 88 + Math.sin(time * 0.4 + i) * 10;
    const x = ((time * (7 + i * 4) + i * 300 - camX * 0.25) % 1400 + 1400) % 1400 - 300;
    const fg = ctx.createRadialGradient(x, y, 10, x, y, 420);
    fg.addColorStop(0, pal.fog);
    fg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = fg;
    ctx.fillRect(x - 420, y - 160, 840, 320);
  }

  // brasas / partículas ambientes
  if (bd.embers) {
    for (const e of bd.embers) {
      const x = ((e.x - camX * 0.3) % 1400 + 1400) % 1400 - 120;
      const y = ((e.y - time * e.sp) % 520 + 520) % 520;
      ctx.globalAlpha = 0.35 + 0.4 * Math.sin(time * 3 + e.ph);
      ctx.fillStyle = '#ff8a3a';
      ctx.fillRect(x, y, e.s, e.s * 2);
    }
    ctx.globalAlpha = 1;
    // brilho de lava no rodapé
    const lg = ctx.createLinearGradient(0, H - 90, 0, H);
    lg.addColorStop(0, 'rgba(255,70,20,0)');
    lg.addColorStop(1, 'rgba(255,90,30,0.22)');
    ctx.fillStyle = lg;
    ctx.fillRect(0, H - 90, W, 90);
  }

  // vaga-lumes / poeira flutuante
  if (theme === 'forest' || theme === 'witch') {
    for (const m of bd.motes) {
      const x = ((m.x - camX * 0.5 + time * 6) % 1440 + 1440) % 1440 - 160;
      const y = m.y + Math.sin(time * 0.8 + m.ph) * 12;
      ctx.globalAlpha = 0.10 + 0.20 * (0.5 + 0.5 * Math.sin(time * 2 + m.ph));
      ctx.fillStyle = theme === 'forest' ? '#cfe8a0' : '#d6b0ff';
      ctx.beginPath(); ctx.arc(x, y, m.s, 0, 7); ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
  if (theme === 'gold') {
    for (const m of bd.motes) {
      const x = ((m.x - camX * 0.5 + time * 4) % 1440 + 1440) % 1440 - 160;
      const y = m.y + Math.sin(time * 0.7 + m.ph) * 14;
      ctx.globalAlpha = 0.10 + 0.25 * (0.5 + 0.5 * Math.sin(time * 2.2 + m.ph));
      ctx.fillStyle = '#ffe6a0';
      ctx.beginPath(); ctx.arc(x, y, m.s * 0.9, 0, 7); ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
}

function drawPine(x, it, pal) {
  const baseY = 470;
  const h = it.h, w = it.w;
  for (let i = 0; i < 3; i++) {
    const yy = baseY - (h * i) / 3;
    const ww = w * (1 - i * 0.22);
    ctx.beginPath();
    ctx.moveTo(x, yy - h * 0.52);
    ctx.lineTo(x + ww / 2, yy);
    ctx.lineTo(x - ww / 2, yy);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillRect(x - w * 0.06, baseY - 14, w * 0.12, 18);
}

function drawTrunk(x, it, pal, f, theme) {
  const baseY = 475;
  ctx.save();
  ctx.translate(x, baseY);
  ctx.rotate(it.tilt);
  ctx.fillRect(-it.w * 0.16, -it.h, it.w * 0.32, it.h);
  ctx.beginPath();
  ctx.moveTo(0, -it.h * 0.62);
  ctx.lineTo(it.w * 0.9, -it.h * 0.9);
  ctx.lineTo(it.w * 0.86, -it.h * 0.82);
  ctx.lineTo(0, -it.h * 0.52);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(0, -it.h * 0.78);
  ctx.lineTo(-it.w * 1.0, -it.h * 1.02);
  ctx.lineTo(-it.w * 0.96, -it.h * 0.94);
  ctx.lineTo(0, -it.h * 0.68);
  ctx.closePath();
  ctx.fill();
  if (theme === 'witch') {
    const glow = ctx.createRadialGradient(0, -it.h * 0.8, 1, 0, -it.h * 0.8, 16);
    glow.addColorStop(0, 'rgba(199,155,255,0.5)');
    glow.addColorStop(1, 'rgba(199,155,255,0)');
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(0, -it.h * 0.8, 16, 0, 7); ctx.fill();
  }
  ctx.restore();
}

function drawStalactite(x, it, pal) {
  ctx.beginPath();
  ctx.moveTo(x - it.w / 2, -10);
  ctx.lineTo(x + it.w / 2, -10);
  ctx.lineTo(x, it.h);
  ctx.closePath();
  ctx.fill();
}

function drawPeak(x, it, pal) {
  const baseY = 480;
  ctx.beginPath();
  ctx.moveTo(x - it.w / 2, baseY);
  ctx.lineTo(x, baseY - it.h);
  ctx.lineTo(x + it.w / 2, baseY);
  ctx.closePath();
  ctx.fill();
}

function drawColumn(x, it, pal) {
  const baseY = 480;
  ctx.fillRect(x - it.w / 2, baseY - it.h, it.w, it.h);
  ctx.beginPath();
  ctx.moveTo(x - it.w / 2, baseY - it.h);
  ctx.lineTo(x, baseY - it.h - it.w * 0.5);
  ctx.lineTo(x + it.w / 2, baseY - it.h);
  ctx.closePath();
  ctx.fill();
}

function drawVignette(strength = 0.75) {
  const g = ctx.createRadialGradient(W / 2, H / 2, H * 0.32, W / 2, H / 2, H * 0.82);
  g.addColorStop(0, 'rgba(0,0,0,0)');
  g.addColorStop(1, 'rgba(0,0,0,' + strength + ')');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
}

function drawPointer() {
  if (Input.touchMode) return;
  const m = Input.mouse;
  ctx.save();
  ctx.translate(m.x, m.y);
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath(); ctx.moveTo(2, 2); ctx.lineTo(14, 9); ctx.lineTo(6, 11); ctx.lineTo(5, 17); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#e8dfc8';
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(12, 7); ctx.lineTo(4, 9); ctx.lineTo(3, 15); ctx.closePath(); ctx.fill();
  ctx.restore();
}

function roundRect(x, y, w, h, r) {
  const rr = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr);
  ctx.closePath();
}

function drawMansion(x, it, color) {
  const y = H - 120;
  ctx.fillStyle = color;
  ctx.fillRect(x - it.w/2, y - it.h, it.w, it.h);
  ctx.beginPath(); ctx.moveTo(x - it.w/2 - 10, y - it.h); ctx.lineTo(x, y - it.h - (it.roof||40)); ctx.lineTo(x + it.w/2 + 10, y - it.h); ctx.closePath(); ctx.fill();
  ctx.globalAlpha = 0.18; ctx.fillStyle = '#ffd98a';
  for(let wx=0; wx<3; wx++) for(let wy=0; wy<3; wy++){ if(((wx+wy+((x|0)))%2)===0) ctx.fillRect(x - it.w/2 + 14 + wx*22, y - it.h + 24 + wy*28, 10, 14); }
  ctx.globalAlpha = 1;
}
function drawHospital(x, it, color) {
  const y = H - 120;
  ctx.fillStyle = color;
  ctx.fillRect(x - it.w/2, y - it.h, it.w, it.h);
  ctx.fillRect(x - it.w*0.15, y - it.h - 24, it.w*0.3, 24);
  ctx.globalAlpha = 0.16; ctx.fillStyle = '#b8f0ff';
  for(let wx=0; wx<4; wx++) for(let wy=0; wy<4; wy++){ if((wx+wy)%3!==0) ctx.fillRect(x - it.w/2 + 10 + wx*18, y - it.h + 20 + wy*26, 8, 14); }
  ctx.globalAlpha = 1;
}
function drawCorn(x, it, color) {
  const y = H - 120;
  ctx.fillStyle = color;
  ctx.fillRect(x-2, y-it.h, 4, it.h);
  for(let k=0;k<5;k++){ ctx.beginPath(); ctx.ellipse(x + (k%2?8:-8), y - it.h + 18 + k*22, 10, 3, (k%2?0.6:-0.6), 0, Math.PI*2); ctx.fill(); }
}