import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { modelMeta } from './index.js';

const loader = new GLTFLoader();
const cache = new Map();

function canUseGlb() {
  if (typeof document !== 'undefined') {
    const flag = document.querySelector('meta[name="vcl-glb-assets"]');
    if (flag && flag.content === '0') return false;
  }
  if (typeof location === 'undefined') return false;
  return location.protocol === 'http:' || location.protocol === 'https:' || location.protocol === 'file:';
}

function loadFileGlb(url) {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('GET', url, true);
    xhr.responseType = 'arraybuffer';
    xhr.onload = () => {
      if (xhr.status === 0 || (xhr.status >= 200 && xhr.status < 300)) {
        const base = url.slice(0, url.lastIndexOf('/') + 1);
        loader.parse(xhr.response, base, resolve, reject);
      } else {
        reject(new Error('GLB file status ' + xhr.status));
      }
    };
    xhr.onerror = () => reject(new Error('GLB file XHR failed'));
    xhr.send();
  }).then((gltf) => gltf.scene || null).catch(() => null);
}

function resolveAssetUrl(file) {
  const base = (typeof document !== 'undefined' && document.baseURI) ||
    (typeof location !== 'undefined' ? location.href : '');
  try {
    return new URL(file, base).href;
  } catch (e) {
    return file;
  }
}

/** 按器材 kind 加载 GLB。失败时返回 null，调用方继续使用 JS 模型。 */
export function loadAppGlb(kind) {
  if (cache.has(kind)) return cache.get(kind);
  const meta = modelMeta(kind);
  // 离线单文件通过 meta 关闭 GLB；Android/Windows 的 file:// 用 XHR 读取本地资产。
  if (!meta || !meta.glb || !canUseGlb()) {
    const fallback = Promise.resolve(null);
    cache.set(kind, fallback);
    return fallback;
  }

  const url = resolveAssetUrl(meta.glb);
  const promise = (location.protocol === 'file:')
    ? loadFileGlb(url)
    : loader.loadAsync(url).then((gltf) => gltf.scene || null).catch(() => null);
  cache.set(kind, promise);
  return promise;
}

function applyMaterial(mesh, ctx, dynamics) {
  const name = mesh.name || '';
  const matName = mesh.material && mesh.material.name;

  if (name === 'liquid') {
    mesh.material = ctx.mats.waterMat.clone();
    mesh.visible = false;
    dynamics.liquid = mesh;
    return;
  }
  if (name === 'gas') {
    mesh.material = ctx.makeGasMaterial();
    mesh.visible = false;
    dynamics.gas = mesh;
    return;
  }
  if (name === 'lid') {
    mesh.visible = false;
    dynamics.lid = mesh;
    return;
  }
  if (name === 'water') {
    dynamics.water = mesh;
    return;
  }

  if (matName === 'vcl-glass') {
    mesh.material = ctx.mats.glassMat;
    mesh.renderOrder = 4;
  } else if (matName === 'vcl-glass-edge') {
    mesh.material = ctx.mats.glassEdgeMat;
    mesh.renderOrder = 5;
  } else if (matName === 'vcl-glass-shell') {
    mesh.material = ctx.mats.glassShellMat;
    mesh.renderOrder = 7;
  } else if (matName === 'vcl-metal') {
    mesh.material = ctx.mats.metalMat;
  } else if (matName === 'vcl-mark' || matName === 'vcl-cover' ||
             name.indexOf('gasjar-mark-') === 0 || name === 'gasjar-cover') {
    mesh.renderOrder = 6;
  }
}

/**
 * 把 GLB 原始场景复制成可挂到实验台上的实例。
 * 动态部件重新绑定到新实例，液体材质单独 clone，避免多个器材串色。
 */
export function prepareAppGlbScene(raw, kind, ctx) {
  if (!raw) return null;
  const meta = modelMeta(kind);
  if (!meta) return null;

  const group = raw.clone(true);
  group.name = `glb-${kind}`;
  const dynamics = {};
  group.traverse((node) => {
    if (!node.isMesh) return;
    applyMaterial(node, ctx, dynamics);
  });
  Object.assign(group.userData, dynamics);
  if (kind === 'flask') group.userData.liquidSphere = true;

  return {
    group,
    labelY: meta.labelY,
    hitW: meta.hitW,
    hitH: meta.hitH,
    hitD: meta.hitD
  };
}

export function glbAssetPath(kind) {
  const meta = modelMeta(kind);
  return meta ? meta.glb : null;
}
