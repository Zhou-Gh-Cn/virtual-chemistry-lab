/**
 * 统一 Web 构建入口。
 *
 * 旧流程需要分别执行 build:3d 与 build:web，任何一个漏跑都会让 web/ 里
 * 残留上一版 bundle（本轮 3D 器材模型异常就是由此暴露的）。这里把 JS、3D、
 * CSS、资源指纹和 Service Worker 缓存清单放在同一次构建里完成。
 */
import { build } from "esbuild";
import { createHash } from "node:crypto";
import { mkdir, readdir, readFile, stat, writeFile, copyFile } from "node:fs/promises";
import { gzipSync } from "node:zlib";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = dirname(dirname(fileURLToPath(import.meta.url)));
const SRC = join(ROOT, "src");
const WEB = join(ROOT, "web");
const JS_OUT = join(WEB, "js");
const CSS_OUT = join(WEB, "css");
const VERSION = (await readFile(join(ROOT, "VERSION"), "utf8")).trim();

const STATIC_JS = ["thermo.js", "app.js", "advanced-lab.js"];
// 试剂目录由 src/reagents/* 多模块组成，需要 esbuild 打包为 IIFE。
const BUNDLED_JS = ["reagent-catalog.js"];
const CSS_FILES = (await readdir(join(SRC, "css")))
  .filter((name) => name.endsWith(".css"))
  .sort();
const MODEL_SRC = join(SRC, "models", "assets");
const MODEL_OUT = join(WEB, "models");
const LICENSE_SRC = join(ROOT, "licenses");
const LICENSE_OUT = join(WEB, "licenses");
const LICENSE_FILES = ["LICENSE", "NOTICE", "NONCOMMERCIAL.md", "THIRD_PARTY_NOTICES.md", "COPYRIGHT_AUDIT.md", "DISCLAIMER.md"];

const sha = (data) => createHash("sha1").update(data).digest("hex").slice(0, 8);
const sizeKb = (bytes) => (bytes / 1024).toFixed(1);

async function outputSize(path) {
  return (await stat(path)).size;
}

async function buildScripts() {
  await mkdir(JS_OUT, { recursive: true });
  for (const name of STATIC_JS) {
    const outfile = join(JS_OUT, name);
    await build({
      entryPoints: [join(SRC, name)],
      outfile,
      bundle: false,
      minify: true,
      target: ["es2020"],
      legalComments: "none",
      charset: "utf8",
      logLevel: "silent"
    });
    console.log(`${name}: ${sizeKb(await outputSize(outfile))} KB`);
  }

  for (const name of BUNDLED_JS) {
    const outfile = join(JS_OUT, name);
    await build({
      entryPoints: [join(SRC, name)],
      outfile,
      bundle: true,
      format: "iife",
      minify: true,
      target: ["es2020"],
      legalComments: "none",
      charset: "utf8",
      logLevel: "silent"
    });
    console.log(`${name}: ${sizeKb(await outputSize(outfile))} KB (bundle)`);
  }

  const stageOut = join(JS_OUT, "stage3d.bundle.js");
  await build({
    entryPoints: [join(SRC, "stage3d.js")],
    outfile: stageOut,
    bundle: true,
    format: "iife",
    minify: true,
    target: ["es2020"],
    legalComments: "eof",
    banner: { js: "/*! Three.js r160 | MIT License | Copyright 2010-2024 three.js authors | https://threejs.org | See web/licenses/THIRD_PARTY_NOTICES.md */" },
    charset: "utf8",
    logLevel: "silent"
  });
  console.log(`stage3d.bundle.js: ${sizeKb(await outputSize(stageOut))} KB`);
}

async function buildStyles() {
  await mkdir(CSS_OUT, { recursive: true });
  await build({
    entryPoints: CSS_FILES.map((name) => join(SRC, "css", name)),
    outdir: CSS_OUT,
    outbase: join(SRC, "css"),
    bundle: false,
    minify: true,
    loader: { ".css": "css" },
    charset: "utf8",
    logLevel: "silent"
  });

  for (const name of CSS_FILES) {
    const path = join(CSS_OUT, name);
    const raw = await readFile(path);
    console.log(`${name}: ${sizeKb(raw.length)} KB (${sizeKb(gzipSync(raw).length)} KB gzip)`);
  }
}

