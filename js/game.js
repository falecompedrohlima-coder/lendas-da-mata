/* ============================================================
   GAME — máquina de estados, ciclo de fases e render do mundo
   ============================================================ */

const Game = {
  state: 'menu',
  time: 0,
  menuIndex: 0,
  chapterIndex: 0,
  hunterIndex: 0,
  shopIndex: 0,
  settingsIndex: 0,
  shopMsg: null,
  confirmNew: false,
  levelIndex: 0,
  lowFx: false,
  lowFxMax: false,
  levelDef: null,
  player: null,
  platforms: [],
  enemies: [],
  projectiles: [],
  particles: [],
  pickups: [],
  stars: [],
  hazards: [],
  texts: [],
  boss: null,
  bossActive: false,
  bossDefeated: false,
  stage2Shown: false,
  stageGate: null,
  stageGates: [],
  stageIndex: 0,
  stageFade: 0,
  arenaWall: null,
  helper: null,
  helperCd: 0,
  drone: null,
  helperPick: null,
  clearTimer: 0,
  hitStop: 0,
  camX: 0,
  shake: 0,
  flash: 0,
  flashColor: '#ffffff',
  banner: null,
  hintT: 0,
  cutscene: null,
  unlocked: ['renato'],
  unlockChar: null,
  unlockNext: null
};

/* ---------------- fluxo ---------------- */
function enterMenu() {
  Game.state = 'menu';
  Game.menuIndex = 0;
  Game.banner = null;
  Game.cutscene = null;
  Game.confirmNew = false;
  Game.shopMsg = null;
  AudioSys.droneStop();
  AudioSys.stopSpeech();
}

function newGame() {
  saveData.chapter = 0;
  persist();
  Game.unlocked = computeUnlocked();
  /* A abertura da casa (ouija) já contou o desaparecimento. Começa direto
     na primeira fase, com Pedricoph acordando depois da árvore. */
  startChapter(0);
}

function startChapter(idx) {
  Game.levelIndex = clamp(idx, 0, LEVELS.length - 1);
  Game.unlocked = computeUnlocked();
  const def = LEVELS[Game.levelIndex];
  startCutscene(def.intro, def.theme, def.name, () => askHelperThenStart());
}

/* Em cada fase o jogador escolhe UM ajudante resgatado para apoiar Pedricoph. */
function askHelperThenStart() {
  const def = LEVELS[Game.levelIndex];
  const avail = computeUnlocked().filter(id => id !== 'renato' && HELPERS[id]);
  const saved = saveData.helpers ? saveData.helpers[def.id] : null;
  if (!avail.length) {
    startLevel(Game.levelIndex);
    return;
  }
  let pick = avail.indexOf(saved);
  if (pick < 0) pick = 0;
  Game.helperPick = { options: avail, index: pick, levelIndex: Game.levelIndex, done: () => startLevel(Game.levelIndex) };
  Game.state = 'helper';
  AudioSys.droneStop();
  AudioSys.stopSpeech();
}

function startCutscene(key, theme, title, done) {
  const lines = STORY[key] || [{ s: 'narrator', t: '...' }];
  Game.cutscene = {
    key, lines, i: 0, chars: 0, t: 0,
    theme, title, done,
    spokeI: -1, blipT: 0
  };
  Game.state = 'cutscene';
  Game.banner = null;
  AudioSys.droneStop();
  AudioSys.stopSpeech();
}

function endCutscene() {
  const c = Game.cutscene;
  Game.cutscene = null;
  AudioSys.stopSpeech();
  const cb = c && c.done;
  if (cb) cb();
  else enterMenu();
}

function startLevel(idx) {
  const def = LEVELS[idx];
  Game.levelIndex = idx;
  Game.levelDef = def;
  Game.unlocked = computeUnlocked();

  Game.platforms = def.platforms.map(p => ({
    x: p.x, y: p.y, w: p.w, h: p.h, type: p.type,
    move: p.move ? { amp: p.move.amp, speed: p.move.speed } : null,
    baseY: p.y, prevY: p.y, phase: p.move ? (p.move.phase || 0) : 0
  }));

  Game.enemies = def.enemies.map(e => makeEnemy(e.kind, e.x, e.y, idx));
  def.enemies.forEach((d, i) => {
    const e = Game.enemies[i];
    if (e && e.w != null && d.kind === 'walker') {
      const r = d.range || 130;
      if (d.range) { e.minX = d.x - r; e.maxX = d.x + r; }
    }
  });

  const mask = saveData.stars[def.id] || 0;
  Game.stars = def.stars.map((s, i) => ({
    x: s.x, y: s.y, base: s.y, pulse: i * 2.1, taken: !!(mask & (1 << i))
  }));

  Game.pickups = (def.pickups || []).map(p => ({
    x: p.x, y: p.y, base: p.y, type: p.type, amount: p.amount || 1,
    bob: rnd(0, 6), taken: false
  }));

  Game.hazards = (def.hazards || []).map(h => ({
    kind: h.kind, x: h.x, t: h.phase || 0,
    period: h.period || 3.2, warn: 0, life: 0, dmg: 0, dead: false
  }));

  Game.projectiles = [];
  Game.particles = [];
  Game.texts = [];
  Game.boss = null;
  Game.bossActive = false;
  Game.bossDefeated = false;
  Game.arenaWall = null;
  Game.clearTimer = 0;
  Game.hitStop = 0;
  Game.slowMo = 0;
  Game.deadT = 0;
  Game.camX = def.reverse ? def.width - W : 0;
  Game.stage2Shown = false;
  Game.stageIndex = 0;
  Game.stageFade = 0;
  Game.stageGates = stageListFor(def);
  Game.stageGate = Game.stageGates[0] || null;
  Game.shake = 0;
  Game.flash = 0;
  Game.banner = { title: def.name, sub: def.objective, t: 4.4, age: 0 };
  Game.hintT = 8;
  Game.helperCd = 0;
  Game.drone = null;

  const p = new Player(def.reverse ? def.width - 140 : 70, GROUND - 48, 'renato');
  p.safe = { x: p.x, y: GROUND - 48 };
  Game.player = p;

  /* ajudante escolhido para esta fase (saves antigos podem nao ter) */
  const avail = computeUnlocked().filter(id => id !== 'renato' && HELPERS[id]);
  const savedHelper = saveData.helpers ? saveData.helpers[def.id] : null;
  Game.helper = avail.indexOf(savedHelper) !== -1 ? savedHelper : (avail[0] || null);
  if (Game.helper && !savedHelper) {
    saveData.helpers[def.id] = Game.helper;
    persist();
  }

  Game.state = 'play';
  AudioSys.droneStart(def.theme);
  AudioSys.stopSpeech();
}

