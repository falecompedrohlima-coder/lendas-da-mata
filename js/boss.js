/* ============================================================
   BOSS — criação, ataques, dano e desenho dos chefes
   ============================================================ */

function spawnBoss() {
  const def = Game.levelDef, cfg = def.boss;
  Game.boss = {
    name: cfg.name,
    hp: cfg.hp, maxHp: cfg.hp,
    w: cfg.w, h: cfg.h,
    x: def.width - 420, y: GROUND,
    minX: def.width - 900 + 90, maxX: def.width - 120,
    speed: cfg.speed,
    attacks: cfg.attacks.slice(),
    palette: cfg.palette, eyes: cfg.eyes,
    floating: !!cfg.floating,
    t: 0, intro: 1.8, hitFlash: 0,
    action: null, actionTimer: 1.5, lastAttack: null,
    dir: -1, enraged: false, dead: false, deadT: 0,
    dy: 0, dvy: 0, bob: 0, alpha: 1
  };
  Game.bossActive = true;
  Game.banner = { title: cfg.name, sub: 'CHEFE DA FASE', t: 3.4, danger: true };
  /* garante que a parede fique sempre atrás do jogador, sem empurrá-lo para fora da arena */
  const p = Game.player;
  const wallX = Math.min(def.arena.wall, (p ? Math.floor(p.x) - 30 : def.arena.wall));
  const wall = { x: wallX, y: 0, w: 18, h: GROUND, type: 'solid', invisible: true };
  Game.platforms.push(wall);
  Game.arenaWall = wall;
  /* suprimentos para a luta */
  Game.pickups.push({ x: def.arena.start + 70, y: GROUND - 34, base: GROUND - 34, type: 'ammo', bob: 0, taken: false });
  Game.pickups.push({ x: def.arena.start + 140, y: GROUND - 34, base: GROUND - 34, type: 'hp', bob: 2, taken: false });
}

/* posição visual do chefe (o corpo flutuante da Bruxa fica acima do pé lógico) */
function bossVisualY(b) {
  return b.y + b.dy - (b.floating ? 26 + Math.sin(b.bob) * 10 : 0);
}

function updateBoss(dt) {
  const b = Game.boss;
  if (!b) return;
  b.t += dt;
  b.bob += dt * 2;
  b.hitFlash = Math.max(0, b.hitFlash - dt);
  if (b.dead) { b.deadT += dt; return; }
  if (b.intro > 0) { b.intro -= dt; if (b.intro <= 0) AudioSys.roar(); return; }

  const p = Game.player;
  if (!p) return;

  if (!b.enraged && b.hp < b.maxHp * 0.5) {
    b.enraged = true;
    b.speed *= 1.4;
    AudioSys.roar();
    Game.shake = Math.max(Game.shake, 12);
    spawnBurst(b.x, bossVisualY(b) - b.h / 2, 34, b.eyes, { max: 320, lifeMax: 1.0 });
    Game.banner = { title: 'FÚRIA', sub: b.name + ' está enfurecido', t: 1.8, danger: true };
  }

  if (!b.action) {
    const dx = (p.x + p.w / 2) - b.x;
    b.dir = sign(dx) || b.dir;
    b.x += clamp(dx, -1, 1) * b.speed * dt;
    b.x = clamp(b.x, b.minX, b.maxX);
  }

  if (b.action) {
    runBossAction(b, dt);
    if (b.action && b.action.t > b.action.dur) {
      b.action = null;
      b.actionTimer = b.enraged ? 0.9 : 1.25;
    }
  } else {
    b.actionTimer -= dt;
    if (b.actionTimer <= 0 && !p.dead) pickBossAction(b);
  }

  if (!p.dead) {
    const box = { x: b.x - b.w / 2, y: bossVisualY(b) - b.h, w: b.w, h: b.h };
    if (overlap(box, p.box())) hurtPlayer(16, b.x);
  }
}

