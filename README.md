# Matadores de Lendas

**Jogue agora no navegador (PC ou celular):**
**https://falecompedrohlima-coder.github.io/lendas-da-mata/**

Jogo de ação/terror folclórico em HTML5 Canvas. Roda em **computador, Linux, Android e
iPhone/iPad**, sem instalar nada e sem assets externos.

## Como jogar

### No computador (Windows, Linux ou macOS)

1. Abra a pasta do projeto.
2. Dê **duplo clique em `index.html`** (Chrome, Edge, Firefox ou Safari).
3. No Linux também funciona: `xdg-open index.html` ou `bash jogar.sh`
   (se quiser executar direto: `chmod +x jogar.sh && ./jogar.sh`).
4. No Windows, se preferir: `jogar.bat`.

### No celular ou tablet

**Opção recomendada — GitHub Pages (funciona no iPhone e no Android):**

Publique a pasta no GitHub Pages (veja [COMO-PUBLICAR.md](COMO-PUBLICAR.md)) e abra o
link no navegador do celular. Gire a tela para a horizontal. Esta é a forma mais simples
no iOS, porque o Safari não abre arquivos HTML locais diretamente.

**Opção totalmente offline — arquivo único:**

Envie `LendasDaMata.html` para o celular e abra com um navegador ou gerenciador de
arquivos que execute HTML (no Android, o Chrome abre; no iOS, use o app **Arquivos** com
um visualizador de HTML ou o navegador embutido de um gerenciador como o Documents).
O arquivo já contém todo o jogo, sem precisar da pasta `js/`.

**Android — APK pronto (instala como app):**

O arquivo **`LendasDaMata.apk`** (na raiz do projeto) instala o jogo como aplicativo,
offline, sem navegador. Passo a passo em **[apk/README.md](apk/README.md)**.

### Windows e Linux — app de desktop pronto

Instaladores feitos em Electron, rodando o mesmo jogo 100% offline:

- **Windows**: `MatadoresDeLendas-1.8.7-windows-portable.exe` (sem instalar) ou
  `MatadoresDeLendas-1.8.7-windows-setup.exe`.
- **Linux**: `MatadoresDeLendas-1.8.7-linux-x86_64.AppImage`
  (`chmod +x` antes de abrir).

