# Publicar o jogo no GitHub Pages

O GitHub Pages hospeda arquivos estáticos de graça. Como o jogo é feito de `index.html`
+ a pasta `js/`, ele funciona direto, **sem build e sem servidor**.

## O que enviar

Envie estes arquivos/pastas para a raiz do repositório:

```
index.html
js/                 (todos os arquivos .js dentro)
LendasDaMata.html   (versão de arquivo único, opcional)
LendasDaMata.apk    (app Android, opcional)
apk/                (fontes do APK, opcional)
README.md
COMO-PUBLICAR.md
jogar.bat
jogar.sh
build-single.ps1
.nojekyll
```

> Não envie apenas o `index.html`: ele precisa da pasta `js/` ao lado.
> Se quiser uma versão que funcione sozinha, use `LendasDaMata.html`.

## Opção 1 — pelo site do GitHub (mais fácil)

1. Entre em <https://github.com> e clique em **New repository**.
2. Dê um nome, por exemplo `lendas-da-mata`. Marque **Public** e clique em
   **Create repository**.
3. Na tela do repositório, clique em **Add file → Upload files**.
4. Arraste a pasta do jogo inteira (ou os arquivos listados acima) para a área de upload.
   Confirme que a pasta `js` foi junto.
5. Clique em **Commit changes**.
6. Vá em **Settings → Pages** (menu lateral esquerdo).
7. Em **Build and deployment → Source**, escolha **Deploy from a branch**.
8. Em **Branch**, escolha `main` e a pasta **`/ (root)`**. Clique em **Save**.
9. Aguarde de 1 a 2 minutos. O endereço aparece no topo da página Pages:

   ```
   https://SEU-USUARIO.github.io/lendas-da-mata/
   ```

10. Abra esse link no computador e no celular. Pronto.

Cada novo upload/commit na branch `main` atualiza o site automaticamente.

## Opção 2 — pelo terminal (Git)

No Windows, Linux ou macOS com Git instalado:

```bash
cd "caminho/da/pasta/Projeto Padrão"
git init
git add .
git commit -m "Lendas da Mata - jogo completo"
git branch -M main
git remote add origin https://github.com/SEU-USUARIO/lendas-da-mata.git
git push -u origin main
```

Depois ative o Pages em **Settings → Pages** como no passo 6 acima.
Se o `git push` pedir login, use um **Personal Access Token** do GitHub como senha
(GitHub → Settings → Developer settings → Personal access tokens) ou o GitHub Desktop.

### Sem Git instalado?

Use o **GitHub Desktop** (<https://desktop.github.com>): crie o repositório, copie a pasta
do jogo para dentro dele, faça o commit e clique em **Publish repository**.

## Testar no celular

- **Android:** abra o link no Chrome. Gire para a horizontal. Os botões de toque aparecem
  sozinhos.
- **iPhone/iPad:** abra o link no Safari. Gire para a horizontal. Toque uma vez na tela
  para liberar o áudio. Em **Compartilhar → Adicionar à Tela de Início** o jogo ganha um
  atalho parecido com um app.
- O progresso fica salvo no navegador daquele aparelho. Limpar os dados do site apaga o
  save.

## Atualizar o jogo depois

Alterou algum arquivo? Envie de novo (upload ou `git push`). O Pages publica a nova versão
em cerca de 1 minuto. Se você editou os arquivos da pasta `js/`, rode também:

```powershell
powershell -ExecutionPolicy Bypass -File .\build-single.ps1
```

para regenerar o `LendasDaMata.html` (versão de arquivo único).

## Problemas comuns

| Problema | Causa / solução |
|----------|-----------------|
| Página 404 | O Pages ainda não terminou, ou a branch/pasta está errada. Confira **Settings → Pages**. |
| Tela preta ou jogo não começa | A pasta `js/` não foi enviada, ou o caminho está diferente. O `index.html` precisa estar na raiz e a pasta deve se chamar `js` (minúsculo). |
| Funciona no PC e não no celular | Use o link do Pages (não abra arquivo local no iPhone). Gire a tela para a horizontal. |
| Sem som no iPhone | Toque na tela uma vez e confira **Som e efeitos: Ligado** em **Configurações**. |
| Botões de toque não aparecem | O navegador precisa reportar tela de toque. Teste `index.html?touch=1` no PC. |
| Save sumiu | Cada endereço/navegador tem seu próprio `localStorage`; o save do arquivo local não é o do site. |
| Repositório privado | O Pages em repositório privado depende do plano do GitHub. Para uso pessoal simples, use um repositório público. |

## Alternativa: rodar offline sem GitHub

- **PC:** abra `index.html` ou use `jogar.bat` / `bash jogar.sh`.
- **Celular:** envie `LendasDaMata.html` e abra em um navegador que execute HTML local.
  No Android o Chrome abre; no iOS use um gerenciador de arquivos com visualizador HTML.
- Nada disso exige administrador, instalação ou internet.