function pickBossAction(b) {
  let name = null;
  for (let i = 0; i < 8; i++) {
    const c = pick(b.attacks);
    if (c !== b.lastAttack) { name = c; break; }
  }
  if (!name) name = pick(b.attacks);
  b.lastAttack = name;
  const durs = {
    spikes: 1.7, dash: 1.6, summon: 1.3, ring: 1.5, orbs: 1.7,
    blink: 1.7, rain: 2.5, pillars: 1.9, wave: 1.7, leap: 2.1
  };
  b.action = { name, t: 0, dur: durs[name] || 1.6, fired: false, fired2: false, spawnT: 0, landed: false, jumping: false };
}

function runBossAction(b, dt) {
  const a = b.action;
  a.t += dt;
  const p = Game.player;
  if (!p) return;
  const px = p.x + p.w / 2, py = p.y + p.h / 2;
  const aim = Math.atan2((p.y + 24) - (bossVisualY(b) - b.h * 0.55), px - b.x);

  switch (a.name) {
    case 'spikes':
      if (!a.fired && a.t > 0.55) {
        a.fired = true;
        for (let i = -2; i <= 2; i++) spawnSpike(p.x + 14 + i * 96);
      }
      break;

    case 'dash':
      if (!a.fired && a.t > 0.6) {
        a.fired = true;
        b.dashDir = sign(px - b.x) || -1;
        AudioSys.dash();
      }
      if (a.fired && a.t < 1.25) {
        b.x += b.dashDir * 660 * dt;
        b.x = clamp(b.x, b.minX, b.maxX);
        if (Math.random() < 0.5) spawnBurst(b.x - b.dashDir * 40, b.y - 20, 1, b.palette, { max: 60, lifeMax: 0.3 });
      }
      break;

    case 'summon':
      if (!a.fired && a.t > 0.5) {
        a.fired = true;
        spawnMinion(clamp(b.x - 70, 30, Game.levelDef.width - 30));
        spawnMinion(clamp(b.x + 70, 30, Game.levelDef.width - 30));
        AudioSys.cast();
      }
      break;

    case 'ring':
      if (!a.fired && a.t > 0.55) {
        a.fired = true;
        for (let i = 0; i < 12; i++) {
          const ang = (i / 12) * Math.PI * 2 + 0.2;
          spawnBullet(b.x, bossVisualY(b) - b.h * 0.55, ang, 270, 12, false, { kind: 'orb', r: 6, color: b.eyes, life: 3.4 });
        }
        AudioSys.burst();
        Game.shake = Math.max(Game.shake, 5);
      }
      break;

    case 'orbs':
      if (!a.fired && a.t > 0.5) {
        a.fired = true;
        for (let i = -1; i <= 1; i++) {
          spawnBullet(b.x, bossVisualY(b) - b.h * 0.6, aim + i * 0.3, 190, 14, false, {
            kind: 'orb', r: 9, color: b.eyes, life: 3.6, homing: true
          });
        }
        AudioSys.cast();
      }
      break;

    case 'blink':
      if (!a.fired && a.t > 0.3) {
        a.fired = true;
        spawnBurst(b.x, bossVisualY(b) - b.h / 2, 22, b.eyes, { max: 260 });
        const side = px > b.x ? -1 : 1;
        b.x = clamp(px + side * 300, b.minX, b.maxX);
        b.alpha = 0.15;
        spawnBurst(b.x, bossVisualY(b) - b.h / 2, 22, b.eyes, { max: 260 });
        AudioSys.blink();
      }
      if (a.fired) b.alpha = Math.min(1, b.alpha + dt * 3);
      if (!a.fired2 && a.t > 0.95) {
        a.fired2 = true;
        for (let i = -1; i <= 1; i++) {
          spawnBullet(b.x, bossVisualY(b) - b.h * 0.6, aim + i * 0.2, 360, 13, false, { kind: 'orb', r: 7, color: b.eyes, life: 2.4 });
        }
        AudioSys.burst();
      }
      break;

    case 'rain':
      a.spawnT -= dt;
      if (a.t > 0.4 && a.t < 2.1 && a.spawnT <= 0) {
        a.spawnT = 0.19;
        const x = clamp(px + rnd(-270, 270), b.minX - 120, b.maxX + 60);
        spawnBullet(x, -12, Math.PI / 2 + rnd(-0.08, 0.08), 340, 14, false, {
          kind: 'orb', r: 7, color: b.eyes, life: 3
        });
      }
      break;

    case 'pillars':
      if (!a.fired && a.t > 0.4) {
        a.fired = true;
        for (let i = 0; i < 4; i++) spawnPillar(clamp(px + rnd(-240, 240), 60, Game.levelDef.width - 60));
        AudioSys.quake();
      }
      break;

    case 'wave':
      if (!a.fired && a.t > 0.55) {
        a.fired = true;
        for (const dir of [-1, 1]) {
          Game.projectiles.push({
            kind: 'wave', x: b.x, y: GROUND - 18,
            vx: dir * 420, vy: 0, r: 34, dmg: 20, friendly: false,
            life: 2.4, dead: false, color: b.eyes
          });
        }
        AudioSys.wave();
        Game.shake = Math.max(Game.shake, 8);
      }
      break;

    case 'leap':
      if (!a.fired && a.t > 0.5) {
        a.fired = true;
        b.dvy = -880;
        a.jumping = true;
        AudioSys.dash();
      }
      if (a.jumping) {
        b.dvy += 2400 * dt;
        b.dy += b.dvy * dt;
        if (b.dy >= 0) {
          b.dy = 0; b.dvy = 0; a.jumping = false;
          if (!a.landed) {
            a.landed = true;
            for (const dir of [-1, 1]) {
              Game.projectiles.push({
                kind: 'wave', x: b.x, y: GROUND - 18,
                vx: dir * 460, vy: 0, r: 34, dmg: 20, friendly: false,
                life: 2.2, dead: false, color: b.eyes
              });
            }
            spawnBurst(b.x, GROUND, 30, b.palette, { max: 380, lifeMax: 0.8 });
            Game.shake = Math.max(Game.shake, 14);
            AudioSys.quake();
          }
        }
      }
      break;
  }
}

