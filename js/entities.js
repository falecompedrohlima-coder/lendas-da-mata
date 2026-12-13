/* ============================================================
   ENTITIES — jogador, inimigos, projéteis, itens e armadilhas
   ============================================================ */

const easeOut = t => 1 - Math.pow(1 - clamp(t, 0, 1), 3);

/* ---------------- armas secretas ---------------- */
const WEAPONS = {
  pistol: { name: 'Pistola .38', short: 'PISTOLA', pellets: null, fireRate: null, dmg: null, bulletSpeed: null, life: 1.5, spread: 0.09 },
  ak:     { name: 'AK-47', short: 'AK-47', pellets: 1, fireRate: 0.075, dmg: 20, bulletSpeed: 1580, life: 1.1, spread: 0.045 },
  doze:   { name: '12 Doze', short: '12', pellets: 4, fireRate: 0.42, dmg: 13, bulletSpeed: 1080, life: 0.55, spread: 0.055 }
};
function weaponOf(p) { return (p && WEAPONS[p.weapon]) || WEAPONS.pistol; }
function shootStats(p) {
  const w = weaponOf(p), s = p.stats;
  return {
    pellets: w.pellets == null ? s.pellets : w.pellets,
    fireRate: w.fireRate == null ? s.fireRate : w.fireRate,
    dmg: w.dmg == null ? s.dmg : w.dmg,
    bulletSpeed: w.bulletSpeed == null ? s.bulletSpeed : w.bulletSpeed,
    life: w.life || 1.5,
    spread: w.spread == null ? 0.09 : w.spread
  };
}

/* ---------------- jogador ---------------- */
class Player {
  constructor(x, y, charId) {
    this.x = x; this.y = y; this.w = 28; this.h = 48;
    this.vx = 0; this.vy = 0;
    this.charId = charId;
    const s = CHARACTERS[charId];
    this.hp = s.hp;
    this.ammo = s.ammo;
    this.grenades = s.grenades;
    this.loadouts = {};
    this.loadouts[charId] = { grenades: this.grenades };
    this.facing = 1;
    this.onGround = false; this.onPlat = null;
    this.wasOnGround = false;
    this.emptyHintT = 0;
    this.coyote = 0; this.jumpBuffer = 0; this.doubleUsed = false;
    this.fireCd = 0; this.knifeCd = 0; this.grenadeCd = 0;
    this.invuln = 0; this.legPhase = 0;
    this.weapon = 'pistol';
    this.extraLives = 0;
    this.shieldT = 0;
    this.knifeT = 0; this.knifeDir = 1;
    this.aim = 0;
    this.stompT = 0;
    this.dead = false;
    this.safe = { x, y };
    this.safeT = 0;
  }
  get stats() { return CHARACTERS[this.charId]; }
  box() { return { x: this.x, y: this.y, w: this.w, h: this.h }; }
}

function switchCharacter(p, id) {
  const s = CHARACTERS[id];
  if (!s || id === p.charId) return;
  const old = p.stats;
  /* Vida e munição viajam em PORCENTAGEM: 50% continua 50% em qualquer
     caçador, mesmo que a vida/munição máxima mude. */
  const hpPct = old.hp > 0 ? clamp(p.hp / old.hp, 0, 1) : 0;
  const ammoPct = old.ammo > 0 ? clamp(p.ammo / old.ammo, 0, 1) : 0;
  /* granadas continuam guardadas por personagem */
  p.loadouts[p.charId] = { grenades: p.grenades };
  p.charId = id;
  p.hp = Math.max(hpPct > 0 ? 1 : 0, Math.round(s.hp * hpPct));
  p.ammo = Math.max(ammoPct > 0 ? 1 : 0, Math.round(s.ammo * ammoPct));
  const saved = p.loadouts[id];
  p.grenades = clamp(saved && saved.grenades != null ? saved.grenades : s.grenades, 0, s.grenades);
  spawnBurst(p.x + p.w / 2, p.y + p.h / 2, 14, s.color);
  addText(p.x + p.w / 2, p.y - 8, s.short.toUpperCase(), s.color);
  AudioSys.switchChar();
}

/* ---------------- ajudantes ---------------- */
function helperReady() {
  return !!(Game.helper && (Game.helperCd || 0) <= 0 && Game.player && !Game.player.dead);
}

function nearestHelperTarget(x, y, maxD) {
  let best = null, bd = (maxD || 700) * (maxD || 700);
  for (const e of Game.enemies) {
    if (e.dead) continue;
    const b = enemyBox(e);
    const d = (e.x - x) * (e.x - x) + (b.y + b.h / 2 - y) * (b.y + b.h / 2 - y);
    if (d < bd) { bd = d; best = { x: e.x, y: b.y + b.h / 2, e }; }
  }
  const boss = Game.boss;
  if (boss && !boss.dead) {
    const by = bossVisualY(boss) - boss.h / 2;
    const d = (boss.x - x) * (boss.x - x) + (by - y) * (by - y);
    if (d < bd) { bd = d; best = { x: boss.x, y: by, boss }; }
  }
  return best;
}

function useHelperPower() {
  const p = Game.player;
  if (!p || p.dead) return false;
  if (!Game.helper) {
    if (p.emptyHintT <= 0) {
      p.emptyHintT = 2.4;
      addText(p.x + p.w / 2, p.y - 8, 'ESCOLHA UM AJUDANTE ANTES DA FASE', '#ff9a6a');
    }
    AudioSys.empty();
    return false;
  }
  if ((Game.helperCd || 0) > 0) {
    if (p.emptyHintT <= 0) {
      p.emptyHintT = 1.0;
      addText(p.x + p.w / 2, p.y - 8, 'RECARREGANDO ' + Math.ceil(Game.helperCd) + 's', '#ff9a6a');
    }
    AudioSys.empty();
    return false;
  }
  Game.helperCd = 60;
  const id = Game.helper;
  const cx = p.x + p.w / 2, cy = p.y + p.h / 2;
  const info = helperInfo(id);
  Game.banner = { title: info.power.toUpperCase(), sub: info.name + ' entrou em ação', t: 1.8 };

  if (id === 'william') {
    /* chuva de balas: varre os inimigos comuns e fere o chefe */
    let killed = 0;
    for (const e of Game.enemies) {
      if (e.dead) continue;
      if (Math.abs(e.x - cx) < 720) { damageEnemy(e, 9999, sign(e.x - cx) || 1); killed++; }
    }
    for (let i = 0; i < 26; i++) {
      const sx = clamp(cx + rnd(-420, 420), 30, Game.levelDef.width - 30);
      spawnBullet(sx, cy - 230, Math.PI / 2 + rnd(-0.05, 0.05), 980, 26, true, {
        kind: 'bullet', r: 3, color: '#ffe9a8', life: 1.3
      });
    }
    if (Game.boss && !Game.boss.dead) damageBoss(170);
    spawnBurst(cx, cy - 40, 30, '#ffe08a', { max: 340, lifeMax: 0.7 });
    AudioSys.burst();
  } else if (id === 'tiagao') {
    p.weapon = Math.random() < 0.5 ? 'ak' : 'doze';
    p.ammo = Math.min(p.stats.ammo, Math.max(p.ammo, 12) + 8);
    addText(cx, p.y - 14, WEAPONS[p.weapon].name.toUpperCase() + '!', '#ffe07a');
    spawnBurst(cx, cy - 20, 18, '#ffe07a', { max: 240 });
    AudioSys.unlock();
  } else if (id === 'miguel') {
    p.ammo = p.stats.ammo;
    p.grenades += 3;
    addText(cx, p.y - 14, 'MUNICAO CHEIA +3 GRANADAS', '#b7e08a');
    AudioSys.pickup();
  } else if (id === 'leo') {
    p.shieldT = 8;
    p.ammo = Math.min(p.stats.ammo, p.ammo + 12);
    addText(cx, p.y - 14, 'ESCUDO 8s', '#9fd7ff');
    spawnBurst(cx, cy, 24, '#9fd7ff', { max: 260, lifeMax: 0.7 });
    AudioSys.unlock();
  } else if (id === 'emanuel') {
    p.extraLives = (p.extraLives || 0) + 1;
    if (p.hp < p.stats.hp * 0.5) {
      p.hp = Math.min(p.stats.hp, p.hp + Math.round(p.stats.hp * 0.4));
      addText(cx, p.y - 14, 'VIDA EXTRA + CURA', '#b7e88a');
    } else {
      addText(cx, p.y - 14, 'VIDA EXTRA GARANTIDA', '#b7e88a');
    }
    spawnBurst(cx, cy, 22, '#b08ae8', { max: 260 });
    AudioSys.unlock();
  } else if (id === 'roma') {
    Game.drone = { x: cx + p.facing * 40, y: cy - 34, t: 14, fireCd: 0, ph: 0 };
    addText(cx, p.y - 14, 'DRONE ONLINE', '#9fd7ff');
    AudioSys.cast();
  } else if (id === 'renan') {
    p.grenades += 10;
    addText(cx, p.y - 14, '+10 GRANADAS', '#b7e08a');
    AudioSys.pickup();
  }
  return true;
}

function updateHelper(dt) {
  Game.helperCd = Math.max(0, (Game.helperCd || 0) - dt);
  const d = Game.drone;
  if (!d) return;
  const p = Game.player;
  d.t -= dt;
  d.ph = (d.ph || 0) + dt;
  if (d.t <= 0 || !p || p.dead) { Game.drone = null; return; }
  const tx = p.x + p.w / 2 + p.facing * 44;
  const ty = p.y - 30 + Math.sin(d.ph * 3) * 5;
  d.x = lerp(d.x, tx, Math.min(1, dt * 8));
  d.y = lerp(d.y, ty, Math.min(1, dt * 8));
  d.fireCd -= dt;
  if (d.fireCd <= 0) {
    const target = nearestHelperTarget(d.x, d.y, 620);
    if (target) {
      d.fireCd = 0.34;
      const ang = Math.atan2(target.y - d.y, target.x - d.x);
      spawnBullet(d.x, d.y, ang, 780, 18, true, { kind: 'bullet', r: 3, color: '#9fd7ff', life: 1.2 });
      spawnBurst(d.x, d.y, 4, '#9fd7ff', { max: 90, lifeMax: 0.25 });
      AudioSys.shoot(false);
    }
  }
}

function drawHelperWorld() {
  /* escudo do Guga */
  const p = Game.player;
  if (p && !p.dead && (p.shieldT || 0) > 0) {
    ctx.save();
    ctx.globalAlpha = 0.28 + 0.12 * Math.sin(Game.time * 8);
    ctx.strokeStyle = '#9fd7ff';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(p.x + p.w / 2, p.y + p.h / 2, 34, 0, 7);
    ctx.stroke();
    ctx.globalAlpha = 0.08;
    ctx.fillStyle = '#9fd7ff';
    ctx.beginPath();
    ctx.arc(p.x + p.w / 2, p.y + p.h / 2, 34, 0, 7);
    ctx.fill();
    ctx.restore();
  }
  /* drone do Moonskull */
  const d = Game.drone;
  if (!d) return;
  ctx.save();
  ctx.translate(d.x, d.y + Math.sin(d.ph * 3) * 2);
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.beginPath(); ctx.ellipse(0, 14, 12, 4, 0, 0, 7); ctx.fill();
  ctx.fillStyle = '#2b3a4a';
  roundRect(-11, -5, 22, 10, 3); ctx.fill();
  ctx.fillStyle = '#9fd7ff';
  ctx.fillRect(-5, -2, 4, 3);
  ctx.fillStyle = '#1a2530';
  ctx.fillRect(-16, -7, 6, 3);
  ctx.fillRect(10, -7, 6, 3);
  ctx.strokeStyle = 'rgba(159,215,255,0.7)';
  ctx.lineWidth = 1;
  ctx.beginPath(); ctx.arc(0, 0, 14 + Math.sin(Game.time * 6) * 1.5, 0, 7); ctx.stroke();
  ctx.restore();
}

/* mira automática no toque: escolhe o alvo mais próximo, com leve prioridade
   para quem está na frente do personagem */
function touchAimAngle(p, cx, cy) {
  let best = null, bestScore = 780 * 780;
  const consider = (x, y) => {
    const dx = x - cx, dy = y - cy;
    const d2 = dx * dx + dy * dy;
    if (d2 > 780 * 780) return;
    const front = (sign(dx) === p.facing || dx === 0) ? 1 : 1.35;
    const score = d2 * front * front;
    if (score < bestScore) { bestScore = score; best = { x, y }; }
  };
  for (const e of Game.enemies) {
    if (e.dead) continue;
    const b = enemyBox(e);
    consider(e.x, b.y + b.h / 2);
  }
  const boss = Game.boss;
  if (boss && !boss.dead) consider(boss.x, bossVisualY(boss) - boss.h / 2);
  if (best) return Math.atan2(best.y - cy, best.x - cx);
  return p.facing > 0 ? 0 : Math.PI;
}

