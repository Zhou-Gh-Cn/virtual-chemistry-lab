/**
 * 兼容旧命令；实际构建统一走 scripts/build.mjs。
 * 保留此文件，避免已有脚本或文档中的 `node scripts/build-web.mjs` 失效。
 */
console.warn("build-web.mjs is deprecated: running the unified build instead.");
await import("./build.mjs");
