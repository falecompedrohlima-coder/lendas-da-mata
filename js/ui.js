/* ============================================================
   UI — menus, cutscenes, HUD, telas de pausa/morte/desbloqueio
   ============================================================ */

const UI = {
  gold: '#e8c96a',
  bone: '#d8cfba',
  dim: '#8a8172',
  red: '#d6533e',
  uiFont: '"Trebuchet MS", "Segoe UI", sans-serif',
  serif: 'Georgia, "Times New Roman", serif',
  pixelFont: '"Courier New", "Lucida Console", monospace',
  panelBg: '#202428',
  panelBg2: '#171a1e',
  panelBorder: '#8a9098',
  panelBorderDark: '#0d0f12'
};

function pointInRect(x, y, r) {
  return x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
}

function drawText(str, x, y, size, color, align = 'left', font = UI.uiFont, weight = '', alpha = 1) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.font = `${weight} ${size}px ${font}`;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(str, x, y);
  ctx.restore();
}

/* ---------------- helpers de menus, carteira e acampamento ---------------- */
function hasProgress() { return saveData.chapter > 0 || totalStars() > 0; }
function gameFinished() { return saveData.chapter >= LEVELS.length; }
function totalRescued() {
  return computeUnlocked().filter(id => id !== 'trex').length;
}
function isRescued(id) { return computeUnlocked().indexOf(id) !== -1; }

function drawCoinShape(x, y, r) {
  ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill();
}

function drawCoinIcon(x, y, r) {
  ctx.save();
  const g = ctx.createRadialGradient(x - r * 0.35, y - r * 0.35, 1, x, y, r);
  g.addColorStop(0, '#fff5b8');
  g.addColorStop(0.5, '#e8c14a');
  g.addColorStop(1, '#8a6418');
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill();
  ctx.strokeStyle = 'rgba(56,38,8,0.75)';
  ctx.lineWidth = Math.max(1, r * 0.14);
  ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,246,200,0.75)';
  ctx.lineWidth = Math.max(1, r * 0.12);
  ctx.beginPath(); ctx.arc(x, y, r * 0.62, 0, 7); ctx.stroke();
  ctx.fillStyle = 'rgba(86,58,10,0.55)';
  ctx.beginPath(); ctx.arc(x, y, r * 0.16, 0, 7); ctx.fill();
  ctx.restore();
}

function drawPanelBox(x, y, w, h, opts) {
  const o = opts || {};
  const r = o.radius == null ? 2 : o.radius;
  const bg = o.bg || UI.panelBg;
  const border = o.border || UI.panelBorder;
  ctx.save();
  ctx.fillStyle = bg;
  if (r > 0) { roundRect(x, y, w, h, r); ctx.fill(); }
  else ctx.fillRect(x, y, w, h);
  /* borda dupla estilo pixel/metal */
  ctx.strokeStyle = UI.panelBorderDark;
  ctx.lineWidth = 2;
  if (r > 0) { roundRect(x, y, w, h, r); ctx.stroke(); }
  else ctx.strokeRect(x, y, w, h);
  ctx.strokeStyle = border;
  ctx.lineWidth = 1;
  if (r > 0) { roundRect(x + 1.5, y + 1.5, w - 3, h - 3, Math.max(0, r - 1)); ctx.stroke(); }
  else ctx.strokeRect(x + 1.5, y + 1.5, w - 3, h - 3);
  /* rebites nos cantos */
  const rivets = o.rivets !== false;
  if (rivets) {
    const pts = [[x + 7, y + 7], [x + w - 7, y + 7], [x + 7, y + h - 7], [x + w - 7, y + h - 7]];
    for (const [rx, ry] of pts) {
      ctx.fillStyle = '#9aa0a8';
      ctx.fillRect(rx - 2, ry - 2, 4, 4);
      ctx.fillStyle = '#d2d8de';
      ctx.fillRect(rx - 1, ry - 2, 2, 1);
    }
  }
  ctx.restore();
}

function drawWallet(rightX, topY) {
  const w = 236, h = 38, x = rightX - w, y = topY;
  drawPanelBox(x, y, w, h, { radius: 4, bg: 'rgba(16,18,22,0.92)' });
  ctx.save();
  ctx.strokeStyle = 'rgba(232,201,106,0.18)';
  ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(x + 116, y + 7); ctx.lineTo(x + 116, y + h - 7); ctx.stroke();
  ctx.restore();

  drawCoinIcon(x + 20, y + 19, 9);
  drawText(String(saveData.coins || 0), x + 36, y + 24, 14, 'rgba(255,232,160,0.94)', 'left', UI.pixelFont, 'bold');

  ctx.save();
  ctx.fillStyle = '#ffe07a';
  drawStarShape(x + 142, y + 19, 9);
  ctx.fill();
  ctx.restore();
  drawText(totalStars() + '/27', x + 158, y + 24, 14, 'rgba(232,216,170,0.9)', 'left', UI.pixelFont, 'bold');
}

function backRect() { return { x: 18, y: 14, w: 112, h: 32 }; }
function drawBackButton() {
  const r = backRect();
  drawPanelBox(r.x, r.y, r.w, r.h, { radius: 2, bg: 'rgba(28,32,36,0.96)' });
  drawText('<  VOLTAR', r.x + 14, r.y + 21, 12, '#f0e4b8', 'left', UI.pixelFont, 'bold');
}
function backActivated() {
  if (Input.hit('Escape') || Input.hit('Backspace')) return true;
  return Input.mouse.clicked && pointInRect(Input.mouse.x, Input.mouse.y, backRect());
}

function drawMenuGlyph(kind, x, y, selected) {
  const col = selected ? '#ffe9a8' : 'rgba(200,192,176,0.62)';
  ctx.save();
  ctx.strokeStyle = col;
  ctx.fillStyle = col;
  ctx.lineWidth = 1.5;
  if (kind === 'play') {
    ctx.beginPath();
    ctx.moveTo(x - 4, y - 6); ctx.lineTo(x + 6, y); ctx.lineTo(x - 4, y + 6);
    ctx.closePath(); ctx.fill();
  } else if (kind === 'star') {
    drawStarShape(x, y, 7); ctx.fill();
  } else if (kind === 'people') {
    ctx.beginPath(); ctx.arc(x - 4, y - 3, 3.4, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.arc(x + 5, y - 2, 3, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.arc(x, y + 6, 7.5, Math.PI, Math.PI * 2); ctx.stroke();
  } else if (kind === 'coin') {
    drawCoinIcon(x, y, 7.5);
  } else if (kind === 'gear') {
    ctx.beginPath(); ctx.arc(x, y, 5.5, 0, 7); ctx.stroke();
    ctx.beginPath(); ctx.arc(x, y, 1.8, 0, 7); ctx.fill();
    for (let i = 0; i < 8; i++) {
      const a = i * Math.PI / 4;
      const x1 = x + Math.cos(a) * 6.2, y1 = y + Math.sin(a) * 6.2;
      const x2 = x + Math.cos(a) * 8.6, y2 = y + Math.sin(a) * 8.6;
      ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
    }
  } else {
    drawText('?', x, y + 5, 14, col, 'center', UI.uiFont, 'bold');
  }
  ctx.restore();
}

function drawCampTent(x, baseY, w, h) {
  const topY = baseY - h;
  ctx.save();
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.beginPath();
  ctx.ellipse(x, baseY + 2, w * 0.62, 7, 0, 0, 7);
  ctx.fill();
  ctx.fillStyle = '#292616';
  ctx.beginPath();
  ctx.moveTo(x - w / 2, baseY);
  ctx.lineTo(x, topY);
  ctx.lineTo(x + w / 2, baseY);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#3b3522';
  ctx.beginPath();
  ctx.moveTo(x - w / 2, baseY);
  ctx.lineTo(x, topY);
  ctx.lineTo(x + w * 0.03, baseY);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#16160e';
  ctx.beginPath();
  ctx.moveTo(x - w * 0.1, baseY);
  ctx.lineTo(x + w * 0.06, topY + h * 0.34);
  ctx.lineTo(x + w * 0.22, baseY);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(190,165,110,0.25)';
  ctx.lineWidth = 1.2;
  ctx.beginPath(); ctx.moveTo(x, topY - 5); ctx.lineTo(x, baseY - 1); ctx.stroke();
  ctx.strokeStyle = 'rgba(190,165,110,0.16)';
  ctx.beginPath();
  ctx.moveTo(x, topY + 2); ctx.lineTo(x - w * 0.72, baseY + 8);
  ctx.moveTo(x, topY + 2); ctx.lineTo(x + w * 0.72, baseY + 8);
  ctx.stroke();
  ctx.restore();
}

function drawCampfire(x, y, t) {
  const flick = 1 + Math.sin(t * 10.7) * 0.06 + Math.sin(t * 22.3) * 0.03;
  ctx.save();

  const glow = ctx.createRadialGradient(x, y - 22, 6, x, y - 22, 150 * flick);
  glow.addColorStop(0, 'rgba(255,196,96,0.34)');
  glow.addColorStop(0.42, 'rgba(255,130,44,0.13)');
  glow.addColorStop(1, 'rgba(255,100,20,0)');
  ctx.fillStyle = glow;
  ctx.beginPath(); ctx.arc(x, y - 22, 150 * flick, 0, 7); ctx.fill();

  /* pedras ao redor */
  for (let i = 0; i < 9; i++) {
    const a = Math.PI * 0.12 + (i / 8) * Math.PI * 0.76;
    const sx = x + Math.cos(a) * 34;
    const sy = y - 2 + Math.sin(a) * 8;
    ctx.fillStyle = i % 2 ? '#3b3b33' : '#2c2d26';
    ctx.beginPath(); ctx.ellipse(sx, sy, 6.5, 3.6, a * 0.4, 0, 7); ctx.fill();
  }

  /* lenha */
  ctx.strokeStyle = '#302014';
  ctx.lineWidth = 7;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x - 22, y - 2); ctx.lineTo(x + 15, y - 13);
  ctx.moveTo(x + 22, y - 2); ctx.lineTo(x - 15, y - 13);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255,140,50,0.24)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x - 18, y - 5); ctx.lineTo(x + 11, y - 13);
  ctx.moveTo(x + 18, y - 5); ctx.lineTo(x - 11, y - 13);
  ctx.stroke();

  /* chamas em camadas */
  const flame = (fw, fh, colA, colB, phase, alpha) => {
    const sway = Math.sin(t * 4.3 + phase) * 4 + Math.sin(t * 9.1 + phase * 2) * 1.5;
    const hh = fh * (0.88 + 0.12 * Math.sin(t * 8.2 + phase));
    const g = ctx.createLinearGradient(0, y - hh, 0, y - 2);
    g.addColorStop(0, colA);
    g.addColorStop(0.6, colB);
    g.addColorStop(1, 'rgba(120,30,8,0.15)');
    ctx.globalAlpha = alpha;
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(x - fw / 2, y - 3);
    ctx.bezierCurveTo(x - fw * 0.78, y - hh * 0.34, x - fw * 0.24 + sway, y - hh * 0.72, x + sway * 0.7, y - hh);
    ctx.bezierCurveTo(x + fw * 0.3 + sway, y - hh * 0.62, x + fw * 0.7, y - hh * 0.28, x + fw / 2, y - 3);
    ctx.closePath(); ctx.fill();
    ctx.globalAlpha = 1;
  };
  flame(58, 78, 'rgba(255,180,70,0.5)', 'rgba(255,96,28,0.85)', 0.3, 0.9);
  flame(38, 60, 'rgba(255,230,130,0.75)', 'rgba(255,150,40,0.9)', 1.7, 0.92);
  flame(20, 38, 'rgba(255,250,210,0.95)', 'rgba(255,205,90,0.9)', 2.8, 0.95);

  /* brasas subindo */
  for (let i = 0; i < 15; i++) {
    const rise = (t * 32 + i * 21) % 138;
    const ex = x + Math.sin(t * 1.25 + i * 2.1) * (8 + (i % 5) * 4);
    const ey = y - 8 - rise;
    const a = Math.max(0, 1 - rise / 138) * (0.45 + 0.35 * Math.sin(t * 5 + i));
    ctx.globalAlpha = a;
    ctx.fillStyle = i % 3 === 0 ? '#ffe9a8' : '#ff9a3a';
    ctx.beginPath(); ctx.arc(ex, ey, 1 + (i % 3) * 0.6, 0, 7); ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.restore();
}

function drawHunterFigure(charId, x, y, scale, facing, t, skinId) {
  const s = charStats(charId, skinId);
  if (!s) return;
  const sk = skinId === undefined ? currentSkin() : (findSkin(skinId) || SKINS[0]);
  const f = facing || 1;
  ctx.save();
  ctx.fillStyle = 'rgba(0,0,0,0.34)';
  ctx.beginPath(); ctx.ellipse(x, y + 2, 15 * scale, 4 * scale, 0, 0, 7); ctx.fill();
  ctx.restore();

  const bob = Math.sin((t || 0) * 1.4 + x * 0.025) * 0.8;
  ctx.save();
  ctx.translate(x, y - bob);
  ctx.scale(scale * f, scale);
  const dummy = {
    charId, vx: 0, vy: 0, onGround: true, legPhase: 0,
    facing: 1, aim: 0, knifeT: 0, knifeDir: 1
  };
  if (charId === 'trex' || (sk && sk.figure === 'trex')) drawTRex(dummy, s);
  else drawHuman(dummy, s);
  ctx.restore();
}

const _menuBg = { c: null, ctx: null, stars: null };