function updatePlayer(dt) {
  const p = Game.player;
  if (!p) return;
  const s = p.stats;

  p.invuln = Math.max(0, p.invuln - dt);
  p.shieldT = Math.max(0, (p.shieldT || 0) - dt);
  p.stompT = Math.max(0, (p.stompT || 0) - dt);
  p.fireCd = Math.max(0, p.fireCd - dt);
  p.knifeCd = Math.max(0, p.knifeCd - dt);
  p.grenadeCd = Math.max(0, p.grenadeCd - dt);
  p.knifeT = Math.max(0, p.knifeT - dt);
  p.emptyHintT = Math.max(0, p.emptyHintT - dt);
  if (p.dead) return;

  const left = Input.down('KeyA', 'ArrowLeft');
  const right = Input.down('KeyD', 'ArrowRight');
  let ax = 0;
  if (left) ax -= 1;
  if (right) ax += 1;

  const accel = p.onGround ? 3600 : 2200;
  p.vx = approach(p.vx, ax * s.speed * 1.25, accel * dt);
  if (ax !== 0) p.facing = ax;

  if (Input.hit('Space') || Input.hit('KeyW') || Input.hit('ArrowUp')) p.jumpBuffer = 0.14;
  p.jumpBuffer = Math.max(0, p.jumpBuffer - dt);
  p.coyote = p.onGround ? 0.1 : Math.max(0, p.coyote - dt);

  if (p.jumpBuffer > 0) {
    if (p.onGround || p.coyote > 0) {
      p.vy = -(JUMP + 40); p.onGround = false; p.coyote = 0; p.jumpBuffer = 0;
      p.doubleUsed = false;
      spawnDust(p.x + p.w / 2, p.y + p.h, 6);
      AudioSys.jump();
    } else if (s.double && !p.doubleUsed) {
      p.vy = -(JUMP + 40) * 0.93; p.doubleUsed = true; p.jumpBuffer = 0;
      spawnBurst(p.x + p.w / 2, p.y + p.h, 12, '#9fd7ff');
      AudioSys.doubleJump();
    }
  }
  if (!Input.down('Space', 'KeyW', 'ArrowUp') && p.vy < -260) p.vy = -260;
  // corrida mais responsiva: leve impulso inicial no chão
  if (p.onGround && ax !== 0 && Math.abs(p.vx) < 60) p.vx = ax * 120;

  p.vy = Math.min(MAXFALL, p.vy + GRAV * dt);
  const fallSpeed = p.vy;
  moveBody(p, dt);

  if (!p.wasOnGround && p.onGround && fallSpeed > 280) {
    spawnDust(p.x + p.w / 2, p.y + p.h, fallSpeed > 640 ? 10 : 5);
    if (fallSpeed > 640) Game.shake = Math.max(Game.shake, 3.5);
    AudioSys.land();
  }
  p.wasOnGround = p.onGround;

  p.legPhase += (p.onGround ? Math.abs(p.vx) * 0.065 : 6) * dt;

  const cx = p.x + p.w / 2, cy = p.y + p.h * 0.42;
  p.aim = Input.touchMode
    ? touchAimAngle(p, cx, cy)
    : Math.atan2(Input.mouse.y - cy, Input.mouse.x + Game.camX - cx);

  /* tiro */
  if ((Input.mouse.down || Input.down('KeyJ')) && p.fireCd <= 0) playerShoot(p);

  /* faca */
  if (Input.hit('KeyK') && p.knifeCd <= 0) {
    p.knifeCd = 0.42; p.knifeT = 0.2;
    p.knifeDir = Math.cos(p.aim) >= 0 ? 1 : -1;
    p.facing = p.knifeDir;
    AudioSys.knife();
    const px = p.x + p.w / 2, py = p.y + p.h / 2;
    for (const e of Game.enemies) {
      if (e.dead) continue;
      const b = enemyBox(e);
      if (dist(px, py, e.x, b.y + b.h / 2) < 92 + e.w / 2) {
        damageEnemy(e, s.melee, sign(e.x - px) || p.facing);
      }
    }
    const boss = Game.boss;
    if (boss && !boss.dead && dist(px, py, boss.x, bossVisualY(boss) - boss.h / 2) < 120 + boss.w / 2) {
      damageBoss(s.melee);
    }
    /* bichinhos da Bruxa tambem podem ser mortos na faca */
    if (Game.levelDef.id === 'bruxa' && typeof bruxaHitBichos === 'function') {
      bruxaHitBichos(px, py, 92, s.melee, p.facing);
    }
    for (const pr of Game.projectiles) {
      if (!pr.dead && !pr.friendly && dist(px, py, pr.x, pr.y) < 100) {
        pr.dead = true;
        spawnBurst(pr.x, pr.y, 5, '#ffe9a8');
      }
    }
  }

  /* granada */
  if (Input.hit('KeyG') && p.grenadeCd <= 0 && p.grenades > 0) {
    p.grenadeCd = 0.65; p.grenades--;
    /* arco de granada: sempre em direção à mira, com força horizontal e parábola para cima */
    const aimX = Math.cos(p.aim);
    const dirX = Math.abs(aimX) > 0.18 ? sign(aimX) : p.facing;
    const upBoost = Math.max(0, -Math.sin(p.aim));
    p.facing = dirX;
    Game.projectiles.push({
      kind: 'grenade', x: cx + dirX * 18, y: cy - 2,
      vx: dirX * 500, vy: -330 - upBoost * 120,
      r: 7, dmg: 95, friendly: true, t: 1.15, age: 0, dead: false
    });
    AudioSys.throwGrenade();
  }

  /* ajudante: poder especial com recarga de 1 minuto */
  if (Input.hit('KeyQ')) useHelperPower();

  /* queda em abismo */
  if (p.y > H + 20) {
    hurtPlayer(28, null);
    if (!p.dead) {
      p.x = p.safe.x; p.y = p.safe.y; p.vx = 0; p.vy = 0;
      p.invuln = Math.max(p.invuln, 1.1);
      Game.camX = clamp(p.x - W * 0.42, 0, Game.levelDef.width - W);
      spawnBurst(p.x + p.w / 2, p.y + p.h / 2, 12, '#8b1a1a');
    }
  }

  /* checkpoint de segurança */
  p.safeT -= dt;
  if (p.onGround && p.safeT <= 0) {
    p.safeT = 0.45;
    if (p.y + p.h <= GROUND + 4 || p.onPlat) p.safe = { x: clamp(p.x, 0, Game.levelDef.width - p.w), y: p.y };
  }
}

function moveBody(p, dt) {
  const prevBottom = p.y + p.h;
  p.x += p.vx * dt;
  for (const pl of Game.platforms) {
    if (pl.type !== 'solid') continue;
    if (overlap(p, pl)) {
      if (p.vx > 0) p.x = pl.x - p.w;
      else if (p.vx < 0) p.x = pl.x + pl.w;
      p.vx = 0;
    }
  }
  p.x = clamp(p.x, 0, Game.levelDef.width - p.w);

  p.y += p.vy * dt;
  p.onGround = false;
  p.onPlat = null;
  for (const pl of Game.platforms) {
    if (!overlap(p, pl)) continue;
    if (pl.type === 'solid') {
      if (p.vy >= 0 && prevBottom <= pl.y + 7) {
        p.y = pl.y - p.h; p.vy = 0; p.onGround = true; p.onPlat = pl;
      } else if (p.vy < 0) {
        p.y = pl.y + pl.h; p.vy = 0;
      } else {
        if (p.x + p.w / 2 < pl.x + pl.w / 2) p.x = pl.x - p.w;
        else p.x = pl.x + pl.w;
      }
    } else if (p.vy >= 0 && prevBottom <= pl.y + 7) {
      p.y = pl.y - p.h; p.vy = 0; p.onGround = true; p.onPlat = pl;
    }
  }

  /* pular em cima do chefe: a cabeça vira uma plataforma segura e o
     impacto dá um pequeno impulso para cima, sem dano no jogador. */
  const boss = Game.boss;
  if (boss && !boss.dead && p.vy >= 0 && typeof bossBodyBox === 'function') {
    const bb = bossBodyBox(boss);
    const top = bb.y;
    if (p.x + p.w > bb.x + 6 && p.x < bb.x + bb.w - 6 &&
        prevBottom <= top + 10 && p.y + p.h >= top) {
      p.y = top - p.h;
      p.vy = -520;
      p.onGround = false;
      p.stompT = 0.32;
      p.doubleUsed = false;
      spawnDust(p.x + p.w / 2, top, 7);
      spawnBurst(p.x + p.w / 2, top, 8, '#ffe08a', { max: 160, lifeMax: 0.35 });
      Game.shake = Math.max(Game.shake, 5);
      AudioSys.land();
      if (typeof damageBoss === 'function') {
        damageBoss(10 + Math.round((p.stats.melee || 40) * 0.18));
      }
    }
  }
}

function updatePlatforms(dt) {
  for (const pl of Game.platforms) {
    if (!pl.move) { pl.prevY = pl.y; continue; }
    pl.prevY = pl.y;
    pl.phase += dt * pl.move.speed;
    pl.y = pl.baseY + Math.sin(pl.phase) * pl.move.amp;
  }
  const p = Game.player;
  if (p && p.onPlat && p.onPlat.move && p.onGround) {
    p.y += p.onPlat.y - p.onPlat.prevY;
  }
}

function playerShoot(p) {
  const s = p.stats;
  if (p.ammo <= 0) {
    AudioSys.empty();
    p.fireCd = 0.35;
    if (p.emptyHintT <= 0) {
      p.emptyHintT = 2.6;
      addText(p.x + p.w / 2, p.y - 6, 'SEM MUNICAO - FACA (K) / AJUDANTE (Q)', '#ff9a6a');
    }
    return;
  }
  const cx = p.x + p.w / 2, cy = p.y + p.h * 0.42;
  const ang = p.aim;
  const W2 = shootStats(p);
  const pellets = W2.pellets || 1;
  for (let i = 0; i < pellets; i++) {
    const a = ang + (pellets > 1 ? (i - (pellets - 1) / 2) * W2.spread : 0);
    spawnBullet(cx + Math.cos(a) * 24, cy + Math.sin(a) * 24, a, W2.bulletSpeed, W2.dmg, true, {
      life: W2.life,
      color: p.weapon === 'ak' ? '#fff0b0' : p.weapon === 'doze' ? '#ffd27a' : '#ffe9a8'
    });
  }
  p.ammo--;
  p.fireCd = W2.fireRate;
  p.facing = Math.cos(ang) >= 0 ? 1 : -1;
  Game.shake = Math.max(Game.shake, p.weapon === 'doze' ? 4.6 : p.weapon === 'ak' ? 2.6 : 2.2);
  spawnMuzzle(cx + Math.cos(ang) * 28, cy + Math.sin(ang) * 28, ang);
  AudioSys.shoot(pellets > 1 || p.weapon === 'doze');
}

function hurtPlayer(amount, fromX) {
  const p = Game.player;
  if (!p || p.dead || p.invuln > 0) return;
  /* chefe derrotado: janela de vitória é segura, nada mais machuca o jogador */
  if (Game.boss && Game.boss.dead) return;
  let dmg = amount;
  if ((p.shieldT || 0) > 0) {
    dmg = Math.max(1, Math.round(amount * 0.25));
    p.shieldT = Math.max(0, p.shieldT - 1.4);
    spawnBurst(p.x + p.w / 2, p.y + p.h / 2, 8, '#9fd7ff', { max: 160, lifeMax: 0.4 });
  }
  p.hp = Math.max(0, p.hp - dmg);
  p.invuln = 1.0;
  Game.hitStop = Math.max(Game.hitStop || 0, 0.045);
  Game.shake = Math.max(Game.shake, 9);
  Game.flash = 0.35; Game.flashColor = '#7a1414';
  spawnBurst(p.x + p.w / 2, p.y + p.h / 2, 10, '#b02a2a');
  addText(p.x + p.w / 2, p.y - 6, '-' + dmg, '#ff6b5a');
  AudioSys.hurt();
  if (fromX != null) p.vx = sign(p.x + p.w / 2 - fromX) * 240;
  if (p.hp <= 0) {
    /* Emanuel garante uma segunda chance (vida extra) */
    if ((p.extraLives || 0) > 0) {
      p.extraLives--;
      p.hp = Math.max(1, Math.round(p.stats.hp * 0.4));
      p.invuln = 2.2;
      Game.flash = 0.5; Game.flashColor = '#cfe8ff';
      Game.shake = Math.max(Game.shake, 12);
      spawnBurst(p.x + p.w / 2, p.y + p.h / 2, 30, '#b08ae8', { max: 340, lifeMax: 1.0 });
      addText(p.x + p.w / 2, p.y - 24, 'VIDA EXTRA!', '#b7e88a');
      AudioSys.unlock();
      return;
    }
    p.dead = true; playerDie();
  }
}

/* ---------------- inimigos ---------------- */
function makeEnemy(kind, x, feet, idx) {
  const mult = 1 + idx * 0.16;
  const base = { kind, x, y: feet, hitFlash: 0, dead: false, t: rand6(), dmg: 12, hp: 50, knock: 0, windup: 0 };
  if (kind === 'walker') {
    return Object.assign(base, {
      w: 36, h: 46, hp: 52 * mult, speed: 78 + idx * 6, dir: Math.random() < 0.5 ? -1 : 1,
      minX: x - 130, maxX: x + 130, dmg: 12
    });
  }
  if (kind === 'flyer') {
    return Object.assign(base, {
      w: 36, h: 30, hp: 34 * mult, speed: 66 + idx * 4, baseY: feet, dmg: 10, flying: true
    });
  }
  if (kind === 'spitter') {
    return Object.assign(base, {
      w: 42, h: 44, hp: 62 * mult, cd: 1.2 + Math.random(), baseY: feet, dmg: 10, dmgPerShot: 12,
      minX: x - 55, maxX: x + 55
    });
  }
  if (kind === 'priest') {
    return Object.assign(base, {
      w: 42, h: 58, hp: 190 * mult, speed: 42, dmg: 16, baseY: feet, dmgPerShot: 13,
      cd: 1.4 + Math.random(), minX: x - 80, maxX: x + 80, priest: true
    });
  }
  if (kind === 'beetle') {
    return Object.assign(base, {
      w: 26, h: 17, hp: 20 * mult, speed: 74 + idx * 4, dmg: 8, gold: true, dir: -1 
    });
  }
  if (kind === 'patient') {
    return Object.assign(base, {
      w: 34, h: 48, hp: 88 * mult, speed: 44 + idx * 3, dmg: 14, patient: true,
      dir: Math.random() < 0.5 ? -1 : 1, minX: x - 150, maxX: x + 150
    });
  }
  if (kind === 'minion') {
    return Object.assign(base, {
      w: 26, h: 32, hp: 26 * mult, speed: 175, dmg: 9, minion: true, baseY: feet
    });
  }
  if (kind === 'bodeBicho') {
    /* bichos do Cabeça de Bode: capuz, olhos vermelhos e passos rapidos */
    return Object.assign(base, {
      w: 30, h: 46, hp: 58, speed: 96 + idx * 2, dmg: 13, dir: -1,
      bodeBicho: true, noDrop: true
    });
  }
  return base;
}
function rand6() { return Math.random() * 6; }

