# 发布流程

项目以根目录 `VERSION` 为唯一版本源。任何会改变用户可见内容的改动，都必须在同一次提交中完成：**写变更日志 → 归档旧安装包 → 升版本号 → 重新打包 → 发布 GitHub Release**。

## 每次改动的固定步骤

1. **写清楚这次改了什么**

   在 `CHANGELOG.md` 顶部增加对应版本的条目；也可以先用 `bump` 的 `--note` 写入一句话，再补充细节。

2. **归档旧版本安装包**

   ```powershell
   python tools/release.py archive
   ```

   脚本会把当前 `release/` 下的四种安装包复制到 `release/archive/v<旧版本>/`，并生成该目录的 `SHA256.txt` 与 `archive.json`。归档目录不提交 Git，GitHub Release 继续保留远程旧版。

3. **升版本号**

   ```powershell
   python tools/release.py bump patch --note "一句话说明本次改动"
   ```

   `patch` 用于修复，`minor` 用于新增功能，`major` 用于不兼容变更。脚本会同步：

   - `VERSION`、根 `package.json` / `package-lock.json`
   - `web/index.html` 的版本徽标和 `app-version`
   - Android `versionCode` / `versionName`
   - Windows Electron `package.json` / `package-lock.json`
   - README 当前版本与 Release 链接

   Service Worker 缓存号与静态资源指纹由 `scripts/build.mjs` 在构建时生成，不需要手工递增。

4. **重新构建四种安装包**

   推荐一条命令完成 Web、离线版、PWA、Windows、Android 与校验和：

   ```powershell
   .\release\_build\build-all.ps1
   ```

   也可以按需执行：

   ```powershell
   npm run build
   python tools\build-offline.py
   python tools\package-pwa.py
   .\release\_build\build-windows.ps1
   .\release\_build\build-android.ps1
   python tools\checksums.py
   ```

   最低要求是四种产物全部来自同一份 `web/`：

   - `release/VirtualChemistryLab-Windows-vX.Y.Z.zip`
   - `release/VirtualChemistryLab-Android-vX.Y.Z.apk`
   - `release/VirtualChemistryLab-PWA-vX.Y.Z.zip`
   - `release/VirtualChemistryLab-Offline-vX.Y.Z.html`

   构建后检查每个包内的版本号和 `web/js/app.js` 是否一致。

5. **生成安装说明与校验值**

   更新 `release/README-四种应用包.txt` 的版本、Android `versionCode` 和本次修复说明；`python tools/checksums.py` 会重新生成 `release/SHA256.txt` / `SHA256.json`。

6. **校验**

   ```powershell
   python tools/release.py check
   ```

   同时确认：
   - 四种包都能打开，控制台无报错
   - Android 至少完成 `aapt2 dump badging` 和 `apksigner verify`
   - PWA 线上 `sw.js` 的缓存号已更新
   - 旧版本归档目录存在且校验值可读

7. **提交并发布**

   GitHub 仓库把静态站点放在根目录；本地项目的 `web/` 目录在提交前同步为仓库根目录的 `index.html`、`css/`、`js/`、`sw.js`：

   ```powershell
   git add VERSION CHANGELOG.md README.md package.json package-lock.json index.html css js src scripts sw.js tools .github
   git commit -m "Release vX.Y.Z: ..."
   git push origin main
   ```

   然后创建 GitHub Release `vX.Y.Z`，附件使用 ASCII 文件名，避免 GitHub 截断中文：

   - `VirtualChemistryLab-Windows-vX.Y.Z.zip`
   - `VirtualChemistryLab-Android-vX.Y.Z.apk`
   - `VirtualChemistryLab-PWA-vX.Y.Z.zip`
   - `VirtualChemistryLab-Offline-vX.Y.Z.html`
   - `README-install.txt`
   - `SHA256.txt`

   旧 Release 不删除、不覆盖；新版本追加发布。

## 自动校验

`.github/workflows/version-check.yml` 会在 push 和 pull request 时运行 `python tools/release.py check`。如果 `VERSION`、`package.json`、页面徽标、README 或 CHANGELOG 不一致，工作流会失败。

## 约定

- 不把 `node_modules/`、`release/archive/`、构建中间产物提交到 Git。
- GitHub Release 附件必须保留旧版本，新版本只新增，不覆盖旧附件。
- 发布前先归档旧包，再升版本；不要先覆盖 `release/` 里的安装包。
