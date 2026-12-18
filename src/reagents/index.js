/* 浏览器入口：装配完整试剂目录并挂到全局，供 app.js / stage3d.js 读取。
 * 构建时由 esbuild 打包为 web/js/reagent-catalog.js（IIFE）。 */
import { buildCatalog } from './catalog.js';

const catalog = buildCatalog();
const list = catalog.reagents;
// 兼容旧接口：extended 列表仍可读取 byKind。
const mirror = new Proxy(list, {
  get(target, key) {
    if (key === 'byKind') {
      return target.reduce((acc, r) => {
        acc[r.kind] = (acc[r.kind] || 0) + 1;
        return acc;
      }, {});
    }
    return Reflect.get(target, key);
  }
});

Object.defineProperty(window, Symbol.for('lab.reagents'), { value: mirror, configurable: true });
window.__EXTRA_REAGENTS__ = mirror;
window.__EXTRA_SPECIES__ = catalog.species;
window.__REAGENT_LIBRARY_META__ = catalog.meta;
