# logcenter.ps1 — 日志中心 PowerShell 接入（Windows PowerShell 5.1+ / PowerShell 7+）
# 用法：. .\logcenter.ps1
#       Initialize-LogCenter -Key "lc_app_你的密钥" -Version "1.0.0"
#       Write-LcInfo  app "启动完成"
#       Write-LcError net "请求超时" $_
$script:LcUrl = "https://log.700370.xyz/api/v1/ingest"
$script:LcKey = ""
$script:LcVersion = ""
$script:LcSession = [Guid]::NewGuid().ToString("N").Substring(0, 8)

function Initialize-LogCenter {
    param([Parameter(Mandatory)][string]$Key, [string]$Version = "")
    $script:LcKey = $Key
    $script:LcVersion = $Version
}

function Write-LcLog {
    param(
        [Parameter(Mandatory)][string]$Level,
        [Parameter(Mandatory)][string]$Tag,
        [Parameter(Mandatory)][string]$Message,
        [string]$Stack = ""
    )
    if (-not $script:LcKey) { return }
    $body = @{
        level = $Level; tag = $Tag; message = $Message
        app_version = $script:LcVersion; session_id = $script:LcSession
        device_model = $env:COMPUTERNAME; os = [Environment]::OSVersion.VersionString
    }
    if ($Stack) { $body.stack = $Stack }
    try {
        Invoke-RestMethod -Uri $script:LcUrl -Method Post -TimeoutSec 5 `
            -Headers @{ Authorization = "Bearer $script:LcKey"
                        "User-Agent" = "LogCenter-SDK/1.0 (PowerShell)" } `
            -ContentType "application/json" `
            -Body ($body | ConvertTo-Json -Compress) | Out-Null
    } catch { }
}

function Write-LcDebug { param($Tag, $Message) Write-LcLog debug $Tag $Message }
function Write-LcInfo  { param($Tag, $Message) Write-LcLog info  $Tag $Message }
function Write-LcWarn  { param($Tag, $Message) Write-LcLog warn  $Tag $Message }
function Write-LcError {
    param($Tag, $Message, $ErrorRecord = $null)
    Write-LcLog error $Tag $Message $(if ($ErrorRecord) { $ErrorRecord | Out-String } else { "" })
}
function Write-LcFatal {
    param($Tag, $Message, $ErrorRecord = $null)
    Write-LcLog fatal $Tag $Message $(if ($ErrorRecord) { $ErrorRecord | Out-String } else { "" })
}