function restartLevel() {
  if (Game.levelDef == null) { enterMenu(); return; }
  startLevel(Game.levelIndex);
}

/* Define as etapas (atos) de uma fase. Fases antigas com stage2 continuam
   funcionando; fases novas podem usar def.stages com 2, 3 ou mais atos. */
function stageListFor(def) {
  if (!def) return [];
  if (def.stages && def.stages.length) {
    return def.stages.map((s, i) => ({
      x: s.x,
      title: s.title || ('ETAPA ' + (i + 2)),
      sub: s.sub || def.stage2Sub || 'A lenda muda. Continue em frente.',
      theme: s.theme || null
    }));
  }
  if (def.stage2) {
    return [{
      x: def.stage2.x,
      title: 'ETAPA 2',
      sub: def.stage2Sub || 'A lenda fica mais forte daqui pra frente.',
      theme: def.stage2Theme || null
    }];
  }
  return [];
}

function stageCount() {
  return 1 + (Game.stageGates ? Game.stageGates.length : 0);
}

function finishLevel() {
  const def = Game.levelDef;
  const wasUnlocked = Game.unlocked.slice();
  saveData.chapter = Math.max(saveData.chapter, Game.levelIndex + 1);
  const levelStars = bitCount(saveData.stars[def.id] || 0);
  addCoins(10 + levelStars * 5);
  persist();
  Game.unlocked = computeUnlocked();
  AudioSys.droneStop();

  const isLast = Game.levelIndex >= LEVELS.length - 1;
  const rescueNew = !!def.rescue && wasUnlocked.indexOf(def.rescue) === -1;
  const goNext = () => {
    if (isLast) {
      saveData.chapter = LEVELS.length;
      persist();
      Game.state = 'credits';
      AudioSys.clear();
    } else {
      startChapter(Game.levelIndex + 1);
    }
  };
  const after = () => {
    if (rescueNew) {
      showUnlock(def.rescue, goNext);
    } else {
      goNext();
    }
  };
  startCutscene(def.outro, def.theme, isLast ? 'Fim do Episódio' : def.name, after);
}

function showUnlock(id, next) {
  Game.state = 'unlock';
  Game.unlock = { id, next, t: 0, trex: id === 'trex' };
  Game.unlockChar = id;
  Game.unlockNext = next;
  AudioSys.unlock();
}

function playerDie() {
  Game.state = 'dead';
  Game.deadT = 0;
  Game.shake = 18;
  Game.flash = 0.4;
  Game.flashColor = '#6a0a0a';
  AudioSys.die();
  AudioSys.droneStop();
  Game.banner = null;
}

/* ---------------- update ---------------- */
function updatePlay(dt) {
  /* micro-congelamento no impacto (hit-stop) para dar peso aos golpes */
  if (Game.hitStop > 0) {
    Game.hitStop = Math.max(0, Game.hitStop - dt);
    return;
  }
  updatePlatforms(dt);
  updatePlayer(dt);
  if (Game.state !== 'play') return;
  updateStageGate(dt);
  updateEnemies(dt);
  updateBoss(dt);
  updateProjectiles(dt);
  updateHazards(dt);
  updatePickups(dt);
  updateStars(dt);
  updateHelper(dt);
  updateParticles(dt);
  updateBanner(dt);
  updateCamera(dt);
  Game.hintT = Math.max(0, (Game.hintT || 0) - dt);
  Game.stageFade = Math.max(0, (Game.stageFade || 0) - dt * 1.4);

  /* dispara quando o corpo inteiro já entrou na arena (evita nascer preso atrás da parede) */
  const arenaStart = Game.levelDef.arena.start;
  const enteredArena = Game.levelDef.reverse ? Game.player.x < arenaStart : Game.player.x > arenaStart;
  if (!Game.boss && !Game.bossDefeated && Game.player && enteredArena) {
    spawnBoss();
  }

  if (Game.boss && Game.boss.dead && Game.state === 'play') {
    Game.clearTimer -= dt;
    if (Game.clearTimer <= 0) finishLevel();
  }
}

