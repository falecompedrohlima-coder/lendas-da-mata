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
    width: 3600,
    intro: 'l1i', outro: 'l1o', rescue: 'william',
    objective: 'Atravesse a mata e derrote o Corpo Seco para salvar William.',
    legend: 'Em vida, foi um homem extremamente cruel que maltratava e batia na própria mãe. Após morrer, sua alma foi rejeitada tanto pelo céu quanto pelo inferno, e até mesmo a própria terra o expeliu da cova. Condenado a vagar em decomposição sem nunca encontrar descanso, ele assombra florestas e ataca qualquer um que invada seu território.',
    platforms: [
      G(0, 620), G(760, 100), G(920, 360), G(1420, 620), G(2200, 560), G(2920, 680),
      P(220, 350, 140), P(420, 270, 130), P(640, 200, 120),
      P(900, 340, 150), P(1140, 250, 140), P(1320, 170, 120),
      P(1560, 330, 140), P(1760, 250, 130), P(1960, 180, 130),
      P(2320, 340, 150), P(2520, 260, 140), P(2740, 190, 130)
    ],
    enemies: [
      E('walker', 340, GROUND), E('walker', 980, GROUND), E('walker', 1600, GROUND), E('walker', 2360, GROUND), E('walker', 3040, GROUND),
      E('flyer', 520, 300), E('flyer', 1180, 260), E('flyer', 1840, 240), E('flyer', 2580, 270),
      E('spitter', 430, 270, 60), E('spitter', 1760, 250, 55), E('spitter', 2520, 260, 55)
    ],
    stars: [S(690, 158), S(1365, 128), S(2790, 148)],
    pickups: [
      { x: 820, y: 424, type: 'ammo' }, { x: 1650, y: 424, type: 'ammo' },
      { x: 1180, y: 210, type: 'hp' }, { x: 2520, y: 220, type: 'grenade' },
      { x: 470, y: 242, type: 'coin', amount: 2 }, { x: 1985, y: 152, type: 'coin', amount: 2 }
    ],
    boss: { name: 'O Corpo Seco', hp: 560, w: 120, h: 168, speed: 52, attacks: ['claw', 'lunge', 'leap'], palette: '#7f7a74', eyes: '#6a5a4a' },
    arena: { start: 2860, wall: 2830 }
  },
  {
    id: 'covil',
    name: 'Covil da Criatura',
    theme: 'cave',
    themeZones: [{ x: 0, theme: 'forest' }, { x: 1780, theme: 'cave' }],
    width: 3900,
    intro: 'l2i', outro: 'l2o', rescue: 'tiagao',
    objective: 'Desvie das investidas e rajadas da Criatura para salvar Samuelzera.',
    legend: 'Uma entidade misteriosa, agressiva e de aparência monstruosa que habita áreas isoladas de mata fechada. Conhecida por sua força descomunal e comportamento territorial, ela persegue e embosca os exploradores que se aventuram na escuridão da floresta.',
    platforms: [
      G(0, 520), G(640, 420), G(1180, 520), G(1840, 420), G(2380, 520), G(3040, 860),
      P(260, 340, 120), P(520, 260, 110),
      P(760, 340, 120), P(980, 240, 120),
      P(1300, 340, 120), P(1540, 250, 120), P(1700, 170, 110),
      P(1980, 340, 120), P(2200, 260, 120),
      P(2520, 330, 130), P(2760, 240, 130), P(2920, 160, 120)
    ],
    enemies: [
      E('walker', 260, GROUND), E('walker', 860, GROUND), E('walker', 1460, GROUND), E('walker', 2060, GROUND), E('walker', 2600, GROUND), E('walker', 3200, GROUND),
      E('flyer', 420, 320), E('flyer', 1040, 280), E('flyer', 1600, 260), E('flyer', 2260, 300), E('flyer', 2820, 260),
      E('spitter', 980, 240, 50), E('spitter', 1540, 250, 50), E('spitter', 2760, 240, 50)
    ],
    stars: [S(560, 218), S(1745, 128), S(2965, 118)],
    pickups: [
      { x: 700, y: 424, type: 'ammo' }, { x: 1900, y: 424, type: 'ammo' }, { x: 3100, y: 424, type: 'ammo' },
      { x: 1540, y: 210, type: 'hp' }, { x: 2200, y: 220, type: 'grenade' },
      { x: 300, y: 312, type: 'coin', amount: 2 }, { x: 2240, y: 232, type: 'coin', amount: 2 }
    ],
    boss: { name: 'A Criatura', hp: 700, w: 168, h: 118, speed: 62, attacks: ['charge', 'wave', 'orbs', 'pounce'], palette: '#d8d2c8', eyes: '#c44a3a' },
    arena: { start: 3000, wall: 2970 }
  },
  {
    id: 'casarao',
    name: 'Casarão do Coronel',
    theme: 'mansion',
    width: 4100,
    intro: 'l3i', outro: 'l3o', rescue: 'miguel',
    objective: 'Explore o casarão mal-assombrado e derrote o Coronel para salvar Miguel.',
    legend: 'Antigo e ganancioso barão de terras da época da escravidão que assassinou duas mulheres escravizadas para tomar suas propriedades. Como punição, uma feiticeira lançou uma maldição que lhe causou uma morte lenta e agonizante. Sua alma ficou presa para sempre em seu casarão abandonado, assombrando o local.',
    platforms: [
      G(0, 700), G(860, 520), G(1520, 520), G(2200, 600), G(2960, 1140),
      P(300, 350, 150), P(560, 280, 130), P(740, 210, 120),
      P(980, 340, 140), P(1220, 260, 140), P(1420, 340, 120),
      P(1660, 330, 140), P(1900, 250, 140), P(2120, 330, 120),
      P(2360, 340, 150), P(2600, 260, 140), P(2820, 340, 130)
    ],
    enemies: [
      E('walker', 320, GROUND), E('walker', 980, GROUND), E('walker', 1400, GROUND), E('walker', 1760, GROUND), E('walker', 2360, GROUND), E('walker', 3120, GROUND),
      E('spitter', 560, 280, 60), E('spitter', 1220, 260, 55), E('spitter', 1900, 250, 55), E('spitter', 2600, 260, 55),
      E('flyer', 1100, 280), E('flyer', 2000, 260), E('flyer', 2720, 280)
    ],
    stars: [S(790, 168), S(1945, 208), S(2865, 298)],
    pickups: [
      { x: 900, y: 424, type: 'ammo' }, { x: 1700, y: 424, type: 'ammo' }, { x: 3000, y: 424, type: 'ammo' },
      { x: 1220, y: 220, type: 'hp' }, { x: 2360, y: 300, type: 'grenade' },
      { x: 350, y: 322, type: 'coin', amount: 2 }, { x: 2140, y: 302, type: 'coin', amount: 2 }
    ],
    boss: { name: 'O Coronel', hp: 820, w: 118, h: 176, speed: 46, attacks: ['shoot', 'summon', 'lunge'], palette: '#5a3a2a', eyes: '#d8b070' },
    arena: { start: 3200, wall: 3170 }
  },
  {
    id: 'bruxa',
    name: 'Domínio da Bruxa',
    theme: 'witch',
    width: 4200,
    intro: 'l4i', outro: 'l4o', rescue: 'leo',
    objective: 'Enfrente a Bruxa e resgate Guga.',
    legend: 'Uma entidade sombria ligada a rituais ocultos e magia negra que habita uma casa isolada no meio da mata. Ela utiliza maldições e armadilhas sobrenaturais para proteger seu território e punir quem ousa invadir seu domínio.',
    platforms: [
      G(0, 420), G(760, 320), G(1480, 340), G(2280, 320), G(3040, 1160),
      P(260, 340, 120, { amp: 45, speed: 1.2, phase: 0.2 }),
      P(520, 250, 120),
      P(700, 170, 110, { amp: 35, speed: 1.5, phase: 1.1 }),
      P(980, 330, 130, { amp: 55, speed: 1.25, phase: 2.0 }),
      P(1220, 240, 130),
      P(1420, 160, 120, { amp: 40, speed: 1.6, phase: 0.6 }),
      P(1700, 330, 140),
      P(1940, 240, 130, { amp: 50, speed: 1.35, phase: 2.6 }),
      P(2180, 160, 120),
      P(2460, 330, 130, { amp: 45, speed: 1.45, phase: 1.8 }),
      P(2700, 240, 130),
      P(2920, 160, 120, { amp: 35, speed: 1.7, phase: 0.9 })
    ],
    enemies: [
      E('walker', 180, GROUND), E('walker', 900, GROUND), E('walker', 1640, GROUND), E('walker', 2420, GROUND), E('walker', 3200, GROUND),
      E('flyer', 360, 280), E('flyer', 860, 220), E('flyer', 1320, 260), E('flyer', 1860, 220), E('flyer', 2360, 280), E('flyer', 2860, 220), E('flyer', 3320, 260),
      E('spitter', 520, 250, 45), E('spitter', 1220, 240, 50), E('spitter', 1940, 240, 50), E('spitter', 2700, 240, 50)
    ],
    stars: [S(745, 128), S(1465, 118), S(2965, 118)],
    pickups: [
      { x: 840, y: 424, type: 'ammo' }, { x: 1760, y: 424, type: 'ammo' }, { x: 3160, y: 424, type: 'ammo' },
      { x: 1220, y: 200, type: 'hp' }, { x: 2700, y: 200, type: 'grenade' },
      { x: 560, y: 222, type: 'coin', amount: 2 }, { x: 2220, y: 132, type: 'coin', amount: 2 }
    ],
    boss: { name: 'A Bruxa', hp: 820, w: 104, h: 150, speed: 48, attacks: ['rain', 'orbs', 'dive'], palette: '#7a5a52', eyes: '#d8ef7a', floating: true, fly: true },
    arena: { start: 3320, wall: 3290 }
  },
  {
    id: 'bode',
    name: 'Ritual da Cabeça de Bode',
    theme: 'infernal',
    reverse: true,
    width: 4300,
    intro: 'l5i', outro: 'l5o', rescue: 'emanuel',
    objective: 'Atravesse o ritual em chamas e derrote a Cabeça de Bode para salvar Emanuel.',
    legend: 'Uma criatura antiga e demoníaca com cabeça de carneiro que surgiu após uma família quebrar um pacto feito para conseguir riquezas. O espírito maligno destruiu a residência e amaldiçoou o terreno, impedindo que qualquer pessoa consiga viver ali novamente.',
    platforms: [
      G(0, 520), G(700, 380), G(1260, 420), G(1860, 380), G(2420, 420), G(3020, 1280),
      P(260, 340, 130), P(520, 250, 120), P(700, 170, 100),
      P(960, 330, 130), P(1200, 240, 130), P(1440, 160, 110),
      P(1700, 330, 130), P(1940, 240, 130), P(2180, 160, 110),
      P(2520, 330, 130), P(2760, 240, 130), P(2940, 160, 110)
    ],
    enemies: [
      E('walker', 240, GROUND), E('walker', 860, GROUND), E('walker', 1420, GROUND), E('walker', 2000, GROUND), E('walker', 2580, GROUND), E('walker', 3200, GROUND),
      E('flyer', 460, 280), E('flyer', 1120, 240), E('flyer', 1640, 280), E('flyer', 2100, 240), E('flyer', 2860, 260),
      E('spitter', 520, 250, 50), E('spitter', 1200, 240, 50), E('spitter', 1940, 240, 50), E('spitter', 2760, 240, 50)
    ],
    stars: [S(565, 208), S(1485, 118), S(2985, 118)],
    pickups: [
      { x: 760, y: 424, type: 'ammo' }, { x: 1700, y: 424, type: 'ammo' }, { x: 3100, y: 424, type: 'ammo' },
      { x: 1200, y: 200, type: 'hp' }, { x: 2520, y: 290, type: 'hp' },
      { x: 1940, y: 200, type: 'grenade' },
      { x: 300, y: 312, type: 'coin', amount: 2 }, { x: 2220, y: 132, type: 'coin', amount: 2 }
    ],
    hazards: [
      { kind: 'vent', x: 420, period: 2.8, phase: 0.0 },
      { kind: 'vent', x: 980, period: 2.6, phase: 1.1 },
      { kind: 'vent', x: 1600, period: 3.0, phase: 0.7 },
      { kind: 'vent', x: 2260, period: 2.7, phase: 1.9 },
      { kind: 'vent', x: 2860, period: 2.9, phase: 0.4 }
    ],
    boss: { name: 'Cabeça de Bode', hp: 980, w: 134, h: 174, speed: 58, attacks: ['blink', 'rain', 'wave', 'pillars'], palette: '#5a2a1e', eyes: '#ff9a3a' },
    arena: { start: 3320, wall: 3290 }
  },
  {
    id: 'hospital',
    name: 'Hospital Abandonado',
    theme: 'hospital',
    width: 4400,
    intro: 'l6i', outro: 'l6o', rescue: 'roma',
    objective: 'Cruze os corredores do hospital abandonado e derrote o Fantasma para salvar Moonskull.',
    legend: 'Espírito ligado a um antigo hospital desativado marcado por décadas de dor, sofrimento e diversas mortes. As almas presas nos corredores escuros e no necrotério assombram o prédio em ruínas e atacam os invasores.',
    platforms: [
      G(0, 680), G(820, 560), G(1520, 560), G(2220, 560), G(2920, 1480),
      P(260, 350, 150), P(520, 280, 140), P(700, 350, 120),
      P(980, 340, 150), P(1240, 260, 140), P(1440, 340, 120),
      P(1680, 340, 150), P(1940, 260, 140), P(2140, 340, 120),
      P(2380, 340, 150), P(2640, 260, 140), P(2840, 340, 120)
    ],
    enemies: [
      E('walker', 300, GROUND), E('walker', 980, GROUND), E('walker', 1660, GROUND), E('walker', 2360, GROUND), E('walker', 3060, GROUND),
      E('flyer', 480, 300), E('flyer', 1120, 260), E('flyer', 1820, 280), E('flyer', 2520, 260), E('flyer', 3220, 280),
      E('spitter', 520, 280, 55), E('spitter', 1240, 260, 55), E('spitter', 1940, 260, 55), E('spitter', 2640, 260, 55)
    ],
    stars: [S(565, 238), S(1985, 218), S(2885, 298)],
    pickups: [
      { x: 860, y: 424, type: 'ammo' }, { x: 1720, y: 424, type: 'ammo' }, { x: 3000, y: 424, type: 'ammo' },
      { x: 1240, y: 220, type: 'hp' }, { x: 2380, y: 300, type: 'hp' },
      { x: 1940, y: 220, type: 'grenade' },
      { x: 320, y: 322, type: 'coin', amount: 2 }, { x: 2180, y: 312, type: 'coin', amount: 2 }
    ],
    boss: { name: 'O Fantasma', hp: 900, w: 110, h: 160, speed: 54, attacks: ['blink', 'orbs', 'rain', 'summon'], palette: '#8aa6b8', eyes: '#d8f6ff', floating: true },
    arena: { start: 3460, wall: 3430 }
  },
  {
    id: 'inferno',
    name: 'Território do Velho Satânico',
    theme: 'infernal',
    width: 4400,
    intro: 'l7i', outro: 'l7o', rescue: 'renan',
    objective: 'Derrote o Velho Satânico e resgate Boto BC.',
    legend: 'Um antigo morador de um sítio isolado que praticava rituais satânicos em vida. Após sua morte, vizinhos invadiram e saquearam sua casa, mas todos os envolvidos acabaram morrendo amaldiçoados. Seu espírito vingativo permanece protegendo a propriedade.',
    platforms: [
      G(0, 480), G(620, 420), G(1180, 420), G(1740, 420), G(2300, 420), G(2860, 1540),
      P(240, 340, 130), P(480, 250, 120),
      P(740, 340, 130), P(980, 240, 120),
      P(1300, 340, 130), P(1540, 240, 120),
      P(1860, 340, 130), P(2100, 240, 120),
      P(2420, 340, 130), P(2660, 240, 120)
    ],
    enemies: [
      E('walker', 220, GROUND), E('walker', 760, GROUND), E('walker', 1320, GROUND), E('walker', 1880, GROUND), E('walker', 2440, GROUND), E('walker', 3000, GROUND),
      E('flyer', 420, 300), E('flyer', 940, 260), E('flyer', 1500, 280), E('flyer', 2060, 250), E('flyer', 2620, 280), E('flyer', 3200, 260),
      E('spitter', 480, 250, 55), E('spitter', 1540, 240, 55), E('spitter', 2100, 240, 55), E('spitter', 2660, 240, 55)
    ],
    stars: [S(525, 208), S(1585, 198), S(2705, 198)],
    pickups: [
      { x: 700, y: 424, type: 'ammo' }, { x: 1800, y: 424, type: 'ammo' }, { x: 3000, y: 424, type: 'ammo' },
      { x: 1300, y: 300, type: 'hp' }, { x: 2420, y: 300, type: 'hp' },
      { x: 2100, y: 200, type: 'grenade' },
      { x: 280, y: 312, type: 'coin', amount: 2 }, { x: 2140, y: 212, type: 'coin', amount: 2 }
    ],
    hazards: [
      { kind: 'vent', x: 360, period: 2.8, phase: 0.0 },
      { kind: 'vent', x: 920, period: 2.6, phase: 1.0 },
      { kind: 'vent', x: 1480, period: 3.0, phase: 1.8 },
      { kind: 'vent', x: 2040, period: 2.7, phase: 0.6 },
      { kind: 'vent', x: 2600, period: 2.9, phase: 2.2 }
    ],
    boss: { name: 'O Velho Satânico', hp: 1000, w: 134, h: 174, speed: 52, attacks: ['blink', 'pillars', 'summon', 'rain'], palette: '#6a2a1a', eyes: '#ffb03a' },
    arena: { start: 3420, wall: 3390 }
  },
  {
    id: 'espantalho',
    name: 'Campo do Espantalho',
    theme: 'farm',
    width: 4300,
    intro: 'l8i', outro: 'l8o', rescue: null,
    objective: 'Cruze o milharal amaldiçoado e derrote o Espantalho.',
    legend: 'Um boneco amaldiçoado que ganha vida durante a noite no meio de plantações e milharais. Mesmo que alguém tente removê-lo ou destruí-lo, ele sempre retorna ao seu lugar de origem para perseguir quem se atreve a entrar na lavoura no escuro.',
    platforms: [
      G(0, 760), G(900, 600), G(1660, 600), G(2420, 600), G(3180, 1120),
      P(260, 350, 140), P(520, 280, 130), P(780, 210, 120),
      P(1040, 340, 140), P(1300, 260, 130), P(1560, 340, 130),
      P(1820, 340, 140), P(2080, 260, 130), P(2320, 340, 130),
      P(2580, 340, 140), P(2840, 260, 130), P(3040, 200, 120)
    ],
    enemies: [
      E('walker', 340, GROUND), E('walker', 1040, GROUND), E('walker', 1800, GROUND), E('walker', 2560, GROUND), E('walker', 3320, GROUND),
      E('flyer', 620, 300), E('flyer', 1400, 260), E('flyer', 2200, 280), E('flyer', 2960, 260),
      E('spitter', 520, 280, 60), E('spitter', 1300, 260, 55), E('spitter', 2080, 260, 55), E('spitter', 2840, 260, 55)
    ],
    stars: [S(825, 168), S(2125, 218), S(3085, 158)],
    pickups: [
      { x: 940, y: 424, type: 'ammo' }, { x: 1860, y: 424, type: 'ammo' }, { x: 3220, y: 424, type: 'ammo' },
      { x: 1300, y: 220, type: 'hp' }, { x: 2580, y: 300, type: 'hp' },
      { x: 2080, y: 220, type: 'grenade' },
      { x: 560, y: 252, type: 'coin', amount: 2 }, { x: 2360, y: 312, type: 'coin', amount: 2 }
    ],
    boss: { name: 'O Espantalho', hp: 1080, w: 118, h: 170, speed: 44, attacks: ['claw', 'crows', 'summon'], palette: '#7a5a2a', eyes: '#ffcc66' },
    arena: { start: 3400, wall: 3370 }
  },
  {
    id: 'ouro',
    name: 'Caverna da Mãe do Ouro',
    theme: 'gold',
    themeZones: [{ x: 0, theme: 'forest' }, { x: 1560, theme: 'gold' }],
    width: 4600,
    intro: 'l9i', outro: 'final', rescue: null,
    objective: 'Comece na floresta, atravesse a caverna de armadilhas e derrote a Mãe do Ouro.',
    legend: 'Entidade do folclore que se manifesta como uma intensa bola de fogo voando sobre a floresta em direção a riachos e cavernas onde esconde suas riquezas. Ela protege o ouro guardado nas pedras e amaldiçoa ou persegue qualquer pessoa gananciosa que tente tocar em seu tesouro.',
    platforms: [
      G(0, 560), G(700, 500), G(1360, 500), G(2020, 500), G(2680, 500), G(3340, 1260),
      P(260, 340, 140), P(520, 260, 130),
      P(820, 340, 140), P(1080, 250, 130),
      P(1480, 330, 140), P(1740, 240, 130),
      P(2140, 330, 140), P(2400, 240, 130),
      P(2800, 330, 140), P(3060, 240, 130)
    ],
    enemies: [
      E('walker', 260, GROUND), E('walker', 860, GROUND), E('walker', 1520, GROUND), E('walker', 2180, GROUND), E('walker', 2840, GROUND), E('walker', 3500, GROUND),
      E('flyer', 460, 300), E('flyer', 1020, 260), E('flyer', 1680, 280), E('flyer', 2340, 250), E('flyer', 3000, 280), E('flyer', 3600, 260),
      E('spitter', 520, 260, 55), E('spitter', 1740, 240, 55), E('spitter', 2400, 240, 55), E('spitter', 3060, 240, 55),
      E('beetle', 1420, GROUND), E('beetle', 1920, GROUND), E('beetle', 2280, GROUND), E('beetle', 2700, GROUND), E('beetle', 3160, GROUND),
      E('beetle', 3420, GROUND), E('beetle', 3540, GROUND),
      E('priest', 3380, GROUND, 0)
    ],
    stars: [S(565, 218), S(1785, 198), S(3105, 198)],
    pickups: [
      { x: 760, y: 424, type: 'ammo' }, { x: 2000, y: 424, type: 'ammo' }, { x: 3400, y: 424, type: 'ammo' },
      { x: 1480, y: 290, type: 'hp' }, { x: 2800, y: 290, type: 'hp' },
      { x: 2400, y: 200, type: 'grenade' },
      { x: 560, y: 232, type: 'coin', amount: 2 }, { x: 2440, y: 212, type: 'coin', amount: 2 }
    ],
    hazards: [
      { kind: 'trap', x: 1720, period: 2.8, phase: 0.0 },
      { kind: 'trap', x: 2100, period: 2.6, phase: 0.9 },
      { kind: 'trap', x: 2460, period: 2.9, phase: 1.6 },
      { kind: 'trap', x: 2880, period: 2.7, phase: 0.4 },
      { kind: 'trap', x: 3240, period: 2.5, phase: 1.2 }
    ],
    boss: { name: 'A Mãe do Ouro', hp: 1150, w: 140, h: 168, speed: 56, attacks: ['rain', 'orbs', 'pillars'], palette: '#c79a2e', eyes: '#fff0a0' },
    arena: { start: 3600, wall: 3570 }
  }
];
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
  def.objective = 'Siga pelo caminho invertido, desvie das chamas e derrote a Cabeça de Bode para salvar Emanuel.';
}

/* Tema do cenário em uma posição X: permite fases que vão de floresta para caverna. */
function levelThemeAt(def, x) {
  if (!def) return 'forest';
  const zones = def.themeZones;
  if (!zones || !zones.length) return def.theme || 'forest';
  let th = zones[0].theme;
  for (let i = 0; i < zones.length; i++) if (x >= zones[i].x) th = zones[i].theme;
  return th;
}
