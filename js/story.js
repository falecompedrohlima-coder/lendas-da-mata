/* ============================================================
   STORY — personagens, falas e roteiro das cutscenes
   ============================================================ */

const CHARACTERS = {
  renato: {
    name: 'Pedricoph', short: 'Pedricoph', color: '#c9a227', skin: '#c79a76',
    coat: '#2f4a6e', pants: '#39465c', hair: '#5b3620', hp: 100, speed: 360,
    dmg: 26, ammo: 26, grenades: 3, pellets: 1, fireRate: 0.17, bulletSpeed: 1250,
    melee: 55, desc: 'Equilíbrio. Pistola .38, faca e cabeça fria.'
  },
  roma: {
    name: 'Moonskull', short: 'Moonskull', color: '#5b8dd6', skin: '#b98a64',
    coat: '#2f4d78', pants: '#222a38', hair: '#151515', hp: 90, speed: 400,
    dmg: 22, ammo: 32, grenades: 3, pellets: 1, fireRate: 0.14, bulletSpeed: 1350,
    melee: 48, desc: 'Rápido e ágil. Mais munição e cadência alta.'
  },
  tiagao: {
    name: 'Samuelzera', short: 'Samuelzera', color: '#d6533e', skin: '#c99a72',
    coat: '#7a2f24', pants: '#33251f', hair: '#16100c', hp: 150, speed: 330,
    dmg: 15, ammo: 18, grenades: 2, pellets: 3, fireRate: 0.52, bulletSpeed: 1080,
    melee: 60, desc: 'Tanque. Espingarda de três balas e muita vida.'
  },
  leo: {
    name: 'Guga', short: 'Guga', color: '#e0b83a', skin: '#c08a63',
    coat: '#6a5a24', pants: '#2b2a20', hair: '#1d1409', hp: 95, speed: 385,
    dmg: 24, ammo: 22, grenades: 3, pellets: 1, fireRate: 0.16, bulletSpeed: 1300,
    melee: 50, double: true, desc: 'Pulo duplo. Alcança qualquer plataforma.'
  },
  renan: {
    name: 'Boto BC', short: 'Boto BC', color: '#9b6fd4', skin: '#c2946f',
    coat: '#43315e', pants: '#241d30', hair: '#191319', hp: 100, speed: 355,
    dmg: 24, ammo: 24, grenades: 5, pellets: 1, fireRate: 0.16, bulletSpeed: 1280,
    melee: 52, desc: 'Especialista em explosivos. Cinco granadas.'
  },
  william: {
    name: 'William', short: 'William', color: '#4f9e5a', skin: '#c79a76',
    coat: '#2f5a3a', pants: '#2f3b2a', hair: '#3a2414', hp: 100, speed: 365,
    dmg: 25, ammo: 28, grenades: 3, pellets: 1, fireRate: 0.16, bulletSpeed: 1300,
    melee: 52, desc: 'Punho firme. Equilíbrio entre vida, munição e cadência.'
  },
  miguel: {
    name: 'Miguel', short: 'Miguel', color: '#d8b24a', skin: '#c99a72',
    coat: '#3a5a8a', pants: '#24304a', hair: '#d8b24a', hp: 92, speed: 405,
    dmg: 23, ammo: 26, grenades: 3, pellets: 1, fireRate: 0.15, bulletSpeed: 1340,
    melee: 48, double: true, desc: 'Ágil e de pulo duplo. Escapa rápido dos apertos.'
  },
  emanuel: {
    name: 'Emanuel', short: 'Emanuel', color: '#8a6fd4', skin: '#b98a64',
    coat: '#4a3270', pants: '#2a2340', hair: '#161016', hp: 105, speed: 372,
    dmg: 24, ammo: 30, grenades: 4, pellets: 1, fireRate: 0.17, bulletSpeed: 1290,
    melee: 54, desc: 'Resistente e com granadas extras. Aguenta a pressão.'
  },
  trex: {
    name: 'T-Rex', short: 'T-Rex', color: '#6f9e3a', skin: '#6f9e3a',
    coat: '#4f7a28', pants: '#3c5c1e', hair: '#3c5c1e', hp: 130, speed: 390,
    dmg: 34, ammo: 20, grenades: 3, pellets: 1, fireRate: 0.3, bulletSpeed: 1150,
    melee: 95, desc: 'Fantasia de T-Rex. Mordida devastadora. (15 estrelas)'
  }
};