/* Atravessa as etapas: restaura vida/munição, troca o clima e avisa o jogador. */
function updateStageGate(dt) {
  const p = Game.player;
  if (!p) return;
  const gates = Game.stageGates;
  if (!gates || !gates.length) return;
  const gate = gates[Game.stageIndex];
  if (!gate) return;
  const passed = Game.levelDef.reverse ? p.x < gate.x : p.x > gate.x;
  if (!passed) return;
  Game.stageIndex++;
  Game.stage2Shown = Game.stageIndex >= 1;
  p.hp = p.stats.hp;
  p.ammo = p.stats.ammo;
  p.grenades = p.stats.grenades;
  p.safe = { x: clamp(p.x, 0, Game.levelDef.width - p.w), y: p.y };
  Game.banner = {
    title: gate.title,
    sub: gate.sub,
    t: 3.6, age: 0
  };
  Game.stageFade = 0.75;
  Game.stageGate = gates[Game.stageIndex] || null;
  addText(p.x + p.w / 2, p.y - 26, 'VIDA E MUNICAO RESTAURADAS', '#ffe07a');
  spawnBurst(p.x + p.w / 2, p.y + p.h / 2, 16, '#ffe07a', { max: 220 });
  AudioSys.unlock();
}

function updateCamera(dt) {
  let target;
  if (Game.bossActive) {
    target = Game.levelDef.reverse ? 0 : Game.levelDef.width - W;
  } else {
    const p = Game.player;
    target = clamp(p.x + p.w / 2 - W * 0.42, 0, Game.levelDef.width - W);
  }
  Game.camX = lerp(Game.camX, target, Math.min(1, dt * 12));
  Game.camX = clamp(Game.camX, 0, Game.levelDef.width - W);
}

/* ---------------- desenho ---------------- */
function drawPlay() {
  const def = Game.levelDef;
  const theme = def ? levelThemeAt(def, Game.camX + W / 2) : 'forest';
  let shx = 0, shy = 0;
  if (Game.shake > 0.2) {
    shx = rnd(-1, 1) * Game.shake;
    shy = rnd(-1, 1) * Game.shake * 0.7;
  }

  ctx.save();
  ctx.translate(shx, shy);
  drawLevelBackdrop(def, Game.camX, Game.time);

  ctx.save();
  ctx.translate(-Math.round(Game.camX), 0);

  for (const pl of Game.platforms) {
    if (!inView(pl.x, pl.w, 120)) continue;
    drawPlatform(pl);
  }
  drawArenaBarrier();
  drawStageGate();
  if (theme === 'mansion' && Game.levelDef.id === 'casarao') drawTiedHostage(Game.levelDef.width - 104, GROUND, Game.time);
  drawStars();
  drawPickups();
  drawHazards();
  for (const e of Game.enemies) {
    if (!inView(e.x - e.w, e.w * 2, 160)) continue;
    drawEnemy(e);
  }
  drawBoss();
  drawPlayer(Game.player);
  drawHelperWorld();
  for (const pr of Game.projectiles) {
    if (!inView(pr.x - 40, 80, 60)) continue;
    drawProjectile(pr);
  }
  drawParticles();
  drawFloatingTexts();

  ctx.restore();
  ctx.restore();

  if (Game.lowFx) Tex.atmosphereLite(theme, Game.camX, Game.player, Game.time);
  else Tex.atmosphere(theme, Game.camX, Game.player, Game.time);
  if ((Game.stageFade || 0) > 0) {
    ctx.save();
    ctx.globalAlpha = clamp(Game.stageFade, 0, 0.8);
    ctx.fillStyle = '#03050a';
    ctx.fillRect(0, 0, W, H);
    ctx.restore();
  }
  const hpRatio = Game.player && Game.player.stats ? Game.player.hp / Game.player.stats.hp : 1;
  if (Game.state === 'play' && Game.player && !Game.player.dead && hpRatio < 0.3) {
    const pulse = 0.5 + 0.5 * Math.sin(Game.time * 5.5);
    const danger = ctx.createRadialGradient(W / 2, H / 2, H * 0.25, W / 2, H / 2, H * 0.85);
    danger.addColorStop(0, 'rgba(120,10,5,0)');
    danger.addColorStop(1, 'rgba(140,10,5,' + (0.16 + pulse * 0.12) + ')');
    ctx.fillStyle = danger;
    ctx.fillRect(0, 0, W, H);
  }

  if (Game.flash > 0) {
    ctx.save();
    ctx.globalAlpha = clamp(Game.flash, 0, 0.85);
    ctx.fillStyle = Game.flashColor;
    ctx.fillRect(0, 0, W, H);
    ctx.restore();
  }

  drawHUD();
  drawTouchControls();
  if (Game.state === 'play' && Game.player && !Game.player.dead) drawReticle();
}

