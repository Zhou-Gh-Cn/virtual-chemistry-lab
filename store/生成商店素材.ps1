param(
    [string]$StoreDir = $PSScriptRoot
)

$ErrorActionPreference = "Stop"
Add-Type -AssemblyName System.Drawing

$store = [IO.Path]::GetFullPath($StoreDir)
$root = [IO.Path]::GetFullPath((Join-Path $store ".."))
$shots = Join-Path $store "screenshots"
New-Item -ItemType Directory -Force -Path $shots | Out-Null

$icon = Join-Path $root "web\icons\icon-512.png"
$iconOut = Join-Path $store "icon-512.png"
Copy-Item -LiteralPath $icon -Destination $iconOut -Force

function New-Bitmap([int]$w, [int]$h) {
    $bmp = [Drawing.Bitmap]::new($w, $h)
    $g = [Drawing.Graphics]::FromImage($bmp)
    $g.SmoothingMode = [Drawing.Drawing2D.SmoothingMode]::AntiAlias
    $g.InterpolationMode = [Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
    $g.PixelOffsetMode = [Drawing.Drawing2D.PixelOffsetMode]::HighQuality
    $g.TextRenderingHint = [Drawing.Text.TextRenderingHint]::AntiAliasGridFit
    return @($bmp, $g)
}

function Add-Glow($g, [int]$cx, [int]$cy, [int]$r, [Drawing.Color]$color) {
    $path = New-Object Drawing.Drawing2D.GraphicsPath
    $path.AddEllipse($cx - $r, $cy - $r, 2 * $r, 2 * $r)
    $brush = New-Object Drawing.Drawing2D.PathGradientBrush $path
    $brush.CenterColor = $color
    $brush.SurroundColors = @([Drawing.Color]::FromArgb(0, $color))
    $g.FillPath($brush, $path)
    $brush.Dispose()
    $path.Dispose()
}

function Draw-RoundedCard($g, [int]$x, [int]$y, [int]$w, [int]$h, [int]$r, [Drawing.Color]$fill, [Drawing.Color]$border) {
    $path = New-Object Drawing.Drawing2D.GraphicsPath
    $path.AddArc($x, $y, $r, $r, 180, 90)
    $path.AddArc($x + $w - $r, $y, $r, $r, 270, 90)
    $path.AddArc($x + $w - $r, $y + $h - $r, $r, $r, 0, 90)
    $path.AddArc($x, $y + $h - $r, $r, $r, 90, 90)
    $path.CloseFigure()
    $b = New-Object Drawing.SolidBrush $fill
    $p = [Drawing.Pen]::new($border, 2)
    $g.FillPath($b, $path)
    $g.DrawPath($p, $path)
    $b.Dispose(); $p.Dispose(); $path.Dispose()
}

# 1024x500 特色图
$bmp, $g = New-Bitmap 1024 500
$rect = [Drawing.Rectangle]::new(0, 0, 1024, 500)
$bg = [Drawing.Drawing2D.LinearGradientBrush]::new($rect, [Drawing.Color]::FromArgb(7,16,24), [Drawing.Color]::FromArgb(16,36,46), 20)
$g.FillRectangle($bg, $rect)
$bg.Dispose()
Add-Glow $g 880 250 300 ([Drawing.Color]::FromArgb(70, 69, 214, 191))
Add-Glow $g 90 60 220 ([Drawing.Color]::FromArgb(45, 143, 216, 255))

$titleFont = [Drawing.Font]::new("Microsoft YaHei", 48, [Drawing.FontStyle]::Bold, [Drawing.GraphicsUnit]::Pixel)
$subFont = [Drawing.Font]::new("Microsoft YaHei", 22, [Drawing.FontStyle]::Regular, [Drawing.GraphicsUnit]::Pixel)
$smallFont = [Drawing.Font]::new("Microsoft YaHei", 18, [Drawing.FontStyle]::Regular, [Drawing.GraphicsUnit]::Pixel)
$microFont = [Drawing.Font]::new("Microsoft YaHei", 13, [Drawing.FontStyle]::Regular, [Drawing.GraphicsUnit]::Pixel)

$white = New-Object Drawing.SolidBrush ([Drawing.Color]::FromArgb(240, 250, 252))
$teal = New-Object Drawing.SolidBrush ([Drawing.Color]::FromArgb(143, 224, 212))
$muted = New-Object Drawing.SolidBrush ([Drawing.Color]::FromArgb(160, 185, 190))

$g.DrawString("虚拟化学实验室", $titleFont, $white, 62, 104)
$g.DrawString("3D 实验台 · 458 种试剂 · 30 个教材实验", $subFont, $teal, 66, 178)
$g.DrawString("免费 · 无广告 · 不收集个人信息", $smallFont, $muted, 66, 226)
$g.DrawString("VIRTUAL CHEMISTRY LAB", $microFont, $teal, 68, 292)

$iconImg = [Drawing.Image]::FromFile($icon)
$g.DrawImage($iconImg, 754, 110, 250, 250)
$iconImg.Dispose()

$linePen = [Drawing.Pen]::new([Drawing.Color]::FromArgb(60, 69, 214, 191), 2)
$g.DrawLine($linePen, 66, 338, 380, 338)
$linePen.Dispose()
$g.DrawString("虚拟实验有风险，现实操作勿模仿", $microFont, $muted, 66, 360)

$featureOut = Join-Path $store "feature-graphic-1024x500.png"
$bmp.Save($featureOut, [Drawing.Imaging.ImageFormat]::Png)
$g.Dispose(); $bmp.Dispose()

function New-StoreShot([string]$out, [string]$source, [string]$title, [string]$subtitle, [int]$srcX, [int]$srcY, [int]$srcW, [int]$srcH, [int]$dstX, [int]$dstY, [int]$dstW, [int]$dstH) {
    $bmp, $g = New-Bitmap 1080 1920
    $rect = [Drawing.Rectangle]::new(0, 0, 1080, 1920)
    $bg = [Drawing.Drawing2D.LinearGradientBrush]::new($rect, [Drawing.Color]::FromArgb(6,14,22), [Drawing.Color]::FromArgb(15,35,45), 90)
    $g.FillRectangle($bg, $rect)
    $bg.Dispose()
    Add-Glow $g 930 180 420 ([Drawing.Color]::FromArgb(55, 69, 214, 191))
    Add-Glow $g 120 1800 360 ([Drawing.Color]::FromArgb(35, 143, 216, 255))

    $titleFont = [Drawing.Font]::new("Microsoft YaHei", 46, [Drawing.FontStyle]::Bold, [Drawing.GraphicsUnit]::Pixel)
    $subFont = [Drawing.Font]::new("Microsoft YaHei", 21, [Drawing.FontStyle]::Regular, [Drawing.GraphicsUnit]::Pixel)
    $white = New-Object Drawing.SolidBrush ([Drawing.Color]::FromArgb(240, 250, 252))
    $teal = New-Object Drawing.SolidBrush ([Drawing.Color]::FromArgb(143, 224, 212))

    $g.DrawString($title, $titleFont, $white, 54, 64)
    $g.DrawString($subtitle, $subFont, $teal, 58, 132)

    Draw-RoundedCard $g ($dstX - 14) ($dstY - 14) ($dstW + 28) ($dstH + 28) 30 ([Drawing.Color]::FromArgb(255, 250, 252)) ([Drawing.Color]::FromArgb(50, 69, 214, 191))

    $img = [Drawing.Image]::FromFile($source)
    $srcRect = [Drawing.Rectangle]::new($srcX, $srcY, $srcW, $srcH)
    $dstRect = [Drawing.Rectangle]::new($dstX, $dstY, $dstW, $dstH)
    $g.DrawImage($img, $dstRect, $srcRect, [Drawing.GraphicsUnit]::Pixel)
    $img.Dispose()

    $g.DrawString("虚拟化学实验室 · v1.5.1", [Drawing.Font]::new("Microsoft YaHei", 14, [Drawing.FontStyle]::Regular, [Drawing.GraphicsUnit]::Pixel), [Drawing.SolidBrush]::new([Drawing.Color]::FromArgb(120, 160, 185, 190)), 58, 1862)

    $bmp.Save($out, [Drawing.Imaging.ImageFormat]::Png)
    $g.Dispose(); $bmp.Dispose()
}

$rawMobile = Join-Path $shots "_source\raw-mobile.png"
$preset = Join-Path $root "release\screenshots\手机布局预览.png"
if (-not (Test-Path -LiteralPath $rawMobile)) { throw "缺少 $rawMobile；先运行截图命令" }
if (-not (Test-Path -LiteralPath $preset)) { throw "缺少 $preset" }

New-StoreShot (Join-Path $shots "01-主界面.png") $rawMobile "3D 虚拟实验台" "拖动器材 · 连接导管 · 实时数据" 0 390 1080 1530 50 300 980 1388
New-StoreShot (Join-Path $shots "02-实验预设.png") $preset "30 个教材实验预设" "按人教版九年级章节整理 · 一键载入" 0 0 492 1100 190 270 700 1565
New-StoreShot (Join-Path $shots "03-任务与数据.png") $preset "实验任务与实时数据" "任务自动判定 · 体系数据同步更新" 0 860 492 884 82 270 916 1645

Write-Output "ICON=$iconOut"
Write-Output "FEATURE=$featureOut"
Write-Output "SCREENSHOTS=$shots"
Get-ChildItem -LiteralPath $shots -Filter "0*.png" | Select-Object Name,Length