function enemyBox(e) {
  return {
    x: e.x - e.w / 2,
    y: e.kind === 'flyer' ? e.y - e.h / 2 : e.y - e.h,
    w: e.w, h: e.h
  };
}

/* existe chão sob este ponto? (usado para inimigos não atravessarem abismos) */
function enemyFloorAt(x, y) {
  for (const pl of Game.platforms) {
    if (pl.invisible) continue;
    if (x >= pl.x && x <= pl.x + pl.w && y >= pl.y - 3 && y <= pl.y + pl.h) return true;
  }
  return false;
}

function spawnMinion(x) {
  const e = makeEnemy('minion', clamp(x, 20, Game.levelDef.width - 20), GROUND, Game.levelIndex);
  e.t = 0;
  Game.enemies.push(e);
  spawnBurst(e.x, e.y - 20, 14, '#3c2a1e');
}

function updateEnemies(dt) {
  const p = Game.player;
  if (!p) return;
  const px = p.x + p.w / 2, py = p.y + p.h / 2;

  for (const e of Game.enemies) {
    if (e.dead) continue;
    e.t += dt;
    e.hitFlash = Math.max(0, e.hitFlash - dt);
    const prevX = e.x;

    /* empurrão de impacto */
    if (e.knock) {
      e.x += e.knock * dt;
      e.knock = Math.abs(e.knock) < 30 ? 0 : approach(e.knock, 0, 950 * dt);
      if (e.minX != null) e.x = clamp(e.x, e.minX, e.maxX);
      if (e.kind !== 'flyer' && !enemyFloorAt(e.x, e.y + 8)) {
        e.x = prevX;
        e.knock *= -0.35;
      }
    }

    if (e.kind === 'walker' || e.kind === 'patient') {
      const dx = px - e.x;
      if (Math.abs(dx) < 470 && Math.abs(py - (e.y - 20)) < 170 && !p.dead) e.dir = sign(dx) || e.dir;
      e.x += e.dir * e.speed * dt;
      e.x = clamp(e.x, e.minX, e.maxX);
      if (!enemyFloorAt(e.x, e.y + 8)) { e.x = prevX; e.dir *= -1; }
      else if (!enemyFloorAt(e.x + e.dir * (e.w / 2 + 12), e.y + 8)) e.dir *= -1;
    } else if (e.kind === 'flyer') {
      const dx = px - e.x;
      if (Math.abs(dx) < 540 && Math.abs(py - e.y) < 220 && !p.dead) e.x += sign(dx) * e.speed * dt;
      e.x = clamp(e.x, 20, Game.levelDef.width - 20);
      e.y = e.baseY + Math.sin(e.t * 1.7 + e.x * 0.01) * 22;
    } else if (e.kind === 'spitter') {
      const dx = px - e.x;
      const inRange = Math.abs(dx) < 660 && Math.abs(py - e.y) < 240 && !p.dead;
      if (e.windup > 0) {
        e.windup -= dt;
        if (e.windup <= 0) {
          e.windup = 0;
          e.cd = Math.max(1.15, 2.0 - Game.levelIndex * 0.08);
          if (inRange) {
            const sy = e.y - 32;
            const ang = Math.atan2(py - sy, px - e.x);
            spawnBullet(e.x, sy, ang, 330, e.dmgPerShot, false, { color: '#a6e05a', r: 6, life: 2.6, kind: 'orb' });
            AudioSys.spit();
          }
        }
      } else {
        e.cd -= dt;
        if (inRange && e.cd <= 0) e.windup = 0.34;
      }
      if (e.minX != null) e.x = clamp(e.x, e.minX, e.maxX);
    } else if (e.kind === 'priest') {
      const dx = px - e.x;
      const inRange = Math.abs(dx) < 720 && Math.abs(py - e.y) < 260 && !p.dead;
      if (e.windup > 0) {
        e.windup -= dt;
        if (e.windup <= 0) {
          e.windup = 0;
          e.cd = 1.9;
          if (inRange) {
            const sy = e.y - 44;
            const ang = Math.atan2(py - sy, px - e.x);
            for (let i = -1; i <= 1; i++) {
              spawnBullet(e.x, sy, ang + i * 0.17, 310, e.dmgPerShot, false, {
                color: '#ffe08a', r: 7, life: 2.8, kind: 'orb'
              });
            }
            AudioSys.spit();
          }
        }
      } else {
        e.cd -= dt;
        if (inRange && e.cd <= 0) e.windup = 0.55;
      }
      e.x = clamp(e.x, e.minX, e.maxX);
    } else if (e.kind === 'beetle') {
      const dx = px - e.x;
      if (Math.abs(dx) < 430 && !p.dead) e.dir = sign(dx) || e.dir;
      e.x += e.dir * e.speed * dt;
      if (!enemyFloorAt(e.x, e.y + 8)) { e.x = prevX; e.dir *= -1; }
    } else if (e.kind === 'minion') {
      const dx = px - e.x;
      if (Math.abs(dx) < 900 && !p.dead) e.x += sign(dx) * e.speed * dt;
      e.x = clamp(e.x, 10, Game.levelDef.width - 10);
      if (!enemyFloorAt(e.x, e.y + 8)) e.x = prevX;
    } else if (e.kind === 'bodeBicho') {
      const dx = px - e.x;
      if (Math.abs(dx) < 1400 && !p.dead) e.dir = sign(dx) || e.dir;
      e.x += e.dir * e.speed * dt;
      e.x = clamp(e.x, 40, Game.levelDef.width - 40);
      if (!enemyFloorAt(e.x, e.y + 8)) e.x = prevX;
    }

    /* dano por contato */
    const b = enemyBox(e);
    if (!p.dead && overlap(b, p.box())) hurtPlayer(e.dmg, e.x);
  }

  Game.enemies = Game.enemies.filter(e => !e.dead);
}

function damageEnemy(e, dmg, dir) {
  if (e.dead) return;
  e.hp -= dmg;
  e.hitFlash = 0.12;
  e.knock = (dir || 1) * 220;
  if (e.kind !== 'flyer') e.x += (dir || 1) * 4;
  spawnBurst(e.x, enemyBox(e).y + e.h / 2, 5, '#cfe0a0');
  AudioSys.enemyHit();
  if (e.hp <= 0) {
    e.dead = true;
    Game.hitStop = Math.max(Game.hitStop || 0, 0.03);
    spawnBurst(e.x, enemyBox(e).y + e.h / 2, 18, e.kind === 'flyer' ? '#a6e05a' : '#8a3a2a', { max: 260 });
    AudioSys.enemyDie();
    if (e.bodeBicho && typeof bodeOnBichoKilled === 'function') bodeOnBichoKilled(e);
    if (!e.noDrop && Math.random() < 0.42) {
      const roll = Math.random();
      const type = roll < 0.55 ? 'ammo' : roll < 0.82 ? 'hp' : 'grenade';
      Game.pickups.push({ x: e.x, y: e.y - 18, base: e.y - 18, bob: rnd(0, 6), taken: false, type });
    }
    /* moedas caem dos inimigos e ficam para a Loja do acampamento */
    if (!e.noDrop && Math.random() < 0.5) {
      Game.pickups.push({
        x: e.x, y: e.y - 24, base: e.y - 24, bob: rnd(0, 6), taken: false,
        type: 'coin', amount: rndInt(1, 2)
      });
    }
  }
}

/* ---------------- projéteis ---------------- */
function spawnBullet(x, y, ang, speed, dmg, friendly, opts) {
  const o = opts || {};
  Game.projectiles.push(Object.assign({
    kind: o.kind || 'bullet',
    x, y,
    vx: Math.cos(ang) * speed,
    vy: Math.sin(ang) * speed,
    r: o.r || 3.5,
    dmg,
    friendly,
    life: o.life || 1.5,
    dead: false,
    color: o.color || (friendly ? '#ffe9a8' : '#ff8a4a')
  }, o));
}

