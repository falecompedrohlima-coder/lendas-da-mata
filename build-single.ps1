# Gera LendasDaMata.html (arquivo unico, offline) a partir de index.html + js/.
# Uso no Windows: clique com o botao direito > "Executar com PowerShell",
# ou no terminal: powershell -ExecutionPolicy Bypass -File .\build-single.ps1
$ErrorActionPreference = 'Stop'
$root = $PSScriptRoot
$enc = [System.Text.UTF8Encoding]::new($false)

$html = [System.IO.File]::ReadAllText((Join-Path $root 'index.html'), $enc)
$files = @('audio', 'story', 'levels', 'util', 'textures', 'entities', 'criatura-jacare', 'corpo-seco', 'coronel-quadrado', 'bruxa', 'bode', 'boss', 'ui', 'game')

foreach ($f in $files) {
  $tag = '<script src="js/' + $f + '.js"></script>'
  $path = Join-Path $root ('js\' + $f + '.js')
  $code = [System.IO.File]::ReadAllText($path, $enc)
  if (-not $html.Contains($tag)) { throw "Tag nao encontrada no index.html: $tag" }
  $html = $html.Replace($tag, "<script>`n$code`n</script>")
}

$out = Join-Path $root 'LendasDaMata.html'
[System.IO.File]::WriteAllText($out, $html, $enc)
Write-Host ("Gerado: {0} ({1:N0} bytes)" -f $out, (Get-Item $out).Length)
