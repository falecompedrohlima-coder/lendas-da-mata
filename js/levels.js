/* ============================================================
   LEVELS — cenários, inimigos, estrelas e chefes
   Cada lenda tem 2 etapas, caminhos alternativos (chão + alto)
   e um layout próprio para não repetir a mesma travessia.
   ============================================================ */
const GROUND = 460;

const P = (x, y, w, move) => ({ x, y, w, h: 16, type: 'oneway', move: move || null });
const G = (x, w) => ({ x, y: GROUND, w, h: 200, type: 'solid' });
/* bloco de terreno elevado (barranco, laje, telhado...) */
const B = (x, y, w) => ({ x, y, w, h: GROUND - y + 8, type: 'solid' });
const E = (kind, x, y, range) => ({ kind, x, y, range });
const S = (x, y) => ({ x, y });
/* sequência de plataformas suspensas: x, y, quantidade, espaçamento, largura */
const RUN = (x, y, n, step, w, move) => {
  const out = [];
  for (let i = 0; i < n; i++) out.push(P(x + i * step, y, w, move || null));
  return out;
};

const LEVELS = [
  /* ============================================================
     1 — FLORESTA DO CORPO SECO
     Etapa 1: copas altas e clareiras. Etapa 2: barrancos e raízes.
     ============================================================ */
  {
    id: 'floresta',
    name: 'Floresta do Corpo Seco',
    theme: 'forest',
    width: 6600,
    intro: 'l1i', outro: 'l1o', rescue: 'william',
    objective: 'Atravesse a mata em duas etapas e derrote o Corpo Seco para salvar William.',
    legend: 'Em vida, foi um homem extremamente cruel que maltratava e batia na própria mãe. Após morrer, sua alma foi rejeitada tanto pelo céu quanto pelo inferno, e até mesmo a própria terra o expeliu da cova. Condenado a vagar em decomposição sem nunca encontrar descanso, ele assombra florestas e ataca qualquer um que invada seu território.',
    stage2: { x: 3300 },
    stage2Sub: 'As raízes se fecham. Siga pelos barrancos ou pelas copas.',
    platforms: [
      G(0, 660), G(800, 520), G(1460, 560), G(2160, 520), G(2820, 640),
      G(3600, 520), G(4260, 560), G(4960, 520), G(5620, 980),
      /* copas da etapa 1 */
      ...RUN(170, 390, 2, 180, 120),
      ...RUN(530, 330, 3, 190, 120),
      ...RUN(1100, 270, 3, 190, 120),
      ...RUN(1670, 320, 3, 190, 120),
      ...RUN(2240, 260, 3, 190, 120),
      ...RUN(2810, 310, 2, 190, 120),
      ...RUN(3190, 260, 2, 190, 120),
      /* etapa 2: barrancos */
      B(3600, 400, 220), B(3900, 350, 200), B(4180, 400, 220),
      B(4480, 340, 220), B(4780, 390, 220), B(5060, 340, 220), B(5360, 400, 220),
      /* etapa 2: copas */
      ...RUN(3630, 250, 2, 190, 120),
      ...RUN(4010, 200, 2, 190, 120),
      ...RUN(4390, 250, 2, 190, 120),
      ...RUN(4770, 200, 2, 190, 120),
      ...RUN(5150, 250, 2, 190, 120),
      P(5470, 320, 140), P(5580, 390, 120)
    ],
    enemies: [
      E('walker', 300, GROUND), E('walker', 900, GROUND), E('walker', 1550, GROUND),
      E('walker', 2250, GROUND), E('walker', 2900, GROUND), E('walker', 3700, GROUND),
      E('walker', 4350, GROUND), E('walker', 5050, GROUND), E('walker', 5480, GROUND),
      E('walker', 4020, 350, 90), E('walker', 4830, 390, 90),
      E('flyer', 500, 280), E('flyer', 1200, 230), E('flyer', 1900, 290),
      E('flyer', 2600, 240), E('flyer', 3300, 220), E('flyer', 4150, 180),
      E('flyer', 4700, 240), E('flyer', 5350, 290),
      E('spitter', 960, 330, 55), E('spitter', 1960, 320, 55),
      E('spitter', 3000, 310, 55), E('spitter', 4300, 400, 55), E('spitter', 5200, 340, 55)
    ],
    stars: [S(1145, 225), S(2285, 215), S(5195, 205)],
    pickups: [
      { x: 700, y: 424, type: 'ammo' }, { x: 1650, y: 424, type: 'ammo' },
      { x: 2950, y: 424, type: 'ammo' }, { x: 4450, y: 424, type: 'ammo' },
      { x: 1150, y: 230, type: 'hp' }, { x: 2500, y: 220, type: 'hp' },
      { x: 3900, y: 310, type: 'grenade' }, { x: 5250, y: 210, type: 'grenade' },
      { x: 420, y: 342, type: 'coin', amount: 2 }, { x: 2050, y: 222, type: 'coin', amount: 2 },
      { x: 4600, y: 212, type: 'coin', amount: 2 }
    ],
    hazards: [
      { kind: 'trap', x: 1000, period: 2.6, phase: 0.0 },
      { kind: 'trap', x: 2300, period: 2.8, phase: 1.1 },
      { kind: 'trap', x: 4400, period: 2.5, phase: 0.6 },
      { kind: 'trap', x: 5150, period: 2.9, phase: 1.7 }
    ],
    boss: { name: 'O Corpo Seco', hp: 560, w: 120, h: 168, speed: 52, attacks: ['claw', 'lunge', 'leap'], palette: '#7f7a74', eyes: '#6a5a4a' },
    arena: { start: 5720, wall: 5690 }
  },

  /* ============================================================
     2 — COVIL DA CRIATURA
     Etapa 1: floresta. Etapa 2: caverna com vapores e desníveis.
     ============================================================ */
  {
    id: 'covil',
    name: 'Covil da Criatura',
    theme: 'cave',
    themeZones: [{ x: 0, theme: 'forest' }, { x: 1900, theme: 'cave' }],
    width: 6900,
    intro: 'l2i', outro: 'l2o', rescue: 'tiagao',
    objective: 'Desça da floresta até a caverna em duas etapas e derrote a Criatura para salvar Samuelzera.',
    legend: 'Uma entidade misteriosa, agressiva e de aparência monstruosa que habita áreas isoladas de mata fechada. Conhecida por sua força descomunal e comportamento territorial, ela persegue e embosca os exploradores que se aventuram na escuridão da floresta.',
    stage2: { x: 3300 },
    stage2Sub: 'A caverna se abre: espere as rajadas e avance pelos dois caminhos.',
    platforms: [
      G(0, 700), G(840, 520), G(1500, 540), G(2180, 560), G(2880, 520),
      G(3540, 560), G(4240, 520), G(4900, 560), G(5600, 1300),
      /* caminho alto da floresta */
      ...RUN(170, 390, 2, 180, 120),
      ...RUN(530, 330, 3, 185, 120),
      ...RUN(1090, 280, 3, 185, 120),
      ...RUN(1650, 330, 3, 185, 120),
      /* caminho alto da caverna */
      ...RUN(2220, 270, 3, 185, 120),
      ...RUN(2780, 320, 3, 185, 120),
      ...RUN(3340, 260, 2, 185, 120),
      /* etapa 2: lajes de rocha */
      B(3540, 400, 220), B(3840, 350, 200), B(4140, 400, 200),
      B(4440, 340, 220), B(4740, 390, 200), B(5040, 340, 220), B(5340, 400, 220),
      ...RUN(3580, 250, 2, 190, 120),
      ...RUN(3960, 200, 2, 190, 120),
      ...RUN(4340, 250, 2, 190, 120),
      ...RUN(4720, 200, 2, 190, 120),
      ...RUN(5100, 250, 2, 190, 120),
      ...RUN(5480, 300, 2, 190, 120), P(5600, 370, 140)
    ],
    enemies: [
      E('walker', 320, GROUND), E('walker', 900, GROUND), E('walker', 1580, GROUND),
      E('walker', 2250, GROUND), E('walker', 2950, GROUND), E('walker', 3620, GROUND),
      E('walker', 4300, GROUND), E('walker', 4980, GROUND), E('walker', 5520, GROUND),
      E('walker', 3900, 350, 90), E('walker', 4800, 390, 90),
      E('flyer', 520, 280), E('flyer', 1200, 240), E('flyer', 1860, 280),
      E('flyer', 2500, 220), E('flyer', 3200, 260), E('flyer', 4050, 180),
      E('flyer', 4700, 240), E('flyer', 5400, 280),
      E('spitter', 980, 330, 55), E('spitter', 2000, 330, 55),
      E('spitter', 2980, 320, 55), E('spitter', 4500, 340, 55), E('spitter', 5150, 340, 55)
    ],
    stars: [S(1145, 235), S(2285, 225), S(5155, 205)],
    pickups: [
      { x: 720, y: 424, type: 'ammo' }, { x: 1700, y: 424, type: 'ammo' },
      { x: 3000, y: 424, type: 'ammo' }, { x: 4350, y: 424, type: 'ammo' },
      { x: 1180, y: 240, type: 'hp' }, { x: 2500, y: 230, type: 'hp' },
      { x: 3860, y: 310, type: 'grenade' }, { x: 5120, y: 210, type: 'grenade' },
      { x: 430, y: 342, type: 'coin', amount: 2 }, { x: 2080, y: 222, type: 'coin', amount: 2 },
      { x: 4550, y: 212, type: 'coin', amount: 2 }
    ],
    hazards: [
      { kind: 'vent', x: 950, period: 2.8, phase: 0.0 },
      { kind: 'vent', x: 1600, period: 2.6, phase: 1.1 },
      { kind: 'vent', x: 2400, period: 3.0, phase: 0.7 },
      { kind: 'vent', x: 3200, period: 2.7, phase: 1.9 },
      { kind: 'vent', x: 4300, period: 2.9, phase: 0.4 },
      { kind: 'vent', x: 5200, period: 2.6, phase: 1.4 },
      { kind: 'trap', x: 1200, period: 2.6, phase: 0.3 },
      { kind: 'trap', x: 2900, period: 2.8, phase: 1.2 },
      { kind: 'trap', x: 3600, period: 2.5, phase: 0.8 },
      { kind: 'trap', x: 4800, period: 2.9, phase: 1.6 },
      { kind: 'trap', x: 5500, period: 2.7, phase: 0.5 }
    ],
    boss: { name: 'A Criatura', hp: 700, w: 168, h: 118, speed: 62, attacks: ['charge', 'wave', 'orbs', 'pounce'], palette: '#d8d2c8', eyes: '#c44a3a' },
    arena: { start: 6020, wall: 5990 }
  },

  /* ============================================================
     3 — CASARÃO DO CORONEL
     Etapa 1: quintal. Etapa 2: salões e sacadas do casarão.
     ============================================================ */
  {
    id: 'casarao',
    name: 'Casarão do Coronel',
    theme: 'mansion',
    width: 7200,
    intro: 'l3i', outro: 'l3o', rescue: 'miguel',
    objective: 'Cruze o quintal e os salões em duas etapas e derrote o Coronel para salvar Miguel.',
    legend: 'Antigo e ganancioso barão de terras da época da escravidão que assassinou duas mulheres escravizadas para tomar suas propriedades. Como punição, uma feiticeira lançou uma maldição que lhe causou uma morte lenta e agonizante. Sua alma ficou presa para sempre em seu casarão abandonado, assombrando o local.',
    stage2: { x: 3350 },
    stage2Sub: 'Os salões do casarão: suba pelas sacadas ou avance pelo piso.',
    platforms: [
      G(0, 720), G(860, 560), G(1560, 560), G(2260, 560), G(2960, 600),
      G(3700, 600), G(4440, 560), G(5140, 560), G(5840, 1360),
      /* sacadas do quintal */
      ...RUN(180, 360, 3, 200, 130),
      ...RUN(800, 300, 3, 200, 130),
      ...RUN(1420, 360, 3, 200, 130),
      ...RUN(2040, 300, 3, 200, 130),
      ...RUN(2660, 360, 3, 200, 130),
      ...RUN(3280, 300, 2, 200, 130),
      /* etapa 2: piso superior e sacadas internas */
      B(3700, 400, 200), B(4000, 350, 200), B(4300, 400, 200),
      B(4600, 350, 200), B(4900, 400, 200), B(5200, 350, 200), B(5500, 400, 200),
      P(3720, 340, 200), P(3980, 280, 180), P(4220, 340, 200),
      P(4480, 280, 180), P(4720, 340, 200), P(4980, 280, 180),
      P(5220, 340, 200), P(5480, 300, 180), P(5700, 360, 160)
    ],
    enemies: [
      E('walker', 320, GROUND), E('walker', 980, GROUND), E('walker', 1680, GROUND),
      E('walker', 2380, GROUND), E('walker', 3050, GROUND), E('walker', 3800, GROUND),
      E('walker', 4550, GROUND), E('walker', 5250, GROUND), E('walker', 5900, GROUND),
      E('walker', 4000, 350, 80), E('walker', 4900, 400, 80),
      E('spitter', 560, 300, 55), E('spitter', 1220, 360, 55),
      E('spitter', 1980, 300, 55), E('spitter', 2650, 360, 55),
      E('spitter', 3250, 300, 55), E('spitter', 4300, 400, 55), E('spitter', 5500, 400, 55),
      E('flyer', 700, 260), E('flyer', 1450, 240), E('flyer', 2300, 260),
      E('flyer', 3100, 240), E('flyer', 4200, 220), E('flyer', 5300, 220)
    ],
    stars: [S(875, 255), S(2095, 255), S(5035, 235)],
    pickups: [
      { x: 760, y: 424, type: 'ammo' }, { x: 1700, y: 424, type: 'ammo' },
      { x: 3000, y: 424, type: 'ammo' }, { x: 4600, y: 424, type: 'ammo' },
      { x: 900, y: 260, type: 'hp' }, { x: 2400, y: 260, type: 'hp' },
      { x: 4100, y: 310, type: 'grenade' }, { x: 5300, y: 310, type: 'grenade' },
      { x: 500, y: 322, type: 'coin', amount: 2 }, { x: 2100, y: 262, type: 'coin', amount: 2 },
      { x: 4800, y: 242, type: 'coin', amount: 2 }
    ],
    hazards: [
      { kind: 'trap', x: 1000, period: 2.6, phase: 0.4 },
      { kind: 'trap', x: 1700, period: 2.8, phase: 1.3 },
      { kind: 'trap', x: 2400, period: 2.5, phase: 0.1 },
      { kind: 'trap', x: 3100, period: 2.9, phase: 1.0 },
      { kind: 'trap', x: 3900, period: 2.6, phase: 1.8 },
      { kind: 'trap', x: 4700, period: 2.8, phase: 0.7 },
      { kind: 'trap', x: 5500, period: 2.7, phase: 1.5 }
    ],
    boss: { name: 'O Coronel', hp: 820, w: 118, h: 176, speed: 46, attacks: ['whip', 'doze', 'shoot', 'summon', 'lunge'], palette: '#5a3a2a', eyes: '#d8b070' },
    arena: { start: 6320, wall: 6290 }
  },

  /* ============================================================
     4 — DOMÍNIO DA BRUXA
     Etapa 1: copas tortas e plataformas móveis.
     Etapa 2: troncos altos e passagens suspensas.
     ============================================================ */
  {
    id: 'bruxa',
    name: 'Domínio da Bruxa',
    theme: 'witch',
    width: 7000,
    intro: 'l4i', outro: 'l4o', rescue: 'leo',
    objective: 'Suba pelas copas em duas etapas e derrote a Bruxa para resgatar Guga.',
    legend: 'Uma entidade sombria ligada a rituais ocultos e magia negra que habita uma casa isolada no meio da mata. Ela utiliza maldições e armadilhas sobrenaturais para proteger seu território e punir quem ousa invadir seu domínio.',
    stage2: { x: 3350 },
    stage2Sub: 'A bruxa ergueu os troncos: escolha as copas ou os troncos baixos.',
    platforms: [
      G(0, 620), G(760, 480), G(1380, 480), G(1980, 480), G(2600, 480),
      G(3220, 520), G(3880, 500), G(4520, 500), G(5160, 560), G(5840, 1160),
      P(170, 380, 120, { amp: 40, speed: 1.2, phase: 0.2 }),
      P(360, 320, 120), P(560, 260, 120, { amp: 50, speed: 1.4, phase: 1.1 }),
      P(780, 320, 120), P(980, 260, 120),
      P(1180, 200, 120, { amp: 40, speed: 1.5, phase: 0.6 }),
      P(1400, 260, 120), P(1600, 200, 120),
      P(1800, 260, 120, { amp: 55, speed: 1.3, phase: 2.0 }),
      P(2020, 200, 120), P(2240, 260, 120),
      P(2460, 200, 120, { amp: 45, speed: 1.6, phase: 0.8 }),
      P(2680, 260, 120), P(2900, 200, 120), P(3120, 260, 120),
      /* etapa 2: troncos e copas */
      B(3240, 400, 200), B(3520, 340, 220), B(3820, 400, 200),
      B(4120, 340, 220), B(4420, 400, 200), B(4720, 340, 220),
      B(5020, 400, 200), B(5320, 340, 220), B(5600, 400, 200),
      P(3300, 250, 120), P(3520, 190, 120), P(3760, 250, 120),
      P(4000, 190, 120), P(4240, 250, 120), P(4480, 190, 120),
      P(4720, 250, 120), P(4960, 190, 120), P(5200, 250, 120),
      P(5440, 300, 140), P(5640, 360, 140)
    ],
    enemies: [
      E('walker', 260, GROUND), E('walker', 850, GROUND), E('walker', 1480, GROUND),
      E('walker', 2080, GROUND), E('walker', 2700, GROUND), E('walker', 3300, GROUND),
      E('walker', 3950, GROUND), E('walker', 4600, GROUND), E('walker', 5250, GROUND),
      E('walker', 5400, 340, 80),
      E('flyer', 420, 280), E('flyer', 900, 220), E('flyer', 1350, 260),
      E('flyer', 1900, 220), E('flyer', 2400, 280), E('flyer', 3000, 220),
      E('flyer', 3600, 250), E('flyer', 4200, 200), E('flyer', 4900, 240), E('flyer', 5500, 220),
      E('spitter', 520, 250, 55), E('spitter', 1220, 240, 55),
      E('spitter', 1960, 240, 55), E('spitter', 2680, 260, 55),
      E('spitter', 3560, 340, 55), E('spitter', 4460, 340, 55), E('spitter', 5350, 340, 55)
    ],
    stars: [S(1235, 155), S(2515, 155), S(5015, 145)],
    pickups: [
      { x: 700, y: 424, type: 'ammo' }, { x: 1520, y: 424, type: 'ammo' },
      { x: 2400, y: 424, type: 'ammo' }, { x: 3400, y: 424, type: 'ammo' },
      { x: 4600, y: 424, type: 'ammo' },
      { x: 1000, y: 215, type: 'hp' }, { x: 2300, y: 215, type: 'hp' },
      { x: 3800, y: 255, type: 'grenade' }, { x: 5000, y: 210, type: 'grenade' },
      { x: 600, y: 222, type: 'coin', amount: 2 }, { x: 2880, y: 222, type: 'coin', amount: 2 },
      { x: 4800, y: 210, type: 'coin', amount: 2 }
    ],
    hazards: [
      { kind: 'trap', x: 900, period: 2.6, phase: 0.2 },
      { kind: 'trap', x: 1500, period: 2.8, phase: 1.0 },
      { kind: 'trap', x: 2200, period: 2.5, phase: 1.7 },
      { kind: 'trap', x: 2900, period: 2.9, phase: 0.5 },
      { kind: 'trap', x: 3600, period: 2.6, phase: 1.4 },
      { kind: 'trap', x: 4300, period: 2.8, phase: 0.9 },
      { kind: 'trap', x: 5000, period: 2.7, phase: 1.8 },
      { kind: 'trap', x: 5600, period: 2.6, phase: 0.3 }
    ],
    boss: { name: 'A Bruxa', hp: 820, w: 104, h: 150, speed: 48, attacks: ['rain', 'orbs', 'dive'], palette: '#7a5a52', eyes: '#d8ef7a', floating: true, fly: true },
    arena: { start: 6120, wall: 6090 }
  },

  /* ============================================================
     5 — RITUAL DA CABEÇA DE BODE (sentido invertido)
     Etapa 1: fogo baixo. Etapa 2: terraços do ritual.
     ============================================================ */
  {
    id: 'bode',
    name: 'Ritual da Cabeça de Bode',
    theme: 'infernal',
    reverse: true,
    width: 6800,
    intro: 'l5i', outro: 'l5o', rescue: 'emanuel',
    objective: 'Siga pelo caminho invertido em duas etapas e derrote a Cabeça de Bode para salvar Emanuel.',
    legend: 'Uma criatura antiga e demoníaca com cabeça de carneiro que surgiu após uma família quebrar um pacto feito para conseguir riquezas. O espírito maligno destruiu a residência e amaldiçoou o terreno, impedindo que qualquer pessoa consiga viver ali novamente.',
    stage2: { x: 3500 },
    stage2Sub: 'O ritual se intensifica. Fuja das chamas pelos terraços.',
    platforms: [
      G(0, 640), G(780, 520), G(1450, 500), G(2080, 520), G(2740, 520),
      G(3400, 560), G(4100, 520), G(4760, 540), G(5440, 1360),
      ...RUN(170, 380, 2, 180, 120),
      ...RUN(520, 320, 3, 185, 120),
      ...RUN(1080, 260, 3, 185, 120),
      ...RUN(1640, 310, 3, 185, 120),
      ...RUN(2200, 250, 3, 185, 120),
      ...RUN(2760, 300, 3, 185, 120),
      ...RUN(3320, 260, 2, 185, 120),
      B(3400, 400, 220), B(3700, 350, 200), B(4000, 400, 220),
      B(4300, 340, 220), B(4600, 390, 220), B(4900, 340, 220), B(5200, 400, 220),
      ...RUN(3450, 250, 2, 190, 120),
      ...RUN(3830, 200, 2, 190, 120),
      ...RUN(4210, 250, 2, 190, 120),
      ...RUN(4590, 200, 2, 190, 120),
      ...RUN(4970, 250, 2, 190, 120),
      ...RUN(5350, 310, 2, 190, 120), P(5530, 370, 140)
    ],
    enemies: [
      E('walker', 260, GROUND), E('walker', 900, GROUND), E('walker', 1560, GROUND),
      E('walker', 2200, GROUND), E('walker', 2850, GROUND), E('walker', 3500, GROUND),
      E('walker', 4180, GROUND), E('walker', 4880, GROUND), E('walker', 5500, GROUND),
      E('walker', 3760, 350, 80), E('walker', 4660, 390, 80),
      E('flyer', 460, 280), E('flyer', 1120, 240), E('flyer', 1650, 280),
      E('flyer', 2300, 240), E('flyer', 2950, 260), E('flyer', 3650, 220),
      E('flyer', 4400, 200), E('flyer', 5100, 240),
      E('spitter', 520, 320, 55), E('spitter', 1200, 260, 55),
      E('spitter', 2000, 250, 55), E('spitter', 2900, 300, 55),
      E('spitter', 4300, 340, 55), E('spitter', 5200, 400, 55)
    ],
    stars: [S(1145, 215), S(2265, 205), S(5045, 205)],
    pickups: [
      { x: 760, y: 424, type: 'ammo' }, { x: 1700, y: 424, type: 'ammo' },
      { x: 2900, y: 424, type: 'ammo' }, { x: 4300, y: 424, type: 'ammo' },
      { x: 1200, y: 215, type: 'hp' }, { x: 2520, y: 215, type: 'hp' },
      { x: 3900, y: 310, type: 'grenade' }, { x: 5000, y: 210, type: 'grenade' },
      { x: 300, y: 312, type: 'coin', amount: 2 }, { x: 2220, y: 212, type: 'coin', amount: 2 },
      { x: 4620, y: 212, type: 'coin', amount: 2 }
    ],
    hazards: [
      { kind: 'vent', x: 600, period: 2.8, phase: 0.0 },
      { kind: 'vent', x: 1300, period: 2.6, phase: 1.0 },
      { kind: 'vent', x: 2000, period: 3.0, phase: 1.8 },
      { kind: 'vent', x: 2700, period: 2.7, phase: 0.6 },
      { kind: 'vent', x: 3500, period: 2.9, phase: 2.2 },
      { kind: 'vent', x: 4300, period: 2.6, phase: 1.3 },
      { kind: 'vent', x: 5100, period: 2.8, phase: 0.8 }
    ],
    boss: { name: 'Cabeça de Bode', hp: 980, w: 134, h: 174, speed: 58, attacks: ['blink', 'rain', 'wave', 'pillars'], palette: '#5a2a1e', eyes: '#ff9a3a' },
    arena: { start: 5920, wall: 5890 }
  },

  /* ============================================================
     6 — HOSPITAL ABANDONADO
     Etapa 1: corredores e macas. Etapa 2: andar superior.
     ============================================================ */
  {
    id: 'hospital',
    name: 'Hospital Abandonado',
    theme: 'hospital',
    themeZones: [{ x: 0, theme: 'forest' }, { x: 1400, theme: 'hospital' }],
    width: 7300,
    intro: 'l6i', outro: 'l6o', rescue: 'roma',
    objective: 'Três etapas: chegue ao hospital, cruze os corredores e derrote o Fantasma para salvar Moonskull.',
    legend: 'Espírito ligado a um antigo hospital desativado marcado por décadas de dor, sofrimento e diversas mortes. As almas presas nos corredores escuros e no necrotério assombram o prédio em ruínas e atacam os invasores.',
    stages: [
      { x: 1400, title: 'ETAPA 2', sub: 'Dentro do hospital: os corredores já têm donos. Cuidado com os pacientes.', theme: 'hospital' },
      { x: 3900, title: 'ETAPA 3', sub: 'Três caminhos: baixo, reto ou alto. O Fantasma ataca mais rápido.', theme: 'hospital' }
    ],
    platforms: [
      G(0, 700), G(840, 540), G(1540, 540), G(2240, 540), G(2940, 560),
      G(3660, 540), G(4360, 540), G(5060, 560), G(5780, 1520),
      ...RUN(180, 370, 3, 190, 130),
      ...RUN(810, 310, 3, 190, 130),
      ...RUN(1440, 370, 3, 190, 130),
      ...RUN(2070, 310, 3, 190, 130),
      ...RUN(2700, 370, 3, 190, 130),
      ...RUN(3330, 310, 2, 190, 130),
      B(3660, 400, 220), B(3960, 350, 220), B(4260, 400, 220),
      B(4560, 350, 220), B(4860, 400, 220), B(5160, 350, 220),
      B(5460, 400, 220), B(5760, 390, 200),
      /* etapa 3: caminho de baixo (lajes rebaixadas entre os vãos) */
      B(4180, 432, 190), B(4880, 432, 190), B(5580, 432, 190),
      ...RUN(3700, 250, 2, 190, 120),
      ...RUN(4080, 200, 2, 190, 120),
      ...RUN(4460, 250, 2, 190, 120),
      ...RUN(4840, 200, 2, 190, 120),
      ...RUN(5220, 250, 2, 190, 120),
      ...RUN(5600, 300, 2, 190, 120), P(5900, 360, 160)
    ],
    enemies: [
      /* etapa 1 (fora do hospital): nenhum inimigo, só a caminhada até a porta */
      E('walker', 1580, GROUND), E('walker', 2300, GROUND), E('walker', 3000, GROUND),
      E('walker', 3720, GROUND), E('walker', 4420, GROUND), E('walker', 5120, GROUND),
      E('walker', 5820, GROUND),
      E('walker', 3960, 350, 80), E('walker', 4860, 400, 80),
      E('patient', 2050, GROUND), E('patient', 2750, GROUND), E('patient', 3350, GROUND),
      E('patient', 4100, GROUND), E('patient', 4750, GROUND), E('patient', 5480, GROUND),
      E('patient', 6100, GROUND, 90),
      E('spitter', 1750, 370, 55), E('spitter', 2600, 370, 55),
      E('spitter', 3300, 310, 55), E('spitter', 4300, 400, 55), E('spitter', 5460, 400, 55),
      E('flyer', 1900, 250), E('flyer', 2650, 270), E('flyer', 3400, 250),
      E('flyer', 4100, 220), E('flyer', 5300, 220)
    ],
    stars: [S(865, 265), S(2125, 265), S(4895, 155)],
    pickups: [
      { x: 760, y: 424, type: 'ammo' }, { x: 1700, y: 424, type: 'ammo' },
      { x: 3000, y: 424, type: 'ammo' }, { x: 4500, y: 424, type: 'ammo' },
      { x: 920, y: 270, type: 'hp' }, { x: 2400, y: 270, type: 'hp' },
      { x: 4000, y: 310, type: 'grenade' }, { x: 5200, y: 310, type: 'grenade' },
      { x: 480, y: 332, type: 'coin', amount: 2 }, { x: 2080, y: 272, type: 'coin', amount: 2 },
      { x: 4760, y: 250, type: 'coin', amount: 2 }
    ],
    hazards: [
      { kind: 'trap', x: 1000, period: 2.6, phase: 0.3 },
      { kind: 'trap', x: 1700, period: 2.8, phase: 1.1 },
      { kind: 'trap', x: 2500, period: 2.5, phase: 1.9 },
      { kind: 'trap', x: 3300, period: 2.9, phase: 0.6 },
      { kind: 'trap', x: 3900, period: 2.6, phase: 1.5 },
      { kind: 'trap', x: 4700, period: 2.8, phase: 0.9 },
      { kind: 'trap', x: 5500, period: 2.7, phase: 1.7 },
      { kind: 'trap', x: 6100, period: 2.5, phase: 0.4 }
    ],
    boss: { name: 'O Fantasma', hp: 900, w: 110, h: 160, speed: 54, fast: true, attacks: ['blink', 'orbs', 'rain', 'summon'], palette: '#8aa6b8', eyes: '#d8f6ff', floating: true },
    arena: { start: 6420, wall: 6390 }
  },

  /* ============================================================
     7 — TERRITÓRIO DO VELHO SATÂNICO
     Etapa 1: mata em chamas. Etapa 2: terraços do ritual.
     ============================================================ */
  {
    id: 'inferno',
    name: 'Território do Velho Satânico',
    theme: 'infernal',
    width: 7000,
    intro: 'l7i', outro: 'l7o', rescue: 'renan',
    objective: 'Atravesse a mata em chamas em duas etapas e derrote o Velho Satânico para resgatar Boto BC.',
    legend: 'Um antigo morador de um sítio isolado que praticava rituais satânicos em vida. Após sua morte, vizinhos invadiram e saquearam sua casa, mas todos os envolvidos acabaram morrendo amaldiçoados. Seu espírito vingativo permanece protegendo a propriedade.',
    stage2: { x: 3600 },
    stage2Sub: 'O círculo se fecha. Passe pelos terraços antes que o fogo suba.',
    platforms: [
      G(0, 660), G(800, 520), G(1460, 500), G(2120, 520), G(2800, 520),
      G(3480, 560), G(4200, 520), G(4880, 520), G(5560, 1440),
      ...RUN(170, 380, 2, 180, 120),
      ...RUN(520, 320, 3, 185, 120),
      ...RUN(1080, 260, 3, 185, 120),
      ...RUN(1640, 310, 3, 185, 120),
      ...RUN(2200, 250, 3, 185, 120),
      ...RUN(2760, 300, 3, 185, 120),
      ...RUN(3320, 250, 2, 185, 120),
      B(3480, 400, 220), B(3780, 350, 200), B(4080, 400, 220),
      B(4380, 340, 220), B(4680, 390, 220), B(4980, 340, 220), B(5280, 400, 220),
      ...RUN(3520, 250, 2, 190, 120),
      ...RUN(3900, 200, 2, 190, 120),
      ...RUN(4280, 250, 2, 190, 120),
      ...RUN(4660, 200, 2, 190, 120),
      ...RUN(5040, 250, 2, 190, 120),
      ...RUN(5420, 300, 2, 190, 120), P(5620, 370, 140)
    ],
    enemies: [
      E('walker', 260, GROUND), E('walker', 900, GROUND), E('walker', 1560, GROUND),
      E('walker', 2220, GROUND), E('walker', 2900, GROUND), E('walker', 3580, GROUND),
      E('walker', 4260, GROUND), E('walker', 4940, GROUND), E('walker', 5600, GROUND),
      E('walker', 3840, 350, 80), E('walker', 4740, 390, 80),
      E('flyer', 460, 280), E('flyer', 1120, 240), E('flyer', 1680, 280),
      E('flyer', 2340, 240), E('flyer', 3000, 260), E('flyer', 3720, 220),
      E('flyer', 4480, 200), E('flyer', 5200, 240),
      E('spitter', 520, 320, 55), E('spitter', 1200, 260, 55),
      E('spitter', 2040, 250, 55), E('spitter', 2940, 300, 55),
      E('spitter', 4380, 340, 55), E('spitter', 5280, 400, 55)
    ],
    stars: [S(875, 265), S(2265, 205), S(5095, 205)],
    pickups: [
      { x: 720, y: 424, type: 'ammo' }, { x: 1800, y: 424, type: 'ammo' },
      { x: 3000, y: 424, type: 'ammo' }, { x: 4300, y: 424, type: 'ammo' },
      { x: 1300, y: 215, type: 'hp' }, { x: 2420, y: 215, type: 'hp' },
      { x: 3980, y: 310, type: 'grenade' }, { x: 5100, y: 210, type: 'grenade' },
      { x: 280, y: 312, type: 'coin', amount: 2 }, { x: 2140, y: 212, type: 'coin', amount: 2 },
      { x: 4780, y: 212, type: 'coin', amount: 2 }
    ],
    hazards: [
      { kind: 'vent', x: 650, period: 2.8, phase: 0.0 },
      { kind: 'vent', x: 1350, period: 2.6, phase: 1.0 },
      { kind: 'vent', x: 2050, period: 3.0, phase: 1.8 },
      { kind: 'vent', x: 2800, period: 2.7, phase: 0.6 },
      { kind: 'vent', x: 3550, period: 2.9, phase: 2.2 },
      { kind: 'vent', x: 4350, period: 2.6, phase: 1.3 },
      { kind: 'vent', x: 5150, period: 2.8, phase: 0.8 }
    ],
    boss: { name: 'O Velho Satânico', hp: 1000, w: 134, h: 174, speed: 52, attacks: ['blink', 'pillars', 'summon', 'rain'], palette: '#6a2a1a', eyes: '#ffb03a' },
    arena: { start: 6120, wall: 6090 }
  },

  /* ============================================================
     8 — CAMPO DO ESPANTALHO
     Etapa 1: milharal baixo. Etapa 2: celeiros e fardos altos.
     ============================================================ */
  {
    id: 'espantalho',
    name: 'Campo do Espantalho',
    theme: 'farm',
    width: 6900,
    intro: 'l8i', outro: 'l8o', rescue: null,
    objective: 'Cruze o milharal em duas etapas e derrote o Espantalho.',
    legend: 'Um boneco amaldiçoado que ganha vida durante a noite no meio de plantações e milharais. Mesmo que alguém tente removê-lo ou destruí-lo, ele sempre retorna ao seu lugar de origem para perseguir quem se atreve a entrar na lavoura no escuro.',
    stage2: { x: 3450 },
    stage2Sub: 'O milharal se fecha. Corte pelo chão ou suba nos fardos.',
    platforms: [
      G(0, 760), G(900, 560), G(1600, 560), G(2300, 560), G(3000, 560),
      G(3700, 560), G(4400, 560), G(5100, 560), G(5800, 1100),
      ...RUN(180, 380, 3, 190, 130),
      ...RUN(790, 320, 3, 190, 130),
      ...RUN(1400, 260, 3, 190, 130),
      ...RUN(2010, 320, 3, 190, 130),
      ...RUN(2620, 260, 3, 190, 130),
      ...RUN(3230, 320, 2, 190, 130),
      B(3700, 400, 220), B(4000, 350, 220), B(4300, 400, 220),
      B(4600, 350, 220), B(4900, 400, 220), B(5200, 350, 220), B(5500, 400, 220),
      ...RUN(3740, 250, 2, 190, 120),
      ...RUN(4120, 200, 2, 190, 120),
      ...RUN(4500, 250, 2, 190, 120),
      ...RUN(4880, 200, 2, 190, 120),
      ...RUN(5260, 250, 2, 190, 120),
      ...RUN(5620, 310, 2, 190, 120), P(5800, 370, 140)
    ],
    enemies: [
      E('walker', 340, GROUND), E('walker', 1000, GROUND), E('walker', 1700, GROUND),
      E('walker', 2400, GROUND), E('walker', 3100, GROUND), E('walker', 3800, GROUND),
      E('walker', 4500, GROUND), E('walker', 5200, GROUND), E('walker', 5850, GROUND),
      E('walker', 4000, 350, 90), E('walker', 4900, 400, 90), E('walker', 5200, 350, 90),
      E('flyer', 620, 300), E('flyer', 1400, 260), E('flyer', 2200, 280),
      E('flyer', 2960, 260), E('flyer', 3900, 220), E('flyer', 4700, 220),
      E('flyer', 5500, 260),
      E('spitter', 520, 320, 60), E('spitter', 1300, 260, 55),
      E('spitter', 2080, 320, 55), E('spitter', 2840, 260, 55),
      E('spitter', 4300, 400, 55), E('spitter', 5500, 400, 55)
    ],
    stars: [S(845, 275), S(1455, 215), S(4935, 155)],
    pickups: [
      { x: 820, y: 424, type: 'ammo' }, { x: 1900, y: 424, type: 'ammo' },
      { x: 3100, y: 424, type: 'ammo' }, { x: 4700, y: 424, type: 'ammo' },
      { x: 860, y: 280, type: 'hp' }, { x: 2300, y: 220, type: 'hp' },
      { x: 4050, y: 310, type: 'grenade' }, { x: 5300, y: 310, type: 'grenade' },
      { x: 560, y: 342, type: 'coin', amount: 2 }, { x: 2360, y: 222, type: 'coin', amount: 2 },
      { x: 4860, y: 212, type: 'coin', amount: 2 }
    ],
    hazards: [
      { kind: 'trap', x: 1100, period: 2.6, phase: 0.2 },
      { kind: 'trap', x: 1900, period: 2.8, phase: 1.1 },
      { kind: 'trap', x: 2600, period: 2.5, phase: 1.9 },
      { kind: 'trap', x: 3300, period: 2.9, phase: 0.6 },
      { kind: 'trap', x: 4000, period: 2.6, phase: 1.4 },
      { kind: 'trap', x: 4700, period: 2.8, phase: 0.9 },
      { kind: 'trap', x: 5400, period: 2.7, phase: 1.7 }
    ],
    boss: { name: 'O Espantalho', hp: 1080, w: 118, h: 170, speed: 44, attacks: ['claw', 'crows', 'summon'], palette: '#7a5a2a', eyes: '#ffcc66' },
    arena: { start: 6020, wall: 5990 }
  },

  /* ============================================================
     9 — CAVERNA DA MÃE DO OURO
     Etapa 1: floresta. Etapa 2: caverna dourada, armadilhas,
     besouros e o guardião sacerdote.
     ============================================================ */
  {
    id: 'ouro',
    name: 'Caverna da Mãe do Ouro',
    theme: 'gold',
    themeZones: [{ x: 0, theme: 'forest' }, { x: 3100, theme: 'gold' }],
    width: 7400,
    intro: 'l9i', outro: 'final', rescue: null,
    objective: 'Na superfície, ache o túnel descendente. Na caverna, cuidado com os besouros de ouro e derrote a Mãe do Ouro.',
    legend: 'Entidade do folclore que se manifesta como uma intensa bola de fogo voando sobre a floresta em direção a riachos e cavernas onde esconde suas riquezas. Ela protege o ouro guardado nas pedras e amaldiçoa ou persegue qualquer pessoa gananciosa que tente tocar em seu tesouro.',
    stages: [
      { x: 3100, title: 'ETAPA 2', sub: 'O túnel desce para a caverna dourada. Os besouros de ouro atacam.', theme: 'gold' }
    ],
    platforms: [
      G(0, 700), G(840, 520), G(1500, 520), G(2160, 520), G(2820, 520),
      G(3480, 540), G(4160, 520), G(4820, 540), G(5500, 1900),
      ...RUN(170, 380, 2, 180, 120),
      ...RUN(520, 320, 3, 185, 120),
      ...RUN(1080, 260, 3, 185, 120),
      ...RUN(1640, 310, 3, 185, 120),
      ...RUN(2200, 260, 3, 185, 120),
      ...RUN(2760, 310, 3, 185, 120),
      ...RUN(3320, 260, 2, 185, 120),
      /* túnel descendente para a caverna (etapa 2) */
      P(2860, 420, 150), P(3010, 438, 130), P(3140, 452, 140),
      B(3480, 400, 220), B(3780, 350, 200), B(4080, 400, 220),
      B(4380, 340, 220), B(4680, 390, 220), B(4980, 340, 220),
      B(5280, 400, 220), B(5580, 350, 220), B(5880, 400, 240),
      ...RUN(3520, 250, 2, 190, 120),
      ...RUN(3900, 200, 2, 190, 120),
      ...RUN(4280, 250, 2, 190, 120),
      ...RUN(4660, 200, 2, 190, 120),
      ...RUN(5040, 250, 2, 190, 120),
      ...RUN(5420, 200, 2, 190, 120),
      ...RUN(5800, 250, 2, 190, 120),
      P(6040, 320, 140), P(6200, 390, 120)
    ],
    enemies: [
      E('walker', 260, GROUND), E('walker', 900, GROUND), E('walker', 1580, GROUND),
      E('walker', 2250, GROUND), E('walker', 2950, GROUND), E('walker', 3580, GROUND),
      E('walker', 4250, GROUND), E('walker', 4950, GROUND), E('walker', 5650, GROUND),
      E('walker', 3840, 350, 80), E('walker', 4740, 390, 80), E('walker', 5640, 350, 80),
      E('flyer', 500, 300), E('flyer', 1150, 260), E('flyer', 1800, 280),
      E('flyer', 2450, 250), E('flyer', 3100, 280), E('flyer', 3750, 220),
      E('flyer', 4500, 200), E('flyer', 5250, 240), E('flyer', 5900, 220),
      E('spitter', 520, 260, 55), E('spitter', 1740, 240, 55),
      E('spitter', 2400, 240, 55), E('spitter', 3060, 240, 55),
      E('spitter', 4400, 340, 55), E('spitter', 5300, 400, 55),
      E('beetle', 3220, GROUND), E('beetle', 3500, GROUND), E('beetle', 3900, GROUND),
      E('beetle', 4300, GROUND), E('beetle', 4800, GROUND), E('beetle', 5480, GROUND),
      E('beetle', 6120, GROUND),
      E('priest', 6180, GROUND, 0)
    ],
    stars: [S(1145, 215), S(2285, 215), S(5475, 155)],
    pickups: [
      { x: 760, y: 424, type: 'ammo' }, { x: 2000, y: 424, type: 'ammo' },
      { x: 3400, y: 424, type: 'ammo' }, { x: 4800, y: 424, type: 'ammo' },
      { x: 1480, y: 265, type: 'hp' }, { x: 2800, y: 265, type: 'hp' },
      { x: 2400, y: 215, type: 'grenade' }, { x: 5060, y: 210, type: 'grenade' },
      { x: 560, y: 232, type: 'coin', amount: 2 }, { x: 2440, y: 212, type: 'coin', amount: 2 },
      { x: 5440, y: 162, type: 'coin', amount: 2 }
    ],
    hazards: [
      { kind: 'trap', x: 2400, period: 2.8, phase: 0.0 },
      { kind: 'trap', x: 3000, period: 2.6, phase: 0.9 },
      { kind: 'trap', x: 3600, period: 2.9, phase: 1.6 },
      { kind: 'trap', x: 4300, period: 2.7, phase: 0.4 },
      { kind: 'trap', x: 5000, period: 2.5, phase: 1.2 },
      { kind: 'trap', x: 5700, period: 2.8, phase: 1.9 },
      { kind: 'trap', x: 6300, period: 2.6, phase: 0.7 }
    ],
    boss: { name: 'A Mãe do Ouro', hp: 1150, w: 140, h: 168, speed: 56, attacks: ['rain', 'orbs', 'pillars'], palette: '#c79a2e', eyes: '#fff0a0' },
    arena: { start: 6520, wall: 6490 }
  }
];