function damageBoss(dmg) {
  const b = Game.boss;
  if (!b || b.dead) return;
  b.hp = Math.max(0, b.hp - dmg);
  b.hitFlash = 0.1;
  Game.hitStop = Math.max(Game.hitStop || 0, 0.03);
  spawnBurst(b.x + rnd(-b.w / 3, b.w / 3), bossVisualY(b) - b.h * 0.62 + rnd(-30, 30), 4, '#ffe9a8', { max: 160, lifeMax: 0.4 });
  AudioSys.bossHit();
  Game.shake = Math.max(Game.shake, 3);
  if (b.hp <= 0) {
    b.dead = true;
    b.action = null;
    b.deadT = 0;
    AudioSys.bossDie();
    AudioSys.droneStop();
    Game.shake = 22;
    Game.flash = 0.4; Game.flashColor = '#fff3d0';
    spawnBurst(b.x, bossVisualY(b) - b.h / 2, 46, b.eyes, { max: 460, lifeMax: 1.4 });
    spawnBurst(b.x, bossVisualY(b) - b.h / 2, 26, b.palette, { max: 300, lifeMax: 1.2 });
    Game.clearTimer = 2.8;
    Game.bossDefeated = true;
    addCoins(30);
    addText(b.x, bossVisualY(b) - b.h - 12, '+30 MOEDAS', '#ffe07a');
  }
}

