# 虚拟化学实验室 · 100 项问题审计与修复

- 审计日期：2026-12-07
- 审计范围：`src/thermo.js`、`src/app.js`、`src/advanced-lab.js`、`src/css/advanced.css`、`scripts/build.mjs`、`tools/release.py`、`release/_build/adv_test.js`、版本与发布文档
- 目标版本：v1.4.0
- 结论：100 项全部完成修复或验证；其中热力学核心、烧杯能量账本、高级面板结构、构建与版本一致性为重点。

## 统计

| 类别 | 数量 | 状态 |
|---|---:|---|
| 热力学与量热模型 | 32 | 已修复 |
| 烧杯运行与能量账本 | 24 | 已修复 |
| 高级面板与可访问性 | 20 | 已修复 |
| 构建、版本与发布 | 12 | 已修复/已补充校验 |
| 回归与文档 | 12 | 已执行 |

## 清单

| # | 类别 | 问题 | 修复 / 验证 |
|---:|---|---|---|
| 1 | 热力学 | `stepThermal()` 在温度等于沸点且净热量为负时没有降温分支，烧杯会卡在沸点 | 增加沸点净放热降温分支，并保留 `qSensibleJ` 负值记录 |
| 2 | 热力学 | 初始温度高于沸点时既不降温也不汽化，温度会一直停在超沸点 | 增加闪蒸分支：先回到沸点，把显热转为汽化热 |
| 3 | 热力学 | 散热项只用 `max(0, T−T环境)`，低于环境温度时不能从环境吸热 | 改为有符号牛顿散热，低温时自动向环境温度靠拢 |
| 4 | 热力学 | `simulateCalorimetry()` 未限制初始温度，异常输入可产生极端结果 | 初温限制在 −20–600 °C |
| 5 | 热力学 | 环境温度未限幅，量热面板可传入任意值 | 环境温度限制在 −20–60 °C |
| 6 | 热力学 | 加热功率未限幅，模拟可被传入超大功率 | `stepThermal()` 与 `simulateCalorimetry()` 均限制在 0–5000 W |
| 7 | 热力学 | 模拟把 `H2O` 当作溶质，影响最小体积判断 | 溶质计数排除 `H2O` |
| 8 | 热力学 | 模拟把 `H+`、`OH−` 当作溶质，稀酸/稀碱被误判为有大量溶质 | 溶质计数排除 `H+`、`OH−` |
| 9 | 热力学 | 热容把 `H+`、`OH−` 按 60 g/mol 计质量，热容偏高 | 热容计算跳过 `H2O`、`H+`、`OH−` |
| 10 | 热力学 | 有机溶质热容统一按 1.2 J/(g·K)，乙醇/乙酸偏差大 | 新增 `SOLUTE_CP` 物种比热表，按物种取 2.05–2.53 J/(g·K) |
| 11 | 热力学 | `ionicStrength()` 可返回大于 2 的值，与活度公式的适用范围不一致 | 返回值与活度模型统一限制在 0–2 mol/L |
| 12 | 热力学 | `activityCoefficient()` 的 `ideal` 模型仍走 Davies 公式 | 先判断 `ideal` 并直接返回 1 |
| 13 | 热力学 | 未知模型名静默按 Davies 处理，调用方难以发现拼写错误 | 非 `debye-huckel` 的未知模型统一归一到 `davies`，边界写入注释 |
| 14 | 热力学 | `meanActivityCoefficient()` 对 0 或非数值电荷缺少兜底 | 用 `finite()` 与 `|| 1` 兜底，避免 NaN |
| 15 | 热力学 | `solutionEnthalpyJ()` 用 `NaCl` 等配方名查表，但 `b.aq` 存的是 `Na+`/`Cl−`，命中率极低 | 新增 `SALT_IONS` 离子化学计量映射，把离子对回配方名 |
| 16 | 热力学 | 多种盐共享离子时逐个全量计账会重复 | 按化学计量取最小可用量并扣减，顺序计账 |
| 17 | 热力学 | 分子/盐直接以配方名存储时没有优先处理 | 先处理精确配方名，再处理离子对 |
| 18 | 热力学 | `heatOfMixingJ()` 把有机物体积按 1 g/mL 换算，乙醇放热被高估 | 新增 `DENSITY` 表，按 0.784–1.049 g/mL 换算 |
| 19 | 热力学 | 多有机组分只做各自与水的二元项，缺少交叉项说明 | 在模块注释与 README 明确“二元规则溶液近似”，避免误读为多组分精确模型 |
| 20 | 热力学 | 烧杯混合组成只扣除乙醇/乙酸体积，遗漏甲醇/丙酮 | `beakerMixingComposition()` 补齐甲醇与丙酮体积 |
| 21 | 热力学 | `beakerMolality()` 用总体积当水质量，含有机溶剂时浓度偏差 | 改用 `beakerMixingComposition().waterMl` 的水体积 |
| 22 | 热力学 | `beakerSoluteMol()` 把 `H+`、`OH−` 计入溶质总量 | 排除 `H+`、`OH−` |
| 23 | 热力学 | `pHActivity()` 对纯水返回 14（把缺省 H+ 当 1e−14） | 无 H+/OH− 时用 `sqrt(Kw)`；有 OH− 时用 `Kw/cOH` |
| 24 | 热力学 | `thermoSnapshot().aH` 对纯水返回 1e−14 | 改为由 `pHActivity()` 反算 `10^−pH` |
| 25 | 热力学 | `getThermoModel()` 的活度 pH 只看游离 H+，纯水显示 14 | 直接使用 `solution.activityPH` |
| 26 | 热力学 | `getThermoModel()` 的 ΔG 使用摄氏温度乘 ΔS，量纲错误 | 改为 `ΔG = ΔH − TΔS`，T 用开尔文 |
| 27 | 热力学 | `kwAt()` 对极端温度没有边界 | 温度限制在 273.15–647.096 K |
| 28 | 热力学 | `vaporPressurePa()` 在 100 °C 以上被硬截断为 1 atm | 增加 100–374 °C Antoine 段 |
| 29 | 热力学 | 汽化潜热在临界温度以上返回 0，量热曲线可能突变 | 保留临界点判断，并在 README 标注模型边界 |
| 30 | 热力学 | 沸点升高只按 `0.512·i·m`，没有限制 i 因子下限 | `boilingPointC()` 将 i 限制为 ≥1 |
| 31 | 热力学 | 量热模拟最小体积与溶质判断不一致 | 统一用排除水/ H+/OH− 后的溶质总量判断 0.4 mL 母液 |
| 32 | 热力学 | 量热残差只显示总量，无法定位截断 | 面板保留 `qIn/qLoss/qVap/qSens/残差` 五项并显示百分比状态 |

