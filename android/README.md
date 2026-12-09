# Android Gradle 工程

这个目录是可直接产出 release APK / AAB 的 Android 工程。网页资源不在这里复制一份，Gradle 构建前会从仓库根目录的 `web/` 同步到 `app/build/generated/vclAssets/www`，所以网页更新后不需要手工同步 Android assets。

## 环境

- JDK 17
- Android SDK Platform 35
- Android SDK Build-Tools 35.0.0
- Gradle 8.9（已带 wrapper）

当前构建脚本会读取：

```text
JAVA_HOME
ANDROID_HOME
.secrets/android/keystore.properties
```

签名文件不在仓库内，见 `store/README.md`。

## 构建

在仓库根目录执行：

```powershell
$env:JAVA_HOME = "C:\Program Files\Microsoft\jdk-17.0.21.103-hotspot"
$env:ANDROID_HOME = "$env:LOCALAPPDATA\vcl-toolchain\android-sdk"
$env:ANDROID_SDK_ROOT = $env:ANDROID_HOME

.\scripts\build-android-release.ps1 -VersionCode 20 -VersionName "1.5.1"
```

输出：

```text
release/store/VirtualChemistryLab-Android-v1.5.1-release.apk
release/store/VirtualChemistryLab-Android-v1.5.1-release.aab
release/store/SHA256-store.txt
```

## 只跑 Gradle

```powershell
cd android
.\gradlew.bat assembleRelease bundleRelease -PversionCode=20 -PversionName=1.5.1
```

## targetSdk 说明

当前 `compileSdk = 35`、`targetSdk = 35`，适合国内安卓商店和内部测试。Google Play 从 2026-08-31 起要求新应用/更新使用 target API 36；要投 Google Play，需要：

1. 安装 `platforms;android-36`；
2. 把 `android/app/build.gradle.kts` 的 `compileSdk` / `targetSdk` 改为 36；
3. 重新构建 AAB；
4. 在 Android 15/16 设备或模拟器上回归 WebView、横竖屏、首次启动和 3D 渲染。

## 签名

`app/build.gradle.kts` 只在 `.secrets/android/keystore.properties` 存在时启用 release 签名。不要把 keystore、密码、`local.properties` 提交到 Git；根目录 `.gitignore` 已排除它们。

证书 SHA-256：

```text
693b830cabf0fb72324fee5190d55dd36cefb8b50d9f45649dde748ff947f7b7
```

旧 Debug 证书不可用于商店上架。
