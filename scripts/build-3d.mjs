import { build } from "esbuild";
import { stat } from "node:fs/promises";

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

const { size } = await stat("web/js/stage3d.bundle.js");
console.log(`3D bundle written: web/js/stage3d.bundle.js (${(size / 1024).toFixed(1)} KB)`);