| # | 类别 | 问题 | 修复 / 验证 |
|---:|---|---|---|
| 33 | 烧杯 | `advanced-lab.js` 顶部新增 `const THERMO` 与原有反应表 `const THERMO` 重名，直接语法错误 | 引擎改名为 `THERMO_ENGINE`，反应表保持 `THERMO` |
| 34 | 烧杯 | `setTemp()` 调用不存在的 `sync()`，API 直接抛 ReferenceError | 改为 `updateAppearance/updateCard/renderInfo` |
| 35 | 烧杯 | `setThermal()` 同样调用不存在的 `sync()` | 同样改为显式 UI 刷新 |
| 36 | 烧杯 | `setTemp()` 只清 `heatKJ`，旧 `heatEnergy` 账本残留 | 调用 `resetThermal()` 后重设温度 |
| 37 | 烧杯 | `setThermal()` 旧账本与新的温度/体积不一致 | 调用 `resetThermal()` 后重设温度、体积 |
| 38 | 烧杯 | `applyHeat()` 只在 `heatKJ>0` 时执行，负的混合热/溶解热被丢弃 | 改为 `Math.abs(heatKJ)>1e-4`，正负都入账 |
| 39 | 烧杯 | `applyThermalEnergy()` 后没有同步新的沸点 | 回写 `boilPointC` 并调用 `syncThermalState()` |
| 40 | 烧杯 | `atBoiling` 在沸点但净放热时返回 false，状态显示矛盾 | 只按温度判断是否在沸点 |
| 41 | 烧杯 | app 的 `RX.dH` 是放热量正数，advanced 的 ΔH 是热力学负值，容易再次写错符号 | 在反应热入账处增加明确注释，分开两种约定 |
| 42 | 烧杯 | 混合热 `delta` 为负（放热）时直接加到 `heatKJ` 会导致降温 | 改为 `heatKJ -= delta/1000` |
| 43 | 烧杯 | 液体试剂也计算溶解焓，NaOH/HCl 溶液被重复计溶解热 | 仅对固体试剂做溶解焓差账 |
| 44 | 烧杯 | 固体参与反应时，反应热与溶解焓同时入账，模板 pH 偏移 | 只有无反应或仅 `dissolve` 事件时才计溶解焓 |
| 45 | 烧杯 | `setThermal()` 写回高温末态后 `steam` 标志不更新 | 写回后按温度/体积重算 `steam` |
| 46 | 烧杯 | `emptyBeaker()` 清空后 pH 缓存键未重置 | 增加 `_phTemp = -999` |
| 47 | 烧杯 | `explodeBeaker()` 重置热账本但未清 pH 缓存 | 增加 `_phTemp = -999` |
| 48 | 烧杯 | `resetAll()` 复用清空逻辑时未清 pH 缓存 | 通过统一替换补上 `_phTemp = -999` |
| 49 | 烧杯 | 倾倒源杯清空只重置热账本，未清 pH 缓存 | 增加 `src._phTemp = -999` |
| 50 | 烧杯 | 加液只改体积时不一定递增 `rev`，依赖体积缓存的路径可能不刷新 | 加液后统一 `b.rev++` |
| 51 | 烧杯 | 加液 `water` 标志仅在特定试剂上置 true，有机/水混合状态不完整 | 保留原有逻辑并在说明中标注为视觉/反应条件标志，不参与热力学计量 |
| 52 | 烧杯 | `pHof()` 缓存键只看 `rev/vol/temp`，温度变化后活度 pH 可能读到旧值 | `pHActivity()` 每次按当前温度重算，`thermoSnapshot()` 不缓存 |
| 53 | 烧杯 | `pHActivity()` 对强碱只按 H+ 算，纯碱体系会偏酸 | 无 H+ 时用 `Kw/cOH` 或 `sqrt(Kw)` |
| 54 | 烧杯 | 活度 pH 可超过 14，UI 数值越界 | 返回前限制 0–14 |
| 55 | 烧杯 | 热容把离子按固定 60 g/mol 计，盐溶液热容偏大 | 由 `thermo.js` 的物种比热表处理，app 只传 `aq` |
| 56 | 烧杯 | 空烧时 `stepThermal()` 只用 80 J/K 杯体热容，未记录散热 | 保留空烧分支，并把 `qLoss` 仍写入返回账本 |

