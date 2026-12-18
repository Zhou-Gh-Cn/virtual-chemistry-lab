**当前分发口径（D 方案，2026-12-18）：非商业归档版**

> 本 Release 仅作个人学习、课堂教学演示和版本归档使用。**不提交应用商店，不收费，不做商业分发。**
>
> 240 项历史试剂数据仍保留在 v1.6.0 包内，但不属于 MIT 授权范围；商业使用前必须替换为独立整理的数据，或取得原权利人的书面许可。详见 `NONCOMMERCIAL.md`、`NOTICE`、`COPYRIGHT_AUDIT.md`。
>
> Windows `app.asar`、PWA zip、离线 HTML、Android APK/AAB 均包含 `licenses/NONCOMMERCIAL.md` 与完整许可说明。
>
> `VirtualChemistryLab-Store-Materials-v1.6.0.zip` 与 `store/` 目录只是历史归档，不再作为当前提交渠道。

## v1.6.0 技术内容

- **试剂数据层重构**：`src/reagents/` 拆分历史 240 项、独立 198 项与 e3 批次 444 项，构建时由 esbuild 打包为单个 IIFE；旧 ID / 字段逐字节兼容。
- **试剂库扩至 902 种**：e3 新增固体 243、液体 153、气体 48；新增 32 个阴阳离子物种；类别计数 全部 902 / 液体 334 / 固体 456 / 气体 112 / 酸碱 40 / 盐 125 / 氧化 21 / 有机 121 / 指示 8 / 其他 52。
- **900 余项试剂架性能优化**：卡片按需创建 + 每批 120 项懒加载，长名称两行折行，分子式省略号截断；搜索、分类与“显示更多”联动。
- **危险试剂规则扩充 90 余条**：活泼金属、汞/镉/砷/氰化物、发烟酸与王水、过氧化物/高卤酸盐、遇水反应卤化物、有毒/易燃气体等。
- **Windows 桌面端 Vulkan**：默认 `use-angle=vulkan`，追加 `enable-features=Vulkan`、`ignore-gpu-blocklist`、`enable-gpu-rasterization`；实机 renderer `ANGLE (Intel, Vulkan 1.4.323 (Intel(R) Iris(R) Xe Graphics), Intel Corporation)`，角标 `3D · Vulkan · 均衡`；旧驱动可用 `--vcl-angle=d3d11` 回退（也支持 `gl` / `swiftshader`）。Electron 桌面壳源码纳入主仓库 `desktop/windows/`。
- Android versionCode 21，versionName 1.6.0，使用同一 release 证书签名；APK Signature Scheme v1/v2/v3 校验通过；按 D 方案仅作非商业归档，不提交商店，未做真机复测。
- 新增 `tools/validate-reagents.mjs`（`npm run check:reagents`）数据校验，0 错误 0 警告；`python tools/release.py check` 通过。

## 下载与 SHA-256

- Windows：`VirtualChemistryLab-Windows-v1.6.0.zip`（163,738,209 bytes）
  `e40c86201ed1605bbac047f3da88330cea1bfcbcf85c10b74b922977cb41bf89`
- Android APK：`VirtualChemistryLab-Android-v1.6.0.apk`（922,323 bytes）
  `56ee8cc656739610221963fc028f51740848a3da1ea1bf48259bc24054692be5`
- Android 商店归档 APK：`VirtualChemistryLab-Android-v1.6.0-release.apk`（同一二进制，922,323 bytes）
  `56ee8cc656739610221963fc028f51740848a3da1ea1bf48259bc24054692be5`
- Android 商店归档 AAB：`VirtualChemistryLab-Android-v1.6.0-release.aab`（910,028 bytes）
  `56aff64d6978c2581831847baaabdb63dd2f6fd2e72ca5cff22d919cee7a156b`
- PWA：`VirtualChemistryLab-PWA-v1.6.0.zip`（825,317 bytes）
  `7a23f8182b3028a3939dcb5d96b87e7abf8b7ddd5b38b81d76c4bc09155124fe`
- 单文件离线版：`VirtualChemistryLab-Offline-v1.6.0.html`（2,592,601 bytes）
  `d003b58d200e5f7cdcbf9cc4f43288e259e59e413ccbea1825648511879e0a1c`

校验附件：`SHA256.txt`（四端安装包）、`SHA256.json`（机器可读）、`SHA256-store.txt`（商店归档 APK/AAB）。PWA 的 Service Worker 缓存名为 `virtual-chemistry-lab-v160-956e39d7`。

## 许可边界

- 项目原创代码、界面和 3D 素材按 MIT 许可证提供；已发布的 MIT 版本不能通过本说明撤回。
- 240 项历史试剂数据不在这份 MIT 授权范围之内，项目也不对其授予商业使用、再分发或再许可。
- 公开 GitHub / Release 仍然属于向公众分发；“非商业”标签不会自动消除第三方网站条款、汇编著作权或反不正当竞争风险。
