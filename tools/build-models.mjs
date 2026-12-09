/**
 * 从 src/models/*.model.js 生成独立 GLB 资产。
 *
 * 模型文件仍然是唯一几何来源；这里只负责在 Node 里给它们一套
 * glTF 兼容材质并导出。运行时会把 GLB 材质替换成 stage3d 的共享材质，
 * 以保留玻璃 Fresnel、液体颜色和气体透明度。
 */
import { mkdir, stat, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import * as THREE from 'three';
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js';
import { buildAppModel, modelIds, modelMeta } from '../src/models/index.js';

const ROOT = dirname(dirname(fileURLToPath(import.meta.url)));
const OUT = join(ROOT, 'src', 'models', 'assets');

// GLTFExporter 的 binary 分支依赖浏览器 FileReader；Node 22 只有 Blob/File。
// 这里做一个最小实现，只覆盖 exporter 的 readAsArrayBuffer 用法。
if (typeof globalThis.FileReader === 'undefined') {
  globalThis.FileReader = class {
    readAsArrayBuffer(blob) {
      blob.arrayBuffer().then((buffer) => {
        this.result = buffer;
        if (this.onloadend) this.onloadend();
      });
    }
  };
}

const transparent = { transparent: true, depthWrite: false, side: THREE.DoubleSide };
const mats = {
  glassMat: new THREE.MeshPhysicalMaterial({
    ...transparent, name: 'vcl-glass', color: 0xd7f2ff, metalness: 0, roughness: 0.06,
    thickness: 0.24, ior: 1.46, opacity: 0.16, envMapIntensity: 3.0,
    clearcoat: 1, clearcoatRoughness: 0.03
  }),
  glassEdgeMat: new THREE.MeshPhysicalMaterial({
    ...transparent, name: 'vcl-glass-edge', color: 0xc4e3f2, metalness: 0,
    roughness: 0.06, opacity: 0.55, envMapIntensity: 1.2
  }),
  glassShellMat: new THREE.MeshPhysicalMaterial({
    ...transparent, name: 'vcl-glass-shell', color: 0xc9efff, metalness: 0,
    roughness: 0.05, opacity: 0.42, envMapIntensity: 2.0,
    clearcoat: 1, clearcoatRoughness: 0.03
  }),
  waterMat: new THREE.MeshPhysicalMaterial({
    name: 'vcl-water', color: 0xbfe9f4, roughness: 0.08, metalness: 0,
    transmission: 0.25, transparent: true, opacity: 0.62, envMapIntensity: 1.1,
    depthWrite: false
  }),
  metalMat: new THREE.MeshStandardMaterial({ name: 'vcl-metal', color: 0x9eacb7, metalness: 0.88, roughness: 0.26 }),
  darkMetalMat: new THREE.MeshStandardMaterial({ name: 'vcl-dark-metal', color: 0x38434c, metalness: 0.78, roughness: 0.32 }),
  whiteMat: new THREE.MeshPhysicalMaterial({ name: 'vcl-white', color: 0xf8fbfd, roughness: 0.3, metalness: 0.02, clearcoat: 0.5 }),
  plasticWhite: new THREE.MeshStandardMaterial({ name: 'vcl-plastic-white', color: 0xf2f6f8, roughness: 0.45 }),
  rubberMat: new THREE.MeshStandardMaterial({ name: 'vcl-rubber', color: 0x26323b, roughness: 0.72, metalness: 0.08 }),
  safetyRed: new THREE.MeshStandardMaterial({ name: 'vcl-safety-red', color: 0xc4423f, roughness: 0.4 })
};

function makeGasMaterial() {
  return new THREE.MeshBasicMaterial({
    name: 'vcl-gas', color: 0xa9d3ef, transparent: true, opacity: 0.28,
    depthWrite: false, side: THREE.DoubleSide, blending: THREE.NormalBlending
  });
}

const ctx = { mats, makeGasMaterial };
const rows = [];

await mkdir(OUT, { recursive: true });

for (const id of modelIds) {
  const meta = modelMeta(id);
  const built = buildAppModel(id, ctx);
  if (!built) throw new Error(`missing model: ${id}`);

  // group.userData 里是 Three.js Mesh 引用，不能直接 JSON 序列化；GLB 不依赖它。
  built.group.userData = {};
  built.group.updateMatrixWorld(true);

  const exporter = new GLTFExporter();
  const buffer = await exporter.parseAsync(built.group, {
    binary: true,
    onlyVisible: false,
    includeCustomExtensions: true,
    truncateDrawRange: true
  });
  const path = join(OUT, `${id}.glb`);
  await writeFile(path, Buffer.from(buffer));
  const bytes = (await stat(path)).size;
  rows.push({ id, label: meta.label, file: `models/${id}.glb`, bytes, labelY: meta.labelY, hitW: meta.hitW, hitH: meta.hitH, hitD: meta.hitD });
  console.log(`${id}.glb: ${(bytes / 1024).toFixed(1)} KB`);
}

const manifest = {
  version: 1,
  source: 'src/models/*.model.js',
  generatedAt: new Date().toISOString(),
  models: rows
};
await writeFile(join(OUT, 'manifest.json'), JSON.stringify(manifest, null, 2) + '\n');
console.log(`manifest: ${rows.length} models, ${(rows.reduce((sum, row) => sum + row.bytes, 0) / 1024).toFixed(1)} KB total`);