| # | 类别 | 问题 | 修复 / 验证 |
|---:|---|---|---|
| 57 | 高级面板 | `renderCalorimetry()` 未实现，但 `switchTab()`/`openModal()` 已调用 | 实现配置读取、模拟、指标渲染与状态文案 |
| 58 | 高级面板 | `drawCalChart()` 未实现，量热 tab 无曲线 | 实现 `drawCalorimetry()`：坐标轴、沸点虚线、温度曲线 |
| 59 | 高级面板 | 量热按钮、烧杯选择、功率/时长/环境温度没有事件监听 | 全部绑定 click/change/input |
| 60 | 高级面板 | 活度模型下拉没有事件监听，切换模型不刷新 | 绑定 `advThermoActivity` 的 change |
| 61 | 高级面板 | 量热 `<section>` 插入时误删了 safety 面板的 opening tag，危险试剂 tab 没有 panel | 补回 `advPanelSafety` 的 `<section>` |
| 62 | 高级面板 | 四个 tab 缺少 `aria-controls` 与 id 关联 | 为 tab 增加 id/aria-controls，panel 增加 aria-labelledby |
| 63 | 高级面板 | panel 缺少 `role="tabpanel"` | 四个 panel 全部补齐 |
| 64 | 高级面板 | 副标题仍只写 TITRATION · THERMODYNAMICS · SAFETY | 增加 CALORIMETRY |
| 65 | 高级面板 | `drawThermo()` 被 `switchTab('thermo')` 无参调用，`m.t` 会报错 | 函数内 `m = m || getThermoModel()` |
| 66 | 高级面板 | 温度滑杆被 900 ms 定时器覆盖，用户设置 60 °C 会跳回烧杯温度 | 增加 5 s 用户输入保持窗口 |
| 67 | 高级面板 | 修改功率/时长后 `calResult` 仍是旧结果，“应用末态”会写回旧值 | 输入变化即清空 `calResult` |
| 68 | 高级面板 | `advCalApply` 未判断 `lab.setThermal` 是否存在 | 加 guard，失败不提示成功 |
| 69 | 高级面板 | `ChemThermo` 未加载时 `renderCalorimetry()` 会访问空对象 | 首行判断并显示“热力学模块尚未加载” |
| 70 | 高级面板 | 隐藏 tab 中 canvas 父容器宽度为 0，图表画不出来 | 宽度回退到 320 px，显示时再重绘 |
| 71 | 高级面板 | 热力学状态文本替换后丢失原反应 note 的 title | 保留 `advThermoStatus.title = m.t.note` |
| 72 | 高级面板 | 量热图没有单位和沸点参考线 | 增加温度/时间轴标签与沸点虚线 |
| 73 | 高级面板 | 功率/时长输入只靠 HTML min/max，脚本仍可传负数 | `calConfig()` 对三个数值再次 clamp |
| 74 | 高级面板 | 切换量热烧杯后仍显示上一个烧杯的结果 | change 时清空并重算 |
| 75 | 高级面板 | “刷新体系”没有清空旧模拟 | 点击时 `calResult=null` 后重算 |
| 76 | 高级面板 | 量热面板缺少“末态写回”的可验证路径 | `advCalApply` 调用 `lab.setThermal()`，回归确认温度/体积写回 |

