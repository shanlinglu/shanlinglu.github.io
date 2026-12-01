param(
    [Parameter(Mandatory)] [string]$Picture,
    [Parameter(Mandatory)] [string]$Output
)

$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Drawing
[Console]::InputEncoding = [Text.UTF8Encoding]::new($false)
$layout = [Console]::In.ReadToEnd() | ConvertFrom-Json
if ($layout.width -le 0 -or $layout.height -le 0 -or $null -eq $layout.boxes) {
    throw '模板缺少有效的原尺寸或文字框。'
}

function Draw-CaptionBox($graphics, $fontFamily, $box, [double]$scaleX, [double]$scaleY) {
    $caption = ([string]$box.text).Trim()
    if (!$caption) { return }
    if ($box.force_caps -eq $true) { $caption = $caption.ToUpperInvariant() }
    $width = $box.w * $scaleX
    $height = $box.h * $scaleY
    if ($width -lt 2 -or $height -lt 2) { throw '文字框尺寸过小。' }
    $x = $box.x * $scaleX
    $y = $box.y * $scaleY
    $padding = [Math]::Min(4, [Math]::Max(1, [Math]::Min($width, $height) * 0.035))
    $area = [Drawing.RectangleF]::new($padding, $padding, $width - 2 * $padding, $height - 2 * $padding)
    $format = [Drawing.StringFormat]::GenericTypographic
    $format.FormatFlags = [Drawing.StringFormatFlags]::LineLimit
    $format.Trimming = [Drawing.StringTrimming]::None
    $format.Alignment = switch ($box.text_align) {
        'left'  { [Drawing.StringAlignment]::Near }
        'right' { [Drawing.StringAlignment]::Far }
        default { [Drawing.StringAlignment]::Center }
    }
    $format.LineAlignment = switch ($box.vertical_align) {
        'top'    { [Drawing.StringAlignment]::Near }
        'bottom' { [Drawing.StringAlignment]::Far }
        default  { [Drawing.StringAlignment]::Center }
    }
    $style = [Drawing.FontStyle]::Bold
    $state = $graphics.Save()
    $path = [Drawing.Drawing2D.GraphicsPath]::new()
    try {
        # Measure against the full wrapping rectangle. GDI+ returns UTF-16 characters fitted.
        $low = 1
        $high = [int][Math]::Ceiling($area.Height)
        if ($box.font_max_size -gt 0) {
            $high = [Math]::Max(1, [Math]::Min($high, [Math]::Round($box.font_max_size * $scaleY)))
        }
        $size = 0
        while ($low -le $high) {
            $trial = [int][Math]::Floor(($low + $high) / 2)
            $font = [Drawing.Font]::new($fontFamily, $trial, $style, [Drawing.GraphicsUnit]::Pixel)
            try {
                $characters = 0
                $rows = 0
                $extent = $graphics.MeasureString($caption, $font, $area.Size, $format, [ref]$characters, [ref]$rows)
            } finally { $font.Dispose() }
            if ($characters -eq $caption.Length -and $extent.Width -le $area.Width -and $extent.Height -le $area.Height) {
                $size = $trial
                $low = $trial + 1
            } else {
                $high = $trial - 1
            }
        }
        if ($size -eq 0) { throw '文字框容不下这段配文。' }
        # Keep short replies together when a small size reduction avoids a dangling last word.
        if ($caption -notmatch '[\r\n]') {
            $font = [Drawing.Font]::new($fontFamily, $size, $style, [Drawing.GraphicsUnit]::Pixel)
            try {
                $oneLine = $graphics.MeasureString($caption, $font, [Drawing.PointF]::Empty, $format).Width
            } finally { $font.Dispose() }
            if ($oneLine -gt $area.Width -and $oneLine -le $area.Width * 1.2) {
                $size = [Math]::Max(1, [Math]::Floor($size * $area.Width / $oneLine))
            }
        }
        $graphics.TranslateTransform($x + $width / 2, $y + $height / 2)
        $graphics.RotateTransform([single]$box.rotation)
        $graphics.TranslateTransform(-$width / 2, -$height / 2)
        $graphics.SetClip([Drawing.RectangleF]::new(0, 0, $width, $height), [Drawing.Drawing2D.CombineMode]::Intersect)
        $path.AddString($caption, $fontFamily, [int]$style, $size, $area, $format)
        $fill = [Drawing.ColorTranslator]::FromHtml($box.font_color ?? '#ffffff')
        $outline = [Drawing.ColorTranslator]::FromHtml($box.outline_color ?? '#000000')
        $stroke = if ($null -ne $box.outline_width) {
            [Math]::Min($box.outline_width * $scaleY, $size * 0.09)
        } else {
            $size * 0.048
        }
        if ($stroke -gt 0 -and $outline.A -gt 0) {
            $pen = [Drawing.Pen]::new($outline, $stroke)
            try {
                $pen.LineJoin = [Drawing.Drawing2D.LineJoin]::Round
                $graphics.DrawPath($pen, $path)
            } finally { $pen.Dispose() }
        }
        $brush = [Drawing.SolidBrush]::new($fill)
        try { $graphics.FillPath($brush, $path) } finally { $brush.Dispose() }
    } finally {
        $graphics.Restore($state)
        $path.Dispose()
        $format.Dispose()
    }
}

$source = [Drawing.Bitmap]::new([IO.Path]::GetFullPath($Picture))
try {
    # Clone into a writable pixel format even when the original is an indexed PNG.
    $bounds = [Drawing.Rectangle]::new(0, 0, $source.Width, $source.Height)
    $canvas = $source.Clone($bounds, [Drawing.Imaging.PixelFormat]::Format32bppArgb)
    try {
        $graphics = [Drawing.Graphics]::FromImage($canvas)
        $fontFamily = [Drawing.FontFamily]::new('Microsoft YaHei')
        try {
            $graphics.PageUnit = [Drawing.GraphicsUnit]::Pixel
            $graphics.SmoothingMode = [Drawing.Drawing2D.SmoothingMode]::AntiAlias
            $graphics.TextRenderingHint = [Drawing.Text.TextRenderingHint]::AntiAliasGridFit
            foreach ($box in $layout.boxes) {
                Draw-CaptionBox $graphics $fontFamily $box ($canvas.Width / $layout.width) ($canvas.Height / $layout.height)
            }
            $canvas.Save([IO.Path]::GetFullPath($Output), [Drawing.Imaging.ImageFormat]::Png)
        } finally {
            $fontFamily.Dispose()
            $graphics.Dispose()
        }
    } finally { $canvas.Dispose() }
} finally { $source.Dispose() }