/* ---- terreno orgânico no estilo pixel art do jogo original ---- */
const TERRAIN_GRASS = {
  forest: ['#24461b', '#356b26', '#4f8f33', '#6fb247'],
  witch: ['#2d2140', '#4a3560', '#6f4f8c', '#9670b5'],
  farm: ['#3f421a', '#63681f', '#8a8a2f', '#b5a844'],
  cave: ['#3a2620', '#5a3a30', '#7e4e3c', '#a86a4a'],
  infernal: ['#3f140d', '#69200f', '#94351a', '#c25227'],
  gold: ['#4d4118', '#77601f', '#a88528', '#d6ae3c'],
  hospital: ['#2b3636', '#3f5250', '#5c716c', '#7e938a'],
  mansion: ['#241a28', '#3d2a44', '#5a3d5e', '#7a5877']
};

function terrainTexture(theme) {
  if (theme === 'forest' || theme === 'witch' || theme === 'farm' || theme === 'mansion') return Tex.ground(theme);
  return Tex.rock(theme);
}

function drawOrganicTerrain(pl, theme) {
  const x = pl.x, y = pl.y, w = pl.w;
  if (w <= 0) return;
  const solid = pl.type === 'solid';
  const low = !!Game.lowFx;
  const rng = mulberry32(((x * 13 + y * 7) | 0) + 23);
  const thick = solid ? pl.h : 20 + Math.floor(rng() * 10);
  const segs = Math.max(2, Math.round(thick / 18));
  const taper = solid ? Math.min(16, Math.max(4, thick * 0.13)) : 0;
  const jags = [];
  for (let i = 0; i <= segs; i++) jags.push(rng() * 5 - 2.5);

  ctx.save();
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x + w, y);
  /* borda direita irregular, afunilando como encosta */
  for (let i = 1; i <= segs; i++) {
    ctx.lineTo(x + w + 1 + jags[i] - taper * (i / segs), y + thick * i / segs);
  }
  /* base com lóbulos, como pedra/terra quebrada */
  for (let i = segs; i >= 0; i--) {
    const t = i / segs;
    const bx = (x + taper) + (w - taper * 2) * t;
    let by = y + thick;
    if (i > 0 && i < segs) by += rng() * 7 - 3;
    ctx.lineTo(bx, by);
  }
  /* borda esquerda irregular */
  for (let i = segs - 1; i >= 1; i--) {
    ctx.lineTo(x - 1 - jags[i] + taper * (i / segs), y + thick * i / segs);
  }
  ctx.closePath();

  ctx.save();
  ctx.clip();
  if (Game.lowFxMax) {
    /* modo leve máximo: terreno chapado, sem textura/pedras/raízes */
    const cols = TERRAIN_GRASS[theme] || TERRAIN_GRASS.forest;
    ctx.fillStyle = cols[1];
    ctx.fillRect(x - 12, y - 12, w + 24, thick + 28);
    ctx.fillStyle = 'rgba(0,0,0,0.22)';
    ctx.fillRect(x, y + Math.min(14, thick * 0.42), w, thick);
    ctx.fillStyle = cols[2];
    ctx.fillRect(x, y, w, 2);
    for (let gx = x + 2; gx < x + w - 2; gx += 14) {
      const gh = 3 + ((gx * 7919) % 5);
      ctx.fillStyle = cols[((gx / 14) | 0) % cols.length];
      ctx.fillRect(Math.round(gx), Math.round(y - gh), 2, gh + 1);
    }
    ctx.restore();
    ctx.strokeStyle = 'rgba(5,7,5,0.42)';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.restore();
    return;
  }
  ctx.fillStyle = terrainTexture(theme);
  ctx.fillRect(x - 12, y - 12, w + 24, thick + 28);

  const g = ctx.createLinearGradient(0, y, 0, y + Math.min(thick, 260));
  if (solid) {
    g.addColorStop(0, 'rgba(0,0,0,0)');
    g.addColorStop(0.45, 'rgba(0,0,0,0.16)');
    g.addColorStop(1, 'rgba(0,0,0,0.72)');
  } else {
    g.addColorStop(0, 'rgba(255,240,210,0.10)');
    g.addColorStop(0.4, 'rgba(0,0,0,0)');
    g.addColorStop(1, 'rgba(0,0,0,0.64)');
  }
  ctx.fillStyle = g;
  ctx.fillRect(x - 2, y, w + 4, thick + 8);
  /* faixa de terra iluminada logo abaixo da grama */
  ctx.fillStyle = 'rgba(255,236,196,0.07)';
  ctx.fillRect(x, y, w, Math.min(10, thick));
  /* placas de musgo na encosta */
  if (solid) {
    ctx.save();
    ctx.globalAlpha = 0.16;
    ctx.fillStyle = (TERRAIN_GRASS[theme] || TERRAIN_GRASS.forest)[1];
    const patches = low ? 1 : Math.max(1, Math.floor(w / 90));
    for (let i = 0; i < patches; i++) {
      const mx = x + 8 + rng() * Math.max(1, w - 16);
      const my = y + 10 + rng() * Math.max(1, Math.min(24, thick - 12));
      ctx.fillRect(Math.round(mx), Math.round(my), 4 + rng() * 5, 2 + rng() * 3);
    }
    ctx.restore();
  }

  /* camadas de terra/rocha e rachaduras para quebrar o paredão reto */
  if (solid) {
    const bands = low ? 2 : 4;
    for (let i = 0; i < bands; i++) {
      const sy = y + 20 + i * Math.max(8, (thick - 34) / Math.max(1, bands - 1));
      if (sy > y + thick - 8) break;
      ctx.fillStyle = i % 2 ? 'rgba(0,0,0,0.14)' : 'rgba(255,240,210,0.05)';
      ctx.fillRect(x + taper * 0.4, sy, Math.max(4, w - taper * 0.8), 2);
    }
    ctx.strokeStyle = 'rgba(0,0,0,0.2)';
    ctx.lineWidth = 1;
    const cracks = low ? 1 : Math.max(1, Math.floor(w / 130));
    for (let i = 0; i < cracks; i++) {
      const cx = x + 16 + rng() * Math.max(1, w - 32);
      const cy = y + 10 + rng() * Math.max(1, Math.min(26, thick - 16));
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + rng() * 7 - 3.5, cy + 10 + rng() * 16);
      ctx.stroke();
    }
  }

  /* pedras incrustadas na terra */
  const stones = low ? Math.floor(w / 110) : Math.floor(w / 60);
  for (let i = 0; i < stones; i++) {
    const sx = x + 8 + rng() * Math.max(1, w - 16);
    const sy = y + 6 + rng() * Math.max(1, Math.min(thick - 8, 40));
    const ss = 2 + rng() * 4;
    ctx.fillStyle = 'rgba(0,0,0,0.32)';
    ctx.fillRect(Math.round(sx + 1), Math.round(sy + 1), Math.round(ss), Math.round(ss * 0.8));
    ctx.fillStyle = theme === 'gold' ? 'rgba(214,174,60,0.5)'
      : theme === 'hospital' ? 'rgba(140,165,160,0.45)'
      : 'rgba(150,140,120,0.42)';
    ctx.fillRect(Math.round(sx), Math.round(sy), Math.round(ss), Math.round(ss * 0.7));
  }
  ctx.restore();

  /* contorno escuro */
  ctx.strokeStyle = 'rgba(5,7,5,0.45)';
  ctx.lineWidth = 1;
  ctx.stroke();

  /* luz na borda superior */
  ctx.fillStyle = 'rgba(255,246,214,0.16)';
  ctx.fillRect(x + 1, y, w - 2, 1.5);
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.fillRect(x, y + 1.5, w, 1);

  /* franja de grama/musgo em blocos de pixel */
  const cols = TERRAIN_GRASS[theme] || TERRAIN_GRASS.forest;
  const step = low ? 12 : 6;
  for (let gx = x + 2; gx < x + w - 2; gx += step + rng() * 4) {
    const gh = 3 + rng() * (solid ? 10 : 8);
    const px = Math.round(gx);
    ctx.fillStyle = cols[(rng() * cols.length) | 0];
    ctx.fillRect(px, Math.round(y - gh), 2, Math.round(gh) + 1);
    if (rng() > 0.55) {
      ctx.fillRect(px + 2, Math.round(y - gh * 0.55), 2, Math.max(1, Math.round(gh * 0.55)));
    }
  }

  /* raízes, estalactites e cristais pendurados */
  if (!solid) {
    const isTree = theme === 'forest' || theme === 'witch' || theme === 'mansion';
    const count = Math.max(1, Math.floor(w / (low ? 130 : 80)));
    for (let i = 0; i < count; i++) {
      const rx = x + 12 + rng() * Math.max(1, w - 24);
      if (isTree) {
        ctx.strokeStyle = 'rgba(8,6,4,0.5)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(rx, y + 12);
        ctx.quadraticCurveTo(rx + rng() * 8 - 4, y + 22 + rng() * 8, rx + rng() * 10 - 5, y + 32 + rng() * 12);
        ctx.stroke();
      } else {
        const len = 5 + rng() * 10;
        ctx.fillStyle = theme === 'gold' ? 'rgba(214,174,60,0.55)' : 'rgba(20,14,14,0.65)';
        ctx.beginPath();
        ctx.moveTo(rx - 3, y + 16);
        ctx.lineTo(rx, y + 16 + len);
        ctx.lineTo(rx + 3, y + 16);
        ctx.closePath();
        ctx.fill();
      }
    }
    if (!low && (theme === 'gold' || theme === 'cave')) {
      for (let i = 0; i < Math.max(1, Math.floor(w / 90)); i++) {
        const cx2 = x + 10 + rng() * Math.max(1, w - 20);
        const cy2 = y + 5 + rng() * 9;
        ctx.fillStyle = theme === 'gold' ? 'rgba(255,214,110,0.7)' : 'rgba(255,120,80,0.55)';
        ctx.fillRect(Math.round(cx2), Math.round(cy2), 2, 3);
      }
    }
  }
  ctx.restore();
}