function updateProjectiles(dt) {
  const p = Game.player;
  for (const pr of Game.projectiles) {
    if (pr.dead) continue;

    if (pr.kind === 'grenade') {
      pr.t -= dt;
      pr.age = (pr.age || 0) + dt;
      const px0 = pr.x, py0 = pr.y;
      pr.vy += 1500 * dt;
      pr.x += pr.vx * dt;
      pr.y += pr.vy * dt;

      /* amostra o trajeto para não atravessar plataformas finas */
      let hitPlat = false;
      for (let s = 1; s <= 4 && !hitPlat; s++) {
        const sx = lerp(px0, pr.x, s / 4), sy = lerp(py0, pr.y, s / 4);
        for (const pl of Game.platforms) {
          if (sx > pl.x && sx < pl.x + pl.w && sy > pl.y && sy < pl.y + pl.h) {
            pr.x = sx; pr.y = sy; hitPlat = true; break;
          }
        }
      }

      if (pr.t <= 0 || hitPlat || pr.y > H + 40 || pr.x < 4 || pr.x > Game.levelDef.width - 4) {
        pr.dead = true;
        explodeGrenade(pr);
      }
      continue;
    }

    pr.life -= dt;
    if (pr.life <= 0) { pr.dead = true; continue; }

    if (pr.homing && p) {
      const ang = Math.atan2(p.y + p.h / 2 - pr.y, p.x + p.w / 2 - pr.x);
      const cur = Math.atan2(pr.vy, pr.vx);
      let diff = ((ang - cur + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI;
      const na = cur + clamp(diff, -2.4 * dt, 2.4 * dt);
      const sp = Math.hypot(pr.vx, pr.vy);
      pr.vx = Math.cos(na) * sp;
      pr.vy = Math.sin(na) * sp;
    }

    /* subpassos: em quedas de FPS um tiro rápido não atravessa inimigos/paredes */
    const travel = Math.hypot(pr.vx, pr.vy) * dt;
    const steps = Math.max(1, Math.min(10, Math.ceil(travel / 10)));
    const sdt = dt / steps;

    for (let s = 0; s < steps && !pr.dead; s++) {
      pr.x += pr.vx * sdt;
      pr.y += pr.vy * sdt;

      if (pr.y > H + 60 || pr.x < -60 || pr.x > Game.levelDef.width + 60) { pr.dead = true; break; }

      if (pr.kind !== 'wave') {
        let hitWall = false;
        for (const pl of Game.platforms) {
          if (pr.x > pl.x && pr.x < pl.x + pl.w && pr.y > pl.y && pr.y < pl.y + pl.h) { hitWall = true; break; }
        }
        if (hitWall) {
          pr.dead = true;
          spawnBurst(pr.x, pr.y, 4, pr.friendly ? '#ffe9a8' : pr.color, { max: 90, lifeMax: 0.3 });
          break;
        }
      }

      if (pr.friendly) {
        for (const e of Game.enemies) {
          if (e.dead) continue;
          const b = enemyBox(e);
          if (pr.x > b.x - pr.r && pr.x < b.x + b.w + pr.r && pr.y > b.y - pr.r && pr.y < b.y + b.h + pr.r) {
            damageEnemy(e, pr.dmg, sign(pr.vx));
            pr.dead = true;
            break;
          }
        }
        /* bichinhos da Bruxa: tiro tambem mata */
        if (!pr.dead && Game.levelDef.id === 'bruxa' && typeof bruxaProjectileBicho === 'function') {
          const c = bruxaProjectileBicho(pr);
          if (c) {
            bruxaDamageBicho(c, pr.dmg, sign(pr.vx));
            pr.dead = true;
          }
        }
        const boss = Game.boss;
        if (!pr.dead && boss && !boss.dead) {
          const bx = boss.x - boss.w / 2, by = bossVisualY(boss) - boss.h;
          if (pr.x > bx && pr.x < bx + boss.w && pr.y > by && pr.y < by + boss.h) {
            damageBoss(pr.dmg);
            pr.dead = true;
          }
        }
      } else if (p && !p.dead) {
        if (pr.kind === 'wave') {
          if (Math.abs(pr.x - (p.x + p.w / 2)) < pr.r + 20 && p.y + p.h > GROUND - 70) {
            hurtPlayer(pr.dmg, pr.x);
            pr.dead = true;
          }
        } else if (pr.x > p.x - pr.r && pr.x < p.x + p.w + pr.r && pr.y > p.y - pr.r && pr.y < p.y + p.h + pr.r) {
          hurtPlayer(pr.dmg, pr.x);
          pr.dead = true;
        }
      }
    }
  }
  Game.projectiles = Game.projectiles.filter(pr => !pr.dead);
}

function explodeGrenade(pr) {
  const R = 130;
  Game.hitStop = Math.max(Game.hitStop || 0, 0.05);
  Game.shake = Math.max(Game.shake, 15);
  Game.flash = 0.28; Game.flashColor = '#ffb35a';
  spawnBurst(pr.x, pr.y, 30, '#ffb35a', { max: 420, lifeMax: 0.8 });
  spawnBurst(pr.x, pr.y, 14, '#5a4a3a', { max: 180, lifeMax: 1.0, grav: 300 });
  AudioSys.explosion();
  for (const e of Game.enemies) {
    if (e.dead) continue;
    const d = dist(pr.x, pr.y, e.x, e.y - e.h / 2);
    if (d < R) damageEnemy(e, Math.round(pr.dmg * (1 - (d / R) * 0.45)), sign(e.x - pr.x));
  }
  const b = Game.boss;
  if (b && !b.dead) {
    const d = dist(pr.x, pr.y, b.x, bossVisualY(b) - b.h / 2);
    if (d < R + 60) damageBoss(Math.round(pr.dmg * (1 - (d / (R + 60)) * 0.35)));
  }
  /* a explosao tambem limpa os bichinhos da Bruxa */
  if (Game.levelDef.id === 'bruxa' && typeof bruxaHitBichos === 'function') {
    bruxaHitBichos(pr.x, pr.y, R, pr.dmg, 0);
  }
  /* sem auto-dano no primeiro instante: evita explodir na cara ao arremessar perto de parede */
  if (Game.player && (pr.age || 0) > 0.3 &&
      dist(pr.x, pr.y, Game.player.x + 14, Game.player.y + 24) < 60) {
    hurtPlayer(12, pr.x);
  }
}

/* ---------------- partículas / textos ---------------- */
const MAX_PARTICLES = 260;
function _pushParticle(p) {
  const arr = Game.particles;
  const cap = (typeof Game !== 'undefined' && Game.lowFxMax) ? 55
    : (typeof Game !== 'undefined' && Game.lowFx) ? 120 : MAX_PARTICLES;
  if (arr.length >= cap) {
    // descarta o mais velho para manter custo estavel em mobile
    arr.shift();
  }
  arr.push(p);
}

function spawnBurst(x, y, n, color, opts) {
  const o = opts || {};
  const capN = (typeof Game !== 'undefined' && Game.lowFxMax) ? 7
    : (typeof Game !== 'undefined' && Game.lowFx) ? 12 : 24;
  const maxN = Math.min(n, capN);
  for (let i = 0; i < maxN; i++) {
    const a = rnd(0, Math.PI * 2);
    const sp = rnd(30, o.max || 240);
    _pushParticle({
      x, y,
      vx: Math.cos(a) * sp,
      vy: Math.sin(a) * sp - (o.up || 40),
      life: rnd(0.18, o.lifeMax || 0.7),
      max: o.lifeMax || 0.7,
      size: rnd(1.3, o.size || 3.8),
      color,
      grav: o.grav == null ? 700 : o.grav
    });
  }
}
function spawnDust(x, y, n) {
  const maxN = Math.min(n, 10);
  for (let i = 0; i < maxN; i++) {
    _pushParticle({
      x: x + rnd(-8, 8), y,
      vx: rnd(-60, 60), vy: rnd(-70, -10),
      life: rnd(0.2, 0.45), max: 0.45, size: rnd(1.5, 3),
      color: '#8c8a76', grav: 120
    });
  }
}
function spawnMuzzle(x, y, ang) {
  for (let i = 0; i < 4; i++) {
    _pushParticle({
      x, y,
      vx: Math.cos(ang) * rnd(120, 420) + rnd(-60, 60),
      vy: Math.sin(ang) * rnd(120, 420) + rnd(-60, 60),
      life: 0.12, max: 0.12, size: rnd(1.5, 3),
      color: '#ffe9a8', grav: 0
    });
  }
}
function addText(x, y, text, color) {
  if (Game.texts.length > 18) Game.texts.shift();
  Game.texts.push({ x, y, text, color, t: 0.9, max: 0.9 });
}
function updateParticles(dt) {
  const parts = Game.particles;
  let j = 0;
  for (let i = 0; i < parts.length; i++) {
    const pt = parts[i];
    pt.life -= dt;
    if (pt.life <= 0) continue;
    pt.vy += pt.grav * dt;
    pt.x += pt.vx * dt;
    pt.y += pt.vy * dt;
    parts[j++] = pt;
  }
  parts.length = j;

  const texts = Game.texts;
  let k = 0;
  for (let i = 0; i < texts.length; i++) {
    const tx = texts[i];
    tx.t -= dt;
    if (tx.t <= 0) continue;
    tx.y -= 34 * dt;
    texts[k++] = tx;
  }
  texts.length = k;
}
/* ---------------- itens ---------------- */
function updatePickups(dt) {
  const p = Game.player;
  if (!p) return;
  const s = p.stats;
  for (const it of Game.pickups) {
    if (it.taken) continue;
    it.bob += dt;
    const y = it.base + Math.sin(it.bob * 2.2) * 5;
    if (dist(it.x, y, p.x + p.w / 2, p.y + p.h / 2) < 32) {
      it.taken = true;
      if (it.type === 'ammo') {
        p.ammo = Math.min(s.ammo, p.ammo + 7);
        addText(it.x, it.y - 14, '+7 MUNIÇÃO', '#ffe9a8');
      } else if (it.type === 'hp') {
        p.hp = Math.min(s.hp, p.hp + 24);
        addText(it.x, it.y - 14, '+24 VIDA', '#8fe08a');
      } else if (it.type === 'weapon_ak' || it.type === 'weapon_doze') {
        const wid = it.type === 'weapon_ak' ? 'ak' : 'doze';
        p.weapon = wid;
        p.ammo = Math.max(p.ammo, Math.min(s.ammo, 20));
        addText(it.x, it.y - 14, WEAPONS[wid].name.toUpperCase() + ' EQUIPADA', '#ffe07a');
        Game.banner = { title: WEAPONS[wid].name.toUpperCase(), sub: 'Arma secreta encontrada', t: 2.4 };
        AudioSys.unlock();
      } else if (it.type === 'coin') {
        const value = addCoins(it.amount || 1);
        addText(it.x, it.y - 14, '+' + value + ' MOEDA' + (value > 1 ? 'S' : ''), '#ffe07a');
        AudioSys.coin();
      } else {
        p.grenades = Math.min(s.grenades, p.grenades + 1);
        addText(it.x, it.y - 14, '+1 GRANADA', '#b7e08a');
      }
      if (it.type !== 'coin') AudioSys.pickup();
      spawnBurst(it.x, y, 8, it.type === 'coin' ? '#ffe07a' : '#ffe9a8', { max: 120, lifeMax: 0.4 });    }
  }
  Game.pickups = Game.pickups.filter(it => !it.taken);
}

function updateStars(dt) {
  const p = Game.player;
  if (!p) return;
  for (const st of Game.stars) {
    st.pulse += dt * 2.4;
    if (st.taken) continue;
    if (dist(st.x, st.y, p.x + p.w / 2, p.y + p.h / 2) < 34) {
      st.taken = true;
      const idx = Game.stars.indexOf(st);
      const lvl = Game.levelDef.id;
      saveData.stars[lvl] = (saveData.stars[lvl] || 0) | (1 << idx);
      persist();
      Game.unlocked = computeUnlocked();
      AudioSys.star();
      spawnBurst(st.x, st.y, 26, '#ffe07a', { max: 260, lifeMax: 0.9, grav: 60 });
      const count = Game.stars.filter(s => s.taken).length;
      Game.banner = { title: '★ ESTRELA ' + count + '/3', sub: 'Segredo encontrado', t: 2.2 };
    }
  }
}

/* ---------------- armadilhas ---------------- */
function updateHazards(dt) {
  const p = Game.player;
  if (!p) return;
  for (const h of Game.hazards) {
    if (h.kind === 'vent') {
      const period = h.period || 3.2;
      h.t = (h.t + dt) % period;
      const active = h.t > 1.05 && h.t < 1.95;
      if (active && overlap({ x: h.x - 20, y: GROUND - 150, w: 40, h: 150 }, p.box())) {
        hurtPlayer(22, h.x);
      }
      continue;
    }

    if (h.kind === 'trap') {
      const period = h.period || 2.6;
      h.t = (h.t + dt) % period;
      const active = h.t > 1.0 && h.t < 1.85;
      if (active && overlap({ x: h.x - 24, y: GROUND - 36, w: 48, h: 36 }, p.box())) {
        hurtPlayer(16, h.x);
      }
      continue;
    }

    h.t += dt;
    if (h.kind === 'spike' || h.kind === 'pillar') {
      const active = h.t > h.warn && h.t < h.warn + h.life;
      if (active) {
        const box = h.kind === 'spike'
          ? { x: h.x - h.w / 2, y: GROUND - h.h, w: h.w, h: h.h }
          : { x: h.x - h.w / 2, y: 0, w: h.w, h: GROUND };
        if (overlap(box, p.box())) hurtPlayer(h.dmg, h.x);
      }
      if (h.t > h.warn + h.life + 0.25) h.dead = true;
    }
  }
  Game.hazards = Game.hazards.filter(h => !h.dead);
}

function hazardClampX(x) {
  const lo = Game.arenaWall ? Game.arenaWall.x + 42 : 30;
  return clamp(x, lo, Game.levelDef.width - 34);
}
function spawnSpike(x) {
  Game.hazards.push({ kind: 'spike', x: hazardClampX(x), t: 0, warn: 0.45, life: 0.85, w: 46, h: 68, dmg: 20 });
  AudioSys.quake();
}
function spawnPillar(x) {
  Game.hazards.push({ kind: 'pillar', x: hazardClampX(x), t: 0, warn: 0.6, life: 0.5, w: 42, dmg: 22 });
}

/* ---------------- desenho: jogador ---------------- */
function drawPlayer(p) {
  if (!p) return;
  if (p.invuln > 0 && Math.floor(Game.time * 22) % 2 === 0) return;
  const s = charStats(p.charId);
  const cx = p.x + p.w / 2, fy = p.y + p.h;
  ctx.save();
  ctx.translate(cx, fy);

  if (p.onGround) {
    ctx.fillStyle = 'rgba(0,0,0,0.32)';
    ctx.beginPath(); ctx.ellipse(0, 1, 15, 4.5, 0, 0, 7); ctx.fill();
  }

  /* brilho discreto do visual equipado na Loja */
  if (s.accent) {
    ctx.save();
    const ag = ctx.createRadialGradient(0, -26, 2, 0, -26, 34);
    ag.addColorStop(0, s.accent);
    ag.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.globalAlpha = 0.16;
    ctx.fillStyle = ag;
    ctx.beginPath(); ctx.arc(0, -26, 34, 0, 7); ctx.fill();
    ctx.restore();
  }

  const skinNow = currentSkin();
  if (p.charId === 'trex' || (skinNow && skinNow.figure === 'trex')) drawTRex(p, s);
  else drawHuman(p, s);

  /* arma / mira */
  const ang = p.aim;
  ctx.save();
  ctx.translate(0, -30);
  ctx.rotate(ang);
  if (Math.cos(ang) < 0) {
    // mantém a arma "para cima" quando mirando à esquerda
    ctx.scale(1, -1);
  }
  if (p.weapon === 'ak') {
    ctx.fillStyle = '#1d1a15';
    ctx.fillRect(4, -2.6, 30, 5.2);
    ctx.fillStyle = '#4a3a24';
    ctx.fillRect(-2, -2.2, 9, 4.4);
    ctx.fillStyle = '#5a4630';
    ctx.fillRect(13, 2, 5, 8);
    ctx.fillStyle = '#ffcf5a';
    ctx.fillRect(31, -1.2, 7, 2.4);
  } else if (p.weapon === 'doze') {
    ctx.fillStyle = '#2a2018';
    ctx.fillRect(4, -4.2, 23, 3.2);
    ctx.fillRect(4, 1, 23, 3.2);
    ctx.fillStyle = '#5a3a24';
    ctx.fillRect(-2, -3.6, 9, 7.2);
    ctx.fillStyle = '#ff9a4a';
    ctx.fillRect(26, -4.2, 3, 3.2);
    ctx.fillRect(26, 1, 3, 3.2);
  } else {
    ctx.fillStyle = '#2a2a2a';
    ctx.fillRect(6, -2.5, 17, 5);
    ctx.fillStyle = '#454545';
    ctx.fillRect(21, -1.5, 6, 3);
  }
  ctx.restore();
  /* golpe de faca */
  if (p.knifeT > 0) {
    const t = 1 - p.knifeT / 0.2;
    ctx.save();
    ctx.rotate(p.knifeDir > 0 ? -1.1 + t * 2.2 : Math.PI + 1.1 - t * 2.2);
    ctx.globalAlpha = 0.85 * (1 - t);
    ctx.strokeStyle = '#dfe8e8';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(0, -28, 34, -0.5, 0.5); ctx.stroke();
    ctx.restore();
  }
  ctx.restore();
}

function drawReticle() {
  if (Input.touchMode) return;
  const m = Input.mouse;
  ctx.save();
  ctx.globalAlpha = 0.85;
  ctx.strokeStyle = '#ffe9a8';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.arc(m.x, m.y, 8, 0, 7);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(m.x - 14, m.y); ctx.lineTo(m.x - 4, m.y);
  ctx.moveTo(m.x + 4, m.y); ctx.lineTo(m.x + 14, m.y);
  ctx.moveTo(m.x, m.y - 14); ctx.lineTo(m.x, m.y - 4);
  ctx.moveTo(m.x, m.y + 4); ctx.lineTo(m.x, m.y + 14);
  ctx.stroke();
  ctx.restore();
}

function drawHuman(p, s) {
  const walk = Math.abs(p.vx) > 20 && p.onGround;
  const swing = walk ? Math.sin(p.legPhase * 2.2) : 0;
  const bob = walk ? Math.abs(Math.cos(p.legPhase * 2.2)) * 1.5 : 0;
  const dark = k => Tex.tint(s.coat, k);
  const pantsDark = Tex.tint(s.pants, 0.58);

  ctx.save();
  ctx.translate(0, -bob);

  /* ---- pernas ---- */
  ctx.lineCap = 'round';
  ctx.strokeStyle = pantsDark;
  ctx.lineWidth = 7.5;
  ctx.beginPath();
  ctx.moveTo(-4, -16); ctx.lineTo(-4 + swing * 7, -2);
  ctx.stroke();
  ctx.strokeStyle = s.pants;
  ctx.beginPath();
  ctx.moveTo(4, -16); ctx.lineTo(4 - swing * 7, -2);
  ctx.stroke();
  /* botas */
  ctx.fillStyle = '#191410';
  ctx.beginPath(); ctx.ellipse(-4 + swing * 7, -1, 5.2, 2.8, 0, 0, 7); ctx.fill();
  ctx.beginPath(); ctx.ellipse(4 - swing * 7, -1, 5.2, 2.8, 0, 0, 7); ctx.fill();
  ctx.fillStyle = 'rgba(180,150,110,0.18)';
  ctx.fillRect(-8 + swing * 7, -2.4, 4, 1.2);
  ctx.fillRect(0 - swing * 7, -2.4, 4, 1.2);

  /* ---- torso com tecido ---- */
  const torso = () => roundRect(-11, -36, 22, 24, 5);
  ctx.save();
  torso(); ctx.clip();
  ctx.fillStyle = s.coat;
  ctx.fillRect(-12, -37, 24, 26);
  ctx.globalCompositeOperation = 'overlay';
  ctx.globalAlpha = 0.5;
  ctx.fillStyle = Tex.weave();
  ctx.fillRect(-12, -37, 24, 26);
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = 'source-over';
  const side = ctx.createLinearGradient(-11, 0, 11, 0);
  side.addColorStop(0, 'rgba(0,0,0,0.45)');
  side.addColorStop(0.45, 'rgba(0,0,0,0)');
  side.addColorStop(1, 'rgba(190,210,180,0.16)');
  ctx.fillStyle = side;
  ctx.fillRect(-12, -37, 24, 26);
  const low = ctx.createLinearGradient(0, -18, 0, -12);
  low.addColorStop(0, 'rgba(0,0,0,0)');
  low.addColorStop(1, 'rgba(0,0,0,0.5)');
  ctx.fillStyle = low;
  ctx.fillRect(-12, -18, 24, 6);
  /* abertura do casaco */
  ctx.strokeStyle = 'rgba(0,0,0,0.35)';
  ctx.lineWidth = 1.2;
  ctx.beginPath(); ctx.moveTo(0, -35); ctx.lineTo(-1, -14); ctx.stroke();
  ctx.restore();
  ctx.strokeStyle = 'rgba(0,0,0,0.45)';
  ctx.lineWidth = 1.4;
  torso(); ctx.stroke();

  /* cinto */
  ctx.fillStyle = '#201710';
  ctx.fillRect(-11, -17.5, 22, 3);
  ctx.fillStyle = '#b39456';
  ctx.fillRect(-3.2, -17.5, 5.4, 3);
  ctx.fillStyle = 'rgba(255,240,200,0.35)';
  ctx.fillRect(-2.4, -17, 1, 2);

  /* ---- detalhes por personagem ---- */
  if (p.charId === 'renato') {
    ctx.fillStyle = dark(0.72);
    ctx.beginPath();
    ctx.moveTo(-11, -34); ctx.lineTo(-4, -38); ctx.lineTo(-6, -26); ctx.lineTo(-11, -24);
    ctx.closePath(); ctx.fill();
    /* alça da mochila */
    ctx.strokeStyle = 'rgba(25,18,12,0.8)';
    ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.moveTo(-7, -35); ctx.lineTo(6, -22); ctx.stroke();
  } else if (p.charId === 'roma') {
    ctx.fillStyle = dark(0.72);
    ctx.beginPath();
    ctx.moveTo(-11, -37); ctx.lineTo(0, -39); ctx.lineTo(11, -37); ctx.lineTo(9, -32);
    ctx.quadraticCurveTo(0, -35, -9, -32); ctx.closePath(); ctx.fill();
    /* cachecol */
    ctx.fillStyle = '#8a3a33';
    ctx.fillRect(-8, -34, 16, 3);
  } else if (p.charId === 'tiagao') {
    ctx.fillStyle = dark(0.78);
    ctx.beginPath(); ctx.ellipse(-12, -32, 5, 6, 0, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.ellipse(12, -32, 5, 6, 0, 0, 7); ctx.fill();
    ctx.fillStyle = 'rgba(20,12,8,0.5)';
    ctx.fillRect(-6, -34, 12, 2);
  } else if (p.charId === 'leo') {
    /* alças / colete */
    ctx.fillStyle = 'rgba(40,34,16,0.7)';
    ctx.fillRect(-8, -34, 3, 18);
    ctx.fillRect(5, -34, 3, 18);
    ctx.fillStyle = s.color;
    ctx.fillRect(-8, -25, 16, 2);
  } else if (p.charId === 'renan') {
    /* bolsa e granadas */
    ctx.strokeStyle = 'rgba(20,14,26,0.85)';
    ctx.lineWidth = 2.6;
    ctx.beginPath(); ctx.moveTo(8, -35); ctx.lineTo(-6, -20); ctx.stroke();
    ctx.fillStyle = '#2c3a24';
    ctx.beginPath(); ctx.ellipse(-8, -20, 4, 4.6, -0.2, 0, 7); ctx.fill();
    ctx.fillStyle = '#556b3a';
    for (let i = 0; i < 2; i++) {
      ctx.beginPath(); ctx.arc(2 + i * 4.5, -20, 2.2, 0, 7); ctx.fill();
    }
  }

  /* ---- braço de trás ---- */
  ctx.strokeStyle = dark(0.72);
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(-7, -31); ctx.lineTo(-12.5, -20); ctx.stroke();
  ctx.strokeStyle = s.skin;
  ctx.beginPath(); ctx.arc(-12.5, -19.5, 2.1, 0, 7); ctx.stroke();

  /* ---- pescoço + cabeça ---- */
  ctx.fillStyle = Tex.tint(s.skin, 0.72);
  ctx.fillRect(-3, -38, 6, 5);
  ctx.fillStyle = s.skin;
  ctx.beginPath(); ctx.arc(0, -43, 8, 0, 7); ctx.fill();
  /* sombreamento do rosto */
  const fg = ctx.createRadialGradient(3, -46, 1, 0, -43, 10);
  fg.addColorStop(0, 'rgba(255,240,220,0.14)');
  fg.addColorStop(0.6, 'rgba(0,0,0,0)');
  fg.addColorStop(1, 'rgba(0,0,0,0.35)');
  ctx.fillStyle = fg;
  ctx.beginPath(); ctx.arc(0, -43, 8, 0, 7); ctx.fill();

  /* cabelo / chapéu */
  if (p.charId === 'leo') {
    ctx.fillStyle = s.hair;
    ctx.beginPath(); ctx.arc(0, -45, 8, Math.PI, Math.PI * 2); ctx.fill();
    ctx.fillStyle = s.color;
    ctx.beginPath();
    ctx.ellipse(0, -49, 8.5, 4, 0, 0, 7); ctx.fill();
    ctx.fillRect(p.facing > 0 ? 2 : -10, -49.5, 8, 2.2);
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    ctx.fillRect(-8, -46, 16, 1.2);
  } else if (p.charId === 'renato') {
    /* bone vermelho e barba, como o cacador da fase 1 */
    ctx.fillStyle = s.hair;
    ctx.beginPath(); ctx.arc(0, -43, 8, Math.PI, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#b5342c';
    ctx.beginPath(); ctx.arc(0, -45, 9, Math.PI * 1.02, Math.PI * 1.98); ctx.fill();
    /* aba do bone */
    ctx.fillStyle = '#8f2822';
    ctx.beginPath();
    ctx.ellipse(p.facing > 0 ? 4 : -4, -46, 9.5, 2.6, 0, 0, 7);
    ctx.fill();
    /* barba cheia */
    ctx.fillStyle = 'rgba(64,38,20,0.92)';
    ctx.beginPath(); ctx.arc(0, -39, 6.2, 0.08, Math.PI - 0.08); ctx.fill();
    ctx.fillStyle = 'rgba(96,58,30,0.6)';
    ctx.beginPath(); ctx.arc(0, -39.6, 4.2, 0.18, Math.PI - 0.18); ctx.fill();
  } else if (p.charId === 'tiagao') {
    ctx.fillStyle = s.hair;
    ctx.beginPath(); ctx.arc(0, -43, 8.6, Math.PI * 0.9, Math.PI * 2.1); ctx.fill();
    ctx.fillStyle = 'rgba(20,14,10,0.4)';
    ctx.beginPath(); ctx.arc(0, -39.5, 6, 0.2, Math.PI - 0.2); ctx.fill();
    ctx.fillStyle = s.color;
    ctx.fillRect(-9, -45, 18, 2);
  } else if (p.charId === 'renan') {
    ctx.fillStyle = s.hair;
    ctx.beginPath(); ctx.arc(0, -44, 8.2, Math.PI, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#2a2238';
    ctx.fillRect(-8.5, -46, 17, 2.6);
  } else {
    ctx.fillStyle = s.hair;
    ctx.beginPath(); ctx.arc(0, -44, 8, Math.PI, Math.PI * 2); ctx.fill();
    ctx.fillStyle = dark(0.7);
    ctx.beginPath(); ctx.arc(0, -44.5, 9, Math.PI * 1.05, Math.PI * 1.95); ctx.fill();
  }
  /* brilho no cabelo */
  ctx.strokeStyle = 'rgba(200,180,140,0.22)';
  ctx.lineWidth = 1;
  ctx.beginPath(); ctx.arc(0, -44.5, 6.5, Math.PI * 1.15, Math.PI * 1.7); ctx.stroke();

  /* olhos / expressão */
  const ex = p.facing > 0 ? 3 : -5;
  ctx.fillStyle = '#0d0a08';
  ctx.fillRect(ex, -44, 2, 2);
  ctx.fillStyle = 'rgba(255,255,255,0.5)';
  ctx.fillRect(ex + 0.6, -43.4, 0.8, 0.8);
  /* sobrancelha */
  ctx.strokeStyle = 'rgba(15,10,8,0.7)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(ex - 0.5, -46); ctx.lineTo(ex + 2.5, -45.6);
  ctx.stroke();

  ctx.restore();
}

function drawTRex(p, s) {
  const walk = Math.abs(p.vx) > 20 && p.onGround;
  const swing = walk ? Math.sin(p.legPhase * 2.4) : 0;
  const belly = '#b9c08a';

  const scaled = (pathFn, base) => {
    ctx.save();
    pathFn(); ctx.clip();
    ctx.fillStyle = base;
    ctx.fillRect(-70, -70, 140, 80);
    ctx.globalCompositeOperation = 'overlay';
    ctx.globalAlpha = 0.45;
    ctx.fillStyle = Tex.scaleGray();
    ctx.fillRect(-70, -70, 140, 80);
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
    const lg = ctx.createLinearGradient(0, -56, 0, 0);
    lg.addColorStop(0, 'rgba(220,240,180,0.16)');
    lg.addColorStop(0.45, 'rgba(0,0,0,0)');
    lg.addColorStop(1, 'rgba(0,0,0,0.55)');
    ctx.fillStyle = lg;
    ctx.fillRect(-70, -70, 140, 80);
    ctx.restore();
    ctx.strokeStyle = 'rgba(8,14,6,0.55)';
    ctx.lineWidth = 1.3;
    pathFn(); ctx.stroke();
  };

  ctx.save();
  /* cauda */
  scaled(() => {
    ctx.beginPath();
    ctx.moveTo(-4, -26);
    ctx.quadraticCurveTo(-26, -24, -34, -36);
    ctx.quadraticCurveTo(-24, -13, -4, -16);
    ctx.closePath();
  }, s.coat);
  /* pernas */
  ctx.strokeStyle = s.coat; ctx.lineWidth = 8; ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-5, -14); ctx.lineTo(-8 + swing * 6, -3);
  ctx.moveTo(5, -14); ctx.lineTo(8 - swing * 6, -3);
  ctx.stroke();
  ctx.strokeStyle = '#232d16'; ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-8 + swing * 6, -3); ctx.lineTo(-12 + swing * 6, -1);
  ctx.moveTo(8 - swing * 6, -3); ctx.lineTo(12 - swing * 6, -1);
  ctx.stroke();
  /* corpo */
  scaled(() => {
    ctx.beginPath(); ctx.ellipse(0, -24, 13, 16, 0, 0, 7);
  }, s.color);
  /* barriga clara */
  ctx.save();
  ctx.beginPath(); ctx.ellipse(0, -24, 13, 16, 0, 0, 7); ctx.clip();
  const bg = ctx.createRadialGradient(2, -18, 1, 0, -23, 15);
  bg.addColorStop(0, belly);
  bg.addColorStop(0.7, 'rgba(185,192,138,0.22)');
  bg.addColorStop(1, 'rgba(185,192,138,0)');
  ctx.fillStyle = bg;
  ctx.fillRect(-14, -40, 28, 32);
  ctx.restore();
  /* braços pequenos */
  ctx.strokeStyle = s.coat; ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(6, -28); ctx.lineTo(14, -23);
  ctx.moveTo(-6, -28); ctx.lineTo(-14, -23);
  ctx.stroke();
  ctx.strokeStyle = '#2a3418'; ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(14, -23); ctx.lineTo(17, -20);
  ctx.moveTo(-14, -23); ctx.lineTo(-17, -20);
  ctx.stroke();
  /* cabeça */
  scaled(() => {
    ctx.beginPath();
    ctx.ellipse(p.facing * 6, -44, 12, 9, 0, 0, 7);
    ctx.ellipse(p.facing * 15, -40, 8, 6, 0, 0, 7);
  }, s.color);
  /* boca */
  ctx.fillStyle = '#251510';
  ctx.beginPath();
  ctx.moveTo(p.facing * 8, -37);
  ctx.quadraticCurveTo(p.facing * 15, -33, p.facing * 22, -36);
  ctx.lineTo(p.facing * 8, -36);
  ctx.closePath(); ctx.fill();
  /* dentes */
  ctx.fillStyle = '#efe4c2';
  for (let i = 0; i < 4; i++) {
    const tx = p.facing * (9 + i * 3.4);
    ctx.beginPath();
    ctx.moveTo(tx, -36.5);
    ctx.lineTo(tx + p.facing * 1.4, -33.4);
    ctx.lineTo(tx + p.facing * 2.6, -36.5);
    ctx.closePath(); ctx.fill();
  }
  /* narina */
  ctx.fillStyle = 'rgba(10,14,6,0.7)';
  ctx.beginPath(); ctx.arc(p.facing * 20, -43, 1, 0, 7); ctx.fill();
  /* olho com brilho */
  const eg = ctx.createRadialGradient(p.facing * 4, -47, 0.5, p.facing * 4, -47, 4);
  eg.addColorStop(0, '#ffe98a');
  eg.addColorStop(0.5, '#d8a83a');
  eg.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = eg;
  ctx.beginPath(); ctx.arc(p.facing * 4, -47, 4, 0, 7); ctx.fill();
  ctx.fillStyle = '#1a120a';
  ctx.beginPath(); ctx.arc(p.facing * 4, -47, 1.9, 0, 7); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.beginPath(); ctx.arc(p.facing * 4.6, -47.7, 0.7, 0, 7); ctx.fill();
  /* espinhos dorsais */
  for (let i = 0; i < 3; i++) {
    ctx.fillStyle = '#3c5c1e';
    ctx.beginPath();
    ctx.moveTo(-4 + i * 4, -38);
    ctx.lineTo(-2 + i * 4, -44 - (i === 1 ? 1.5 : 0));
    ctx.lineTo(0 + i * 4, -38);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(200,230,150,0.25)';
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.moveTo(-2 + i * 4, -44); ctx.lineTo(-1 + i * 4, -40); ctx.stroke();
  }
  ctx.restore();
}

/* ---------------- desenho: inimigos ---------------- */
function drawEnemy(e) {
  const b = enemyBox(e);
  const flash = e.hitFlash > 0;
  const cx = e.x, base = b.y + b.h;

  if (e.kind !== 'flyer') {
    ctx.fillStyle = 'rgba(0,0,0,0.28)';
    ctx.beginPath(); ctx.ellipse(cx, e.y + 2, e.w * 0.42, 4, 0, 0, 7); ctx.fill();
  }

  if (e.kind === 'walker') drawWalker(e, cx, base, flash);
  else if (e.kind === 'patient') drawPatient(e, cx, base, flash);
  else if (e.kind === 'flyer') drawFlyer(e, cx, e.y, flash);
  else if (e.kind === 'spitter') drawSpitter(e, cx, base, flash);
  else if (e.kind === 'priest') drawPriest(e, cx, base, flash);
  else if (e.kind === 'beetle') drawBeetle(e, cx, base, flash);
  else if (e.kind === 'minion') drawMinion(e, cx, base, flash);
  else if (e.kind === 'bodeBicho') {
    if (typeof drawBodeBicho === 'function') drawBodeBicho(e, cx, base, flash);
    else drawMinion(e, cx, base, flash);
  }
}

function drawPatient(e, x, base, flash) {
  const gown = flash ? '#ffffff' : '#b9c4bc';
  const gownDk = flash ? '#ffffff' : '#8f9c94';
  const skin = flash ? '#ffffff' : '#9fae8e';
  const blood = flash ? '#ffffff' : '#7a1a18';
  const bob = Math.sin(e.t * 5.2) * 1.4;
  const swing = Math.sin(e.t * 7) * 5;
  ctx.save();
  ctx.translate(x, base);
  ctx.scale(e.dir || 1, 1);
  ctx.translate(0, bob);
  /* pernas mancas */
  ctx.strokeStyle = skin;
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-4, -18); ctx.lineTo(-5 + swing * 0.4, -1); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(4, -18); ctx.lineTo(5 - swing * 0.3, -1); ctx.stroke();
  /* avental de hospital */
  ctx.fillStyle = gown;
  ctx.beginPath();
  ctx.moveTo(-11, -46);
  ctx.lineTo(11, -46);
  ctx.lineTo(14, -16);
  ctx.lineTo(-14, -16);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = gownDk;
  ctx.fillRect(-14, -27, 28, 3);
  ctx.fillStyle = blood;
  ctx.beginPath(); ctx.arc(4, -36, 4, 0, 7); ctx.fill();
  ctx.fillRect(-8, -24, 3, 9);
  /* bracos caidos */
  ctx.strokeStyle = skin;
  ctx.lineWidth = 4.4;
  ctx.beginPath(); ctx.moveTo(-10, -42); ctx.lineTo(-15, -22 + swing); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(10, -42); ctx.lineTo(15, -22 - swing); ctx.stroke();
  /* cabeca enfaixada */
  ctx.fillStyle = skin;
  ctx.beginPath(); ctx.arc(0, -52, 8.5, 0, 7); ctx.fill();
  ctx.fillStyle = flash ? '#ffffff' : '#d8d4c8';
  ctx.fillRect(-9, -60, 18, 5);
  ctx.fillRect(-9, -54, 18, 3);
  ctx.fillStyle = '#1a1410';
  ctx.fillRect(-6, -53, 3, 3);
  ctx.fillRect(3, -53, 3, 3);
  ctx.fillStyle = '#2a1210';
  ctx.fillRect(-4, -47, 8, 3);
  /* olhos esverdeados */
  ctx.fillStyle = 'rgba(150,220,120,0.7)';
  ctx.fillRect(-6, -53, 3, 1);
  ctx.fillRect(3, -53, 3, 1);
  ctx.restore();
}

function drawWalker(e, x, base, flash) {  const c = flash ? '#ffffff' : '#241a14';
  const c2 = flash ? '#ffffff' : '#3a2a20';
  ctx.save();
  ctx.translate(x, base);
  ctx.scale(e.dir, 1);
  const lean = Math.sin(e.t * 7) * 2;

  /* pernas/galhos */
  ctx.strokeStyle = c2; ctx.lineWidth = 4.4; ctx.lineCap = 'round';
  const sw = Math.sin(e.t * 9) * 4;
  ctx.beginPath();
  ctx.moveTo(-5, -12); ctx.lineTo(-8 + sw, -1);
  ctx.moveTo(5, -12); ctx.lineTo(8 - sw, -1);
  ctx.stroke();
  ctx.strokeStyle = '#120d09'; ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(-8 + sw, -1); ctx.lineTo(-12 + sw, 0);
  ctx.moveTo(8 - sw, -1); ctx.lineTo(12 - sw, 0);
  ctx.stroke();

  /* torso com casca */
  ctx.save();
  ctx.beginPath(); ctx.ellipse(0, -26 + lean * 0.2, 14, 17, -0.18, 0, 7); ctx.clip();
  ctx.fillStyle = flash ? '#ffffff' : Tex.bark('forest');
  ctx.fillRect(-16, -45, 32, 35);
  const sg = ctx.createLinearGradient(-14, 0, 14, 0);
  sg.addColorStop(0, 'rgba(0,0,0,0.62)');
  sg.addColorStop(0.5, 'rgba(0,0,0,0)');
  sg.addColorStop(1, 'rgba(140,180,120,0.18)');
  ctx.fillStyle = sg;
  ctx.fillRect(-16, -45, 32, 35);
  if (flash) { ctx.fillStyle = 'rgba(255,255,255,0.8)'; ctx.fillRect(-16, -45, 32, 35); }
  ctx.restore();
  ctx.strokeStyle = 'rgba(5,4,3,0.6)'; ctx.lineWidth = 1.4;
  ctx.beginPath(); ctx.ellipse(0, -26 + lean * 0.2, 14, 17, -0.18, 0, 7); ctx.stroke();

  /* braço/galho */
  ctx.strokeStyle = c2; ctx.lineWidth = 4; ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(8, -30); ctx.lineTo(22, -18 + Math.sin(e.t * 6) * 4);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(22, -18 + Math.sin(e.t * 6) * 4); ctx.lineTo(28, -13 + Math.sin(e.t * 6) * 3);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-8, -28); ctx.lineTo(-19, -14);
  ctx.stroke();

  /* cabeça */
  ctx.save();
  ctx.beginPath(); ctx.ellipse(4, -40, 9, 8, 0.2, 0, 7); ctx.clip();
  ctx.fillStyle = flash ? '#ffffff' : Tex.bark('forest');
  ctx.fillRect(-8, -50, 24, 20);
  const hg = ctx.createLinearGradient(0, -48, 0, -32);
  hg.addColorStop(0, 'rgba(160,180,130,0.18)');
  hg.addColorStop(0.5, 'rgba(0,0,0,0)');
  hg.addColorStop(1, 'rgba(0,0,0,0.6)');
  ctx.fillStyle = hg;
  ctx.fillRect(-8, -50, 24, 20);
  ctx.restore();
  ctx.strokeStyle = 'rgba(5,4,3,0.6)'; ctx.lineWidth = 1.2;
  ctx.beginPath(); ctx.ellipse(4, -40, 9, 8, 0.2, 0, 7); ctx.stroke();
  /* gravetos */
  ctx.strokeStyle = c2; ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(2, -47); ctx.lineTo(-1, -54);
  ctx.moveTo(6, -47); ctx.lineTo(8, -55);
  ctx.stroke();

  /* olhos brilhantes */
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const eg = ctx.createRadialGradient(9, -41, 0.5, 9, -41, 11);
  eg.addColorStop(0, 'rgba(255,120,70,0.55)');
  eg.addColorStop(1, 'rgba(255,80,40,0)');
  ctx.fillStyle = eg;
  ctx.beginPath(); ctx.arc(9, -41, 11, 0, 7); ctx.fill();
  ctx.restore();
  ctx.fillStyle = '#ff6a44';
  ctx.fillRect(6, -42, 3, 2.5);
  ctx.fillRect(11, -41, 2.5, 2);
  ctx.fillStyle = '#ffd2b0';
  ctx.fillRect(6.6, -41.6, 1, 1);
  ctx.fillRect(11.5, -40.6, 0.8, 0.8);
  ctx.restore();
}

function drawFlyer(e, x, y, flash) {
  const c = flash ? '#ffffff' : '#1d2418';
  ctx.save();
  ctx.translate(x, y + Math.sin(e.t * 3) * 3);
  const flap = Math.sin(e.t * 11) * 4;
  ctx.globalAlpha = 0.92;

  /* asas membranosas */
  ctx.fillStyle = flash ? '#ffffff' : '#20281a';
  ctx.beginPath();
  ctx.moveTo(-6, -2);
  ctx.quadraticCurveTo(-24, -14 - flap, -34, -4 - flap);
  ctx.quadraticCurveTo(-28, 4, -22, 6);
  ctx.quadraticCurveTo(-26, 12, -18, 14);
  ctx.quadraticCurveTo(-16, 8, -10, 8);
  ctx.closePath(); ctx.fill();
  ctx.beginPath();
  ctx.moveTo(6, -2);
  ctx.quadraticCurveTo(24, -14 + flap, 34, -4 + flap);
  ctx.quadraticCurveTo(28, 4, 22, 6);
  ctx.quadraticCurveTo(26, 12, 18, 14);
  ctx.quadraticCurveTo(16, 8, 10, 8);
  ctx.closePath(); ctx.fill();
  /* ossos das asas */
  ctx.strokeStyle = 'rgba(90,110,60,0.45)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(-8, -1); ctx.lineTo(-30, -3 - flap);
  ctx.moveTo(-8, 1); ctx.lineTo(-26, 8);
  ctx.moveTo(8, -1); ctx.lineTo(30, -3 + flap);
  ctx.moveTo(8, 1); ctx.lineTo(26, 8);
  ctx.stroke();

  /* corpo */
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(-10, 0);
  ctx.quadraticCurveTo(-6, -14, 0, -12);
  ctx.quadraticCurveTo(6, -14, 10, 0);
  ctx.quadraticCurveTo(8, 10, 0, 14);
  ctx.quadraticCurveTo(-8, 10, -10, 0);
  ctx.closePath(); ctx.clip();
  ctx.fillStyle = flash ? '#ffffff' : Tex.scales();
  ctx.fillRect(-12, -16, 24, 32);
  const bg = ctx.createLinearGradient(0, -14, 0, 14);
  bg.addColorStop(0, 'rgba(170,200,120,0.22)');
  bg.addColorStop(0.5, 'rgba(0,0,0,0)');
  bg.addColorStop(1, 'rgba(0,0,0,0.6)');
  ctx.fillStyle = bg;
  ctx.fillRect(-12, -16, 24, 32);
  ctx.restore();
  ctx.strokeStyle = 'rgba(5,8,4,0.6)'; ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.moveTo(-10, 0);
  ctx.quadraticCurveTo(-6, -14, 0, -12);
  ctx.quadraticCurveTo(6, -14, 10, 0);
  ctx.quadraticCurveTo(8, 10, 0, 14);
  ctx.quadraticCurveTo(-8, 10, -10, 0);
  ctx.stroke();

  /* olhos com brilho */
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const eg = ctx.createRadialGradient(0, -3, 1, 0, -3, 12);
  eg.addColorStop(0, 'rgba(200,255,110,0.35)');
  eg.addColorStop(1, 'rgba(160,220,60,0)');
  ctx.fillStyle = eg;
  ctx.beginPath(); ctx.arc(0, -3, 12, 0, 7); ctx.fill();
  ctx.restore();
  ctx.fillStyle = '#d4ff6a';
  ctx.beginPath(); ctx.arc(-4, -3, 2.4, 0, 7); ctx.fill();
  ctx.beginPath(); ctx.arc(4, -3, 2.4, 0, 7); ctx.fill();
  ctx.fillStyle = '#0c1206';
  ctx.beginPath(); ctx.arc(-4.2, -3, 1.1, 0, 7); ctx.fill();
  ctx.beginPath(); ctx.arc(3.8, -3, 1.1, 0, 7); ctx.fill();

  /* presas */
  ctx.fillStyle = '#e8e2c4';
  ctx.beginPath(); ctx.moveTo(-2, 6); ctx.lineTo(-1, 9.5); ctx.lineTo(0, 6); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(2, 6); ctx.lineTo(1, 9.5); ctx.lineTo(0, 6); ctx.closePath(); ctx.fill();
  ctx.restore();
}

function drawSpitter(e, x, base, flash) {
  const c = flash ? '#ffffff' : '#2a3320';
  const sac = flash ? '#ffffff' : '#8fbe54';
  const pulse = 0.5 + 0.5 * Math.sin(e.t * 3);
  ctx.save();
  ctx.translate(x, base);

  /* corpo texturizado */
  ctx.save();
  ctx.beginPath(); ctx.ellipse(0, -22, 17, 20, 0, 0, 7); ctx.clip();
  ctx.fillStyle = flash ? '#ffffff' : Tex.scales();
  ctx.fillRect(-20, -44, 40, 46);
  const bg = ctx.createRadialGradient(5, -30, 2, 0, -22, 24);
  bg.addColorStop(0, 'rgba(180,220,120,0.18)');
  bg.addColorStop(0.6, 'rgba(0,0,0,0)');
  bg.addColorStop(1, 'rgba(0,0,0,0.6)');
  ctx.fillStyle = bg;
  ctx.fillRect(-20, -44, 40, 46);
  ctx.restore();
  ctx.strokeStyle = 'rgba(5,8,4,0.6)'; ctx.lineWidth = 1.3;
  ctx.beginPath(); ctx.ellipse(0, -22, 17, 20, 0, 0, 7); ctx.stroke();

  /* verrugas */
  ctx.fillStyle = 'rgba(20,30,12,0.5)';
  for (let i = 0; i < 7; i++) {
    const a = i * 1.7, r = 8 + (i % 3) * 3;
    ctx.beginPath();
    ctx.arc(Math.cos(a) * r, -24 + Math.sin(a) * r * 0.7, 1.1, 0, 7);
    ctx.fill();
  }

  /* saco de veneno pulsante */
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const sg = ctx.createRadialGradient(0, -27, 1, 0, -27, 16 + pulse * 5);
  sg.addColorStop(0, 'rgba(220,255,140,0.55)');
  sg.addColorStop(0.5, 'rgba(140,210,60,0.28)');
  sg.addColorStop(1, 'rgba(100,170,30,0)');
  ctx.fillStyle = sg;
  ctx.beginPath(); ctx.arc(0, -27, 16 + pulse * 5, 0, 7); ctx.fill();
  ctx.restore();
  ctx.fillStyle = sac;
  ctx.globalAlpha = 0.7 + pulse * 0.3;
  ctx.beginPath(); ctx.arc(0, -27, 6.5 + pulse * 2, 0, 7); ctx.fill();
  ctx.globalAlpha = 1;
  ctx.fillStyle = 'rgba(240,255,190,0.7)';
  ctx.beginPath(); ctx.arc(-2, -30, 2, 0, 7); ctx.fill();

  /* boca */
  ctx.fillStyle = '#120c0a';
  ctx.beginPath(); ctx.ellipse(0, -10, 7.5, 4.2, 0, 0, 7); ctx.fill();
  ctx.fillStyle = '#e3e0c0';
  for (let i = -1; i <= 1; i++) {
    ctx.beginPath();
    ctx.moveTo(i * 4 - 1.5, -12); ctx.lineTo(i * 4, -8); ctx.lineTo(i * 4 + 1.5, -12);
    ctx.closePath(); ctx.fill();
  }
  /* olhos */
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const eg = ctx.createRadialGradient(0, -35, 1, 0, -35, 14);
  eg.addColorStop(0, 'rgba(190,255,100,0.3)');
  eg.addColorStop(1, 'rgba(160,220,60,0)');
  ctx.fillStyle = eg;
  ctx.beginPath(); ctx.arc(0, -35, 14, 0, 7); ctx.fill();
  ctx.restore();
  ctx.fillStyle = '#d6ff6a';
  ctx.beginPath(); ctx.arc(-6, -35, 2.2, 0, 7); ctx.fill();
  ctx.beginPath(); ctx.arc(6, -35, 2.2, 0, 7); ctx.fill();
  ctx.fillStyle = '#111a08';
  ctx.beginPath(); ctx.arc(-6, -35, 1, 0, 7); ctx.fill();
  ctx.beginPath(); ctx.arc(6, -35, 1, 0, 7); ctx.fill();

  /* aviso de disparo (wind-up) */
  if (e.windup > 0) {
    const ch = 1 - e.windup / 0.34;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const cg = ctx.createRadialGradient(0, -12, 1, 0, -12, 14 + ch * 12);
    cg.addColorStop(0, 'rgba(220,255,140,' + (0.35 + ch * 0.5) + ')');
    cg.addColorStop(1, 'rgba(140,220,60,0)');
    ctx.fillStyle = cg;
    ctx.beginPath(); ctx.arc(0, -12, 14 + ch * 12, 0, 7); ctx.fill();
    ctx.fillStyle = 'rgba(235,255,190,' + (0.5 + ch * 0.5) + ')';
    ctx.beginPath(); ctx.arc(0, -12, 2 + ch * 3.5, 0, 7); ctx.fill();
    ctx.restore();
  }
  ctx.restore();
}

function drawPriest(e, x, base, flash) {
  const robe   = flash ? '#ffffff' : '#3a2a52';
  const robeLt = flash ? '#ffffff' : '#53406e';
  const gold   = flash ? '#ffffff' : '#e8c04a';
  const goldDk = flash ? '#ffffff' : '#9a7a22';
  const skin   = flash ? '#ffffff' : '#c8a882';
  const sway = Math.sin(e.t * 2.1) * 1.6;
  const glow = e.windup > 0 ? (1 - e.windup / 0.55) : 0;

  ctx.save();
  ctx.translate(x, base);
  ctx.scale(e.dir || 1, 1);

  /* manto */
  ctx.fillStyle = robe;
  ctx.beginPath();
  ctx.moveTo(-19, 0);
  ctx.lineTo(-13, -46);
  ctx.quadraticCurveTo(0, -56, 13, -46);
  ctx.lineTo(19, 0);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = robeLt;
  ctx.beginPath();
  ctx.moveTo(-9, 0);
  ctx.lineTo(-6, -44);
  ctx.quadraticCurveTo(0, -50, 6, -44);
  ctx.lineTo(9, 0);
  ctx.closePath();
  ctx.fill();
  /* barra dourada */
  ctx.fillStyle = gold;
  ctx.fillRect(-19, -5, 38, 4);
  ctx.fillStyle = goldDk;
  ctx.fillRect(-19, -2, 38, 2);
  /* faixa no peito */
  ctx.strokeStyle = gold;
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(-10, -40); ctx.lineTo(-2, -22); ctx.lineTo(8, -34); ctx.stroke();
  /* capuz */
  ctx.fillStyle = robe;
  ctx.beginPath();
  ctx.moveTo(-13, -46);
  ctx.quadraticCurveTo(-14, -66, 0, -68);
  ctx.quadraticCurveTo(14, -66, 13, -46);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#120c1a';
  ctx.beginPath(); ctx.ellipse(0, -54, 8, 10, 0, 0, 7); ctx.fill();
  /* rosto */
  ctx.fillStyle = skin;
  ctx.fillRect(-5, -58, 10, 9);
  ctx.fillStyle = '#1a1010';
  ctx.fillRect(-3, -55, 2, 2);
  ctx.fillRect(2, -55, 2, 2);
  /* olhos brilhantes */
  ctx.fillStyle = '#ffe08a';
  ctx.fillRect(-3 + Math.sin(e.t * 4) * 0.5, -55, 2, 2);
  ctx.fillRect(2, -55, 2, 2);

  /* cajado */
  ctx.save();
  ctx.translate(15, -2);
  ctx.rotate(-0.08 + sway * 0.01);
  ctx.strokeStyle = goldDk;
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -60); ctx.stroke();
  ctx.fillStyle = gold;
  ctx.beginPath(); ctx.arc(0, -63, 4, 0, 7); ctx.fill();
  if (glow > 0) {
    ctx.globalCompositeOperation = 'lighter';
    const g = ctx.createRadialGradient(0, -63, 1, 0, -63, 10 + glow * 14);
    g.addColorStop(0, 'rgba(255,244,190,' + (0.5 + glow * 0.5) + ')');
    g.addColorStop(1, 'rgba(255,180,60,0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(0, -63, 10 + glow * 14, 0, 7); ctx.fill();
  }
  ctx.restore();
  ctx.restore();
}

function drawBeetle(e, x, base, flash) {
  const shell = flash ? '#ffffff' : '#e8b93a';
  const shellDk = flash ? '#ffffff' : '#8f6a12';
  const shellLt = flash ? '#ffffff' : '#ffe58a';
  const dir = e.dir || 1;
  const wig = Math.sin(e.t * 14) * 1.6;

  ctx.save();
  ctx.translate(x, base);
  ctx.scale(dir, 1);

  /* pernas */
  ctx.strokeStyle = '#3a2a0a';
  ctx.lineWidth = 2;
  for (let i = -1; i <= 1; i++) {
    const lx = i * 7;
    ctx.beginPath();
    ctx.moveTo(lx, -7);
    ctx.lineTo(lx - 5, -1 + (i % 2 ? wig : -wig) * 0.3);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(lx, -7);
    ctx.lineTo(lx + 6, -1 - (i % 2 ? wig : -wig) * 0.3);
    ctx.stroke();
  }
  /* corpo */
  ctx.fillStyle = shellDk;
  ctx.beginPath(); ctx.ellipse(0, -9, 14, 8, 0, 0, 7); ctx.fill();
  ctx.fillStyle = shell;
  ctx.beginPath(); ctx.ellipse(0, -10, 12, 6.5, 0, 0, 7); ctx.fill();
  /* brilho da carapaça */
  ctx.fillStyle = shellLt;
  ctx.globalAlpha = 0.7;
  ctx.beginPath(); ctx.ellipse(-3, -12, 6, 3, -0.3, 0, 7); ctx.fill();
  ctx.globalAlpha = 1;
  /* divisão das asas */
  ctx.strokeStyle = shellDk;
  ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(0, -16); ctx.lineTo(0, -4); ctx.stroke();
  /* cabeça */
  ctx.fillStyle = shellDk;
  ctx.beginPath(); ctx.arc(12, -9, 5, 0, 7); ctx.fill();
  ctx.fillStyle = shell;
  ctx.beginPath(); ctx.arc(12.5, -10, 3.4, 0, 7); ctx.fill();
  /* olho */
  ctx.fillStyle = '#2a1a08';
  ctx.fillRect(13, -11, 2, 2);
  /* antenas */
  ctx.strokeStyle = '#3a2a0a';
  ctx.lineWidth = 1.2;
  ctx.beginPath(); ctx.moveTo(14, -12); ctx.quadraticCurveTo(18, -17, 20, -15); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(13, -13); ctx.quadraticCurveTo(16, -19, 19, -18); ctx.stroke();
  ctx.restore();
}

function drawMinion(e, x, base, flash) {
  const c = flash ? '#ffffff' : '#241a20';
  ctx.save();
  ctx.translate(x, base);
  /* corpo */
  ctx.save();
  ctx.beginPath(); ctx.ellipse(0, -14, 11, 14, 0, 0, 7); ctx.clip();
  ctx.fillStyle = flash ? '#ffffff' : Tex.charred();
  ctx.fillRect(-13, -30, 26, 30);
  const bg = ctx.createRadialGradient(4, -18, 1, 0, -14, 16);
  bg.addColorStop(0, 'rgba(255,120,60,0.14)');
  bg.addColorStop(0.6, 'rgba(0,0,0,0)');
  bg.addColorStop(1, 'rgba(0,0,0,0.6)');
  ctx.fillStyle = bg;
  ctx.fillRect(-13, -30, 26, 30);
  ctx.restore();
  ctx.strokeStyle = 'rgba(0,0,0,0.55)'; ctx.lineWidth = 1.1;
  ctx.beginPath(); ctx.ellipse(0, -14, 11, 14, 0, 0, 7); ctx.stroke();
  /* chifres */
  ctx.strokeStyle = '#3a2418'; ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-6, -25); ctx.lineTo(-11, -31);
  ctx.moveTo(6, -25); ctx.lineTo(11, -31);
  ctx.stroke();
  /* pernas */
  ctx.strokeStyle = c; ctx.lineWidth = 3;
  const sw = Math.sin(e.t * 12) * 3;
  ctx.beginPath();
  ctx.moveTo(-4, -4); ctx.lineTo(-6 + sw, 0);
  ctx.moveTo(4, -4); ctx.lineTo(6 - sw, 0);
  ctx.stroke();
  /* olhos */
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const eg = ctx.createRadialGradient(0, -18, 1, 0, -18, 10);
  eg.addColorStop(0, 'rgba(255,110,70,0.35)');
  eg.addColorStop(1, 'rgba(255,80,40,0)');
  ctx.fillStyle = eg;
  ctx.beginPath(); ctx.arc(0, -18, 10, 0, 7); ctx.fill();
  ctx.restore();
  ctx.fillStyle = '#ff6a44';
  ctx.fillRect(-5, -19, 3, 2);
  ctx.fillRect(2, -19, 3, 2);
  ctx.fillStyle = '#ffd0b8';
  ctx.fillRect(-4.4, -18.6, 1, 0.9);
  ctx.fillRect(2.6, -18.6, 1, 0.9);
  ctx.restore();
}