/* Armas secretas: uma em cada fase, escondida nos caminhos altos.
   Alternam entre AK-47 (rajada rápida) e 12 Doze (quatro balas por tiro). */
const SECRET_WEAPONS = {
  floresta:   { type: 'weapon_ak',   x: 5195, y: 245 },
  covil:      { type: 'weapon_doze', x: 5155, y: 245 },
  casarao:    { type: 'weapon_ak',   x: 5035, y: 275 },
  bruxa:      { type: 'weapon_doze', x: 5015, y: 185 },
  bode:       { type: 'weapon_ak',   x: 5045, y: 245 },
  hospital:   { type: 'weapon_doze', x: 4895, y: 195 },
  inferno:    { type: 'weapon_ak',   x: 5095, y: 245 },
  espantalho: { type: 'weapon_doze', x: 4935, y: 195 },
  ouro:       { type: 'weapon_ak',   x: 5475, y: 195 }
};
for (const def of LEVELS) {
  const sw = SECRET_WEAPONS[def.id];
  if (!sw) continue;
  def.pickups = def.pickups || [];
  if (!def.pickups.some(p => p.type === sw.type)) def.pickups.push(Object.assign({}, sw));
}

const CHAPTER_UNLOCKS = ['renato','william','tiagao','miguel','leo','emanuel','roma','renan','renan'];