function drawPlatform(pl) {
  if (pl.invisible) return;
  const theme = levelThemeAt(Game.levelDef, pl.x + pl.w / 2);
  drawOrganicTerrain(pl, theme);

  if (pl.move) {
    const x = pl.x, y = pl.y, w = pl.w;
    const rope = ctx.createLinearGradient(0, y - 70, 0, y);
    rope.addColorStop(0, 'rgba(190,180,150,0)');
    rope.addColorStop(1, 'rgba(190,180,150,0.20)');
    ctx.strokeStyle = rope;
    ctx.setLineDash([3, 5]);
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x + w / 2, y);
    ctx.lineTo(x + w / 2, y - 70);
    ctx.stroke();
    ctx.setLineDash([]);
  }
}


function drawStageGate() {
  const gate = Game.stageGate;
  if (!gate) return;
  const open = Game.stage2Shown;
  const time = Game.time;
  ctx.save();
  ctx.translate(gate.x, GROUND);
  /* arco de pedra */
  ctx.fillStyle = '#1c1712';
  ctx.fillRect(-54, -86, 9, 86);
  ctx.fillRect(45, -86, 9, 86);
  ctx.fillStyle = '#33291e';
  ctx.fillRect(-54, -86, 3, 86);
  ctx.fillRect(45, -86, 3, 86);
  ctx.fillStyle = '#241c14';
  ctx.fillRect(-58, -96, 116, 12);
  /* estandarte */
  ctx.fillStyle = open ? 'rgba(88,68,40,0.86)' : 'rgba(124,38,30,0.92)';
  ctx.beginPath();
  ctx.moveTo(-34, -86); ctx.lineTo(34, -86); ctx.lineTo(30, -52);
  ctx.lineTo(0, -58); ctx.lineTo(-30, -52); ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.4)';
  ctx.lineWidth = 1;
  ctx.stroke();
  /* numeral romano da etapa que começa: II, III... */
  const stageNo = (Game.stageIndex || 0) + 2;
  const bars = Math.max(2, Math.min(5, stageNo));
  const bw = 5, bgap = 6;
  const numW = bars * bw + (bars - 1) * bgap;
  ctx.fillStyle = open ? 'rgba(255,230,170,0.5)' : '#ffd98a';
  for (let i = 0; i < bars; i++) {
    ctx.fillRect(-numW / 2 + i * (bw + bgap), -79, bw, 19);
  }
  /* tochas */
  for (const s of [-1, 1]) {
    const tx = s * 64;
    ctx.fillStyle = '#2a1f16';
    ctx.fillRect(tx - 2, -58, 5, 58);
    const fl = 0.75 + Math.sin(time * 8 + s * 1.7) * 0.25;
    ctx.fillStyle = 'rgba(255,150,50,0.22)';
    ctx.beginPath(); ctx.arc(tx + 0.5, -64, 14 * fl, 0, 7); ctx.fill();
    ctx.fillStyle = '#ffca5a';
    ctx.beginPath(); ctx.arc(tx + 0.5, -64, 4 * fl, 0, 7); ctx.fill();
  }
  ctx.restore();
}

