# 变更日志

本文件记录虚拟化学实验室的每次发布。版本号遵循语义化版本：修复缺陷升 patch，新增功能升 minor，不兼容变更升 major。

## [1.0.3] - 2026-12-06

### 变更

- 建立 CHANGELOG、版本同步校验与旧版归档流程；四种安装包重新编号为 1.0.3。
- 补上 3D 画布上的 `dblclick` 清空监听：此前只移除了试剂卡片上的监听，双击 3D 烧杯仍可能触发 `emptyBeaker`，本版一并移除，清空只保留“倒掉 / 清洗”按钮。

## [1.0.2] - 2026-12-06

### 修复

- 移除烧杯上隐藏的 `dblclick` 清空监听。选中试剂后连续点击或双击烧杯，不会再触发“先加样两次、再清空容器”；清空只保留界面上的“倒掉 / 清洗”按钮。
- Windows、Android、PWA、单文件离线 HTML 四种安装包统一重新打包为 1.0.2；Android `versionCode 3`，PWA Service Worker 缓存升级为 `virtual-chemistry-lab-v5`。

## [1.0.1] - 2026-12-05

### 修复

- Android WebView 开启宽视口与 overview 模式，关闭桌面 980px 缩放裁切，启动时回到页面顶部。
- 手机端实验台高度缩短，底部增加“实验台 / 试剂器材 / 任务数据”固定导航，避免首屏只显示 3D 实验台、页面横向溢出。

### 新增

- 页面标题旁增加版本徽标，README、`VERSION`、`package.json` 与 `<meta name="app-version">` 统一版本号。
- 建立 GitHub Release `v1.0.1`，上传四种应用包、安装说明与 SHA256。

## [1.0.0] - 2026-12-05

### 新增

- 首个四端版本：Windows Electron 桌面版、Android WebView APK、PWA 在线安装版、单文件离线 HTML。
- 3D 实验台、23 件器材、3 只烧杯、NB 试剂卡、实验模板、火柴/导管/加热/爆炸等交互。