/* Fase 5 percorre o caminho no sentido oposto ao habitual:
   o mapa inteiro é espelhado para começar à direita e seguir para a esquerda. */
for (const def of LEVELS) {
  if (!def.reverse) continue;
  const w = def.width;
  def.platforms = def.platforms.map(p => Object.assign({}, p, { x: w - p.x - p.w }));
  def.enemies = def.enemies.map(e => Object.assign({}, e, { x: w - e.x }));
  def.stars = def.stars.map(s => Object.assign({}, s, { x: w - s.x }));
  def.pickups = (def.pickups || []).map(p => Object.assign({}, p, { x: w - p.x }));
  def.hazards = (def.hazards || []).map(h => Object.assign({}, h, { x: w - h.x }));
  def.arena = Object.assign({}, def.arena, { start: w - def.arena.start, wall: w - def.arena.wall });
  if (def.stage2) def.stage2 = Object.assign({}, def.stage2, { x: w - def.stage2.x });
}

/* ============================================================
   Saneamento do terreno (roda depois do espelhamento):
   - barrancos sólidos ficam apoiados no chão, nunca flutuando sobre
     um vão (o antigo "morrinho nascendo no buraco");
   - inimigos não nascem dentro de barrancos nem caem em abismos;
   - itens de chão não ficam em cima das armadilhas de espinhos.
   ============================================================ */
