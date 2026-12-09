param(
    [int]$VersionCode = 20,
    [string]$VersionName = "",
    [string]$OutputDir = ""
)

$ErrorActionPreference = "Stop"
$root = [IO.Path]::GetFullPath((Join-Path $PSScriptRoot ".."))
$android = Join-Path $root "android"
if (-not $VersionName) {
    $VersionName = (Get-Content -LiteralPath (Join-Path $root "VERSION") -Raw).Trim()
}
if (-not $OutputDir) {
    $OutputDir = Join-Path $root "release\store"
}
New-Item -ItemType Directory -Force -Path $OutputDir | Out-Null

$jdkHome = $env:JAVA_HOME
if (-not $jdkHome) {
    $candidate = Get-ChildItem -LiteralPath (Join-Path $env:LOCALAPPDATA "vcl-toolchain") -Directory -Filter "jdk-17*" -ErrorAction SilentlyContinue | Select-Object -First 1
    if ($candidate) { $jdkHome = $candidate.FullName }
}
if (-not $jdkHome -or -not (Test-Path -LiteralPath (Join-Path $jdkHome "bin\java.exe"))) {
    throw "找不到 JDK 17。请设置 JAVA_HOME，或把 JDK 解压到 %LOCALAPPDATA%\vcl-toolchain\jdk-17*。"
}

$sdkRoot = $env:ANDROID_HOME
if (-not $sdkRoot) { $sdkRoot = $env:ANDROID_SDK_ROOT }
if (-not $sdkRoot) {
    $candidate = Join-Path $env:LOCALAPPDATA "vcl-toolchain\android-sdk"
    if (Test-Path -LiteralPath $candidate) { $sdkRoot = $candidate }
}
if (-not $sdkRoot -or -not (Test-Path -LiteralPath (Join-Path $sdkRoot "platforms\android-35"))) {
    throw "找不到 Android SDK 35。请设置 ANDROID_HOME，或安装到 %LOCALAPPDATA%\vcl-toolchain\android-sdk。"
}

$propertiesPath = Join-Path $root ".secrets\android\keystore.properties"
if (-not (Test-Path -LiteralPath $propertiesPath)) {
    throw "缺少 release 签名配置：$propertiesPath。先运行 scripts\create-release-keystore.ps1。"
}

$localProperties = Join-Path $android "local.properties"
$sdkDir = $sdkRoot.Replace("\", "\\")
Set-Content -LiteralPath $localProperties -Value "sdk.dir=$sdkDir" -Encoding utf8NoBOM

$env:JAVA_HOME = $jdkHome
$env:PATH = (Join-Path $jdkHome "bin") + ";" + $env:PATH
$env:ANDROID_HOME = $sdkRoot
$env:ANDROID_SDK_ROOT = $sdkRoot

Push-Location $android
try {
    & .\gradlew.bat --no-daemon clean assembleRelease bundleRelease `
        "-PversionCode=$VersionCode" "-PversionName=$VersionName"
    if ($LASTEXITCODE -ne 0) { throw "Gradle 构建失败，退出码 $LASTEXITCODE" }
} finally {
    Pop-Location
}

$apk = Join-Path $android "app\build\outputs\apk\release\app-release.apk"
$aab = Join-Path $android "app\build\outputs\bundle\release\app-release.aab"
if (-not (Test-Path -LiteralPath $apk)) { throw "没有生成 release APK：$apk" }
if (-not (Test-Path -LiteralPath $aab)) { throw "没有生成 release AAB：$aab" }

$apkOut = Join-Path $OutputDir "VirtualChemistryLab-Android-v$VersionName-release.apk"
$aabOut = Join-Path $OutputDir "VirtualChemistryLab-Android-v$VersionName-release.aab"
Copy-Item -LiteralPath $apk -Destination $apkOut -Force
Copy-Item -LiteralPath $aab -Destination $aabOut -Force

$buildTools = Get-ChildItem -LiteralPath (Join-Path $sdkRoot "build-tools") -Directory |
    Sort-Object { [version]$_.Name } -Descending | Select-Object -First 1
if (-not $buildTools) { throw "找不到 Android build-tools" }
$apksigner = Join-Path $buildTools.FullName "apksigner.bat"
$aapt2 = Join-Path $buildTools.FullName "aapt2.exe"
if (-not (Test-Path -LiteralPath $apksigner)) { throw "找不到 apksigner：$apksigner" }

Write-Output "--- APK 签名校验 ---"
& $apksigner verify --verbose --print-certs $apkOut
if ($LASTEXITCODE -ne 0) { throw "APK 签名校验失败" }

Write-Output "--- APK badging ---"
& $aapt2 dump badging $apkOut | Select-String -Pattern "package:|sdkVersion|targetSdkVersion|application-label|launchable-activity|uses-permission"

$hashApk = (Get-FileHash -LiteralPath $apkOut -Algorithm SHA256).Hash
$hashAab = (Get-FileHash -LiteralPath $aabOut -Algorithm SHA256).Hash
$hashFile = Join-Path $OutputDir "SHA256-store.txt"
@(
    "$hashApk  $(Split-Path -Leaf $apkOut)",
    "$hashAab  $(Split-Path -Leaf $aabOut)"
) | Set-Content -LiteralPath $hashFile -Encoding utf8NoBOM

Write-Output "APK=$apkOut"
Write-Output "AAB=$aabOut"
Write-Output "SHA256=$hashFile"
Write-Output "APK_SHA256=$hashApk"
Write-Output "AAB_SHA256=$hashAab"
