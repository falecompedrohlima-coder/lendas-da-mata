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
  if (charId === 'trex') drawTRex(dummy, s);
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
    if (isRescued('leo')) drawHunterFigure('leo', 610, 414, 1.45, 1, t);
    if (isRescued('roma')) drawHunterFigure('roma', 760, 412, 1.5, -1, t);
  }

  drawCampfire(690, 438, t);

  if (show) {
    if (isRescued('renan')) drawHunterFigure('renan', 890, 454, 1.6, -1, t);
    if (isRescued('tiagao')) drawHunterFigure('tiagao', 822, 476, 1.9, -1, t);
    drawHunterFigure('renato', 562, 474, 1.85, 1, t);

    /* luz quente da fogueira sobre os caçadores e o chão */
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const lg = ctx.createRadialGradient(690, 410, 10, 690, 430, 290);
    lg.addColorStop(0, 'rgba(255,190,90,0.18)');
    lg.addColorStop(0.35, 'rgba(255,120,40,0.10)');
    lg.addColorStop(1, 'rgba(255,80,20,0)');
    ctx.fillStyle = lg;
    ctx.beginPath(); ctx.arc(690, 420, 290, 0, 7); ctx.fill();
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
    label: 'Caçadores', glyph: 'people', hint: totalRescued() + '/5 resgatados',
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
  drawText('v1.3', W - 14, H - 10, 9, 'rgba(220,210,180,0.32)', 'right');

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

/* ---------------- lendas: seleção de fases ---------------- */
function lendasRows() {
  const rows = [];
  const h = 46, gap = 4, startY = 88, w = 482, x = 30;
  for (let i = 0; i < LEVELS.length; i++) {
    rows.push({ x, y: startY + i * (h + gap), w, h, i });
  }
  return rows;
}
function lendasPanel() { return { x: 526, y: 80, w: 404, h: 420 }; }
function lendasPlayRect() {
  const p = lendasPanel();
  return { x: p.x + 16, y: p.y + 366, w: p.w - 32, h: 44 };
}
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
  const rows = lendasRows();
  const n = LEVELS.length;
  Game.chapterIndex = clamp(Game.chapterIndex || 0, 0, n - 1);
  const unlockedMax = Math.min(saveData.chapter, n - 1);
  const m = Input.mouse;

  if (backActivated()) { AudioSys.uiMove(); enterMenu(); return; }

  for (const r of rows) {
    if (pointInRect(m.x, m.y, r)) {
      if (Game.chapterIndex !== r.i) { Game.chapterIndex = r.i; AudioSys.uiMove(); }
      if (m.clicked) { AudioSys.uiMove(); return; }
    }
  }
  if (Input.hit('ArrowUp') || Input.hit('KeyW')) { Game.chapterIndex = (Game.chapterIndex + n - 1) % n; AudioSys.uiMove(); }
  if (Input.hit('ArrowDown') || Input.hit('KeyS')) { Game.chapterIndex = (Game.chapterIndex + 1) % n; AudioSys.uiMove(); }

  const start = () => {
    if (Game.chapterIndex <= unlockedMax) { AudioSys.uiSelect(); startChapter(Game.chapterIndex); }
    else AudioSys.empty();
  };
  if (m.clicked && pointInRect(m.x, m.y, lendasPlayRect())) { start(); return; }
  if (Input.hit('Enter') || Input.hit('Space') || Input.hit('KeyE')) start();
}

