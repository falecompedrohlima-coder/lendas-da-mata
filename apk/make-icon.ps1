# Gera os icones do APK (lua dourada + mata) em varias densidades.
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Drawing

$root = $PSScriptRoot
$size = 512
$bmp = New-Object System.Drawing.Bitmap($size, $size)
$g = [System.Drawing.Graphics]::FromImage($bmp)
$g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
$g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic

# fundo
$rect = New-Object System.Drawing.Rectangle(0, 0, $size, $size)
$bg = New-Object System.Drawing.Drawing2D.LinearGradientBrush($rect,
  [System.Drawing.Color]::FromArgb(255, 9, 26, 18),
  [System.Drawing.Color]::FromArgb(255, 2, 6, 10), 90.0)
$g.FillRectangle($bg, $rect)

# estrelas
$starBrush = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(180, 232, 201, 106))
$rnd = New-Object System.Random(7)
for ($i = 0; $i -lt 26; $i++) {
  $x = $rnd.Next(40, 472); $y = $rnd.Next(30, 250)
  $r = if ($i % 5 -eq 0) { 2.4 } else { 1.3 }
  $g.FillEllipse($starBrush, [single]($x - $r), [single]($y - $r), [single]($r * 2), [single]($r * 2))
}

# lua
$moonRect = New-Object System.Drawing.Rectangle(126, 86, 260, 260)
$moon = New-Object System.Drawing.Drawing2D.GraphicsPath
$moon.AddEllipse($moonRect)
$moonBrush = New-Object System.Drawing.Drawing2D.PathGradientBrush($moon)
$moonBrush.CenterColor = [System.Drawing.Color]::FromArgb(255, 255, 245, 205)
$moonBrush.SurroundColors = @([System.Drawing.Color]::FromArgb(255, 196, 142, 48))
$g.FillPath($moonBrush, $moon)

# mata (silhuetas na frente da lua)
$treeBrush = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(255, 3, 14, 10))
function Add-Tree($g, $brush, [single]$cx, [single]$baseY, [single]$h, [single]$w) {
  $pts = @(
    (New-Object System.Drawing.PointF($cx, ($baseY - $h))),
    (New-Object System.Drawing.PointF(($cx - $w), $baseY)),
    (New-Object System.Drawing.PointF(($cx + $w), $baseY))
  )
  $g.FillPolygon($brush, $pts)
}

Add-Tree $g $treeBrush 70 430 150 62
Add-Tree $g $treeBrush 150 430 205 78
Add-Tree $g $treeBrush 256 430 260 92
Add-Tree $g $treeBrush 360 430 205 78
Add-Tree $g $treeBrush 442 430 150 62

# chao
$groundBrush = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(255, 2, 10, 7))
$g.FillRectangle($groundBrush, 0, 424, $size, $size - 424)

# neblina dourada sobre a base das arvores
$fog = New-Object System.Drawing.Drawing2D.LinearGradientBrush(
  (New-Object System.Drawing.Rectangle(0, 380, $size, 90)),
  [System.Drawing.Color]::FromArgb(0, 232, 201, 106),
  [System.Drawing.Color]::FromArgb(90, 232, 201, 106), 90.0)
$g.FillRectangle($fog, 0, 380, $size, 90)

# anel dourado
$ringPen = New-Object System.Drawing.Pen([System.Drawing.Color]::FromArgb(255, 232, 201, 106), 13)
$g.DrawEllipse($ringPen, 18, 18, $size - 36, $size - 36)
$innerPen = New-Object System.Drawing.Pen([System.Drawing.Color]::FromArgb(90, 255, 244, 200), 2)
$g.DrawEllipse($innerPen, 33, 33, $size - 66, $size - 66)

$g.Dispose()

# salva mestre
$bmp.Save((Join-Path $root 'icon-512.png'), [System.Drawing.Imaging.ImageFormat]::Png)

$targets = @(
  @{ dir = 'mipmap-mdpi';    px = 48  },
  @{ dir = 'mipmap-hdpi';    px = 72  },
  @{ dir = 'mipmap-xhdpi';   px = 96  },
  @{ dir = 'mipmap-xxhdpi';  px = 144 },
  @{ dir = 'mipmap-xxxhdpi'; px = 192 }
)
foreach ($t in $targets) {
  $dir = Join-Path (Join-Path $root 'res') $t.dir
  New-Item -ItemType Directory -Force -Path $dir | Out-Null
  $small = New-Object System.Drawing.Bitmap($t.px, $t.px)
  $sg = [System.Drawing.Graphics]::FromImage($small)
  $sg.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
  $sg.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
  $sg.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality
  $sg.DrawImage($bmp, 0, 0, $t.px, $t.px)
  $sg.Dispose()
  $small.Save((Join-Path $dir 'ic_launcher.png'), [System.Drawing.Imaging.ImageFormat]::Png)
  $small.Dispose()
}
$bmp.Dispose()
Write-Host ("Icones gerados em " + (Join-Path $root 'res'))