/* ---------------- desenho: projéteis ---------------- */
function drawProjectile(pr) {
  ctx.save();
  if (pr.kind === 'grenade') {
    ctx.fillStyle = '#556b3a';
    ctx.beginPath(); ctx.arc(pr.x, pr.y, 7, 0, 7); ctx.fill();
    ctx.fillStyle = '#ffd27a';
    ctx.beginPath(); ctx.arc(pr.x - 2, pr.y - 3, 2, 0, 7); ctx.fill();
    ctx.globalAlpha = 0.5 + 0.5 * Math.sin(Game.time * 30);
    ctx.fillStyle = '#ffb35a';
    ctx.beginPath(); ctx.arc(pr.x + 4, pr.y - 7, 2.5, 0, 7); ctx.fill();
  } else if (pr.kind === 'wave') {
    ctx.strokeStyle = pr.color;
    ctx.globalAlpha = 0.8;
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(pr.x, GROUND, 30 + pr.r * 0.3, Math.PI * 1.15, Math.PI * 1.85); ctx.stroke();
    ctx.beginPath(); ctx.arc(pr.x, GROUND, 16, Math.PI * 1.2, Math.PI * 1.8); ctx.stroke();
  } else if (pr.kind === 'crow') {
    const flap = Math.sin(Game.time * 12 + (pr.flap || 0));
    const ang = Math.atan2(pr.vy, pr.vx);
    ctx.translate(pr.x, pr.y);
    ctx.rotate(ang);
    ctx.fillStyle = pr.color;
    ctx.beginPath(); ctx.ellipse(0, 0, 7, 3.6, 0, 0, 7); ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-2, 0);
    ctx.quadraticCurveTo(-6, -8 * flap - 2, -13, -4 * flap);
    ctx.quadraticCurveTo(-6, 2, -2, 1);
    ctx.closePath(); ctx.fill();
    ctx.beginPath();
    ctx.moveTo(2, 0);
    ctx.quadraticCurveTo(6, -8 * flap - 2, 13, -4 * flap);
    ctx.quadraticCurveTo(6, 2, 2, 1);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ffb35a';
    ctx.beginPath(); ctx.moveTo(6, -1); ctx.lineTo(12, 1.6); ctx.lineTo(6, 2); ctx.closePath(); ctx.fill();
  } else if (pr.kind === 'orb') {
    const g = ctx.createRadialGradient(pr.x, pr.y, 1, pr.x, pr.y, pr.r * 3.2);
    g.addColorStop(0, '#ffffff');
    g.addColorStop(0.35, pr.color);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(pr.x, pr.y, pr.r * 3.2, 0, 7); ctx.fill();
    ctx.fillStyle = pr.color;
    ctx.beginPath(); ctx.arc(pr.x, pr.y, pr.r, 0, 7); ctx.fill();
  } else {
    ctx.strokeStyle = pr.color;
    ctx.lineWidth = pr.friendly ? 2.4 : 3;
    ctx.globalAlpha = 0.9;
    ctx.beginPath();
    ctx.moveTo(pr.x, pr.y);
    ctx.lineTo(pr.x - pr.vx * 0.012, pr.y - pr.vy * 0.012);
    ctx.stroke();
    ctx.fillStyle = pr.color;
    ctx.beginPath(); ctx.arc(pr.x, pr.y, pr.r, 0, 7); ctx.fill();
  }
  ctx.restore();
}

