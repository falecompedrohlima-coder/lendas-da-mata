# Matadores de Lendas — desktop (Windows/Linux)

Pacote desktop em Electron que roda o jogo offline, com a mesma build do
`LendasDaMata.html` (sem internet, sem servidor, sem arquivos externos).

## Baixar pronto

Na página de releases do repositório:

- **Windows**: `MatadoresDeLendas-1.8.1-windows-portable.exe` (roda sem instalar)
  ou `MatadoresDeLendas-1.8.1-windows-setup.exe` (instalador).
- **Linux**: `MatadoresDeLendas-1.8.1-linux-x86_64.AppImage`.

No Linux, dê permissão de execução antes de abrir:

```bash
chmod +x MatadoresDeLendas-1.8.1-linux-x86_64.AppImage
./MatadoresDeLendas-1.8.1-linux-x86_64.AppImage
```

Se o AppImage reclamar de FUSE, instale `libfuse2` (Ubuntu/Debian) ou rode com
`--appimage-extract-and-run`.

## Controles

- Teclado e mouse como no navegador.
- **F11** alterna tela cheia.
- O save fica na pasta de dados do Electron (`localStorage`), separado do save
  do navegador/APK.

## Compilar

Precisa de Node.js 20+.

```bash
cd desktop
npm install
npm run sync   # copia ../LendasDaMata.html para game/
npm start      # abre em modo desenvolvimento
npm run dist:win    # gera os .exe em dist/
npm run dist:linux  # gera o .AppImage em dist/
```

O `npm run sync` também roda automaticamente antes de `npm start` e `npm run dist`.

O build oficial é feito pelo GitHub Actions em `.github/workflows/desktop.yml`:
um runner Windows gera os `.exe` e um runner Ubuntu gera o `.AppImage`. Para
anexar os arquivos a uma release existente:

```bash
gh workflow run desktop.yml -f release_tag=v1.8.1
```

## Aviso do Windows

Os executáveis não são assinados digitalmente. Na primeira execução o Windows
pode mostrar "O Windows protegeu o seu PC"; clique em **Mais informações** e
**Executar assim mesmo**.