/* ---------------- desenho ---------------- */
function drawBoss() {
  const b = Game.boss;
  if (!b) return;
  const theme = Game.levelDef.theme;
  let y = b.y + b.dy;
  if (b.floating) y -= 26 + Math.sin(b.bob) * 10;
  const alpha = b.alpha;
  const flash = b.hitFlash > 0;

  ctx.save();
  ctx.globalAlpha = b.dead ? Math.max(0, 1 - b.deadT / 1.6) : alpha;

  if (!b.dead) {
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    ctx.beginPath();
    ctx.ellipse(b.x, b.y + 2, b.w * 0.42, 7, 0, 0, 7);
    ctx.fill();
  }

  if (theme === 'forest') drawBossCorpo(b, y, flash);
  else if (theme === 'cave') drawBossCriatura(b, y, flash);
  else if (theme === 'witch') drawBossBruxa(b, y, flash);
  else if (theme === 'infernal') drawBossVelho(b, y, flash);
  else drawBossOuro(b, y, flash);

  if (b.intro > 0 || (b.action && ['dash', 'ring', 'spikes', 'pillars', 'leap'].includes(b.action.name))) {
    const pulse = 0.55 + 0.45 * Math.sin(b.t * 10);
    ctx.globalAlpha *= 0.8;
    const g = ctx.createRadialGradient(b.x, y - b.h * 0.6, 4, b.x, y - b.h * 0.6, b.w);
    g.addColorStop(0, b.eyes);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(b.x, y - b.h * 0.6, b.w, 0, 7); ctx.fill();
  }
  ctx.restore();
}

function bossEye(b, x, y, r, flash, alpha = 1) {
  ctx.save();
  ctx.globalAlpha *= alpha;
  const g = ctx.createRadialGradient(x, y, 1, x, y, r * 3);
  g.addColorStop(0, '#ffffff');
  g.addColorStop(0.4, b.eyes);
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(x, y, r * 3, 0, 7); ctx.fill();
  ctx.fillStyle = flash ? '#ffffff' : b.eyes;
  ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill();
  ctx.restore();
}

function drawBossCorpo(b, y, flash) {
  const c = flash ? '#ffffff' : '#3a2c1c';
  const c2 = flash ? '#ffffff' : '#2a2014';
  ctx.save();
  ctx.translate(b.x, y);
  /* raízes */
  ctx.strokeStyle = c2; ctx.lineWidth = 7; ctx.lineCap = 'round';
  for (let i = -2; i <= 2; i++) {
    ctx.beginPath();
    ctx.moveTo(i * 12, -20);
    ctx.quadraticCurveTo(i * 26 + Math.sin(b.t + i) * 6, -4, i * 34, 0);
    ctx.stroke();
  }
  /* corpo tronco */
  const trunk = () => {
    ctx.beginPath();
    ctx.moveTo(-26, 0);
    ctx.quadraticCurveTo(-34, -60, -20, -110);
    ctx.quadraticCurveTo(0, -126, 20, -110);
    ctx.quadraticCurveTo(34, -60, 26, 0);
    ctx.closePath();
  };
  ctx.fillStyle = c;
  trunk();
  ctx.fill();
  ctx.save();
  trunk(); ctx.clip();
  ctx.fillStyle = flash ? '#ffffff' : Tex.bark('forest');
  ctx.fillRect(-36, -130, 72, 132);
  const bg = ctx.createLinearGradient(-34, 0, 34, 0);
  bg.addColorStop(0, 'rgba(0,0,0,0.62)');
  bg.addColorStop(0.45, 'rgba(0,0,0,0)');
  bg.addColorStop(1, 'rgba(160,200,130,0.16)');
  ctx.fillStyle = bg;
  ctx.fillRect(-36, -130, 72, 132);
  if (flash) { ctx.fillStyle = 'rgba(255,255,255,0.85)'; ctx.fillRect(-36, -130, 72, 132); }
  ctx.restore();
  ctx.strokeStyle = 'rgba(6,4,3,0.65)'; ctx.lineWidth = 1.6;
  trunk(); ctx.stroke();
  /* fendas */
  ctx.strokeStyle = 'rgba(0,0,0,0.35)'; ctx.lineWidth = 3;
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.moveTo(-14 + i * 9, -96);
    ctx.lineTo(-20 + i * 12, -50);
    ctx.stroke();
  }
  /* braços de galho */
  ctx.strokeStyle = c2; ctx.lineWidth = 9; ctx.lineCap = 'round';
  const sway = Math.sin(b.t * 2) * 5;
  ctx.beginPath();
  ctx.moveTo(-20, -92);
  ctx.quadraticCurveTo(-56, -108 + sway, -64, -66);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(20, -92);
  ctx.quadraticCurveTo(56, -108 - sway, 64, -66);
  ctx.stroke();
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(-64, -66); ctx.lineTo(-76, -52);
  ctx.moveTo(-64, -66); ctx.lineTo(-78, -76);
  ctx.moveTo(64, -66); ctx.lineTo(76, -52);
  ctx.moveTo(64, -66); ctx.lineTo(78, -76);
  ctx.stroke();
  /* rosto oco */
  ctx.fillStyle = '#120c08';
  ctx.beginPath(); ctx.ellipse(0, -96, 15, 19, 0, 0, 7); ctx.fill();
  bossEye(b, -6, -99, 3.2, flash);
  bossEye(b, 6, -99, 3.2, flash);
  /* boca */
  ctx.fillStyle = '#0a0604';
  ctx.beginPath(); ctx.ellipse(0, -82, 6, 8, 0, 0, 7); ctx.fill();
  ctx.restore();
}

