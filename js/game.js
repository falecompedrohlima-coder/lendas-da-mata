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
  arenaWall: null,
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
  startCutscene('prologo', 'forest', 'O Desaparecimento', () => startChapter(0));
}

function startChapter(idx) {
  Game.levelIndex = clamp(idx, 0, LEVELS.length - 1);
  Game.unlocked = computeUnlocked();
  const def = LEVELS[Game.levelIndex];
  startCutscene(def.intro, def.theme, def.name, () => startLevel(Game.levelIndex));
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
  Game.camX = 0;
  Game.shake = 0;
  Game.flash = 0;
  Game.banner = { title: def.name, sub: def.objective, t: 4.4, age: 0 };
  Game.hintT = 8;

  const p = new Player(def.reverse ? def.width - 140 : 70, GROUND - 48, 'renato');
  p.safe = { x: p.x, y: GROUND - 48 };
  Game.player = p;

  Game.state = 'play';
  AudioSys.droneStart(def.theme);
  AudioSys.stopSpeech();
}

function restartLevel() {
  if (Game.levelDef == null) { enterMenu(); return; }
  startLevel(Game.levelIndex);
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
  const maybeTrex = (next) => {
    if (totalStars() >= 15 && !saveData.trexShown) {
      saveData.trexShown = true;
      persist();
      showUnlock('trex', next);
    } else {
      next();
    }
  };
  const after = () => {
    if (rescueNew) {
      showUnlock(def.rescue, () => maybeTrex(goNext));
    } else {
      maybeTrex(goNext);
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
  updateEnemies(dt);
  updateBoss(dt);
  updateProjectiles(dt);
  updateHazards(dt);
  updatePickups(dt);
  updateStars(dt);
  updateParticles(dt);
  updateBanner(dt);
  updateCamera(dt);
  Game.hintT = Math.max(0, (Game.hintT || 0) - dt);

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

function drawPlatform(pl) {
  if (pl.invisible) return;
  const theme = levelThemeAt(Game.levelDef, pl.x + pl.w / 2);
  const x = pl.x, y = pl.y, w = pl.w, h = pl.h;
  const wood = theme === 'forest' || theme === 'witch';

  if (pl.type === 'solid') {
    /* corpo de terra / rocha texturizado */
    ctx.save();
    ctx.beginPath();
    ctx.rect(x, y, w, h);
    ctx.clip();
    ctx.fillStyle = Tex.ground(theme);
    ctx.fillRect(x, y, w, h);

    /* escurece em profundidade */
    const g = ctx.createLinearGradient(0, y, 0, y + Math.min(h, 260));
    g.addColorStop(0, 'rgba(0,0,0,0)');
    g.addColorStop(0.35, 'rgba(0,0,0,0.24)');
    g.addColorStop(1, 'rgba(0,0,0,0.92)');
    ctx.fillStyle = g;
    ctx.fillRect(x, y, w, h);

    /* bordas laterais em declive */
    const lg = ctx.createLinearGradient(x, 0, x + 26, 0);
    lg.addColorStop(0, 'rgba(0,0,0,0.55)');
    lg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = lg;
    ctx.fillRect(x, y, 26, h);
    const rg = ctx.createLinearGradient(x + w - 26, 0, x + w, 0);
    rg.addColorStop(0, 'rgba(0,0,0,0)');
    rg.addColorStop(1, 'rgba(0,0,0,0.55)');
    ctx.fillStyle = rg;
    ctx.fillRect(x + w - 26, y, 26, h);
    ctx.restore();

    /* capa superior: casca ou pedra */
    ctx.save();
    ctx.beginPath();
    ctx.rect(x, y - 4, w, 20);
    ctx.clip();
    ctx.fillStyle = wood ? Tex.bark(theme) : Tex.rock(theme);
    ctx.fillRect(x, y - 4, w, 20);
    const tg = ctx.createLinearGradient(0, y - 4, 0, y + 16);
    tg.addColorStop(0, 'rgba(255,240,205,0.22)');
    tg.addColorStop(0.4, 'rgba(0,0,0,0)');
    tg.addColorStop(1, 'rgba(0,0,0,0.6)');
    ctx.fillStyle = tg;
    ctx.fillRect(x, y - 4, w, 20);
    ctx.restore();

    /* linha de luz na quina */
    ctx.fillStyle = 'rgba(255,246,214,0.20)';
    ctx.fillRect(x, y, w, 1.2);
    ctx.fillStyle = 'rgba(0,0,0,0.5)';
    ctx.fillRect(x, y + 15, w, 2);

    /* raízes penduradas nas beiradas */
    if (wood) {
      const rng = mulberry32((x * 7 + 13) | 0);
      ctx.strokeStyle = 'rgba(10,8,5,0.55)';
      ctx.lineWidth = 2;
      for (let i = 0; i < 5; i++) {
        const rx = x + 10 + rng() * (w - 20);
        const len = 8 + rng() * 34;
        ctx.beginPath();
        ctx.moveTo(rx, y + 14);
        ctx.quadraticCurveTo(rx + rng() * 10 - 5, y + 14 + len * 0.6, rx + rng() * 14 - 7, y + 14 + len);
        ctx.stroke();
      }
    }

    texTopDetails(x, y, w, theme);
  } else {
    /* plataforma suspensa: madeira ou laje de pedra */
    ctx.save();
    ctx.beginPath();
    ctx.rect(x - 1, y - 1, w + 2, h + 10);
    ctx.clip();
    ctx.fillStyle = Tex.platform(theme);
    ctx.fillRect(x, y, w, h + 6);
    const g = ctx.createLinearGradient(0, y, 0, y + h + 6);
    g.addColorStop(0, 'rgba(255,240,205,0.16)');
    g.addColorStop(0.4, 'rgba(0,0,0,0)');
    g.addColorStop(1, 'rgba(0,0,0,0.62)');
    ctx.fillStyle = g;
    ctx.fillRect(x, y, w, h + 6);
    ctx.restore();

    ctx.fillStyle = 'rgba(255,244,214,0.22)';
    ctx.fillRect(x + 1, y, w - 2, 1.2);

    /* sombra projetada sob a plataforma */
    const sg = ctx.createLinearGradient(0, y + h, 0, y + h + 9);
    sg.addColorStop(0, 'rgba(0,0,0,0.55)');
    sg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = sg;
    ctx.fillRect(x, y + h, w, 9);

    texTopDetails(x, y, w, theme);

    if (pl.move) {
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
    case 'howto': updateHowto(); break;
    case 'cutscene': updateCutscene(dt); break;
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
    case 'howto': drawHowto(); break;
    case 'cutscene': drawCutscene(); break;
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
    draw();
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
  Game.unlocked = computeUnlocked();
  enterMenu();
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