/* Visuais da Loja. As cores sao aplicadas apenas no desenho, sem alterar os
   atributos de combate de cada cacador. */
const SKINS = [
  {
    id: 'classico', name: 'Caçador Clássico', price: 0,
    desc: 'O traje original da equipe. Couro gasto e muita história.',
    colors: null, accent: null
  },
  {
    id: 'noturno', name: 'Manto Noturno', price: 120,
    desc: 'Verde de mata fechada e azul de madrugada.',
    colors: { coat: '#243b3a', pants: '#181f22', hair: '#0d0c0a' }, accent: '#7fd0c0'
  },
  {
    id: 'sangue', name: 'Couro Sangue', price: 260,
    desc: 'Casaco vermelho-escuro endurecido no fogo.',
    colors: { coat: '#6a1f1c', pants: '#2a1614', hair: '#160d0a' }, accent: '#e05a4a'
  },
  {
    id: 'dourado', name: 'Filho do Ouro', price: 420,
    desc: 'Tecido dourado dos antigos caçadores da mata.',
    colors: { coat: '#7a6420', pants: '#2b2414', hair: '#1a1408' }, accent: '#ffe07a'
  },
  {
    id: 'espectral', name: 'Pele Espectral', price: 650,
    desc: 'Pálido como o que anda entre as árvores.',
    colors: { coat: '#3a4a52', pants: '#1a2228', hair: '#0c1014', skin: '#9fb8b0' }, accent: '#9fd7ff'
  },
  {
    id: 'trex', name: 'Fantasia de T-Rex', price: 500,
    desc: 'A mordida da lenda virou roupa de caçador. Visual secreto da loja.',
    colors: null, accent: '#9fd36a', figure: 'trex'
  }
];

/* Ajudantes resgatados: cada um entra em uma fase com um poder proprio. */
const HELPER_IDS = ['william', 'tiagao', 'miguel', 'leo', 'emanuel', 'roma', 'renan'];
const HELPERS = {
  william: { name: 'William', power: 'Chuva de balas', desc: 'Mata inimigos comuns e fere o chefe.' },
  tiagao:  { name: 'Samuelzera', power: 'Arma surpresa', desc: 'Saca uma AK-47 ou uma 12 na hora.' },
  miguel:  { name: 'Miguel', power: 'Reforço', desc: 'Munição cheia e granadas extras.' },
  leo:     { name: 'Guga', power: 'Proteção', desc: 'Escudo por 8s e munição extra.' },
  emanuel: { name: 'Emanuel', power: 'Segunda chance', desc: 'Cura e garante uma vida extra.' },
  roma:    { name: 'Moonskull', power: 'Drone', desc: 'Drone persegue e atira nos inimigos.' },
  renan:   { name: 'Boto BC', power: 'Arsenal', desc: '+10 granadas para a luta.' }
};
function helperInfo(id) {
  return HELPERS[id] || { name: 'Ajudante', power: 'Apoio', desc: 'Ajuda Pedricoph na fase.' };
}

function findSkin(id) {
  for (const s of SKINS) if (s.id === id) return s;
  return null;
}
function currentSkin() {
  return findSkin(typeof saveData !== 'undefined' ? saveData.skin : null) || SKINS[0];
}
function charStats(charId, skinId) {
  const base = CHARACTERS[charId];
  if (!base) return base;
  const skin = skinId === undefined
    ? currentSkin()
    : (findSkin(skinId) || SKINS[0]);
  if (!skin || !skin.colors || charId === 'trex') return base;
  return Object.assign({}, base, skin.colors, { accent: skin.accent });
}

