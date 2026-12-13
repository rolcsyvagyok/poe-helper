# Screen OCR for the PoE2 reward overlay: Windows' own OCR (Windows.Media.Ocr), no extra download.
# One JSON request per stdin line: {"x":..,"y":..,"w":..,"h":..,"scale":2} in physical screen pixels.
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
$null = [Windows.Globalization.Language, Windows.Foundation, ContentType = WindowsRuntime]
$asTask = ([System.WindowsRuntimeSystemExtensions].GetMethods() | Where-Object { $_.Name -eq 'AsTask' -and $_.GetParameters().Count -eq 1 -and $_.GetParameters()[0].ParameterType.Name -eq 'IAsyncOperation`1' })[0]
function Wait-Op($op, [Type]$type) { $t = $asTask.MakeGenericMethod($type).Invoke($null, @($op)); [void]$t.Wait(-1); $t.Result }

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
    # bigger letters read better: the game's small fonts come out much cleaner at 2x
    $bmp = New-Object System.Drawing.Bitmap([int]($src.Width * $s), [int]($src.Height * $s))
    $g = [System.Drawing.Graphics]::FromImage($bmp)
    $g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
    $g.DrawImage($src, 0, 0, $bmp.Width, $bmp.Height)
    $g.Dispose(); $src.Dispose()
    $ms = New-Object System.IO.MemoryStream
    $bmp.Save($ms, [System.Drawing.Imaging.ImageFormat]::Bmp); $bmp.Dispose()
    $ms.Position = 0
    $ras = [System.IO.WindowsRuntimeStreamExtensions]::AsRandomAccessStream($ms)
    $dec = Wait-Op ([Windows.Graphics.Imaging.BitmapDecoder]::CreateAsync($ras)) ([Windows.Graphics.Imaging.BitmapDecoder])
    $sb = Wait-Op ($dec.GetSoftwareBitmapAsync()) ([Windows.Graphics.Imaging.SoftwareBitmap])
    $res = Wait-Op ($engine.RecognizeAsync($sb)) ([Windows.Media.Ocr.OcrResult])
    $sb.Dispose(); $ms.Dispose()
    $lines = @(foreach ($l in $res.Lines) {
      $ws = @($l.Words)
      $x0 = ($ws | ForEach-Object { $_.BoundingRect.X } | Measure-Object -Minimum).Minimum
      $y0 = ($ws | ForEach-Object { $_.BoundingRect.Y } | Measure-Object -Minimum).Minimum
      $x1 = ($ws | ForEach-Object { $_.BoundingRect.X + $_.BoundingRect.Width } | Measure-Object -Maximum).Maximum
      $y1 = ($ws | ForEach-Object { $_.BoundingRect.Y + $_.BoundingRect.Height } | Measure-Object -Maximum).Maximum
      [ordered]@{ text = $l.Text; x = [int]($x0 / $s); y = [int]($y0 / $s); w = [int](($x1 - $x0) / $s); h = [int](($y1 - $y0) / $s) }
    })
    [Console]::Out.WriteLine((ConvertTo-Json -Compress -Depth 4 @{ lines = $lines }))
  } catch {
    [Console]::Out.WriteLine((ConvertTo-Json -Compress @{ error = $_.Exception.Message }))
  }
}
