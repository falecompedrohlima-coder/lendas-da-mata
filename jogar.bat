@echo off
setlocal
cd /d "%~dp0"
if exist "index.html" (
  start "" "index.html"
) else if exist "LendasDaMata.html" (
  start "" "LendasDaMata.html"
) else (
  echo Nao encontrei index.html nem LendasDaMata.html nesta pasta.
  pause
)
