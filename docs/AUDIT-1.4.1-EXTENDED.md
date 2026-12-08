# v1.4.1 扩展审计记录（已并入 v1.4.2）

## 结论

本轮在 v1.4.1 已发布包的基础上继续审计，修复了热力学曲线重绘、量热蒸干与浓缩能量账本、0 °C 温度传递、纯有机物水标记、状态区读屏播报、离线单文件图标引用、发布说明版本校验等问题。这些修复已随 **v1.4.2** 正式发布。

> v1.4.2 四端包、GitHub Release 与 Pages 已发布；当前 Service Worker 缓存为 `virtual-chemistry-lab-v142-f84cac1c`。

## 本轮修复

1. **热力学画布切换 tab 后不重绘**：`switchTab()` 原先把 `drawThermo` 传给 `requestAnimationFrame`，时间戳被当作模型参数。改为同步调用 `drawTitration()`、`drawThermo()`、`renderCalorimetry(false)`。三种图表 canvas 恢复为实际宽度（桌面约 994 px，CSS 高度 280 px）。
2. **小体积水蒸干后出现 600 °C 假末温**：`stepThermal()` 增加 `qVentJ`、`dry`、`minVolumeReached`；蒸干后多余输入按逸散计，模拟在蒸干时结束。量热面板新增“逸散”指标，状态与图表 aria-label 标注蒸干。
3. **浓缩到最小体积时能量凭空消失**：达到 `minVolumeMl=0.4` 后，多余输入计入 `qVentJ`，`simulateCalorimetry()` 汇总并返回 `final.minVolumeReached`；2 mL 盐溶液、3000 W、60 s 复测残差为 0。
4. **纯有机物被误标为水**：`setThermal()` 改用 `beakerMixingComposition()` 判断水体积是否覆盖总体积，纯乙醇保持 `water=false`。
5. **0 °C 液体转移到器材时被改成 25 °C**：器材温度写入改为 `b.temp == null ? 25 : b.temp`，保留 0 °C。
6. **高级状态区缺少读屏播报**：滴定、热力学、量热、安全状态区增加 `role="status" aria-live="polite"`；状态文本仅在变化时写入，避免轮询重复播报。
7. **发布说明版本未纳入构建检查**：`tools/release.py` 的 `check` 增加 `release/README-四种应用包.txt` 标题、四端资产文件名和 Release 链接版本校验；`sync_version` 同步这些字符串。
8. **离线单文件残留图标引用**：`tools/offline_builder.py` 在单文件中移除 `icon`、`apple-touch-icon`、`mask-icon` 链接，避免双击离线 HTML 时请求缺失的 `icons/`。
9. **浓缩状态在量热 UI 中不可见**：量热状态、`advCalQvent` 指标和 canvas aria-label 增加最小体积提示；修复后 `temp=102.9 °C`、`vent=172.85 kJ`、`residual=0.000 kJ`、`minVolume=true`。
10. **安全状态重复播报**：`advSafetyStatus` 也加入 `role=status`，并在文本未变化时不重写 `textContent`。

## 最终回归结果

| 项目 | 结果 |
| --- | --- |
| `npm run build` | 通过，v1.4.1 审计构建缓存 `virtual-chemistry-lab-v141-6a15a227`；v1.4.2 发布缓存 `virtual-chemistry-lab-v142-f84cac1c` |
| 热力学／量热模型 | 末温 100 °C、最终体积 67.1 mL、蒸发 32.9 mL、残差 0%；γ=0.7816、混合焓 -687.1 J、hv25 44565 J/mol、Kw100 9.297e-13 |
| 浓缩能量账本 | 残差 0%、逸散 170769.5 J、最终体积 0.4 mL、`minVolumeReached=true` |
| 高级面板桌面回归 | 458 张试剂卡、195 个危险角标、0 控制台错误；滴定等当点 25.0 mL、量热 100.0 °C / 18.00 kJ / 0.000 kJ |
| 热力学与动力学模式 | ΔG -81.2 kJ/mol、Arrhenius 1.00 a.u.、衰减 34.7 s、0 错误 |
| 桌面布局 | 卡片 1060×810，底部 855 px，在 1440×900 视口内；内部可滚动 37 px |
| 412×915 移动端 | 卡片 384×860，控件 350×124 全部可见；量热 100.0 °C、18.00 kJ；tab 往返后仍为 350×124；0 错误 |
| 空烧杯门禁 | 温度显示“—”，状态提示先加入液体；恢复 A 号烧杯后正常 100.0 °C |
| 焦点陷阱 | 14 个可聚焦项，`#app` inert，前后 Tab 均回绕，Esc 关闭后焦点回到触发按钮 |
| 30 个教材预设 | A/B/C 三批各 10 个，共 30 个；`auditErrors=0`、`reactions=72` |
| 离线单文件 | `1,124,538 B`；无 `manifest`、无 `icon/apple-touch-icon/mask-icon`、无 `./` 本地资源引用；页面加载 0 控制台错误 |

## 未决事项

- 最新 APK 尚未在真实 MuMu／Android WebView 上复测；当前验证覆盖桌面浏览器、移动视口与 APK 静态签名。
- 达到 0.4 mL 最小体积后，`beakerMolality()` 仍会随体积下降而升高，极端情况下可能给出过高沸点；是否加教学上限或改用饱和溶液模型尚未决定。

## 验收产物

- v1.4.2 Release：https://github.com/Zhou-Gh-Cn/virtual-chemistry-lab/releases/tag/v1.4.2
- 线上 Pages：https://zhou-gh-cn.github.io/virtual-chemistry-lab/
- 离线审计包：`release/_build/audit-stage/VirtualChemistryLab-Offline-v1.4.1-audit.html`
- 最终构建：`web/`（缓存 `v142-f84cac1c`）
- 移动端截图与 JSON：`release/_build/v141-mobile-*.png`、`release/_build/live-v142-mobile-*.png`
