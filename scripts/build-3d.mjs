import { build } from "esbuild";
import { cp, mkdir, stat } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = dirname(dirname(fileURLToPath(import.meta.url)));

await build({
  entryPoints: ["src/stage3d.js"],
  outfile: "web/js/stage3d.bundle.js",
  bundle: true,
  format: "iife",
  minify: true,
  target: ["es2020"],
  legalComments: "eof",
  logLevel: "info"
});

// 3D-only 构建也要带上运行时 GLB，避免轻量流程留下缺失资产。
const modelOut = join(ROOT, "web", "models");
await mkdir(modelOut, { recursive: true });
await cp(join(ROOT, "src", "models", "assets"), modelOut, { recursive: true });

const { size } = await stat("web/js/stage3d.bundle.js");
console.log(`3D bundle written: web/js/stage3d.bundle.js (${(size / 1024).toFixed(1)} KB)`);