function drawArenaBarrier() {
  const wall = Game.arenaWall, b = Game.boss;
  if (!wall || !b) return;
  const alpha = b.dead ? Math.max(0, 1 - b.deadT / 1.4) : 1;
  if (alpha <= 0) return;

  const theme = Game.levelDef ? Game.levelDef.theme : 'forest';
  const col = theme === 'forest' ? '120,190,90'
    : theme === 'cave' ? '235,90,80'
    : theme === 'witch' ? '190,120,255'
    : theme === 'infernal' ? '255,120,60' : '255,210,100';
  const cx = wall.x + wall.w / 2;
  const top = GROUND - 190;

  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.globalCompositeOperation = 'lighter';

  const g = ctx.createLinearGradient(0, GROUND, 0, top - 70);
  g.addColorStop(0, 'rgba(' + col + ',0.20)');
  g.addColorStop(0.45, 'rgba(' + col + ',0.08)');
  g.addColorStop(1, 'rgba(' + col + ',0)');
  ctx.fillStyle = g;
  ctx.fillRect(wall.x - 26, top - 70, wall.w + 52, GROUND - (top - 70));

  ctx.lineWidth = 1.5;
  ctx.strokeStyle = 'rgba(' + col + ',0.38)';
  for (let i = 0; i < 4; i++) {
    const ox = wall.x + 2 + i * (wall.w - 4) / 3;
    const ph = Game.time * 1.6 + i * 1.7;
    ctx.beginPath();
    for (let y = GROUND; y >= top; y -= 8) {
      const wob = Math.sin(y * 0.05 + ph) * 4 * (0.3 + (GROUND - y) / 180);
      if (y === GROUND) ctx.moveTo(ox + wob, y);
      else ctx.lineTo(ox + wob, y);
    }
    ctx.stroke();
  }

  for (let i = 0; i < 5; i++) {
    const y = GROUND - 38 - i * 28;
    const pulse = 0.4 + 0.6 * Math.sin(Game.time * 3 + i * 1.3);
    ctx.globalAlpha = alpha * (0.28 + pulse * 0.45);
    ctx.fillStyle = 'rgb(' + col + ')';
    ctx.beginPath();
    ctx.arc(cx + Math.sin(Game.time * 1.7 + i) * 3, y, 2.2, 0, 7);
    ctx.fill();
  }

  ctx.globalAlpha = alpha * 0.14;
  ctx.fillStyle = 'rgb(' + col + ')';
  ctx.fillRect(wall.x, top, wall.w, GROUND - top);
  ctx.restore();
}