function drawBossCriatura(b, y, flash) {
  const c = flash ? '#ffffff' : '#33481f';
  const c2 = flash ? '#ffffff' : '#243314';
  ctx.save();
  ctx.translate(b.x, y);
  const leg = Math.sin(b.t * 9) * 4;
  /* pernas */
  ctx.strokeStyle = c2; ctx.lineWidth = 6; ctx.lineCap = 'round';
  for (let i = -2; i <= 2; i++) {
    const lx = i * 24;
    ctx.beginPath();
    ctx.moveTo(lx, -38);
    ctx.lineTo(lx + 20, -22 + (i % 2 ? leg : -leg));
    ctx.lineTo(lx + 30, 0);
    ctx.stroke();
  }
  /* corpo */
  const body = () => { ctx.beginPath(); ctx.ellipse(0, -52, 58, 34, 0, 0, 7); };
  ctx.fillStyle = c;
  body(); ctx.fill();
  ctx.save();
  body(); ctx.clip();
  ctx.fillStyle = flash ? '#ffffff' : Tex.scales();
  ctx.fillRect(-64, -92, 128, 84);
  const bg = ctx.createLinearGradient(0, -86, 0, -18);
  bg.addColorStop(0, 'rgba(190,230,140,0.16)');
  bg.addColorStop(0.55, 'rgba(0,0,0,0)');
  bg.addColorStop(1, 'rgba(0,0,0,0.6)');
  ctx.fillStyle = bg;
  ctx.fillRect(-64, -92, 128, 84);
  if (flash) { ctx.fillStyle = 'rgba(255,255,255,0.85)'; ctx.fillRect(-64, -92, 128, 84); }
  ctx.restore();
  ctx.strokeStyle = 'rgba(4,7,3,0.65)'; ctx.lineWidth = 1.6;
  body(); ctx.stroke();
  /* placas */
  ctx.fillStyle = c2;
  for (let i = -2; i <= 2; i++) {
    ctx.beginPath();
    ctx.moveTo(i * 20 - 8, -76);
    ctx.lineTo(i * 20, -92);
    ctx.lineTo(i * 20 + 8, -76);
    ctx.closePath(); ctx.fill();
  }
  /* cabeça */
  const head = () => { ctx.beginPath(); ctx.ellipse(-46, -58, 30, 24, 0.25, 0, 7); };
  ctx.fillStyle = c;
  head(); ctx.fill();
  ctx.save();
  head(); ctx.clip();
  ctx.fillStyle = flash ? '#ffffff' : Tex.scales();
  ctx.fillRect(-80, -88, 70, 64);
  const hg = ctx.createLinearGradient(0, -82, 0, -34);
  hg.addColorStop(0, 'rgba(200,240,150,0.16)');
  hg.addColorStop(0.5, 'rgba(0,0,0,0)');
  hg.addColorStop(1, 'rgba(0,0,0,0.55)');
  ctx.fillStyle = hg;
  ctx.fillRect(-80, -88, 70, 64);
  if (flash) { ctx.fillStyle = 'rgba(255,255,255,0.85)'; ctx.fillRect(-80, -88, 70, 64); }
  ctx.restore();
  ctx.strokeStyle = 'rgba(4,7,3,0.65)'; ctx.lineWidth = 1.5;
  head(); ctx.stroke();
  /* mandíbula */
  ctx.fillStyle = '#1a0f0a';
  ctx.beginPath();
  ctx.moveTo(-72, -52);
  ctx.quadraticCurveTo(-42, -30, -16, -46);
  ctx.quadraticCurveTo(-44, -44, -72, -52);
  ctx.fill();
  ctx.fillStyle = '#efe6c8';
  for (let i = 0; i < 4; i++) {
    ctx.beginPath();
    ctx.moveTo(-64 + i * 10, -50);
    ctx.lineTo(-60 + i * 10, -38);
    ctx.lineTo(-56 + i * 10, -49);
    ctx.closePath(); ctx.fill();
  }
  /* olhos */
  bossEye(b, -54, -66, 3.6, flash);
  bossEye(b, -42, -70, 3, flash);
  bossEye(b, -32, -64, 2.4, flash);
  ctx.restore();
}