function _ensureMenuBg() {
  if (_menuBg.c) return _menuBg;
  const c = document.createElement('canvas');
  c.width = W; c.height = H;
  const g = c.getContext('2d');

  const sky = g.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, '#04040a');
  sky.addColorStop(0.28, '#0a1024');
  sky.addColorStop(0.52, '#1a1630');
  sky.addColorStop(0.72, '#211528');
  sky.addColorStop(1, '#100d14');
  g.fillStyle = sky;
  g.fillRect(0, 0, W, H);

  const haze = g.createRadialGradient(W * 0.62, H * 0.28, 20, W * 0.62, H * 0.28, 420);
  haze.addColorStop(0, 'rgba(70,50,110,0.18)');
  haze.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = haze;
  g.fillRect(0, 0, W, H);

  const mx = 690, my = 176, mr = 118;
  const moonGlow = g.createRadialGradient(mx, my, mr * 0.2, mx, my, mr * 2.4);
  moonGlow.addColorStop(0, 'rgba(255,252,242,0.32)');
  moonGlow.addColorStop(0.35, 'rgba(220,225,245,0.12)');
  moonGlow.addColorStop(1, 'rgba(120,130,180,0)');
  g.fillStyle = moonGlow;
  g.beginPath(); g.arc(mx, my, mr * 2.4, 0, 7); g.fill();

  const moon = g.createRadialGradient(mx - mr * 0.25, my - mr * 0.2, mr * 0.1, mx, my, mr);
  moon.addColorStop(0, '#fffef8');
  moon.addColorStop(0.72, '#f0eee8');
  moon.addColorStop(1, '#d8d8d2');
  g.fillStyle = moon;
  g.beginPath(); g.arc(mx, my, mr, 0, 7); g.fill();
  g.fillStyle = 'rgba(200,200,195,0.18)';
  [[-28,-18,16],[24,10,12],[-6,30,10],[34,-28,8]].forEach(([dx,dy,rr]) => {
    g.beginPath(); g.arc(mx + dx, my + dy, rr, 0, 7); g.fill();
  });

  g.save();
  g.fillStyle = '#07090d';
  g.beginPath();
  g.moveTo(mx - 18, my + mr - 2);
  g.quadraticCurveTo(mx - 10, my + 30, mx - 6, my - 10);
  g.quadraticCurveTo(mx - 4, my - 40, mx, my - 72);
  g.quadraticCurveTo(mx + 4, my - 40, mx + 6, my - 10);
  g.quadraticCurveTo(mx + 10, my + 30, mx + 18, my + mr - 2);
  g.closePath(); g.fill();
  g.strokeStyle = '#07090d';
  g.lineCap = 'round';
  const branches = [
    [0,-58,-58,-96, -86,-112], [0,-58,58,-94, 90,-108],
    [0,-30,-52,-54, -92,-58], [0,-30,52,-52, 96,-54],
    [0,-6,-46,-18, -84,-10], [0,-6,44,-16, 86,-6],
    [-22,-78,-52,-104,-42,-128], [22,-76,50,-102,44,-126],
    [-40,-48,-72,-74,-64,-96], [40,-46,74,-72,68,-94]
  ];
  for (const b of branches) {
    g.lineWidth = b[1] < -50 ? 4.5 : 5.5;
    g.beginPath();
    g.moveTo(mx + b[0], my + b[1]);
    g.quadraticCurveTo(mx + b[2], my + b[3], mx + b[4], my + b[5]);
    g.stroke();
  }
  g.lineWidth = 5;
  for (const s of [-1,1]) {
    g.beginPath();
    g.moveTo(mx + s*8, my + 62);
    g.quadraticCurveTo(mx + s*34, my + 90, mx + s*62, my + mr - 8);
    g.stroke();
  }
  g.restore();

  const mountain = (yBase, color, peaks) => {
    g.fillStyle = color;
    g.beginPath();
    g.moveTo(0, H);
    g.lineTo(0, yBase);
    peaks.forEach(p => g.lineTo(p[0], p[1]));
    g.lineTo(W, yBase + 10);
    g.lineTo(W, H);
    g.closePath();
    g.fill();
  };
  mountain(320, '#141225', [[0,320],[120,250],[240,300],[390,210],[540,290],[700,235],[860,285],[960,255]]);
  mountain(360, '#100d1c', [[0,360],[90,300],[210,340],[360,270],[520,330],[680,275],[820,325],[960,300]]);
  mountain(400, '#0c0a16', [[0,395],[140,350],[300,380],[470,330],[640,372],[800,338],[960,365]]);

  const ground = g.createLinearGradient(0, 390, 0, H);
  ground.addColorStop(0, '#121318');
  ground.addColorStop(0.35, '#0d1014');
  ground.addColorStop(1, '#060708');
  g.fillStyle = ground;
  g.beginPath();
  g.moveTo(0, 450);
  g.quadraticCurveTo(180, 410, 420, 424);
  g.quadraticCurveTo(640, 436, 960, 418);
  g.lineTo(W, H); g.lineTo(0, H); g.closePath(); g.fill();

  g.strokeStyle = 'rgba(55,65,58,0.18)';
  g.lineWidth = 1;
  for (let i = 0; i < 34; i++) {
    const gx = (i * 73 + 19) % W;
    const gy = 436 + (i * 29) % 96;
    g.beginPath(); g.moveTo(gx, gy); g.lineTo(gx - 2, gy - 8); g.lineTo(gx + 3, gy - 2); g.stroke();
  }

  _menuBg.c = c;
  _menuBg.ctx = g;
  _menuBg.stars = [];
  for (let i = 0; i < 90; i++) {
    _menuBg.stars.push({
      x: (i * 97 % 960),
      y: (i * 53 % 280),
      s: i % 9 === 0 ? 2 : 1,
      a: 0.25 + (i % 4) * 0.12,
      sp: 0.7 + (i % 5) * 0.18,
      ph: i,
      blue: i % 7 === 0
    });
  }
  return _menuBg;
}

function drawMenuBackdrop(t) {
  const bg = _ensureMenuBg();
  ctx.drawImage(bg.c, 0, 0);
  for (let i = 0; i < bg.stars.length; i++) {
    const s = bg.stars[i];
    const tw = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(t * s.sp + s.ph));
    ctx.globalAlpha = s.a * tw;
    ctx.fillStyle = s.blue ? '#d8d4ff' : '#f4f0e6';
    ctx.fillRect(s.x, s.y, s.s, s.s);
  }
  ctx.globalAlpha = 1;
}
function drawCampScene(t, withHunters) {
  drawMenuBackdrop(t);

  drawCampTent(842, 432, 152, 122);
  drawCampTent(486, 424, 92, 72);

  /* troncos para sentar */
  ctx.save();
  ctx.strokeStyle = '#2b1d12';
  ctx.lineWidth = 13;
  ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(800, 466); ctx.lineTo(884, 466); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(504, 470); ctx.lineTo(572, 470); ctx.stroke();
  ctx.strokeStyle = 'rgba(180,140,90,0.16)';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(802, 462); ctx.lineTo(880, 462); ctx.stroke();
  ctx.restore();

  const show = withHunters !== false;
  if (show) {
    /* Todos os oito caçadores em volta da fogueira, em pares que se olham. */
    drawHunterFigure('renato', 624, 420, 1.35, 1, t, 'classico');
    drawHunterFigure('william', 756, 420, 1.35, -1, t, 'classico');
    drawHunterFigure('tiagao', 588, 448, 1.45, 1, t, 'classico');
    drawHunterFigure('miguel', 792, 448, 1.45, -1, t, 'classico');
    drawHunterFigure('leo', 566, 476, 1.55, 1, t, 'classico');
    drawHunterFigure('emanuel', 814, 476, 1.55, -1, t, 'classico');
  }

  drawCampfire(690, 490, t);

  if (show) {
    drawHunterFigure('roma', 600, 502, 1.6, 1, t, 'classico');
    drawHunterFigure('renan', 780, 502, 1.6, -1, t, 'classico');

    /* luz quente da fogueira sobre os caçadores e o chão */
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const lg = ctx.createRadialGradient(690, 440, 10, 690, 460, 290);
    lg.addColorStop(0, 'rgba(255,190,90,0.18)');
    lg.addColorStop(0.35, 'rgba(255,120,40,0.10)');
    lg.addColorStop(1, 'rgba(255,80,20,0)');
    ctx.fillStyle = lg;
    ctx.beginPath(); ctx.arc(690, 450, 290, 0, 7); ctx.fill();
    ctx.restore();
  }

  /* vinheta cinematográfica azulada/noturna */
  const vg = ctx.createRadialGradient(W * 0.56, H * 0.45, 120, W * 0.5, H * 0.55, 560);
  vg.addColorStop(0, 'rgba(0,0,0,0)');
  vg.addColorStop(1, 'rgba(0,0,0,0.62)');
  ctx.fillStyle = vg;
  ctx.fillRect(0, 0, W, H);
}

function menuItems() {
  const has = hasProgress();
  const finished = gameFinished();
  const items = [];

  if (finished) {
    items.push({
      label: 'Créditos', glyph: 'star', hint: 'fim do episódio',
      act: () => { AudioSys.droneStop(); AudioSys.clear(); Game.state = 'credits'; }
    });
  } else if (has) {
    items.push({
      label: 'Continuar', glyph: 'play',
      hint: 'fase ' + (Math.min(saveData.chapter, LEVELS.length - 1) + 1),
      act: () => startChapter(Math.min(saveData.chapter, LEVELS.length - 1))
    });
  } else {
    items.push({ label: 'Novo Jogo', glyph: 'play', hint: 'começar a história', act: () => newGame() });
  }

  items.push({
    label: 'Lendas', glyph: 'star', hint: totalStars() + '/27 estrelas',
    act: () => {
      Game.state = 'lendas';
      Game.chapterIndex = clamp(saveData.chapter, 0, LEVELS.length - 1);
    }
  });
  items.push({
    label: 'Caçadores', glyph: 'people', hint: totalRescued() + '/' + (huntersList().length - 1) + ' resgatados',
    act: () => { Game.state = 'hunters'; Game.hunterIndex = 0; }
  });
  items.push({
    label: 'Loja', glyph: 'coin', hint: (saveData.coins || 0) + ' moedas',
    act: () => { Game.state = 'shop'; Game.shopIndex = 0; Game.shopMsg = null; }
  });
  items.push({
    label: 'Como Jogar', glyph: 'help', hint: 'controles e dicas',
    act: () => { Game.state = 'howto'; }
  });
  items.push({
    label: 'Configurações', glyph: 'gear', hint: 'som e história',
    act: () => { Game.state = 'settings'; Game.settingsIndex = 0; }
  });
  return items;
}

function menuLayout() {
  const items = menuItems();
  const h = 42, gap = 7, startY = 198, w = 326, x = 46;
  const rects = items.map((it, i) => ({ x, y: startY + i * (h + gap), w, h }));
  return { items, rects };
}

function updateMenu() {
  const { items, rects } = menuLayout();
  Game.menuIndex = clamp(Game.menuIndex || 0, 0, items.length - 1);
  const m = Input.mouse;
  for (let i = 0; i < rects.length; i++) {
    if (pointInRect(m.x, m.y, rects[i])) {
      if (Game.menuIndex !== i) { Game.menuIndex = i; AudioSys.uiMove(); }
      if (m.clicked) { AudioSys.uiSelect(); items[i].act(); return; }
    }
  }
  if (Input.hit('ArrowUp') || Input.hit('KeyW')) {
    Game.menuIndex = (Game.menuIndex + items.length - 1) % items.length;
    AudioSys.uiMove();
  }
  if (Input.hit('ArrowDown') || Input.hit('KeyS')) {
    Game.menuIndex = (Game.menuIndex + 1) % items.length;
    AudioSys.uiMove();
  }
  if (Input.hit('Enter') || Input.hit('Space') || Input.hit('KeyE')) {
    AudioSys.uiSelect();
    items[Game.menuIndex].act();
  }
}

function drawMenu() {
  const t = Game.time;
  drawCampScene(t, true);
  drawText('v1.8.6', W - 14, H - 10, 9, 'rgba(220,210,180,0.32)', 'right');

  /* painel do menu à esquerda */
  ctx.save();
  const pg = ctx.createLinearGradient(0, 0, 470, 0);
  pg.addColorStop(0, 'rgba(5,6,12,0.90)');
  pg.addColorStop(0.62, 'rgba(8,10,18,0.62)');
  pg.addColorStop(1, 'rgba(8,10,18,0)');
  ctx.fillStyle = pg;
  ctx.fillRect(0, 0, 480, H);
  ctx.restore();

  /* marca / logo */
  ctx.save();
  const logoGrad = ctx.createLinearGradient(46, 40, 46, 96);
  logoGrad.addColorStop(0, '#fff0a8');
  logoGrad.addColorStop(0.45, '#ffbf3a');
  logoGrad.addColorStop(1, '#d84a1a');
  ctx.shadowColor = 'rgba(255,120,30,0.45)';
  ctx.shadowBlur = 26;
  ctx.font = 'bold 40px ' + UI.serif;
  ctx.fillStyle = logoGrad;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillText('MATADORES DE LENDAS', 46, 90);
  ctx.restore();
  drawText('O   R E S G A T E', 48, 120, 18, '#ffd27a', 'left', UI.serif, 'bold');
  drawText('OS CAÇADORES DE LENDAS', 48, 146, 10, 'rgba(255,176,92,0.78)', 'left', UI.uiFont, 'bold');
  drawText('ACAMPAMENTO', 48, 164, 9, 'rgba(186,196,214,0.46)', 'left', UI.uiFont, 'bold');

  const { items, rects } = menuLayout();
  for (let i = 0; i < items.length; i++) {
    const r = rects[i];
    const sel = i === Game.menuIndex;
    drawPanelBox(r.x, r.y, r.w, r.h, {
      radius: 2,
      bg: sel ? 'rgba(42,38,30,0.96)' : 'rgba(18,20,24,0.84)',
      border: sel ? '#e8c96a' : '#6f767e',
      rivets: false
    });
    if (sel) {
      ctx.save();
      const g = ctx.createLinearGradient(r.x, 0, r.x + r.w, 0);
      g.addColorStop(0, 'rgba(255,176,70,0.16)');
      g.addColorStop(1, 'rgba(255,120,30,0)');
      ctx.fillStyle = g;
      ctx.fillRect(r.x + 2, r.y + 2, r.w - 4, r.h - 4);
      ctx.fillStyle = '#ffbf3a';
      ctx.fillRect(r.x + 4, r.y + 6, 3, r.h - 12);
      ctx.restore();
    }
    drawMenuGlyph(items[i].glyph, r.x + 23, r.y + r.h / 2, sel);
    drawText(items[i].label, r.x + 44, r.y + 27, 15, sel ? '#fff0c8' : '#d2d8de', 'left', UI.pixelFont, 'bold');
    if (items[i].hint) {
      drawText(items[i].hint, r.x + r.w - 14, r.y + 26, 9, sel ? '#ffd27a' : '#8a9098', 'right', UI.pixelFont);
    }
  }

  drawWallet(W - 24, 18);
  drawText('SOM ' + (saveData.muted ? 'OFF' : 'ON') + '   •   DUBLAGEM ' + (saveData.tts ? 'ON' : 'OFF'),
    W - 24, 76, 9.5, 'rgba(180,172,156,0.5)', 'right', UI.uiFont, 'bold');
  drawText(Input.touchMode ? 'toque em uma opção para escolher' : '↑ ↓ navegar  •  ENTER escolher  •  M som  •  T dublagem',
    48, 526, 11, 'rgba(170,162,145,0.55)', 'left');
  drawPointer();
}

/* ---------------- escolha de ajudante (1 por fase) ---------------- */
function helperPickRows() {
  const pick = Game.helperPick;
  if (!pick) return [];
  const n = pick.options.length;
  const cw = 172, chh = 96, gapX = 12, gapY = 10;
  const cols = Math.min(4, n);
  const totalW = cols * cw + (cols - 1) * gapX;
  const x0 = W / 2 - totalW / 2;
  const y0 = 168;
  const rows = [];
  for (let i = 0; i < n; i++) {
    rows.push({
      i,
      x: x0 + (i % cols) * (cw + gapX),
      y: y0 + Math.floor(i / cols) * (chh + gapY),
      w: cw, h: chh
    });
  }
  return rows;
}

function helperPickChoose(id) {
  const pick = Game.helperPick;
  if (!pick) return;
  const def = LEVELS[Game.levelIndex];
  saveData.helpers[def.id] = id;
  persist();
  Game.helper = id;
  Game.helperPick = null;
  AudioSys.uiSelect();
  AudioSys.unlock();
  pick.done();
}

function updateHelperPick() {
  const pick = Game.helperPick;
  if (!pick) { enterMenu(); return; }
  const rows = helperPickRows();
  pick.index = clamp(pick.index || 0, 0, pick.options.length - 1);
  const m = Input.mouse;

  for (const r of rows) {
    if (pointInRect(m.x, m.y, r)) {
      if (pick.index !== r.i) { pick.index = r.i; AudioSys.uiMove(); }
      if (m.clicked) { helperPickChoose(pick.options[r.i]); return; }
    }
  }

  const cols = Math.min(4, pick.options.length);
  if (Input.hit('ArrowLeft') || Input.hit('KeyA')) {
    pick.index = (pick.index + pick.options.length - 1) % pick.options.length;
    AudioSys.uiMove();
  }
  if (Input.hit('ArrowRight') || Input.hit('KeyD')) {
    pick.index = (pick.index + 1) % pick.options.length;
    AudioSys.uiMove();
  }
  if (Input.hit('ArrowUp') || Input.hit('KeyW')) {
    pick.index = (pick.index - cols + pick.options.length) % pick.options.length;
    AudioSys.uiMove();
  }
  if (Input.hit('ArrowDown') || Input.hit('KeyS')) {
    pick.index = (pick.index + cols) % pick.options.length;
    AudioSys.uiMove();
  }
  if (Input.hit('Enter') || Input.hit('Space') || Input.hit('KeyE')) {
    helperPickChoose(pick.options[pick.index]);
    return;
  }
  if (Input.hit('Escape') || Input.hit('KeyM')) { enterMenu(); return; }
}