function drawTiedHostage(x, y, t) {
  const sway = Math.sin(t * 1.3) * 1.4;
  ctx.save();
  ctx.translate(x, y);

  /* poste */
  ctx.fillStyle = '#2e2118';
  ctx.fillRect(-4, -84, 9, 84);
  ctx.fillStyle = '#4a3424';
  ctx.fillRect(-4, -84, 3, 84);
  ctx.fillStyle = '#1a120c';
  ctx.fillRect(3, -84, 2, 84);

  /* sombra */
  ctx.fillStyle = 'rgba(0,0,0,0.32)';
  ctx.beginPath(); ctx.ellipse(-16, 1, 16, 4, 0, 0, 7); ctx.fill();

  /* garoto amarrado, de frente para a arena */
  ctx.save();
  ctx.translate(-16 + sway * 0.3, 0);

  /* pernas */
  ctx.fillStyle = '#3a4a72';
  ctx.fillRect(-8, -22, 6, 22);
  ctx.fillRect(1, -22, 6, 22);
  ctx.fillStyle = '#241c16';
  ctx.fillRect(-11, -5, 11, 5);
  ctx.fillRect(-1, -5, 11, 5);

  /* tronco */
  ctx.fillStyle = '#b8c4d0';
  ctx.fillRect(-9, -44, 19, 25);
  ctx.fillStyle = '#8a97a6';
  ctx.fillRect(-9, -44, 4, 25);

  /* bracos puxados para tras */
  ctx.fillStyle = '#c9a07a';
  ctx.fillRect(-12, -40, 4, 15);
  ctx.fillRect(8, -40, 4, 15);

  /* cabeca */
  ctx.fillStyle = '#d8b07a';
  ctx.fillRect(-7, -60, 15, 16);
  ctx.fillStyle = '#e8c45a';
  ctx.fillRect(-7, -62, 15, 6);
  ctx.fillRect(-9, -60, 3, 11);
  ctx.fillStyle = '#2a1c12';
  ctx.fillRect(-4, -54, 2, 2);
  ctx.fillRect(2, -54, 2, 2);
  ctx.fillStyle = '#7a2a24';
  ctx.fillRect(-3, -49, 6, 2);

  /* cordas no tronco e nos pulsos */
  ctx.strokeStyle = '#c8a870';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(-11, -36); ctx.lineTo(10, -38); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-11, -29); ctx.lineTo(10, -31); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-12, -26); ctx.lineTo(12, -26); ctx.stroke();
  ctx.restore();

  /* corda ligando o garoto ao poste */
  ctx.strokeStyle = '#b89a68';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(2, -36);
  ctx.quadraticCurveTo(8, -32, 0, -30);
  ctx.stroke();

  ctx.restore();
}

function drawParticles() {
  for (const pt of Game.particles) {
    if (!inView(pt.x, 0, 50)) continue;
    ctx.globalAlpha = clamp(pt.life / pt.max, 0, 1);
    ctx.fillStyle = pt.color;
    const s = pt.size;
    ctx.fillRect(pt.x - s / 2, pt.y - s / 2, s, s);
  }
  ctx.globalAlpha = 1;
}

function drawFloatingTexts() {
  ctx.save();
  ctx.textAlign = 'center';
  ctx.font = 'bold 12px ' + UI.uiFont;
  for (const tx of Game.texts) {
    if (!inView(tx.x - 140, 280, 40)) continue;
    ctx.globalAlpha = clamp(tx.t / tx.max, 0, 1);
    ctx.fillStyle = 'rgba(0,0,0,0.6)';
    ctx.fillText(tx.text, tx.x + 1, tx.y + 1);
    ctx.fillStyle = tx.color;
    ctx.fillText(tx.text, tx.x, tx.y);
  }
  ctx.restore();
}

/* ---------------- loop ---------------- */
function update(dt) {
  if (Input.hit('KeyM')) {
    saveData.muted = !saveData.muted;
    AudioSys.muted = saveData.muted;
    persist();
    if (saveData.muted) {
      AudioSys.stopSpeech();
      AudioSys.droneStop();
    } else {
      AudioSys.uiSelect();
      if (Game.state === 'play' && Game.levelDef) AudioSys.droneStart(Game.levelDef.theme);
    }
    Game.banner = { title: saveData.muted ? 'SOM DESLIGADO' : 'SOM LIGADO', t: 1.2, age: 0 };
  }
  if (Input.hit('KeyT')) {
    saveData.tts = !saveData.tts;
    AudioSys.tts = saveData.tts;
    persist();
    if (saveData.tts) AudioSys.say('Dublagem ligada. A mata está te ouvindo.', 'narrator');
    else AudioSys.stopSpeech();
    Game.banner = { title: saveData.tts ? 'DUBLAGEM LIGADA' : 'DUBLAGEM DESLIGADA', sub: saveData.tts ? 'vozes em português' : 'apenas efeitos', t: 1.6, age: 0 };
  }
  switch (Game.state) {
    case 'menu': updateMenu(); break;
    case 'lendas': updateLendas(); break;
    case 'hunters': updateHunters(); break;
    case 'shop': updateShop(); break;
    case 'settings': updateSettings(); break;
    case 'bosses': updateBosses(); break;
    case 'howto': updateHowto(); break;
    case 'cutscene': updateCutscene(dt); break;
    case 'helper': updateHelperPick(); break;
    case 'play':
      if (Input.hit('Escape')) {
        Game.state = 'paused';
        AudioSys.uiSelect();
      } else {
        updatePlay(dt);
      }
      break;
    case 'paused': updatePaused(); break;
    case 'dead': updateDead(); break;
    case 'unlock': updateUnlock(); break;
    case 'credits': updateCredits(); break;
  }
  Game.shake = Math.max(0, Game.shake - dt * 24);
  Game.flash = Math.max(0, Game.flash - dt * 2.2);
}

