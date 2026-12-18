/* 试剂目录装配：历史 240 项 + 独立 198 项 + e3 扩充批次。 */
import { buildLegacy } from './legacy-240.js';
import { registerIndependent } from './independent-198.js';
import { createAdditions } from './schema.js';
import { registerSolids } from './additions-solid.js';
import { registerLiquids } from './additions-liquid.js';
import { registerGases } from './additions-gas.js';
import { registerSpecies } from './additions-species.js';

/**
 * 纯函数装配入口（不依赖 window，可在 Node 验证脚本中直接调用）。
 * @returns {{reagents:Array, species:Object, meta:Object}}
 */
export function buildCatalog() {
  const legacy = buildLegacy();
  const extra = legacy.reagents;
  const species = legacy.species;
  const legacyCount = extra.length;
  registerIndependent(extra, species);
  const independentCount = extra.length - legacyCount;

  const ctx = createAdditions(extra, species);
  registerSolids(ctx);
  registerLiquids(ctx);
  registerGases(ctx);
  registerSpecies(ctx, species);

  const byKind = { solid: 0, liquid: 0, gas: 0 };
  const byCat = {};
  for (const r of extra) {
    byKind[r.kind] = (byKind[r.kind] || 0) + 1;
    byCat[r.cat] = (byCat[r.cat] || 0) + 1;
  }
  return {
    reagents: extra,
    species,
    meta: {
      legacy: legacyCount,
      independent: independentCount,
      additions: { ...ctx.counters },
      skipped: ctx.skipped.slice(),
      byKind,
      byCat
    }
  };
}