function drawLendas() {
  const t = Game.time;
  drawBackdrop('witch', t * 6, t);
  drawVignette(0.8);
  Tex.filmGrain(t, 0.05);
  drawBackButton();
  drawText('LENDAS', 140, 38, 28, '#f4e8c4', 'left', UI.pixelFont, 'bold');
  drawText('Escolha um episódio. Cada criatura guarda sua própria história.', 140, 58, 11, 'rgba(190,180,160,0.55)', 'left');
  drawWallet(W - 24, 18);

  const rows = lendasRows();
  const unlockedMax = Math.min(saveData.chapter, LEVELS.length - 1);
  const sel = clamp((Number(Game.chapterIndex) || 0), 0, LEVELS.length - 1);
  Game.chapterIndex = sel;
  for (const r of rows) {
    const lvl = LEVELS[r.i];
    const locked = r.i > unlockedMax;
    const isSel = r.i === sel;
    const done = r.i < saveData.chapter;
    drawPanelBox(r.x, r.y, r.w, r.h, {
      radius: 2,
      bg: isSel ? 'rgba(46,42,34,0.96)' : 'rgba(24,28,32,0.92)',
      border: isSel ? '#e8c96a' : '#707880',
      rivets: false
    });
    if (isSel) {
      ctx.save();
      ctx.fillStyle = '#ffbf3a';
      ctx.fillRect(r.x + 4, r.y + 8, 3, r.h - 16);
      ctx.restore();
    }

    const num = (r.i + 1 < 10 ? '0' : '') + (r.i + 1);
    drawText(num, r.x + 24, r.y + 30, 20, locked ? '#6a6f76' : '#ffd27a', 'left', UI.pixelFont, 'bold');
    drawText(locked ? '???  -  LENDA OCULTA' : lvl.name.toUpperCase(), r.x + 66, r.y + 27, 14, locked ? '#8a9098' : '#f2f2ea', 'left', UI.pixelFont, 'bold');
    if (!locked) {
      drawText(lvl.objective, r.x + 66, r.y + 46, 10, '#aab0b8', 'left', UI.pixelFont);
      drawStarsMask(saveData.stars[lvl.id] || 0, r.x + r.w - 106, r.y + 25, 8);
      drawText(done ? 'CONCLUÍDO' : 'DISPONÍVEL', r.x + r.w - 22, r.y + 50, 9, done ? '#9fd36a' : '#ffe08a', 'right', UI.pixelFont, 'bold');
    } else {
      drawText('Termine o episódio anterior para revelar.', r.x + 66, r.y + 46, 10, '#7c828a', 'left', UI.pixelFont);
    }
    if (isSel) drawText('>', r.x + 10, r.y + 32, 12, '#ffe08a', 'left', UI.pixelFont, 'bold');
  }

  /* painel da lenda selecionada */
  const p = lendasPanel();
  const lvl = LEVELS[sel] || LEVELS[0];
  const locked = sel > unlockedMax;
  const done = sel < saveData.chapter;
  drawPanelBox(p.x, p.y, p.w, p.h, { radius: 2, bg: 'rgba(24,28,32,0.96)' });

  drawText('LENDA ' + (sel + 1) + ' DE ' + LEVELS.length, p.x + 20, p.y + 28, 10, '#ffd27a', 'left', UI.pixelFont, 'bold');
  const bossName = (lvl && lvl.boss && lvl.boss.name) ? lvl.boss.name : '???';
  drawText(locked ? '???' : bossName.toUpperCase(), p.x + 20, p.y + 58, 22, locked ? '#8a9098' : '#f4e8c4', 'left', UI.pixelFont, 'bold');
  drawText(locked ? 'Criatura desconhecida' : lvl.name, p.x + 20, p.y + 78, 11, locked ? '#7c828a' : '#b8c0c8', 'left', UI.pixelFont);

  /* sigilo da criatura */
  const sx = p.x + p.w - 54, sy = p.y + 56, sr = 30;
  ctx.save();
  ctx.beginPath(); ctx.arc(sx, sy, sr, 0, 7); ctx.clip();
  const sg = ctx.createRadialGradient(sx, sy, 2, sx, sy, sr);
  sg.addColorStop(0, locked ? '#16161a' : '#241a12');
  sg.addColorStop(1, '#06070a');
  ctx.fillStyle = sg; ctx.fillRect(sx - sr, sy - sr, sr * 2, sr * 2);
  if (!locked) {
    const eye = lvl.boss.eyes || '#e0a43c';
    for (const s of [-1, 1]) {
      const ex = sx + s * 10;
      const eg = ctx.createRadialGradient(ex, sy, 1, ex, sy, 14);
      eg.addColorStop(0, eye);
      eg.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = eg;
      ctx.beginPath(); ctx.arc(ex, sy, 14, 0, 7); ctx.fill();
      ctx.fillStyle = eye;
      ctx.beginPath(); ctx.ellipse(ex, sy, 6, 2.4, s * 0.18, 0, 7); ctx.fill();
      ctx.fillStyle = '#120c08';
      ctx.beginPath(); ctx.arc(ex, sy, 1.6, 0, 7); ctx.fill();
    }
  } else {
    drawText('?', sx, sy + 10, 34, 'rgba(140,132,118,0.5)', 'center', UI.serif, 'bold');
  }
  ctx.restore();
  ctx.save();
  ctx.strokeStyle = locked ? 'rgba(120,112,100,0.3)' : 'rgba(232,201,106,0.45)';
  ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.arc(sx, sy, sr, 0, 7); ctx.stroke();
  ctx.restore();

  ctx.save();
  ctx.strokeStyle = '#4a5058';
  ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(p.x + 16, p.y + 92); ctx.lineTo(p.x + p.w - 16, p.y + 92); ctx.stroke();
  ctx.restore();

  const legend = locked
    ? 'A mata guarda esta lenda. Termine o episódio anterior para revelar a criatura e sua história.'
    : lvl.legend;
  drawText('A LENDA', p.x + 20, p.y + 116, 10, '#ffd27a', 'left', UI.pixelFont, 'bold');
  let ly = p.y + 136;
  for (const ln of wrapText(legend, p.w - 40, '12px ' + UI.pixelFont)) {
    drawText(ln, p.x + 20, ly, 12, '#d8dde2', 'left', UI.pixelFont);
    ly += 17;
  }

  drawText('MISSÃO', p.x + 20, p.y + 220, 10, '#ffd27a', 'left', UI.pixelFont, 'bold');
  ly = p.y + 240;
  for (const ln of wrapText(locked ? 'Sobreviva e liberte os caçadores perdidos.' : lvl.objective, p.w - 40, '11px ' + UI.pixelFont)) {
    drawText(ln, p.x + 20, ly, 11, '#b8c0c8', 'left', UI.pixelFont);
    ly += 16;
  }

  const rescueChar = lvl.rescue ? CHARACTERS[lvl.rescue] : null;
  drawText('RESGATE', p.x + 20, p.y + 292, 10, '#ffd27a', 'left', UI.pixelFont, 'bold');
  drawText(locked ? '???' : (rescueChar ? rescueChar.name : 'Nenhum (sobreviva!)'), p.x + 20, p.y + 312, 13, locked ? '#8a9098' : (rescueChar ? rescueChar.color : '#b8c0c8'), 'left', UI.pixelFont, 'bold');
  const mask = saveData.stars[lvl.id] || 0;
  drawText('ESTRELAS  ' + bitCount(mask) + '/3', p.x + p.w - 20, p.y + 292, 10, '#ffd27a', 'right', UI.pixelFont, 'bold');
  drawStarsMask(mask, p.x + p.w - 90, p.y + 312, 9);

  const status = locked ? 'BLOQUEADA' : done ? 'CONCLUÍDA' : 'DISPONÍVEL';
  drawText(status, p.x + 20, p.y + 354, 10, locked ? '#8a9098' : done ? '#9fd36a' : '#ffe08a', 'left', UI.pixelFont, 'bold');

  const btn = lendasPlayRect();
  drawPanelBox(btn.x, btn.y, btn.w, btn.h, { radius: 2, bg: locked ? '#1a1d20' : '#3a3320', border: locked ? '#646a72' : '#e8c96a', rivets: false });
  drawText(locked ? 'BLOQUEADA' : done ? 'JOGAR DE NOVO' : 'JOGAR', btn.x + btn.w / 2, btn.y + 28,
    14, locked ? '#8a9098' : '#fff0c8', 'center', UI.pixelFont, 'bold');

  drawText(Input.touchMode ? 'toque em uma lenda  •  JOGAR para começar' : '↑ ↓ escolher  •  ENTER jogar  •  ESC voltar',
    W / 2, 524, 11, 'rgba(170,162,145,0.55)', 'center');
  drawPointer();
}