const SPEAKERS = {
  narrator: { name: '', color: '#b9b0a0', narrator: true },
  renato:   { name: 'Pedricoph', color: '#c9a227', char: 'renato' },
  roma:     { name: 'Moonskull', color: '#6ea2e8', char: 'roma' },
  tiagao:   { name: 'Samuelzera', color: '#e2684f', char: 'tiagao' },
  leo:      { name: 'Guga', color: '#e8c44f', char: 'leo' },
  renan:    { name: 'Boto BC', color: '#a97fe0', char: 'renan' },
  william:  { name: 'William', color: '#6fd080', char: 'william' },
  miguel:   { name: 'Miguel', color: '#e8c44f', char: 'miguel' },
  emanuel:  { name: 'Emanuel', color: '#b08ae8', char: 'emanuel' },
  criatura: { name: 'A Criatura', color: '#8fbf6a', monster: true },
  bruxa:    { name: 'A Bruxa', color: '#b06ae0', monster: true },
  velho:    { name: 'O Velho Satânico', color: '#e2633a', monster: true },
  maedouro: { name: 'A Mãe do Ouro', color: '#e8c04a', monster: true },
  arvore:   { name: 'A Árvore', color: '#7a8f5a', monster: true },
  trex:     { name: 'T-Rex', color: '#9fd35a', char: 'trex' }
};

