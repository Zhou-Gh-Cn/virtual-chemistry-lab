/* 试剂数据层公共工具：ASCII 化学式 → Unicode 下标、去重登记与新批次试剂工厂。 */

const SUB_DIGITS = '₀₁₂₃₄₅₆₇₈₉';
const SUP_DIGITS = '⁰¹²³⁴⁵⁶⁷⁸⁹';

/**
 * 把 ASCII 化学式转成带 Unicode 下标的展示式。
 * 只对紧跟在元素字母或右括号/右方括号后的数字做下标；
 * 水合物系数（“·”后）与化学计量系数（式首）保持正常字号：
 *   CuSO4·5H2O → CuSO₄·5H₂O
 *   2Na2CO3·3H2O2 → 2Na₂CO₃·3H₂O₂
 * 已包含 Unicode 下标的字符串原样返回。
 */
export function prettyFormula(raw) {
  if (!raw) return '';
  if (/[₀-₉⁰-⁹]/.test(raw)) return raw;
  let out = '';
  for (let i = 0; i < raw.length; i++) {
    const ch = raw[i];
    if (ch >= '0' && ch <= '9') {
      const prev = i > 0 ? raw[i - 1] : '';
      const subscript = /[A-Za-z)\]]/.test(prev);
      if (subscript) {
        while (i < raw.length && raw[i] >= '0' && raw[i] <= '9') {
          out += SUB_DIGITS[+raw[i]];
          i++;
        }
        i--;
      } else {
        while (i < raw.length && raw[i] >= '0' && raw[i] <= '9') {
          out += raw[i];
          i++;
        }
        i--;
      }
    } else {
      out += ch;
    }
  }
  return out;
}

/** 给离子式追加电荷上标：prettyIon('Li', 1) → Li⁺。 */
export function prettyIon(formulaAscii, charge) {
  const base = prettyFormula(formulaAscii);
  if (!charge) return base;
  const n = Math.abs(charge);
  const sup = n === 1 ? '' : SUP_DIGITS[n];
  return base + sup + (charge > 0 ? '⁺' : '⁻');
}

/** 解析 "H+:0.02,NO3:0.02" 形式的离子组成文本。 */
function parseAq(text) {
  const aq = {};
  if (text == null || text === '-' || text === '') return aq;
  if (typeof text === 'object') return text;
  String(text).split(',').forEach((pair) => {
    const idx = pair.lastIndexOf(':');
    if (idx <= 0) return;
    const key = pair.slice(0, idx).trim();
    const val = Number(pair.slice(idx + 1));
    if (key && Number.isFinite(val)) aq[key] = val;
  });
  return aq;
}

/**
 * 为新批次（e3_*）试剂创建登记器。
 * 名称去重（与历史 240 项、独立 198 项以及本批次内部）；
 * 物种键若已存在但化学式不一致会抛错，避免静默错配。
 */
export function createAdditions(extra, species) {
  const seenNames = new Set(extra.map((r) => r.name));
  const counters = { solid: 0, liquid: 0, gas: 0 };
  const skipped = [];

  function ensureSpecies(key, formula, rawKey) {
    const existing = species[key];
    if (existing) {
      if (existing.f !== formula) {
        throw new Error(`物种键冲突：${key} 已有 ${existing.f}，新数据为 ${formula}`);
      }
      return;
    }
    species[key] = { f: formula, raw: rawKey || key, q: 0 };
  }

  function claim(name, kind) {
    if (!name) throw new Error(`${kind} 试剂缺少名称`);
    if (seenNames.has(name)) {
      skipped.push(kind + ':' + name);
      return false;
    }
    seenNames.add(name);
    return true;
  }

  /** 固体行：[名称, ASCII 化学式, 颜色, 用量g, 可选{key, formula}] */
  function addSolid(row) {
    const [name, raw, color, amt, opts] = row;
    if (!claim(name, 'solid')) return;
    const formula = opts && opts.formula ? opts.formula : prettyFormula(raw);
    const key = opts && opts.key ? opts.key : raw;
    ensureSpecies(key, formula, key);
    const dose = amt == null ? 0.012 : amt;
    extra.push({
      id: 'e3_s_' + counters.solid++,
      name,
      formula,
      formulaRaw: raw,
      cat: '固体',
      kind: 'solid',
      color: color || '#e8e4d8',
      dose,
      amt: dose,
      solid: key
    });
  }

  /** 液体行：[名称, ASCII 化学式, 类别, 颜色, 用量mL, 离子文本/对象, 可选 'nw' | {nw, key, formula}] */
  function addLiquid(row) {
    const [name, raw, cat, color, dose, aqText, flags] = row;
    if (!claim(name, 'liquid')) return;
    const opt = typeof flags === 'object' && flags ? flags : {};
    const nw = flags === 'nw' || !!opt.nw;
    const formula = opt.formula || prettyFormula(raw === '-' ? name : raw);
    const key = opt.key || raw;
    const aq = parseAq(aqText);
    // 纯物质液体登记为物种，便于溶液标签显示；混合物（key 为 '-' 或自定义混合物键）跳过。
    if (raw && raw !== '-' && key && !/[%·/\s]/.test(key) && !opt.noSpecies) {
      ensureSpecies(key, formula, key);
    }
    extra.push({
      id: 'e3_l_' + counters.liquid++,
      name,
      formula,
      formulaRaw: raw === '-' ? key || name : raw,
      cat: cat || '其他',
      kind: 'liquid',
      color: color || '#eaf6ff',
      dose: dose == null ? 10 : dose,
      aq,
      nowater: nw
    });
  }

  /** 气体行：[名称, ASCII 化学式, 气体物种键, 颜色, 用量mol] */
  function addGas(row) {
    const [name, raw, key, color, amt] = row;
    if (!claim(name, 'gas')) return;
    const gkey = key || raw;
    const formula = prettyFormula(raw);
    ensureSpecies(gkey, formula, gkey);
    const amount = amt == null ? 0.01 : amt;
    extra.push({
      id: 'e3_g_' + counters.gas++,
      name,
      formula,
      formulaRaw: gkey,
      cat: '气体',
      kind: 'gas',
      color: color || '#d8eef7',
      dose: 0,
      amt: amount,
      gas: gkey
    });
  }

  /** 离子/物种追加：[物种键, ASCII 式或已格式化式, 电荷, 可选 raw 基础式] */
  function addSpecies(key, formulaAscii, charge, rawBase) {
    if (species[key]) {
      const expect = /[₀-₉⁰-⁹]/.test(formulaAscii) ? formulaAscii : prettyIon(formulaAscii, charge);
      if (species[key].f !== expect) {
        throw new Error(`物种键冲突：${key} 已有 ${species[key].f}，新数据为 ${expect}`);
      }
      return;
    }
    const f = /[₀-₉⁰-⁹]/.test(formulaAscii) ? formulaAscii : prettyIon(formulaAscii, charge);
    species[key] = { f, raw: rawBase || formulaAscii, q: charge || 0 };
  }

  return { addSolid, addLiquid, addGas, addSpecies, counters, skipped };
}