function draw() {
  ctx.clearRect(0, 0, W, H);
  switch (Game.state) {
    case 'menu': drawMenu(); break;
    case 'lendas': drawLendas(); break;
    case 'hunters': drawHunters(); break;
    case 'shop': drawShop(); break;
    case 'settings': drawSettings(); break;
    case 'bosses': drawBosses(); break;
    case 'howto': drawHowto(); break;
    case 'cutscene': drawCutscene(); break;
    case 'helper': drawHelperPick(); break;
    case 'play': drawPlay(); break;
    case 'paused': drawPlay(); drawPaused(); break;
    case 'dead': drawPlay(); drawDead(); break;
    case 'unlock': drawUnlock(); break;
    case 'credits': drawCredits(); break;
    default: drawMenu(); break;
  }
}

let lastFrame = performance.now();
function frame(now) {
  let dt = (now - lastFrame) / 1000;
  lastFrame = now;
  if (dt > 0.05) dt = 0.05;
  if (dt < 0) dt = 0;
  try {
    Game.time += dt;
    update(dt);
    /* no modo leve máximo desenha em 30 fps (atualiza a física em 60) */
    Game._drawFlip = !Game._drawFlip;
    if (!Game.lowFxMax || Game._drawFlip) draw();
    window.__framesDrawn = (window.__framesDrawn || 0) + 1;
    /* Só esconde o "Carregando..." depois do primeiro quadro desenhado de
       verdade. Se o canvas falhar, a mensagem continua visível. */
    if (window.__framesDrawn === 1 && window.__hideBoot) window.__hideBoot();
  } catch (e) {
    window.__lastErr = String(e && (e.stack || e.message || e));
    if ((window.__framesDrawn || 0) < 3 && window.__showBootError) {
      window.__showBootError(window.__lastErr);
    }
  }
  Input.endFrame();
  requestAnimationFrame(frame);
}

function boot() {
  resizeCanvas();
  window.addEventListener('resize', resizeCanvas);
  if (window.visualViewport) window.visualViewport.addEventListener('resize', resizeCanvas);
  window.addEventListener('orientationchange', function () {
    setTimeout(resizeCanvas, 150);
  });
  Input.init();
  AudioSys.muted = !!saveData.muted;
  AudioSys.tts = !!saveData.tts;
  Game.lowFx = computeLowFx();
  Game.lowFxMax = saveData.lowFx === true;
  Game.unlocked = computeUnlocked();
  enterMenu();
  /* Cutscene de abertura (casa abandonada / ouija) antes do menu, na
     primeira vez que o jogo roda. Pode ser pulada com ESC. */
  let noOpening = false;
  try { noOpening = new URLSearchParams(location.search).get('nointro') === '1'; } catch (e) {}
  if (!noOpening && !saveData.openingSeen) {
    saveData.openingSeen = true;
    persist();
    startCutscene('casa', 'mansion', 'A Casa Abandonada', () => enterMenu());
  }
  window.__gameBooted = true;
  /* Alguns WebViews informam o tamanho da tela só depois do primeiro layout. */
  setTimeout(resizeCanvas, 120);
  setTimeout(resizeCanvas, 800);
  requestAnimationFrame(frame);
  watchCanvas();
}

/* Se o canvas ficar totalmente preto (GPU/WebView problemáticos), tenta
   forçar uma camada de composição e, se ainda assim não houver nada,
   avisa na tela em vez de deixar o jogador no escuro. */
function canvasLooksEmpty() {
  try {
    for (let gy = 0; gy < 4; gy++) {
      for (let gx = 0; gx < 5; gx++) {
        const d = ctx.getImageData(
          Math.floor(W * (gx + 0.5) / 5),
          Math.floor(H * (gy + 0.5) / 4), 1, 1).data;
        if (d[0] + d[1] + d[2] > 10) return false;
      }
    }
    return true;
  } catch (e) {
    return false;
  }
}

function watchCanvas() {
  setTimeout(function () {
    if (!canvas) return;
    if (!canvasLooksEmpty()) return;
    try { canvas.style.transform = 'translateZ(0)'; } catch (e) {}
    /* Pede ao APK para renderizar por software (contorna GPU/WebView ruim). */
    try {
      if (window.AndroidGame && AndroidGame.softwareMode) AndroidGame.softwareMode();
    } catch (e) {}
    try { draw(); } catch (e) {}
    setTimeout(function () {
      if (canvasLooksEmpty()) {
        window.__blackCanvas = true;
        if (window.__showBootError) {
          window.__showBootError('O jogo ligou, mas o desenho nao aparece neste aparelho.\n'
            + 'Envie um print desta tela para podermos corrigir.\n\n'
            + (navigator.userAgent || ''));
        }
        /* Se o modo software resolver, tira o aviso sozinho. */
        let tries = 0;
        const iv = setInterval(function () {
          tries++;
          if (!canvasLooksEmpty()) {
            window.__blackCanvas = false;
            if (window.__hideBoot) window.__hideBoot();
            clearInterval(iv);
          } else if (tries > 12) {
            clearInterval(iv);
          }
        }, 500);
      }
    }, 800);
  }, 1600);
}

boot();
