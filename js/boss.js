/* ============================================================
   BOSS — criação, ataques, dano e desenho dos chefes
   ============================================================ */

function spawnBoss() {
  const def = Game.levelDef, cfg = def.boss;
  const rev = !!def.reverse;
  Game.boss = {
    name: cfg.name,
    hp: cfg.hp, maxHp: cfg.hp,
    w: cfg.w, h: cfg.h,
    x: rev ? 420 : def.width - 420, y: GROUND,
    minX: rev ? 120 : def.width - 900 + 90,
    maxX: rev ? Math.max(140, def.arena.wall - 90) : def.width - (def.id === 'casarao' ? 210 : 120),
    speed: cfg.speed,
    attacks: cfg.attacks.slice(),
    palette: cfg.palette, eyes: cfg.eyes,
    floating: !!cfg.floating,
    fly: !!cfg.fly,
    t: 0, intro: 1.8, hitFlash: 0,
    action: null, actionTimer: 1.5, lastAttack: null,
    dir: rev ? 1 : -1, enraged: false, dead: false, deadT: 0,
    fast: !!cfg.fast,
    dy: 0, dvy: 0, bob: 0, alpha: 1,
    ghostly: def.id === 'hospital',
    ghostVisible: true, ghostT: 2.2, diving: false
  };
  Game.bossActive = true;
  if (typeof bruxaSpawnBichos === 'function') bruxaSpawnBichos();
  if (def.id === 'bode' && typeof bodeInitBoss === 'function') bodeInitBoss(Game.boss);
  Game.banner = { title: cfg.name, sub: 'CHEFE DA FASE', t: 3.4, danger: true };
  /* garante que a parede fique sempre atrás do jogador, sem empurrá-lo para fora da arena */
  const p = Game.player;
  const wallX = rev
    ? Math.max(def.arena.wall, (p ? Math.floor(p.x) + p.w + 30 : def.arena.wall))
    : Math.min(def.arena.wall, (p ? Math.floor(p.x) - 30 : def.arena.wall));
  const wall = { x: wallX, y: 0, w: 18, h: GROUND, type: 'solid', invisible: true };
  Game.platforms.push(wall);
  Game.arenaWall = wall;
  /* suprimentos para a luta */
  const side = rev ? -1 : 1;
  Game.pickups.push({ x: def.arena.start + 70 * side, y: GROUND - 34, base: GROUND - 34, type: 'ammo', bob: 0, taken: false });
  Game.pickups.push({ x: def.arena.start + 140 * side, y: GROUND - 34, base: GROUND - 34, type: 'hp', bob: 2, taken: false });

  /* Duas plataformas na arena: uma em cada ponta, para o jogador lutar por cima.
     Ficam a 150 px do chão: dentro do alcance do pulo de Pedricoph (160 px). */
  const platY = GROUND - 150;
  const pw = 156;
  const leftX = rev ? 60 : def.arena.start + 46;
  const rightX = rev ? Math.max(240, def.arena.start - 220) : def.width - 236;
  Game.platforms.push({ x: leftX, y: platY, w: pw, h: 16, type: 'oneway', move: null, baseY: platY, prevY: platY, phase: 0 });
  Game.platforms.push({ x: rightX, y: platY, w: pw, h: 16, type: 'oneway', move: null, baseY: platY, prevY: platY, phase: 0 });
}

/* posição visual do chefe (o corpo flutuante da Bruxa fica acima do pé lógico) */
function bossVisualY(b) {
  /* Cabeça de Bode: fica suspenso no portal, acima da arena */
  if (b.bodeFloat) return b.y + b.dy - b.bodeFloat;
  if (b.fly) return b.y + b.dy - (b.diving ? 6 : 158 + Math.sin(b.bob) * 14);
  return b.y + b.dy - (b.floating ? (b.diving ? 4 : 26 + Math.sin(b.bob) * 10) : 0);
}

/* caixa de colisão do corpo do chefe */
function bossBodyBox(b) {
  return { x: b.x - b.w / 2, y: bossVisualY(b) - b.h, w: b.w, h: b.h };
}

/* o jogador está acima da cabeça do chefe (pulando/aterrissando nela)?
   Nessa faixa ele não toma dano de contato nem de golpes corporais. */
function playerAboveBoss(p, b) {
  if (!p || !b || b.dead) return false;
  if ((p.stompT || 0) > 0) return true;
  const top = bossVisualY(b) - b.h;
  return p.y + p.h <= top + 18 &&
    p.x + p.w > b.x - b.w / 2 - 10 &&
    p.x < b.x + b.w / 2 + 10;
}

