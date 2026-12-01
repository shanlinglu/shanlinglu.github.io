param(
    [Parameter(Mandatory)] [ValidateSet('caption_image', 'automeme')] [string]$Method,
    [Parameter(Mandatory)] [string]$Request,
    [Parameter(Mandatory)] [string]$Response
)

$ErrorActionPreference = 'Stop'
$apiKey = $env:IMGFLIP_API_KEY
if ([string]::IsNullOrWhiteSpace($apiKey)) {
    throw '请在当前终端设置 IMGFLIP_API_KEY。'
}

try {
    $requestData = Get-Content -LiteralPath $Request -Raw -Encoding utf8 | ConvertFrom-Json -AsHashtable
} catch {
    throw '无法读取 Imgflip 请求文件。'
}

if ($Method -eq 'automeme') {
    if ([string]::IsNullOrWhiteSpace($requestData.text)) { throw 'Imgflip automeme 需要笑话文本。' }
    $form = @{ text = $requestData.text }
} else {
    if ($requestData.template_id -notmatch '^\d+$' -or $requestData.lines.Count -notin (1..20)) {
        throw 'Imgflip caption_image 需要模板 ID 和一至二十个文字框。'
    }
    $form = @{ template_id = $requestData.template_id; font = 'Noto Sans SC' }
    for ($i = 0; $i -lt $requestData.lines.Count; $i++) {
        $form["boxes[$i][text]"] = $requestData.lines[$i]
    }
}
$encodedFields = foreach ($entry in $form.GetEnumerator()) {
    [Net.WebUtility]::UrlEncode($entry.Key) + '=' + [Net.WebUtility]::UrlEncode($entry.Value)
}
$params = @{
    Uri = "https://api.imgflip.com/$Method"
    Method = 'Post'
    Headers = @{ Authorization = "Bearer $apiKey" }
    Body = $encodedFields -join '&'
    ContentType = 'application/x-www-form-urlencoded; charset=utf-8'
    TimeoutSec = 30
    MaximumRedirection = 0
    SkipHttpErrorCheck = $true
}
try {
    $reply = Invoke-WebRequest @params
} catch {
    throw "Imgflip $Method 请求未取得响应，请检查网络。"
}
$status = [int]$reply.StatusCode
try {
    $result = $reply.Content | ConvertFrom-Json -AsHashtable
} catch {
    throw "Imgflip $Method 未返回有效的 JSON（HTTP $status）。"
}
if ($status -notin (200..299) -or $result.success -ne $true) {
    $detail = switch -Regex ([string]$result.error_message) {
        'authenticat|api.?key|token|credential|password' { '请检查 IMGFLIP_API_KEY。'; break }
        'premium|subscription|subscribed' { '此操作需要有效的 API Premium 订阅。'; break }
        'limit|quota|too many' { '已达到服务的使用限额。'; break }
        'template' { 'Imgflip 未能使用指定模板。'; break }
        'text|caption|box' { 'Imgflip 未能使用提交的配文。'; break }
        default { '服务拒绝了这次制图请求。' }
    }
    throw "Imgflip $Method 失败（HTTP $status）。$detail"
}
if (!$result.data.url -or !$result.data.page_url) { throw "Imgflip $Method 的响应缺少成图链接。" }
[IO.File]::WriteAllText($Response, $reply.Content, [Text.UTF8Encoding]::new($false))