function drawHelperPick() {
  const t = Game.time;
  const pick = Game.helperPick;
  const def = LEVELS[Game.levelIndex];
  const theme = def ? def.theme : 'forest';
  drawBackdrop(theme, t * 4, t);
  ctx.fillStyle = 'rgba(4,6,9,0.58)';
  ctx.fillRect(0, 0, W, H);
  drawVignette(0.8);
  Tex.filmGrain(t, 0.04);
  if (!pick) return;

  drawPanelBox(W / 2 - 392, 78, 784, 386, { radius: 2, bg: 'rgba(20,24,28,0.96)' });
  drawText('ESCOLHA SEU AJUDANTE', W / 2, 118, 24, '#f4e8c4', 'center', UI.pixelFont, 'bold');
  drawText('Um caçador por fase. O poder é usado com Q e recarrega em 1 minuto.',
    W / 2, 144, 10, 'rgba(210,202,184,0.72)', 'center', UI.uiFont);
  drawText(def ? def.name.toUpperCase() : '', W / 2, 160, 9, 'rgba(255,215,120,0.6)', 'center', UI.uiFont, 'bold');

  const rows = helperPickRows();
  for (const r of rows) {
    const id = pick.options[r.i];
    const info = helperInfo(id);
    const ch = CHARACTERS[id];
    const sel = r.i === pick.index;
    drawPanelBox(r.x, r.y, r.w, r.h, {
      radius: 2,
      bg: sel ? 'rgba(48,44,34,0.98)' : 'rgba(28,32,36,0.95)',
      border: sel ? '#e8c96a' : '#6f767e',
      rivets: false
    });
    drawPortrait(id, r.x + 34, r.y + 38, 20, t);
    drawText((ch ? ch.name : info.name).toUpperCase(), r.x + 62, r.y + 26, 10,
      sel ? '#fff0c8' : '#e2e6ea', 'left', UI.uiFont, 'bold');
    drawText(info.power, r.x + 62, r.y + 42, 9, sel ? '#ffd27a' : '#9fd7ff', 'left', UI.uiFont, 'bold');
    let dy = r.y + 60;
    for (const ln of wrapText(info.desc, r.w - 20, '9px ' + UI.uiFont).slice(0, 2)) {
      drawText(ln, r.x + 10, dy, 9, sel ? '#d8dde2' : '#9aa2aa', 'left', UI.uiFont);
      dy += 12;
    }
    if (sel) {
      ctx.save();
      ctx.fillStyle = '#ffbf3a';
      ctx.fillRect(r.x + 4, r.y + 8, 3, r.h - 16);
      ctx.restore();
    }
  }

  const chosen = pick.options[pick.index];
  drawText(Input.touchMode
    ? 'toque no ajudante para confirmar'
    : 'SETAS escolher  •  ENTER confirmar  •  ESC voltar ao menu',
    W / 2, 440, 10, 'rgba(225,218,200,0.7)', 'center', UI.uiFont, 'bold');
  drawText('Poder escolhido: ' + helperInfo(chosen).name + ' — ' + helperInfo(chosen).power,
    W / 2, 494, 11, '#ffe08a', 'center', UI.uiFont, 'bold');
  drawPointer();
}

/* ---------------- lendas: seleção de fases ---------------- */
function lendasNodes() {
  const pts = [
    { x: 92,  y: 300 },
    { x: 178, y: 356 },
    { x: 270, y: 282 },
    { x: 366, y: 340 },
    { x: 462, y: 262 },
    { x: 566, y: 198 },
    { x: 664, y: 288 },
    { x: 758, y: 342 },
    { x: 858, y: 244 }
  ];
  return pts.map((p, i) => ({ x: p.x, y: p.y, r: 16, i }));
}
function lendasPanel() { return { x: 24, y: 446, w: 648, h: 78 }; }
function lendasPlayRect() { return { x: 700, y: 452, w: 234, h: 60 }; }
function drawStarsMask(mask, x, y, size) {
  for (let s = 0; s < 3; s++) {
    ctx.save();
    ctx.globalAlpha = (mask & (1 << s)) ? 1 : 0.2;
    ctx.fillStyle = '#ffe07a';
    drawStarShape(x + s * (size * 2.6), y, size);
    ctx.fill();
    ctx.restore();
  }
}

function updateLendas() {
  const nodes = lendasNodes();
  const n = LEVELS.length;
  const unlockedMax = Math.min(saveData.chapter, n - 1);
  const m = Input.mouse;

  Game.chapterIndex = clamp(Game.chapterIndex || 0, 0, n - 1);

  if (backActivated()) { AudioSys.uiMove(); enterMenu(); return; }

  for (const node of nodes) {
    if (Math.hypot(m.x - node.x, m.y - node.y) <= node.r + 12) {
      if (Game.chapterIndex !== node.i) { Game.chapterIndex = node.i; AudioSys.uiMove(); }
      if (m.clicked) { AudioSys.uiMove(); return; }
    }
  }

  if (Input.hit('ArrowLeft') || Input.hit('ArrowUp') || Input.hit('KeyA') || Input.hit('KeyW')) {
    Game.chapterIndex = (Game.chapterIndex + n - 1) % n; AudioSys.uiMove();
  }
  if (Input.hit('ArrowRight') || Input.hit('ArrowDown') || Input.hit('KeyD') || Input.hit('KeyS')) {
    Game.chapterIndex = (Game.chapterIndex + 1) % n; AudioSys.uiMove();
  }

  const start = () => {
    if (Game.chapterIndex <= unlockedMax) { AudioSys.uiSelect(); startChapter(Game.chapterIndex); }
    else AudioSys.empty();
  };
  if (m.clicked && pointInRect(m.x, m.y, lendasPlayRect())) { start(); return; }
  if (Input.hit('Enter') || Input.hit('Space') || Input.hit('KeyE')) start();
}

/* ---------------- lendas: cenario do mapa ---------------- */
function drawLendasSky(t) {
  const g = ctx.createLinearGradient(0, 0, 0, 250);
  g.addColorStop(0, '#050e17');
  g.addColorStop(0.52, '#0a1d28');
  g.addColorStop(1, '#12323a');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, 260);

  for (let i = 0; i < 48; i++) {
    const sx = (i * 197 + 23) % W;
    const sy = 10 + (i * 89) % 130;
    ctx.globalAlpha = 0.22 + 0.5 * Math.abs(Math.sin(t * 1.2 + i * 0.7));
    ctx.fillStyle = i % 7 === 0 ? '#cfe8ff' : '#8ea6b4';
    ctx.fillRect(sx, sy, 1.7, 1.7);
  }
  ctx.globalAlpha = 1;

  /* lua */
  const mx = 836, my = 66, mr = 38;
  const mg = ctx.createRadialGradient(mx, my, 6, mx, my, mr * 3.2);
  mg.addColorStop(0, 'rgba(220,238,238,0.26)');
  mg.addColorStop(0.45, 'rgba(190,215,220,0.10)');
  mg.addColorStop(1, 'rgba(190,215,220,0)');
  ctx.fillStyle = mg;
  ctx.beginPath(); ctx.arc(mx, my, mr * 3.2, 0, 7); ctx.fill();
  ctx.fillStyle = '#e2ebe2';
  ctx.beginPath(); ctx.arc(mx, my, mr, 0, 7); ctx.fill();
  ctx.fillStyle = 'rgba(148,168,158,0.22)';
  ctx.beginPath(); ctx.arc(mx - 11, my - 9, 8, 0, 7); ctx.fill();
  ctx.beginPath(); ctx.arc(mx + 14, my + 11, 11, 0, 7); ctx.fill();
  ctx.beginPath(); ctx.arc(mx + 1, my - 19, 5, 0, 7); ctx.fill();

  /* arvore seca na frente da lua */
  ctx.save();
  ctx.strokeStyle = '#1a1410';
  ctx.lineCap = 'round';
  ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(884, 172); ctx.lineTo(884, 132); ctx.stroke();
  ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.moveTo(884, 150); ctx.lineTo(866, 138); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(884, 144); ctx.lineTo(902, 126); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(884, 158); ctx.lineTo(899, 152); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(866, 138); ctx.lineTo(858, 127); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(902, 126); ctx.lineTo(910, 116); ctx.stroke();
  ctx.restore();
}

function drawLendasPines(yBase, color, offset, height) {
  ctx.fillStyle = color;
  for (let i = 0; i < 42; i++) {
    const x = ((i * 53 + offset) % 1040) - 30;
    const h = height + ((i * 37) % 30);
    const w = 10 + ((i * 13) % 12);
    ctx.beginPath();
    ctx.moveTo(x, yBase);
    ctx.lineTo(x + w / 2, yBase - h);
    ctx.lineTo(x + w, yBase);
    ctx.closePath();
    ctx.fill();
  }
}

function drawLendasGround() {
  ctx.fillStyle = '#22401f';
  ctx.beginPath();
  ctx.moveTo(0, 182);
  ctx.lineTo(240, 170);
  ctx.lineTo(520, 152);
  ctx.lineTo(770, 138);
  ctx.lineTo(W, 132);
  ctx.lineTo(W, H);
  ctx.lineTo(0, H);
  ctx.closePath();
  ctx.fill();

  /* manchas de grama mais clara */
  ctx.fillStyle = 'rgba(60,102,44,0.45)';
  const patches = [
    [60, 250, 90, 26], [190, 220, 130, 30], [340, 300, 120, 26],
    [470, 210, 110, 24], [610, 260, 140, 28], [720, 210, 120, 24],
    [300, 400, 160, 30], [560, 390, 150, 28], [140, 420, 120, 24]
  ];
  for (const [x, y, w, h] of patches) {
    ctx.beginPath(); ctx.ellipse(x, y, w, h, -0.08, 0, 7); ctx.fill();
  }

  /* arbustos */
  ctx.fillStyle = 'rgba(18,36,16,0.85)';
  const bushes = [[150, 236], [252, 318], [430, 392], [520, 330], [700, 232], [812, 300]];
  for (const [x, y] of bushes) {
    ctx.beginPath(); ctx.ellipse(x, y, 14, 9, 0, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.ellipse(x + 11, y + 2, 10, 7, 0, 0, 7); ctx.fill();
  }
}

function drawLendasCliff(t) {
  ctx.save();
  ctx.fillStyle = '#56351f';
  ctx.beginPath();
  ctx.moveTo(626, H);
  ctx.lineTo(668, 396);
  ctx.lineTo(742, 362);
  ctx.lineTo(840, 344);
  ctx.lineTo(W, 336);
  ctx.lineTo(W, H);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#6b4428';
  ctx.beginPath();
  ctx.moveTo(626, H);
  ctx.lineTo(668, 396);
  ctx.lineTo(742, 362);
  ctx.lineTo(840, 344);
  ctx.lineTo(W, 336);
  ctx.lineTo(W, 352);
  ctx.lineTo(846, 360);
  ctx.lineTo(752, 380);
  ctx.lineTo(690, 418);
  ctx.lineTo(662, H);
  ctx.closePath();
  ctx.fill();

  /* fissuras */
  ctx.strokeStyle = 'rgba(30,18,10,0.7)';
  ctx.lineWidth = 2;
  const cracks = [[706, 430, 726, 480], [790, 400, 812, 470], [868, 388, 860, 452], [660, 470, 700, 520]];
  for (const [x1, y1, x2, y2] of cracks) {
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
  }

  /* agua */
  ctx.fillStyle = '#0b2233';
  ctx.beginPath();
  ctx.moveTo(700, H);
  ctx.lineTo(760, 430);
  ctx.lineTo(880, 404);
  ctx.lineTo(W, 396);
  ctx.lineTo(W, H);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(140,200,225,0.35)';
  ctx.lineWidth = 1;
  for (let i = 0; i < 4; i++) {
    const yy = 448 + i * 16 + Math.sin(t * 1.6 + i) * 2;
    ctx.beginPath();
    ctx.moveTo(742 + i * 12, yy);
    ctx.quadraticCurveTo(770 + i * 14, yy - 4, 806 + i * 18, yy);
    ctx.stroke();
  }
  ctx.restore();
}

function lendasPathPoints() {
  return [{ x: 54, y: 404 }].concat(lendasNodes());
}

function drawLendasPath() {
  const pts = lendasPathPoints();
  const trace = () => {
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    for (let i = 1; i < pts.length; i++) {
      const a = pts[i - 1], b = pts[i];
      const mx = (a.x + b.x) / 2;
      const my = (a.y + b.y) / 2 - 9;
      ctx.quadraticCurveTo(mx, my, b.x, b.y);
    }
  };
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = 'rgba(26,18,10,0.8)';
  ctx.lineWidth = 15;
  trace(); ctx.stroke();
  ctx.strokeStyle = '#7b5f36';
  ctx.lineWidth = 9;
  trace(); ctx.stroke();
  ctx.strokeStyle = 'rgba(206,176,116,0.45)';
  ctx.lineWidth = 2;
  ctx.setLineDash([5, 8]);
  trace(); ctx.stroke();
  ctx.restore();
}

function lendasDeadTrees(x, y) {
  const base = y + 44;
  ctx.save();
  ctx.strokeStyle = '#2a2016';
  ctx.lineCap = 'round';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(x - 12, base); ctx.lineTo(x - 12, base - 24); ctx.stroke();
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(x - 12, base - 16); ctx.lineTo(x - 22, base - 26); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x - 12, base - 20); ctx.lineTo(x - 4, base - 30); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x + 13, base); ctx.lineTo(x + 13, base - 18); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x + 13, base - 12); ctx.lineTo(x + 21, base - 21); ctx.stroke();
  ctx.fillStyle = '#4a3a22';
  for (let i = 0; i < 5; i++) ctx.fillRect(x - 18 + i * 8, base - 2 - (i % 2), 6, 2);
  ctx.restore();
}

function lendasCave(x, y) {
  const base = y + 44;
  ctx.save();
  ctx.fillStyle = '#3c4348';
  ctx.beginPath();
  ctx.moveTo(x - 23, base); ctx.lineTo(x - 16, base - 20);
  ctx.lineTo(x - 4, base - 27); ctx.lineTo(x + 10, base - 23);
  ctx.lineTo(x + 21, base); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#0a0d10';
  ctx.beginPath(); ctx.ellipse(x, base - 6, 9, 8, 0, Math.PI, 0); ctx.fill();
  ctx.fillStyle = '#2a3034';
  ctx.beginPath(); ctx.moveTo(x + 14, base); ctx.lineTo(x + 19, base - 11); ctx.lineTo(x + 25, base); ctx.closePath(); ctx.fill();
  ctx.restore();
}

function lendasMansion(x, y) {
  const base = y + 44, w = 46, h = 22;
  ctx.save();
  ctx.fillStyle = '#6a6250'; ctx.fillRect(x - w / 2, base - h, w, h);
  ctx.fillStyle = '#4a4436'; ctx.fillRect(x - w / 2 - 4, base - h - 4, w + 8, 5);
  ctx.fillStyle = '#33302a';
  ctx.beginPath(); ctx.moveTo(x - w / 2 - 6, base - h - 4); ctx.lineTo(x, base - h - 15); ctx.lineTo(x + w / 2 + 6, base - h - 4); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#e8c96a';
  ctx.fillRect(x - 15, base - h + 6, 6, 7);
  ctx.fillRect(x + 9, base - h + 6, 6, 7);
  ctx.fillStyle = '#241f18'; ctx.fillRect(x - 3, base - 10, 6, 10);
  ctx.restore();
}

