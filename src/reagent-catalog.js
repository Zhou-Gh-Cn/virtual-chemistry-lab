/*
 * 试剂目录入口（兼容旧构建/旧文档路径）。
 * 数据与解析逻辑已拆分到 src/reagents/：
 *   legacy-240.js       历史 240 项压缩数据（非 MIT，详见 NOTICE 与 COPYRIGHT_AUDIT.md）
 *   independent-198.js  第二批 198 项独立整理数据
 *   additions-*.js      e3 扩充批次（独立整理的化学事实数据）
 *   schema.js           化学式格式化与去重登记工具
 *   catalog.js          装配入口
 * 构建时本文件由 esbuild 打包为 web/js/reagent-catalog.js（IIFE）。
 */
import './reagents/index.js';
