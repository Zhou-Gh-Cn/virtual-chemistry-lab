#!/usr/bin/env node
/* 试剂库数据校验：唯一性、字段完整性、物种引用一致性、化学式格式。
 * 用法：node tools/validate-reagents.mjs */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildCatalog } from '../src/reagents/catalog.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const catalog = buildCatalog();
const { reagents, species } = catalog;

// 从 app.js 提取核心 SPECIES 键（核心 47 项试剂的离子显示依赖它们）
const appSrc = fs.readFileSync(path.join(ROOT, 'src/app.js'), 'utf8');
const coreBlock = appSrc.match(/const SPECIES = \{([\s\S]*?)\n\};/);
const coreSpecies = new Set();
if (coreBlock) {
  for (const m of coreBlock[1].matchAll(/^\s*'([^']+)':\s*\{/gm)) coreSpecies.add(m[1]);
}
const allSpecies = new Set([...coreSpecies, ...Object.keys(species)]);

const errors = [];
const warnings = [];

// 1. 基本结构
const ids = new Set();
const names = new Set();
for (const r of reagents) {
  if (!r || typeof r !== 'object') { errors.push('存在空试剂对象'); continue; }
  if (!/^(x_[slg]_\d+|e2_[slg]_\d+|e3_[slg]_\d+)$/.test(r.id || '')) errors.push(`ID 格式异常: ${r.name} -> ${r.id}`);
  if (ids.has(r.id)) errors.push(`重复 ID: ${r.id}`);
  ids.add(r.id);
  if (names.has(r.name)) errors.push(`重复名称: ${r.name}`);
  names.add(r.name);
  if (!r.name || !r.formula || !r.formulaRaw) errors.push(`字段缺失: ${JSON.stringify(r)}`);
  if (!['solid', 'liquid', 'gas'].includes(r.kind)) errors.push(`kind 非法: ${r.name} -> ${r.kind}`);
  if (typeof r.color !== 'string' || !/^#[0-9a-fA-F]{6}$/.test(r.color)) errors.push(`颜色非法: ${r.name} -> ${r.color}`);
  if (r.kind === 'solid') {
    if (!r.solid) errors.push(`固体缺少 solid 键: ${r.name}`);
    else if (!species[r.solid] && !coreSpecies.has(r.solid)) errors.push(`固体物种键不存在: ${r.name} -> ${r.solid}`);
    if (!(r.amt > 0) || r.amt > 0.2) warnings.push(`固体用量异常: ${r.name} -> ${r.amt}`);
  } else if (r.kind === 'gas') {
    if (!r.gas) errors.push(`气体缺少 gas 键: ${r.name}`);
    else if (!species[r.gas] && !coreSpecies.has(r.gas)) errors.push(`气体物种键不存在: ${r.name} -> ${r.gas}`);
    if (!(r.amt > 0) || r.amt > 0.2) warnings.push(`气体用量异常: ${r.name} -> ${r.amt}`);
  } else {
    if (!(r.dose > 0) || r.dose > 250) errors.push(`液体剂量异常: ${r.name} -> ${r.dose}`);
    for (const [k, v] of Object.entries(r.aq || {})) {
      if (!allSpecies.has(k)) errors.push(`液体离子键不存在: ${r.name} -> ${k}`);
      if (!(v > 0) || v > 1) warnings.push(`液体离子量异常: ${r.name} -> ${k}:${v}`);
    }
    if (r.formula && /[⁰¹²³⁴⁵⁶⁷⁸⁹]/.test(r.formula)) warnings.push(`液体式含上标（应为纯式）: ${r.name} -> ${r.formula}`);
  }
  if (r.formula && r.formula.includes(' ') && !/[()（）]/.test(r.formula)) warnings.push(`化学式含空格: ${r.name} -> ${r.formula}`);
}

// 2. 物种表
for (const [k, s] of Object.entries(species)) {
  if (!s || !s.f) errors.push(`物种 ${k} 缺少 f`);
  else if (!Number.isInteger(s.q)) errors.push(`物种 ${k} 电荷非整数: ${s.q}`);
}

// 3. 化学式下标抽查：不得出现“元素后紧跟普通数字”的漏转换
for (const r of reagents) {
  if (/[A-Za-z)]\d/.test(r.formula)) errors.push(`展示式仍有 ASCII 下标: ${r.name} -> ${r.formula}`);
}

// 4. 统计输出
const kindCount = { solid: 0, liquid: 0, gas: 0 };
const catCount = {};
for (const r of reagents) {
  kindCount[r.kind]++;
  catCount[r.cat] = (catCount[r.cat] || 0) + 1;
}
console.log('[试剂库校验]');
console.log(`  扩展试剂: ${reagents.length} 项（历史 ${catalog.meta.legacy} / 独立 ${catalog.meta.independent} / e3 新增 ${catalog.meta.additions.solid + catalog.meta.additions.liquid + catalog.meta.additions.gas}）`);
console.log(`  按形态: 固体 ${kindCount.solid} / 液体 ${kindCount.liquid} / 气体 ${kindCount.gas}`);
console.log(`  按分类: ${Object.entries(catCount).map(([k, v]) => `${k} ${v}`).join(' / ')}`);
console.log(`  物种表: ${Object.keys(species).length} 项（另有核心物种 ${coreSpecies.size} 项）`);
if (catalog.meta.skipped.length) console.log(`  已跳过重名: ${catalog.meta.skipped.join('、')}`);
if (warnings.length) {
  console.log(`  警告 ${warnings.length} 条:`);
  warnings.forEach((w) => console.log('   - ' + w));
}
if (errors.length) {
  console.error(`  错误 ${errors.length} 条:`);
  errors.forEach((e) => console.error('   - ' + e));
  process.exit(1);
}
console.log('  ✓ 校验通过');