function lendasWitchHut(x, y) {
  const base = y + 44;
  ctx.save();
  ctx.fillStyle = '#4a3a30';
  ctx.beginPath();
  ctx.moveTo(x - 16, base); ctx.lineTo(x - 14, base - 18);
  ctx.lineTo(x + 12, base - 18); ctx.lineTo(x + 15, base); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#2c211c';
  ctx.beginPath(); ctx.moveTo(x - 20, base - 18); ctx.lineTo(x - 1, base - 33); ctx.lineTo(x + 18, base - 18); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#b479e0';
  ctx.fillRect(x - 6, base - 13, 6, 6);
  ctx.restore();
}

function lendasRitual(x, y, t) {
  const base = y + 44;
  ctx.save();
  ctx.fillStyle = '#241a16';
  ctx.beginPath(); ctx.ellipse(x, base - 6, 24, 8, 0, 0, 7); ctx.fill();
  ctx.strokeStyle = 'rgba(190,60,40,0.55)';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.ellipse(x, base - 6, 15, 5, 0, 0, 7); ctx.stroke();
  const fl = 0.6 + 0.4 * Math.sin(t * 6);
  ctx.fillStyle = 'rgba(240,90,40,' + fl + ')';
  for (let i = 0; i < 3; i++) {
    const cx = x - 18 + i * 18;
    ctx.fillRect(cx - 1, base - 12, 2, 5);
    ctx.beginPath(); ctx.ellipse(cx, base - 14, 1.6, 3.2, 0, 0, 7); ctx.fill();
  }
  ctx.restore();
}

function lendasHospital(x, y) {
  const base = y + 44, w = 52, h = 26;
  ctx.save();
  ctx.fillStyle = '#5c6268'; ctx.fillRect(x - w / 2, base - h, w, h);
  ctx.fillStyle = '#44494e'; ctx.fillRect(x - w / 2, base - h, w, 4);
  ctx.fillStyle = '#2a2e32';
  for (let i = 0; i < 4; i++) ctx.fillRect(x - 20 + i * 11, base - h + 9, 6, 6);
  ctx.fillStyle = '#b9c0c6'; ctx.fillRect(x - 2, base - h - 9, 4, 10); ctx.fillRect(x - 5, base - h - 6, 10, 4);
  ctx.fillStyle = '#e8c96a'; ctx.fillRect(x - 20, base - h + 19, 5, 4);
  ctx.restore();
}

function lendasSatanic(x, y, t) {
  const base = y + 44;
  ctx.save();
  ctx.fillStyle = '#3a2420'; ctx.fillRect(x - 14, base - 16, 28, 16);
  ctx.fillStyle = '#241414';
  ctx.beginPath(); ctx.moveTo(x - 18, base - 16); ctx.lineTo(x, base - 28); ctx.lineTo(x + 18, base - 16); ctx.closePath(); ctx.fill();
  const fl = 0.5 + 0.5 * Math.sin(t * 5);
  ctx.fillStyle = 'rgba(226,70,40,' + (0.5 + fl * 0.4) + ')';
  ctx.fillRect(x - 8, base - 11, 5, 5);
  ctx.fillRect(x + 4, base - 11, 5, 5);
  ctx.fillStyle = 'rgba(120,40,30,0.45)';
  ctx.beginPath(); ctx.ellipse(x, base, 20, 6, 0, 0, 7); ctx.fill();
  ctx.restore();
}

function lendasCorn(x, y) {
  const base = y + 44;
  ctx.save();
  ctx.strokeStyle = '#7d7a2c';
  ctx.lineWidth = 2;
  for (let i = 0; i < 5; i++) {
    const cx = x - 22 + i * 11;
    ctx.beginPath(); ctx.moveTo(cx, base); ctx.lineTo(cx, base - 18); ctx.stroke();
    ctx.fillStyle = '#a89a3a';
    ctx.beginPath(); ctx.ellipse(cx, base - 20, 3, 5, 0, 0, 7); ctx.fill();
  }
  /* espantalho */
  ctx.strokeStyle = '#4a3a24'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(x + 14, base); ctx.lineTo(x + 14, base - 22); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x + 3, base - 16); ctx.lineTo(x + 25, base - 16); ctx.stroke();
  ctx.fillStyle = '#8a7a4a';
  ctx.beginPath(); ctx.arc(x + 14, base - 26, 4, 0, 7); ctx.fill();
  ctx.fillStyle = '#2c2418';
  ctx.beginPath(); ctx.moveTo(x + 8, base - 28); ctx.lineTo(x + 20, base - 28); ctx.lineTo(x + 14, base - 34); ctx.closePath(); ctx.fill();
  ctx.restore();
}

function lendasGoldCave(x, y, t) {
  const base = y + 44;
  ctx.save();
  ctx.fillStyle = '#4a4038';
  ctx.beginPath();
  ctx.moveTo(x - 22, base); ctx.lineTo(x - 14, base - 20);
  ctx.lineTo(x + 2, base - 26); ctx.lineTo(x + 18, base - 18);
  ctx.lineTo(x + 22, base); ctx.closePath(); ctx.fill();
  const pulse = 0.55 + 0.45 * Math.sin(t * 2.2);
  const gg = ctx.createRadialGradient(x, base - 8, 2, x, base - 8, 28);
  gg.addColorStop(0, 'rgba(255,210,90,' + (0.55 * pulse) + ')');
  gg.addColorStop(1, 'rgba(255,170,40,0)');
  ctx.fillStyle = gg;
  ctx.beginPath(); ctx.arc(x, base - 8, 28, 0, 7); ctx.fill();
  ctx.fillStyle = '#120d08';
  ctx.beginPath(); ctx.ellipse(x, base - 5, 9, 9, 0, Math.PI, 0); ctx.fill();
  ctx.fillStyle = 'rgba(255,214,110,' + (0.7 * pulse) + ')';
  ctx.fillRect(x - 4, base - 10, 3, 3);
  ctx.fillRect(x + 3, base - 7, 2, 2);
  ctx.restore();
}

function drawLendasCampfire(x, y, t) {
  const f = 0.5 + 0.5 * Math.sin(t * 6.5);
  const g = ctx.createRadialGradient(x, y - 6, 2, x, y - 6, 62);
  g.addColorStop(0, 'rgba(255,180,70,0.30)');
  g.addColorStop(1, 'rgba(255,120,20,0)');
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(x, y - 6, 62, 0, 7); ctx.fill();

  ctx.strokeStyle = '#3a2412';
  ctx.lineCap = 'round';
  ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(x - 12, y + 2); ctx.lineTo(x + 12, y - 2); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x - 10, y - 3); ctx.lineTo(x + 11, y + 3); ctx.stroke();

  ctx.fillStyle = '#ff8a2a';
  ctx.beginPath(); ctx.moveTo(x - 7, y); ctx.quadraticCurveTo(x, y - 20 - f * 7, x + 7, y); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#ffd25a';
  ctx.beginPath(); ctx.moveTo(x - 3, y); ctx.quadraticCurveTo(x, y - 12 - f * 4, x + 3, y); ctx.closePath(); ctx.fill();
}

function drawLendasScenery(t) {
  lendasDeadTrees(92, 300);
  lendasCave(178, 356);
  lendasMansion(270, 282);
  lendasWitchHut(366, 340);
  lendasRitual(462, 262, t);
  lendasHospital(566, 198);
  lendasSatanic(664, 288, t);
  lendasCorn(758, 342);
  lendasGoldCave(858, 244, t);
  drawLendasCampfire(54, 404, t);
}

function drawLendaNode(nd, unlockedMax, sel, t) {
  const level = LEVELS[nd.i];
  const locked = nd.i > unlockedMax;
  const done = nd.i < saveData.chapter;
  const isSel = nd.i === sel;
  const x = nd.x, y = nd.y;
  const name = level ? level.name.toUpperCase() : '???';

  ctx.save();
  ctx.font = 'bold 9px ' + UI.pixelFont;
  const tw = ctx.measureText(name).width;
  ctx.restore();
  const lw = Math.max(58, tw + 14);
  drawPanelBox(x - lw / 2, y - 45, lw, 16, {
    radius: 2,
    bg: isSel ? 'rgba(58,46,18,0.94)' : 'rgba(7,11,14,0.82)',
    border: isSel ? '#e8c96a' : 'rgba(110,120,124,0.36)',
    rivets: false
  });
  drawText(name, x, y - 33, 9, locked ? '#8e969c' : (isSel ? '#ffe9a8' : '#e6ecec'),
    'center', UI.pixelFont, 'bold');

  if (isSel) {
    ctx.save();
    ctx.globalAlpha = 0.32 + 0.24 * Math.sin(t * 4);
    ctx.strokeStyle = '#ffd76a';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(x, y, nd.r + 7, 0, 7); ctx.stroke();
    ctx.restore();
  }

  ctx.save();
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  ctx.beginPath(); ctx.ellipse(x, y + nd.r + 3, nd.r * 0.9, 5, 0, 0, 7); ctx.fill();
  const bg = ctx.createRadialGradient(x - 4, y - 5, 2, x, y, nd.r);
  bg.addColorStop(0, locked ? '#333a40' : (isSel ? '#fff2bc' : (done ? '#4f7a40' : '#5a4f2c')));
  bg.addColorStop(1, locked ? '#20262b' : (isSel ? '#e8c96a' : (done ? '#31502c' : '#3d3620')));
  ctx.fillStyle = bg;
  ctx.beginPath(); ctx.arc(x, y, nd.r, 0, 7); ctx.fill();
  ctx.strokeStyle = locked ? '#5a6167' : (isSel ? '#fff0b0' : (done ? '#8fd06a' : '#c9a850'));
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(x, y, nd.r, 0, 7); ctx.stroke();
  ctx.restore();

  if (locked) {
    ctx.save();
    ctx.fillStyle = '#828a90';
    ctx.fillRect(x - 4, y - 1, 8, 6);
    ctx.strokeStyle = '#828a90';
    ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.arc(x, y - 2, 3, Math.PI, 0); ctx.stroke();
    ctx.restore();
  } else {
    const num = (nd.i + 1 < 10 ? '0' : '') + (nd.i + 1);
    drawText(num, x, y + 4, 11, isSel ? '#2a2410' : (done ? '#eaffdc' : '#ffe6a8'),
      'center', UI.pixelFont, 'bold');
  }
}

function drawLendas() {
  const t = Game.time;
  const n = LEVELS.length;
  const unlockedMax = Math.min(saveData.chapter, n - 1);
  const sel = clamp((Number(Game.chapterIndex) || 0), 0, n - 1);
  Game.chapterIndex = sel;

  drawLendasSky(t);
  drawLendasPines(196, '#0c1a13', 0, 32);
  drawLendasPines(206, '#13251a', 27, 22);
  drawLendasGround();
  drawLendasScenery(t);
  drawLendasCliff(t);
  drawLendasPath();
  for (const nd of lendasNodes()) drawLendaNode(nd, unlockedMax, sel, t);

  drawVignette(0.38);

  /* faixa do titulo */
  const bw = 430, bx = (W - bw) / 2, by = 12, bh = 42;
  drawPanelBox(bx, by, bw, bh, {
    radius: 3, bg: 'rgba(5,9,14,0.82)',
    border: 'rgba(120,190,200,0.35)', rivets: false
  });
  drawText('Embarque nessa aventura aterrorizante!', W / 2, by + 27, 14,
    '#ecfbff', 'center', UI.pixelFont, 'bold');

  drawBackButton();
  drawWallet(W - 24, 18);
  drawText('LENDAS', 18, 70, 11, 'rgba(200,215,220,0.55)', 'left', UI.pixelFont, 'bold');

  /* painel da lenda selecionada */
  const p = lendasPanel();
  const lvl = LEVELS[sel] || LEVELS[0];
  const locked = sel > unlockedMax;
  const done = sel < saveData.chapter;
  drawPanelBox(p.x, p.y, p.w, p.h, { radius: 4, bg: 'rgba(8,11,15,0.86)', border: 'rgba(120,128,132,0.45)' });

  drawText('LENDA ' + (sel + 1) + ' DE ' + n, p.x + 18, p.y + 18, 9, '#ffd27a', 'left', UI.pixelFont, 'bold');
  drawText(lvl ? lvl.name.toUpperCase() : '???', p.x + 18, p.y + 40, 15,
    locked ? '#9aa1a7' : '#f4e8c4', 'left', UI.pixelFont, 'bold');

  const bossName = (lvl && lvl.boss && lvl.boss.name) ? lvl.boss.name : '???';
  drawText(locked ? 'Criatura desconhecida' : bossName, p.x + 18, p.y + 58, 10,
    locked ? '#7c828a' : '#b8c0c8', 'left', UI.pixelFont);

  const mask = saveData.stars[lvl.id] || 0;
  drawText('ESTRELAS ' + bitCount(mask) + '/3', p.x + p.w - 18, p.y + 22, 9, '#ffd27a', 'right', UI.pixelFont, 'bold');
  drawStarsMask(mask, p.x + p.w - 86, p.y + 40, 8);

  const status = locked ? 'BLOQUEADA' : done ? 'CONCLUIDA' : 'DISPONIVEL';
  drawText(status, p.x + 18, p.y + 72, 9, locked ? '#8a9098' : done ? '#9fd36a' : '#ffe08a', 'left', UI.pixelFont, 'bold');

  const btn = lendasPlayRect();
  drawPanelBox(btn.x, btn.y, btn.w, btn.h, {
    radius: 4,
    bg: locked ? '#1a1d20' : '#3a3320',
    border: locked ? '#646a72' : '#e8c96a',
    rivets: false
  });
  drawText(locked ? 'BLOQUEADA' : done ? 'JOGAR DE NOVO' : 'JOGAR',
    btn.x + btn.w / 2, btn.y + 37, 14, locked ? '#8a9098' : '#fff0c8',
    'center', UI.pixelFont, 'bold');

  drawText(Input.touchMode
      ? 'toque em uma lenda  ·  toque em JOGAR para comecar'
      : 'setas escolhem  ·  ENTER jogar  ·  ESC voltar',
    W / 2, 532, 10, 'rgba(210,214,210,0.55)', 'center');
  drawPointer();
}

