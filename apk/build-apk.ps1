# Gera o APK "Matadores de Lendas" (Windows).
#
# Uso:
#   powershell -ExecutionPolicy Bypass -File .\apk\build-apk.ps1
#
# O script baixa o JDK 17 e o Android build-tools/platform na primeira vez
# (ficam em %LOCALAPPDATA%\Temp\opencode\lendas-apk-tools) e depois so reusa.
# Saida: LendasDaMata.apk na raiz do projeto.

param(
    [string]$Output = '',
    [switch]$KeepWork
)

$ErrorActionPreference = 'Stop'
$apkDir = $PSScriptRoot
$proj = Split-Path $apkDir -Parent
$tmpRoot = Join-Path $env:LOCALAPPDATA 'Temp\opencode'
$tools = Join-Path $tmpRoot 'lendas-apk-tools'
$work = Join-Path $tmpRoot 'lendas-apk-build'
$enc = [System.Text.UTF8Encoding]::new($false)

if (-not $Output) { $Output = Join-Path $proj 'LendasDaMata.apk' }

function Write-Step($text) { Write-Host "`n== $text ==" -ForegroundColor Cyan }

function Get-ToolFile($root, $name) {
    $f = Get-ChildItem -LiteralPath $root -Recurse -Filter $name -ErrorAction SilentlyContinue |
        Select-Object -First 1
    if (-not $f) { throw "Nao encontrei $name em $root" }
    return $f.FullName
}

function Get-Archive($url, $dest) {
    if (Test-Path -LiteralPath $dest) { return }
    New-Item -ItemType Directory -Force -Path (Split-Path $dest -Parent) | Out-Null
    Write-Host "Baixando $url"
    $curl = Join-Path $env:SystemRoot 'System32\curl.exe'
    if (Test-Path $curl) {
        & $curl -L --retry 3 --retry-delay 2 -o $dest $url
        if ($LASTEXITCODE -ne 0) { throw "Falha ao baixar $url" }
    } else {
        Invoke-WebRequest -Uri $url -OutFile $dest -UseBasicParsing -TimeoutSec 900
    }
}

function Expand-Zip($zip, $dest) {
    New-Item -ItemType Directory -Force -Path $dest | Out-Null
    $tar = Join-Path $env:SystemRoot 'System32\tar.exe'
    if (Test-Path $tar) {
        & $tar -xf $zip -C $dest
        if ($LASTEXITCODE -eq 0) { return }
    }
    Expand-Archive -LiteralPath $zip -DestinationPath $dest -Force
}

function Download-Tools {
    New-Item -ItemType Directory -Force -Path $tools | Out-Null

    $jdkZip = Join-Path $tools 'OpenJDK17.zip'
    $jdkDir = Join-Path $tools 'jdk'
    if (-not (Test-Path (Join-Path $jdkDir 'java.exe'))) {
        Get-Archive 'https://api.adoptium.net/v3/binary/latest/17/ga/windows/x64/jdk/hotspot/normal/eclipse' $jdkZip
        Write-Step 'Extraindo JDK 17'
        Expand-Zip $jdkZip $jdkDir
    }

    $btZip = Join-Path $tools 'build-tools-34.zip'
    $btDir = Join-Path $tools 'build-tools'
    if (-not (Get-ChildItem -LiteralPath $btDir -Recurse -Filter 'aapt2.exe' -ErrorAction SilentlyContinue)) {
        Get-Archive 'https://dl.google.com/android/repository/build-tools_r34-windows.zip' $btZip
        Write-Step 'Extraindo build-tools 34'
        Expand-Zip $btZip $btDir
    }

    $pfZip = Join-Path $tools 'platform-34.zip'
    $pfDir = Join-Path $tools 'platform'
    if (-not (Get-ChildItem -LiteralPath $pfDir -Recurse -Filter 'android.jar' -ErrorAction SilentlyContinue)) {
        Get-Archive 'https://dl.google.com/android/repository/platform-34-ext7_r03.zip' $pfZip
        Write-Step 'Extraindo Android platform 34'
        Expand-Zip $pfZip $pfDir
    }
}

Download-Tools

$javaExe = Get-ToolFile (Join-Path $tools 'jdk') 'java.exe'
$jdkHome = Split-Path (Split-Path $javaExe -Parent) -Parent
$env:JAVA_HOME = $jdkHome
$env:PATH = (Join-Path $jdkHome 'bin') + ';' + $env:PATH

$aapt2 = Get-ToolFile (Join-Path $tools 'build-tools') 'aapt2.exe'
$aapt = Get-ToolFile (Join-Path $tools 'build-tools') 'aapt.exe'
$d8 = Get-ToolFile (Join-Path $tools 'build-tools') 'd8.bat'
$zipalign = Get-ToolFile (Join-Path $tools 'build-tools') 'zipalign.exe'
$apksigner = Get-ToolFile (Join-Path $tools 'build-tools') 'apksigner.bat'
$androidJar = Get-ToolFile (Join-Path $tools 'platform') 'android.jar'
$keytool = Get-ToolFile (Join-Path $tools 'jdk') 'keytool.exe'

Write-Step 'Preparando arquivos'
if (Test-Path -LiteralPath $work) { Remove-Item -LiteralPath $work -Recurse -Force }
$assetsDir = Join-Path $work 'assets'
$classesDir = Join-Path $work 'classes'
$dexDir = Join-Path $work 'dex'
$srcRoot = Join-Path $work 'input'
New-Item -ItemType Directory -Force -Path $assetsDir, $classesDir, $dexDir, $srcRoot | Out-Null

