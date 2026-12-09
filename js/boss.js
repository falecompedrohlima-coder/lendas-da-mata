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
    blink: 1.7, rain: 2.5, pillars: 1.9, wave: 1.7, leap: 2.1,
    claw: 1.1, lunge: 1.2, slam: 1.4, charge: 1.35, pounce: 1.9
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

    case 'claw':
      if (!a.fired && a.t > 0.35) {
        a.fired = true;
        b.dir = sign(px - b.x) || b.dir;
        const reach = b.w * 0.72;
        const box = { x: b.x + b.dir * reach - 34, y: b.y - b.h + 18, w: 68, h: b.h - 20 };
        if (overlap(box, p.box())) hurtPlayer(18, b.x);
        spawnBurst(b.x + b.dir * (b.w * 0.45), b.y - b.h * 0.45, 8, '#cfc7b8', { max: 160, lifeMax: 0.35, grav: 500 });
        AudioSys.dash();
      }
      if (a.t < 0.35) b.x += (sign(px - b.x) || b.dir) * b.speed * 0.7 * dt;
      break;

    case 'lunge':
      if (!a.fired && a.t > 0.45) {
        a.fired = true;
        b.dashDir = sign(px - b.x) || b.dir;
        AudioSys.roar();
      }
      if (a.fired && a.t < 0.95) {
        b.x += b.dashDir * 420 * dt;
        b.x = clamp(b.x, b.minX, b.maxX);
        const box = { x: b.x - b.w * 0.45, y: b.y - b.h, w: b.w * 0.9, h: b.h };
        if (overlap(box, p.box())) hurtPlayer(20, b.x);
      }
      break;

    case 'slam':
      if (!a.fired && a.t > 0.55) {
        a.fired = true;
        Game.shake = Math.max(Game.shake, 8);
        AudioSys.quake();
        spawnBurst(b.x, GROUND, 18, '#8a8278', { max: 240, lifeMax: 0.6, grav: 700 });
        // onda de choque curta no chão
        for (const dir of [-1, 1]) {
          Game.projectiles.push({
            kind: 'wave', x: b.x + dir * 20, y: GROUND - 12,
            vx: dir * 260, vy: 0, r: 22, dmg: 14, friendly: false,
            life: 0.9, dead: false, color: '#b8b0a2'
          });
        }
      }
      break;

    case 'charge':
      if (!a.fired && a.t > 0.45) {
        a.fired = true;
        b.dashDir = sign(px - b.x) || -1;
        b.dir = b.dashDir;
        AudioSys.dash();
      }
      if (a.fired && a.t < 1.05) {
        b.x += b.dashDir * 760 * dt;
        b.x = clamp(b.x, b.minX, b.maxX);
        if (Math.random() < 0.45) spawnBurst(b.x - b.dashDir * 50, b.y - 26, 1, '#ddd6ca', { max: 80, lifeMax: 0.25, grav: 300 });
        const box = { x: b.x - b.w * 0.45, y: b.y - b.h, w: b.w * 0.9, h: b.h };
        if (overlap(box, p.box())) hurtPlayer(22, b.x);
      }
      break;

    case 'pounce':
      if (!a.fired && a.t > 0.45) {
        a.fired = true;
        b.dashDir = sign(px - b.x) || -1;
        b.dir = b.dashDir;
        b.dvy = -760;
        a.jumping = true;
        AudioSys.roar();
      }
      if (a.jumping) {
        b.x += b.dashDir * 340 * dt;
        b.x = clamp(b.x, b.minX, b.maxX);
        b.dvy += 2400 * dt;
        b.dy += b.dvy * dt;
        if (b.dy >= 0) {
          b.dy = 0; b.dvy = 0; a.jumping = false;
          if (!a.landed) {
            a.landed = true;
            Game.shake = Math.max(Game.shake, 9);
            AudioSys.quake();
            spawnBurst(b.x, GROUND, 16, '#cfc8bc', { max: 260, lifeMax: 0.5 });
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
  else if (theme === 'mansion') drawBossCoronel(b, y, flash);
  else if (theme === 'witch') drawBossBruxa(b, y, flash);
  else if (theme === 'hospital') drawBossFantasma(b, y, flash);
  else if (theme === 'farm') drawBossEspantalho(b, y, flash);
  else if (theme === 'infernal') { if (b.name && b.name.indexOf('Bode')>=0) drawBossBode(b,y,flash); else drawBossVelho(b,y,flash); }
  else drawBossOuro(b, y, flash);

  if (b.intro > 0 || (b.action && ['dash','ring','spikes','pillars','leap','lunge','charge','pounce','slam','claw','wave'].indexOf(b.action.name) !== -1)) {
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
  // Humanoide alto, esquelético e cadavérico, macacão velho rasgado (sem camisa)
  const bone = flash ? '#ffffff' : '#b7b0a4';
  const bone2 = flash ? '#ffffff' : '#8f887f';
  const skin = flash ? '#ffffff' : '#8a8f8a';
  const cloth = flash ? '#ffffff' : '#5a5646';
  const cloth2 = flash ? '#ffffff' : '#3f3d33';
  ctx.save();
  ctx.translate(b.x, y);
  const sway = Math.sin(b.t * 1.6) * 2;
  const step = Math.sin(b.t * (b.action && b.action.name === 'lunge' ? 10 : 4)) * 4;

  // pernas (macacão)
  for (const s of [-1, 1]) {
    const lift = s > 0 ? step : -step;
    ctx.fillStyle = cloth;
    ctx.fillRect(s * 16 - 12, -52 + lift * 0.2, 18, 52 - lift * 0.2);
    ctx.fillStyle = cloth2;
    ctx.fillRect(s * 16 - 12, -18, 18, 6); // remendo/rasgo
    // pés ossudos
    ctx.fillStyle = bone2;
    ctx.fillRect(s * 16 - 14, -4, 24, 6);
  }
  // alças do macacão rasgado
  ctx.strokeStyle = cloth2; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(-14, -98); ctx.lineTo(-20, -52); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(14, -98); ctx.lineTo(20, -52); ctx.stroke();

  // torso esquelético (pele acinzentada esticada)
  const torso = () => {
    ctx.beginPath();
    ctx.moveTo(-26, -50);
    ctx.quadraticCurveTo(-30, -92, -18, -122);
    ctx.lineTo(18, -122);
    ctx.quadraticCurveTo(30, -92, 26, -50);
    ctx.closePath();
  };
  ctx.fillStyle = skin; torso(); ctx.fill();
  ctx.save(); torso(); ctx.clip();
  ctx.strokeStyle = 'rgba(30,30,30,0.35)'; ctx.lineWidth = 2;
  for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.moveTo(-24, -112 + i*12); ctx.lineTo(24, -112 + i*12); ctx.stroke(); }
  // costelas
  ctx.strokeStyle = 'rgba(220,215,205,0.22)'; ctx.lineWidth = 2;
  for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.arc(0, -104 + i*11, 14 - i*1.2, 0.2*Math.PI, 0.8*Math.PI); ctx.stroke(); ctx.beginPath(); ctx.arc(0, -104 + i*11, 14 - i*1.2, 1.2*Math.PI, 1.8*Math.PI); ctx.stroke(); }
  ctx.restore();
  ctx.strokeStyle = 'rgba(20,20,20,0.45)'; ctx.lineWidth = 1.5; torso(); ctx.stroke();

  // braços longos cadavéricos
  for (const s of [-1, 1]) {
    const reach = (b.action && b.action.name === 'claw' && b.dir === s && b.action.t > 0.25 && b.action.t < 0.6) ? 18 : 0;
    ctx.strokeStyle = bone; ctx.lineWidth = 7; ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(s * 24, -112);
    ctx.quadraticCurveTo(s * (52 + reach), -90 + sway, s * (44 + reach), -56 + sway);
    ctx.stroke();
    // mão/garra
    ctx.strokeStyle = bone2; ctx.lineWidth = 2.5;
    for (let f = -1; f <= 1; f++) {
      ctx.beginPath();
      ctx.moveTo(s * (44 + reach), -56 + sway);
      ctx.lineTo(s * (54 + reach) + f * 3, -46 + sway + Math.abs(f) * 2);
      ctx.stroke();
    }
  }

  // pescoço
  ctx.fillStyle = skin;
  ctx.fillRect(-7, -136, 14, 16);

  // cabeça tipo caveira
  ctx.fillStyle = bone;
  ctx.beginPath(); ctx.ellipse(0, -148, 18, 22, 0, 0, 7); ctx.fill();
  // mandíbula
  ctx.fillStyle = bone2;
  ctx.beginPath(); ctx.moveTo(-8,-136); ctx.lineTo(8,-136); ctx.quadraticCurveTo(11,-136,11,-133); ctx.lineTo(11,-129); ctx.quadraticCurveTo(11,-126,8,-126); ctx.lineTo(-8,-126); ctx.quadraticCurveTo(-11,-126,-11,-129); ctx.lineTo(-11,-133); ctx.quadraticCurveTo(-11,-136,-8,-136); ctx.closePath(); ctx.fill();
  // olhos escuros fundos
  ctx.fillStyle = '#141210';
  ctx.beginPath(); ctx.ellipse(-7, -151, 4.5, 5.5, -0.1, 0, 7); ctx.fill();
  ctx.beginPath(); ctx.ellipse(7, -151, 4.5, 5.5, 0.1, 0, 7); ctx.fill();
  bossEye(b, -7, -150, 1.6, flash, 0.55);
  bossEye(b, 7, -150, 1.6, flash, 0.55);
  // nariz/cavidade
  ctx.fillStyle = '#1a1715';
  ctx.beginPath(); ctx.moveTo(0, -147); ctx.lineTo(-3, -140); ctx.lineTo(3, -140); ctx.closePath(); ctx.fill();
  // dentes
  ctx.fillStyle = '#d8d2c8';
  for (let i = -3; i <= 3; i++) ctx.fillRect(i * 3 - 1, -136, 2, 4);

  // sombra/sujeira do macacão
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  ctx.fillRect(-22, -52, 44, 10);
  ctx.restore();
}
function drawBossCriatura(b, y, flash) {
  // Monstro quadrúpede corcunda, esbranquiçado/musculoso, garras afiadas, cabeça deformada vermelho-escura
  const bodyCol = flash ? '#ffffff' : '#d8d2c8';
  const bodyShade = flash ? '#ffffff' : '#a8a29a';
  const headCol = flash ? '#ffffff' : '#6a2e2a';
  const clawCol = flash ? '#ffffff' : '#cfc8bc';
  ctx.save();
  ctx.translate(b.x, y);
  const run = Math.sin(b.t * (b.action && b.action.name === 'charge' ? 18 : 8)) * 6;
  const lunge = (b.action && b.action.name === 'pounce' && b.action.jumping) ? -10 : 0;

  // pernas quadrúpedes
  const legs = [
    [-58, -28, -76, 0, -1], [-22, -24, -34, 0, 1],
    [18, -24, 10, 0, -1], [54, -28, 72, 0, 1]
  ];
  for (const L of legs) {
    const lift = L[4] * run;
    ctx.strokeStyle = bodyShade; ctx.lineWidth = 10; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(L[0], L[1]); ctx.quadraticCurveTo(L[0] + (L[2]-L[0])*0.4, -10 + lift*0.2, L[2], L[3] - Math.max(0,lift*0.3)); ctx.stroke();
    // garra
    ctx.strokeStyle = clawCol; ctx.lineWidth = 2.5;
    for (let f=-1; f<=1; f++) { ctx.beginPath(); ctx.moveTo(L[2], L[3] - Math.max(0,lift*0.3)); ctx.lineTo(L[2] + f*4, L[3] + 6); ctx.stroke(); }
  }

  // corpo corcunda musculoso
  const body = () => {
    ctx.beginPath();
    ctx.moveTo(-72, -36);
    ctx.quadraticCurveTo(-62, -78, -20, -92 + lunge);
    ctx.quadraticCurveTo(18, -104 + lunge, 58, -72);
    ctx.quadraticCurveTo(82, -52, 64, -34);
    ctx.quadraticCurveTo(20, -20, -20, -20);
    ctx.quadraticCurveTo(-64, -22, -72, -36);
    ctx.closePath();
  };
  ctx.fillStyle = bodyCol; body(); ctx.fill();
  ctx.save(); body(); ctx.clip();
  ctx.fillStyle = flash ? '#ffffff' : Tex.scales();
  ctx.globalAlpha *= 0.25;
  ctx.fillRect(-90, -120, 180, 120);
  ctx.globalAlpha = 1;
  const bg = ctx.createLinearGradient(0, -100, 0, -20);
  bg.addColorStop(0,'rgba(255,255,255,0.25)'); bg.addColorStop(0.5,'rgba(0,0,0,0)'); bg.addColorStop(1,'rgba(0,0,0,0.25)');
  ctx.fillStyle = bg; ctx.fillRect(-90,-120,180,120);
  // músculos
  ctx.strokeStyle = 'rgba(80,75,70,0.25)'; ctx.lineWidth = 2;
  for (let i=0;i<4;i++){ ctx.beginPath(); ctx.moveTo(-40+i*22,-78+lunge*0.5); ctx.quadraticCurveTo(-30+i*22,-56,-36+i*22,-34); ctx.stroke(); }
  ctx.restore();
  ctx.strokeStyle = 'rgba(40,35,32,0.55)'; ctx.lineWidth = 1.8; body(); ctx.stroke();

  // corcunda/espinhas
  ctx.fillStyle = bodyShade;
  for (let i=0;i<4;i++){
    const sx = -28 + i*18;
    ctx.beginPath(); ctx.moveTo(sx-8,-86+lunge*0.6); ctx.lineTo(sx, -106 + lunge*0.7 - (i===1||i===2?6:0)); ctx.lineTo(sx+8,-86+lunge*0.6); ctx.closePath(); ctx.fill();
  }

  // cabeça deformada vermelho-escura
  const hx = -72 + (b.action && b.action.name==='charge' ? -10 : 0);
  const hy = -58 + lunge*0.4;
  const head = () => {
    ctx.beginPath();
    ctx.moveTo(hx+10, hy-24);
    ctx.quadraticCurveTo(hx-28, hy-26, hx-38, hy-4);
    ctx.quadraticCurveTo(hx-42, hy+16, hx-10, hy+20);
    ctx.quadraticCurveTo(hx+18, hy+16, hx+24, hy-2);
    ctx.quadraticCurveTo(hx+20, hy-20, hx+10, hy-24);
    ctx.closePath();
  };
  ctx.fillStyle = headCol; head(); ctx.fill();
  ctx.strokeStyle = 'rgba(20,8,8,0.6)'; ctx.lineWidth = 1.5; head(); ctx.stroke();
  // mandíbula torta
  ctx.fillStyle = '#4a1f1d';
  ctx.beginPath(); ctx.moveTo(hx-34, hy+4); ctx.quadraticCurveTo(hx-14, hy+24, hx+10, hy+10); ctx.quadraticCurveTo(hx-14, hy+10, hx-34, hy+4); ctx.fill();
  // dentes/garras da boca
  ctx.fillStyle = '#efe6d8';
  for(let i=0;i<4;i++){ ctx.beginPath(); ctx.moveTo(hx-28+i*9, hy+6); ctx.lineTo(hx-24+i*9, hy+16); ctx.lineTo(hx-20+i*9, hy+6); ctx.closePath(); ctx.fill(); }
  // olho deformado
  bossEye(b, hx-12, hy-8, 3.8, flash);
  ctx.fillStyle = flash ? '#fff' : '#8a2a24';
  ctx.beginPath(); ctx.ellipse(hx+2, hy-14, 5, 3, 0.4, 0, 7); ctx.fill();
  bossEye(b, hx+2, hy-14, 1.8, flash);

  ctx.restore();
}
function drawBossBruxa(b, y, flash) {
  // Senhora corcunda pálida, cabelos escuros bagunçados, saia longa amarelo-mostarda rasgada, blusa escura, lampião verde-amarelado
  const skin = flash ? '#ffffff' : '#d8c9b8';
  const hair = flash ? '#ffffff' : '#2a2424';
  const blouse = flash ? '#ffffff' : '#2f2a2d';
  const skirt = flash ? '#ffffff' : '#b08a2a';
  const skirt2 = flash ? '#ffffff' : '#7e6220';
  ctx.save();
  ctx.translate(b.x, y);
  const float = Math.sin(b.t * 1.8) * 7;
  const sway = Math.sin(b.t * 1.2) * 3;

  // aura/luz do lampião
  const glow = ctx.createRadialGradient(44, -58 + float, 6, 44, -58 + float, 70);
  glow.addColorStop(0,'rgba(220,255,140,0.45)'); glow.addColorStop(0.35,'rgba(170,220,70,0.18)'); glow.addColorStop(1,'rgba(120,180,40,0)');
  ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(44,-58+float,70,0,7); ctx.fill();

  // saia longa amarela rasgada
  const skirtPath = () => {
    ctx.beginPath();
    ctx.moveTo(-18, -86 + float);
    ctx.lineTo(18, -86 + float);
    ctx.lineTo(44, -6 + float);
    ctx.quadraticCurveTo(28, -18 + float, 18, -4 + float);
    ctx.quadraticCurveTo(6, -20 + float, 0, -2 + float);
    ctx.quadraticCurveTo(-10, -20 + float, -22, -6 + float);
    ctx.quadraticCurveTo(-34, -18 + float, -44, -6 + float);
    ctx.closePath();
  };
  ctx.fillStyle = skirt; skirtPath(); ctx.fill();
  ctx.save(); skirtPath(); ctx.clip();
  ctx.fillStyle = skirt2;
  for(let i=-3;i<=3;i++){ ctx.fillRect(i*12-2,-90+float,4,90); }
  ctx.restore();
  ctx.strokeStyle = 'rgba(50,40,10,0.45)'; ctx.lineWidth = 1.2; skirtPath(); ctx.stroke();

  // torso/blusa escura (corcunda)
  ctx.fillStyle = blouse;
  ctx.beginPath();
  ctx.moveTo(-20, -84 + float);
  ctx.quadraticCurveTo(-34, -112 + float, -10, -132 + float + sway*0.2);
  ctx.quadraticCurveTo(18, -142 + float, 30, -116 + float);
  ctx.quadraticCurveTo(28, -92 + float, 18, -82 + float);
  ctx.closePath(); ctx.fill();
  // corcunda
  ctx.fillStyle = '#3a3337';
  ctx.beginPath(); ctx.ellipse(10, -118 + float, 16, 14, 0.4, 0, 7); ctx.fill();

  // braços
  ctx.strokeStyle = blouse; ctx.lineWidth = 6; ctx.lineCap='round';
  ctx.beginPath(); ctx.moveTo(-18, -108 + float); ctx.quadraticCurveTo(-42, -92 + float, -48, -72 + float); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(20, -112 + float); ctx.quadraticCurveTo(44, -92 + float, 42, -66 + float); ctx.stroke();
  // mãos pálidas
  ctx.fillStyle = skin;
  ctx.beginPath(); ctx.arc(-48, -70 + float, 5, 0, 7); ctx.fill();
  ctx.beginPath(); ctx.arc(42, -64 + float, 5, 0, 7); ctx.fill();

  // cabeça pálida
  ctx.fillStyle = skin;
  ctx.beginPath(); ctx.ellipse(-2, -148 + float, 16, 18, 0.05, 0, 7); ctx.fill();
  // cabelos escuros bagunçados
  ctx.fillStyle = hair;
  ctx.beginPath();
  ctx.moveTo(-20, -150 + float);
  ctx.quadraticCurveTo(-24, -176 + float, -2, -176 + float);
  ctx.quadraticCurveTo(20, -176 + float, 18, -148 + float);
  ctx.quadraticCurveTo(10, -162 + float, -2, -160 + float);
  ctx.quadraticCurveTo(-14, -160 + float, -20, -146 + float);
  ctx.closePath(); ctx.fill();
  for(let i=0;i<7;i++){
    const hx = -18 + i*6;
    ctx.beginPath(); ctx.moveTo(hx, -156 + float); ctx.quadraticCurveTo(hx + (i%2?4:-4), -138 + float, hx + (i%2?-2:2), -124 + float); ctx.strokeStyle = hair; ctx.lineWidth = 2; ctx.stroke();
  }
  // olhos/rosto
  bossEye(b, -7, -148 + float, 2.2, flash);
  bossEye(b, 4, -148 + float, 2.2, flash);
  ctx.strokeStyle = '#5a4a4a'; ctx.lineWidth = 1.2;
  ctx.beginPath(); ctx.moveTo(-8, -138 + float); ctx.quadraticCurveTo(-2, -134 + float, 5, -138 + float); ctx.stroke();

  // lampião (luz verde-amarelada)
  ctx.strokeStyle = '#6a5a3a'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(42, -64 + float); ctx.lineTo(44, -52 + float); ctx.stroke();
  ctx.fillStyle = '#5a4a32';
  ctx.fillRect(37, -52 + float, 14, 16);
  ctx.beginPath(); ctx.moveTo(37,-52+float); ctx.lineTo(44,-60+float); ctx.lineTo(51,-52+float); ctx.closePath(); ctx.fill();
  const lamp = ctx.createRadialGradient(44,-44+float,1,44,-44+float,10);
  lamp.addColorStop(0,'#f4ffb0'); lamp.addColorStop(0.5,'#bfe86a'); lamp.addColorStop(1,'rgba(140,200,60,0.2)');
  ctx.fillStyle = lamp;
  ctx.fillRect(40,-49+float,8,10);

  ctx.restore();
}
function drawBossVelho(b, y, flash) {
  // Entidade demoníaca humanoide musculosa escura com cabeça de bode e chifres longos/curvos; aura de fogo
  const body = flash ? '#ffffff' : '#2a1e1c';
  const muscle = flash ? '#ffffff' : '#3b2824';
  const fur = flash ? '#ffffff' : '#4a332a';
  const horn = flash ? '#ffffff' : '#8c7a64';
  ctx.save();
  ctx.translate(b.x, y);
  const sway = Math.sin(b.t * 2.2) * 2;
  const stomp = (b.action && b.action.name === 'pillars') ? Math.sin(b.action.t * 18) * 2 : 0;

  // aura circular de fogo ao fundo
  ctx.save();
  ctx.globalAlpha *= 0.85;
  const auraR = 92 + Math.sin(b.t * 4) * 4;
  const ag = ctx.createRadialGradient(0, -86, auraR*0.2, 0, -86, auraR);
  ag.addColorStop(0,'rgba(255,120,40,0.05)');
  ag.addColorStop(0.65,'rgba(255,90,20,0.18)');
  ag.addColorStop(0.85,'rgba(255,150,50,0.35)');
  ag.addColorStop(1,'rgba(255,80,10,0)');
  ctx.fillStyle = ag; ctx.beginPath(); ctx.arc(0,-86,auraR,0,7); ctx.fill();
  // chamas da aura
  for(let i=0;i<18;i++){
    const a = (i/18)*Math.PI*2 + b.t*0.6;
    const rr = auraR - 6 + Math.sin(b.t*8+i)*6;
    const fx = Math.cos(a)*rr, fy = -86 + Math.sin(a)*rr*0.85;
    const fh = 14 + Math.sin(b.t*10+i*1.7)*8;
    ctx.fillStyle = i%2? '#ff8a2a':'#ffbf4a';
    ctx.beginPath(); ctx.moveTo(fx-5,fy); ctx.quadraticCurveTo(fx,fy-fh,fx+5,fy); ctx.quadraticCurveTo(fx,fy-fh*0.4,fx-5,fy); ctx.fill();
  }
  ctx.restore();

  // pernas
  for(const s of [-1,1]){
    ctx.fillStyle = body;
    ctx.fillRect(s*18-14, -54 + (s>0?stomp:-stomp), 20, 54 - (s>0?stomp:-stomp));
    // cascos
    ctx.fillStyle = '#5a4a3a';
    ctx.fillRect(s*18-16, -4, 26, 8);
  }
  // torso musculoso
  const torso = () => {
    ctx.beginPath();
    ctx.moveTo(-44,-52);
    ctx.quadraticCurveTo(-54,-110,-22,-136);
    ctx.lineTo(22,-136);
    ctx.quadraticCurveTo(54,-110,44,-52);
    ctx.closePath();
  };
  ctx.fillStyle = body; torso(); ctx.fill();
  ctx.save(); torso(); ctx.clip();
  ctx.fillStyle = muscle;
  ctx.fillRect(-30,-128,18,70); ctx.fillRect(12,-128,18,70);
  ctx.fillStyle = 'rgba(255,120,60,0.08)';
  ctx.fillRect(-54,-140,108,90);
  ctx.restore();
  ctx.strokeStyle = 'rgba(10,5,4,0.65)'; ctx.lineWidth=1.6; torso(); ctx.stroke();

  // braços musculosos
  for(const s of [-1,1]){
    ctx.strokeStyle = muscle; ctx.lineWidth = 10; ctx.lineCap='round';
    ctx.beginPath(); ctx.moveTo(s*38,-118); ctx.quadraticCurveTo(s*62,-98+sway,s*54,-66+sway); ctx.stroke();
    // mão com fogo quando conjura
    ctx.fillStyle = fur; ctx.beginPath(); ctx.arc(s*54,-64+sway,7,0,7); ctx.fill();
  }

  // cabeça de bode
  ctx.fillStyle = fur;
  ctx.beginPath(); ctx.ellipse(0,-152,24,22,0,0,7); ctx.fill();
  // focinho
  ctx.fillStyle = '#6a5548';
  ctx.beginPath(); ctx.ellipse(0,-140,14,12,0,0,7); ctx.fill();
  ctx.fillStyle = '#2a1e1a';
  ctx.fillRect(-7,-136,14,5);
  // olhos demoníacos
  bossEye(b, -8, -154, 3.2, flash);
  bossEye(b, 8, -154, 3.2, flash);
  // orelhas
  ctx.fillStyle = fur;
  ctx.beginPath(); ctx.ellipse(-24,-156,7,4,-0.6,0,7); ctx.fill();
  ctx.beginPath(); ctx.ellipse(24,-156,7,4,0.6,0,7); ctx.fill();

  // chifres longos e curvos
  ctx.strokeStyle = horn; ctx.lineWidth = 7; ctx.lineCap='round';
  for(const s of [-1,1]){
    ctx.beginPath();
    ctx.moveTo(s*12,-168);
    ctx.quadraticCurveTo(s*34,-184, s*52,-176);
    ctx.quadraticCurveTo(s*66,-168, s*60,-150);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(60,50,40,0.35)'; ctx.lineWidth=1.5;
    for(let i=0;i<3;i++){ ctx.beginPath(); ctx.arc(s*34, -174+i*6, 6+i*2, s>0?Math.PI*0.9:Math.PI*0.1, s>0?Math.PI*1.4:Math.PI*0.6); ctx.stroke(); }
    ctx.strokeStyle = horn; ctx.lineWidth = 7;
  }

  // fogo nas mãos quando ataca
  const pulse = 0.6 + 0.4 * Math.sin(b.t * 8);
  if (b.action && ['pillars','summon','ring','wave'].indexOf(b.action.name) !== -1) {
    for (const s of [-1,1]) {
      const gx = s*54, gy = -66 + sway;
      const g = ctx.createRadialGradient(gx,gy,2,gx,gy,22*pulse);
      g.addColorStop(0,'#fff2b0'); g.addColorStop(0.4,'#ff8a3a'); g.addColorStop(1,'rgba(255,80,20,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(gx,gy,22*pulse,0,7); ctx.fill();
    }
  }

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

function drawBossCoronel(b, y, flash) {
  const skin = flash ? '#fff' : '#7a6a5a';
  const coat = flash ? '#fff' : '#2a2422';
  const hat = flash ? '#fff' : '#3a2a1e';
  const blood = flash ? '#fff' : '#7a1a1a';
  ctx.save(); ctx.translate(b.x, y);
  const sway = Math.sin(b.t*1.6)*2;
  // legs
  ctx.fillStyle = '#2b2320';
  ctx.fillRect(-18,-44,14,44); ctx.fillRect(6,-44,14,44);
  ctx.fillStyle = '#1a1412'; ctx.fillRect(-22,-8,20,8); ctx.fillRect(4,-8,20,8);
  // coat/body
  ctx.fillStyle = coat; ctx.fillRect(-30,-116,60,74);
  ctx.fillStyle = '#4a3a30'; ctx.fillRect(-10,-110,20,60); // vest
  ctx.fillStyle = '#d8d0c0'; ctx.fillRect(-6,-106,12,18); // shirt
  ctx.fillStyle = blood; ctx.fillRect(-2,-98,6,20); // blood stain
  // arms
  ctx.save(); ctx.translate(-28,-100+sway); ctx.rotate(-0.2);
  ctx.fillStyle = coat; ctx.fillRect(-8,0,12,46); ctx.fillStyle = skin; ctx.fillRect(-6,44,10,10); ctx.restore();
  ctx.save(); ctx.translate(28,-100-sway); ctx.rotate(0.2);
  ctx.fillStyle = coat; ctx.fillRect(-4,0,12,46); ctx.fillStyle = skin; ctx.fillRect(-4,44,10,10); ctx.restore();
  // head
  ctx.fillStyle = skin; ctx.fillRect(-16,-150,32,34);
  // hat
  ctx.fillStyle = hat; ctx.fillRect(-34,-154,68,8); ctx.fillRect(-18,-176,36,24);
  // eyes
  bossEye(b,-6,-136,2.4,flash); bossEye(b,6,-136,2.4,flash);
  // mouth
  ctx.strokeStyle = '#3a1a14'; ctx.lineWidth=2; ctx.beginPath(); ctx.moveTo(-7,-124); ctx.lineTo(7,-124); ctx.stroke();
  ctx.restore();
}

function drawBossFantasma(b, y, flash) {
  ctx.save(); ctx.translate(b.x, y + Math.sin(b.t*2)*6);
  const body = flash ? '#fff' : '#c8d8e4';
  const glow = flash ? '#fff' : '#9ad7e6';
  ctx.globalAlpha *= 0.88;
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.moveTo(-44,-10); ctx.quadraticCurveTo(-52,-80,-20,-120); ctx.quadraticCurveTo(0,-150,20,-120); ctx.quadraticCurveTo(52,-80,44,-10);
  for(let i=0;i<6;i++){ const xx=44-i*18; const yy=-10 + (i%2?14:0); ctx.quadraticCurveTo(xx-9,yy+10,xx-18,-10+(i%2?0:10)); }
  ctx.closePath(); ctx.fill();
  ctx.globalAlpha *= 0.5; ctx.fillStyle = glow;
  ctx.beginPath(); ctx.ellipse(0,-80,34,48,0,0,Math.PI*2); ctx.fill();
  ctx.globalAlpha = 1;
  bossEye(b,-12,-98,3.2,flash); bossEye(b,12,-98,3.2,flash);
  ctx.fillStyle = '#1a2230'; ctx.beginPath(); ctx.ellipse(0,-70,8,12,0,0,Math.PI*2); ctx.fill();
  // tattered arms
  ctx.strokeStyle = body; ctx.lineWidth=10; ctx.lineCap='round';
  ctx.beginPath(); ctx.moveTo(-34,-92); ctx.quadraticCurveTo(-70,-72,-58,-40); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(34,-92); ctx.quadraticCurveTo(70,-72,58,-40); ctx.stroke();
  ctx.restore();
}

function drawBossEspantalho(b, y, flash) {
  ctx.save(); ctx.translate(b.x, y);
  const wood = flash ? '#fff' : '#6a4a2a';
  const cloth = flash ? '#fff' : '#7a6a3a';
  const dark = flash ? '#fff' : '#3d3320';
  // pole legs
  ctx.strokeStyle = wood; ctx.lineWidth=10; ctx.lineCap='round';
  ctx.beginPath(); ctx.moveTo(-10,-50); ctx.lineTo(-16,-2); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(10,-50); ctx.lineTo(16,-2); ctx.stroke();
  // body/pole
  ctx.fillStyle = wood; ctx.fillRect(-6,-150,12,150);
  // arms
  ctx.strokeStyle = wood; ctx.lineWidth=8;
  ctx.beginPath(); ctx.moveTo(-52,-110); ctx.lineTo(52,-96); ctx.stroke();
  // sleeves
  ctx.fillStyle = cloth;
  ctx.beginPath(); ctx.moveTo(-50,-116); ctx.lineTo(-10,-108); ctx.lineTo(-14,-86); ctx.lineTo(-46,-90); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(50,-102); ctx.lineTo(10,-108); ctx.lineTo(14,-86); ctx.lineTo(46,-80); ctx.closePath(); ctx.fill();
  // torso rag
  ctx.fillStyle = dark; ctx.fillRect(-22,-118,44,46);
  ctx.fillStyle = cloth; ctx.fillRect(-18,-114,36,10);
  // rope
  ctx.strokeStyle = '#b08a52'; ctx.lineWidth=3; ctx.beginPath(); ctx.moveTo(-18,-74); ctx.lineTo(18,-74); ctx.stroke();
  // head sack
  ctx.fillStyle = '#8a7652';
  ctx.beginPath(); ctx.ellipse(0,-140,20,24,0,0,Math.PI*2); ctx.fill();
  ctx.fillStyle = '#5a4a2a'; ctx.fillRect(-14,-162,28,10);
  bossEye(b,-7,-142,2.8,flash,0.95); bossEye(b,7,-142,2.8,flash,0.95);
  ctx.strokeStyle = '#2a1a10'; ctx.lineWidth=2; ctx.beginPath(); ctx.moveTo(-8,-128); ctx.lineTo(-2,-124); ctx.lineTo(4,-128); ctx.lineTo(8,-125); ctx.stroke();
  // straw
  ctx.strokeStyle = '#d6c06a'; ctx.lineWidth=2;
  for(let i=0;i<5;i++){ ctx.beginPath(); ctx.moveTo(-18+i*9,-160); ctx.lineTo(-22+i*10,-176-(i%2)*6); ctx.stroke(); }
  ctx.restore();
}

function drawBossBode(b, y, flash) {
  ctx.save(); ctx.translate(b.x, y);
  const fur = flash ? '#fff' : '#2a1f1b';
  const dark = flash ? '#fff' : '#151110';
  const bone = flash ? '#fff' : '#cdbb9a';
  const glow = flash ? '#fff' : b.eyes;
  const sway = Math.sin(b.t*1.8)*3;
  // legs
  ctx.fillStyle = dark; ctx.fillRect(-22,-46,14,46); ctx.fillRect(8,-46,14,46);
  ctx.fillStyle = '#3a2a22'; ctx.fillRect(-26,-10,20,10); ctx.fillRect(6,-10,20,10);
  // torso muscular
  ctx.fillStyle = fur; ctx.beginPath(); ctx.moveTo(-34,-120); ctx.quadraticCurveTo(-44,-70,-30,-40); ctx.lineTo(30,-40); ctx.quadraticCurveTo(44,-70,34,-120); ctx.quadraticCurveTo(0,-132,-34,-120); ctx.fill();
  ctx.fillStyle = dark; ctx.fillRect(-10,-104,20,44);
  // arms
  for(const s of [-1,1]){ ctx.save(); ctx.translate(s*34,-108 + sway*(s>0?1:-1)); ctx.rotate(s*0.18); ctx.fillStyle = fur; ctx.fillRect(-10,0,20,50); ctx.fillStyle = bone; ctx.fillRect(-8,46,16,8); ctx.restore(); }
  // shoulders
  ctx.fillStyle = dark; ctx.beginPath(); ctx.ellipse(-34,-112,12,10,0,0,Math.PI*2); ctx.fill(); ctx.beginPath(); ctx.ellipse(34,-112,12,10,0,0,Math.PI*2); ctx.fill();
  // head (goat)
  ctx.fillStyle = bone; ctx.beginPath(); ctx.ellipse(0,-146,18,22,0,0,Math.PI*2); ctx.fill();
  ctx.fillStyle = dark; ctx.fillRect(-14,-150,28,12);
  // horns
  ctx.strokeStyle = bone; ctx.lineWidth=6; ctx.lineCap='round';
  ctx.beginPath(); ctx.moveTo(-12,-158); ctx.quadraticCurveTo(-38,-170,-44,-196); ctx.quadraticCurveTo(-46,-210,-34,-216); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(12,-158); ctx.quadraticCurveTo(38,-170,44,-196); ctx.quadraticCurveTo(46,-210,34,-216); ctx.stroke();
  // muzzle
  ctx.fillStyle = '#b8a88a'; ctx.fillRect(-10,-136,20,16);
  ctx.fillStyle = '#2a1a16'; ctx.fillRect(-6,-126,12,4);
  // eyes glow
  bossEye(b,-7,-146,2.8,flash); bossEye(b,7,-146,2.8,flash);
  // fire aura
  ctx.globalAlpha = 0.18; ctx.fillStyle = glow;
  for(let i=0;i<5;i++){ ctx.beginPath(); ctx.ellipse((i-2)*12, -30 - i*18, 18-i*2, 26-i*2, 0, 0, Math.PI*2); ctx.fill(); }
  ctx.globalAlpha = 1;
  ctx.restore();
}