/* ---------------- caçadores ---------------- */
function huntersList() {
  const ids = ['renato', 'william', 'tiagao', 'miguel', 'leo', 'emanuel', 'roma', 'renan'];
  return ids;
}
function hunterCards() {
  const ids = huntersList();
  const cards = [];
  const w = 212, h = 132, gapX = 12, gapY = 8, x0 = 38, y0 = 84;
  for (let i = 0; i < ids.length; i++) {
    cards.push({
      x: x0 + (i % 4) * (w + gapX),
      y: y0 + Math.floor(i / 4) * (h + gapY),
      w, h, id: ids[i]
    });
  }
  return cards;
}
function hunterUnlockHint(id) {
  if (id === 'trex') return 'Reuna 15 estrelas';
  for (let i = 0; i < LEVELS.length; i++) if (LEVELS[i].rescue === id) return 'Resgate no episódio ' + (i + 1);
  return 'Perdido na mata';
}
function updateHunters() {
  if (backActivated() || Input.hit('Enter') || Input.hit('Space')) {
    AudioSys.uiMove();
    enterMenu();
  }
}
function drawHunterBadge(charId, x, y, r, t, locked, skinId) {
  const s = charStats(charId, skinId);
  ctx.save();
  ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.clip();
  const g = ctx.createRadialGradient(x, y - r * 0.3, 2, x, y, r);
  g.addColorStop(0, '#1a1c18');
  g.addColorStop(1, '#06070a');
  ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2);
  if (locked) {
    ctx.fillStyle = 'rgba(24,25,22,0.95)';
    ctx.beginPath(); ctx.ellipse(x, y + r * 0.72, r * 0.72, r * 0.58, 0, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.arc(x, y - r * 0.02, r * 0.4, 0, 7); ctx.fill();
    ctx.fillStyle = 'rgba(120,116,104,0.28)';
    ctx.font = 'bold ' + Math.round(r * 0.9) + 'px ' + UI.serif;
    ctx.textAlign = 'center';
    ctx.fillText('?', x, y + r * 0.32);
  } else if (charId === 'trex') {
    ctx.fillStyle = s.color;
    ctx.beginPath(); ctx.ellipse(x + r * 0.14, y + r * 0.1, r * 0.66, r * 0.5, 0, 0, 7); ctx.fill();
    ctx.fillStyle = '#2c1e12';
    ctx.fillRect(x + r * 0.32, y + r * 0.34, r * 0.62, r * 0.1);
    ctx.fillStyle = '#f0e6c8';
    for (let i = 0; i < 3; i++) {
      const tx = x + r * (0.38 + i * 0.18);
      ctx.beginPath();
      ctx.moveTo(tx, y + r * 0.34);
      ctx.lineTo(tx + r * 0.05, y + r * 0.47);
      ctx.lineTo(tx + r * 0.1, y + r * 0.34);
      ctx.closePath(); ctx.fill();
    }
    ctx.fillStyle = '#1a120a';
    ctx.beginPath(); ctx.arc(x + r * 0.08, y - r * 0.04, r * 0.08, 0, 7); ctx.fill();
  } else {
    ctx.fillStyle = s.coat;
    ctx.beginPath(); ctx.ellipse(x, y + r * 0.78, r * 0.82, r * 0.6, 0, 0, 7); ctx.fill();
    ctx.fillStyle = s.skin;
    ctx.beginPath(); ctx.arc(x, y + r * 0.02, r * 0.42, 0, 7); ctx.fill();
    ctx.fillStyle = s.hair;
    ctx.beginPath(); ctx.arc(x, y - r * 0.04, r * 0.45, Math.PI, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#16130d';
    ctx.fillRect(x - r * 0.17, y + r * 0.02, r * 0.09, r * 0.09);
    ctx.fillRect(x + r * 0.08, y + r * 0.02, r * 0.09, r * 0.09);
    if (s.accent) {
      ctx.strokeStyle = s.accent;
      ctx.globalAlpha = 0.7;
      ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.arc(x, y, r * 0.78, 0, 7); ctx.stroke();
      ctx.globalAlpha = 1;
    }
  }
  ctx.restore();
  ctx.save();
  ctx.strokeStyle = locked ? 'rgba(130,124,112,0.3)' : (s.color || '#e8c96a');
  ctx.globalAlpha = 0.75;
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.stroke();
  ctx.restore();
}

function drawHunters() {
  const t = Game.time;
  drawBackdrop('forest', t * 6, t);
  ctx.fillStyle = 'rgba(4,6,8,0.45)';
  ctx.fillRect(0, 0, W, H);
  drawVignette(0.8);
  Tex.filmGrain(t, 0.05);
  drawBackButton();
  drawText('CAÇADORES', 140, 38, 28, '#f4e8c4', 'left', UI.pixelFont, 'bold');
  drawText('A equipe resgatada no acampamento. Quem ainda falta, a mata esconde.', 140, 58, 11, 'rgba(190,180,160,0.55)', 'left');
  drawWallet(W - 24, 18);

  const rescued = computeUnlocked();
  for (const c of hunterCards()) {
    const ch = CHARACTERS[c.id];
    const unlocked = c.id === 'trex' ? rescued.indexOf('trex') !== -1 : rescued.indexOf(c.id) !== -1;
    drawPanelBox(c.x, c.y, c.w, c.h, { radius: 2, bg: unlocked ? 'rgba(28,32,36,0.94)' : 'rgba(20,22,26,0.92)', border: unlocked ? '#8a9098' : '#555b62' });

    drawHunterBadge(c.id, c.x + 42, c.y + 38, 26, t, !unlocked, 'classico');
    drawText(unlocked ? ch.name : '???', c.x + 78, c.y + 30, 13, unlocked ? '#f2f2ea' : '#7c828a', 'left', UI.pixelFont, 'bold');
    drawText(unlocked ? (c.id === 'trex' ? 'VISUAL SECRETO' : 'RESGATADO') : hunterUnlockHint(c.id),
      c.x + 78, c.y + 46, 8, unlocked ? (c.id === 'trex' ? '#9fd36a' : '#9fd36a') : '#8a9098', 'left', UI.pixelFont, 'bold');

    const desc = unlocked ? ch.desc : 'A mata ainda esconde este caçador. Continue a história para encontrá-lo.';
    let dy = c.y + 64;
    for (const ln of wrapText(desc, c.w - 28, '9px ' + UI.pixelFont).slice(0, 3)) {
      drawText(ln, c.x + 14, dy, 9, unlocked ? '#b8c0c8' : '#7c828a', 'left', UI.pixelFont);
      dy += 11;
    }

    ctx.save();
    ctx.strokeStyle = '#4a5058';
    ctx.beginPath(); ctx.moveTo(c.x + 14, c.y + c.h - 32); ctx.lineTo(c.x + c.w - 14, c.y + c.h - 32); ctx.stroke();
    ctx.restore();
    if (unlocked) {
      drawText('VIDA ' + ch.hp, c.x + 12, c.y + c.h - 15, 8, '#ffe08a', 'left', UI.pixelFont, 'bold');
      drawText('DANO ' + ch.dmg, c.x + 72, c.y + c.h - 15, 8, '#ffe08a', 'left', UI.pixelFont, 'bold');
      drawText('MUN ' + ch.ammo, c.x + 132, c.y + c.h - 15, 8, '#ffe08a', 'left', UI.pixelFont, 'bold');
    } else {
      drawText('VIDA ?   DANO ?   MUN ?', c.x + 12, c.y + c.h - 15, 8, '#7c828a', 'left', UI.pixelFont, 'bold');
    }
  }

  drawText(Input.touchMode ? 'toque em VOLTAR para retornar' : 'ESC / ENTER voltar', W / 2, 524, 11, 'rgba(170,162,145,0.55)', 'center');
  drawPointer();
}

/* ---------------- loja ---------------- */
function shopRows() {
  const rows = [];
  const h = 52, gap = 6, startY = 86, w = 470, x = 30;
  for (let i = 0; i < SKINS.length; i++) rows.push({ x, y: startY + i * (h + gap), w, h, i });
  return rows;
}
function shopPanel() { return { x: 522, y: 80, w: 408, h: 420 }; }
function shopActionRect() {
  const p = shopPanel();
  return { x: p.x + 20, y: p.y + 360, w: p.w - 40, h: 42 };
}
function shopAction() {
  const skin = SKINS[Game.shopIndex];
  if (!skin) return;
  const owned = saveData.skins.indexOf(skin.id) !== -1;
  if (owned) {
    saveData.skin = skin.id;
    persist();
    AudioSys.uiSelect();
    Game.shopMsg = { text: 'Visual equipado: ' + skin.name, ok: true };
    return;
  }
  if ((saveData.coins || 0) < skin.price) {
    AudioSys.empty();
    Game.shopMsg = { text: 'Moedas insuficientes. Faltam ' + (skin.price - (saveData.coins || 0)) + '.', ok: false };
    return;
  }
  saveData.coins -= skin.price;
  saveData.skins.push(skin.id);
  saveData.skin = skin.id;
  persist();
  AudioSys.coin();
  AudioSys.unlock();
  Game.shopMsg = { text: 'Comprado e equipado: ' + skin.name, ok: true };
}

function updateShop() {
  const rows = shopRows();
  const n = SKINS.length;
  Game.shopIndex = clamp(Game.shopIndex || 0, 0, n - 1);
  const m = Input.mouse;
  if (backActivated()) { AudioSys.uiMove(); enterMenu(); return; }

  for (const r of rows) {
    if (pointInRect(m.x, m.y, r)) {
      if (Game.shopIndex !== r.i) { Game.shopIndex = r.i; Game.shopMsg = null; AudioSys.uiMove(); }
      if (m.clicked) { Game.shopIndex = r.i; AudioSys.uiMove(); return; }
    }
  }
  if (m.clicked && pointInRect(m.x, m.y, shopActionRect())) { shopAction(); return; }
  if (Input.hit('ArrowUp') || Input.hit('KeyW')) { Game.shopIndex = (Game.shopIndex + n - 1) % n; AudioSys.uiMove(); }
  if (Input.hit('ArrowDown') || Input.hit('KeyS')) { Game.shopIndex = (Game.shopIndex + 1) % n; AudioSys.uiMove(); }
  if (Input.hit('Enter') || Input.hit('Space') || Input.hit('KeyE')) shopAction();
}

function drawShop() {
  const t = Game.time;
  drawBackdrop('gold', t * 6, t);
  ctx.fillStyle = 'rgba(5,6,8,0.5)';
  ctx.fillRect(0, 0, W, H);
  drawVignette(0.8);
  Tex.filmGrain(t, 0.05);
  drawBackButton();
  drawText('LOJA', 140, 38, 28, '#f4e8c4', 'left', UI.pixelFont, 'bold');
  drawText('Visuais para os caçadores. Nenhum altera os atributos de combate.', 140, 60, 10, '#b8c0c8', 'left', UI.pixelFont);
  drawWallet(W - 24, 18);

  for (const r of shopRows()) {
    const skin = SKINS[r.i];
    const owned = saveData.skins.indexOf(skin.id) !== -1;
    const equipped = saveData.skin === skin.id;
    const isSel = r.i === Game.shopIndex;
    drawPanelBox(r.x, r.y, r.w, r.h, { radius: 2, bg: isSel ? 'rgba(46,42,34,0.96)' : 'rgba(24,28,32,0.92)', border: isSel ? '#e8c96a' : '#707880', rivets: false });
    if (equipped) { ctx.save(); ctx.fillStyle='#ffbf3a'; ctx.fillRect(r.x+4,r.y+10,3,r.h-20); ctx.restore(); }

    const cols = skin.colors
      ? [skin.colors.coat, skin.colors.pants, skin.accent]
      : ['#43503a', '#2a2f24', '#c9a227'];
    cols.forEach((col, k) => {
      ctx.save();
      ctx.fillStyle = col;
      ctx.fillRect(r.x + 24 + k * 14, r.y + 24, 10, 10);
      ctx.strokeStyle = '#0d0f12'; ctx.lineWidth = 1;
      ctx.strokeRect(r.x + 24 + k * 14, r.y + 24, 10, 10);
      ctx.restore();
    });
    drawText(skin.name, r.x + 82, r.y + 28, 13, equipped ? '#fff0c8' : '#f2f2ea', 'left', UI.pixelFont, 'bold');
    drawText(skin.desc, r.x + 82, r.y + 46, 9, '#aab0b8', 'left', UI.pixelFont);
    const state = equipped ? 'EQUIPADO' : owned ? 'COMPRADO' : skin.price + ' moedas';
    drawText(state, r.x + r.w - 20, r.y + 31, 9,
      equipped ? '#ffe08a' : owned ? '#9fd36a' : '#ffd27a', 'right', UI.pixelFont, 'bold');
    if (isSel) drawText('>', r.x + 10, r.y + 31, 12, '#ffe08a', 'left', UI.pixelFont, 'bold');
  }

  const p = shopPanel();
  const skin = SKINS[Game.shopIndex];
  const owned = saveData.skins.indexOf(skin.id) !== -1;
  const equipped = saveData.skin === skin.id;
  drawPanelBox(p.x, p.y, p.w, p.h, { radius: 2, bg: 'rgba(24,28,32,0.96)' });

  drawText('VISUAL', p.x + 20, p.y + 28, 10, '#ffd27a', 'left', UI.pixelFont, 'bold');
  drawText(skin.name.toUpperCase(), p.x + 20, p.y + 54, 20, '#f4e8c4', 'left', UI.pixelFont, 'bold');

  const cx = p.x + p.w / 2;
  ctx.save();
  const pg = ctx.createRadialGradient(cx, p.y + 190, 8, cx, p.y + 210, 130);
  pg.addColorStop(0, 'rgba(255,180,80,0.16)');
  pg.addColorStop(0.55, 'rgba(70,90,120,0.10)');
  pg.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = pg;
  ctx.beginPath(); ctx.arc(cx, p.y + 210, 130, 0, 7); ctx.fill();
  ctx.strokeStyle = '#4a5058';
  ctx.lineWidth = 1;
  ctx.beginPath(); ctx.ellipse(cx, p.y + 300, 76, 14, 0, 0, 7); ctx.stroke();
  ctx.restore();
  drawHunterFigure('renato', cx, p.y + 300, 2.75, 1, t, skin.id);

  drawText(skin.desc, p.x + 20, p.y + 318, 11, '#d8dde2', 'left', UI.pixelFont);
  drawText(equipped ? 'Já está em uso no acampamento.' : owned ? 'Comprado. Pronto para equipar.' : 'Preço: ' + skin.price + ' moedas',
    p.x + 20, p.y + 340, 10, equipped ? '#9fd36a' : owned ? '#b8c0c8' : '#ffd27a', 'left', UI.pixelFont, 'bold');

  const btn = shopActionRect();
  const canBuy = owned || (saveData.coins || 0) >= skin.price;
  drawPanelBox(btn.x, btn.y, btn.w, btn.h, { radius: 2, bg: equipped ? '#22301e' : canBuy ? '#3a3320' : '#1a1d20', border: equipped ? '#9fd36a' : canBuy ? '#e8c96a' : '#646a72', rivets: false });
  drawText(equipped ? 'EQUIPADO' : owned ? 'EQUIPAR' : canBuy ? 'COMPRAR' : 'MOEDAS INSUFICIENTES',
    btn.x + btn.w / 2, btn.y + 27, 13, equipped ? '#b7e88a' : canBuy ? '#fff0c8' : '#8a9098',
    'center', UI.pixelFont, 'bold');

  if (Game.shopMsg) {
    drawText(Game.shopMsg.text, W / 2, 516, 10, Game.shopMsg.ok ? '#9fd36a' : '#ff7a6a', 'center', UI.pixelFont, 'bold');
  }
  drawText(Input.touchMode ? 'toque em um visual para comprar ou equipar' : 'SETAS escolher  •  ENTER comprar/equipar  •  ESC voltar',
    W / 2, 532, 10, '#8a9098', 'center', UI.pixelFont);
  drawPointer();
}

/* ---------------- configurações ---------------- */
function settingsRows(list) {
  const rows = [];
  const items = list || settingsItems();
  const w = 520, h = 42, gap = 6, startY = 112;
  for (let i = 0; i < items.length; i++) {
    rows.push({ x: W / 2 - w / 2, y: startY + i * (h + gap), w, h, i });
  }
  return rows;
}
function settingsItems() {
  const items = [
    {
      label: 'Som e efeitos', glyph: 'gear',
      value: saveData.muted ? 'Desligado' : 'Ligado',
      on: !saveData.muted,
      act: () => {
        saveData.muted = !saveData.muted;
        AudioSys.muted = saveData.muted;
        persist();
        if (!saveData.muted) AudioSys.uiSelect();
        else AudioSys.stopSpeech();
        Game.confirmNew = false;
      }
    },
    {
      label: 'Dublagem em português', glyph: 'people',
      value: saveData.tts ? 'Ligada' : 'Desligada',
      on: !!saveData.tts,
      act: () => {
        saveData.tts = !saveData.tts;
        AudioSys.tts = saveData.tts;
        persist();
        if (saveData.tts) AudioSys.say('Dublagem ligada. A mata está te ouvindo.', 'narrator');
        else AudioSys.stopSpeech();
        Game.confirmNew = false;
      }
    },
    {
      label: 'Modo leve (máxima otimização)', glyph: 'gear',
      value: saveData.lowFx === true ? 'Ligado' : saveData.lowFx === false ? 'Desligado' : 'Automático',
      on: saveData.lowFx === true ? true : saveData.lowFx === false ? false : undefined,
      act: () => {
        saveData.lowFx = saveData.lowFx === null ? true : saveData.lowFx === true ? false : null;
        Game.lowFx = computeLowFx();
        Game.lowFxMax = saveData.lowFx === true;
        persist();
        AudioSys.uiSelect();
        Game.confirmNew = false;
      }
    },
    {
      label: 'Chefes', glyph: 'star',
      value: (function () {
        const n = (saveData.corpoSecoDuro ? 1 : 0) + (saveData.coronelQuadrado ? 1 : 0) + (saveData.criaturaJacare ? 1 : 0) + (saveData.bruxaArte ? 1 : 0) + (saveData.bodeArte ? 1 : 0);
        return n > 0 ? n + ' ativo(s)' : 'arte original';
      })(),
      act: () => {
        AudioSys.uiSelect();
        Game.state = 'bosses';
        Game.bossIndex = 0;
        Game.confirmNew = false;
      }
    },
    {
      label: 'Rever a história', glyph: 'play', value: 'Introdução',
      act: () => {
        AudioSys.uiSelect();
        startCutscene('casa', 'mansion', 'A Casa Abandonada', () => enterMenu());
      }
    },
    {
      label: 'Como jogar', glyph: 'help', value: 'Controles e dicas',
      act: () => { AudioSys.uiSelect(); Game.state = 'howto'; }
    }
  ];
  if (gameFinished()) {
    items.push({
      label: 'Créditos', glyph: 'star', value: 'Fim do episódio',
      act: () => { AudioSys.droneStop(); AudioSys.clear(); Game.state = 'credits'; }
    });
  }
  items.push({
    label: Game.confirmNew ? 'Confirmar novo jogo' : 'Novo jogo',
    glyph: 'play',
    value: Game.confirmNew ? 'clique de novo' : 'recomeçar do início',
    danger: !!Game.confirmNew,
    act: () => {
      if (!Game.confirmNew) {
        Game.confirmNew = true;
        AudioSys.uiMove();
      } else {
        Game.confirmNew = false;
        AudioSys.uiSelect();
        newGame();
      }
    }
  });
  return items;
}
function updateSettings() {
  const rows = settingsRows();
  const items = settingsItems();
  Game.settingsIndex = clamp(Game.settingsIndex || 0, 0, items.length - 1);
  const m = Input.mouse;
  if (backActivated()) { AudioSys.uiMove(); enterMenu(); return; }

  const activate = (i) => {
    if (i !== items.length - 1) Game.confirmNew = false;
    AudioSys.uiSelect();
    items[i].act();
  };
  for (const r of rows) {
    if (pointInRect(m.x, m.y, r)) {
      if (Game.settingsIndex !== r.i) { Game.settingsIndex = r.i; AudioSys.uiMove(); }
      if (m.clicked) { activate(r.i); return; }
    }
  }
  if (Input.hit('ArrowUp') || Input.hit('KeyW')) { Game.settingsIndex = (Game.settingsIndex + items.length - 1) % items.length; AudioSys.uiMove(); Game.confirmNew = false; }
  if (Input.hit('ArrowDown') || Input.hit('KeyS')) { Game.settingsIndex = (Game.settingsIndex + 1) % items.length; AudioSys.uiMove(); Game.confirmNew = false; }
  if (Input.hit('Enter') || Input.hit('Space')) activate(Game.settingsIndex);
}

function bossItems() {
  return [
    {
      label: 'Corpo Seco Duro', glyph: 'star',
      value: saveData.corpoSecoDuro ? 'Ligado' : 'Desligado',
      on: !!saveData.corpoSecoDuro,
      act: () => {
        saveData.corpoSecoDuro = !saveData.corpoSecoDuro;
        persist();
        AudioSys.uiSelect();
        Game.confirmNew = false;
      }
    },
    {
      label: 'Coronel Quadrad\u00e3o', glyph: 'star',
      value: saveData.coronelQuadrado ? 'Ligado' : 'Desligado',
      on: !!saveData.coronelQuadrado,
      act: () => {
        saveData.coronelQuadrado = !saveData.coronelQuadrado;
        persist();
        AudioSys.uiSelect();
        Game.confirmNew = false;
      }
    },
    {
      label: 'Criatura Jacar\u00e9', glyph: 'star',
      value: saveData.criaturaJacare ? 'Ligado' : 'Desligado',
      on: !!saveData.criaturaJacare,
      act: () => {
        saveData.criaturaJacare = !saveData.criaturaJacare;
        persist();
        AudioSys.uiSelect();
        Game.confirmNew = false;
      }
    },
    {
      label: 'Bruxa', glyph: 'star',
      value: saveData.bruxaArte ? 'Ligado' : 'Desligado',
      on: !!saveData.bruxaArte,
      act: () => {
        saveData.bruxaArte = !saveData.bruxaArte;
        persist();
        AudioSys.uiSelect();
        Game.confirmNew = false;
      }
    },
    {
      label: 'Cabe\u00e7a de Bode', glyph: 'star',
      value: saveData.bodeArte ? 'Ligado' : 'Desligado',
      on: !!saveData.bodeArte,
      act: () => {
        saveData.bodeArte = !saveData.bodeArte;
        persist();
        AudioSys.uiSelect();
        Game.confirmNew = false;
      }
    },
    {
      label: 'Voltar', glyph: 'play', value: 'Configurações',
      act: () => { AudioSys.uiMove(); Game.state = 'settings'; }
    }
  ];
}

function updateBosses() {
  const items = bossItems();
  const rows = settingsRows(items);
  Game.bossIndex = clamp(Game.bossIndex || 0, 0, items.length - 1);
  const m = Input.mouse;
  if (backActivated()) { AudioSys.uiMove(); Game.state = 'settings'; return; }

  const activate = (i) => { AudioSys.uiSelect(); items[i].act(); };
  for (const r of rows) {
    if (pointInRect(m.x, m.y, r)) {
      if (Game.bossIndex !== r.i) { Game.bossIndex = r.i; AudioSys.uiMove(); }
      if (m.clicked) { activate(r.i); return; }
    }
  }
  if (Input.hit('ArrowUp') || Input.hit('KeyW')) { Game.bossIndex = (Game.bossIndex + items.length - 1) % items.length; AudioSys.uiMove(); }
  if (Input.hit('ArrowDown') || Input.hit('KeyS')) { Game.bossIndex = (Game.bossIndex + 1) % items.length; AudioSys.uiMove(); }
  if (Input.hit('Enter') || Input.hit('Space')) activate(Game.bossIndex);
}

function drawSettingsPage(title, sub, items, index, note) {
  const t = Game.time;
  drawBackdrop('forest', t * 6, t);
  ctx.fillStyle = 'rgba(4,6,10,0.58)';
  ctx.fillRect(0, 0, W, H);
  drawVignette(0.72);
  drawBackButton();
  drawText(title, 140, 38, 28, '#f4e8c4', 'left', UI.pixelFont, 'bold');
  drawText(sub, 140, 60, 10, '#b8c0c8', 'left', UI.pixelFont);

  const rows = settingsRows(items);
  for (const r of rows) {
    const it = items[r.i];
    const sel = r.i === index;
    drawPanelBox(r.x, r.y, r.w, r.h, { radius: 2, bg: sel ? 'rgba(46,42,34,0.96)' : 'rgba(24,28,32,0.92)', border: it.danger ? '#d86a5a' : sel ? '#e8c96a' : '#707880', rivets: false });
    if (sel) { ctx.save(); ctx.fillStyle = it.danger ? '#ff7a6a' : '#ffbf3a'; ctx.fillRect(r.x + 4, r.y + 9, 3, r.h - 18); ctx.restore(); }

    drawMenuGlyph(it.glyph, r.x + 28, r.y + 23, sel);
    drawText(it.label, r.x + 52, r.y + 29, 13, it.danger ? '#ff9a7a' : sel ? '#fff0c8' : '#d2d8de', 'left', UI.pixelFont, 'bold');
    if (it.value) {
      drawText(it.value, r.x + r.w - 20, r.y + 29, 10,
        it.on === true ? '#9fd36a' : it.on === false ? '#d89088' : '#b8c0c8',
        'right', UI.pixelFont, 'bold');
    }
  }

  drawText(Input.touchMode ? 'toque em uma opção para alterar' : 'SETAS escolher  *  ENTER alterar  *  ESC voltar',
    W / 2, 504, 10, '#8a9098', 'center', UI.pixelFont);
  drawText(note, W / 2, 524, 10, '#7c828a', 'center', UI.pixelFont);
  drawPointer();
}

function drawSettings() {
  drawSettingsPage('CONFIGURAÇÕES', 'Som, dublagem, modo leve e os chefes especiais.',
    settingsItems(), Game.settingsIndex, 'As lendas continuam. As escolhas ficam salvas.');
}

function drawBosses() {
  drawSettingsPage('CHEFES', 'Ligado usa a arte nova com animação. Desligado usa a arte original.',
    bossItems(), Game.bossIndex, 'Vale para a próxima luta. As escolhas ficam salvas.');
}

/* ---------------- como jogar ---------------- */
function updateHowto() {
  if (Input.hit('Escape') || Input.hit('Enter') || Input.hit('Space') || Input.mouse.clicked || Input.hit('Backspace')) {
    AudioSys.uiMove();
    enterMenu();
  }
}
function drawHowto() {
  const t = Game.time;
  drawBackdrop('forest', t * 6, t);
  ctx.fillStyle = 'rgba(4,6,10,0.52)';
  ctx.fillRect(0, 0, W, H);
  drawVignette(0.72);
  drawBackButton();
  drawText('COMO JOGAR', W / 2, 80, 30, '#f4e8c4', 'center', UI.pixelFont, 'bold');

  const controls = Input.touchMode ? [
    ['< >', 'Mover'],
    ['PULAR', 'Pular  (segure para pular mais alto)'],
    ['TIRO', 'Atirar  (mira automática no inimigo mais próximo)'],
    ['FACA', 'Faca  (corpo a corpo, deflete projéteis)'],
    ['GRN', 'Granada'],
    ['Q', 'Trocar de personagem resgatado'],
    ['II', 'Pausar / continuar'],
    ['', 'Toque fora dos botões para avancar diálogos']
  ] : [
    ['A / D  ou  < >', 'Mover'],
    ['ESPACO / W / ^', 'Pular  (Guga: pulo duplo)'],
    ['MOUSE', 'Mirar'],
    ['CLIQUE  ou  J', 'Atirar  (munição limitada)'],
    ['K', 'Faca  (corpo a corpo, deflete projéteis)'],
    ['G', 'Granada'],
    ['Q', 'Chamar o poder do ajudante (1x por minuto)'],
    ['ESC', 'Pausar'],
    ['M / T', 'Som  /  Dublagem (pt-BR)']
  ];
  const panel = { x: 110, y: 104, w: 740, h: 372 };
  drawPanelBox(panel.x, panel.y, panel.w, panel.h, { radius: 2, bg: 'rgba(24,28,32,0.94)' });
  let y = 146;
  for (const [k, v] of controls) {
    drawText(k, W / 2 - 40, y, 13, '#ffe08a', 'right', UI.pixelFont, 'bold');
    drawText(v, W / 2 - 16, y, 12, '#d8dde2', 'left', UI.pixelFont);
    y += 27;
  }

  y += 10;
  drawText('Cada fase esconde 3 estrelas e uma arma secreta: AK-47 ou 12 Doze.', W / 2, y, 11, '#b8c0c8', 'center', UI.pixelFont);
  y += 22;
  drawText('Chefes enfurecem com metade da vida. Pule na cabeça deles para ferir sem levar dano.', W / 2, y, 11, '#b8c0c8', 'center', UI.pixelFont);
  y += 22;
  drawText('O T-Rex virou visual secreto da loja. Pedricoph é o único caçador controlável.', W / 2, y, 11, '#b8c0c8', 'center', UI.pixelFont);

  drawText(Input.touchMode ? 'toque para voltar' : 'ENTER / ESC voltar', W / 2, 516, 10, '#8a9098', 'center', UI.pixelFont);
  drawPointer();
}

/* ---------------- cutscenes ---------------- */
function updateCutscene(dt) {
  const c = Game.cutscene;
  if (!c) { enterMenu(); return; }
  c.t = (c.t || 0) + dt;
  const line = c.lines[c.i];
  if (!line) { endCutscene(); return; }

  if (c.spokeI !== c.i) {
    c.spokeI = c.i;
    c.chars = 0;
    c.blipT = 0;
    AudioSys.say(line.t, line.s);
  }

  const full = line.t.length;
  if (c.chars < full) {
    const speed = Input.down('ShiftLeft', 'ShiftRight') ? 150 : 52;
    c.chars = Math.min(full, c.chars + speed * dt);
    c.blipT -= dt;
    if (c.blipT <= 0) {
      c.blipT = 0.055;
      AudioSys.typeBlip();
    }
  }

  if (Input.hit('Escape')) { endCutscene(); return; }

  const advance = Input.hit('Space') || Input.hit('Enter') || Input.hit('KeyE') || Input.mouse.clicked;
  if (advance) {
    if (c.chars < full) {
      c.chars = full;
    } else {
      c.i++;
      c.chars = 0;
      if (c.i >= c.lines.length) endCutscene();
    }
  }
}

function drawOuijaScene(t) {
  /* casa abandonada: uma única janela no fundo, mesa e tabuleiro ouija */
  ctx.save();
  ctx.fillStyle = 'rgba(7,5,9,0.5)';
  ctx.fillRect(0, 22, W, 340);

  /* janela única */
  const wx = W / 2, wy = 112;
  const mg = ctx.createRadialGradient(wx, wy, 8, wx, wy, 150);
  mg.addColorStop(0, 'rgba(150,170,210,0.30)');
  mg.addColorStop(0.55, 'rgba(80,100,150,0.12)');
  mg.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = mg;
  ctx.beginPath(); ctx.arc(wx, wy, 150, 0, 7); ctx.fill();

  ctx.fillStyle = '#0b0d14';
  ctx.fillRect(wx - 74, wy - 84, 148, 168);
  ctx.strokeStyle = '#3a3226';
  ctx.lineWidth = 6;
  ctx.strokeRect(wx - 74, wy - 84, 148, 168);
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(wx, wy - 84); ctx.lineTo(wx, wy + 84);
  ctx.moveTo(wx - 74, wy); ctx.lineTo(wx + 74, wy);
  ctx.stroke();

  /* mesa comprida e cadeiras */
  ctx.fillStyle = '#241a12';
  ctx.fillRect(wx - 250, 276, 500, 22);
  ctx.fillStyle = '#3a2a1a';
  ctx.fillRect(wx - 250, 276, 500, 6);
  ctx.fillStyle = '#1a120c';
  ctx.fillRect(wx - 230, 298, 14, 66);
  ctx.fillRect(wx + 216, 298, 14, 66);

  /* tabuleiro ouija */
  ctx.fillStyle = '#cfc6ae';
  ctx.fillRect(wx - 96, 282, 192, 9);
  ctx.fillStyle = 'rgba(40,30,20,0.75)';
  for (let i = 0; i < 8; i++) ctx.fillRect(wx - 86 + i * 22, 285, 8, 2);
  ctx.fillStyle = '#e8dcc0';
  ctx.beginPath(); ctx.arc(wx + Math.sin(t * 0.9) * 46, 287, 4.2, 0, 7); ctx.fill();

  /* vela acesa no centro */
  const fl = 0.7 + Math.sin(t * 11) * 0.18 + Math.sin(t * 23) * 0.08;
  const vg = ctx.createRadialGradient(wx, 254, 2, wx, 254, 70 * fl);
  vg.addColorStop(0, 'rgba(255,210,120,0.45)');
  vg.addColorStop(1, 'rgba(255,150,50,0)');
  ctx.fillStyle = vg;
  ctx.beginPath(); ctx.arc(wx, 254, 70 * fl, 0, 7); ctx.fill();
  ctx.fillStyle = '#e8dcc0';
  ctx.fillRect(wx - 4, 258, 8, 20);
  ctx.fillStyle = '#ffcf6a';
  ctx.beginPath(); ctx.ellipse(wx, 252, 3.4 * fl, 8 * fl, 0, 0, 7); ctx.fill();
  ctx.restore();
}

function drawCutscene() {
  const c = Game.cutscene;
  if (!c) return;
  const t = Game.time;
  drawBackdrop(c.theme || 'forest', t * 7, t);
  drawVignette(0.85);
  Tex.filmGrain(t, 0.055);
  if (c.key === 'casa') drawOuijaScene(t);

  // barras de cinema
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, W, 22);
  ctx.fillRect(0, H - 22, W, 22);

  if (c.title) {
    drawText(c.title.toUpperCase(), 58, 48, 11, '#ffd27a', 'left', UI.pixelFont, 'bold');
  }

  const line = c.lines[c.i];
  if (!line) return;
  const sp = SPEAKERS[line.s] || SPEAKERS.narrator;
  const hasPortrait = !!sp.char || !!sp.monster;

  // caixa
  drawPanelBox(50, 362, 860, 132, { radius: 2, bg: 'rgba(24,28,32,0.96)', border: line.s === 'narr' ? '#8a9098' : '#e8c96a' });

  const tx = hasPortrait ? 186 : 92;
  const tw = hasPortrait ? 700 : 776;

  if (hasPortrait) {
    drawPortrait(line.s, 116, 428, 42, t);
  }

  if (sp.name) {
    const name = sp.name.toUpperCase();
    const nw = Math.max(140, name.length * 10 + 34);
    drawPanelBox(76, 344, nw, 26, { radius: 2, bg: 'rgba(24,28,32,0.98)', border: sp.color || '#e8c96a', rivets: false });
    drawText(name, 90, 362, 12, sp.color || '#ffe08a', 'left', UI.pixelFont, 'bold');
  }

  const maxChars = Math.floor(c.chars);
  const lines = wrapText(line.t, tw, '13px ' + UI.pixelFont);
  let remaining = maxChars;
  let ly = 410;
  for (const ln of lines) {
    const visible = ln.slice(0, Math.max(0, remaining));
    if (remaining > 0) drawText(visible, tx, ly, 13, sp.narrator ? '#d8dde2' : '#f2f2ea', 'left', UI.pixelFont);
    remaining -= ln.length + 1;
    ly += 24;
    if (remaining <= 0 && maxChars < line.t.length) break;
  }
  const done = c.chars >= line.t.length;
  if (done) {
    const a = 0.5 + 0.5 * Math.sin(t * 5);
    drawText(Input.touchMode ? 'TOQUE >' : 'ESPACO >', 882, 486, 11, 'rgba(255,224,138,' + a + ')', 'right', UI.pixelFont, 'bold');
  }
  if (!Input.touchMode) drawText('ESC pular', 890, 40, 10, '#8a9098', 'right', UI.pixelFont);

  drawPointer();
}

