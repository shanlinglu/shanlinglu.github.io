param(
    [Parameter(Mandatory)] [string]$Output,
    [string]$ImageUrl,
    [ValidatePattern('^\d+$')][string]$TemplateId,
    [switch]$Layout
)

$ErrorActionPreference = 'Stop'
if ($Layout) {
    if (!$TemplateId) { throw '读取文字框需要模板 ID。' }
    $editor = Invoke-WebRequest -Uri "https://imgflip.com/memegenerator/$TemplateId" -TimeoutSec 25
    # The editor embeds its catalog as JSON. Match the requested ID, not its index in the popular list.
    $embedded = [regex]::Match($editor.Content, '(?s)\bmemes\s*=\s*(\[.*?\]|\{.*?\})\s*;\s*sfw\s*=')
    if (!$embedded.Success) { throw '无法读取 Imgflip 编辑器的文字框配置。' }
    $templates = ConvertFrom-Json -AsHashtable -NoEnumerate -InputObject $embedded.Groups[1].Value
    if ($templates -is [System.Collections.IDictionary]) { $templates = $templates.Values }
    $entry = $templates | Where-Object { [string]$_.id -ceq $TemplateId } | Select-Object -First 1
    if (!$entry -or $null -eq $entry.default_settings) { throw 'Imgflip 模板缺少布局信息。' }
    $boxes = @()
    if ($entry.default_settings) {
        $boxes = @(ConvertFrom-Json -InputObject $entry.default_settings | Where-Object { !$_.type -or $_.type -eq 'text' })
        if (!$boxes.Count) { throw 'Imgflip 模板没有可用的文字框。' }
    }
    $templateLayout = @{ width = $entry.w; height = $entry.h; boxes = $boxes }
    [IO.File]::WriteAllText($Output, ($templateLayout | ConvertTo-Json -Compress -Depth 8), [Text.UTF8Encoding]::new($false))
    return
}
$url = 'https://api.imgflip.com/get_memes'
if ($PSBoundParameters.ContainsKey('ImageUrl')) {
    if ($ImageUrl -cnotmatch '\Ahttps://i\.imgflip\.com/[a-zA-Z0-9]+\.(?:jpg|jpeg|png|webp)\z') {
        throw '图片链接必须来自 Imgflip 的图片目录。'
    }
    $url = $ImageUrl
}

try {
    Invoke-WebRequest -Uri $url -OutFile $Output -TimeoutSec 15 -MaximumRedirection 0
} catch {
    if (!$TemplateId -or !$ImageUrl) { throw }
    # The template page also serves the original from imgflip.com when the image CDN is unreachable.
    $page = Invoke-WebRequest -Uri "https://imgflip.com/memetemplate/$TemplateId" -TimeoutSec 20
    $image = $page.Images | Where-Object id -eq 'mtm-img' | Select-Object -First 1
    if (!$image -or $image.src -cnotmatch '^/s/meme/[A-Za-z0-9_%.-]+\.(?:jpg|jpeg|png|webp)$') {
        throw 'Imgflip 模板页未提供可下载的原图。'
    }
    Invoke-WebRequest -Uri ('https://imgflip.com' + $image.src) -OutFile $Output -TimeoutSec 30 -MaximumRedirection 0
}