/* ---------------- caçadores ---------------- */
function huntersList() {
  const ids = ['renato', 'roma', 'tiagao', 'leo', 'renan', 'trex'];
  return ids;
}
function hunterCards() {
  const ids = huntersList();
  const cards = [];
  const w = 286, h = 184, gapX = 20, gapY = 16, x0 = 40, y0 = 92;
  for (let i = 0; i < ids.length; i++) {
    cards.push({
      x: x0 + (i % 3) * (w + gapX),
      y: y0 + Math.floor(i / 3) * (h + gapY),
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

    drawHunterBadge(c.id, c.x + 52, c.y + 52, 29, t, !unlocked);
    drawText(unlocked ? ch.name : '???', c.x + 94, c.y + 40, 15, unlocked ? '#f2f2ea' : '#7c828a', 'left', UI.pixelFont, 'bold');
    drawText(unlocked ? (c.id === 'trex' ? 'VISUAL SECRETO' : 'RESGATADO') : hunterUnlockHint(c.id),
      c.x + 94, c.y + 59, 9, unlocked ? (c.id === 'trex' ? '#9fd36a' : '#9fd36a') : '#8a9098', 'left', UI.pixelFont, 'bold');

    const desc = unlocked ? ch.desc : 'A mata ainda esconde este caçador. Continue a história para encontrá-lo.';
    let dy = c.y + 88;
    for (const ln of wrapText(desc, c.w - 32, '10px ' + UI.pixelFont)) {
      drawText(ln, c.x + 16, dy, 10, unlocked ? '#b8c0c8' : '#7c828a', 'left', UI.pixelFont);
      dy += 14;
    }

    ctx.save();
    ctx.strokeStyle = '#4a5058';
    ctx.beginPath(); ctx.moveTo(c.x + 16, c.y + c.h - 36); ctx.lineTo(c.x + c.w - 16, c.y + c.h - 36); ctx.stroke();
    ctx.restore();
    if (unlocked) {
      drawText('VIDA ' + ch.hp, c.x + 16, c.y + c.h - 17, 9, '#ffe08a', 'left', UI.pixelFont, 'bold');
      drawText('DANO ' + ch.dmg, c.x + 94, c.y + c.h - 17, 9, '#ffe08a', 'left', UI.pixelFont, 'bold');
      drawText('MUN ' + ch.ammo, c.x + 178, c.y + c.h - 17, 9, '#ffe08a', 'left', UI.pixelFont, 'bold');
    } else {
      drawText('VIDA ?   DANO ?   MUN ?', c.x + 16, c.y + c.h - 17, 9, '#7c828a', 'left', UI.pixelFont, 'bold');
    }
  }

  drawText(Input.touchMode ? 'toque em VOLTAR para retornar' : 'ESC / ENTER voltar', W / 2, 524, 11, 'rgba(170,162,145,0.55)', 'center');
  drawPointer();
}

/* ---------------- loja ---------------- */
function shopRows() {
  const rows = [];
  const h = 60, gap = 8, startY = 92, w = 470, x = 30;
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
function settingsRows() {
  const rows = [];
  const items = settingsItems();
  const w = 520, h = 46, gap = 8, startY = 118;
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
      label: 'Rever a história', glyph: 'play', value: 'Introdução',
      act: () => {
        AudioSys.uiSelect();
        startCutscene('prologo', 'forest', 'O Desaparecimento', () => enterMenu());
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

function drawSettings() {
  const t = Game.time;
  drawBackdrop('forest', t * 6, t);
  ctx.fillStyle = 'rgba(4,6,10,0.58)';
  ctx.fillRect(0, 0, W, H);
  drawVignette(0.72);
  drawBackButton();
  drawText('CONFIGURAÇÕES', 140, 38, 28, '#f4e8c4', 'left', UI.pixelFont, 'bold');
  drawText('Som, dublagem e a história do acampamento.', 140, 60, 10, '#b8c0c8', 'left', UI.pixelFont);

  const rows = settingsRows();
  const items = settingsItems();
  for (const r of rows) {
    const it = items[r.i];
    const sel = r.i === Game.settingsIndex;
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
  drawText('As lendas continuam. As escolhas ficam salvas.', W / 2, 524, 10, '#7c828a', 'center', UI.pixelFont);
  drawPointer();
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
    ['Q', 'Trocar de personagem resgatado'],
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
  drawText('Cada fase esconde 3 estrelas. Com as 15, o T-Rex aparece.', W / 2, y, 11, '#b8c0c8', 'center', UI.pixelFont);
  y += 22;
  drawText('Chefes enfurecem com metade da vida. Gerencie munição e granadas.', W / 2, y, 11, '#b8c0c8', 'center', UI.pixelFont);
  y += 22;
  drawText('Se cair em abismos, você se machuca - mas os amigos não podem esperar.', W / 2, y, 11, '#b8c0c8', 'center', UI.pixelFont);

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

function drawCutscene() {
  const c = Game.cutscene;
  if (!c) return;
  const t = Game.time;
  drawBackdrop(c.theme || 'forest', t * 7, t);
  drawVignette(0.85);
  Tex.filmGrain(t, 0.055);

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
  if (p.charId === 'trex') {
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
  drawText(Math.ceil(p.hp) + ' / ' + s.hp, 300, 51, 9.5, 'rgba(220,212,196,0.75)', 'right', UI.uiFont, 'bold');

  drawText('MUN ' + p.ammo + '/' + s.ammo, 78, 72, 11.5, p.ammo > 0 ? 'rgba(232,216,170,0.9)' : '#e05a4a', 'left', UI.uiFont, 'bold');
  drawText('GRN ' + p.grenades, 190, 72, 11.5, p.grenades > 0 ? 'rgba(190,220,140,0.9)' : 'rgba(150,150,130,0.4)', 'left', UI.uiFont, 'bold');
  if (Game.unlocked.length > 1) drawText('[Q] trocar', 322, 72, 10, 'rgba(170,162,145,0.5)', 'right');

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
      ? '◀ ▶ mover  •  PULAR  •  TIRO  •  FACA  •  GRN  •  Q trocar  •  II pausar'
      : 'A/D mover  •  ESPAÇO pular  •  MOUSE mirar  •  CLIQUE/J atirar  •  K faca  •  G granada  •  Q trocar',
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
  const w = 320, h = 44, gap = 10, startY = 288;
  return { acts, rects: acts.map((a, i) => ({ x: W / 2 - w / 2, y: startY + i * (h + gap), w, h })) };
}
function updatePaused() {
  if (Input.hit('Escape') || Input.hit('Enter')) { Game.state = 'play'; return; }
  if (Input.hit('KeyR')) { startLevel(Game.levelIndex); return; }
  if (Input.hit('KeyM')) { enterMenu(); return; }
  if (Input.touchMode && Input.mouse.clicked) {
    const bw = 260, bh = 44, bx = W / 2 - bw / 2;
    const opts = [{ y: H / 2 - 24, a: 'resume' }, { y: H / 2 + 26, a: 'restart' }, { y: H / 2 + 76, a: 'menu' }];
    for (const b of opts) {
      if (pointInRect(Input.mouse.x, Input.mouse.y, { x: bx, y: b.y, w: bw, h: bh })) {
        if (b.a === 'resume') Game.state = 'play';
        else if (b.a === 'restart') startLevel(Game.levelIndex);
        else enterMenu();
        return;
      }
    }
    // toque fora dos botões tambem continua (conveniencia)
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
    drawText('As 15 estrelas despertaram a lenda.', W / 2, 392, 12, '#9fd36a', 'center', UI.pixelFont, 'bold');
  } else {
    drawText('Novo personagem disponível!  (Q para trocar)', W / 2, 392, 12, '#9fd36a', 'center', UI.pixelFont, 'bold');
  }
  const a = 0.45 + 0.55 * Math.sin(t * 5);
  drawText(Input.touchMode ? 'TOQUE para continuar' : 'ENTER para continuar', W / 2, 432, 12, 'rgba(255,224,138,' + a + ')', 'center', UI.pixelFont, 'bold');
  ctx.restore();
  drawPointer();
}

function drawCredits() {
  const t = Game.time;
  drawBackdrop('forest', t * 5, t);
  ctx.fillStyle = 'rgba(4,6,10,0.58)';
  ctx.fillRect(0, 0, W, H);
  drawVignette(0.72);
  drawBackButton();

  drawPanelBox(W / 2 - 300, 120, 600, 300, { radius: 2, bg: 'rgba(24,28,32,0.96)' });
  drawText('FIM DO EPISÓDIO', W / 2, 176, 34, '#f4e8c4', 'center', UI.pixelFont, 'bold');
  drawText('"As lendas continuam."', W / 2, 216, 14, '#ffd27a', 'center', UI.pixelFont);
  drawText('Obrigado por jogar.', W / 2, 266, 16, '#f2f2ea', 'center', UI.pixelFont);
  drawText('Pedricoph  *  Roma  *  Samuelzera  *  Guga  *  Boto BC', W / 2, 306, 10, '#b8c0c8', 'center', UI.pixelFont);
  drawText('Estrelas coletadas: ' + totalStars() + ' / 27', W / 2, 340, 12, '#ffe08a', 'center', UI.pixelFont, 'bold');
  if (totalStars() >= 15) drawText('T-Rex desbloqueado. A mata respeita voce.', W / 2, 366, 11, '#9fd36a', 'center', UI.pixelFont);
  drawText(Input.touchMode ? 'TOQUE para voltar ao menu' : 'ENTER voltar ao menu', W / 2, 452, 10, '#8a9098', 'center', UI.pixelFont);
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
    const size = b.label.length > 3 ? 10 : (b.label.length > 1 ? 11 : 14);
    drawText(b.label, b.x, b.y + size * 0.35, size, '#f4e8c4', 'center', UI.uiFont, 'bold', held ? 1 : 0.9);
  }
  ctx.restore();
}

function drawPaused() {
  ctx.fillStyle = 'rgba(0,0,0,0.52)';
  ctx.fillRect(0, 0, W, H);
  drawPanelBox(W / 2 - 220, H / 2 - 150, 440, 300, { radius: 2, bg: 'rgba(24,28,32,0.96)' });
  drawText('PAUSADO', W / 2, H / 2 - 90, 34, '#f4e8c4', 'center', UI.pixelFont, 'bold');
  const layout = pauseLayout();
  layout.rects.forEach((r, i) => {
    const sel = i === 0 ? false : false;
    drawPanelBox(r.x, r.y, r.w, r.h, { radius: 2, bg: 'rgba(38,42,48,0.96)', border: '#8a9098', rivets: false });
    drawText(layout.acts[i].label, r.x + r.w / 2, r.y + 28, 13, '#f2f2ea', 'center', UI.pixelFont, 'bold');
  });
  drawText(Input.touchMode ? 'Toque em uma opcao' : 'ENTER continuar  *  R reiniciar  *  M menu', W / 2, H / 2 + 120, 10, '#aab0b8', 'center', UI.pixelFont);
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