function drawPortrait(speaker, x, y, r, t) {
  const sp = SPEAKERS[speaker] || SPEAKERS.narrator;
  const ch = sp.char ? CHARACTERS[sp.char] : null;
  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, 7);
  ctx.clip();
  const g = ctx.createRadialGradient(x, y - r * 0.3, 2, x, y, r);
  g.addColorStop(0, '#1c1c18');
  g.addColorStop(1, '#06070a');
  ctx.fillStyle = g;
  ctx.fillRect(x - r, y - r, r * 2, r * 2);

  if (ch) {
    ctx.fillStyle = ch.coat;
    ctx.beginPath(); ctx.ellipse(x, y + r * 0.8, r * 0.82, r * 0.6, 0, 0, 7); ctx.fill();
    if (sp.char === 'trex') {
      /* cabeça de T-Rex */
      ctx.fillStyle = ch.color;
      ctx.beginPath(); ctx.ellipse(x + r * 0.18, y + r * 0.12, r * 0.66, r * 0.5, 0, 0, 7); ctx.fill();
      ctx.beginPath(); ctx.ellipse(x + r * 0.62, y + r * 0.28, r * 0.42, r * 0.3, 0, 0, 7); ctx.fill();
      ctx.fillStyle = '#2c1e12';
      ctx.fillRect(x + r * 0.34, y + r * 0.38, r * 0.6, r * 0.1);
      ctx.fillStyle = '#f0e6c8';
      for (let i = 0; i < 3; i++) {
        const tx = x + r * (0.4 + i * 0.18);
        ctx.beginPath();
        ctx.moveTo(tx, y + r * 0.38);
        ctx.lineTo(tx + r * 0.05, y + r * 0.5);
        ctx.lineTo(tx + r * 0.1, y + r * 0.38);
        ctx.closePath(); ctx.fill();
      }
      ctx.fillStyle = '#1a120a';
      ctx.beginPath(); ctx.arc(x + r * 0.1, y - r * 0.05, r * 0.08, 0, 7); ctx.fill();
      ctx.fillStyle = ch.coat;
      for (let i = 0; i < 3; i++) {
        ctx.beginPath();
        ctx.moveTo(x - r * 0.3 + i * r * 0.18, y - r * 0.28);
        ctx.lineTo(x - r * 0.22 + i * r * 0.18, y - r * 0.5);
        ctx.lineTo(x - r * 0.14 + i * r * 0.18, y - r * 0.28);
        ctx.closePath(); ctx.fill();
      }
    } else {
      ctx.fillStyle = ch.skin;
      ctx.beginPath(); ctx.arc(x, y + 2, r * 0.44, 0, 7); ctx.fill();
      ctx.fillStyle = ch.hair;
      ctx.beginPath(); ctx.arc(x, y - 3, r * 0.46, Math.PI, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#16130d';
      ctx.fillRect(x - 8, y + 1, 3, 3);
      ctx.fillRect(x + 5, y + 1, 3, 3);
      if (speaker === 'leo') {
        ctx.fillStyle = ch.color;
        ctx.fillRect(x - 16, y - r * 0.55, 32, 5);
      }
    }
  } else {
    ctx.fillStyle = '#0a0910';
    ctx.beginPath(); ctx.arc(x, y + r * 0.55, r * 0.95, Math.PI, Math.PI * 2); ctx.fill();
    const eg = ctx.createRadialGradient(x, y, 1, x, y, r * 0.8);
    eg.addColorStop(0, sp.color);
    eg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.globalAlpha = 0.35 + 0.15 * Math.sin(t * 3);
    ctx.fillStyle = eg;
    ctx.beginPath(); ctx.arc(x, y, r * 0.8, 0, 7); ctx.fill();
    ctx.globalAlpha = 1;
    ctx.fillStyle = sp.color;
    ctx.beginPath(); ctx.arc(x - 7, y - 1, 3.4, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.arc(x + 7, y - 1, 3.4, 0, 7); ctx.fill();
  }
  ctx.restore();

  ctx.save();
  ctx.strokeStyle = sp.color;
  ctx.globalAlpha = 0.65;
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.stroke();
  ctx.restore();
}

/* ---------------- HUD ---------------- */
function drawHUD() {
  const p = Game.player;
  if (!p) return;
  const s = charStats(p.charId);

  // painel do personagem
  ctx.save();
  ctx.fillStyle = 'rgba(6,8,10,0.5)';
  roundRect(14, 12, 316, 72, 10);
  ctx.fill();
  ctx.strokeStyle = 'rgba(232,201,106,0.16)';
  ctx.lineWidth = 1;
  roundRect(14, 12, 316, 72, 10);
  ctx.stroke();
  ctx.restore();

  // retrato
  ctx.save();
  ctx.beginPath(); ctx.arc(48, 48, 22, 0, 7); ctx.clip();
  ctx.fillStyle = '#11130f'; ctx.fillRect(26, 26, 44, 44);
  if (p.charId === 'trex' || (currentSkin() && currentSkin().figure === 'trex')) {
    ctx.fillStyle = s.color;
    ctx.beginPath(); ctx.ellipse(48, 52, 16, 12, 0, 0, 7); ctx.fill();
    ctx.fillStyle = '#2c1e12'; ctx.fillRect(50, 46, 12, 3);
    ctx.fillStyle = '#f0e6c8'; ctx.fillRect(53, 46, 2, 3); ctx.fillRect(58, 46, 2, 3);
    ctx.fillStyle = '#1a120a'; ctx.beginPath(); ctx.arc(44, 44, 2.2, 0, 7); ctx.fill();
  } else {
    ctx.fillStyle = s.coat;
    ctx.beginPath(); ctx.ellipse(48, 66, 18, 14, 0, 0, 7); ctx.fill();
    ctx.fillStyle = s.skin;
    ctx.beginPath(); ctx.arc(48, 44, 12, 0, 7); ctx.fill();
    ctx.fillStyle = s.hair;
    ctx.beginPath(); ctx.arc(48, 42, 12.5, Math.PI, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#16130d';
    ctx.fillRect(43, 44, 3, 3);
    ctx.fillRect(51, 44, 3, 3);
  }
  ctx.restore();
  ctx.save();
  ctx.strokeStyle = s.color; ctx.globalAlpha = 0.7; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(48, 48, 22, 0, 7); ctx.stroke();
  ctx.restore();

  drawText(s.name.toUpperCase(), 78, 34, 12, s.color, 'left', UI.uiFont, 'bold');
  drawText('VIDA', 78, 50, 9, 'rgba(180,172,156,0.6)', 'left', UI.uiFont, 'bold');

  // barra de vida
  const ratio = clamp(p.hp / s.hp, 0, 1);
  const hpPct = Math.round(ratio * 100);
  ctx.save();
  ctx.fillStyle = 'rgba(0,0,0,0.5)';
  roundRect(106, 42, 190, 10, 4); ctx.fill();
  const hg = ctx.createLinearGradient(106, 0, 296, 0);
  if (ratio > 0.5) { hg.addColorStop(0, '#6fae4a'); hg.addColorStop(1, '#a8d86a'); }
  else if (ratio > 0.25) { hg.addColorStop(0, '#c8a23a'); hg.addColorStop(1, '#e8ce5a'); }
  else { hg.addColorStop(0, '#a83226'); hg.addColorStop(1, '#e05a3a'); }
  ctx.fillStyle = hg;
  roundRect(106, 42, 190 * ratio, 10, 4); ctx.fill();
  ctx.restore();
  drawText(Math.ceil(p.hp) + ' / ' + s.hp + ' (' + hpPct + '%)', 300, 51, 9.5, 'rgba(220,212,196,0.75)', 'right', UI.uiFont, 'bold');

  const ammoPct = s.ammo > 0 ? Math.round(clamp(p.ammo / s.ammo, 0, 1) * 100) : 0;
  drawText('MUN ' + p.ammo + '/' + s.ammo + ' (' + ammoPct + '%)', 78, 72, 11.5, p.ammo > 0 ? 'rgba(232,216,170,0.9)' : '#e05a4a', 'left', UI.uiFont, 'bold');
  drawText('GRN ' + p.grenades, 232, 72, 11.5, p.grenades > 0 ? 'rgba(190,220,140,0.9)' : 'rgba(150,150,130,0.4)', 'left', UI.uiFont, 'bold');

  /* ajudante escolhido: botão com o rosto + recarga de 1 minuto */
  const hId = Game.helper;
  const hInfo = helperInfo(hId);
  const cd = Math.max(0, Game.helperCd || 0);
  ctx.save();
  ctx.fillStyle = 'rgba(6,8,10,0.5)';
  roundRect(14, 94, 252, 42, 10); ctx.fill();
  ctx.strokeStyle = 'rgba(232,201,106,0.14)';
  ctx.lineWidth = 1;
  roundRect(14, 94, 252, 42, 10); ctx.stroke();
  ctx.restore();
  if (hId) {
    drawPortrait(hId, 38, 115, 16, Game.time);
    ctx.save();
    ctx.lineWidth = 3;
    ctx.strokeStyle = cd > 0 ? 'rgba(255,154,106,0.85)' : 'rgba(159,215,255,0.9)';
    ctx.beginPath();
    ctx.arc(38, 115, 19, -Math.PI / 2, -Math.PI / 2 + (1 - cd / 60) * Math.PI * 2);
    ctx.stroke();
    ctx.restore();
    drawText(hInfo.name.toUpperCase(), 62, 109, 10, '#e8d8ae', 'left', UI.uiFont, 'bold');
    drawText(cd > 0 ? 'RECARGA ' + Math.ceil(cd) + 's' : '[Q] ' + hInfo.power.toUpperCase(),
      62, 124, 9, cd > 0 ? '#ff9a6a' : '#9fd7ff', 'left', UI.uiFont, 'bold');
  } else {
    drawText('SEM AJUDANTE', 62, 109, 10, '#8a9098', 'left', UI.uiFont, 'bold');
    drawText('[Q] escolha antes da fase', 62, 124, 9, '#8a9098', 'left', UI.uiFont);
  }

  // estrelas
  ctx.save();
  ctx.fillStyle = '#ffe07a';
  ctx.globalAlpha = 0.9;
  drawStarShape(W - 150, 34, 9);
  ctx.fill();
  ctx.restore();
  const got = Game.stars ? Game.stars.filter(st => st.taken).length : 0;
  drawText(got + '/3', W - 132, 39, 14, 'rgba(232,216,170,0.9)', 'left', UI.uiFont, 'bold');
  drawText('ESTRELAS', W - 92, 39, 9, 'rgba(180,172,156,0.5)', 'left', UI.uiFont, 'bold');

  ctx.save();
  ctx.fillStyle = '#ffd75a';
  ctx.globalAlpha = 0.92;
  drawCoinShape(W - 150, 66, 8);
  ctx.restore();
  drawText(String(saveData.coins || 0), W - 132, 70, 13, 'rgba(255,224,122,0.92)', 'left', UI.uiFont, 'bold');
  drawText('MOEDAS', W - 92, 70, 9, 'rgba(180,172,156,0.5)', 'left', UI.uiFont, 'bold');

  if (Game.levelDef) {
    drawText(Game.levelDef.name.toUpperCase(), W - 24, 92, 11, 'rgba(200,192,176,0.45)', 'right', UI.uiFont, 'bold');
    if (Game.stageGates && Game.stageGates.length) {
      const et = 'ETAPA ' + Math.min(stageCount(), Game.stageIndex + 1) + '/' + stageCount();
      drawText(et, W - 24, 106, 9, 'rgba(255,215,120,0.55)', 'right', UI.uiFont, 'bold');
    }
  }

  // barra do chefe
  const b = Game.boss;
  if (b && !b.dead && b.intro <= 0.6) {
    const bw = 460, bx = W / 2 - bw / 2, by = 26;
    drawText(b.name.toUpperCase(), W / 2, 22, 13, b.enraged ? '#ff8a5a' : '#e8c96a', 'center', UI.uiFont, 'bold');
    ctx.save();
    ctx.fillStyle = 'rgba(0,0,0,0.6)';
    roundRect(bx, by, bw, 12, 4); ctx.fill();
    const r = clamp(b.hp / b.maxHp, 0, 1);
    const bg = ctx.createLinearGradient(bx, 0, bx + bw, 0);
    bg.addColorStop(0, b.enraged ? '#ff5a2a' : '#a82a1e');
    bg.addColorStop(1, b.enraged ? '#ffb03a' : '#e05a3a');
    ctx.fillStyle = bg;
    roundRect(bx, by, bw * r, 12, 4); ctx.fill();
    ctx.strokeStyle = 'rgba(232,201,106,0.35)';
    ctx.lineWidth = 1;
    roundRect(bx, by, bw, 12, 4); ctx.stroke();
    ctx.restore();
  }

  // banner
  drawBanner();

  if (Game.hintT > 0) {
    ctx.save();
    ctx.globalAlpha = clamp(Game.hintT, 0, 1) * 0.92;
    ctx.fillStyle = 'rgba(4,6,8,0.55)';
    roundRect(W / 2 - 360, H - 52, 720, 30, 8);
    ctx.fill();
    drawText(Input.touchMode
      ? '◀ ▶ mover  •  PULAR  •  TIRO  •  FACA  •  GRN  •  AJUDANTE  •  II pausar'
      : 'A/D mover  •  ESPAÇO pular  •  MOUSE mirar  •  CLIQUE/J atirar  •  K faca  •  G granada  •  Q ajudante',
      W / 2, H - 32, 11.5, 'rgba(225,218,200,0.85)', 'center', UI.uiFont);
    ctx.restore();
  }
}

function drawBanner() {
  const bn = Game.banner;
  if (!bn) return;
  const age = bn.age || 0;
  const a = clamp(age / 0.25, 0, 1) * clamp(bn.t / 0.55, 0, 1);
  if (a <= 0) return;
  ctx.save();
  ctx.globalAlpha = a;
  const g = ctx.createLinearGradient(0, 0, W, 0);
  g.addColorStop(0, 'rgba(0,0,0,0)');
  g.addColorStop(0.5, 'rgba(0,0,0,0.55)');
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 126, W, 62);
  drawText(bn.title.toUpperCase(), W / 2, 155, bn.danger ? 26 : 22, bn.danger ? '#ff9a5a' : '#ead9a4', 'center', UI.serif, 'bold');
  if (bn.sub) drawText(bn.sub, W / 2, 176, 12, 'rgba(220,210,190,0.75)', 'center', UI.uiFont);
  ctx.restore();
}

function updateBanner(dt) {
  if (!Game.banner) return;
  Game.banner.age = (Game.banner.age || 0) + dt;
  Game.banner.t -= dt;
  if (Game.banner.t <= 0) Game.banner = null;
}

/* ---------------- pausa ---------------- */
function pauseActions() {
  return [
    { label: 'CONTINUAR', act: () => { Game.state = 'play'; AudioSys.uiSelect(); } },
    { label: 'REINICIAR FASE', act: () => { AudioSys.uiSelect(); restartLevel(); } },
    { label: 'VOLTAR AO MENU', act: () => { AudioSys.uiMove(); enterMenu(); } }
  ];
}
function pauseLayout() {
  const acts = pauseActions();
  const w = 320, h = 48, gap = 12;
  const startY = H / 2 - 44;
  return { acts, rects: acts.map((a, i) => ({ x: W / 2 - w / 2, y: startY + i * (h + gap), w, h })) };
}
function updatePaused() {
  if (Input.hit('Escape') || Input.hit('Enter')) { Game.state = 'play'; return; }
  if (Input.hit('KeyR')) { startLevel(Game.levelIndex); return; }
  if (Input.hit('KeyM')) { enterMenu(); return; }
  if (Input.mouse.clicked) {
    const layout = pauseLayout();
    for (let i = 0; i < layout.rects.length; i++) {
      if (pointInRect(Input.mouse.x, Input.mouse.y, layout.rects[i])) {
        layout.acts[i].act();
        return;
      }
    }
    // clique/toque fora dos botões também continua (conveniência)
    Game.state = 'play';
  }
}

function drawDead() {
  ctx.fillStyle = 'rgba(20,4,4,0.58)';
  ctx.fillRect(0, 0, W, H);
  drawPanelBox(W / 2 - 250, H / 2 - 110, 500, 220, { radius: 2, bg: 'rgba(34,20,20,0.96)', border: '#c46a5a' });
  drawText('VOCÊ CAIU', W / 2, H / 2 - 40, 38, '#ff7a6a', 'center', UI.pixelFont, 'bold');
  drawText('Mas a floresta ainda precisa de você.', W / 2, H / 2 + 2, 13, '#e9e2d0', 'center', UI.pixelFont);
  if (Input.touchMode) {
    const bw = 260, bh = 44, bx = W / 2 - bw / 2;
    const opts = [{ y: H / 2 + 24, label: 'RECOMEÇAR FASE', a: 'restart' }, { y: H / 2 + 74, label: 'ACAMPAMENTO', a: 'menu' }];
    for (const b of opts) {
      drawPanelBox(bx, b.y, bw, bh, { radius: 2, bg: 'rgba(46,30,30,0.96)', border: '#a87068', rivets: false });
      drawText(b.label, W / 2, b.y + 28, 13, '#f2f2ea', 'center', UI.pixelFont, 'bold');
    }
  } else {
    drawText('ENTER  recomeçar fase     M  menu', W / 2, H / 2 + 52, 12, '#d8dde2', 'center', UI.pixelFont);
  }
  drawPointer();
}

function drawUnlock() {
  const u = Game.unlock; if (!u) return;
  const t = Game.time;
  drawBackdrop('forest', t * 4, t);
  ctx.fillStyle = 'rgba(0,0,0,0.45)'; ctx.fillRect(0,0,W,H);
  drawVignette(0.7);
  Tex.filmGrain(t, 0.05);

  const pop = Math.min(1, u.t * 2.4);
  const ch = CHARACTERS[u.id];
  ctx.save();
  ctx.globalAlpha = pop;
  drawPanelBox(W/2 - 250, 72, 500, 390, { radius: 2, bg: 'rgba(24,28,32,0.96)' });
  drawText(u.trex ? 'VISUAL SECRETO!' : 'RESGATADO!', W / 2, 126, 34, '#ffe08a', 'center', UI.pixelFont, 'bold');

  // retrato grande
  drawPortrait(u.id, W / 2, 230, 74, t);

  drawText(ch.name.toUpperCase(), W / 2, 338, 28, '#f4e8c4', 'center', UI.pixelFont, 'bold');
  drawText(ch.desc, W / 2, 366, 13, '#d8dde2', 'center', UI.pixelFont);
  if (u.trex) {
    drawText('A lenda agora é um visual da loja.', W / 2, 392, 12, '#9fd36a', 'center', UI.pixelFont, 'bold');
  } else {
    drawText('Novo ajudante disponível! Escolha na próxima fase.', W / 2, 392, 12, '#9fd36a', 'center', UI.pixelFont, 'bold');
  }
  const a = 0.45 + 0.55 * Math.sin(t * 5);
  drawText(Input.touchMode ? 'TOQUE para continuar' : 'ENTER para continuar', W / 2, 432, 12, 'rgba(255,224,138,' + a + ')', 'center', UI.pixelFont, 'bold');
  ctx.restore();
  drawPointer();
}

function drawHunterTree(cx, baseY, t) {
  ctx.save();
  /* aura */
  const gl = ctx.createRadialGradient(cx, baseY - 84, 8, cx, baseY - 70, 140);
  gl.addColorStop(0, 'rgba(255,214,120,0.18)');
  gl.addColorStop(1, 'rgba(255,180,60,0)');
  ctx.fillStyle = gl;
  ctx.beginPath(); ctx.arc(cx, baseY - 70, 140, 0, 7); ctx.fill();
  /* tronco e raizes */
  ctx.strokeStyle = '#2a1c10';
  ctx.lineCap = 'round';
  ctx.lineWidth = 13;
  ctx.beginPath();
  ctx.moveTo(cx, baseY);
  ctx.quadraticCurveTo(cx - 4, baseY - 30, cx - 2, baseY - 68);
  ctx.stroke();
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(cx - 2, baseY - 62);
  ctx.lineTo(cx - 32, baseY - 92);
  ctx.moveTo(cx - 2, baseY - 62);
  ctx.lineTo(cx + 30, baseY - 94);
  ctx.moveTo(cx - 2, baseY - 74);
  ctx.lineTo(cx - 44, baseY - 118);
  ctx.moveTo(cx - 2, baseY - 74);
  ctx.lineTo(cx + 46, baseY - 120);
  ctx.stroke();
  /* raizes no chão */
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(cx, baseY);
  ctx.lineTo(cx - 26, baseY + 8);
  ctx.moveTo(cx, baseY);
  ctx.lineTo(cx + 28, baseY + 8);
  ctx.stroke();
  /* copa */
  const canopy = [
    [0, -132, 58], [-48, -112, 44], [48, -112, 44],
    [-26, -166, 40], [28, -164, 40], [0, -190, 32]
  ];
  for (let i = 0; i < canopy.length; i++) {
    const c = canopy[i];
    ctx.fillStyle = i % 2 ? '#223a20' : '#2b4826';
    ctx.beginPath(); ctx.arc(cx + c[0], baseY + c[1], c[2], 0, 7); ctx.fill();
  }
  /* oito marcas de mão brilhando na copa */
  for (let i = 0; i < 8; i++) {
    const a = -Math.PI * 0.92 + (i / 7) * Math.PI * 0.84;
    const hx = cx + Math.cos(a) * 86;
    const hy = baseY - 116 + Math.sin(a) * 58;
    const pulse = 0.5 + 0.5 * Math.sin(t * 2.6 + i * 1.3);
    ctx.fillStyle = 'rgba(255,224,138,' + (0.35 + pulse * 0.45) + ')';
    ctx.beginPath(); ctx.arc(hx, hy, 2.4, 0, 7); ctx.fill();
    ctx.globalAlpha = 0.18 + pulse * 0.2;
    ctx.beginPath(); ctx.arc(hx, hy, 7, 0, 7); ctx.fill();
    ctx.globalAlpha = 1;
  }
  ctx.restore();
}

function drawCredits() {
  const t = Game.time;
  drawBackdrop('forest', t * 5, t);
  ctx.fillStyle = 'rgba(4,6,10,0.58)';
  ctx.fillRect(0, 0, W, H);
  drawVignette(0.72);
  drawBackButton();

  drawPanelBox(W / 2 - 340, 84, 680, 404, { radius: 2, bg: 'rgba(24,28,32,0.96)' });
  drawText('FIM DO EPISÓDIO', W / 2, 126, 32, '#f4e8c4', 'center', UI.pixelFont, 'bold');
  drawText('"As lendas continuam."', W / 2, 156, 13, '#ffd27a', 'center', UI.pixelFont);

  drawHunterTree(W / 2, 352, t);

  drawText('A ÁRVORE DOS CAÇADORES', W / 2, 378, 10, 'rgba(255,224,138,0.78)', 'center', UI.uiFont, 'bold');
  drawText('Pedricoph  •  Guga  •  Samuelzera  •  Moonskull', W / 2, 402, 11, '#d8dde2', 'center', UI.uiFont, 'bold');
  drawText('Miguel  •  Emanuel  •  Boto BC  •  William', W / 2, 420, 11, '#d8dde2', 'center', UI.uiFont, 'bold');
  drawText('Estrelas coletadas: ' + totalStars() + ' / 27', W / 2, 448, 11, '#ffe08a', 'center', UI.uiFont, 'bold');
  drawText(Input.touchMode ? 'TOQUE para voltar ao menu' : 'ENTER voltar ao menu', W / 2, 470, 10, '#8a9098', 'center', UI.uiFont);
  drawPointer();
}
/* ---------------- controles de toque ---------------- */
function drawTouchControls() {
  if (!Input.touchMode || Game.state !== 'play') return;
  ctx.save();
  for (const b of Input.touchButtons) {
    const held = !!Input.touchHeld[b.id];
    ctx.globalAlpha = held ? 0.85 : 0.5;
    ctx.fillStyle = held ? 'rgba(232,201,106,0.5)' : 'rgba(6,9,12,0.62)';
    ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, 7); ctx.fill();
    ctx.globalAlpha = held ? 1 : 0.65;
    ctx.strokeStyle = held ? '#ffe9a8' : 'rgba(232,201,106,0.75)';
    ctx.lineWidth = held ? 2.4 : 1.4;
    ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, 7); ctx.stroke();
    if (b.id === 'helper' && Game.helper) {
      drawPortrait(Game.helper, b.x, b.y, b.r - 7, Game.time);
      const cd = Math.max(0, Game.helperCd || 0);
      if (cd > 0) {
        ctx.strokeStyle = 'rgba(255,154,106,0.9)';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(b.x, b.y, b.r - 2, -Math.PI / 2, -Math.PI / 2 + (1 - cd / 60) * Math.PI * 2);
        ctx.stroke();
      }
      continue;
    }
    const size = b.label.length > 3 ? 10 : (b.label.length > 1 ? 11 : 14);
    drawText(b.label, b.x, b.y + size * 0.35, size, '#f4e8c4', 'center', UI.uiFont, 'bold', held ? 1 : 0.9);
  }
  ctx.restore();
}