Baixe na página de **[releases](https://github.com/falecompedrohlima-coder/lendas-da-mata/releases)**.
Código e instruções de build em **[desktop/README.md](desktop/README.md)**. No app, **F11**
alterna tela cheia. Os executáveis não têm assinatura digital, então o Windows pode pedir
"Mais informações → Executar assim mesmo" na primeira vez.

> O progresso fica salvo no navegador usado. O save do arquivo local não é o mesmo do
> site publicado — cada endereço tem seu próprio `localStorage`.

## História

Interior do Paraná. Oito amigos gravam um ritual com um tabuleiro ouija numa casa abandonada.
Uma a uma, as lendas levam todos — menos Pedricoph. Ele sobrevive graças a uma árvore
misteriosa e faz uma promessa: resgatar cada amigo, um por um.

## Fases

As fases são divididas em **etapas** (no estilo Sonic): ao cruzar cada portão, a vida e a
munição são restauradas e o desafio aumenta. A maioria tem 2 etapas; o **Hospital
Abandonado** tem 3 e a **Mãe do Ouro** começa na superfície e desce por um túnel para a
caverna dourada. Cada fase tem caminhos alternativos e esconde **uma arma secreta**
(AK-47 ou 12 Doze), além de 3 estrelas.

| # | Fase | Chefe | Resgate |
|---|------|-------|---------|
| 1 | Floresta do Corpo Seco | O Corpo Seco | William |
| 2 | Covil da Criatura | A Criatura | Samuelzera |
| 3 | Casarão do Coronel | O Coronel | Miguel |
| 4 | Domínio da Bruxa | A Bruxa | Guga |
| 5 | Ritual da Cabeça de Bode | Cabeça de Bode | Emanuel |
| 6 | Hospital Abandonado | O Fantasma | Moonskull |
| 7 | Território do Velho Satânico | O Velho Satânico | Boto BC |
| 8 | Campo do Espantalho | O Espantalho | — |
| 9 | Caverna da Mãe do Ouro | A Mãe do Ouro | Episódio final |

Cada fase esconde **3 estrelas** (27 no total). O **T-Rex** virou uma **fantasia secreta
da Loja**: compre com moedas e equipe em Pedricoph.

## Ajudantes e poderes

Pedricoph é o único personagem controlável. Em cada fase você escolhe **um dos caçadores
resgatados** para ajudar, e o botão `Q` (ou o botão com o rosto dele no celular) ativa o
poder — **uma vez por minuto**:

| Ajudante | Poder |
|----------|-------|
| William | Chuva de balas: mata inimigos comuns e fere o chefe |
| Samuelzera | Saca uma AK-47 ou uma 12 Doze |
| Miguel | Munição cheia e granadas extras |
| Guga | Escudo por 8 segundos e munição extra |
| Emanuel | Vida extra e cura quando a vida está baixa |
| Moonskull | Drone que persegue e atira nos inimigos e no chefe |
| Boto BC | +10 granadas |

## Acampamento e menus

O menu principal é o acampamento com os oito caçadores ao redor da fogueira. Antes dele,
na primeira vez, roda a cutscene da casa abandonada com o tabuleiro ouija e a única janela
no fundo.

- **Continuar / Novo Jogo** — retoma a fase atual ou começa a introdução.
- **Lendas** — escolhe qualquer episódio liberado e mostra a história da criatura,
  a missão, o caçador resgatado e as estrelas conquistadas.
- **Caçadores** — elenco resgatado, com atributos e descrições. Quem ainda não foi
  salvo aparece como silhueta.
- **Loja** — compra e equipa visuais com as moedas ganhas no jogo, incluindo a fantasia
  de T-Rex. Os visuais não alteram os atributos de combate.
- **Como Jogar** — controles e dicas.
- **Configurações** — som, dublagem pt-BR, **modo leve (máxima otimização)**, rever a
  introdução, como jogar, créditos e recomeçar a história (com confirmação).

No topo direito ficam os contadores de **moedas** e **estrelas**. As moedas caem dos
inimigos, aparecem como itens nas fases e são premiadas ao derrotar chefes e concluir
episódios. Tudo fica salvo no mesmo `localStorage`, inclusive os visuais comprados.

## Controles

| Tecla | Ação |
|-------|------|
| `A` / `D` ou `←` / `→` | Mover |
| `Espaço` / `W` / `↑` | Pular |
| Mouse | Mirar |
| Clique ou `J` | Atirar (munição limitada) |
| `K` | Faca (corpo a corpo, deflete projéteis) |
| `G` | Granada |
| `Q` | Poder do ajudante escolhido (recarga de 1 minuto) |
| `Esc` | Pausar / voltar |
| `M` | Ligar/desligar som |
| `T` | Ligar/desligar dublagem (voz sintetizada em pt-BR) |

Na pausa: `R` reinicia a fase e `Backspace` volta ao menu.

### Controles de toque (celular/tablet)

Os botões aparecem automaticamente em telas com toque. Também dá para testar no PC
abrindo `index.html?touch=1`.

| Botão | Ação |
|-------|------|
| `◀` / `▶` | Mover |
| `PULAR` | Pular (segure para pular mais alto) |
| `TIRO` | Atirar; a mira é automática no inimigo mais próximo |
| `FACA` | Faca (deflete projéteis) |
| `GRN` | Granada |
| `Q` | Poder do ajudante escolhido (rosto no botão) |
| `II` | Pausar / continuar |
| Toque fora dos botões | Avançar diálogos e escolher menus |
| `‹ VOLTAR` | Voltar de Lendas, Caçadores, Loja ou Configurações |

Na pausa por toque há botões para **continuar**, **reiniciar** ou **voltar ao menu**.

## Jogabilidade e feedback

- **Pedricoph é o único controlável:** os demais caçadores resgatados viram ajudantes,
  escolhidos antes de cada fase. O poder fica no botão com o rosto do ajudante e recarrega
  em 1 minuto.
- **Armas secretas:** cada fase esconde uma AK-47 (tiro rápido) ou uma 12 Doze (quatro
  balas por disparo). Samuelzera também pode sacar uma delas com o poder.
- **Pular em cima dos chefes:** a cabeça do chefe funciona como plataforma segura; o
  impacto dá um quique, causa dano ao chefe e não machuca o jogador. O contato lateral
  continua perigoso.
- **Arenas com duas plataformas:** cada chefe luta numa arena com uma plataforma em cada
  ponta, e todos os chefes viram para o lado em que caminham.
- **Granadas com arco previsível:** seguem a direção da mira, explodem ao encostar em
  plataformas e não ferem o jogador no instante do arremesso.
- **Combate com peso:** micro-congelamento (hit-stop) nos impactos, tremor de tela,
  faíscas, poeira na queda e aviso luminoso antes do cuspe dos inimigos.
- **Arenas de chefe visíveis:** uma barreira mágica sela a arena, com brilho na cor do
  cenário; ela abre suavemente quando o chefe cai.
- **Vitória segura:** depois de derrotar um chefe, projéteis e inimigos não podem mais
  matar o jogador durante a transição.
- **Inimigos terrestres não atravessam abismos:** andarilhos e lacaios viram na borda.
- **HUD de perigo:** vinheta vermelha pulsante com pouca vida, porcentagem de vida e de
  munição ao lado dos valores e aviso quando a munição acaba.
- **Progressão consistente:** rejogar uma fase não repete a tela de resgate já obtida;
  após o episódio final, o menu oferece os créditos.
- **Moedas com uso claro:** os visuais da Loja são cosméticos e não quebram o equilíbrio;
  a carteira aparece no acampamento e durante as fases.

## Plataformas

| Plataforma | Como rodar |
|------------|------------|
| Windows | `index.html`, `jogar.bat` ou `LendasDaMata.html` |
| Linux | `index.html`, `bash jogar.sh` ou `LendasDaMata.html` |
| macOS | `index.html` ou `LendasDaMata.html` |
| Android | `LendasDaMata.apk`, GitHub Pages ou `LendasDaMata.html` no Chrome |
| iPhone / iPad | GitHub Pages (recomendado) ou arquivo único em um app com navegador |

Requisitos: qualquer navegador moderno com Canvas e Web Audio. Não precisa de servidor,
Node.js, instalação ou permissão de administrador. O APK roda em **Android 5+**
(recomendado 7+) com WebView atualizado e usa a voz pt-BR do sistema para a dublagem.

## Publicar no GitHub Pages

O passo a passo completo está em **[COMO-PUBLICAR.md](COMO-PUBLICAR.md)**. Resumo:

1. Crie um repositório no GitHub e envie `index.html`, `js/`, `LendasDaMata.html` e os
   arquivos auxiliares.
2. Em **Settings → Pages**, escolha **Deploy from a branch**, branch `main`, pasta `/ (root)`.
3. Abra `https://SEU-USUARIO.github.io/NOME-DO-REPO/` no computador ou no celular.

O site funciona porque `index.html` é a página inicial e os scripts ficam em `js/`.
O arquivo `LendasDaMata.html` é a versão de arquivo único, gerada a partir do mesmo código.

## Caçadores e ajudantes

- **Pedricoph** — único personagem controlável; pistola .38, faca e 3 granadas.
- **William, Samuelzera, Miguel, Guga, Emanuel, Moonskull e Boto BC** — resgatados ao
  longo da história e escolhidos como ajudantes (veja a tabela de poderes acima).
- **T-Rex** — fantasia secreta da Loja; muda o visual de Pedricoph, sem alterar atributos.

Todos podem usar os visuais da Loja (Manto Noturno, Couro Sangue, Filho do Ouro, Pele
Espectral e Fantasia de T-Rex).

## Novidades da 1.8.7

- Nova opção **Cabeça de Bode** em **Configurações → Chefes**, desligada por padrão.
  Ligada, o chefe da fase 5 usa a arte nova em PNG, com o **fogo do portal animado**
  por cima da própria arte; desligada, continua o chefe procedural de sempre.
- O **Cabeça de Bode não se mexe** e é **imune a tiros, faca e granadas** — os golpes
  diretos mostram "IMUNE". Quem tira a vida dele são os **bichos que ele manda**: cada
  bicho morto pelo Pedricoph vale um golpe no chefe (14 bichos derrubam a barra inteira).
- Ele invoca **3 bichos de cada vez** ("vai vim 3 de cada") e só chama a próxima leva
  depois que os três caem. Os bichos correm pelo chão atrás do jogador.
- Os ataques saem do portal: **pisada forte** (a perna desce e o casco esmaga a marca
  no chão — saia de cima dela), **soco** (a mão fecha num punho sobre o alvo azul; pule
  ou saia da linha) e **bola de fogo** (o portal carrega e lança uma bola que explode no
  chão, deixando a área em chamas por um instante — pule na hora do impacto; na fúria
  ele lança duas). Cada golpe tem telegrafo e aviso antes de acertar.
- O **nascimento do Cabeça de Bode** segue a sequência das referências: pentagrama
  verde, seio de sangue, fogo no centro, erupção de chamas, anel verde com olhos
  vermelhos e a cabeça surgindo do portal — com o anel do ritual passando de verde a
  laranja quando ele assume o corpo.
- Os bichinhos da **Bruxa** agora **podem ser mortos** na faca, no tiro e na granada, e
  **voltam enquanto ela estiver viva** — a luta só acaba derrubando a Bruxa.
- A **Bruxa agora encara o Pedricoph** dos dois lados: se ele estiver à esquerda, ela
  vira para a esquerda; à direita, vira para a direita.

## Novidades da 1.8.5

- O **Coronel Quadradão** (Configurações → Chefes) agora **ergue e aponta a 12**
  antes de atirar: o braço da arma sobe, trava na mira e recua a cada disparo.
- A espingarda virou uma **12 de verdade: quatro tiros em sequência**, cada um com
  faísca no cano e bala própria. Depois ele recarrega — a janela certa pra atacar.
- O **chicote** ganhou animação: sai da mão de trás, sobe pelo ombro, corta o ar com
  rastro e estala na frente. No normal ele acerta de perto; **na fúria o braço alcança
  muito mais longe** e o dano sobe.
- Nova opção **Bruxa** em **Configurações → Chefes**, também desligada por padrão. Ligada,
  a chefe do Domínio da Bruxa usa a arte nova em PNG com rig animado: **voo** com o corpo
  balançando, **roupas se mexendo** (a saia é dividida em três tiras que balançam no vento)
  e o lampião brilhando na mão.
- Quando a Bruxa aparece, ela **solta bichinhos no chão da arena**: são nove criaturas
  que saem da terra e cobrem o piso. Encostar nelas machuca, então o jeito é **lutar em
  cima das plataformas** da arena. Quando ela cai, os bichinhos se enterram e somem.
- A Bruxa nova também tem **animação de aparição** (desce do alto com magia) e de
  **morte** (tomba girando e afunda). Desligada, a opção mantém a Bruxa procedural.
- Os dois PNGs (Bruxa e bichinhos) e o PNG do Coronel vão embutidos no
  `LendasDaMata.html`: o jogo segue offline, em arquivo único, e os saves antigos
  continuam válidos.

## Novidades da 1.8.4

- Nova opção **Coronel Quadradão** em **Configurações → Chefes**, desligada por padrão.
  Ligada, o chefe da fase 3 (Casarão do Coronel) usa a arte nova em PNG com rig animado:
  passada, inclinação do tronco, recuo e faísca a cada tiro, chicote e investida.
- O Coronel novo também tem **animação de aparição** (sobe do chão com poeira) e de
  **morte** (tomba para a frente e some), no mesmo estilo do Corpo Seco Duro.
- Desligada, a opção mantém o Coronel procedural de sempre. O PNG vai embutido no
  `LendasDaMata.html`: o jogo segue offline, em arquivo único.
- Saves antigos continuam válidos: quem não ligar a opção não vê diferença nenhuma.

## Novidades da 1.8.3

- Nova categoria **Chefes** nas Configurações, com duas opções independentes e desligadas
  por padrão: **Corpo Seco Duro** e **Criatura Jacaré**.
- **Corpo Seco Duro**: o chefe da Floresta passa a usar a arte nova em PNG, com rig
  animado (passada, inclinação, braços, salto e garrada), **animação de aparição** (sobe
  do chão com poeira) e **animação de morte** (tomba para a frente antes de sumir).
  Desligado, ele continua com a arte procedural de sempre.
- A **Criatura Jacaré** saiu da lista principal e agora fica dentro de **Chefes**, com a
  mesma lógica de antes: ligada usa o PNG, desligada usa a arte procedural.
- Os dois PNGs vão embutidos no `LendasDaMata.html`: o jogo segue offline, em arquivo
  único, e os saves antigos continuam válidos.

## Novidades da 1.8.2

- Nova opção **Criatura Jacaré** nas Configurações, desligada por padrão. Ao ligar, o
  chefe da fase 2 (Covil da Criatura) passa a usar a arte alternativa em PNG; desligada,
  ele mantém a arte procedural de sempre.
- O PNG vai embutido no `LendasDaMata.html`, então o jogo continua offline e em arquivo
  único. Os saves antigos continuam válidos: quem nunca mexeu na opção segue no visual
  original.

## Correções da 1.8.1

- Personagens só falam nas cutscenes depois de serem resgatados (Moonskull, Boto BC e os
  demais respeitam a ordem da história).
- A abertura da casa agora é a introdução oficial; o jogo começa direto na primeira fase.
- Itens de chão não nascem mais em cima das armadilhas de espinhos nem flutuando sobre
  abismos.
- Barrancos e lajes de terreno ficam apoiados no chão, sem "morros" crescendo dentro dos
  vãos.
- Inimigos não nascem mais dentro de barrancos ou presos em buracos.

## Detalhes técnicos

- Resolução interna 960×540; arte procedural gerada em canvas, som sintetizado e PNGs embutidos opcionais (Corpo Seco Duro e Criatura Jacaré), sem arquivos externos.
- Texturas realistas geradas em canvas: terra, casca, pedra, musgo, madeira, escamas,
  tecido, carvão e ouro, com relevo, fissuras e brilho.
- Iluminação dinâmica: lanterna do jogador, halo de corpo, brilho dos chefes e dos olhos,
  névoa de profundidade, feixes de luz, color grading e grão de filme.
- Música/ambiente e efeitos sintetizados via Web Audio API.
- Dublagem opcional via `speechSynthesis` em português.
- Código em scripts clássicos: `js/audio.js`, `js/story.js`, `js/levels.js`,
  `js/util.js`, `js/textures.js`, `js/entities.js`, `js/criatura-jacare.js`, `js/corpo-seco.js`, `js/coronel-quadrado.js`, `js/boss.js`, `js/ui.js`, `js/game.js`.
- Save: chave `lendasdamata_save_v1` (fase, estrelas, som, dublagem, moedas, visuais
  comprados, ajudante escolhido por fase, visuais dos chefes e abertura já vista). Saves antigos são migrados
  automaticamente.
- Controles de teclado, mouse e toque no mesmo build; detecção automática de tela sensível
  ao toque, mira assistida e botões virtuais.
- **Modo leve:** opção nas Configurações que força a otimização máxima (desenho em 30 fps,
  partículas reduzidas, cenário e terreno simplificados) para rodar melhor em celulares
  de entrada. O valor escolhido fica salvo no `localStorage`.
- `LendasDaMata.html` é gerado pela combinação de `index.html` com todos os arquivos de
  `js/` (versão portátil para celular). O site pode ser publicado como está, sem build.
- `jogar.bat` (Windows) e `jogar.sh` (Linux/macOS) apenas abrem o `index.html` no navegador.
- Nenhum passo exige administrador, instalação ou conexão com a internet quando executado
  localmente.