/** GLB 是运行时资产，不经过 esbuild；单独复制到 web/models 并加入 SW 清单。 */
async function buildModelAssets() {
  await mkdir(MODEL_OUT, { recursive: true });
  const names = (await readdir(MODEL_SRC))
    .filter((name) => name.endsWith(".glb") || name === "manifest.json")
    .sort();
  if (!names.some((name) => name.endsWith(".glb"))) {
    throw new Error("没有找到 GLB；先运行 npm run build:models");
  }
  const files = [];
  for (const name of names) {
    const src = join(MODEL_SRC, name);
    const dst = join(MODEL_OUT, name);
    await copyFile(src, dst);
    const bytes = (await stat(dst)).size;
    files.push({ name, bytes });
    console.log(`models/${name}: ${sizeKb(bytes)} KB`);
  }
  return files;
}

/** 把许可证、第三方声明和免责声明随 Web/PWA/桌面/Android 资源一起分发。 */
async function buildLicenses() {
  await mkdir(LICENSE_OUT, { recursive: true });
  for (const name of LICENSE_FILES) {
    const src = join(LICENSE_SRC, name);
    const dst = join(LICENSE_OUT, name);
    try {
      await copyFile(src, dst);
      console.log(`licenses/${name}: ${sizeKb(await outputSize(dst))} KB`);
    } catch (err) {
      console.warn(`licenses/${name}: skipped (${err.code || err.message})`);
    }
  }
}

/** 给 index.html 里的本地 css/js 加上内容摘要，避免版本号靠手工维护。 */
async function stampIndex() {
  const indexPath = join(WEB, "index.html");
  let html = await readFile(indexPath, "utf8");
  html = html.replace(
    /(<meta name="app-version" content=")[^"]+(")/,
    `$1${VERSION}$2`
  );
  html = html.replace(
    /(<span class="version-pill"[^>]*>v)[^<]+(<\/span>)/,
    `$1${VERSION}$2`
  );

  const hashCache = new Map();
  async function hashFor(url) {
    if (!hashCache.has(url)) {
      const clean = url.split("?")[0].replace(/^\.\//, "");
      hashCache.set(url, sha(await readFile(join(WEB, clean))));
    }
    return hashCache.get(url);
  }

  const refs = new Set();
  const refPattern = /(?:href|src)="(\.\/(?:css|js)\/[^"?]+)(?:\?v=[^"]*)?"/g;
  for (const match of html.matchAll(refPattern)) refs.add(match[1]);

  for (const ref of refs) {
    const hash = await hashFor(ref);
    const escaped = ref.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    html = html.replace(
      new RegExp(`(${escaped})(?:\\?v=[^"']*)?`, "g"),
      `$1?v=${hash}`
    );
  }

  await writeFile(indexPath, html);
  return { html, refs };
}

/** 用 index.html 的实际资源顺序生成缓存清单，防止 SW 与页面脱节。 */
async function writeServiceWorker(index, modelFiles) {
  const template = await readFile(join(SRC, "sw.template.js"), "utf8");
  const localRefs = [];
  for (const match of index.html.matchAll(/(?:href|src)="(\.\/(?:css|js)\/[^"?]+(?:\?v=[^"]*)?)"/g)) {
    if (!localRefs.includes(match[1])) localRefs.push(match[1]);
  }

  const glbFiles = modelFiles.filter((file) => file.name.endsWith(".glb"));
  const modelHashes = [];
  for (const file of glbFiles) {
    modelHashes.push(file.name + ":" + sha(await readFile(join(MODEL_OUT, file.name))));
  }

  const assets = [
    "./index.html",
    "./privacy.html",
    "./manifest.webmanifest",
    ...localRefs,
    ...glbFiles.map((file) => "./models/" + file.name),
    "./icons/icon-192.png",
    "./icons/icon-512.png",
    "./icons/icon-maskable-192.png",
    "./icons/icon-maskable-512.png",
    "./icons/icon-180.png",
    ...LICENSE_FILES.map((name) => "./licenses/" + name)
  ];
  const cacheInput = VERSION + "\n" + sha(Buffer.from(index.html)) + "\n" + assets.join("\n") + "\n" + modelHashes.join("\n");
  const cacheName = `virtual-chemistry-lab-v${VERSION.replace(/\./g, "")}-${sha(cacheInput)}`;
  const sw = template
    .replace("__CACHE__", cacheName)
    .replace("__ASSETS__", assets.map((asset) => `  ${JSON.stringify(asset)}`).join(",\n"));
  await writeFile(join(WEB, "sw.js"), sw);
  return cacheName;
}

await buildScripts();
await buildStyles();
const modelFiles = await buildModelAssets();
await buildLicenses();
const index = await stampIndex();
const cacheName = await writeServiceWorker(index, modelFiles);
console.log(`static assets: ${index.refs.size} fingerprinted`);
console.log(`service worker cache: ${cacheName}`);
console.log(`build complete: ${relative(ROOT, WEB)}/ (v${VERSION})`);