const STORY = {
  /* Cutscene de abertura: a noite do tabuleiro ouija na casa abandonada. */
  casa: [
    { s: 'narrator', t: 'Antes da mata, antes das lendas, havia uma casa abandonada no fim da estrada. Uma única janela no fundo, coberta pela noite.' },
    { s: 'narrator', t: 'Oito amigos gravaram um vídeo ao redor de um tabuleiro ouija. A vela acendeu sozinha.' },
    { s: 'renato', t: 'Ninguém tira a mão do tabuleiro. Se alguma coisa responder, a gente pergunta o nome.' },
    { s: 'william', t: 'Pedricoph... a janela tá aberta. Eu fechei ela antes de gravar.' },
    { s: 'narrator', t: 'A primeira lenda entrou pela janela e levou William. Sem barulho. Sem porta.' },
    { s: 'tiagao', t: 'Will? WILL! Ele tava do meu lado...' },
    { s: 'narrator', t: 'Samuelzera foi o segundo. O tabuleiro marcou uma letra e ele sumiu da mesa.' },
    { s: 'miguel', t: 'A porta! A porta tá no mesmo lugar, mas não abre!' },
    { s: 'narrator', t: 'Miguel foi o terceiro. A porta continuou ali, mas já não levava a lugar nenhum.' },
    { s: 'leo', t: 'Gente, as cadeiras... tem mais cadeiras do que a gente.' },
    { s: 'narrator', t: 'Guga foi o quarto. A cadeira dele rangeu uma vez e ficou vazia.' },
    { s: 'emanuel', t: 'Não solta a luz. Não deixa ela apagar...' },
    { s: 'narrator', t: 'Emanuel foi o quinto. A chama da vela o engoliu em silêncio.' },
    { s: 'narrator', t: 'Moonskull foi o sexto. Boto BC o sétimo. Um a um, as cadeiras foram ficando vazias.' },
    { s: 'roma', t: 'Pedricoph, corre. A casa não quer a gente. Ela quer você.' },
    { s: 'renan', t: 'Não olha pra janela! NÃO OLHA PRA JANELA!' },
    { s: 'narrator', t: 'Quando a vela apagou, só restava Pedricoph. O tabuleiro apontava para a única janela do fundo.' },
    { s: 'renato', t: 'Se eles estão vivos, eu vou buscar. Um por um. Mesmo que eu tenha que entrar na boca da mata.' },
    { s: 'narrator', t: 'A janela se abriu. Do outro lado, a floresta esperava.' }
  ],
  prologo: [
    { s: 'narrator', t: 'Interior do Paraná. Estrada velha, mata fechada, sinal morto desde o km 12.' },
    { s: 'narrator', t: 'Pedricoph, William, Moonskull, Samuelzera, Guga, Miguel, Emanuel e Boto BC vieram gravar mais um episódio do canal. Desta vez, um ritual de contato com uma entidade antiga.' },
    { s: 'renato', t: 'Fica perto da câmera, Moonskull. Se alguma coisa responder, eu quero a reação gravada.' },
    { s: 'roma', t: 'Pedricoph... essa árvore tá sangrando. Isso não é resina.' },
    { s: 'leo', t: 'Gente. As luzes do equipamento apagaram. Todas.' },
    { s: 'tiagao', t: 'Eu tô ouvindo passos. Muitos. E não é eco.' },
    { s: 'narrator', t: 'A entidade respondeu. E o que veio com ela não era humano.' },
    { s: 'renato', t: 'CORRE! Todo mundo pra trilha! CORRE!' },
    { s: 'narrator', t: 'Entre gritos, galhos que se moviam e olhos acesos na escuridão, um a um... o grupo foi capturado.' },
    { s: 'narrator', t: 'Restou Renato. E quando a entidade ergueu a mão para apagá-lo...' },
    { s: 'narrator', t: '...uma árvore antiga se partiu ao meio e o arremessou para longe. Ele sobreviveu. Não por sorte.' }
  ],
  l1i: [
    { s: 'renato', t: 'Meu peito... aquela coisa me acertou em cheio. Eu devia estar morto.' },
    { s: 'narrator', t: 'A árvore que o salvou tem marcas de mãos. Muitas mãos. Como se cada vítima tivesse tentado segurar alguém.' },
    { s: 'renato', t: 'Eles estão vivos. Eu sei que estão. Eu ouvi a voz do William antes do silêncio.' },
    { s: 'renato', t: 'Então é isso. Eu vou entrar nessa mata, criatura por criatura, e tirar cada um deles de lá.' },
    { s: 'renato', t: 'Uma faca, uma pistola velha e a raiva de quem já perdeu tudo. Chega.' }
  ],
  l1o: [
    { s: 'narrator', t: 'O Corpo Seco se desfez em folhas e poeira. No tronco oco, William estava preso, pálido, mas respirando.' },
    { s: 'william', t: 'Pedricoph... eu vi o que tem lá embaixo. Tem mais deles. Muito mais.' },
    { s: 'renato', t: 'Eu sei. E vou buscar todos. Um por um.' },
    { s: 'william', t: 'Então não vou ficar aqui esperando. Me dá uma arma. Eu vou com você.' },
    { s: 'narrator', t: 'WILLIAM RESGATADO. Ele pode ser escolhido como ajudante antes das próximas fases.' }
  ],
  l2i: [
    { s: 'narrator', t: 'A trilha desce pela floresta até uma boca de pedra. O covil fica sob a mata: pedra úmida, ossos no chão e um cheiro doce de podridão.' },
    { s: 'william', t: 'Samuelzera gritava por aqui. O eco vinha das paredes, mas o eco não era dele.' },
    { s: 'renato', t: 'Fica atrás de mim. Essa coisa é rápida. Se ela pular, rola pra fora do caminho.' },
    { s: 'narrator', t: 'OBJETIVO: sobreviva ao Covil da Criatura e liberte Samuelzera.' }
  ],
  l2o: [
    { s: 'narrator', t: 'A criatura caiu de lado, as patas ainda se contorcendo. Samuelzera estava preso a uma parede de casulos.' },
    { s: 'tiagao', t: 'Vocês vieram... vocês vieram mesmo. Achei que ia virar comida de coisa.' },
    { s: 'renato', t: 'Ninguém fica pra trás. Nem você, grandão.' },
    { s: 'tiagao', t: 'Então me empresta uma espingarda. Eu não corro rápido, mas eu seguro a linha.' },
    { s: 'narrator', t: 'SAMUELZERA RESGATADO. Como ajudante, ele saca uma AK-47 ou uma 12 Doze.' }
  ],
  l3i: [
    { s: 'narrator', t: 'Um casarão podre surge no meio da mata. A varanda range como se alguém ainda mandasse ali.' },
    { s: 'tiagao', t: 'Esse lugar tem cheiro de terra velha e sangue seco.' },
    { s: 'renato', t: 'Coronel. Dono de terra, dono de culpa. Fica atento.' },
    { s: 'william', t: 'Se ele foi amaldiçoado, não foi à toa.' }
  ],
  l3o: [
    { s: 'narrator', t: 'O Coronel caiu no salão quebrado. O casarão estremeceu e, atrás do trono, Miguel estava amarrado a um poste.' },
    { s: 'miguel', t: 'Eu achei que ia ficar aqui pra sempre... o velho não parava de falar sozinho.' },
    { s: 'renato', t: 'Acabou. Você vem com a gente.' },
    { s: 'miguel', t: 'Então me solta. E me dá uma arma. Eu não vou correr dessa vez.' },
    { s: 'narrator', t: 'MIGUEL RESGATADO. Como ajudante, ele reabastece munição e granadas.' }
  ],
  l4i: [
    { s: 'narrator', t: 'As árvores ficaram tortas e um riacho preto cortava a trilha. No alto, plataformas balançavam sozinhas.' },
    { s: 'tiagao', t: 'Guga foi levado pra cima. Aquelas plataformas... elas se mexem sozinhas.' },
    { s: 'william', t: 'Bruxa. Minha avó contava que ela roubava o nome da gente.' },
    { s: 'renato', t: 'Então a gente chega antes do feitiço terminar. Rápido.' }
  ],
  l4o: [
    { s: 'narrator', t: 'O último feitiço se desfez em fumaça violeta. Guga caiu de joelhos, ofegando, mas rindo.' },
    { s: 'leo', t: 'Eu vi a floresta inteira de cabeça pra baixo... mas a mira continuou firme.' },
    { s: 'tiagao', t: 'Sabe mesmo. E agora sabe voar também, pelo jeito.' },
    { s: 'leo', t: 'Se chama pulo duplo. E medo de cair de novo.' },
    { s: 'narrator', t: 'GUGA RESGATADO. Como ajudante, ele dá escudo por 8 segundos e munição extra.' }
  ],
  l5i: [
    { s: 'narrator', t: 'O ritual queimou o chão e virou a mata de cabeça para baixo. O clarão ficou atrás de vocês: a única saída é seguir na direção contrária, para dentro do fogo.' },
    { s: 'renato', t: 'Cabeça de Bode... então a história era real.' },
    { s: 'miguel', t: 'Não olha direto por muito tempo. Mira e atira.' },
    { s: 'narrator', t: 'A arena de fogo se acendeu. Não havia caminho de volta.' }
  ],
  l5o: [
    { s: 'narrator', t: 'A chama recuou e o símbolo no chão rachou em silêncio. Emanuel estava caído no centro do ritual, ainda vivo.' },
    { s: 'emanuel', t: 'A cabeça... ela falava dentro da minha cabeça. Vocês calaram ela.' },
    { s: 'renato', t: 'Um monstro a menos. Ainda falta gente pra tirar dessa mata.' },
    { s: 'narrator', t: 'EMANUEL RESGATADO. Como ajudante, ele garante uma vida extra e cura quando a vida está baixa.' }
  ],
  l6i: [
    { s: 'narrator', t: 'O hospital abandonado fede a ferrugem e remédio velho. As portas se abrem sozinhas.' },
    { s: 'tiagao', t: 'Eu tô ouvindo maca rolando... mas não tem ninguém empurrando.' },
    { s: 'renato', t: 'Moonskull tá por aqui. Vamos rápido.' }
  ],
  l6o: [
    { s: 'narrator', t: 'O fantasma se desfez em névoa fria. No fim do corredor, Moonskull apareceu, tremendo, mas vivo.' },
    { s: 'roma', t: 'Eu vi o nome de todo mundo nas paredes... ainda bem que vocês chegaram.' },
    { s: 'narrator', t: 'MOONSKULL RESGATADO. Como ajudante, ele manda um drone que persegue e atira nos inimigos.' }
  ],
  l7i: [
    { s: 'narrator', t: 'O chão racha e cospe fogo. A risada do Velho Satânico ecoa por baixo da terra.' },
    { s: 'roma', t: 'Esse lugar quer engolir a gente inteiro.' },
    { s: 'renato', t: 'Então a gente passa por cima.' }
  ],
  l7o: [
    { s: 'narrator', t: 'O Velho caiu de joelhos e o fogo baixou. A mata, por um segundo, ficou em silêncio. Boto BC estava preso atrás do altar.' },
    { s: 'renan', t: 'Eu já tinha feito as pazes com a ideia de virar cinza. Valeu por estragar o plano.' },
    { s: 'renato', t: 'Sem ritual. Sem culto. Acabou.' },
    { s: 'narrator', t: 'BOTO BC RESGATADO. Como ajudante, ele entrega +10 granadas para a luta.' }
  ],
  l8i: [
    { s: 'narrator', t: 'O milharal está seco e imóvel. No meio dele, um espantalho encara com olhos que não deveriam existir.' },
    { s: 'leo', t: 'Se ele mexer... eu juro que eu queimo o campo inteiro.' },
    { s: 'renato', t: 'Fica atrás de mim. Isso aqui não é boneco.' }
  ],
  l8o: [
    { s: 'narrator', t: 'O espantalho desabou em palha queimada. O vento voltou a passar pelo milharal.' },
    { s: 'roma', t: 'Nada mais vai sair desse campo.' }
  ],
  l9i: [
    { s: 'narrator', t: 'A trilha começa na floresta e afunda numa caverna esquecida. No escuro, armadilhas de pedra estalam e besouros de ouro correm entre as frestas.' },
    { s: 'renan', t: 'Tem um sacerdote guardando a passagem. Ele não parece vivo... e não parece querer deixar a gente passar.' },
    { s: 'renato', t: 'Então a gente abre caminho. O ouro que brilha lá no fundo é dela. E ela já sabe que a gente chegou.' }
  ],
  final: [
    { s: 'narrator', t: 'A Mãe do Ouro se desfez em poeira dourada. A caverna estremeceu e a saída se abriu como uma ferida de luz.' },
    { s: 'tiagao', t: 'O sol! Eu nunca fiquei tão feliz de ver esse sol rachando.' },
    { s: 'renan', t: 'E as fitas? Ninguém vai acreditar na gente.' },
    { s: 'narrator', t: 'Ninguém precisa acreditar. Na van, alguém ligou o som no máximo. E a mata inteira ouviu a música.' },
    { s: 'leo', t: 'Dança comigo, Pedricoph! A casa ficou pra trás, a mata ficou pra trás!' },
    { s: 'roma', t: 'A árvore que te salvou... ainda tá lá. E agora tem oito marcas de mão.' },
    { s: 'renato', t: 'Oito. Nós oito. William, Guga, Samuelzera, Moonskull, Miguel, Emanuel, Boto BC... e eu.' },
    { s: 'narrator', t: 'Eles dançaram até o sol raiar, rindo alto para espantar o medo. A música venceu o silêncio da mata.' },
    { s: 'narrator', t: 'FIM DO EPISÓDIO. Obrigado por jogar. As lendas continuam.' }
  ]
};
