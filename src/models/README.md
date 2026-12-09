# 器材 3D 模型

每个 `*.model.js` 文件只负责一种器材的静态几何、尺寸、标签高度和动态部件引用；材质、场景、拾取和动画仍由 `src/stage3d.js` 管理。

## 模块约定

```js
export const meta = { id: 'tube', label: '试管', version: 1, labelY: 1.5, hitW: 0.4, hitH: 1.45, hitD: 0.4 };

export function build(ctx) {
  const { THREE, mats, makeGasMaterial } = ctx;
  const group = new THREE.Group();
  // ... build meshes ...
  return {
    group,
    labelY: 1.5,
    hitW: 0.4,
    hitH: 1.45,
    hitD: 0.4
  };
}
```

- `ctx.mats` 提供 `glassMat`、`glassShellMat`、`glassEdgeMat`、`waterMat`、`metalMat`、`darkMetalMat`、`whiteMat`、`plasticWhite`、`rubberMat` 等共享材质。
- 需要动态更新的部件放在 `group.userData`：`liquid`、`gas`、`lid`、`water`。
- 返回的 `hitW / hitH / hitD` 是透明拾取盒尺寸，不是视觉尺寸。
- 新增模型后在 `index.js` 注册，`stage3d.js` 的 `buildApp()` 会优先使用注册表，找不到时继续走原有内联模型。

## 加载方式

模型源码仍是唯一几何来源：`npm run build:models` 用 `tools/build-models.mjs` 把六个模型导出到 `assets/*.glb`，`npm run build` 会把它们复制到 `web/models/`。

- HTTP/HTTPS：`glb.js` 按 `kind` 加载 `models/<kind>.glb`，首屏先显示 JS 模型，GLB 到齐后整批替换。
- `file://` 本地目录（Windows 桌面壳、Android WebView）：用 XHR 读取 `models/<kind>.glb`，再用 `GLTFLoader.parse()` 解析；失败自动回退源码模型。
- 单文件离线版：构建时把 `<meta name="vcl-glb-assets">` 改为 `content="0"`，运行时直接使用 `*.model.js`，不发起 GLB 请求。
- GLB 里的 `liquid`、`gas`、`lid`、`water` 节点会重新绑定到 `group.userData`，动态颜色、体积、气体透明度和显隐仍由 `stage3d.js` 的 `updateAppModel()` 控制。
- GLB 材质名（`vcl-glass`、`vcl-glass-shell`、`vcl-metal` 等）会在加载时换成 `stage3d.js` 的共享材质；因此玻璃 Fresnel 和透明排序不会因导出而丢失。
- 修改模型源码后执行 `npm run build:models`（或直接 `npm run build`）重新生成资产；`manifest.json` 记录文件大小和拾取尺寸。

## 当前已拆出

- `tube` 试管
- `flask` 圆底烧瓶
- `conical` 锥形瓶
- `gasjar` 集气瓶
- `crucible` 坩埚
- `trough` 水槽
