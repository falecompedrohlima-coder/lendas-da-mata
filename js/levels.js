/* ============================================================
   LEVELS — cenários, inimigos, estrelas e chefes
   ============================================================ */
const GROUND = 460;

const P = (x, y, w, move) => ({ x, y, w, h: 16, type: 'oneway', move: move || null });
const G = (x, w) => ({ x, y: GROUND, w, h: 200, type: 'solid' });
const E = (kind, x, y, range) => ({ kind, x, y, range });
const S = (x, y) => ({ x, y });

const LEVELS = [
  {
    id: 'floresta',
    name: 'Floresta do Corpo Seco',
    theme: 'forest',
    width: 3400,
    intro: 'l1i',
    outro: 'l1o',
    rescue: 'roma',
    objective: 'Atravesse a mata e derrote o Corpo Seco para salvar Roma.',
    legend: 'O Corpo Seco é o que sobra de um homem que morreu em pecado: casca endurecida, fome de vingança e ossos que não descansam.',
    platforms: [
      G(0, 900), G(1040, 860), G(2000, 1400),
      P(380, 340, 170), P(650, 255, 150), P(880, 330, 120),
      P(1120, 330, 160), P(1400, 240, 160), P(1650, 325, 150),
      P(1820, 250, 150), P(2120, 330, 170), P(2380, 245, 150)
    ],
    enemies: [
      E('walker', 560, GROUND), E('walker', 1240, GROUND),
      E('walker', 1620, GROUND), E('walker', 2150, GROUND),
      E('flyer', 900, 340), E('flyer', 1700, 300), E('flyer', 2280, 330),
      E('spitter', 700, 255, 60), E('spitter', 1450, 240, 60), E('spitter', 2400, 245, 55)
    ],
    stars: [S(720, 213), S(1470, 198), S(2410, 203)],
    pickups: [
      { x: 1030, y: 424, type: 'ammo' }, { x: 1700, y: 301, type: 'ammo' },
      { x: 700, y: 210, type: 'hp' }, { x: 1450, y: 195, type: 'hp' },
      { x: 1120, y: 300, type: 'grenade' },
      { x: 430, y: 312, type: 'coin', amount: 2 },
      { x: 1880, y: 222, type: 'coin', amount: 2 }
    ],
    boss: { name: 'O Corpo Seco', hp: 560, w: 120, h: 158, speed: 46, attacks: ['spikes', 'dash', 'summon'], palette: '#8a6636', eyes: '#e0a43c' },
    arena: { start: 2500, wall: 2470 }
  },
  {
    id: 'covil',
    name: 'Covil da Criatura',
    theme: 'cave',
    width: 3600,
    intro: 'l2i',
    outro: 'l2o',
    rescue: 'tiagao',
    objective: 'Sobreviva às investidas da Criatura e liberte Samuelzera.',
    legend: 'A Criatura dorme sob a mata. Ela não caça por fome: coleciona caçadores em casulos e escuta o eco das paredes.',
    platforms: [
      G(0, 640), G(780, 760), G(1660, 780), G(2560, 1040),
      P(290, 330, 150), P(540, 240, 140), P(900, 320, 150), P(1160, 230, 150),
      P(1420, 320, 150), P(1820, 330, 160), P(2080, 240, 150), P(2340, 320, 150)
    ],
    enemies: [
      E('walker', 200, GROUND), E('walker', 950, GROUND), E('walker', 1750, GROUND), E('walker', 2250, GROUND),
      E('flyer', 480, 330), E('flyer', 1080, 290), E('flyer', 1500, 320), E('flyer', 1950, 300), E('flyer', 2400, 320),
      E('spitter', 900, 320, 55), E('spitter', 1160, 230, 55), E('spitter', 2080, 240, 55)
    ],
    stars: [S(610, 198), S(1220, 188), S(2140, 198)],
    pickups: [
      { x: 860, y: 424, type: 'ammo' }, { x: 2000, y: 424, type: 'ammo' },
      { x: 1470, y: 296, type: 'hp' }, { x: 2080, y: 200, type: 'grenade' },
      { x: 330, y: 302, type: 'coin', amount: 2 },
      { x: 1900, y: 302, type: 'coin', amount: 2 }
    ],
    boss: { name: 'A Criatura', hp: 700, w: 138, h: 132, speed: 58, attacks: ['dash', 'ring', 'leap'], palette: '#6d8a4a', eyes: '#d6ff6a' },
    arena: { start: 2700, wall: 2670 }
  },
  {
    id: 'bruxa',
    name: 'Domínio da Bruxa',
    theme: 'witch',
    width: 3800,
    intro: 'l3i',
    outro: 'l3o',
    rescue: 'leo',
    objective: 'Suba pelas plataformas instáveis e quebre o feitiço da Bruxa.',
    legend: 'A Bruxa troca nomes por vozes. Quem entra no domínio dela esquece quem foi antes de o sol nascer.',
    platforms: [
      G(0, 540), G(680, 520), G(1340, 640), G(2120, 560), G(2820, 980),
      P(300, 330, 140, { amp: 45, speed: 1.1, phase: 0 }),
      P(590, 250, 130),
      P(850, 330, 150, { amp: 50, speed: 1.4, phase: 1.6 }),
      P(1120, 240, 140),
      P(1400, 330, 150),
      P(1680, 230, 150, { amp: 55, speed: 1.2, phase: 3.1 }),
      P(1950, 320, 150),
      P(2250, 250, 150),
      P(2500, 330, 140, { amp: 40, speed: 1.6, phase: 2.2 }),
      P(2660, 350, 110),
      P(2760, 240, 150)
    ],
    enemies: [
      E('walker', 200, GROUND), E('walker', 900, GROUND), E('walker', 1500, GROUND), E('walker', 2300, GROUND), E('walker', 2520, GROUND),
      E('flyer', 400, 300), E('flyer', 800, 260), E('flyer', 1300, 320), E('flyer', 1750, 280), E('flyer', 2300, 300), E('flyer', 2680, 280),
      E('spitter', 590, 250, 50), E('spitter', 1120, 240, 50), E('spitter', 2250, 250, 55)
    ],
    stars: [S(655, 205), S(1175, 195), S(2820, 200)],
    pickups: [
      { x: 1000, y: 424, type: 'ammo' }, { x: 2400, y: 424, type: 'ammo' },
      { x: 1440, y: 296, type: 'hp' }, { x: 2250, y: 200, type: 'grenade' },
      { x: 640, y: 222, type: 'coin', amount: 2 },
      { x: 1980, y: 292, type: 'coin', amount: 2 }
    ],
    boss: { name: 'A Bruxa', hp: 820, w: 104, h: 150, speed: 50, attacks: ['orbs', 'blink', 'rain'], palette: '#8a55b8', eyes: '#e6b8ff', floating: true },
    arena: { start: 2900, wall: 2870 }
  },
  {
    id: 'inferno',
    name: 'Território do Velho Satânico',
    theme: 'infernal',
    width: 4000,
    intro: 'l4i',
    outro: 'l4o',
    rescue: 'renan',
    objective: 'Desvie das chamas e derrote o Velho Satânico para salvar Boto BC.',
    legend: 'O Velho Satânico negocia almas em vida. Ele abriu a caverna e cobra a saída em fogo e memória.',
    platforms: [
      G(0, 510), G(660, 540), G(1350, 570), G(2070, 530), G(2750, 1250),
      P(280, 330, 150), P(540, 240, 140), P(850, 330, 150), P(1120, 230, 150),
      P(1420, 320, 150), P(1700, 240, 150), P(1980, 330, 150), P(2260, 240, 150),
      P(2500, 320, 150), P(2780, 240, 150)
    ],
    enemies: [
      E('walker', 220, GROUND), E('walker', 700, GROUND), E('walker', 1600, GROUND), E('walker', 2350, GROUND), E('walker', 2450, GROUND),
      E('flyer', 450, 300), E('flyer', 1250, 280), E('flyer', 1800, 300), E('flyer', 2150, 270), E('flyer', 2550, 300),
      E('spitter', 1120, 230, 55), E('spitter', 1700, 240, 55), E('spitter', 2260, 240, 55)
    ],
    stars: [S(610, 198), S(1180, 188), S(2840, 198)],
    pickups: [
      { x: 900, y: 424, type: 'ammo' }, { x: 2200, y: 424, type: 'ammo' }, { x: 2880, y: 424, type: 'ammo' },
      { x: 1450, y: 290, type: 'hp' }, { x: 2400, y: 290, type: 'hp' },
      { x: 1700, y: 200, type: 'grenade' },
      { x: 580, y: 212, type: 'coin', amount: 2 },
      { x: 1740, y: 212, type: 'coin', amount: 2 }
    ],
    hazards: [
      { kind: 'vent', x: 420, period: 3.4, phase: 0.0 },
      { kind: 'vent', x: 1000, period: 3.0, phase: 1.2 },
      { kind: 'vent', x: 1760, period: 3.6, phase: 2.1 },
      { kind: 'vent', x: 2450, period: 3.2, phase: 0.7 }
    ],
    boss: { name: 'O Velho Satânico', hp: 950, w: 134, h: 170, speed: 52, attacks: ['pillars', 'summon', 'ring'], palette: '#8f3524', eyes: '#ffb03a' },
    arena: { start: 3100, wall: 3070 }
  },
  {
    id: 'ouro',
    name: 'Caverna da Mãe do Ouro',
    theme: 'gold',
    width: 4200,
    intro: 'l5i',
    outro: 'final',
    rescue: null,
    objective: 'Derrote a Mãe do Ouro e abra a saída. Este é o último episódio.',
    legend: 'A Mãe do Ouro guarda a saída. Seu ouro pulsa como carne e cobra memória de quem tenta levar o que é dela.',
    platforms: [
      G(0, 600), G(760, 620), G(1540, 660), G(2360, 620), G(3140, 1060),
      P(320, 330, 150), P(600, 240, 140), P(900, 320, 150), P(1180, 230, 150),
      P(1480, 320, 150), P(1760, 230, 150), P(2040, 320, 150), P(2320, 230, 150),
      P(2600, 320, 150), P(2880, 230, 150)
    ],
    enemies: [
      E('walker', 250, GROUND), E('walker', 1000, GROUND), E('walker', 1650, GROUND), E('walker', 2250, GROUND), E('walker', 2800, GROUND),
      E('flyer', 500, 300), E('flyer', 1300, 280), E('flyer', 1900, 300), E('flyer', 2500, 280), E('flyer', 3000, 300),
      E('spitter', 600, 240, 55), E('spitter', 1180, 230, 55), E('spitter', 2320, 230, 55)
    ],
    stars: [S(665, 198), S(1240, 188), S(2940, 198)],
    pickups: [
      { x: 850, y: 424, type: 'ammo' }, { x: 2100, y: 424, type: 'ammo' }, { x: 3050, y: 424, type: 'ammo' },
      { x: 1500, y: 290, type: 'hp' }, { x: 2600, y: 290, type: 'hp' },
      { x: 2320, y: 200, type: 'grenade' },
      { x: 640, y: 212, type: 'coin', amount: 2 },
      { x: 1800, y: 202, type: 'coin', amount: 2 }
    ],
    boss: { name: 'A Mãe do Ouro', hp: 1150, w: 140, h: 168, speed: 56, attacks: ['rain', 'wave', 'orbs'], palette: '#c79a2e', eyes: '#fff0a0' },
    arena: { start: 3300, wall: 3270 }
  }
];

const CHAPTER_UNLOCKS = ['renato', 'roma', 'tiagao', 'leo', 'renan'];
