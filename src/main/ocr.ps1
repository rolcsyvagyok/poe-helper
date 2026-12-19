# Screen OCR for the PoE2 reward overlay: Windows' own OCR (Windows.Media.Ocr), no extra download.
# One JSON request per stdin line: {"x":..,"y":..,"w":..,"h":..,"scale":2,"words":false} in physical screen pixels.
# One JSON answer per line: {"lines":[{"text":"..","x":..,"y":..,"w":..,"h":..}]} in the area's own pixels.
$ErrorActionPreference = 'Stop'
$ProgressPreference = 'SilentlyContinue'
[Console]::OutputEncoding = New-Object System.Text.UTF8Encoding $false
Add-Type -AssemblyName System.Drawing
Add-Type -AssemblyName System.Runtime.WindowsRuntime
Add-Type -Name Dpi -Namespace PoeHelper -MemberDefinition '[DllImport("user32.dll")] public static extern bool SetProcessDPIAware();'
[void][PoeHelper.Dpi]::SetProcessDPIAware()
$null = [Windows.Media.Ocr.OcrEngine, Windows.Foundation, ContentType = WindowsRuntime]
$null = [Windows.Graphics.Imaging.BitmapDecoder, Windows.Foundation, ContentType = WindowsRuntime]
$null = [Windows.Graphics.Imaging.SoftwareBitmap, Windows.Foundation, ContentType = WindowsRuntime]
$null = [Windows.Graphics.Imaging.BitmapPixelFormat, Windows.Foundation, ContentType = WindowsRuntime]
$null = [Windows.Globalization.Language, Windows.Foundation, ContentType = WindowsRuntime]
$asTask = ([System.WindowsRuntimeSystemExtensions].GetMethods() | Where-Object { $_.Name -eq 'AsTask' -and $_.GetParameters().Count -eq 1 -and $_.GetParameters()[0].ParameterType.Name -eq 'IAsyncOperation`1' })[0]
function Wait-Op($op, [Type]$type) { $t = $asTask.MakeGenericMethod($type).Invoke($null, @($op)); [void]$t.Wait(-1); $t.Result }