function drawPaused() {
  ctx.fillStyle = 'rgba(0,0,0,0.56)';
  ctx.fillRect(0, 0, W, H);
  const layout = pauseLayout();
  drawPanelBox(W / 2 - 250, H / 2 - 160, 500, 355, { radius: 2, bg: 'rgba(24,28,32,0.97)' });
  drawText('PAUSADO', W / 2, H / 2 - 110, 34, '#f4e8c4', 'center', UI.pixelFont, 'bold');
  drawText('A mata espera. Respire e escolha.', W / 2, H / 2 - 82, 11, '#9aa2aa', 'center', UI.pixelFont);

  const m = Input.mouse;
  layout.rects.forEach((r, i) => {
    const hover = pointInRect(m.x, m.y, r);
    drawPanelBox(r.x, r.y, r.w, r.h, {
      radius: 2,
      bg: hover ? 'rgba(56,50,38,0.98)' : 'rgba(38,42,48,0.96)',
      border: hover ? '#e8c96a' : '#8a9098',
      rivets: false
    });
    if (hover) {
      ctx.save();
      ctx.fillStyle = '#ffbf3a';
      ctx.fillRect(r.x + 5, r.y + 10, 3, r.h - 20);
      ctx.restore();
    }
    drawText(layout.acts[i].label, r.x + r.w / 2, r.y + 30, 13,
      hover ? '#fff0c8' : '#f2f2ea', 'center', UI.pixelFont, 'bold');
  });
  drawText(Input.touchMode ? 'Toque em uma opção' : 'ENTER continuar  *  R reiniciar  *  M menu',
    W / 2, H / 2 + 158, 10, '#aab0b8', 'center', UI.pixelFont);
  drawPointer();
}