# Copia as fontes para um caminho sem acentos: o aapt2 no Windows pode
# falhar ao abrir pastas com caracteres nao-ASCII (ex.: "Projeto Padrao").
Copy-Item -LiteralPath (Join-Path $apkDir 'res') -Destination $srcRoot -Recurse -Force
Copy-Item -LiteralPath (Join-Path $apkDir 'src') -Destination $srcRoot -Recurse -Force
Copy-Item -LiteralPath (Join-Path $apkDir 'AndroidManifest.xml') -Destination $srcRoot -Force

$gameHtml = Join-Path $proj 'LendasDaMata.html'
if (-not (Test-Path -LiteralPath $gameHtml)) {
    throw "LendasDaMata.html nao encontrado. Rode build-single.ps1 na raiz do projeto primeiro."
}
$html = [System.IO.File]::ReadAllText($gameHtml, $enc)
$shim = [System.IO.File]::ReadAllText((Join-Path $apkDir 'tts-shim.html'), $enc)
if ($html -notmatch '__androidTTS') {
    if (-not $html.Contains('<body>')) { throw 'Tag <body> nao encontrada no HTML do jogo.' }
    $html = $html.Replace('<body>', "<body>`r`n" + $shim)
}
[System.IO.File]::WriteAllText((Join-Path $assetsDir 'LendasDaMata.html'), $html, $enc)

Write-Step 'Compilando recursos (aapt2)'
$compiled = Join-Path $work 'compiled.zip'
& $aapt2 compile --dir (Join-Path $srcRoot 'res') -o $compiled
if ($LASTEXITCODE -ne 0) { throw 'aapt2 compile falhou' }

$baseApk = Join-Path $work 'base.apk'
& $aapt2 link -o $baseApk -I $androidJar --manifest (Join-Path $srcRoot 'AndroidManifest.xml') `
    -R $compiled -A $assetsDir --auto-add-overlay --min-sdk-version 21 --target-sdk-version 34
if ($LASTEXITCODE -ne 0) { throw 'aapt2 link falhou' }

Write-Step 'Compilando Java (javac)'
$javaFiles = Get-ChildItem -LiteralPath (Join-Path $srcRoot 'src') -Recurse -Filter '*.java' |
    ForEach-Object { $_.FullName }
& (Join-Path $jdkHome 'bin\javac.exe') -encoding UTF-8 -source 8 -target 8 -Xlint:-options `
    -classpath $androidJar -d $classesDir $javaFiles
if ($LASTEXITCODE -ne 0) { throw 'javac falhou' }

Write-Step 'Gerando classes.dex (d8)'
$classFiles = Get-ChildItem -LiteralPath $classesDir -Recurse -Filter '*.class' |
    ForEach-Object { $_.FullName }
& $d8 --release --lib $androidJar --min-api 21 --output $dexDir $classFiles
if ($LASTEXITCODE -ne 0) { throw 'd8 falhou' }

$dex = Join-Path $dexDir 'classes.dex'
if (-not (Test-Path -LiteralPath $dex)) { throw 'classes.dex nao gerado' }

Write-Step 'Montando APK'
Add-Type -AssemblyName System.IO.Compression.FileSystem
$zip = [System.IO.Compression.ZipFile]::Open($baseApk, 'Update')
try {
    $entry = $zip.GetEntry('classes.dex')
    if ($entry) { $entry.Delete() }
    [void][System.IO.Compression.ZipFileExtensions]::CreateEntryFromFile(
        $zip, $dex, 'classes.dex', [System.IO.Compression.CompressionLevel]::Optimal)
} finally {
    $zip.Dispose()
}

$unsigned = Join-Path $work 'unsigned.apk'
Move-Item -LiteralPath $baseApk -Destination $unsigned -Force

$aligned = Join-Path $work 'aligned.apk'
& $zipalign -f -p 4 $unsigned $aligned
if ($LASTEXITCODE -ne 0) { throw 'zipalign falhou' }

$ks = Join-Path $apkDir 'debug.keystore'
if (-not (Test-Path -LiteralPath $ks)) {
    Write-Step 'Criando keystore de assinatura'
    & $keytool -genkeypair -v -keystore $ks -storepass android -keypass android `
        -alias androiddebugkey -keyalg RSA -keysize 2048 -validity 10000 `
        -dname 'CN=Matadores de Lendas, OU=Dev, O=Matadores de Lendas, L=Curitiba, ST=PR, C=BR'
    if ($LASTEXITCODE -ne 0) { throw 'keytool falhou' }
}

Write-Step 'Assinando APK'
$signed = Join-Path $work 'LendasDaMata.apk'
if (Test-Path -LiteralPath $signed) { Remove-Item -LiteralPath $signed -Force }
& $apksigner sign --ks $ks --ks-key-alias androiddebugkey `
    --ks-pass pass:android --key-pass pass:android --out $signed $aligned
if ($LASTEXITCODE -ne 0) { throw 'apksigner falhou' }

Write-Step 'Verificando APK'
& $apksigner verify --print-certs $signed
if ($LASTEXITCODE -ne 0) { throw 'verificacao da assinatura falhou' }

& $aapt dump badging $signed | Select-Object -First 8

if (Test-Path -LiteralPath $Output) { Remove-Item -LiteralPath $Output -Force }
Copy-Item -LiteralPath $signed -Destination $Output -Force

$sizeMb = [math]::Round((Get-Item -LiteralPath $Output).Length / 1MB, 2)
Write-Host "`nAPK gerado: $Output ($sizeMb MB)" -ForegroundColor Green

if (-not $KeepWork) {
    Remove-Item -LiteralPath $work -Recurse -Force -ErrorAction SilentlyContinue
}
