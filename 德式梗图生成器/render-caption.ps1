param(
  [Parameter(Mandatory)][string]$Picture,
  [Parameter(Mandatory)][string]$Output
)

$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Drawing
[Console]::InputEncoding = [Text.UTF8Encoding]::new($false)
$caption = [Console]::In.ReadToEnd().Trim()
$image = [Drawing.Image]::FromFile($Picture)
$font = [Drawing.Font]::new('Microsoft YaHei', 38, [Drawing.FontStyle]::Regular, [Drawing.GraphicsUnit]::Pixel)
$format = [Drawing.StringFormat]::GenericDefault
$format.FormatFlags = [Drawing.StringFormatFlags]::LineLimit
$measureBitmap = [Drawing.Bitmap]::new(1, 1)
$measure = [Drawing.Graphics]::FromImage($measureBitmap)
$lineArea = [Drawing.SizeF]::new(752, 800)

try {
  # Keep the dialogue breaks chosen by the writer, including each speaker's closing quote.
  if ($caption -notmatch '[\r\n]' -and $measure.MeasureString($caption, $font).Width -gt $lineArea.Width) {
    $sentences = @([regex]::Matches($caption, '[^，。！？]+[，。！？]*[」』\u201D\u2019）]*') | ForEach-Object { $_.Value })
    if ($sentences.Count -gt 1 -and ($sentences -join '') -ceq $caption -and @( $sentences | Where-Object {
      $measure.MeasureString($_, $font).Width -gt $lineArea.Width
    }).Count -eq 0) {
      $caption = $sentences -join [Environment]::NewLine
    }
  }
  $heading = $measure.MeasureString($caption, $font, $lineArea, $format)
  $pictureTop = [int][Math]::Ceiling($heading.Height) + 44
  $canvas = [Drawing.Bitmap]::new(800, $pictureTop + $image.Height + 22)
  try {
    $graphics = [Drawing.Graphics]::FromImage($canvas)
    try {
      $graphics.Clear([Drawing.Color]::White)
      $graphics.TextRenderingHint = [Drawing.Text.TextRenderingHint]::AntiAliasGridFit
      $captionRect = [Drawing.RectangleF]::new(24, 22, 752, $heading.Height + 4)
      $graphics.DrawString($caption, $font, [Drawing.Brushes]::Black, $captionRect, $format)
      $destination = [Drawing.Rectangle]::new([int]((800 - $image.Width) / 2), $pictureTop, $image.Width, $image.Height)
      $graphics.DrawImage($image, $destination, 0, 0, $image.Width, $image.Height, [Drawing.GraphicsUnit]::Pixel)
      $canvas.Save($Output, [Drawing.Imaging.ImageFormat]::Png)
    } finally {
      $graphics.Dispose()
    }
  } finally {
    $canvas.Dispose()
  }
} finally {
  $measure.Dispose()
  $measureBitmap.Dispose()
  $format.Dispose()
  $font.Dispose()
  $image.Dispose()
}
