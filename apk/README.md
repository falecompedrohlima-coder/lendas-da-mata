# APK Android — Lendas da Mata

O arquivo pronto fica na raiz do projeto:

```
LendasDaMata.apk
```

Ele tem cerca de **145 KB**, funciona **offline** e instala o jogo como um aplicativo
normal (não abre no navegador). É uma casca Android (WebView) que carrega o
`LendasDaMata.html` embutido no próprio APK.

## Instalar no celular

1. Envie o `LendasDaMata.apk` para o Android (cabo USB, Google Drive, WhatsApp etc.).
2. Abra o arquivo pelo gerenciador de arquivos.
3. O Android vai pedir para permitir **"instalar apps desconhecidos"** para o app que está
   abrindo o APK (Arquivos, Chrome, Drive...). Autorize só para esse app.
4. Toque em **Instalar** e depois em **Abrir**.
5. Gire o celular para a horizontal. Os controles de toque aparecem sozinhos.

Requisitos: **Android 5.0+** (recomendado Android 7 ou mais novo) e WebView atualizado
(pela Play Store). Não pede internet, conta, permissões especiais nem root.

## O que funciona

- Jogo completo, 9 fases, chefes, estrelas, resgates, moedas e save local.
- **Modo leve** automático em celulares de entrada (menu Configurações), com menos
  efeitos e desenho otimizado para evitar travamentos.
- Acampamento com Lendas, Caçadores, Loja e Configurações, com botões de voltar.
- Controles de toque com mira automática, pausa, reiniciar e voltar ao menu.
- Tela cheia, orientação horizontal e tela sempre ligada durante o jogo.
- **Dublagem pt-BR** usando o Text-to-Speech do Android. Se o aparelho não tiver a voz
  portuguesa instalada, o jogo continua normalmente com as legendas. Para instalar:
  **Configurações → Sistema → Idiomas → Saída de texto para fala → Google TTS → Instalar
  dados de voz → Português (Brasil)**. A opção **Dublagem em português** em
  **Configurações** precisa estar ligada.
- Botão **Voltar** do Android: pausa/volta dentro do jogo; no menu principal fecha o app.
- Áudio sintetizado (WebAudio) pausa quando o app vai para segundo plano.

O save fica dentro do app. Desinstalar apaga o progresso.

## Como foi gerado

Fontes em `apk/`:

| Arquivo | Função |
|---------|--------|
| `AndroidManifest.xml` | Pacote `br.com.lendasdamata`, tela horizontal, tema cheio |
| `src/br/com/lendasdamata/MainActivity.java` | WebView offline + dublagem TTS + botão voltar |
| `res/mipmap-*/ic_launcher.png` | Ícone do app (lua dourada + mata) |
| `tts-shim.html` | Adapta `speechSynthesis` do jogo para o TTS nativo |
| `make-icon.ps1` | Regenera os ícones |
| `build-apk.ps1` | Build completo (recursos, Java, dex, alinhamento, assinatura) |

Para gerar de novo no Windows:

```powershell
powershell -ExecutionPolicy Bypass -File .\apk\build-apk.ps1
```

Na primeira vez ele baixa JDK 17 + Android build-tools 34 + platform 34 (cerca de 300 MB)
para `%LOCALAPPDATA%\Temp\opencode\lendas-apk-tools` e reutiliza depois. O APK final é
copiado para a raiz do projeto.

O build usa `aapt2`, `javac`, `d8`, `zipalign` e `apksigner` diretamente (sem Gradle).
A assinatura é feita com `apk/debug.keystore` (senha `android`). **Guarde esse keystore**:
para atualizar o app instalado sem desinstalar, a nova versão precisa da mesma assinatura.

Para publicar na Play Store seria necessário gerar um **AAB** assinado com uma keystore de
release; este APK é para instalação direta (sideload).

## Validação feita

- APK assinado e verificado com `apksigner`.
- Manifesto e ícones conferidos com `aapt dump badging`.
- HTML embutido no APK passou nas **44 verificações** do jogo (fases, chefes, toque, save)
  e em **46 verificações** dos menus, moedas, visuais e migração de save (versão 1.1).
- Ponte de dublagem testada: texto, idioma `pt-BR`, velocidade e evento de fim de fala.
- O APK não foi instalado em um aparelho físico neste ambiente; a instalação deve ser
  confirmada no seu Android.
