import { build } from "esbuild";
import { readdir, readFile, stat } from "node:fs/promises";
import { gzipSync } from "node:zlib";

const cssFiles = (await readdir("src/css")).filter(f => f.endsWith(".css"));

async function minifyJs(entry, outfile, label) {
  await build({
    entryPoints: [entry],
    outfile,
    bundle: false,
    minify: true,
    target: ["es2020"],
    legalComments: "none",
    charset: "utf8",
    logLevel: "silent"
  });
  const { size } = await stat(outfile);
  console.log(`${label}: ${(size / 1024).toFixed(1)} KB`);
}

await minifyJs("src/app.js", "web/js/app.js", "app.js");
await minifyJs("src/reagent-catalog.js", "web/js/reagent-catalog.js", "reagent-catalog.js");
await minifyJs("src/advanced-lab.js", "web/js/advanced-lab.js", "advanced-lab.js");

await build({
  entryPoints: cssFiles.map(f => `src/css/${f}`),
  outdir: "web/css",
  outbase: "src/css",
  bundle: false,
  minify: true,
  loader: { ".css": "css" },
  logLevel: "silent"
});

for (const f of cssFiles) {
  const p = `web/css/${f}`;
  const { size } = await stat(p);
  const gz = gzipSync(await readFile(p)).length;
  console.log(`${f}: ${(size / 1024).toFixed(1)} KB (${(gz / 1024).toFixed(1)} KB gzip)`);
}