function drawBossBruxa(b, y, flash) {
  const c = flash ? '#ffffff' : '#2a1a3c';
  const c2 = flash ? '#ffffff' : '#402a58';
  ctx.save();
  ctx.translate(b.x, y);
  const float = Math.sin(b.t * 1.8) * 5;
  /* manto */
  const cloak = () => {
    ctx.beginPath();
    ctx.moveTo(0, -124 + float);
    ctx.quadraticCurveTo(-46, -96 + float, -52, -6);
    ctx.quadraticCurveTo(-20, -18, 0, -6);
    ctx.quadraticCurveTo(20, -18, 52, -6);
    ctx.quadraticCurveTo(46, -96 + float, 0, -124 + float);
    ctx.closePath();
  };
  ctx.fillStyle = c;
  cloak(); ctx.fill();
  ctx.save();
  cloak(); ctx.clip();
  ctx.fillStyle = flash ? '#ffffff' : Tex.cloth();
  ctx.fillRect(-56, -130, 112, 128);
  const cg = ctx.createLinearGradient(-52, 0, 52, 0);
  cg.addColorStop(0, 'rgba(0,0,0,0.6)');
  cg.addColorStop(0.45, 'rgba(0,0,0,0)');
  cg.addColorStop(1, 'rgba(220,180,255,0.14)');
  ctx.fillStyle = cg;
  ctx.fillRect(-56, -130, 112, 128);
  /* dobras */
  ctx.strokeStyle = 'rgba(10,4,18,0.4)';
  ctx.lineWidth = 2;
  for (let i = -2; i <= 2; i++) {
    ctx.beginPath();
    ctx.moveTo(i * 14, -100 + float);
    ctx.quadraticCurveTo(i * 20, -50, i * 22, -12);
    ctx.stroke();
  }
  if (flash) { ctx.fillStyle = 'rgba(255,255,255,0.85)'; ctx.fillRect(-56, -130, 112, 128); }
  ctx.restore();
  ctx.strokeStyle = 'rgba(4,2,8,0.6)'; ctx.lineWidth = 1.5;
  cloak(); ctx.stroke();
  /* capuz */
  ctx.fillStyle = c2;
  ctx.beginPath();
  ctx.arc(0, -128 + float, 22, 0, 7);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-30, -136 + float);
  ctx.lineTo(-60, -152 + float);
  ctx.lineTo(-24, -144 + float);
  ctx.closePath(); ctx.fill();
  /* rosto vazio */
  ctx.fillStyle = '#0c0610';
  ctx.beginPath(); ctx.ellipse(0, -126 + float, 12, 15, 0, 0, 7); ctx.fill();
  bossEye(b, -5, -129 + float, 2.6, flash);
  bossEye(b, 5, -129 + float, 2.6, flash);
  /* braços */
  ctx.strokeStyle = c2; ctx.lineWidth = 5; ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-30, -100 + float);
  ctx.quadraticCurveTo(-56, -92 + float, -60, -116 + float);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(30, -100 + float);
  ctx.quadraticCurveTo(56, -92 + float, 62, -70 + float);
  ctx.stroke();
  /* orbes */
  for (let i = 0; i < 3; i++) {
    const a = b.t * 1.4 + i * 2.1;
    const ox = Math.cos(a) * 66, oy = -84 + float + Math.sin(a) * 22;
    bossEye(b, ox, oy, 2.4, flash, 0.75);
  }
  /* chapelão */
  ctx.fillStyle = c2;
  ctx.beginPath(); ctx.ellipse(0, -146 + float, 34, 5, 0, 0, 7); ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-16, -146 + float);
  ctx.lineTo(-12, -172 + float);
  ctx.lineTo(14, -172 + float);
  ctx.lineTo(18, -146 + float);
  ctx.closePath(); ctx.fill();
  ctx.restore();
}

