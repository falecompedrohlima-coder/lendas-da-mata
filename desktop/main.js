const { app, BrowserWindow, Menu, shell } = require('electron');
const path = require('node:path');
const fs = require('node:fs');

const GAME_FILE = path.join(__dirname, 'game', 'LendasDaMata.html');
let mainWindow = null;

function showMissingGame() {
  const html = [
    '<!DOCTYPE html><html lang="pt-BR"><meta charset="utf-8">',
    '<body style="margin:0;height:100vh;display:flex;align-items:center;justify-content:center;',
    'background:#04060a;color:#e8c96a;font:600 16px \'Segoe UI\',sans-serif;text-align:center;padding:24px">',
    '<div>O arquivo do jogo n&atilde;o foi encontrado.<br><br>',
    '<small style="font-weight:400;color:#8a8172">Rode <b>npm run sync</b> na pasta desktop e abra de novo.</small></div>',
    '</body></html>'
  ].join('');
  mainWindow.loadURL('data:text/html;charset=utf-8,' + encodeURIComponent(html));
}

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1280,
    height: 720,
    minWidth: 640,
    minHeight: 360,
    backgroundColor: '#04060a',
    title: 'Matadores de Lendas',
    icon: path.join(__dirname, 'icon.png'),
    autoHideMenuBar: true,
    show: false,
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      backgroundThrottling: false,
      spellcheck: false
    }
  });

  Menu.setApplicationMenu(null);
  mainWindow.setMenuBarVisibility(false);

  mainWindow.once('ready-to-show', () => {
    mainWindow.show();
    mainWindow.focus();
  });

  if (fs.existsSync(GAME_FILE)) {
    mainWindow.loadFile(GAME_FILE);
  } else {
    showMissingGame();
  }

  /* F11 alterna tela cheia; o jogo usa Esc para pausar. */
  mainWindow.webContents.on('before-input-event', (event, input) => {
    if (input.type === 'keyDown' && input.key === 'F11') {
      event.preventDefault();
      mainWindow.setFullScreen(!mainWindow.isFullScreen());
    }
  });

  /* Nunca sai do jogo por um link: abre no navegador do sistema. */
  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https?:/i.test(url)) shell.openExternal(url);
    return { action: 'deny' };
  });
  mainWindow.webContents.on('will-navigate', (event, url) => {
    if (!url.startsWith('file://')) {
      event.preventDefault();
      if (/^https?:/i.test(url)) shell.openExternal(url);
    }
  });

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  app.setName('Matadores de Lendas');
  app.setAppUserModelId('br.com.lendasdamata.desktop');
  app.commandLine.appendSwitch('autoplay-policy', 'no-user-gesture-required');

  app.on('second-instance', () => {
    if (!mainWindow) return;
    if (mainWindow.isMinimized()) mainWindow.restore();
    mainWindow.show();
    mainWindow.focus();
  });

  app.whenReady().then(() => {
    createWindow();
    app.on('activate', () => {
      if (BrowserWindow.getAllWindows().length === 0) createWindow();
    });
  });

  app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') app.quit();
  });
}