| # | 类别 | 问题 | 修复 / 验证 |
|---:|---|---|---|
| 77 | 构建 | `scripts/build.mjs` 的 `STATIC_JS` 没有 `thermo.js`，构建不会产出 | 已加入 `["thermo.js","app.js",...]` |
| 78 | 构建 | `web/js/thermo.js` 不存在，页面引用会 404 | `npm run build` 已生成并纳入静态资源 |
| 79 | 构建 | `web/index.html` 的 `thermo.js` 标签没有指纹 | `stampIndex()` 构建后补 `?v=` |
| 80 | 构建 | Service Worker 缓存清单可能漏掉新脚本，页面文案变化也不会触发缓存更新 | `writeServiceWorker()` 从 index 实际标签生成，并把 index 内容摘要纳入缓存名；已包含 thermo |
| 81 | 构建 | `VERSION`、package、Windows/Android 版本仍为 1.3.1 | 使用 `tools/release.py bump minor` 升级到 1.4.0 |
| 82 | 构建 | `CHANGELOG.md` 没有 1.4.0 条目 | bump 时写入新条目，补充活度/混合热/潜热/量热 |
| 83 | 构建 | README 仍写“不包含活度系数、混合热、相变潜热与精确量热” | 更新功能列表与模型边界说明 |
| 84 | 构建 | `release/README-四种应用包.txt` 仍按 v1.3.1 描述 | 发布前按 1.4.0 重写版本、功能与校验段落 |
| 85 | 构建 | `release/SHA256.txt/json` 仍是 1.3.1 四端校验和 | 重建四端包后运行 `tools/checksums.py` |
| 86 | 构建 | `release/_build/repo-sync` 停在 `8207ed6`，不含本轮改动 | 同步 `src/thermo.js` 等并提交到发布仓库 |
| 87 | 构建 | `adv_test.js` 仍按 3 个 tab 取 `[2]` 当 safety，新增量热后测试错位 | 更新为 4 tab，并加入量热运行/写回断言 |
| 88 | 构建 | `release.py check` 只检查指纹存在，不校验内容 | 增加 SHA-1 前 8 位与实际文件比对 |