function levelGroundSpans(plats) {
  const spans = [];
  for (const p of plats) {
    if (p.type === 'solid' && p.y === GROUND) spans.push([p.x, p.x + p.w]);
  }
  spans.sort((a, b) => a[0] - b[0]);
  const merged = [];
  for (const s of spans) {
    const last = merged[merged.length - 1];
    if (last && s[0] <= last[1] + 1) last[1] = Math.max(last[1], s[1]);
    else merged.push([s[0], s[1]]);
  }
  return merged;
}
function onGroundSpans(spans, x) {
  for (const s of spans) if (x >= s[0] - 0.5 && x <= s[1] + 0.5) return true;
  return false;
}
function nearestGroundX(spans, x) {
  let best = null;
  for (const s of spans) {
    const cx = Math.min(Math.max(x, s[0] + 20), s[1] - 20);
    const d = Math.abs(cx - x);
    if (!best || d < best.d) best = { x: cx, d };
  }
  return best ? best.x : x;
}
function sanitizeLevelTerrain(def) {
  const spans = levelGroundSpans(def.platforms);

  /* 1. barrancos: mantém só a parte apoiada pelo chão. Blocos que
     ficavam inteiros dentro de um vão são descartados. */
  const kept = [];
  for (const pl of def.platforms) {
    if (pl.type !== 'solid' || pl.y >= GROUND) { kept.push(pl); continue; }
    const pieces = [];
    for (const s of spans) {
      const a = Math.max(pl.x, s[0]);
      const b = Math.min(pl.x + pl.w, s[1]);
      if (b - a >= 60) pieces.push([a, b]);
    }
    if (!pieces.length) continue;
    pl.x = pieces[0][0];
    pl.w = pieces[0][1] - pieces[0][0];
    kept.push(pl);
    for (let i = 1; i < pieces.length; i++) {
      kept.push({ x: pieces[i][0], y: pl.y, w: pieces[i][1] - pieces[i][0], h: pl.h, type: 'solid' });
    }
  }
  def.platforms = kept;

  /* 2. inimigos: sobe para o topo do barranco ou sai do vão. Duas
     passadas porque tirar um inimigo do vão pode deixá-lo dentro de
     um barranco que sobrou na borda. */
  for (let pass = 0; pass < 2; pass++) {
    for (const e of def.enemies) {
      if (e.kind === 'flyer') continue;
      let top = null;
      for (const pl of def.platforms) {
        if (pl.type !== 'solid' || pl.y >= GROUND) continue;
        if (e.x >= pl.x && e.x <= pl.x + pl.w && e.y > pl.y + 1 && e.y <= pl.y + pl.h) {
          if (top == null || pl.y < top) top = pl.y;
        }
      }
      if (top != null) { e.y = top; continue; }
      if (e.y < GROUND - 24) {
        let supported = false;
        for (const pl of def.platforms) {
          if (pl.invisible) continue;
          if (e.x >= pl.x && e.x <= pl.x + pl.w && e.y + 8 >= pl.y - 3 && e.y + 8 <= pl.y + pl.h) {
            supported = true; break;
          }
        }
        if (!supported) e.y = GROUND;
      }
      if (e.y >= GROUND - 24 && !onGroundSpans(spans, e.x)) {
        e.x = Math.round(nearestGroundX(spans, e.x));
        e.y = GROUND;
      }
    }
  }

  /* 3. itens: fora de barrancos, longe das armadilhas de espinhos. */
  const traps = (def.hazards || []).filter(h => h.kind === 'trap');
  const clearOfTraps = x => traps.every(t => Math.abs(x - t.x) >= 64);
  const raisedTop = (x, y) => {
    let top = null;
    for (const pl of def.platforms) {
      if (pl.type !== 'solid' || pl.y >= GROUND) continue;
      if (x >= pl.x && x <= pl.x + pl.w && y > pl.y + 2 && y <= pl.y + pl.h) {
        if (top == null || pl.y < top) top = pl.y;
      }
    }
    return top;
  };
  const moveItem = it => {
    if (!it) return;
    let top = raisedTop(it.x, it.y);
    if (top != null) {
      /* item enterrado no barranco: sobe para cima dele */
      it.y = top - 22;
    }
    /* item de chão flutuando sobre um abismo: puxa para o chão mais perto */
    if (it.y >= 400 && !onGroundSpans(spans, it.x)) {
      it.x = Math.round(nearestGroundX(spans, it.x));
      top = raisedTop(it.x, it.y);
      if (top != null) it.y = top - 22;
    }
    if (it.y < 360 || clearOfTraps(it.x)) return;
    let span = null;
    for (const s of spans) if (it.x >= s[0] && it.x <= s[1]) { span = s; break; }
    if (!span) return;
    for (let d = 64; d <= 420; d += 8) {
      for (const dir of [-1, 1]) {
        const nx = Math.round(it.x + dir * d);
        if (nx < span[0] + 16 || nx > span[1] - 16) continue;
        if (clearOfTraps(nx) && raisedTop(nx, it.y) == null) { it.x = nx; return; }
      }
    }
  };
  for (const it of (def.pickups || [])) moveItem(it);
  for (const it of def.stars) moveItem(it);
}
for (const def of LEVELS) sanitizeLevelTerrain(def);

/* Tema do cenário em uma posição X: permite fases que vão de floresta para caverna. */
function levelThemeAt(def, x) {
  if (!def) return 'forest';
  const zones = def.themeZones;
  if (!zones || !zones.length) return def.theme || 'forest';
  let th = zones[0].theme;
  for (let i = 0; i < zones.length; i++) if (x >= zones[i].x) th = zones[i].theme;
  return th;
}