# The picture's pixels handed straight to the OCR, without saving it as a BMP and decoding it again (about 50 ms
# less on a whole 1440p window). If this Windows can't do that, the BMP way is used from then on.
$direct = $true
function Get-Direct([System.Drawing.Bitmap]$bmp) {
  $rect = New-Object System.Drawing.Rectangle 0, 0, $bmp.Width, $bmp.Height
  $data = $bmp.LockBits($rect, [System.Drawing.Imaging.ImageLockMode]::ReadOnly, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
  try {
    $bytes = New-Object byte[] ($data.Stride * $bmp.Height)
    [System.Runtime.InteropServices.Marshal]::Copy($data.Scan0, $bytes, 0, $bytes.Length)
  } finally { $bmp.UnlockBits($data) }
  $buf = [System.Runtime.InteropServices.WindowsRuntime.WindowsRuntimeBufferExtensions]::AsBuffer($bytes)
  [Windows.Graphics.Imaging.SoftwareBitmap]::CreateCopyFromBuffer($buf, [Windows.Graphics.Imaging.BitmapPixelFormat]::Bgra8, $bmp.Width, $bmp.Height)
}
function Get-ViaBmp([System.Drawing.Bitmap]$bmp) {
  $ms = New-Object System.IO.MemoryStream
  $bmp.Save($ms, [System.Drawing.Imaging.ImageFormat]::Bmp)
  $ms.Position = 0
  $ras = [System.IO.WindowsRuntimeStreamExtensions]::AsRandomAccessStream($ms)
  $dec = Wait-Op ([Windows.Graphics.Imaging.BitmapDecoder]::CreateAsync($ras)) ([Windows.Graphics.Imaging.BitmapDecoder])
  Wait-Op ($dec.GetSoftwareBitmapAsync()) ([Windows.Graphics.Imaging.SoftwareBitmap])
}

$engine = [Windows.Media.Ocr.OcrEngine]::TryCreateFromLanguage([Windows.Globalization.Language]::new('en-US'))
if (-not $engine) { $engine = [Windows.Media.Ocr.OcrEngine]::TryCreateFromUserProfileLanguages() }
if (-not $engine) { [Console]::Out.WriteLine('{"error":"Windows OCR has no English language pack."}'); exit 1 }
[Console]::Out.WriteLine('{"ready":true}')

while ($null -ne ($req = [Console]::In.ReadLine())) {
  try {
    $r = $req | ConvertFrom-Json
    $s = [Math]::Max(1, [double]$r.scale)
    if ($r.file) { $src = New-Object System.Drawing.Bitmap([string]$r.file) } # a saved picture (tests)
    else {
      $src = New-Object System.Drawing.Bitmap([int]$r.w, [int]$r.h)
      $g = [System.Drawing.Graphics]::FromImage($src)
      $g.CopyFromScreen([int]$r.x, [int]$r.y, 0, 0, $src.Size)
      $g.Dispose()
    }
    # bigger letters read better: the game's small fonts come out much cleaner at 2x. At 1x (the whole window) the
    # picture is used as it is: redrawing it at the same size took a good part of the time.
    if ($s -ne 1) {
      $bmp = New-Object System.Drawing.Bitmap([int]($src.Width * $s), [int]($src.Height * $s))
      $g = [System.Drawing.Graphics]::FromImage($bmp)
      $g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
      $g.DrawImage($src, 0, 0, $bmp.Width, $bmp.Height)
      $g.Dispose(); $src.Dispose()
    } else { $bmp = $src }
    # "invert": black text on white, in grey with more contrast (light game text on a busy dark background reads
    # better this way for small crops). Any failure keeps the picture as it was.
    if ($r.PSObject.Properties.Name -contains 'invert' -and [bool]$r.invert) {
      try {
        $k = 1.5
        $cm = New-Object System.Drawing.Imaging.ColorMatrix
        $cm.Matrix00 = -0.299 * $k; $cm.Matrix01 = -0.299 * $k; $cm.Matrix02 = -0.299 * $k
        $cm.Matrix10 = -0.587 * $k; $cm.Matrix11 = -0.587 * $k; $cm.Matrix12 = -0.587 * $k
        $cm.Matrix20 = -0.114 * $k; $cm.Matrix21 = -0.114 * $k; $cm.Matrix22 = -0.114 * $k
        $cm.Matrix33 = 1
        $cm.Matrix40 = 1.25; $cm.Matrix41 = 1.25; $cm.Matrix42 = 1.25; $cm.Matrix44 = 1
        $ia = New-Object System.Drawing.Imaging.ImageAttributes
        $ia.SetColorMatrix($cm)
        $inv = New-Object System.Drawing.Bitmap($bmp.Width, $bmp.Height)
        $gi = [System.Drawing.Graphics]::FromImage($inv)
        $gi.DrawImage($bmp, (New-Object System.Drawing.Rectangle 0, 0, $bmp.Width, $bmp.Height), 0, 0, $bmp.Width, $bmp.Height, [System.Drawing.GraphicsUnit]::Pixel, $ia)
        $gi.Dispose(); $ia.Dispose(); $bmp.Dispose(); $bmp = $inv
      } catch { }
    }
    $sb = $null
    if ($direct) { try { $sb = Get-Direct $bmp } catch { $direct = $false; $sb = $null } }
    if ($null -eq $sb) { $sb = Get-ViaBmp $bmp }
    $bmp.Dispose()
    $res = Wait-Op ($engine.RecognizeAsync($sb)) ([Windows.Media.Ocr.OcrResult])
    $sb.Dispose()
    # each line's box from its words, in plain loops (Measure-Object pipelines cost milliseconds per line, and a
    # whole game window has a hundred lines or more)
    # with "words": true each line also lists its words and their boxes (the Currency Exchange row is one line of
    # several boxes far apart: item, amounts, ratio, payment)
    $wantWords = $false
    if ($r.PSObject.Properties.Name -contains 'words') { $wantWords = [bool]$r.words }
    $lines = @(foreach ($l in $res.Lines) {
      $x0 = [double]::MaxValue; $y0 = [double]::MaxValue; $x1 = 0.0; $y1 = 0.0
      $ws = @()
      foreach ($wd in $l.Words) {
        $b = $wd.BoundingRect
        if ($b.X -lt $x0) { $x0 = $b.X }
        if ($b.Y -lt $y0) { $y0 = $b.Y }
        if ($b.X + $b.Width -gt $x1) { $x1 = $b.X + $b.Width }
        if ($b.Y + $b.Height -gt $y1) { $y1 = $b.Y + $b.Height }
        if ($wantWords) { $ws += ,(@{ t = [string]$wd.Text; x = [int]($b.X / $s); y = [int]($b.Y / $s); w = [int]($b.Width / $s); h = [int]($b.Height / $s) }) }
      }
      if ($x0 -eq [double]::MaxValue) { continue }
      # one plain hashtable literal per case (no keys added afterwards)
      if ($wantWords) {
        @{ text = [string]$l.Text; x = [int]($x0 / $s); y = [int]($y0 / $s); w = [int](($x1 - $x0) / $s); h = [int](($y1 - $y0) / $s); words = $ws }
      } else {
        @{ text = [string]$l.Text; x = [int]($x0 / $s); y = [int]($y0 / $s); w = [int](($x1 - $x0) / $s); h = [int](($y1 - $y0) / $s) }
      }
    })
    [Console]::Out.WriteLine((ConvertTo-Json -Compress -Depth 6 @{ lines = $lines }))
  } catch {
    [Console]::Out.WriteLine((ConvertTo-Json -Compress @{ error = $_.Exception.Message }))
  }
}