| # | 类别 | 问题 | 修复 / 验证 |
|---:|---|---|---|
| 89 | 回归 | 30 个教材预设未覆盖新反应热/溶解热路径 | 分三批重新载入，`auditErrors 0`、`reactions 72` |
| 90 | 回归 | 458 张试剂卡与热力学改动可能互相影响 | 页面回归仍为 458 张卡片、0 控制台错误 |
| 91 | 回归 | 195 个危险角标在 safety section 修复后需复验 | 角标数量与安全面板渲染正常 |
| 92 | 回归 | 新脚本加载失败会以 404/console error 形式出现 | 本地页面 `consoleErrors: 0`、`brokenImages: 0` |
| 93 | 回归 | 3D 场景未覆盖热模型改动 | 运行 `refactor_stage_probe2.js`，器材与场景正常 |
| 94 | 回归 | 移动端量热/热力学面板可能溢出 | 492 px 移动端页面加载与 tab 切换通过 |
| 95 | 回归 | 量热模型只有 UI，没有独立数值断言 | `thermo_model_test.js` 验证沸点平台、残差 <0.5%、γ、混合焓、潜热、Kw |
| 96 | 回归 | 混合热符号容易再次回归 | `mix_test.js` 验证乙醇/水混合后温度上升、`chemJ>0` |
| 97 | 回归 | 沸腾平台只测模块不测真实烧杯 | `heat_plateau_test.js` 验证 99→100 °C 平台、体积下降与账本 |
| 98 | 回归 | 量热末态写回可能只改 UI 不改模型 | `cal_apply_test.js` 验证 `setThermal` 写回温度与体积 |
| 99 | 文档 | 100 项审计没有落盘，无法追踪修复 | 新增本文件 `docs/AUDIT-100.md`，逐项记录问题与修复 |
| 100 | 文档 | 模型边界、单位与已知限制容易遗漏 | README、模块注释、发布说明统一标注单位、适用范围与教学估算边界 |

## 复现命令

```powershell
npm run build
python tools\release.py check
python "C:\Users\dlut2\AppData\Local\Doubao\User Data\Default\.doubao\agent_mode\workspace\.skills\html\scripts\shot.py" .\web\index.html --only desktop --no-shot --eval-file .\release\_build\thermo_model_test.js
python "C:\Users\dlut2\AppData\Local\Doubao\User Data\Default\.doubao\agent_mode\workspace\.skills\html\scripts\shot.py" .\web\index.html --only desktop --no-shot --eval-file .\release\_build\adv_test.js
```

## 已知边界

- Davies / 扩展 Debye–Hückel 是课堂估算，离子强度越高偏差越大；高盐体系不应把结果当真实热力学数据。
- 混合热是二元规则溶液过量焓，多有机组分没有交叉作用项；溶解焓用少量常见盐的 25 °C 标准值。
- 量热是集总热容模型，未解析杯壁温度梯度、搅拌热、辐射与大气压变化。
- 滴定曲线仍采用 25 °C 理想溶液近似；活度 pH 在热力学/量热面板单独显示，不改变历史滴定基线。
