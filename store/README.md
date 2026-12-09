# 应用商店上架材料

> **当前状态（D 方案，2026-12-09）**：本项目已选择“非商业版本”，**不提交应用商店**。本目录下的文案、截图、签名包和流程仅作历史归档，请勿按本文继续提交。240 项历史试剂数据仍保留，商业上架前必须先按 `COPYRIGHT_AUDIT.md` 处理。

这个目录放的是“虚拟化学实验室”准备提交应用商店时直接要用的材料。它不是源码，也不是安装包本身；安装包在 `release/store/`。

## 当前状态

- 版本：`1.5.1`
- Android `versionCode`：`20`
- 包名：`com.zhou.virtualchemistrylab`
- `minSdk`：23（Android 6.0）
- `targetSdk`：35
- 正式签名：RSA 4096，证书 SHA-256 `693b830cabf0fb72324fee5190d55dd36cefb8b50d9f45649dde748ff947f7b7`
- 旧 Debug 证书 SHA-256：`e47d2567754417dbc8163053f4b10b109ff5319e8e330dfc27ff18a5ed7c7ab1`（不可用于上架）
- release APK：`release/store/VirtualChemistryLab-Android-v1.5.1-release.apk`
- release AAB：`release/store/VirtualChemistryLab-Android-v1.5.1-release.aab`
- 校验值：`release/store/SHA256-store.txt`
- 隐私政策：`web/privacy.html`；Android 包内入口和 GitHub Pages 根目录 `privacy.html` 使用同一份内容
- 已生成商店素材：`icon-512.png`、`feature-graphic-1024x500.png`、`screenshots/01-主界面.png`、`02-实验预设.png`、`03-任务与数据.png`

> **重要：** 当前 AAB 的 `targetSdk` 是 35，只适合国内安卓商店或作为 Google Play 的内部测试包。Google Play 从 2026-08-31 起要求新应用和更新使用 target API 36；要投 Google Play，先把 `android/app/build.gradle.kts` 的 `compileSdk/targetSdk` 升到 36，重新构建并完成回归。

## 上架顺序建议

1. **国内安卓商店**：华为、小米、OPPO、vivo、应用宝。当前 release APK 是 2026-12-09 重打的非商业归档包，只能用于历史回看，不能再作为提交包；如未来恢复商业计划，必须先处理 240 项历史试剂数据并重新评估授权。
2. **Microsoft Store**：需要另做 MSIX/APPX 和代码签名，现有 Windows 便携 zip 不能直接提交。
3. **Google Play**：先把 targetSdk 升到 36，再用 AAB、Play App Signing、Data safety 和封闭测试走流程。

## 已准备好的东西

- `应用商店文案-zh-CN.md`：应用名称、短描述、长描述、关键词、更新说明。
- `上架资料-国内安卓.md`：国内商店的资质、备案、软著、类目和提交流程。
- `隐私与数据安全答案.md`：隐私表单、Data safety、权限说明的统一口径。
- `审核说明.md`：给审核员看的测试路径、安全说明和“单机应用”说明。
- `screenshots/`：商店截图和特色图。`01-主界面.png` 是当前网页在 1080×1920 下裁切排版的运行态截图；正式提交前建议再用 Android 真机截一次替换，避免 WebView 与浏览器排版差异。
- `icon-512.png`：512×512 应用图标。
- `feature-graphic-1024x500.png`：Google Play/部分商店的特色图。

## 签名文件在哪里

正式 keystore 在项目根目录下的本地目录：

```text
.secrets/android/vcl-release.jks
.secrets/android/keystore.properties
.secrets/android/README-签名备份.txt
```

`.secrets/` 已加入 `.gitignore`，不会推到 GitHub。请立刻把 keystore 和 `README-签名备份.txt` 离线备份两份；不要把密码发到聊天、Issue 或公开网盘。

重建 release 包：

```powershell
$env:JAVA_HOME = "C:\Program Files\Microsoft\jdk-17.0.21.103-hotspot"
$env:ANDROID_HOME = "$env:LOCALAPPDATA\vcl-toolchain\android-sdk"
$env:ANDROID_SDK_ROOT = $env:ANDROID_HOME

.\scripts\build-android-release.ps1 -VersionCode 20 -VersionName "1.5.1"
```

Gradle 工程在 `android/`，网页资源从仓库根目录 `web/` 自动同步，不需要在 Android 目录再维护一份 HTML/CSS/JS。

当前 release APK/AAB 已按 D 方案重打并同步到 GitHub Release v1.5.1 归档，但它们只用于非商业学习/教学，不提交任何应用商店。商店材料包仅作历史归档；商业上架前必须先处理 240 项历史试剂数据并重新评估授权。隐私页已上线：`https://zhou-gh-cn.github.io/virtual-chemistry-lab/privacy.html`。

## 仍需你补的账号信息

下面这些不是代码能替你填的，提交前必须由你确认：

- 开发者真实姓名/企业主体、手机号、邮箱；
- 软件著作权证书号，或商店认可的电子版权证明；
- APP 备案号（如果目标商店要求；单机不联网版本可先按“单机应用”口径说明）；
- 对公账户/个人收款信息（如果商店要求）；
- 商店后台要求的所有隐私政策字段和联系人信息。

## 不建议现在做的事

- 不要把 Debug APK 改名后提交；签名证书不对，商店会拒。
- 不要把 `.secrets/`、keystore、密码提交到 Git。
- 不要把当前 targetSdk 35 的 AAB 直接投 Google Play 新应用。
- 不要在商店文案里写“官方”“人教版指定”“提分”“替代真实实验”等无法证明或高风险的表述。
- 不要把 240 项历史扩展试剂说成全部 MIT 可商用；`NOTICE` 和 `COPYRIGHT_AUDIT.md` 里的边界要继续保留。