function drawBossVelho(b, y, flash) {
  const c = flash ? '#ffffff' : '#3a1410';
  const c2 = flash ? '#ffffff' : '#571e14';
  ctx.save();
  ctx.translate(b.x, y);
  /* pernas */
  ctx.fillStyle = c2;
  ctx.fillRect(-34, -58, 20, 58);
  ctx.fillRect(14, -58, 20, 58);
  /* torso */
  const torso = () => {
    ctx.beginPath();
    ctx.moveTo(-42, -52);
    ctx.quadraticCurveTo(-52, -120, -20, -142);
    ctx.lineTo(20, -142);
    ctx.quadraticCurveTo(52, -120, 42, -52);
    ctx.closePath();
  };
  ctx.fillStyle = c;
  torso(); ctx.fill();
  ctx.save();
  torso(); ctx.clip();
  ctx.fillStyle = flash ? '#ffffff' : Tex.charred();
  ctx.fillRect(-56, -148, 112, 100);
  const tg = ctx.createLinearGradient(0, -146, 0, -52);
  tg.addColorStop(0, 'rgba(255,170,90,0.2)');
  tg.addColorStop(0.45, 'rgba(0,0,0,0)');
  tg.addColorStop(1, 'rgba(0,0,0,0.6)');
  ctx.fillStyle = tg;
  ctx.fillRect(-56, -148, 112, 100);
  if (flash) { ctx.fillStyle = 'rgba(255,255,255,0.85)'; ctx.fillRect(-56, -148, 112, 100); }
  ctx.restore();
  ctx.strokeStyle = 'rgba(10,3,2,0.7)'; ctx.lineWidth = 1.6;
  torso(); ctx.stroke();
  /* chifres */
  ctx.fillStyle = c2;
  for (const s of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(s * 16, -142);
    ctx.quadraticCurveTo(s * 44, -162, s * 58, -190);
    ctx.quadraticCurveTo(s * 46, -160, s * 28, -140);
    ctx.closePath(); ctx.fill();
  }
  /* cabeça */
  ctx.fillStyle = c;
  ctx.beginPath(); ctx.ellipse(0, -150, 20, 17, 0, 0, 7); ctx.fill();
  bossEye(b, -7, -152, 3.4, flash);
  bossEye(b, 7, -152, 3.4, flash);
  /* boca */
  ctx.fillStyle = '#160604';
  ctx.beginPath(); ctx.ellipse(0, -139, 9, 5, 0, 0, 7); ctx.fill();
  /* chamas nas mãos */
  const pulse = 0.6 + 0.4 * Math.sin(b.t * 7);
  for (const s of [-1, 1]) {
    ctx.save();
    ctx.globalAlpha *= 0.85;
    const g = ctx.createRadialGradient(s * 54, -84, 2, s * 54, -84, 24 * pulse);
    g.addColorStop(0, '#fff0b0');
    g.addColorStop(0.4, '#ff8a3a');
    g.addColorStop(1, 'rgba(255,80,20,0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(s * 54, -84, 24 * pulse, 0, 7); ctx.fill();
    ctx.restore();
    ctx.strokeStyle = c2; ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(s * 38, -112);
    ctx.lineTo(s * 54, -88);
    ctx.stroke();
  }
  /* coroa de brasas */
  ctx.fillStyle = '#ff8a3a';
  for (let i = 0; i < 5; i++) {
    ctx.globalAlpha = 0.5 + 0.5 * Math.sin(b.t * 6 + i);
    ctx.fillRect(-16 + i * 8, -170 - (i % 2) * 6, 2, 6);
  }
  ctx.globalAlpha = 1;
  ctx.restore();
}

function drawBossOuro(b, y, flash) {
  const c = flash ? '#ffffff' : '#8a6a1e';
  const light = flash ? '#ffffff' : '#e8c04a';
  ctx.save();
  ctx.translate(b.x, y);
  /* cauda/corpo serpentino */
  ctx.strokeStyle = c; ctx.lineWidth = 26; ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-10, -30);
  ctx.quadraticCurveTo(-80, -24, -96, -74);
  ctx.quadraticCurveTo(-104, -112, -74, -128);
  ctx.stroke();
  /* escamas brilhantes */
  ctx.strokeStyle = light; ctx.lineWidth = 2; ctx.globalAlpha *= 0.5;
  for (let i = 0; i < 5; i++) {
    ctx.beginPath();
    ctx.arc(-40 - i * 10, -50 - i * 8, 14, 0.2, 2.4);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  /* corpo */
  const body = () => { ctx.beginPath(); ctx.ellipse(0, -70, 34, 64, 0, 0, 7); };
  ctx.fillStyle = c;
  body(); ctx.fill();
  ctx.save();
  body(); ctx.clip();
  ctx.fillStyle = flash ? '#ffffff' : Tex.goldSurface();
  ctx.fillRect(-40, -140, 80, 80);
  const bg = ctx.createRadialGradient(8, -96, 2, 0, -70, 74);
  bg.addColorStop(0, 'rgba(255,238,170,0.26)');
  bg.addColorStop(0.55, 'rgba(0,0,0,0)');
  bg.addColorStop(1, 'rgba(0,0,0,0.6)');
  ctx.fillStyle = bg;
  ctx.fillRect(-40, -140, 80, 80);
  if (flash) { ctx.fillStyle = 'rgba(255,255,255,0.85)'; ctx.fillRect(-40, -140, 80, 80); }
  ctx.restore();
  ctx.strokeStyle = 'rgba(20,14,3,0.6)'; ctx.lineWidth = 1.6;
  body(); ctx.stroke();
  /* braços dourados */
  ctx.strokeStyle = light; ctx.lineWidth = 8;
  const sway = Math.sin(b.t * 2) * 6;
  ctx.beginPath();
  ctx.moveTo(-26, -96); ctx.quadraticCurveTo(-62, -110 + sway, -66, -70);
  ctx.moveTo(26, -96); ctx.quadraticCurveTo(62, -110 - sway, 66, -70);
  ctx.stroke();
  /* cabeça */
  ctx.fillStyle = light;
  ctx.beginPath(); ctx.ellipse(0, -142, 22, 20, 0, 0, 7); ctx.fill();
  ctx.fillStyle = c;
  ctx.beginPath(); ctx.ellipse(0, -136, 14, 10, 0, 0, 7); ctx.fill();
  bossEye(b, -7, -146, 2.8, flash);
  bossEye(b, 7, -146, 2.8, flash);
  /* cabelos de ouro */
  ctx.strokeStyle = light; ctx.lineWidth = 3; ctx.globalAlpha *= 0.8;
  for (let i = 0; i < 9; i++) {
    const a = -Math.PI * 0.9 + (i / 8) * Math.PI * 0.8;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * 18, -146 + Math.sin(a) * 16);
    ctx.quadraticCurveTo(Math.cos(a) * 44, -176 + Math.sin(a) * 30, Math.cos(a) * 30 + Math.sin(b.t + i) * 8, -196 + Math.sin(a) * 10);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  /* brilho */
  const g = ctx.createRadialGradient(0, -140, 2, 0, -140, 42);
  g.addColorStop(0, 'rgba(255,240,160,0.6)');
  g.addColorStop(1, 'rgba(255,220,120,0)');
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(0, -140, 42, 0, 7); ctx.fill();
  ctx.restore();
}