/* ---------------- desenho: itens, estrelas, armadilhas ---------------- */
function drawStarShape(x, y, r, inner) {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const rr = i % 2 === 0 ? r : r * (inner || 0.45);
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const px = x + Math.cos(a) * rr, py = y + Math.sin(a) * rr;
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.closePath();
}

function drawStars() {
  for (const st of Game.stars) {
    if (!inView(st.x - 40, 80, 60)) continue;
    if (st.taken) {
      ctx.save();
      ctx.globalAlpha = 0.18;
      ctx.strokeStyle = '#ffe07a';
      ctx.lineWidth = 1.5;
      drawStarShape(st.x, st.y, 12);
      ctx.stroke();
      ctx.restore();
      continue;
    }
    const pulse = 1 + Math.sin(st.pulse) * 0.08;
    const y = st.y + Math.sin(st.pulse * 0.8) * 4;
    ctx.save();
    const g = ctx.createRadialGradient(st.x, y, 2, st.x, y, 34);
    g.addColorStop(0, 'rgba(255,224,122,0.55)');
    g.addColorStop(1, 'rgba(255,224,122,0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(st.x, y, 34, 0, 7); ctx.fill();
    ctx.fillStyle = '#ffe07a';
    drawStarShape(st.x, y, 13 * pulse);
    ctx.fill();
    ctx.fillStyle = '#fff6c8';
    drawStarShape(st.x, y, 6 * pulse);
    ctx.fill();
    ctx.restore();
  }
}

function drawPickups() {
  for (const it of Game.pickups) {
    if (!inView(it.x - 40, 80, 60)) continue;
    const y = it.base + Math.sin(it.bob * 2.2) * 5;
    ctx.save();
    ctx.translate(it.x, y);
    const col = it.type === 'ammo' ? '#e8d9a0' : it.type === 'hp' ? '#e05a4a' : it.type === 'coin' ? '#ffd75a'
      : it.type === 'weapon_ak' ? '#ffcf5a' : it.type === 'weapon_doze' ? '#ff9a4a' : '#9fc85a';
    ctx.globalAlpha = 0.35;
    const g = ctx.createRadialGradient(0, 0, 1, 0, 0, 22);
    g.addColorStop(0, col);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(0, 0, 22, 0, 7); ctx.fill();
    ctx.globalAlpha = 1;
    if (it.type === 'ammo') {
      ctx.fillStyle = '#3a3428';
      roundRect(-10, -8, 20, 16, 3); ctx.fill();
      ctx.fillStyle = col;
      ctx.fillRect(-7, -5, 3, 10);
      ctx.fillRect(-2, -5, 3, 10);
      ctx.fillRect(3, -5, 3, 10);
    } else if (it.type === 'hp') {
      ctx.fillStyle = '#2a1a18';
      roundRect(-10, -10, 20, 20, 3); ctx.fill();
      ctx.fillStyle = col;
      ctx.fillRect(-2.5, -7, 5, 14);
      ctx.fillRect(-7, -2.5, 14, 5);
    } else if (it.type === 'coin') {
      ctx.fillStyle = '#6a4a10';
      ctx.beginPath(); ctx.arc(0, 2, 8.5, 0, 7); ctx.fill();
      ctx.fillStyle = col;
      ctx.beginPath(); ctx.arc(0, 2, 7, 0, 7); ctx.fill();
      ctx.strokeStyle = 'rgba(255,246,200,0.8)';
      ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.arc(0, 2, 4.4, 0, 7); ctx.stroke();
      ctx.fillStyle = 'rgba(90,60,8,0.6)';
      ctx.beginPath(); ctx.arc(0, 2, 1.6, 0, 7); ctx.fill();
    } else if (it.type === 'weapon_ak' || it.type === 'weapon_doze') {
      const ak = it.type === 'weapon_ak';
      ctx.save();
      ctx.rotate(-0.18);
      ctx.fillStyle = '#2a241c';
      if (ak) {
        ctx.fillRect(-14, -2, 26, 4);
        ctx.fillStyle = '#4a3a24';
        ctx.fillRect(-15, -3, 9, 6);
        ctx.fillStyle = col;
        ctx.fillRect(-4, -5, 10, 3);
        ctx.fillStyle = '#5a4630';
        ctx.fillRect(2, 2, 4, 7);
        ctx.fillRect(-2, 2, 3, 6);
      } else {
        ctx.fillRect(-14, -4, 26, 3);
        ctx.fillRect(-14, 1, 26, 3);
        ctx.fillStyle = '#5a3a24';
        ctx.fillRect(-15, -4, 10, 8);
        ctx.fillStyle = col;
        ctx.fillRect(8, -4, 4, 8);
      }
      ctx.restore();
    } else {
      ctx.fillStyle = col;
      ctx.beginPath(); ctx.arc(0, 2, 8, 0, 7); ctx.fill();
      ctx.fillStyle = '#3a4a28';
      ctx.fillRect(-3, -10, 6, 5);
      ctx.fillStyle = '#d8e8a0';
      ctx.fillRect(-1.5, -12, 3, 4);
    }
    ctx.restore();
  }
}

function drawHazards() {
  for (const h of Game.hazards) {
    if (!inView(h.x - 70, 140, 90)) continue;
    if (h.kind === 'vent') {
      const period = h.period || 3.2;
      const warn = h.t > 0.55 && h.t <= 1.05;
      const active = h.t > 1.05 && h.t < 1.95;
      ctx.save();
      ctx.fillStyle = '#1a0c08';
      ctx.fillRect(h.x - 22, GROUND - 4, 44, 8);
      ctx.fillStyle = '#5a2a16';
      for (let i = -1; i <= 1; i++) ctx.fillRect(h.x + i * 10 - 2, GROUND - 10, 4, 6);
      if (warn) {
        ctx.globalAlpha = 0.5 + 0.5 * Math.sin(Game.time * 24);
        ctx.fillStyle = '#ff7a3a';
        ctx.beginPath(); ctx.arc(h.x, GROUND - 12, 8, 0, 7); ctx.fill();
      }
      if (active) {
        const g = ctx.createLinearGradient(0, GROUND, 0, GROUND - 150);
        g.addColorStop(0, 'rgba(255,220,120,0.95)');
        g.addColorStop(0.5, 'rgba(255,110,40,0.8)');
        g.addColorStop(1, 'rgba(120,20,10,0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        const sway = Math.sin(Game.time * 22) * 6;
        ctx.moveTo(h.x - 18, GROUND);
        ctx.quadraticCurveTo(h.x - 12 + sway, GROUND - 90, h.x - 2 + sway, GROUND - 150);
        ctx.quadraticCurveTo(h.x + 10 + sway, GROUND - 80, h.x + 18, GROUND);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
      continue;
    }

    if (h.kind === 'trap') {
      const period = h.period || 2.6;
      const active = h.t > 1.0 && h.t < 1.85;
      const warn = h.t > 0.45 && h.t <= 1.0;
      ctx.save();
      /* base de pedra furada */
      ctx.fillStyle = '#241c14';
      ctx.fillRect(h.x - 26, GROUND - 4, 52, 7);
      ctx.fillStyle = '#4a3a28';
      ctx.fillRect(h.x - 26, GROUND - 6, 52, 3);
      ctx.fillStyle = '#120c08';
      for (let i = -2; i <= 2; i++) ctx.fillRect(h.x + i * 9 - 3, GROUND - 7, 6, 3);
      if (warn) {
        ctx.globalAlpha = 0.4 + 0.5 * Math.sin(Game.time * 24);
        ctx.fillStyle = '#ff7a3a';
        ctx.fillRect(h.x - 22, GROUND - 8, 44, 3);
      }
      if (active) {
        const rise = clamp((h.t - 1.0) / 0.14, 0, 1);
        ctx.fillStyle = '#6a5a42';
        for (let i = -2; i <= 2; i++) {
          const sx = h.x + i * 10;
          ctx.beginPath();
          ctx.moveTo(sx - 5, GROUND);
          ctx.lineTo(sx, GROUND - 34 * rise);
          ctx.lineTo(sx + 5, GROUND);
          ctx.closePath(); ctx.fill();
        }
        ctx.fillStyle = '#b8a888';
        for (let i = -2; i <= 2; i++) {
          const sx = h.x + i * 10;
          ctx.beginPath();
          ctx.moveTo(sx - 2, GROUND);
          ctx.lineTo(sx, GROUND - 32 * rise);
          ctx.lineTo(sx + 1, GROUND);
          ctx.closePath(); ctx.fill();
        }
      }
      ctx.restore();
      continue;
    }

    if (h.kind === 'spike') {
      if (h.t < h.warn) {
        ctx.save();
        ctx.globalAlpha = 0.4 + 0.4 * Math.sin(Game.time * 26);
        ctx.fillStyle = '#ff6a3a';
        ctx.fillRect(h.x - h.w / 2, GROUND - 3, h.w, 4);
        ctx.restore();
      } else if (h.t < h.warn + h.life) {
        const rise = easeOut(clamp((h.t - h.warn) / 0.18, 0, 1));
        ctx.save();
        ctx.fillStyle = '#4a3a28';
        for (let i = -2; i <= 2; i++) {
          ctx.beginPath();
          const sx = h.x + i * 9;
          ctx.moveTo(sx - 5, GROUND);
          ctx.lineTo(sx, GROUND - h.h * rise);
          ctx.lineTo(sx + 5, GROUND);
          ctx.closePath();
          ctx.fill();
        }
        ctx.restore();
      }
    } else if (h.kind === 'pillar') {
      if (h.t < h.warn) {
        ctx.save();
        ctx.globalAlpha = 0.25 + 0.3 * Math.sin(Game.time * 20);
        ctx.fillStyle = '#ffb03a';
        ctx.fillRect(h.x - 3, 0, 6, GROUND);
        ctx.restore();
      } else if (h.t < h.warn + h.life) {
        const g = ctx.createLinearGradient(h.x - h.w / 2, 0, h.x + h.w / 2, 0);
        g.addColorStop(0, 'rgba(255,120,40,0)');
        g.addColorStop(0.5, 'rgba(255,220,140,0.9)');
        g.addColorStop(1, 'rgba(255,120,40,0)');
        ctx.save();
        ctx.fillStyle = g;
        ctx.fillRect(h.x - h.w / 2, 0, h.w, GROUND);
        ctx.restore();
      }
    }
  }
}
