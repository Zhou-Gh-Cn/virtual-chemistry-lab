param(
    [string]$KeystorePath = (Join-Path $PSScriptRoot "..\.secrets\android\vcl-release.jks"),
    [string]$Alias = "vcl-release",
    [string]$DName = "CN=Virtual Chemistry Lab, OU=Mobile, O=Virtual Chemistry Lab, L=Harbin, ST=Heilongjiang, C=CN"
)

$ErrorActionPreference = "Stop"

$keystoreFull = [IO.Path]::GetFullPath($KeystorePath)
if (Test-Path -LiteralPath $keystoreFull) {
    throw "Keystore 已存在，拒绝覆盖：$keystoreFull"
}

$jdkHome = $env:JAVA_HOME
if (-not $jdkHome) {
    $candidate = Get-ChildItem -LiteralPath (Join-Path $env:LOCALAPPDATA "vcl-toolchain") -Directory -Filter "jdk-17*" -ErrorAction SilentlyContinue | Select-Object -First 1
    if ($candidate) { $jdkHome = $candidate.FullName }
}
$keytool = if ($jdkHome) { Join-Path $jdkHome "bin\keytool.exe" } else { "keytool.exe" }
if (-not (Test-Path -LiteralPath $keytool) -and -not (Get-Command $keytool -ErrorAction SilentlyContinue)) {
    throw "找不到 keytool。请先安装 JDK 17，或设置 JAVA_HOME。"
}

$secretDir = Split-Path -Parent $keystoreFull
New-Item -ItemType Directory -Force -Path $secretDir | Out-Null

$bytes = New-Object byte[] 48
[Security.Cryptography.RandomNumberGenerator]::Fill($bytes)
$password = [Convert]::ToBase64String($bytes).Replace("/", "A").Replace("+", "B").Replace("=", "")

& $keytool -genkeypair -v `
    -keystore $keystoreFull `
    -storetype PKCS12 `
    -alias $Alias `
    -keyalg RSA `
    -keysize 4096 `
    -validity 10000 `
    -dname $DName `
    -storepass $password `
    -keypass $password

if ($LASTEXITCODE -ne 0) {
    throw "keytool 生成 keystore 失败，退出码 $LASTEXITCODE"
}

$propertiesPath = Join-Path $secretDir "keystore.properties"
$properties = @"
storeFile=../.secrets/android/vcl-release.jks
storePassword=$password
keyAlias=$Alias
keyPassword=$password
"@
Set-Content -LiteralPath $propertiesPath -Value $properties -Encoding utf8NoBOM

$credentialsPath = Join-Path $secretDir "README-签名备份.txt"
$credentials = @"
虚拟化学实验室 Android 发布签名
生成时间：$(Get-Date -Format "yyyy-MM-dd HH:mm:ss zzz")

Keystore：$keystoreFull
Alias：$Alias
Store password / Key password：$password
证书有效期：10000 天

注意：
1. 这是正式发布签名，不是 Debug 证书。请离线备份 keystore 和本文件，至少两份。
2. 不要提交到 Git，不要上传到公开网盘，不要发到聊天群。
3. 丢失 keystore 或密码后，已上架应用可能无法再更新。
4. Google Play 启用 Play App Signing 后，这个 keystore 作为 upload key 使用。
"@
Set-Content -LiteralPath $credentialsPath -Value $credentials -Encoding utf8NoBOM

# 只允许当前用户读取，降低误共享风险。
$identity = [Security.Principal.WindowsIdentity]::GetCurrent().Name
& icacls $secretDir /inheritance:r /grant:r "${identity}:(OI)(CI)F" | Out-Null
& icacls $keystoreFull /inheritance:r /grant:r "${identity}:F" | Out-Null
& icacls $propertiesPath /inheritance:r /grant:r "${identity}:F" | Out-Null
& icacls $credentialsPath /inheritance:r /grant:r "${identity}:F" | Out-Null

$hash = (Get-FileHash -LiteralPath $keystoreFull -Algorithm SHA256).Hash
Write-Output "KEYSTORE_CREATED=$keystoreFull"
Write-Output "ALIAS=$Alias"
Write-Output "SHA256=$hash"
Write-Output "CREDENTIALS=$credentialsPath"
Write-Output "PROPERTIES=$propertiesPath"
Write-Output "请立即离线备份 keystore 和 README-签名备份.txt；密码不会在终端输出。"
