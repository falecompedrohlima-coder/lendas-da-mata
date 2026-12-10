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

> O progresso fica salvo no navegador usado. O save do arquivo local não é o mesmo do
> site publicado — cada endereço tem seu próprio `localStorage`.

## História

Interior do Paraná. Renato e mais quatro amigos entram na mata para gravar um ritual de
contato com uma entidade antiga. O grupo é capturado por criaturas do folclore. Renato
sobrevive graças a uma árvore misteriosa e faz uma promessa: resgatar cada amigo, um por um.

## Fases

Todas as fases têm **duas etapas**: ao cruzar o portão no meio do mapa, a vida e a
munição são restauradas e o desafio aumenta. Cada uma tem caminhos alternativos (pelo
chão ou pelas plataformas altas) e um layout próprio.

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

Cada fase esconde **3 estrelas** (27 no total). Junte as **15** para desbloquear a
fantasia de **T-Rex**.

## Acampamento e menus

O menu principal é o acampamento dos caçadores ao redor da fogueira:

- **Continuar / Novo Jogo** — retoma a fase atual ou começa a introdução.
- **Lendas** — escolhe qualquer episódio liberado e mostra a história da criatura,
  a missão, o caçador resgatado e as estrelas conquistadas.
- **Caçadores** — elenco resgatado, com atributos e descrições. Quem ainda não foi
  salvo aparece como silhueta.
- **Loja** — compra e equipa visuais com as moedas ganhas no jogo. Os visuais mudam
  apenas as cores dos caçadores, nunca os atributos de combate.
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
| `Espaço` / `W` / `↑` | Pular (Léo: pulo duplo) |
| Mouse | Mirar |
| Clique ou `J` | Atirar (munição limitada) |
| `K` | Faca (corpo a corpo, deflete projéteis) |
| `G` | Granada |
| `Q` | Trocar de personagem resgatado (inclui o T-Rex) |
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
| `Q` | Trocar de personagem |
| `II` | Pausar / continuar |
| Toque fora dos botões | Avançar diálogos e escolher menus |
| `‹ VOLTAR` | Voltar de Lendas, Caçadores, Loja ou Configurações |

Na pausa por toque há botões para **continuar**, **reiniciar** ou **voltar ao menu**.

## Jogabilidade e feedback

- **Troca de personagem por porcentagem:** vida e munição mantêm a mesma proporção ao
  trocar com `Q` (50 de 100 vira 75 de 150, por exemplo). As granadas continuam guardadas
  por personagem.
- **Pular em cima dos chefes:** a cabeça do chefe funciona como plataforma segura; o
  impacto dá um quique, causa dano ao chefe e não machuca o jogador. O contato lateral
  continua perigoso.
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

## Personagens jogáveis

- **Renato** — equilibrado; pistola .38, faca e 3 granadas.
- **Roma** — rápido, mais munição e cadência alta.
- **Tiagão** — tanque; espingarda de três balas e 150 de vida.
- **Léo** — pulo duplo para alcançar plataformas altas.
- **Renan** — especialista em explosivos, com 5 granadas.
- **T-Rex** — fantasia secreta: mordida devastadora (libere com 15 estrelas).

Os cinco caçadores podem usar os visuais da Loja (Manto Noturno, Couro Sangue,
Filho do Ouro e Pele Espectral). O T-Rex mantém o visual próprio.

## Detalhes técnicos

- Resolução interna 960×540, arte e som 100% procedurais (nenhum arquivo externo).
- Texturas realistas geradas em canvas: terra, casca, pedra, musgo, madeira, escamas,
  tecido, carvão e ouro, com relevo, fissuras e brilho.
- Iluminação dinâmica: lanterna do jogador, halo de corpo, brilho dos chefes e dos olhos,
  névoa de profundidade, feixes de luz, color grading e grão de filme.
- Música/ambiente e efeitos sintetizados via Web Audio API.
- Dublagem opcional via `speechSynthesis` em português.
- Código em scripts clássicos: `js/audio.js`, `js/story.js`, `js/levels.js`,
  `js/util.js`, `js/textures.js`, `js/entities.js`, `js/boss.js`, `js/ui.js`, `js/game.js`.
- Save: chave `lendasdamata_save_v1` (fase, estrelas, som, dublagem, T-Rex, moedas e
  visuais comprados). Saves antigos são migrados automaticamente.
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
