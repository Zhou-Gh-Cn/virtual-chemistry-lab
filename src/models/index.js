import { build as buildTube, meta as tubeMeta } from './tube.model.js';
import { build as buildFlask, meta as flaskMeta } from './flask.model.js';
import { build as buildConical, meta as conicalMeta } from './conical.model.js';
import { build as buildGasjar, meta as gasjarMeta } from './gasjar.model.js';
import { build as buildCrucible, meta as crucibleMeta } from './crucible.model.js';
import { build as buildTrough, meta as troughMeta } from './trough.model.js';

/* 注册表只保存“怎么构建模型”，不保存材质和场景。
   stage3d.js 在每次 buildApp() 时传入当前材质上下文。 */
export const modelRegistry = new Map([
  ['tube', { meta: tubeMeta, build: buildTube }],
  ['flask', { meta: flaskMeta, build: buildFlask }],
  ['conical', { meta: conicalMeta, build: buildConical }],
  ['gasjar', { meta: gasjarMeta, build: buildGasjar }],
  ['crucible', { meta: crucibleMeta, build: buildCrucible }],
  ['trough', { meta: troughMeta, build: buildTrough }]
]);

export const modelIds = Array.from(modelRegistry.keys());

export function buildAppModel(kind, ctx) {
  const entry = modelRegistry.get(kind);
  return entry ? entry.build(ctx) : null;
}

export function modelMeta(kind) {
  const entry = modelRegistry.get(kind);
  return entry ? { ...entry.meta, glb: `models/${kind}.glb` } : null;
}
