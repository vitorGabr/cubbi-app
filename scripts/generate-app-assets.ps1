param(
  [Parameter(Mandatory = $true)]
  [string]$OutputDirectory
)

Add-Type -AssemblyName System.Drawing

$assetTeal = [System.Drawing.ColorTranslator]::FromHtml('#12A594')
$assetWhite = [System.Drawing.Color]::White
$assetTransparent = [System.Drawing.Color]::Transparent

function New-RoundedRectanglePath {
  param(
    [float]$X,
    [float]$Y,
    [float]$Width,
    [float]$Height,
    [float]$Radius
  )

  $assetPath = [System.Drawing.Drawing2D.GraphicsPath]::new()
  $assetDiameter = $Radius * 2
  $assetPath.AddArc($X, $Y, $assetDiameter, $assetDiameter, 180, 90)
  $assetPath.AddArc($X + $Width - $assetDiameter, $Y, $assetDiameter, $assetDiameter, 270, 90)
  $assetPath.AddArc($X + $Width - $assetDiameter, $Y + $Height - $assetDiameter, $assetDiameter, $assetDiameter, 0, 90)
  $assetPath.AddArc($X, $Y + $Height - $assetDiameter, $assetDiameter, $assetDiameter, 90, 90)
  $assetPath.CloseFigure()
  return $assetPath
}

function Draw-BrandMark {
  param(
    [System.Drawing.Graphics]$Graphics,
    [System.Drawing.Color]$TileColor,
    [System.Drawing.Color]$SymbolColor,
    [System.Drawing.Color]$DotColor,
    [bool]$TileVisible = $true
  )

  $assetState = $Graphics.Save()
  $Graphics.TranslateTransform(512, 512)
  $Graphics.RotateTransform(-6)
  $Graphics.TranslateTransform(-512, -512)

  if ($TileVisible) {
    $assetTilePath = New-RoundedRectanglePath -X 274 -Y 274 -Width 476 -Height 476 -Radius 112
    $assetTileBrush = [System.Drawing.SolidBrush]::new($TileColor)
    $Graphics.FillPath($assetTileBrush, $assetTilePath)
    $assetTileBrush.Dispose()
    $assetTilePath.Dispose()
  }

  $assetSymbolPen = [System.Drawing.Pen]::new($SymbolColor, 50)
  $assetSymbolPen.StartCap = [System.Drawing.Drawing2D.LineCap]::Round
  $assetSymbolPen.EndCap = [System.Drawing.Drawing2D.LineCap]::Round
  $Graphics.DrawEllipse($assetSymbolPen, 378, 350, 222, 222)
  $Graphics.DrawLine($assetSymbolPen, 578, 550, 660, 632)
  $assetSymbolPen.Dispose()

  # Alfinete de mapa dentro da lupa (glifo da marca nos mockups).
  $assetPinPath = [System.Drawing.Drawing2D.GraphicsPath]::new()
  $assetPinPath.AddArc(434, 396, 110, 110, 150, 240)
  $assetPinPath.AddLine(489, 531, 489, 531)
  $assetPinPath.CloseFigure()
  $assetPinBrush = [System.Drawing.SolidBrush]::new($SymbolColor)
  $Graphics.FillPath($assetPinBrush, $assetPinPath)
  $assetPinBrush.Dispose()
  $assetPinPath.Dispose()

  $assetDotBrush = [System.Drawing.SolidBrush]::new($DotColor)
  $Graphics.FillEllipse($assetDotBrush, 469, 432, 40, 40)
  $assetDotBrush.Dispose()

  $Graphics.Restore($assetState)
}

function Save-BrandAsset {
  param(
    [string]$Path,
    [int]$Size,
    [System.Drawing.Color]$BackgroundColor,
    [System.Drawing.Color]$TileColor,
    [System.Drawing.Color]$SymbolColor,
    [System.Drawing.Color]$DotColor,
    [bool]$TileVisible = $true
  )

  $assetBitmap = [System.Drawing.Bitmap]::new(
    $Size,
    $Size,
    [System.Drawing.Imaging.PixelFormat]::Format32bppArgb
  )
  $assetGraphics = [System.Drawing.Graphics]::FromImage($assetBitmap)
  $assetGraphics.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
  $assetGraphics.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
  $assetGraphics.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality
  $assetGraphics.Clear($BackgroundColor)
  $assetScale = $Size / 1024
  $assetGraphics.ScaleTransform($assetScale, $assetScale)
  Draw-BrandMark -Graphics $assetGraphics -TileColor $TileColor -SymbolColor $SymbolColor -DotColor $DotColor -TileVisible $TileVisible
  $assetBitmap.Save($Path, [System.Drawing.Imaging.ImageFormat]::Png)
  $assetGraphics.Dispose()
  $assetBitmap.Dispose()
}

$assetOutput = [System.IO.Path]::GetFullPath($OutputDirectory)
[System.IO.Directory]::CreateDirectory($assetOutput) | Out-Null

Save-BrandAsset -Path (Join-Path $assetOutput 'icon.png') -Size 1024 -BackgroundColor $assetTeal -TileColor $assetWhite -SymbolColor $assetTeal -DotColor $assetWhite
Save-BrandAsset -Path (Join-Path $assetOutput 'splash-icon.png') -Size 512 -BackgroundColor $assetTransparent -TileColor $assetWhite -SymbolColor $assetTeal -DotColor $assetWhite
Save-BrandAsset -Path (Join-Path $assetOutput 'android-icon-foreground.png') -Size 1024 -BackgroundColor $assetTransparent -TileColor $assetWhite -SymbolColor $assetTeal -DotColor $assetWhite
Save-BrandAsset -Path (Join-Path $assetOutput 'android-icon-monochrome.png') -Size 1024 -BackgroundColor $assetTransparent -TileColor $assetWhite -SymbolColor $assetWhite -DotColor $assetWhite -TileVisible $false
Save-BrandAsset -Path (Join-Path $assetOutput 'favicon.png') -Size 64 -BackgroundColor $assetTeal -TileColor $assetWhite -SymbolColor $assetTeal -DotColor $assetWhite
