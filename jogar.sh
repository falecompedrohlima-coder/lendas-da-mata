#!/usr/bin/env bash
# Abre o jogo no navegador padrao (Linux/macOS).
set -e
cd "$(dirname "$0")"

if [ -f index.html ]; then
  alvo="index.html"
elif [ -f LendasDaMata.html ]; then
  alvo="LendasDaMata.html"
else
  echo "Nao encontrei index.html nem LendasDaMata.html nesta pasta."
  exit 1
fi

if command -v xdg-open >/dev/null 2>&1; then
  xdg-open "$alvo"
elif command -v open >/dev/null 2>&1; then
  open "$alvo"
else
  echo "Abra o arquivo $alvo no seu navegador."
fi
