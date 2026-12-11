/*
 * Copia o jogo de arquivo unico (LendasDaMata.html) para dentro do pacote
 * desktop, para o Electron carregar tudo offline com file://.
 */
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..', '..');
const src = path.join(root, 'LendasDaMata.html');
const destDir = path.resolve(__dirname, '..', 'game');
const dest = path.join(destDir, 'LendasDaMata.html');

if (!fs.existsSync(src)) {
  console.error('LendasDaMata.html nao encontrado em ' + root);
  console.error('Rode "powershell -ExecutionPolicy Bypass -File .\\build-single.ps1" na raiz do projeto.');
  process.exit(1);
}

fs.mkdirSync(destDir, { recursive: true });
fs.copyFileSync(src, dest);
const kb = (fs.statSync(dest).size / 1024).toFixed(0);
console.log('Jogo copiado: ' + dest + ' (' + kb + ' KB)');