function updateDead() {
  Game.deadT = (Game.deadT || 0) + (1/60);
  if (Input.hit('Enter') || Input.hit('Space') || Input.hit('KeyR')) { restartLevel(); return; }
  if (Input.hit('Escape') || Input.hit('KeyM')) { enterMenu(); return; }
  if (Input.touchMode && Input.mouse.clicked) {
    const bw = 260, bh = 44, bx = W / 2 - bw / 2;
    const opts = [{ y: H / 2 + 24, a: 'restart' }, { y: H / 2 + 74, a: 'menu' }];
    for (const b of opts) {
      if (pointInRect(Input.mouse.x, Input.mouse.y, { x: bx, y: b.y, w: bw, h: bh })) {
        if (b.a === 'restart') restartLevel(); else enterMenu();
        return;
      }
    }
  }
}

function updateUnlock() {
  const u = Game.unlock; if (!u) { enterMenu(); return; }
  u.t = (u.t || 0) + (1/60);
  if (Input.hit('Enter') || Input.hit('Space') || Input.hit('Escape') || (Input.touchMode && Input.mouse.clicked)) {
    const next = u.next;
    Game.unlock = null;
    Game.unlockChar = null;
    Game.unlockNext = null;
    if (next) next(); else enterMenu();
  }
}

function updateCredits() {
  if (Input.hit('Enter') || Input.hit('Space') || Input.hit('Escape') || (Input.touchMode && Input.mouse.clicked)) {
    AudioSys.uiSelect();
    enterMenu();
  }
}
