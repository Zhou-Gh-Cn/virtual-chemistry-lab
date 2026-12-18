/* e3 扩充批次 · 新增离子与物种（保证溶液标签、反应记录能正确显示化学式）。 */

export function registerSpecies(ctx, species) {
  const { addSpecies } = ctx;

  // [物种键, ASCII 式, 电荷, 可选 raw 基础式]
  // ---- 新增阳离子 ----
  [
    ['Rb+', 'Rb', 1],
    ['Be2+', 'Be', 2],
    ['Cd2+', 'Cd', 2],
    ['Hg2+', 'Hg', 2],
    ['Bi3+', 'Bi', 3],
    ['Ce3+', 'Ce', 3],
    ['Ce4+', 'Ce', 4],
    ['La3+', 'La', 3],
    ['Sn4+', 'Sn', 4],
    ['Ti4+', 'Ti', 4],
    ['Zr4+', 'Zr', 4],
    ['Pd2+', 'Pd', 2],
    ['Au+', 'Au', 1],
    ['As3+', 'As', 3]
  ].forEach((row) => addSpecies(row[0], row[1], row[2]));

  // ---- 新增阴离子 ----
  [
    ['H2PO4-', 'H2PO4', -1],
    ['HPO4', 'HPO4', -2],
    ['H2PO2-', 'H2PO2', -1],
    ['B4O7', 'B4O7', -2],
    ['S2O4', 'S2O4', -2],
    ['ClO2-', 'ClO2', -1],
    ['CN-', 'CN', -1],
    ['OCN-', 'OCN', -1],
    ['[Fe(CN)6]3-', 'Fe(CN)6', 3],
    ['[Fe(CN)6]4-', 'Fe(CN)6', -4],
    ['CF3SO3-', 'CF3SO3', -1],
    ['C6H5COO-', 'C6H5COO', -1],
    ['C7H5O3-', 'C7H5O3', -1],
    ['C12H25SO4-', 'C12H25SO4', -1],
    ['AsO4', 'AsO4', -3],
    ['SeO3', 'SeO3', -2],
    ['SeO4', 'SeO4', -2],
    ['S2O6', 'S2O6', -2]
  ].forEach((row) => addSpecies(row[0], row[1], row[2]));

  // 说明：species 参数保留给未来按需校验/扩展；当前 addSpecies 已直接写入。
  void species;
}