function updateBoss(dt) {
  const b = Game.boss;
  if (!b) return;
  b.t += dt;
  b.bob += dt * 2;
  b.hitFlash = Math.max(0, b.hitFlash - dt);
  if (saveData.criaturaJacare && typeof updateCriaturaJacareAnim === 'function') updateCriaturaJacareAnim(b, dt);
  if (saveData.corpoSecoDuro && b.name === 'O Corpo Seco' && typeof updateCorpoSecoAnim === 'function') updateCorpoSecoAnim(b, dt);
  if (saveData.coronelQuadrado && b.name === 'O Coronel' && typeof updateCoronelQuadradoAnim === 'function') updateCoronelQuadradoAnim(b, dt);
  if (saveData.bruxaArte && b.name === 'A Bruxa' && typeof updateBruxaAnim === 'function') updateBruxaAnim(b, dt);
  if (Game.levelDef.id === 'bruxa' && typeof bruxaUpdateBichos === 'function') bruxaUpdateBichos(dt);
  /* a Bruxa sempre encara o Pedricoph, dos dois lados */
  if (b.name === 'A Bruxa' && Game.player) {
    const bdx = (Game.player.x + Game.player.w / 2) - b.x;
    if (Math.abs(bdx) > 4) b.dir = sign(bdx) || b.dir;
  }
  /* Cabeça de Bode: luta propria (parado, imune, manda bichos) */
  if (Game.levelDef.id === 'bode' && typeof updateBodeBoss === 'function') { updateBodeBoss(b, dt); return; }
  if (b.dead) { b.deadT += dt; return; }
  if (b.intro > 0) { b.intro -= dt; if (b.intro <= 0) AudioSys.roar(); return; }

  /* Fantasma do hospital: alterna entre intangible (atravessa o cenário)
     e visível (único momento em que pode ser ferido). */
  if (b.ghostly) {
    b.ghostT -= dt;
    if (b.ghostT <= 0) {
      b.ghostVisible = !b.ghostVisible;
      b.ghostT = b.ghostVisible ? 2.0 : 2.8;
      if (b.ghostVisible) {
        spawnBurst(b.x, bossVisualY(b) - b.h / 2, 18, b.eyes, { max: 220, lifeMax: 0.5 });
        AudioSys.blink();
      }
    }
    if (!b.action || b.action.name !== 'blink') {
      const target = b.ghostVisible ? 1 : 0.22;
      b.alpha = approach(b.alpha, target, dt * 3.2);
    }
  }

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
      b.diving = false;
      b.action = null;
      b.actionTimer = (b.enraged ? 0.9 : 1.25) * (b.fast ? 0.66 : 1);
    }
  } else {
    b.actionTimer -= dt;
    if (b.actionTimer <= 0 && !p.dead) pickBossAction(b);
  }

  if (!p.dead) {
    const box = bossBodyBox(b);
    if (!playerAboveBoss(p, b) && overlap(box, p.box())) hurtPlayer(16, b.x);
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
    claw: 1.1, lunge: 1.2, slam: 1.4, charge: 1.35, pounce: 1.9,
    shoot: 1.8, dive: 2.5, crows: 1.7, whip: 1.35, doze: 1.6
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
        let reachF = 0.72, boxW = 68;
        if (b.name && b.name.indexOf('Espantalho') >= 0) { reachF = 1.35; boxW = 118; }
        else if (b.name && b.name.indexOf('Corpo Seco') >= 0) { reachF = 0.98; boxW = 90; }
        const reach = b.w * reachF;
        const box = { x: b.x + b.dir * reach - boxW / 2, y: b.y - b.h + 18, w: boxW, h: b.h - 20 };
        if (!playerAboveBoss(p, b) && overlap(box, p.box())) hurtPlayer(18, b.x);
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
        if (!playerAboveBoss(p, b) && overlap(box, p.box())) hurtPlayer(20, b.x);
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
        if (!playerAboveBoss(p, b) && overlap(box, p.box())) hurtPlayer(22, b.x);
      }
      break;

    case 'shoot':
      if (a.shotIdx == null) a.shotIdx = 0;
      if (a.shotIdx === 0 && a.t > 0.4) {
        b.dir = sign(px - b.x) || b.dir;
        a.shotIdx = 1;
      }
      /* a 12 dispara quatro vezes, com a arma apontada */
      if (a.shotIdx >= 1 && a.shotIdx <= 4 && a.t > 0.4 + a.shotIdx * 0.22) {
        const sx = b.x + b.dir * (b.w * 0.85);
        const sy = bossVisualY(b) - b.h * 0.73;
        const ang = Math.atan2((p.y + p.h * 0.4) - sy, px - sx);
        spawnBullet(sx, sy, ang + rnd(-0.035, 0.035), 780, 11, false, {
          kind: 'bullet', r: 3.2, color: '#ffd27a', life: 1.6
        });
        spawnBurst(sx, sy, 5, '#ffe6a2', { max: 120, lifeMax: 0.22 });
        AudioSys.shoot();
        a.shotIdx++;
      }
      /* depois dos tiros ele recarrega: janela ideal para contra-atacar */
      break;

    case 'whip': {
      /* chicote: curto no normal, bem mais longo na furia */
      if (!a.fired && a.t > 0.42) {
        a.fired = true;
        b.dir = sign(px - b.x) || b.dir;
        const fury = !!b.enraged;
        const reach = b.w * (fury ? 2.05 : 1.15);
        const box = { x: b.dir > 0 ? b.x - 10 : b.x - reach + 10, y: b.y - b.h + 8, w: reach, h: b.h - 10 };
        if (!playerAboveBoss(p, b) && overlap(box, p.box())) hurtPlayer(fury ? 22 : 17, b.x);
        spawnBurst(b.x + b.dir * reach * 0.8, b.y - b.h * (fury ? 0.42 : 0.55), fury ? 12 : 7,
          '#b89a68', { max: fury ? 200 : 140, lifeMax: 0.3, grav: 800 });
        AudioSys.knife();
        Game.shake = Math.max(Game.shake, fury ? 8 : 4);
      }
      break;
    }

    case 'doze':
      if (!a.fired && a.t > 0.5) {
        a.fired = true;
        b.dir = sign(px - b.x) || b.dir;
        for (let i = -2; i <= 2; i++) {
          const sx = b.x + b.dir * b.w * 0.35;
          const sy = bossVisualY(b) - b.h * 0.56;
          const ang = Math.atan2((p.y + p.h * 0.5) - sy, px - sx) + i * 0.13;
          spawnBullet(sx, sy, ang, 980, 12, false, {
            kind: 'bullet', r: 3, color: '#ffcf7a', life: 0.5
          });
        }
        /* a coronha e o cano curto tambem machucam de perto */
        if (!playerAboveBoss(p, b) && Math.abs(px - b.x) < 128 && Math.abs(py - (b.y - b.h * 0.5)) < b.h * 0.7) {
          hurtPlayer(20, b.x);
        }
        spawnBurst(b.x + b.dir * b.w * 0.45, bossVisualY(b) - b.h * 0.56, 12, '#ffe6a2', { max: 220, lifeMax: 0.3 });
        AudioSys.shoot(true);
        Game.shake = Math.max(Game.shake, 7);
      }
      break;

    case 'dive':
      if (!a.fired && a.t > 0.5) {
        a.fired = true;
        b.dashDir = sign(px - b.x) || -1;
        b.dir = b.dashDir;
        b.diving = true;
        for (let i = -1; i <= 1; i++) {
          spawnBullet(b.x, bossVisualY(b) - b.h * 0.3, Math.PI / 2 + i * 0.35, 240, 10, false, {
            kind: 'orb', r: 6, color: b.eyes, life: 2.2
          });
        }
        AudioSys.dash();
      }
      if (b.diving) {
        b.x += b.dashDir * 640 * dt;
        b.x = clamp(b.x, b.minX, b.maxX);
        const box = { x: b.x - b.w * 0.45, y: bossVisualY(b) - b.h, w: b.w * 0.9, h: b.h };
        if (!playerAboveBoss(p, b) && overlap(box, p.box())) hurtPlayer(18, b.x);
      }
      if (a.t > 1.55) b.diving = false;
      break;

    case 'crows':
      if (!a.fired && a.t > 0.45) {
        a.fired = true;
        for (let i = -1; i <= 1; i++) {
          const sx = b.x + i * 58;
          const sy = bossVisualY(b) - b.h * 0.72 - Math.abs(i) * 16;
          const ang = Math.atan2((p.y + p.h * 0.4) - sy, px - sx) + i * 0.1;
          spawnBullet(sx, sy, ang, 350, 12, false, {
            kind: 'crow', r: 7, color: '#241a2a', life: 2.8, flap: rnd(0, 6)
          });
        }
        AudioSys.cast();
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

function damageBoss(dmg, opts) {
  const b = Game.boss;
  if (!b || b.dead) return;
  const bypass = !!(opts && opts.bypass);
  /* Cabeça de Bode: nao toma dano direto; so os bichos que ele manda ferem */
  if (Game.levelDef.id === 'bode' && !bypass) {
    if (typeof bodeImmune === 'function') bodeImmune(b);
    return;
  }
  /* o Fantasma só pode ser ferido quando está totalmente visível */
  if (b.ghostly && b.alpha < 0.85) return;
  b.hp = Math.max(0, b.hp - dmg);
  b.hitFlash = 0.1;
  Game.hitStop = Math.max(Game.hitStop || 0, 0.03);
  spawnBurst(b.x + rnd(-b.w / 3, b.w / 3), bossVisualY(b) - b.h * 0.62 + rnd(-30, 30), 4, '#ffe9a8', { max: 160, lifeMax: 0.4 });
  AudioSys.bossHit();
  Game.shake = Math.max(Game.shake, 3);
  if (b.hp <= 0) {
    b.dead = true;
    b.action = null;
    b.diving = false;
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
  const y = bossVisualY(b);
  const alpha = b.alpha;
  const flash = b.hitFlash > 0;

  ctx.save();
  ctx.globalAlpha = b.dead ? Math.max(0, 1 - b.deadT / 1.6) : alpha;

  /* bichinhos da Bruxa cobrindo o chao da arena */
  if (Game.levelDef.id === 'bruxa' && typeof drawBruxaBichos === 'function') drawBruxaBichos();
  /* telegrafo dos golpes do Cabeça de Bode */
  if (Game.levelDef.id === 'bode' && typeof drawBodeWarnings === 'function') drawBodeWarnings(b, y);

  if (!b.dead) {
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    ctx.beginPath();
    ctx.ellipse(b.x, b.y + 2, b.w * 0.42, 7, 0, 0, 7);
    ctx.fill();
  }

  ctx.save();
  const flip = b.dir || -1;
  ctx.translate(b.x, 0);
  ctx.scale(flip, 1);
  ctx.translate(-b.x, 0);
  if (theme === 'forest') { if (!(saveData.corpoSecoDuro && drawCorpoSecoRig(b, y, flash))) drawBossCorpo(b, y, flash); }
  else if (theme === 'cave') { if (saveData.criaturaJacare) drawBossCriaturaJacare(b, y, flash); else drawBossCriatura(b, y, flash); }
  else if (theme === 'mansion') { if (!(saveData.coronelQuadrado && drawCoronelQuadradoRig(b, y, flash))) drawBossCoronel(b, y, flash); }
  else if (theme === 'witch') { if (!(saveData.bruxaArte && drawBruxaRig(b, y, flash))) drawBossBruxa(b, y, flash); }
  else if (theme === 'hospital') drawBossFantasma(b, y, flash);
  else if (theme === 'farm') drawBossEspantalho(b, y, flash);
  else if (theme === 'infernal') {
    if (b.name && b.name.indexOf('Bode') >= 0) {
      let drew = false;
      if (saveData.bodeArte && typeof drawBodeBirth === 'function') drew = drawBodeBirth(b, y, flash);
      if (!drew && !(saveData.bodeArte && drawBodeRig(b, y, flash))) drawBossBode(b, y, flash);
    } else drawBossVelho(b, y, flash);
  }
  else drawBossOuro(b, y, flash);
  ctx.restore();

  /* braço/perna saindo do portal (fora do espelhamento do corpo) */
  if (Game.levelDef.id === 'bode' && typeof drawBodeLimbs === 'function') drawBodeLimbs(b, y);
  /* bolas de fogo em voo e areas queimando */
  if (Game.levelDef.id === 'bode' && typeof drawBodeBurnZones === 'function') drawBodeBurnZones(b);
  if (Game.levelDef.id === 'bode' && typeof drawBodeFireballs === 'function') drawBodeFireballs(b);

  const bodeBirthArt = Game.levelDef.id === 'bode' && saveData.bodeArte && b.intro > 0 && !b.bodeBirthDone;
  const bodeTelling = b.bodeAct && b.bodeAct.t < b.bodeAct.wind;
  if ((b.intro > 0 && !bodeBirthArt) || bodeTelling || (b.action && ['dash','ring','spikes','pillars','leap','lunge','charge','pounce','slam','claw','wave','shoot','dive','crows'].indexOf(b.action.name) !== -1)) {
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
  /* O Corpo Seco: cadaver alto, pele cinza-esverdeada, macacao azul-escuro,
     bracos muito longos e rosto encovado (referencia da fase 1). */
  const skin = flash ? '#ffffff' : '#97a596';
  const skinHi = flash ? '#ffffff' : '#b9c6b5';
  const skinSh = flash ? '#ffffff' : '#6b7a6c';
  const dead = flash ? '#ffffff' : '#cdd3c4';
  const deadSh = flash ? '#ffffff' : '#9aa794';
  const jeans = flash ? '#ffffff' : '#3b4059';
  const jeansDark = flash ? '#ffffff' : '#272a3d';
  const strap = flash ? '#ffffff' : '#31344a';

  const speed = (b.action && b.action.name === 'lunge') ? 9 : 3.2;
  const step = Math.sin(b.t * speed);
  const sway = Math.sin(b.t * 1.25) * 2.4;
  const claw = !!(b.action && b.action.name === 'claw' && b.action.t > 0.2 && b.action.t < 0.7);

  ctx.save();
  ctx.translate(b.x, y);
  ctx.rotate(Math.sin(b.t * 0.9) * 0.015);

  /* pernas compridas dentro do macacao */
  for (const s of [-1, 1]) {
    const lift = Math.max(0, s > 0 ? step * 7 : -step * 7);
    const hx = s * 11;
    ctx.fillStyle = s < 0 ? jeansDark : jeans;
    ctx.beginPath();
    ctx.moveTo(hx - 9, -76);
    ctx.lineTo(hx + 9, -76);
    ctx.lineTo(hx + 10, -20 + lift);
    ctx.lineTo(hx - 10, -20 + lift);
    ctx.closePath();
    ctx.fill();
    /* barra dobrada */
    ctx.fillStyle = jeansDark;
    ctx.fillRect(hx - 10, -24 + lift, 20, 5);
    /* canela e pe descalco */
    ctx.fillStyle = skinSh;
    ctx.fillRect(hx - 7, -17 + lift, 14, 13);
    ctx.fillStyle = skin;
    ctx.beginPath();
    ctx.ellipse(hx + s * 4, -2 + lift, 12, 4.6, 0, 0, 7);
    ctx.fill();
    ctx.fillStyle = deadSh;
    for (let tdx = 0; tdx < 3; tdx++) {
      ctx.fillRect(hx + s * 4 + (tdx - 1) * 5 + (s > 0 ? 4 : -8), -3 + lift, 3, 3);
    }
    /* vinco da calca */
    ctx.strokeStyle = 'rgba(12,14,22,0.45)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(hx, -70);
    ctx.lineTo(hx + (s > 0 ? 1 : -1), -30 + lift);
    ctx.stroke();
  }

  /* cintura do macacao */
  ctx.fillStyle = jeans;
  ctx.fillRect(-24, -84, 48, 16);
  ctx.fillStyle = jeansDark;
  ctx.fillRect(-24, -72, 48, 4);

  /* torso esqueletico, pele esticada e manchada */
  const torso = () => {
    ctx.beginPath();
    ctx.moveTo(-22, -78);
    ctx.quadraticCurveTo(-26, -104, -19, -124);
    ctx.lineTo(19, -124);
    ctx.quadraticCurveTo(26, -104, 22, -78);
    ctx.closePath();
  };
  ctx.fillStyle = skin;
  torso();
  ctx.fill();

  ctx.save();
  torso();
  ctx.clip();
  const tg = ctx.createLinearGradient(-22, 0, 22, 0);
  tg.addColorStop(0, 'rgba(20,26,22,0.45)');
  tg.addColorStop(0.45, 'rgba(0,0,0,0)');
  tg.addColorStop(1, 'rgba(210,230,205,0.16)');
  ctx.fillStyle = tg;
  ctx.fillRect(-30, -130, 60, 60);
  /* costelas */
  ctx.strokeStyle = 'rgba(58,70,58,0.55)';
  ctx.lineWidth = 2.2;
  for (let i = 0; i < 4; i++) {
    const ry = -116 + i * 10;
    ctx.beginPath(); ctx.arc(0, ry, 15 - i * 1.4, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();
    ctx.beginPath(); ctx.arc(0, ry, 15 - i * 1.4, 1.15 * Math.PI, 1.85 * Math.PI); ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(220,232,216,0.25)';
  ctx.lineWidth = 1.4;
  for (let i = 0; i < 4; i++) {
    const ry = -117 + i * 10;
    ctx.beginPath(); ctx.arc(0, ry, 15 - i * 1.4, 0.2 * Math.PI, 0.8 * Math.PI); ctx.stroke();
  }
  /* manchas de decomposicao */
  const spots = [[-10, -110, 6, 4], [7, -101, 5, 3], [-4, -90, 7, 3], [12, -84, 4, 3], [-14, -86, 4, 2]];
  for (const sp of spots) {
    ctx.fillStyle = 'rgba(88,104,82,0.4)';
    ctx.beginPath(); ctx.ellipse(sp[0], sp[1], sp[2], sp[3], 0.3, 0, 7); ctx.fill();
  }
  /* esterno */
  ctx.strokeStyle = 'rgba(60,70,58,0.4)';
  ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.moveTo(0, -118); ctx.lineTo(0, -84); ctx.stroke();
  ctx.restore();

  ctx.strokeStyle = 'rgba(20,26,20,0.45)';
  ctx.lineWidth = 1.6;
  torso();
  ctx.stroke();

  /* alcas do macacao sobre o peito */
  ctx.strokeStyle = strap;
  ctx.lineWidth = 7;
  ctx.lineCap = 'butt';
  ctx.beginPath(); ctx.moveTo(-15, -124); ctx.lineTo(-20, -82); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(15, -124); ctx.lineTo(20, -82); ctx.stroke();
  ctx.strokeStyle = 'rgba(0,0,0,0.35)';
  ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.moveTo(-16, -120); ctx.lineTo(-21, -86); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(16, -120); ctx.lineTo(21, -86); ctx.stroke();
  /* botoes */
  ctx.fillStyle = '#c9b06a';
  ctx.fillRect(-22, -86, 4, 4);
  ctx.fillRect(18, -86, 4, 4);

  /* bracos muito longos, pendurados ate os joelhos */
  for (const s of [-1, 1]) {
    const reach = (claw && b.dir === s) ? 26 : 0;
    const swingArm = Math.sin(b.t * speed + (s > 0 ? Math.PI : 0)) * 5;
    const shoulderX = s * 21, shoulderY = -120;
    const elbowX = s * (38 + reach * 0.4), elbowY = -94 + sway + swingArm * 0.4;
    const handX = s * (34 + reach), handY = -56 + sway + swingArm;

    ctx.strokeStyle = s < 0 ? skinSh : skin;
    ctx.lineWidth = 8;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(shoulderX, shoulderY);
    ctx.quadraticCurveTo(s * (46 + reach * 0.5), -106 + sway, elbowX, elbowY);
    ctx.stroke();
    ctx.strokeStyle = s < 0 ? skinSh : skinHi;
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(elbowX, elbowY);
    ctx.quadraticCurveTo(s * (44 + reach), -76 + sway, handX, handY);
    ctx.stroke();
    /* cotovelo */
    ctx.fillStyle = skinSh;
    ctx.beginPath(); ctx.arc(elbowX, elbowY, 4.6, 0, 7); ctx.fill();
    /* mao grande e dedos longos */
    ctx.fillStyle = s < 0 ? deadSh : dead;
    ctx.beginPath(); ctx.ellipse(handX, handY + 2, 7.5, 9, s * 0.12, 0, 7); ctx.fill();
    ctx.strokeStyle = deadSh;
    ctx.lineWidth = 2.4;
    for (let f = -1; f <= 1; f++) {
      ctx.beginPath();
      ctx.moveTo(handX + f * 3.2, handY + 7);
      ctx.lineTo(handX + f * 4.2 + s * 1.5, handY + 17 + Math.abs(f) * 2);
      ctx.stroke();
    }
    /* polegar */
    ctx.beginPath();
    ctx.moveTo(handX - s * 6, handY + 2);
    ctx.lineTo(handX - s * 9, handY + 9);
    ctx.stroke();
  }

  /* pescoco longo e fino */
  ctx.fillStyle = skinSh;
  ctx.fillRect(-6, -134, 12, 14);
  ctx.fillStyle = skin;
  ctx.fillRect(-5, -134, 9, 13);

  /* cabeca alongada e encovada */
  ctx.fillStyle = skin;
  ctx.beginPath(); ctx.ellipse(0, -149, 15, 19, 0, 0, 7); ctx.fill();
  ctx.fillStyle = skinHi;
  ctx.beginPath(); ctx.ellipse(-2, -156, 12, 9, -0.15, 0, 7); ctx.fill();
  const fg = ctx.createRadialGradient(-3, -154, 2, 0, -148, 18);
  fg.addColorStop(0, 'rgba(220,232,216,0.18)');
  fg.addColorStop(0.55, 'rgba(0,0,0,0)');
  fg.addColorStop(1, 'rgba(16,22,17,0.5)');
  ctx.fillStyle = fg;
  ctx.beginPath(); ctx.ellipse(0, -149, 15, 19, 0, 0, 7); ctx.fill();
  /* orbitas fundas */
  ctx.fillStyle = '#1b1512';
  ctx.beginPath(); ctx.ellipse(-6, -153, 4.6, 5.2, -0.15, 0, 7); ctx.fill();
  ctx.beginPath(); ctx.ellipse(6, -153, 4.6, 5.2, 0.15, 0, 7); ctx.fill();
  /* olhos mortos */
  ctx.fillStyle = '#c7c0a8';
  ctx.beginPath(); ctx.arc(-6, -152.5, 1.7, 0, 7); ctx.fill();
  ctx.beginPath(); ctx.arc(6, -152.5, 1.7, 0, 7); ctx.fill();
  ctx.fillStyle = '#2a2018';
  ctx.beginPath(); ctx.arc(-5.6, -152.4, 0.9, 0, 7); ctx.fill();
  ctx.beginPath(); ctx.arc(6.4, -152.4, 0.9, 0, 7); ctx.fill();
  /* nariz apodrecido */
  ctx.fillStyle = 'rgba(30,24,20,0.75)';
  ctx.beginPath(); ctx.moveTo(0, -150); ctx.lineTo(-2.6, -143); ctx.lineTo(2.6, -143); ctx.closePath(); ctx.fill();
  /* boca larga com dentes */
  ctx.strokeStyle = 'rgba(26,20,18,0.85)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-8, -139);
  ctx.quadraticCurveTo(0, -135.5, 8, -139);
  ctx.stroke();
  ctx.fillStyle = '#d8d3c4';
  for (let i = -3; i <= 3; i++) {
    ctx.fillRect(i * 2.5 - 0.9, -139.5, 1.8, 3.6);
  }
  /* orelhas pequenas */
  ctx.fillStyle = skinSh;
  ctx.beginPath(); ctx.ellipse(-15, -148, 2.6, 4.2, -0.2, 0, 7); ctx.fill();
  ctx.beginPath(); ctx.ellipse(15, -148, 2.6, 4.2, 0.2, 0, 7); ctx.fill();

  /* fios ralos de cabelo */
  ctx.strokeStyle = 'rgba(30,24,18,0.55)';
  ctx.lineWidth = 1;
  for (let i = 0; i < 5; i++) {
    const hx = -7 + i * 3.5;
    ctx.beginPath(); ctx.moveTo(hx, -165); ctx.quadraticCurveTo(hx + 1, -161, hx + 2, -158); ctx.stroke();
  }

  /* lama nas pernas */
  ctx.fillStyle = 'rgba(40,30,20,0.35)';
  ctx.fillRect(-22, -14, 13, 12);
  ctx.fillRect(9, -12, 12, 10);

  ctx.restore();
}

function drawBossCriatura(b, y, flash) {
  /* A Criatura: fera quadrupede de corpo osseo e cabeca demoniaca vermelha,
     com chifres curvos, olho rubro e brilho vermelho (referencia da fase 2). */
  const bone = flash ? '#ffffff' : '#d9d3c6';
  const boneHi = flash ? '#ffffff' : '#efe9da';
  const boneSh = flash ? '#ffffff' : '#9d978b';
  const boneDark = flash ? '#ffffff' : '#767168';
  const red = flash ? '#ffffff' : '#a52f28';
  const redHi = flash ? '#ffffff' : '#d6503c';
  const redSh = flash ? '#ffffff' : '#611713';
  const mouth = flash ? '#ffffff' : '#2a0c0b';
  const teeth = flash ? '#ffffff' : '#f1e8d4';
  const claw = flash ? '#ffffff' : '#e7e0cf';

  const act = b.action && b.action.name;
  const charge = act === 'charge';
  const pounce = act === 'pounce' && b.action.jumping;
  const run = Math.sin(b.t * (charge ? 20 : 7.5)) * (charge ? 8 : 5);
  const lunge = pounce ? -14 : 0;
  const breath = Math.sin(b.t * 2.2) * 1.2;

  ctx.save();
  ctx.translate(b.x, y);

  const hx = -88 + (charge ? -16 : 0);
  const hy = -76 + lunge * 0.35 + breath;

  /* brilho rubro atras da cabeca */
  const aura = ctx.createRadialGradient(hx - 6, hy - 6, 6, hx - 6, hy - 6, 82);
  aura.addColorStop(0, 'rgba(196,48,44,0.30)');
  aura.addColorStop(0.55, 'rgba(150,30,40,0.14)');
  aura.addColorStop(1, 'rgba(120,20,30,0)');
  ctx.fillStyle = aura;
  ctx.beginPath(); ctx.arc(hx - 6, hy - 6, 82, 0, 7); ctx.fill();

  /* cauda fina */
  ctx.strokeStyle = boneSh;
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(70, -56);
  ctx.quadraticCurveTo(92, -60 + Math.sin(b.t * 3) * 4, 102, -80 + Math.sin(b.t * 3) * 6);
  ctx.stroke();

  /* pernas longas de quadrupede */
  const legs = [
    { ax: 50, ay: -68, kx: 58, ky: -36, fx: 46, fy: 0, ph: 1, back: true },
    { ax: 28, ay: -66, kx: 30, ky: -32, fx: 18, fy: 0, ph: -1, back: true },
    { ax: -36, ay: -70, kx: -52, ky: -36, fx: -58, fy: 0, ph: -1, back: false },
    { ax: -10, ay: -72, kx: -16, ky: -38, fx: -4, fy: 0, ph: 1, back: false }
  ];
  for (const L of legs) {
    const lift = Math.max(0, L.ph * run * 0.9);
    const fx = L.fx + L.ph * run * 0.5;
    const fy = L.fy - lift;
    ctx.strokeStyle = L.back ? boneSh : bone;
    ctx.lineWidth = L.back ? 8 : 9;
    ctx.beginPath();
    ctx.moveTo(L.ax, L.ay);
    ctx.lineTo(L.kx, L.ky);
    ctx.lineTo(fx, fy);
    ctx.stroke();
    ctx.fillStyle = L.back ? boneDark : boneSh;
    ctx.beginPath(); ctx.arc(L.kx, L.ky, L.back ? 4 : 4.6, 0, 7); ctx.fill();
    /* garras */
    ctx.strokeStyle = claw;
    ctx.lineWidth = 2.4;
    for (let c = -1; c <= 1; c++) {
      ctx.beginPath();
      ctx.moveTo(fx, fy - 1);
      ctx.quadraticCurveTo(fx + c * 5, fy - 4, fx + c * 9 + (L.ax < 0 ? -6 : 6), fy - 1);
      ctx.stroke();
    }
  }

  /* corpo osseo, alongado e elevado */
  const body = () => {
    ctx.beginPath();
    ctx.moveTo(-58, -64);
    ctx.quadraticCurveTo(-46, -100, -8, -104 + lunge * 0.35);
    ctx.quadraticCurveTo(32, -108 + lunge * 0.35, 62, -84);
    ctx.quadraticCurveTo(82, -66, 74, -46);
    ctx.quadraticCurveTo(30, -30, -18, -34);
    ctx.quadraticCurveTo(-52, -38, -58, -64);
    ctx.closePath();
  };
  ctx.fillStyle = bone;
  body(); ctx.fill();
  ctx.save(); body(); ctx.clip();
  const bg = ctx.createLinearGradient(0, -108, 0, -30);
  bg.addColorStop(0, 'rgba(255,255,255,0.22)');
  bg.addColorStop(0.45, 'rgba(0,0,0,0)');
  bg.addColorStop(1, 'rgba(30,26,24,0.42)');
  ctx.fillStyle = bg; ctx.fillRect(-70, -120, 170, 100);
  /* costelas */
  ctx.strokeStyle = 'rgba(90,84,76,0.4)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 5; i++) {
    const rx = -30 + i * 18;
    ctx.beginPath();
    ctx.moveTo(rx, -98);
    ctx.quadraticCurveTo(rx + 5, -76 + lunge * 0.2, rx - 2, -52);
    ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(232,226,210,0.3)';
  ctx.lineWidth = 1.4;
  for (let i = 0; i < 4; i++) {
    const rx = -24 + i * 18;
    ctx.beginPath();
    ctx.moveTo(rx, -100);
    ctx.quadraticCurveTo(rx + 5, -78, rx, -58);
    ctx.stroke();
  }
  ctx.restore();
  ctx.strokeStyle = 'rgba(44,38,34,0.55)';
  ctx.lineWidth = 1.8;
  body(); ctx.stroke();

  /* espinhos da coluna */
  ctx.fillStyle = boneSh;
  for (let i = 0; i < 5; i++) {
    const sx = -24 + i * 16;
    const sy = -102 + Math.abs(i - 2) * 2 + lunge * 0.3;
    ctx.beginPath();
    ctx.moveTo(sx - 6, sy);
    ctx.lineTo(sx, sy - 15);
    ctx.lineTo(sx + 6, sy);
    ctx.closePath(); ctx.fill();
  }

  /* pescoco com crina vermelha */
  ctx.fillStyle = redSh;
  ctx.beginPath();
  ctx.moveTo(-30, -100);
  ctx.quadraticCurveTo(-54, -94, hx + 20, hy + 10);
  ctx.quadraticCurveTo(hx + 2, hy + 24, -26, -72);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = red;
  ctx.beginPath();
  ctx.moveTo(-32, -96);
  ctx.quadraticCurveTo(-50, -88, hx + 14, hy + 6);
  ctx.quadraticCurveTo(hx + 4, hy + 16, -28, -80);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = redHi;
  for (let i = 0; i < 4; i++) {
    const sx = -46 + i * 10, sy = -94 + i * 4;
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.lineTo(sx - 8, sy - 12);
    ctx.lineTo(sx + 3, sy - 4);
    ctx.closePath(); ctx.fill();
  }

  /* cabeca demoniaca */
  const head = () => {
    ctx.beginPath();
    ctx.moveTo(hx + 22, hy - 26);
    ctx.quadraticCurveTo(hx - 6, hy - 34, hx - 34, hy - 16);
    ctx.lineTo(hx - 46, hy - 4);
    ctx.quadraticCurveTo(hx - 48, hy + 8, hx - 34, hy + 14);
    ctx.quadraticCurveTo(hx - 6, hy + 24, hx + 24, hy + 12);
    ctx.quadraticCurveTo(hx + 38, hy - 2, hx + 22, hy - 26);
    ctx.closePath();
  };
  ctx.fillStyle = red;
  head(); ctx.fill();
  ctx.save(); head(); ctx.clip();
  const hg = ctx.createLinearGradient(hx - 40, hy - 30, hx + 30, hy + 24);
  hg.addColorStop(0, 'rgba(230,110,80,0.55)');
  hg.addColorStop(0.45, 'rgba(0,0,0,0)');
  hg.addColorStop(1, 'rgba(30,4,4,0.6)');
  ctx.fillStyle = hg; ctx.fillRect(hx - 60, hy - 50, 110, 90);
  /* veias */
  ctx.strokeStyle = 'rgba(70,10,10,0.55)';
  ctx.lineWidth = 1.4;
  ctx.beginPath(); ctx.moveTo(hx + 16, hy - 22); ctx.quadraticCurveTo(hx - 6, hy - 18, hx - 20, hy + 2); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(hx + 8, hy + 12); ctx.quadraticCurveTo(hx - 10, hy + 10, hx - 24, hy + 2); ctx.stroke();
  ctx.restore();
  ctx.strokeStyle = 'rgba(36,6,6,0.65)';
  ctx.lineWidth = 1.6; head(); ctx.stroke();

  /* chifres grandes e grossos */
  const drawHorn = (bx, by, mx, my, tx, ty, w0) => {
    ctx.fillStyle = redSh;
    ctx.beginPath();
    ctx.moveTo(bx - w0, by);
    ctx.quadraticCurveTo(mx - w0 * 0.7, my, tx, ty);
    ctx.quadraticCurveTo(mx + w0 * 0.5, my + 4, bx + w0, by + 2);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = redHi;
    ctx.beginPath();
    ctx.moveTo(bx - w0 * 0.5, by - 2);
    ctx.quadraticCurveTo(mx - w0 * 0.3, my - 2, tx + 2, ty + 4);
    ctx.quadraticCurveTo(mx + w0 * 0.2, my, bx + w0 * 0.2, by);
    ctx.closePath(); ctx.fill();
  };
  drawHorn(hx + 2, hy - 28, hx + 8, hy - 54, hx + 32, hy - 70, 11);
  drawHorn(hx + 16, hy - 24, hx + 28, hy - 44, hx + 52, hy - 56, 8);
  ctx.fillStyle = boneHi;
  ctx.beginPath(); ctx.arc(hx + 32, hy - 70, 3.4, 0, 7); ctx.fill();
  ctx.beginPath(); ctx.arc(hx + 52, hy - 56, 2.6, 0, 7); ctx.fill();

  /* olho rubro brilhante */
  ctx.fillStyle = '#200404';
  ctx.beginPath(); ctx.ellipse(hx - 20, hy - 12, 8, 5.4, -0.25, 0, 7); ctx.fill();
  const eg = ctx.createRadialGradient(hx - 20, hy - 12, 1, hx - 20, hy - 12, 14);
  eg.addColorStop(0, 'rgba(255,240,210,0.95)');
  eg.addColorStop(0.35, 'rgba(255,110,70,0.85)');
  eg.addColorStop(1, 'rgba(200,20,20,0)');
  ctx.fillStyle = eg;
  ctx.beginPath(); ctx.arc(hx - 20, hy - 12, 14, 0, 7); ctx.fill();
  ctx.fillStyle = '#ffe0b0';
  ctx.beginPath(); ctx.arc(hx - 20, hy - 12, 2.1, 0, 7); ctx.fill();

  /* boca aberta com dentes */
  ctx.fillStyle = mouth;
  ctx.beginPath();
  ctx.moveTo(hx - 40, hy + 4);
  ctx.quadraticCurveTo(hx - 20, hy + 22, hx + 10, hy + 16);
  ctx.quadraticCurveTo(hx - 12, hy + 8, hx - 40, hy + 4);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = teeth;
  for (let i = 0; i < 6; i++) {
    const tx = hx - 35 + i * 8;
    ctx.beginPath();
    ctx.moveTo(tx, hy + 5);
    ctx.lineTo(tx + 3.2, hy + 14);
    ctx.lineTo(tx + 6.4, hy + 5);
    ctx.closePath(); ctx.fill();
  }
  for (let i = 0; i < 5; i++) {
    const tx = hx - 28 + i * 8;
    ctx.beginPath();
    ctx.moveTo(tx, hy + 17);
    ctx.lineTo(tx + 3, hy + 9);
    ctx.lineTo(tx + 6, hy + 17);
    ctx.closePath(); ctx.fill();
  }
  /* narina */
  ctx.fillStyle = '#3a0b0a';
  ctx.beginPath(); ctx.ellipse(hx - 38, hy - 2, 2.4, 1.6, 0.3, 0, 7); ctx.fill();
  /* orelha pontuda */
  ctx.fillStyle = redSh;
  ctx.beginPath();
  ctx.moveTo(hx + 14, hy - 20);
  ctx.lineTo(hx + 34, hy - 30);
  ctx.lineTo(hx + 24, hy - 8);
  ctx.closePath(); ctx.fill();

  /* poeira levantada pelas patas */
  if (Math.abs(run) > 4) {
    ctx.fillStyle = 'rgba(120,70,70,0.18)';
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.ellipse(-40 + i * 30, -2 - Math.abs(run) * 0.1, 10 + i * 3, 3, 0, 0, 7);
      ctx.fill();
    }
  }

  ctx.restore();
}

/* Variante da Criatura com a arte do PNG (opcao "Criatura Jacare").
   O PNG e desenhado no lugar do desenho procedural, mantendo a sombra,
   o espelhamento pela direcao e o piscar branco quando o chefe toma dano. */
let criaturaJacareWhiteCanvas = null;
function criaturaJacareWhite() {
  const img = CRIATURA_JACARE_IMG;
  if (!criaturaJacareWhiteCanvas && img.complete && img.naturalWidth) {
    const c = document.createElement('canvas');
    c.width = img.naturalWidth;
    c.height = img.naturalHeight;
    const g = c.getContext('2d');
    g.drawImage(img, 0, 0);
    g.globalCompositeOperation = 'source-in';
    g.fillStyle = '#ffffff';
    g.fillRect(0, 0, c.width, c.height);
    criaturaJacareWhiteCanvas = c;
  }
  return criaturaJacareWhiteCanvas;
}

function drawBossCriaturaJacare(b, y, flash) {
  /* animacao por recortes da propria arte (corrida, salto e ataque) */
  if (typeof drawCriaturaJacareRig === 'function' && drawCriaturaJacareRig(b, y, flash)) return;
  const img = CRIATURA_JACARE_IMG;
  if (!img.complete || !img.naturalWidth) { drawBossCriatura(b, y, flash); return; }
  const act = b.action && b.action.name;
  const charge = act === 'charge';
  const pounce = act === 'pounce' && b.action.jumping;
  const trot = Math.sin(b.t * (charge ? 22 : 9)) * (charge ? 3.2 : 1.6);
  const breathe = Math.sin(b.t * 2.2);
  const w = 236;
  const h = w * (img.naturalHeight / img.naturalWidth);
  const white = flash ? criaturaJacareWhite() : null;
  ctx.save();
  ctx.translate(b.x, y + (pounce ? -12 : 0) + breathe * 1.2);
  ctx.rotate((charge ? 0.055 : 0) + Math.sin(b.t * 3.1) * 0.008);
  ctx.drawImage(white || img, -w / 2, -h + 3 + trot * 0.25, w, h);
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
  /* O Coronel: zumbi cowboy alto, chapeu marrom, rosto cinza-esverdeado,
     camisa vinho, suspensorios, calca azul, botas e bracos esticados. */
  const skin    = flash ? '#ffffff' : '#8fa078';
  const skinSh  = flash ? '#ffffff' : '#5f7050';
  const skinHi  = flash ? '#ffffff' : '#b4c49a';
  const hat     = flash ? '#ffffff' : '#5b3a22';
  const hatDk   = flash ? '#ffffff' : '#38230f';
  const shirt   = flash ? '#ffffff' : '#6e2025';
  const shirtDk = flash ? '#ffffff' : '#491216';
  const vest    = flash ? '#ffffff' : '#2c1a1a';
  const pants   = flash ? '#ffffff' : '#33405e';
  const pantsDk = flash ? '#ffffff' : '#232c44';
  const boot    = flash ? '#ffffff' : '#4a2c18';
  const bootHi  = flash ? '#ffffff' : '#6e4526';
  const blood   = flash ? '#ffffff' : '#8e1a18';
  const hand    = flash ? '#ffffff' : '#cbb46e';
  const teeth   = flash ? '#ffffff' : '#e8e0c8';

  const dir = b.dir || -1;
  const step = Math.sin(b.t * 3.2) * 3.2;
  const sway = Math.sin(b.t * 1.7) * 2;
  const br = Math.sin(b.t * 2.1) * 1.1;

  ctx.save();
  ctx.translate(b.x, y);
  /* direção agora é aplicada no drawBoss (todos os chefes viram) */

  /* pernas */
  ctx.fillStyle = pantsDk;
  ctx.fillRect(-27 + step * 0.5, -56, 19, 42);
  ctx.fillRect(7 - step * 0.5, -56, 19, 42);
  ctx.fillStyle = pants;
  ctx.fillRect(-25 + step * 0.5, -56, 12, 38);
  ctx.fillRect(9 - step * 0.5, -56, 12, 38);

  /* botas */
  ctx.fillStyle = boot;
  ctx.fillRect(-32 + step * 0.5, -16, 27, 16);
  ctx.fillRect(4 - step * 0.5, -16, 29, 16);
  ctx.fillStyle = bootHi;
  ctx.fillRect(-32 + step * 0.5, -16, 27, 4);
  ctx.fillRect(4 - step * 0.5, -16, 29, 4);
  ctx.fillStyle = '#1c120c';
  ctx.fillRect(-32 + step * 0.5, -4, 27, 4);
  ctx.fillRect(4 - step * 0.5, -4, 29, 4);

  /* tronco */
  const tx = sway * 0.5;
  ctx.fillStyle = shirt;
  ctx.beginPath();
  ctx.moveTo(-31 + tx, -121 + br);
  ctx.lineTo(27 + tx, -121 + br);
  ctx.lineTo(31 + tx, -54);
  ctx.lineTo(-29 + tx, -54);
  ctx.closePath(); ctx.fill();
  /* colete escuro */
  ctx.fillStyle = vest;
  ctx.fillRect(-13 + tx, -120 + br, 27, 64);
  /* laterais gastas */
  ctx.fillStyle = shirtDk;
  ctx.fillRect(-31 + tx, -113 + br, 7, 57);
  ctx.fillRect(25 + tx, -113 + br, 6, 57);
  /* suspensorios */
  ctx.strokeStyle = '#1b1111';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(-18 + tx, -119 + br); ctx.lineTo(-15 + tx, -57); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(16 + tx, -119 + br); ctx.lineTo(19 + tx, -57); ctx.stroke();
  /* cinto */
  ctx.fillStyle = '#18100e';
  ctx.fillRect(-30 + tx, -58, 61, 7);
  ctx.fillStyle = '#b89a58';
  ctx.fillRect(-4 + tx, -58, 8, 7);
  /* sangue no peito */
  ctx.fillStyle = blood;
  ctx.beginPath();
  ctx.moveTo(-5 + tx, -116 + br);
  ctx.lineTo(11 + tx, -108 + br);
  ctx.lineTo(5 + tx, -78);
  ctx.lineTo(-7 + tx, -86);
  ctx.closePath(); ctx.fill();
  ctx.fillRect(-22 + tx, -100 + br, 5, 20);
  ctx.fillRect(16 + tx, -92 + br, 4, 16);
  /* rasgos */
  ctx.fillStyle = shirtDk;
  ctx.fillRect(-27 + tx, -72, 8, 11);
  ctx.fillRect(8 + tx, -66, 6, 8);

  /* braco de tras, mais alto */
  ctx.fillStyle = shirtDk;
  ctx.fillRect(23 + tx, -116 + br, 31, 13);
  ctx.fillStyle = skinSh;
  ctx.fillRect(52 + tx, -116 + br, 20, 11);
  ctx.fillStyle = hand;
  ctx.fillRect(71 + tx, -117 + br, 12, 10);
  ctx.fillStyle = skinSh;
  for (let i = 0; i < 3; i++) ctx.fillRect(83 + tx, -116 + br + i * 3, 6, 2);

  /* braco da frente, esticado */
  const armY = -99 + br;
  ctx.fillStyle = shirt;
  ctx.fillRect(22 + tx, armY, 35, 14);
  ctx.fillStyle = shirtDk;
  ctx.fillRect(22 + tx, armY + 10, 35, 4);
  ctx.fillStyle = skin;
  ctx.fillRect(55 + tx, armY + 2, 20, 11);
  ctx.fillStyle = skinSh;
  ctx.fillRect(55 + tx, armY + 10, 20, 3);
  ctx.fillStyle = hand;
  ctx.fillRect(73 + tx, armY + 1, 12, 11);
  /* dedos */
  ctx.fillStyle = hand;
  for (let i = 0; i < 3; i++) ctx.fillRect(85 + tx, armY + 3 + i * 3, 6, 2);

  /* doze (espingarda de cano curto) na mao da frente */
  const whipA = b.action && b.action.name === 'whip' ? Math.min(1, b.action.t / 0.5) : 0;
  ctx.fillStyle = '#2a1d14';
  ctx.fillRect(70 + tx, armY + 3, 32, 6);
  ctx.fillStyle = '#5a3a22';
  ctx.fillRect(66 + tx, armY + 2, 12, 8);
  ctx.fillStyle = '#8a6a3a';
  ctx.fillRect(98 + tx, armY + 2, 5, 7);
  ctx.fillStyle = '#1c120a';
  ctx.fillRect(74 + tx, armY + 9, 8, 6);
  if (b.action && b.action.name === 'doze' && b.action.t > 0.5 && b.action.t < 0.72) {
    const g = ctx.createRadialGradient(105 + tx, armY + 5, 1, 105 + tx, armY + 5, 20);
    g.addColorStop(0, '#fff8c8');
    g.addColorStop(0.4, '#ffcf5a');
    g.addColorStop(1, 'rgba(255,140,30,0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(105 + tx, armY + 5, 20, 0, 7); ctx.fill();
  }
  /* chicote na mao de tras */
  ctx.strokeStyle = '#6a4a2a';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(84 + tx, -111 + br);
  ctx.quadraticCurveTo(112 + tx, -118 + br + whipA * 20, 138 + tx + whipA * 34, -96 + br - whipA * 52);
  ctx.stroke();
  ctx.strokeStyle = '#3a2618';
  ctx.lineWidth = 3.4;
  ctx.beginPath();
  ctx.moveTo(80 + tx, -108 + br);
  ctx.lineTo(88 + tx, -113 + br);
  ctx.stroke();

  /* pescoco */
  ctx.fillStyle = skinSh;
  ctx.fillRect(-8 + tx, -127 + br, 18, 10);

  /* cabeca */
  const hx = tx * 0.7;
  const hy = -154 + br;
  ctx.fillStyle = skin;
  ctx.fillRect(-16 + hx, hy, 33, 31);
  ctx.fillStyle = skinHi;
  ctx.fillRect(-12 + hx, hy + 2, 8, 20);
  /* mandibula */
  ctx.fillStyle = skinSh;
  ctx.fillRect(-14 + hx, hy + 25, 29, 7);
  /* olhos fundos */
  ctx.fillStyle = '#241c14';
  ctx.fillRect(-11 + hx, hy + 9, 7, 6);
  ctx.fillRect(5 + hx, hy + 9, 7, 6);
  bossEye(b, -7 + hx, hy + 12, 2.5, flash);
  bossEye(b, 8 + hx, hy + 12, 2.5, flash);
  /* nariz */
  ctx.fillStyle = '#3a2a20';
  ctx.fillRect(-2 + hx, hy + 16, 4, 5);
  /* boca e dentes */
  ctx.fillStyle = '#2a1412';
  ctx.fillRect(-12 + hx, hy + 23, 24, 8);
  ctx.fillStyle = teeth;
  for (let i = 0; i < 5; i++) ctx.fillRect(-10 + hx + i * 4, hy + 23, 2, 4);
  ctx.fillStyle = blood;
  ctx.fillRect(-1 + hx, hy + 28, 3, 6);
  /* bigode */
  ctx.fillStyle = '#3a2418';
  ctx.fillRect(-13 + hx, hy + 20, 10, 3);
  ctx.fillRect(4 + hx, hy + 20, 10, 3);

  /* chapeu */
  ctx.fillStyle = hatDk;
  ctx.fillRect(-42 + hx, hy - 8, 84, 7);
  ctx.fillStyle = hat;
  ctx.fillRect(-40 + hx, hy - 11, 80, 4);
  ctx.beginPath();
  ctx.moveTo(-23 + hx, hy - 10);
  ctx.lineTo(-19 + hx, hy - 40);
  ctx.lineTo(19 + hx, hy - 40);
  ctx.lineTo(25 + hx, hy - 10);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = hatDk;
  ctx.fillRect(-20 + hx, hy - 22, 41, 7);
  ctx.fillStyle = 'rgba(0,0,0,0.28)';
  ctx.fillRect(-1 + hx, hy - 40, 3, 20);

  /* clarao do tiro */
  if (b.action && b.action.name === 'shoot' && b.action.t > 0.4 && b.action.t < 1.3) {
    const fx = 92 + tx, fy = armY + 6;
    const g = ctx.createRadialGradient(fx, fy, 1, fx, fy, 26);
    g.addColorStop(0, '#fff8c8');
    g.addColorStop(0.35, '#ffd27a');
    g.addColorStop(1, 'rgba(255,160,40,0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(fx, fy, 26, 0, 7); ctx.fill();
  }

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
  // fogo animado: labaredas sobem e tremulam
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 7; i++) {
    const k = i / 6;
    const fl = 0.6 + 0.4 * Math.sin(b.t * (6 + i * 0.7) + i);
    const sway = Math.sin(b.t * (3.4 + i * 0.35) + i * 1.7) * (5 + i * 1.4);
    ctx.globalAlpha = (0.09 + 0.05 * fl) * (1 - k * 0.55);
    ctx.fillStyle = i % 2 ? '#ff7a2a' : glow;
    ctx.beginPath();
    ctx.ellipse(sway, -24 - i * 20, 19 - k * 6 + fl * 3, 28 - k * 8 + fl * 5, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalCompositeOperation = 'source-over';
  ctx.globalAlpha = 1;
  ctx.restore();
}