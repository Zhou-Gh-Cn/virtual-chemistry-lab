# Windows 桌面壳（Electron）

`main.js` 是 Windows 桌面版的 Electron 主进程源码，纳入主仓库统一维护；
云主机重构 Web 代码后，把本目录的 `main.js` 与 `package.json` 同步到打包目录
`release/_build/windows-src/`，再用云主机构建出的 `web/` 覆盖其 `web/` 子目录。

## 渲染后端

- 默认：`use-angle=vulkan`，并追加 `enable-features=Vulkan`、`ignore-gpu-blocklist`、
  `enable-gpu-rasterization`，让 3D 实验台通过 ANGLE 的 Vulkan 后端渲染。
- 回退：`VirtualChemistryLab.exe --vcl-angle=d3d11`（或设置环境变量
  `VCL_ANGLE=d3d11`）；也支持 `gl` / `swiftshader` 做兼容对照。
- 界面右下角的渲染角标由 WebGL 实际返回的 renderer 字符串推导，只有真正跑在
  Vulkan 上时才显示 `3D · Vulkan · …`。

## 打包

```powershell
# 在 release/_build/windows-src 下（需准备 app-icon.ico 与 web/）
.\node_modules\.bin\electron-packager.cmd . "VirtualChemistryLab" `
  --platform=win32 --arch=x64 --electron-version=45.6.1 `
  --out="../windows-out" --overwrite --icon="app-icon.ico" `
  --electron-zip-dir="../electron-zip" --prune=true --ignore="^/package-lock\.json$"
```

`app-icon.ico` 为二进制图标文件，保留在 Windows 打包目录中，不放入本源码目录。