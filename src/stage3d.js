import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { CSS2DRenderer, CSS2DObject } from 'three/addons/renderers/CSS2DRenderer.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

/* ============================================================
   实时 3D 实验台
   用 Three.js 渲染台面、玻璃器皿、液面、加热与器材；
   化学状态仍由现有实验引擎驱动。
   ============================================================ */
const host = document.getElementById('stage3d');

/* Pick the best backend this device can actually sustain. WebGL2 is preferred;
   WebGL1 is kept as a conservative fallback, and the existing 2D bench remains
   available when a GPU context cannot be created at all. */
function detectStageProfile() {
  const media = q => !!(window.matchMedia && window.matchMedia(q).matches);
  const coarse = media('(pointer: coarse)');
  const reduced = media('(prefers-reduced-motion: reduce)');
  const dpr = window.devicePixelRatio || 1;
  const cores = navigator.hardwareConcurrency || 4;
  const memory = navigator.deviceMemory || 4;
  const mobile = coarse || window.innerWidth < 760;
  let backend = '2d';
  let gl2 = false;
  try {
    const probe = document.createElement('canvas');
    const ctx2 = probe.getContext('webgl2', { antialias: false, alpha: true, powerPreference: 'high-performance' });
    if (ctx2) {
      gl2 = true;
      backend = 'webgl2';
      const lose = ctx2.getExtension('WEBGL_lose_context');
      if (lose) lose.loseContext();
    } else {
      const ctx1 = probe.getContext('webgl') || probe.getContext('experimental-webgl');
      if (ctx1) {
        backend = 'webgl1';
        const lose = ctx1.getExtension('WEBGL_lose_context');
        if (lose) lose.loseContext();
      }
    }
  } catch (err) {
    backend = '2d';
  }
  let tier = 'compat';
  if (backend === 'webgl2') {
    tier = (!reduced && !mobile && cores >= 8 && memory >= 8 && dpr >= 1.5) ? 'ultra' : 'balanced';
  } else if (backend === 'webgl1') {
    tier = 'compat';
  }
  // QA escape hatch: ?render=2d|compat|balanced|ultra forces a backend/tier.
  const forced = new URLSearchParams(window.location.search).get('render');
  if (forced === '2d') {
    backend = '2d';
    tier = 'compat';
  } else if (backend !== '2d' && ['compat', 'balanced', 'ultra'].includes(forced)) {
    backend = 'webgl2';
    tier = forced;
  }
  const quality = tier === 'ultra'
    ? { antialias: true, pixelRatio: 2, shadows: true, shadowMap: 2048, bubbles: 28, steam: 44, solidBits: 18, gasMotes: 34, environment: true, segments: 64 }
    : tier === 'balanced'
      ? { antialias: true, pixelRatio: 1.65, shadows: true, shadowMap: 1024, bubbles: 18, steam: 30, solidBits: 12, gasMotes: 22, environment: true, segments: 48 }
      : { antialias: false, pixelRatio: 1, shadows: false, shadowMap: 512, bubbles: 10, steam: 18, solidBits: 8, gasMotes: 12, environment: false, segments: 32 };
  return { backend, tier, quality, mobile, reduced, dpr, cores, memory };
}

function mountStageBadge(profile) {
  const desk = document.getElementById('desk') || host;
  if (!desk) return;
  const old = document.getElementById('stage3dEngineBadge');
  if (old) old.remove();
  const badge = document.createElement('div');
  badge.id = 'stage3dEngineBadge';
  badge.className = 'stage3d-engine-badge';
  const names = { ultra: '高画质', balanced: '均衡', compat: '兼容' };
  const backends = { webgl2: 'WebGL2', webgl1: 'WebGL1', '2d': 'Canvas 2D' };
  badge.dataset.backend = profile.backend;
  badge.title = '根据显卡能力、屏幕像素比和设备性能自动选择；可在控制台查看 __stage3dEngineProfile';
  badge.innerHTML = '<i></i><span>' + (profile.backend === '2d' ? '2D · Canvas 兼容' : '3D · ' + backends[profile.backend] + ' · ' + names[profile.tier]) + '</span>';
  (profile.backend === '2d' ? desk : host).appendChild(badge);
  window.__stage3dEngineProfile = profile;
}

const stageProfile = detectStageProfile();
if (host) {
  if (stageProfile.backend === '2d') {
    document.body.classList.add('stage3d-fallback');
    mountStageBadge(stageProfile);
  } else {
    try {
      initStage(stageProfile);
      mountStageBadge(stageProfile);
    } catch (err) {
      console.warn('3D stage unavailable, keeping the 2D bench:', err);
      host.querySelectorAll('canvas, .stage3d-labels').forEach(el => el.remove());
      document.body.classList.add('stage3d-fallback');
      mountStageBadge({ ...stageProfile, backend: '2d', tier: 'compat' });
    }
  }
}

function initStage(profile) {
  const lab = window.__lab;
  if (!lab) return;
  const Q = profile.quality;
  const CLEAN_BENCH = true;
  const state = lab.state;

  const BENCH_W = 10.8;
  const BENCH_D = 6.2;
  const TOP_Y = 0.24;
  const mapX = p => (p / 100 - 0.5) * BENCH_W;
  const mapZ = p => (p / 100 - 0.5) * BENCH_D;
  const pctX = x => (x / BENCH_W + 0.5) * 100;
  const pctZ = z => (z / BENCH_D + 0.5) * 100;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  /* ---------- renderer ---------- */
  const renderer = new THREE.WebGLRenderer({
    antialias: Q.antialias,
    alpha: true,
    preserveDrawingBuffer: true,
    powerPreference: profile.backend === 'webgl2' ? 'high-performance' : 'default'
  });
  renderer.setPixelRatio(Math.min(Q.pixelRatio, window.devicePixelRatio || 1));
  renderer.shadowMap.enabled = Q.shadows;
  renderer.shadowMap.type = Q.shadows ? THREE.PCFSoftShadowMap : THREE.BasicShadowMap;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.92;
  renderer.domElement.style.touchAction = 'none';
  renderer.domElement.style.position = 'absolute';
  renderer.domElement.style.inset = '0';
  renderer.domElement.style.zIndex = '2';
  host.appendChild(renderer.domElement);

  const labelRenderer = new CSS2DRenderer();
  labelRenderer.domElement.className = 'stage3d-labels';
  labelRenderer.domElement.style.position = 'absolute';
  labelRenderer.domElement.style.top = '0';
  labelRenderer.domElement.style.left = '0';
  labelRenderer.domElement.style.zIndex = '4';
  labelRenderer.domElement.style.pointerEvents = 'none';
  host.appendChild(labelRenderer.domElement);

  const scene = new THREE.Scene();
  const bgCanvas = document.createElement('canvas');
  bgCanvas.width = 16; bgCanvas.height = 256;
  const bgCtx = bgCanvas.getContext('2d');
  const bgGrad = bgCtx.createLinearGradient(0, 0, 0, 256);
  bgGrad.addColorStop(0, '#08121b');
  bgGrad.addColorStop(0.45, '#12212c');
  bgGrad.addColorStop(1, '#1d2e3a');
  bgCtx.fillStyle = bgGrad; bgCtx.fillRect(0, 0, 16, 256);
  const bgTex = new THREE.CanvasTexture(bgCanvas);
  bgTex.colorSpace = THREE.SRGBColorSpace;
  scene.background = bgTex;
  scene.fog = new THREE.Fog(0x0d1922, 20, 44);
  const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 120);
  camera.position.set(5.6, 5.1, 10.6);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.target.set(0, 0.48, 0);
  controls.enableDamping = true;
  controls.dampingFactor = 0.07;
  controls.enablePan = false;
  controls.minDistance = 7.6;
  controls.maxDistance = 19;
  controls.minPolarAngle = 0.38;
  controls.maxPolarAngle = 1.42;
  controls.rotateSpeed = 0.55;
  controls.zoomSpeed = 0.7;

  /* ---------- environment / lights ---------- */
  if (Q.environment) {
    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  }

  scene.add(new THREE.HemisphereLight(0xffffff, 0x8da4b4, 1.15));

  const key = new THREE.DirectionalLight(0xfff7ee, 2.15);
  key.position.set(-5.5, 9.5, 6.5);
  key.castShadow = Q.shadows;
  key.shadow.mapSize.set(Q.shadowMap, Q.shadowMap);
  key.shadow.camera.left = -10;
  key.shadow.camera.right = 10;
  key.shadow.camera.top = 9;
  key.shadow.camera.bottom = -8;
  key.shadow.camera.near = 1;
  key.shadow.camera.far = 30;
  key.shadow.bias = -0.0004;
  key.shadow.normalBias = 0.035;
  scene.add(key);

  const fill = new THREE.DirectionalLight(0xdcecff, 1.15);
  fill.position.set(8, 5, -5);
  scene.add(fill);

  const rim = new THREE.PointLight(0x7dc4ff, 16, 10, 2);
  rim.position.set(-6, 3.2, -5.2);
  scene.add(rim);

  const warm = new THREE.PointLight(0xffd6a0, 8, 7, 2);
  warm.position.set(4, 4.2, 2.2);
  scene.add(warm);

  /* ---------- materials ---------- */
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0xd7f2ff, metalness: 0, roughness: 0.06,
    transmission: 0, thickness: 0.24, ior: 1.46,
    transparent: true, opacity: 0.16, envMapIntensity: 3.0,
    side: THREE.DoubleSide, depthWrite: false,
    clearcoat: 1, clearcoatRoughness: 0.03
  });
  const glassEdgeMat = new THREE.MeshPhysicalMaterial({
    color: 0xc4e3f2, metalness: 0, roughness: 0.06,
    transparent: true, opacity: 0.55, envMapIntensity: 1.2,
    side: THREE.DoubleSide, depthWrite: false
  });

  const lampGlassMat = new THREE.MeshPhysicalMaterial({
    color: 0xf7d9a6, metalness: 0, roughness: 0.07,
    transparent: true, opacity: 0.4, envMapIntensity: 2.2,
    side: THREE.DoubleSide, depthWrite: false,
    clearcoat: 1, clearcoatRoughness: 0.03
  });

  // Fresnel silhouette: gives clear glass a visible body without turning it milky.
  const glassShellMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide,
    uniforms: {
      uColor: { value: new THREE.Color(0xc9efff) },
      uPower: { value: 2.2 },
      uIntensity: { value: 0.58 }
    },
    vertexShader: [
      'varying vec3 vN; varying vec3 vV;',
      'void main(){',
      '  vec4 mv = modelViewMatrix * vec4(position, 1.0);',
      '  vN = normalize(normalMatrix * normal);',
      '  vV = normalize(-mv.xyz);',
      '  gl_Position = projectionMatrix * mv;',
      '}'
    ].join('\n'),
    fragmentShader: [
      'uniform vec3 uColor; uniform float uPower; uniform float uIntensity;',
      'varying vec3 vN; varying vec3 vV;',
      'void main(){',
      '  float f = pow(1.0 - abs(dot(normalize(vN), normalize(vV))), uPower);',
      '  gl_FragColor = vec4(uColor, f * uIntensity + 0.028);',
      '}'
    ].join('\n')
  });
  const beakerGlassMat = new THREE.MeshPhysicalMaterial({
    color: 0xdff5ff, metalness: 0, roughness: 0.055,
    transmission: 0, thickness: 0.18, ior: 1.5,
    transparent: true, opacity: 0.22, envMapIntensity: 3.2,
    side: THREE.DoubleSide, depthWrite: false,
    clearcoat: 1, clearcoatRoughness: 0.03
  });
  const metalMat = new THREE.MeshStandardMaterial({ color: 0x9eacb7, metalness: 0.88, roughness: 0.26 });
  const darkMetalMat = new THREE.MeshStandardMaterial({ color: 0x38434c, metalness: 0.78, roughness: 0.32 });
  const whiteMat = new THREE.MeshPhysicalMaterial({ color: 0xf8fbfd, roughness: 0.3, metalness: 0.02, clearcoat: 0.5, clearcoatRoughness: 0.3 });
  const cabinetMat = new THREE.MeshPhysicalMaterial({ color: 0xe4edf3, roughness: 0.38, metalness: 0.02, clearcoat: 0.25 });
  const rubberMat = new THREE.MeshStandardMaterial({ color: 0x26323b, roughness: 0.72, metalness: 0.08 });
  const hitMat = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false });
  const flameMat = new THREE.MeshBasicMaterial({ color: 0xffb24d, transparent: true, opacity: 0.92, depthWrite: false });
  const flameCoreMat = new THREE.MeshBasicMaterial({ color: 0x8ed8ff, transparent: true, opacity: 0.95, depthWrite: false });
  const waterMat = new THREE.MeshPhysicalMaterial({
    color: 0xbfe9f4, roughness: 0.08, metalness: 0,
    transmission: 0.25, transparent: true, opacity: 0.62,
    envMapIntensity: 1.1, depthWrite: false
  });

  const GAS_TINTS = {
    CO2: 0x4f93bf, O2: 0x5a9fc9, H2: 0x4f91b2, N2: 0x6197bb,
    CL2: 0x9fa437, HCL: 0x8da8b7, NH3: 0x69a895, SO2: 0xa39c65,
    H2S: 0x8d9b67, NO2: 0xa96843, CO: 0x819ba9, CH4: 0x86a9a3
  };
  function gasTint(id) {
    return GAS_TINTS[String(id || '').toUpperCase()] || 0xcfe6f7;
  }

  // A translucent, depth-tinted liquid body. The shader keeps the liquid
  // readable through glass while adding a colder deep layer and a soft
  // Fresnel rim, which reads much closer to a real aqueous solution.
  function makeLiquidMaterial() {
    return new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, side: THREE.DoubleSide,
      uniforms: {
        uColor: { value: new THREE.Color(0x2fc3dd) },
        uDeep: { value: new THREE.Color(0x0a4b5c) },
        uOpacity: { value: 0.72 },
        uTime: { value: 0 }
      },
      vertexShader: [
        'varying vec2 vUv; varying vec3 vWorld; varying vec3 vNormalW;',
        'void main(){',
        '  vUv = uv;',
        '  vec4 wp = modelMatrix * vec4(position, 1.0);',
        '  vWorld = wp.xyz;',
        '  vNormalW = normalize(mat3(modelMatrix) * normal);',
        '  gl_Position = projectionMatrix * viewMatrix * wp;',
        '}'
      ].join('\n'),
      fragmentShader: [
        'uniform vec3 uColor; uniform vec3 uDeep; uniform float uOpacity; uniform float uTime;',
        'varying vec2 vUv; varying vec3 vWorld; varying vec3 vNormalW;',
        'void main(){',
        '  float depth = clamp(1.0 - vUv.y, 0.0, 1.0);',
        '  vec3 col = mix(uColor, uDeep, depth * 0.78);',
        '  vec3 V = normalize(cameraPosition - vWorld);',
        '  float fres = pow(1.0 - max(dot(normalize(vNormalW), V), 0.0), 2.0);',
        '  col = mix(col, vec3(0.82, 0.96, 1.0), fres * 0.26);',
        '  float band = 0.5 + 0.5 * sin(vUv.y * 30.0 - uTime * 1.15 + vUv.x * 6.283);',
        '  col += vec3(0.018, 0.045, 0.052) * band;',
        '  float alpha = uOpacity * (0.72 + fres * 0.24 + band * 0.035);',
        '  gl_FragColor = vec4(col, alpha);',
        '}'
      ].join('\n')
    });
  }

  // Rippled top surface. The disc is deliberately separate from the liquid
  // body so the meniscus and the highlight can be animated independently.
  function makeSurfaceMaterial() {
    return new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, side: THREE.DoubleSide,
      uniforms: {
        uColor: { value: new THREE.Color(0xd8fbff) },
        uOpacity: { value: 0.9 },
        uTime: { value: 0 },
        uPhase: { value: Math.random() * 6.28 }
      },
      vertexShader: [
        'varying vec2 vUv; varying vec3 vWorld;',
        'void main(){',
        '  vUv = uv;',
        '  vec4 wp = modelMatrix * vec4(position, 1.0);',
        '  vWorld = wp.xyz;',
        '  gl_Position = projectionMatrix * viewMatrix * wp;',
        '}'
      ].join('\n'),
      fragmentShader: [
        'uniform vec3 uColor; uniform float uOpacity; uniform float uTime; uniform float uPhase;',
        'varying vec2 vUv; varying vec3 vWorld;',
        'void main(){',
        '  float r = length(vUv - 0.5) * 2.0;',
        '  float edge = 1.0 - smoothstep(0.72, 1.0, r);',
        '  float ripple = 0.5 + 0.5 * sin(r * 26.0 - uTime * 2.2 + uPhase);',
        '  float sheen = pow(1.0 - r, 1.7);',
        '  vec3 col = mix(uColor, vec3(1.0), 0.32 + ripple * 0.16 + sheen * 0.18);',
        '  float alpha = uOpacity * edge * (0.70 + ripple * 0.12 + sheen * 0.14);',
        '  gl_FragColor = vec4(col, alpha);',
        '}'
      ].join('\n')
    });
  }

  // Volumetric-looking gas cloud for the headspace of a beaker or gas jar.
  function makeGasMaterial() {
    return new THREE.MeshBasicMaterial({
      color: 0xa9d3ef,
      transparent: true,
      opacity: 0.28,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.NormalBlending
    });
  }

  /* ---------- helpers ---------- */
  function lathe(points, seg = 64) {
    const geo = new THREE.LatheGeometry(points.map(p => new THREE.Vector2(p[0], p[1])), seg);
    return new THREE.Mesh(geo, glassMat);
  }
  function cyl(rt, rb, h, seg = 48, mat = glassMat) {
    return new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg, 1, false), mat);
  }
  function openCyl(rt, rb, h, seg = 64, mat = glassMat) {
    return new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg, 1, true), mat);
  }
  function torus(r, tube, mat = glassEdgeMat, seg = 64) {
    return new THREE.Mesh(new THREE.TorusGeometry(r, tube, 8, seg), mat);
  }
  function box(w, h, d, mat = whiteMat, r = 0.06) {
    return new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 3, r), mat);
  }
  let flameSpriteTex = null;
  function flameSpriteTexture() {
    if (flameSpriteTex) return flameSpriteTex;
    const c = document.createElement('canvas');
    c.width = 96; c.height = 144;
    const x = c.getContext('2d');
    x.clearRect(0, 0, 96, 144);
    x.shadowColor = 'rgba(255,104,16,.8)';
    x.shadowBlur = 12;
    const outer = x.createLinearGradient(0, 122, 0, 8);
    outer.addColorStop(0, 'rgba(255,72,10,1)');
    outer.addColorStop(0.5, 'rgba(255,132,18,1)');
    outer.addColorStop(1, 'rgba(255,196,58,1)');
    x.fillStyle = outer;
    x.beginPath();
    x.moveTo(48, 8);
    x.bezierCurveTo(62, 36, 82, 60, 70, 96);
    x.bezierCurveTo(62, 126, 34, 126, 26, 96);
    x.bezierCurveTo(14, 60, 34, 36, 48, 8);
    x.closePath();
    x.fill();
    x.shadowBlur = 0;
    const inner = x.createLinearGradient(0, 112, 0, 32);
    inner.addColorStop(0, 'rgba(255,220,92,1)');
    inner.addColorStop(0.65, 'rgba(255,238,160,1)');
    inner.addColorStop(1, 'rgba(255,248,210,1)');
    x.fillStyle = inner;
    x.beginPath();
    x.moveTo(48, 34);
    x.bezierCurveTo(58, 54, 67, 76, 58, 96);
    x.bezierCurveTo(54, 112, 42, 112, 38, 96);
    x.bezierCurveTo(29, 76, 38, 54, 48, 34);
    x.closePath();
    x.fill();
    const core = x.createRadialGradient(48, 101, 2, 48, 101, 22);
    core.addColorStop(0, 'rgba(176,242,255,.95)');
    core.addColorStop(0.6, 'rgba(80,198,255,.55)');
    core.addColorStop(1, 'rgba(50,150,255,0)');
    x.fillStyle = core;
    x.beginPath();
    x.ellipse(48, 101, 18, 22, 0, 0, Math.PI * 2);
    x.fill();
    flameSpriteTex = new THREE.CanvasTexture(c);
    return flameSpriteTex;
  }
  function flameSprite(sx = 0.3, sy = 0.46) {
    const mat = new THREE.SpriteMaterial({
      map: flameSpriteTexture(), transparent: true, depthWrite: false, toneMapped: false
    });
    const sp = new THREE.Sprite(mat);
    sp.scale.set(sx, sy, 1);
    sp.userData.baseSX = sx; sp.userData.baseSY = sy;
    return sp;
  }
  function mesh(geo, mat, x, y, z) {
    const m = new THREE.Mesh(geo, mat);
    if (x !== undefined) m.position.set(x, y || 0, z || 0);
    m.castShadow = true;
    m.receiveShadow = true;
    return m;
  }
  function addLabel(parent, text, y, cls) {
    const el = document.createElement('div');
    el.className = 'stage3d-label' + (cls ? ' ' + cls : '');
    el.innerHTML = text;
    const obj = new CSS2DObject(el);
    obj.position.set(0, y, 0);
    parent.add(obj);
    return { el, obj };
  }
  function shadowBlob(parent, r = 0.65, opacity = 0.18) {
    const c = document.createElement('canvas');
    c.width = c.height = 128;
    const g = c.getContext('2d');
    const grd = g.createRadialGradient(64, 64, 4, 64, 64, 64);
    grd.addColorStop(0, 'rgba(20,45,60,' + opacity + ')');
    grd.addColorStop(0.55, 'rgba(20,45,60,' + (opacity * 0.55) + ')');
    grd.addColorStop(1, 'rgba(20,45,60,0)');
    g.fillStyle = grd;
    g.fillRect(0, 0, 128, 128);
    const tex = new THREE.CanvasTexture(c);
    const m = new THREE.Mesh(new THREE.PlaneGeometry(r * 2, r * 2), new THREE.MeshBasicMaterial({
      map: tex, transparent: true, depthWrite: false, opacity: 1
    }));
    m.rotation.x = -Math.PI / 2;
    m.position.y = 0.007;
    parent.add(m);
    return m;
  }
  function gridTexture() {
    const c = document.createElement('canvas');
    c.width = c.height = 512;
    const g = c.getContext('2d');
    g.clearRect(0, 0, 512, 512);
    g.strokeStyle = 'rgba(95,145,175,.24)';
    g.lineWidth = 1;
    for (let i = 0; i <= 8; i++) {
      const p = i * 64 + 0.5;
      g.beginPath(); g.moveTo(p, 0); g.lineTo(p, 512); g.stroke();
      g.beginPath(); g.moveTo(0, p); g.lineTo(512, p); g.stroke();
    }
    g.strokeStyle = 'rgba(95,145,175,.10)';
    g.lineWidth = 1;
    for (let i = 0; i <= 32; i++) {
      const p = i * 16 + 0.5;
      g.beginPath(); g.moveTo(p, 0); g.lineTo(p, 512); g.stroke();
    }
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(3.2, 2.0);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }
  function steamTexture() {
    const c = document.createElement('canvas');
    c.width = c.height = 128;
    const g = c.getContext('2d');
    const grd = g.createRadialGradient(64, 64, 2, 64, 64, 62);
    grd.addColorStop(0, 'rgba(255,255,255,.9)');
    grd.addColorStop(0.35, 'rgba(255,255,255,.55)');
    grd.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = grd;
    g.fillRect(0, 0, 128, 128);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }

  // Small canvas plates are used for instrument labels, warning decals and
  // digital readouts. Keeping them textured avoids relying on external assets.
  function plateTexture(text, opts) {
    opts = opts || {};
    const c = document.createElement('canvas');
    c.width = 512; c.height = 128;
    const g = c.getContext('2d');
    g.fillStyle = opts.bg || '#12232d';
    g.fillRect(0, 0, c.width, c.height);
    if (opts.border !== false) {
      g.strokeStyle = opts.borderColor || 'rgba(120,205,235,.55)';
      g.lineWidth = 5;
      g.strokeRect(4, 4, c.width - 8, c.height - 8);
    }
    g.fillStyle = opts.fg || '#c9efff';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.font = (opts.weight || '600') + ' ' + (opts.size || 42) + 'px "Microsoft YaHei", "Segoe UI", sans-serif';
    g.fillText(text, c.width / 2, c.height / 2 + 2);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    return tex;
  }
  function plate(text, w, h, opts) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({
      map: plateTexture(text, opts), transparent: true, toneMapped: false
    }));
    return m;
  }
  function rodBetween(a, b, r, mat, seg) {
    const dir = b.clone().sub(a);
    const len = dir.length();
    const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, len, seg || 16), mat);
    m.position.copy(a).add(b).multiplyScalar(0.5);
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
    m.castShadow = true; m.receiveShadow = true;
    return m;
  }
  function pipeCurve(points, radius, mat) {
    const curve = new THREE.CatmullRomCurve3(points);
    const m = new THREE.Mesh(new THREE.TubeGeometry(curve, 32, radius, 10, false), mat);
    m.castShadow = true; m.receiveShadow = true;
    return m;
  }

  /* ---------- lab room / bench ---------- */
  const room = new THREE.Group();
  scene.add(room);

  const floor = new THREE.Mesh(new THREE.PlaneGeometry(42, 30), new THREE.MeshStandardMaterial({ color: 0x0b151d, roughness: 0.54, metalness: 0.08 }));
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(0, -3.35, -2);
  floor.receiveShadow = true;
  room.add(floor);

  const backWall = new THREE.Mesh(new THREE.PlaneGeometry(38, 18), new THREE.MeshStandardMaterial({ color: 0x0b151d, roughness: 0.9 }));
  backWall.position.set(0, 4.2, -11);
  room.add(backWall);

  const backCounter = box(15, 1.15, 2.3, new THREE.MeshStandardMaterial({ color: 0x16232d, roughness: 0.42, metalness: 0.1 }), 0.16);
  backCounter.position.set(-3.6, -0.4, -8.3);
  room.add(backCounter);
  const backTop = box(15.3, 0.18, 2.55, new THREE.MeshStandardMaterial({ color: 0x30414d, roughness: 0.3, metalness: 0.25 }), 0.08);
  backTop.position.set(-3.6, 0.27, -8.3);
  room.add(backTop);

  const backCab = box(7.2, 3.0, 1.8, new THREE.MeshStandardMaterial({ color: 0x101b24, roughness: 0.45, metalness: 0.05 }), 0.12);
  backCab.position.set(7.4, -1.4, -8.8);
  room.add(backCab);
  for (let i = 0; i < 3; i++) {
    const strip = new THREE.Mesh(new THREE.BoxGeometry(6.6, 0.045, 0.035), new THREE.MeshBasicMaterial({ color: 0x1a9dff, toneMapped: false }));
    strip.position.set(7.4, -0.9 - i * 0.58, -7.87);
    room.add(strip);
  }

  // distant lab monitors, kept dim so they read as background depth
  const screenMat = new THREE.MeshBasicMaterial({ color: 0x0a3044, toneMapped: false });
  const frameMat = new THREE.MeshStandardMaterial({ color: 0x121e27, roughness: 0.5, metalness: 0.2 });
  for (let i = 0; i < 3; i++) {
    const frame = box(1.88, 1.22, 0.07, frameMat, 0.04);
    frame.position.set(-9.5 + i * 3.2, 2.0, -10.24);
    room.add(frame);
    const screen = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 1.05), screenMat);
    screen.position.set(-9.5 + i * 3.2, 2.0, -10.19);
    room.add(screen);
    const led = new THREE.Mesh(new THREE.BoxGeometry(1.66, 0.018, 0.02), new THREE.MeshBasicMaterial({ color: 0x176b93, toneMapped: false }));
    led.position.set(-9.5 + i * 3.2, 1.43, -10.18);
    room.add(led);
  }

  const bench = new THREE.Group();
  scene.add(bench);

  const cab = box(BENCH_W + 0.3, 3.25, BENCH_D + 0.2, new THREE.MeshStandardMaterial({ color: 0x435866, roughness: 0.34, metalness: 0.22 }), 0.2);
  cab.position.y = -1.72;
  cab.castShadow = true;
  cab.receiveShadow = true;
  bench.add(cab);

  const top = box(BENCH_W + 0.8, 0.46, BENCH_D + 0.55, new THREE.MeshPhysicalMaterial({ color: 0x61798a, roughness: 0.24, metalness: 0.18, clearcoat: 0.9, clearcoatRoughness: 0.14 }), 0.16);
  top.position.y = 0.01;
  top.castShadow = true;
  top.receiveShadow = true;
  bench.add(top);

  const topEdge = box(BENCH_W + 0.86, 0.055, BENCH_D + 0.6, new THREE.MeshPhysicalMaterial({ color: 0xa6becd, roughness: 0.16, metalness: 0.2, clearcoat: 0.9 }), 0.06);
  topEdge.position.y = 0.245;
  topEdge.receiveShadow = true;
  bench.add(topEdge);

  const grid = new THREE.Mesh(
    new THREE.PlaneGeometry(BENCH_W + 0.2, BENCH_D + 0.1),
    new THREE.MeshBasicMaterial({ map: gridTexture(), transparent: true, opacity: 0.42, depthWrite: false })
  );
  grid.rotation.x = -Math.PI / 2;
  grid.position.y = TOP_Y + 0.002;
  bench.add(grid);

  // glowing work-zone ring around the bench
  const ringMat = new THREE.MeshBasicMaterial({ color: 0x1aa7ff, transparent: true, opacity: 0.72, toneMapped: false, depthWrite: false });
  const workRing = new THREE.Mesh(new THREE.TorusGeometry(3.0, 0.036, 10, 140), ringMat);
  workRing.rotation.x = -Math.PI / 2;
  workRing.scale.set(1, 0.56, 1);
  workRing.position.set(0, TOP_Y + 0.012, 0.15);
  bench.add(workRing);
  const workRingOuter = new THREE.Mesh(new THREE.TorusGeometry(3.14, 0.024, 10, 140), ringMat.clone());
  workRingOuter.material.opacity = 0.32;
  workRingOuter.rotation.x = -Math.PI / 2;
  workRingOuter.scale.set(1, 0.56, 1);
  workRingOuter.position.copy(workRing.position);
  bench.add(workRingOuter);
  const workGlow = new THREE.PointLight(0x28b8ff, 1.3, 4.5, 2);
  workGlow.position.set(0, 0.12, 0.4);
  bench.add(workGlow);

  // front + side LED
  const ledMat = new THREE.MeshBasicMaterial({ color: 0x159bff, toneMapped: false });
  const ledFront = new THREE.Mesh(new THREE.BoxGeometry(BENCH_W - 0.5, 0.045, 0.035), ledMat);
  ledFront.position.set(0, -0.62, BENCH_D / 2 + 0.24);
  bench.add(ledFront);
  const ledL = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.045, BENCH_D - 0.55), ledMat);
  ledL.position.set(-BENCH_W / 2 + 0.24, -0.62, 0);
  bench.add(ledL);
  const ledR = ledL.clone();
  ledR.position.x = BENCH_W / 2 - 0.24;
  bench.add(ledR);

  const ledLight = new THREE.PointLight(0x1a9dff, 3.2, 5, 2);
  ledLight.position.set(0, -0.4, BENCH_D / 2 + 0.6);
  bench.add(ledLight);

  // drawer seams / handles
  for (let i = 0; i < 2; i++) {
    const seam = new THREE.Mesh(new THREE.BoxGeometry(BENCH_W * 0.34, 0.012, 0.02), new THREE.MeshBasicMaterial({ color: 0xa9bcc8, transparent: true, opacity: 0.55 }));
    seam.position.set(BENCH_W * 0.27, -0.95 - i * 0.95, BENCH_D / 2 + 0.13);
    bench.add(seam);
    const handle = box(BENCH_W * 0.1, 0.045, 0.05, metalMat, 0.02);
    handle.position.set(BENCH_W * 0.27, -0.82 - i * 0.95, BENCH_D / 2 + 0.19);
    bench.add(handle);
  }

  // sink
  const sink = new THREE.Group();
  sink.position.set(3.85, TOP_Y + 0.02, -2.15);
  const sinkOuter = box(2.65, 0.12, 1.82, metalMat, 0.07);
  sinkOuter.position.y = 0.03;
  sink.add(sinkOuter);
  const sinkInner = box(2.3, 0.06, 1.48, new THREE.MeshStandardMaterial({ color: 0x8fa6b5, roughness: 0.25, metalness: 0.7 }), 0.04);
  sinkInner.position.y = 0.075;
  sink.add(sinkInner);
  const sinkWater = new THREE.Mesh(new THREE.PlaneGeometry(2.1, 1.3), new THREE.MeshPhysicalMaterial({ color: 0x9ed7e3, transparent: true, opacity: 0.42, roughness: 0.08, metalness: 0 }));
  sinkWater.rotation.x = -Math.PI / 2;
  sinkWater.position.y = 0.11;
  sink.add(sinkWater);
  const tap = new THREE.Group();
  const tapBase = cyl(0.07, 0.09, 0.1, 24, metalMat); tapBase.position.y = 0.1;
  const tapStem = cyl(0.028, 0.036, 0.5, 20, metalMat); tapStem.position.set(-0.95, 0.32, -0.5);
  const tapArm = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.34, 16), metalMat);
  tapArm.rotation.z = Math.PI / 2; tapArm.position.set(-0.81, 0.57, -0.5);
  tap.add(tapBase, tapStem, tapArm);
  sink.add(tap);
  bench.add(sink);
  sink.visible = !CLEAN_BENCH;

  // decorative reagent bottles at the back of the bench
  const bottleColors = [0xd4a24a, 0x6aa9c9, 0x7fae86, 0xc77a62, 0x9a86c4];
  if (!CLEAN_BENCH) for (let i = 0; i < bottleColors.length; i++) {
    const bg = new THREE.Group();
    const bodyH = 0.58 + (i % 3) * 0.06;
    const body = cyl(0.17, 0.2, bodyH, 28, glassMat);
    body.position.y = 0.08 + bodyH / 2; body.renderOrder = 4;
    bg.add(body);
    const liq = cyl(0.15, 0.18, bodyH * 0.62, 24, new THREE.MeshPhysicalMaterial({
      color: bottleColors[i], roughness: 0.1, transparent: true, opacity: 0.72,
      depthWrite: false, envMapIntensity: 1.1
    }));
    liq.position.y = 0.1 + bodyH * 0.31; liq.renderOrder = 6;
    bg.add(liq);
    const shoulder = cyl(0.1, 0.17, 0.12, 24, glassMat);
    shoulder.position.y = 0.08 + bodyH + 0.06; bg.add(shoulder);
    const neck = cyl(0.075, 0.08, 0.16, 20, glassMat);
    neck.position.y = 0.08 + bodyH + 0.19; bg.add(neck);
    const cap = cyl(0.1, 0.1, 0.1, 20, new THREE.MeshStandardMaterial({ color: 0x26333c, roughness: 0.5, metalness: 0.25 }));
    cap.position.y = 0.08 + bodyH + 0.31; bg.add(cap);
    const label = box(0.24, 0.2, 0.012, new THREE.MeshStandardMaterial({ color: 0xeef3f5, roughness: 0.7 }), 0.01);
    label.position.set(0, 0.12 + bodyH * 0.55, 0.19); bg.add(label);
    bg.position.set(-4.45 + i * 0.62, TOP_Y, -2.35 - (i % 2) * 0.12);
    bg.rotation.y = (i % 2 ? -0.2 : 0.15);
    bench.add(bg);
  }

  /* ---------- extended lab dressing ----------
     A fuller lab around the original bench: suspended light bars, wall
     services, a glass reagent cabinet, a distillation station and a
     titration stand. These are scene props, kept outside the reaction model. */
  const dressing = new THREE.Group();
  room.add(dressing);

  const safetyRed = new THREE.MeshPhysicalMaterial({ color: 0xb7372e, roughness: 0.34, metalness: 0.22, clearcoat: 0.55 });
  const plasticBlue = new THREE.MeshPhysicalMaterial({ color: 0x3b91b5, roughness: 0.3, metalness: 0.05, clearcoat: 0.5 });
  const plasticWhite = new THREE.MeshPhysicalMaterial({ color: 0xe8f0f3, roughness: 0.42, metalness: 0.02, clearcoat: 0.3 });

  if (!CLEAN_BENCH) {
  const safetyYellow = new THREE.MeshStandardMaterial({ color: 0xd5a32d, roughness: 0.52, metalness: 0.12 });
  const cabinetDark = new THREE.MeshStandardMaterial({ color: 0x1a2933, roughness: 0.38, metalness: 0.38 });
  const pipeMat = new THREE.MeshStandardMaterial({ color: 0x5b7784, roughness: 0.3, metalness: 0.72 });
  const copperMat = new THREE.MeshStandardMaterial({ color: 0xa46b44, roughness: 0.3, metalness: 0.78 });
  const ledCyan = new THREE.MeshBasicMaterial({ color: 0x64d8ff, toneMapped: false });
  const ledWarm = new THREE.MeshBasicMaterial({ color: 0xffe2b0, toneMapped: false });

  // dark ceiling and suspended linear lamps
  const ceiling = new THREE.Mesh(new THREE.PlaneGeometry(38, 26), new THREE.MeshStandardMaterial({ color: 0x070d12, roughness: 0.9 }));
  ceiling.rotation.x = Math.PI / 2;
  ceiling.position.set(0, 6.3, -3);
  room.add(ceiling);
  const ceilingLightMat = new THREE.MeshBasicMaterial({ color: 0xcfe8ff, toneMapped: false });
  for (let i = 0; i < 2; i++) {
    const z = -1.9 + i * 3.8;
    const housing = box(6.5, 0.12, 0.34, darkMetalMat, 0.045);
    housing.position.set(0, 5.18, z);
    room.add(housing);
    const diffuser = box(6.2, 0.025, 0.22, ceilingLightMat, 0.012);
    diffuser.position.set(0, 5.10, z);
    room.add(diffuser);
    for (const x of [-2.6, 2.6]) {
      const cable = cyl(0.012, 0.012, 1.02, 6, darkMetalMat);
      cable.position.set(x, 5.72, z);
      room.add(cable);
    }
    const glow = new THREE.PointLight(0xc9e6ff, 1.1, 7.5, 2);
    glow.position.set(0, 4.92, z);
    room.add(glow);
  }

  // exposed service pipes and valves on the back wall
  const pipeGroup = new THREE.Group();
  pipeGroup.position.z = -10.86;
  const pipeY = 3.86;
  pipeGroup.add(rodBetween(new THREE.Vector3(-3.0, pipeY, 0), new THREE.Vector3(2.35, pipeY, 0), 0.042, pipeMat, 16));
  for (const x of [-3.0, -0.55, 1.65]) {
    pipeGroup.add(rodBetween(new THREE.Vector3(x, 1.34, 0), new THREE.Vector3(x, pipeY, 0), 0.036, pipeMat, 14));
    const elbow = new THREE.Mesh(new THREE.SphereGeometry(0.055, 16, 12), pipeMat);
    elbow.position.set(x, pipeY, 0);
    pipeGroup.add(elbow);
  }
  const valveSpecs = [[-3.0, 2.25, 0xb7372e], [-0.55, 2.52, 0x3b91b5], [1.65, 2.08, 0xb7372e]];
  valveSpecs.forEach(([x, y, color]) => {
    const body = cyl(0.075, 0.075, 0.08, 18, metalMat);
    body.position.set(x, y, 0.05); body.rotation.x = Math.PI / 2; pipeGroup.add(body);
    const wheel = new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.018, 8, 20), new THREE.MeshStandardMaterial({ color, roughness: 0.35, metalness: 0.4 }));
    wheel.position.set(x, y, 0.12); pipeGroup.add(wheel);
    for (let k = 0; k < 4; k++) {
      const spoke = box(0.2, 0.012, 0.012, metalMat, 0.005);
      spoke.position.set(x, y, 0.12); spoke.rotation.z = k * Math.PI / 4; pipeGroup.add(spoke);
    }
  });
  const gaugeBody = cyl(0.17, 0.17, 0.055, 28, metalMat);
  gaugeBody.rotation.x = Math.PI / 2; gaugeBody.position.set(0.55, 3.45, 0.03); pipeGroup.add(gaugeBody);
  const gaugeFace = new THREE.Mesh(new THREE.CircleGeometry(0.145, 32), new THREE.MeshBasicMaterial({ color: 0xeaf3f5 }));
  gaugeFace.position.set(0.55, 3.45, 0.062); pipeGroup.add(gaugeFace);
  const needle = box(0.1, 0.009, 0.006, new THREE.MeshBasicMaterial({ color: 0xb7372e }), 0.002);
  needle.position.set(0.585, 3.485, 0.069); needle.rotation.z = -0.65; pipeGroup.add(needle);
  const gaugeRim = torus(0.165, 0.012, metalMat, 32);
  gaugeRim.position.set(0.55, 3.45, 0.06); pipeGroup.add(gaugeRim);
  const gasLabel = plate('GAS / VAC', 0.6, 0.15, { bg: '#142530', fg: '#8fd7ef', size: 38, border: false });
  gasLabel.position.set(-1.85, 3.55, 0.06); pipeGroup.add(gasLabel);
  dressing.add(pipeGroup);

  // wall clock, for a lived-in lab rather than an empty showroom
  const clock = new THREE.Group();
  clock.position.set(2.62, 3.36, -10.74);
  const clockRim = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.07, 40), darkMetalMat);
  clockRim.rotation.x = Math.PI / 2; clock.add(clockRim);
  const clockFace = new THREE.Mesh(new THREE.CircleGeometry(0.225, 40), new THREE.MeshBasicMaterial({ color: 0xeaf2f4 }));
  clockFace.position.z = 0.04; clock.add(clockFace);
  const clockMark = torus(0.205, 0.006, new THREE.MeshBasicMaterial({ color: 0x667c87 }), 40);
  clockMark.position.z = 0.048; clock.add(clockMark);
  for (let k = 0; k < 12; k++) {
    const tick = box(0.008, k % 3 === 0 ? 0.033 : 0.018, 0.004, new THREE.MeshBasicMaterial({ color: 0x3a4d58 }), 0.001);
    const a = k * Math.PI / 6;
    tick.position.set(Math.sin(a) * 0.18, Math.cos(a) * 0.18, 0.05);
    tick.rotation.z = -a; clock.add(tick);
  }
  const hourHand = box(0.014, 0.115, 0.005, new THREE.MeshBasicMaterial({ color: 0x1d2c35 }), 0.002);
  hourHand.position.set(-0.03, 0.055, 0.055); hourHand.rotation.z = -0.55; clock.add(hourHand);
  const minuteHand = box(0.01, 0.17, 0.005, new THREE.MeshBasicMaterial({ color: 0x1d2c35 }), 0.002);
  minuteHand.position.set(0.055, 0.07, 0.056); minuteHand.rotation.z = 0.32; clock.add(minuteHand);
  dressing.add(clock);

  // fire extinguisher on the wall, far left
  const extinguisher = new THREE.Group();
  extinguisher.position.set(-4.2, 0.9, -10.55);
  const extBody = cyl(0.17, 0.19, 0.92, 24, safetyRed);
  extBody.position.y = 0.46; extinguisher.add(extBody);
  const extTop = cyl(0.1, 0.13, 0.13, 20, darkMetalMat);
  extTop.position.y = 0.97; extinguisher.add(extTop);
  const extHose = pipeCurve([
    new THREE.Vector3(0.05, 0.92, 0.05), new THREE.Vector3(0.3, 0.75, 0.18),
    new THREE.Vector3(0.34, 0.3, 0.13), new THREE.Vector3(0.2, 0.12, 0.06)
  ], 0.035, rubberMat);
  extinguisher.add(extHose);
  const extLabel = plate('FIRE', 0.24, 0.12, { bg: '#f2e8d8', fg: '#a52c25', size: 44 });
  extLabel.position.set(0, 0.48, 0.196); extinguisher.add(extLabel);
  dressing.add(extinguisher);

  function detailedBottle(parent, x, y, z, h, color, opts) {
    opts = opts || {};
    const bg = new THREE.Group();
    const body = cyl(0.13, 0.15, h, 24, glassMat);
    body.position.y = h / 2; body.renderOrder = 4; bg.add(body);
    const liq = cyl(0.115, 0.135, h * 0.64, 20, new THREE.MeshPhysicalMaterial({
      color, roughness: 0.12, transparent: true, opacity: 0.78, depthWrite: false, envMapIntensity: 1.2
    }));
    liq.position.y = h * 0.34; liq.renderOrder = 6; bg.add(liq);
    const shoulder = cyl(0.075, 0.128, 0.1, 20, glassMat);
    shoulder.position.y = h + 0.04; bg.add(shoulder);
    const neck = cyl(0.055, 0.06, 0.13, 16, glassMat);
    neck.position.y = h + 0.15; bg.add(neck);
    const cap = cyl(0.072, 0.072, 0.075, 18, opts.cap || plasticWhite);
    cap.position.y = h + 0.24; bg.add(cap);
    const lbl = plate(opts.label || '', 0.18, 0.11, {
      bg: '#edf1ef', fg: opts.ink || '#3f5360', size: 34, border: false
    });
    lbl.position.set(0, h * 0.52, 0.152); bg.add(lbl);
    bg.position.set(x, y, z);
    parent.add(bg);
    return bg;
  }

  // glass-front reagent cabinet on the back counter
  const cabinet = new THREE.Group();
  cabinet.position.set(4.55, 0.36, -8.9);
  const cw = 3.55, ch = 2.32, cd = 0.92;
  const cLeft = box(0.07, ch, cd, cabinetDark, 0.015); cLeft.position.set(-cw / 2, ch / 2, 0); cabinet.add(cLeft);
  const cRight = cLeft.clone(); cRight.position.x = cw / 2; cabinet.add(cRight);
  const cTop = box(cw + 0.14, 0.08, cd + 0.08, cabinetDark, 0.02); cTop.position.set(0, ch, 0); cabinet.add(cTop);
  const cBottom = cTop.clone(); cBottom.position.y = 0.04; cabinet.add(cBottom);
  const cBack = box(cw, ch, 0.035, new THREE.MeshStandardMaterial({ color: 0x12202a, roughness: 0.48, metalness: 0.25 }), 0.01);
  cBack.position.set(0, ch / 2, -cd / 2); cabinet.add(cBack);
  for (let s = 0; s < 3; s++) {
    const sy = 0.4 + s * 0.7;
    const shelf = box(cw - 0.14, 0.035, cd - 0.1, new THREE.MeshPhysicalMaterial({ color: 0x9db6c2, roughness: 0.18, metalness: 0.1, clearcoat: 0.6 }), 0.01);
    shelf.position.set(0, sy, 0); cabinet.add(shelf);
    const strip = box(cw - 0.3, 0.014, 0.02, ledCyan, 0.005);
    strip.position.set(0, sy + 0.03, cd / 2 - 0.06); cabinet.add(strip);
    const colors = [0x5fa9c9, 0xd0a14a, 0x7fb58a, 0xc77862, 0x9c8bc7];
    for (let b = 0; b < 5; b++) {
      const bh = 0.3 + ((s + b) % 3) * 0.07;
      detailedBottle(cabinet, -1.25 + b * 0.61, sy + 0.03, -0.04, bh, colors[(b + s) % colors.length], {
        cap: b % 2 ? plasticWhite : new THREE.MeshStandardMaterial({ color: 0x26333c, roughness: 0.5, metalness: 0.2 }),
        label: b % 2 ? 'R' : 'S'
      });
    }
  }
  // two framed glass doors
  for (const side of [-1, 1]) {
    const door = box(cw / 2 - 0.04, ch - 0.16, 0.018, new THREE.MeshPhysicalMaterial({
      color: 0xcfeefa, transparent: true, opacity: 0.1, roughness: 0.05, metalness: 0,
      clearcoat: 1, envMapIntensity: 2.2, depthWrite: false
    }), 0.01);
    door.position.set(side * cw / 4, ch / 2 + 0.02, cd / 2 + 0.015); cabinet.add(door);
    const dfL = box(0.025, ch - 0.16, 0.025, metalMat, 0.005);
    dfL.position.set(side * cw / 4 - cw / 4 + 0.02, ch / 2 + 0.02, cd / 2 + 0.035); cabinet.add(dfL);
    const dfR = dfL.clone(); dfR.position.x = side * cw / 4 + cw / 4 - 0.02; cabinet.add(dfR);
    const handle = cyl(0.012, 0.012, 0.26, 8, metalMat);
    handle.position.set(side * 0.06, ch * 0.54, cd / 2 + 0.06); cabinet.add(handle);
  }
  const cabinetPlate = plate('REAGENTS  /  试剂柜', 1.85, 0.24, { bg: '#0f1d25', fg: '#a9e4f5', size: 40 });
  cabinetPlate.position.set(0, ch + 0.07, cd / 2 + 0.02); cabinet.add(cabinetPlate);
  const cabinetGlow = new THREE.PointLight(0x8fe3ff, 1.35, 3.8, 2);
  cabinetGlow.position.set(0, 1.9, 0.1); cabinet.add(cabinetGlow);
  dressing.add(cabinet);

  // distillation station on the back counter
  const dist = new THREE.Group();
  dist.position.set(-7.25, 0.36, -8.0);
  const distBase = box(1.28, 0.08, 0.95, cabinetDark, 0.03);
  distBase.position.set(-0.25, 0.04, 0); dist.add(distBase);
  const mantle = cyl(0.42, 0.48, 0.3, 32, darkMetalMat);
  mantle.position.set(-0.25, 0.23, 0); dist.add(mantle);
  const mantleTop = torus(0.43, 0.03, metalMat, 32); mantleTop.rotation.x = Math.PI / 2; mantleTop.position.set(-0.25, 0.38, 0); dist.add(mantleTop);
  const mantleKnob = cyl(0.07, 0.07, 0.06, 16, plasticBlue); mantleKnob.rotation.x = Math.PI / 2; mantleKnob.position.set(-0.25, 0.2, 0.46); dist.add(mantleKnob);
  const mantleLed = new THREE.Mesh(new THREE.CircleGeometry(0.03, 16), ledWarm); mantleLed.position.set(-0.25, 0.2, 0.497); dist.add(mantleLed);
  const rbFlask = new THREE.Mesh(new THREE.SphereGeometry(0.37, 40, 28), glassMat);
  rbFlask.position.set(-0.25, 0.7, 0); rbFlask.renderOrder = 4; dist.add(rbFlask);
  const rbShell = new THREE.Mesh(new THREE.SphereGeometry(0.375, 28, 18), glassShellMat);
  rbShell.position.copy(rbFlask.position); rbShell.renderOrder = 7; dist.add(rbShell);
  const rbNeck = cyl(0.115, 0.13, 0.58, 24, glassMat);
  rbNeck.position.set(-0.25, 1.24, 0); rbNeck.renderOrder = 4; dist.add(rbNeck);
  const rbRim = torus(0.115, 0.01, glassEdgeMat, 28); rbRim.rotation.x = Math.PI / 2; rbRim.position.set(-0.25, 1.53, 0); dist.add(rbRim);
  const rbLiquid = new THREE.Mesh(new THREE.SphereGeometry(0.32, 32, 18, 0, Math.PI * 2, Math.PI * 0.56, Math.PI * 0.44), new THREE.MeshPhysicalMaterial({
    color: 0xd9a94c, roughness: 0.1, transparent: true, opacity: 0.6, depthWrite: false, envMapIntensity: 1.2
  }));
  rbLiquid.position.set(-0.25, 0.72, 0); dist.add(rbLiquid);
  const distRod = cyl(0.026, 0.032, 2.22, 14, metalMat);
  distRod.position.set(-0.98, 1.11, 0); dist.add(distRod);
  const distClamp = box(0.38, 0.07, 0.1, metalMat, 0.02); distClamp.position.set(-0.78, 1.34, 0); dist.add(distClamp);
  const distWing = cyl(0.05, 0.05, 0.045, 12, darkMetalMat); distWing.rotation.z = Math.PI / 2; distWing.position.set(-0.58, 1.34, 0); dist.add(distWing);
  const condA = new THREE.Vector3(-0.08, 1.48, 0);
  const condB = new THREE.Vector3(1.35, 2.12, 0);
  const condOuter = rodBetween(condA, condB, 0.125, glassMat, 28); condOuter.renderOrder = 4; dist.add(condOuter);
  const condInner = rodBetween(condA, condB, 0.035, glassMat, 16); condInner.renderOrder = 5; dist.add(condInner);
  const condDir = condB.clone().sub(condA).normalize();
  const condEndA = torus(0.126, 0.012, glassEdgeMat, 28); condEndA.position.copy(condA);
  condEndA.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), condDir); dist.add(condEndA);
  const condEndB = condEndA.clone(); condEndB.position.copy(condB); dist.add(condEndB);
  const hoseIn = pipeCurve([
    new THREE.Vector3(0.05, 1.58, 0.1), new THREE.Vector3(0.02, 1.2, 0.5),
    new THREE.Vector3(-0.1, 0.42, 0.46), new THREE.Vector3(-0.35, 0.27, 0.42)
  ], 0.028, new THREE.MeshStandardMaterial({ color: 0x2e78a0, roughness: 0.55 })); dist.add(hoseIn);
  const hoseOut = pipeCurve([
    new THREE.Vector3(1.17, 2.02, -0.08), new THREE.Vector3(1.38, 1.55, -0.38),
    new THREE.Vector3(1.25, 0.55, -0.4), new THREE.Vector3(1.02, 0.3, -0.3)
  ], 0.026, new THREE.MeshStandardMaterial({ color: 0xa85b48, roughness: 0.55 })); dist.add(hoseOut);
  const receiver = new THREE.Group();
  receiver.position.set(1.48, 0.08, 0);
  const recBall = new THREE.Mesh(new THREE.SphereGeometry(0.28, 32, 22), glassMat); recBall.position.y = 0.31; recBall.renderOrder = 4; receiver.add(recBall);
  const recNeck = cyl(0.075, 0.085, 0.34, 20, glassMat); recNeck.position.y = 0.61; recNeck.renderOrder = 4; receiver.add(recNeck);
  const recRim = torus(0.075, 0.008, glassEdgeMat, 24); recRim.rotation.x = Math.PI / 2; recRim.position.y = 0.78; receiver.add(recRim);
  const recLiquid = cyl(0.18, 0.19, 0.18, 24, new THREE.MeshPhysicalMaterial({ color: 0xcf9b45, transparent: true, opacity: 0.55, roughness: 0.1, depthWrite: false }));
  recLiquid.position.y = 0.18; receiver.add(recLiquid);
  dist.add(receiver);
  const thermo = cyl(0.018, 0.018, 0.78, 10, glassMat);
  thermo.position.set(-0.25, 1.62, 0); dist.add(thermo);
  const thermoBulb = new THREE.Mesh(new THREE.SphereGeometry(0.036, 12, 10), safetyRed); thermoBulb.position.set(-0.25, 1.24, 0); dist.add(thermoBulb);
  const distPlate = plate('DISTILLATION', 0.82, 0.14, { bg: '#13232d', fg: '#9adcf0', size: 36, border: false });
  distPlate.position.set(-0.25, 0.1, 0.49); dist.add(distPlate);
  dressing.add(dist);

  // A cool cove light across the back wall gives the room a real ceiling
  // horizon instead of a flat black backdrop.
  const cove = box(7.6, 0.045, 0.045, ledCyan, 0.01);
  cove.position.set(-1.2, 3.98, -10.7);
  room.add(cove);
  const coveLight = new THREE.PointLight(0x7fd8ff, 1.0, 7, 2);
  coveLight.position.set(-1.2, 3.9, -10.2);
  room.add(coveLight);

  // burette / titration stand on the back counter
  const titr = new THREE.Group();
  titr.position.set(2.0, 0.36, -8.2);
  const titrBase = box(0.9, 0.07, 0.62, cabinetDark, 0.025); titrBase.position.y = 0.035; titr.add(titrBase);
  const titrFoot = box(0.72, 0.025, 0.48, metalMat, 0.01); titrFoot.position.y = 0.078; titr.add(titrFoot);
  const titrRod = cyl(0.026, 0.031, 2.2, 14, metalMat); titrRod.position.set(-0.34, 1.17, 0); titr.add(titrRod);
  const titrArm1 = box(0.5, 0.045, 0.075, metalMat, 0.015); titrArm1.position.set(-0.1, 1.95, 0); titr.add(titrArm1);
  const titrArm2 = titrArm1.clone(); titrArm2.position.y = 1.18; titr.add(titrArm2);
  const titrBoss = box(0.12, 0.2, 0.13, darkMetalMat, 0.02); titrBoss.position.set(-0.3, 1.56, 0); titr.add(titrBoss);
  const burst = cyl(0.058, 0.058, 1.75, 20, glassMat); burst.position.set(0.02, 1.42, 0); burst.renderOrder = 4; titr.add(burst);
  const burstTop = cyl(0.1, 0.065, 0.12, 20, glassMat); burstTop.position.set(0.02, 2.32, 0); titr.add(burstTop);
  const burstLiq = cyl(0.045, 0.045, 0.85, 16, new THREE.MeshPhysicalMaterial({
    color: 0x5fbfd2, transparent: true, opacity: 0.62, roughness: 0.08, depthWrite: false
  })); burstLiq.position.set(0.02, 1.12, 0); titr.add(burstLiq);
  for (let k = 0; k < 11; k++) {
    const mark = torus(0.06, 0.0035, new THREE.MeshBasicMaterial({ color: 0xd7f2fa, transparent: true, opacity: 0.72 }), 20);
    mark.rotation.x = Math.PI / 2; mark.position.set(0.02, 0.75 + k * 0.11, 0); titr.add(mark);
  }
  const stopcock = box(0.16, 0.09, 0.09, glassMat, 0.02); stopcock.position.set(0.02, 0.53, 0); titr.add(stopcock);
  const stopHandle = cyl(0.045, 0.045, 0.2, 12, plasticBlue); stopHandle.rotation.z = Math.PI / 2; stopHandle.position.set(0.12, 0.53, 0); titr.add(stopHandle);
  const burstTip = new THREE.Mesh(new THREE.ConeGeometry(0.035, 0.2, 12), glassMat); burstTip.position.set(0.02, 0.38, 0); burstTip.rotation.z = Math.PI; titr.add(burstTip);
  const tFlask = new THREE.Group(); tFlask.position.set(0.02, 0.08, 0);
  const tfBody = cyl(0.07, 0.32, 0.45, 32, glassMat); tfBody.position.y = 0.23; tfBody.renderOrder = 4; tFlask.add(tfBody);
  const tfNeck = cyl(0.07, 0.075, 0.2, 20, glassMat); tfNeck.position.y = 0.54; tFlask.add(tfNeck);
  const tfLiq = cyl(0.18, 0.27, 0.18, 28, new THREE.MeshPhysicalMaterial({ color: 0xe6a5a0, transparent: true, opacity: 0.55, roughness: 0.1, depthWrite: false }));
  tfLiq.position.y = 0.12; tFlask.add(tfLiq);
  titr.add(tFlask);
  const titrPlate = plate('TITRATION', 0.62, 0.12, { bg: '#13232d', fg: '#9adcf0', size: 34, border: false });
  titrPlate.position.set(0.02, 0.1, 0.34); titr.add(titrPlate);
  dressing.add(titr);

  // squeeze bottles and paper-towel roll on the back counter
  const washBottle = new THREE.Group();
  washBottle.position.set(-1.72, 0.36, -7.45);
  const wbBody = cyl(0.18, 0.2, 0.52, 24, plasticWhite); wbBody.position.y = 0.26; washBottle.add(wbBody);
  const wbCap = cyl(0.1, 0.12, 0.12, 18, plasticBlue); wbCap.position.y = 0.58; washBottle.add(wbCap);
  const wbSpout = rodBetween(new THREE.Vector3(0.04, 0.61, 0), new THREE.Vector3(0.42, 0.86, 0), 0.025, plasticBlue, 10);
  washBottle.add(wbSpout);
  const wbLabel = plate('H2O', 0.3, 0.16, { bg: '#eaf2f5', fg: '#287da1', size: 42, border: false });
  wbLabel.position.set(0, 0.3, 0.205); washBottle.add(wbLabel);
  dressing.add(washBottle);
  const towel = new THREE.Group();
  towel.position.set(-0.9, 0.36, -7.45);
  const towelPost = cyl(0.03, 0.03, 0.9, 10, metalMat); towelPost.position.y = 0.45; towel.add(towelPost);
  const towelRoll = cyl(0.16, 0.16, 0.5, 24, new THREE.MeshStandardMaterial({ color: 0xe9eff0, roughness: 0.82 }));
  towelRoll.position.y = 0.62; towel.add(towelRoll);
  const towelBase = cyl(0.2, 0.22, 0.05, 24, metalMat); towelBase.position.y = 0.025; towel.add(towelBase);
  dressing.add(towel);
  }

  // front technical plate and outlets on the bench
  const benchPlate = plate('BENCH 01', 1.18, 0.27, {
    bg: '#0f1e27', fg: '#8ddcf3', size: 46
  });
  benchPlate.position.set(0.9, -0.78, BENCH_D / 2 + 0.295);
  bench.add(benchPlate);
  for (let k = 0; k < 4; k++) {
    const outlet = box(0.24, 0.17, 0.06, new THREE.MeshPhysicalMaterial({ color: 0xd9e4e8, roughness: 0.32, metalness: 0.05, clearcoat: 0.4 }), 0.02);
    outlet.position.set(2.55 + k * 0.34, -0.79, BENCH_D / 2 + 0.29);
    bench.add(outlet);
    const hole1 = new THREE.Mesh(new THREE.CircleGeometry(0.018, 12), new THREE.MeshBasicMaterial({ color: 0x1a2a33 }));
    hole1.position.set(2.55 + k * 0.34 - 0.05, -0.79, BENCH_D / 2 + 0.323); bench.add(hole1);
    const hole2 = hole1.clone(); hole2.position.x += 0.1; bench.add(hole2);
    const led = new THREE.Mesh(new THREE.CircleGeometry(0.009, 10), new THREE.MeshBasicMaterial({ color: 0x39d49a, toneMapped: false }));
    led.position.set(2.55 + k * 0.34, -0.72, BENCH_D / 2 + 0.323); bench.add(led);
  }
  // gas valves at the back edge of the bench
  for (let k = 0; k < 2; k++) {
    const gx = -0.65 + k * 0.65;
    const socket = cyl(0.09, 0.1, 0.08, 16, metalMat); socket.position.set(gx, TOP_Y + 0.04, -2.72); bench.add(socket);
    const knob = cyl(0.065, 0.065, 0.06, 14, k ? plasticBlue : safetyRed); knob.position.set(gx, TOP_Y + 0.12, -2.72); bench.add(knob);
    const stem = cyl(0.018, 0.018, 0.18, 8, metalMat); stem.position.set(gx, TOP_Y + 0.1, -2.72); bench.add(stem);
  }

  // extra sink fittings: drain, two handles and a curved spout
  const drain = new THREE.Mesh(new THREE.CircleGeometry(0.13, 24), new THREE.MeshStandardMaterial({ color: 0x2b3e49, roughness: 0.4, metalness: 0.6 }));
  drain.rotation.x = -Math.PI / 2; drain.position.set(0.25, 0.12, 0.05); sink.add(drain);
  for (const side of [-1, 1]) {
    const handle = cyl(0.045, 0.05, 0.14, 12, plasticBlue);
    handle.position.set(-0.78, 0.16, -0.5 + side * 0.22); sink.add(handle);
  }
  const spout = pipeCurve([
    new THREE.Vector3(-0.62, 0.58, -0.5), new THREE.Vector3(-0.45, 0.7, -0.5),
    new THREE.Vector3(-0.25, 0.64, -0.5), new THREE.Vector3(-0.25, 0.45, -0.5)
  ], 0.028, metalMat);
  sink.add(spout);

  // floor mat under the operator side
  const matCanvas = document.createElement('canvas');
  matCanvas.width = 512; matCanvas.height = 256;
  const mg = matCanvas.getContext('2d');
  mg.fillStyle = '#101c24'; mg.fillRect(0, 0, 512, 256);
  mg.strokeStyle = 'rgba(95,170,205,.22)'; mg.lineWidth = 3;
  for (let x = 0; x <= 512; x += 32) { mg.beginPath(); mg.moveTo(x, 0); mg.lineTo(x, 256); mg.stroke(); }
  for (let y = 0; y <= 256; y += 32) { mg.beginPath(); mg.moveTo(0, y); mg.lineTo(512, y); mg.stroke(); }
  mg.strokeStyle = 'rgba(235,180,45,.58)'; mg.lineWidth = 7;
  mg.strokeRect(10, 10, 492, 236);
  mg.fillStyle = 'rgba(140,210,235,.65)'; mg.font = '600 34px "Microsoft YaHei", sans-serif'; mg.textAlign = 'center';
  mg.fillText('LAB 01  ·  WET CHEMISTRY', 256, 140);
  const matTex = new THREE.CanvasTexture(matCanvas);
  matTex.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.Mesh(new THREE.PlaneGeometry(9.2, 3.2), new THREE.MeshStandardMaterial({ map: matTex, roughness: 0.88, metalness: 0.02 }));
  mat.rotation.x = -Math.PI / 2; mat.position.set(0, -3.32, 4.55); mat.receiveShadow = true;
  room.add(mat);


  /* ---------- beakers ---------- */
  const beakerGroup = new THREE.Group();
  scene.add(beakerGroup);
  const beakerModels = [];
  const pickables = [];

  const steamTex = steamTexture();
  function buildBeaker(i) {
    const b = state.beakers[i];
    const g = new THREE.Group();
    const h = 1.34, r = 0.59;
    const wall = openCyl(r, r * 0.94, h, 64, beakerGlassMat);
    wall.position.y = h / 2 + 0.06;
    wall.renderOrder = 4;
    g.add(wall);
    const shell = openCyl(r * 1.004, r * 0.946, h, 64, glassShellMat);
    shell.position.y = h / 2 + 0.06;
    shell.renderOrder = 7;
    g.add(shell);
    const bottom = cyl(r * 0.94, r * 0.94, 0.035, 64, beakerGlassMat);
    bottom.position.y = 0.055;
    bottom.renderOrder = 4;
    g.add(bottom);
    const rim = torus(r, 0.018, glassEdgeMat, 64);
    rim.rotation.x = Math.PI / 2;
    rim.position.y = h + 0.06;
    rim.renderOrder = 5;
    g.add(rim);
    const baseRing = torus(r * 0.95, 0.011, glassEdgeMat, 64);
    baseRing.rotation.x = Math.PI / 2;
    baseRing.position.y = 0.07;
    baseRing.renderOrder = 5;
    g.add(baseRing);
    const highlight = new THREE.Mesh(new THREE.BoxGeometry(0.012, 1.16, 0.014), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.34, depthWrite: false }));
    highlight.position.set(-r * 0.82, 0.73, -r * 0.62);
    highlight.renderOrder = 5;
    g.add(highlight);
    // spout
    const spout = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.22, 12, 1, true), glassEdgeMat);
    spout.rotation.z = -Math.PI / 2;
    spout.position.set(-r - 0.02, h + 0.02, 0);
    spout.renderOrder = 5;
    g.add(spout);
    const edgeMat = new THREE.MeshBasicMaterial({ color: 0x6f9db8, transparent: true, opacity: 0.30, depthWrite: false });
    const glassParts = [wall, shell, bottom, rim, baseRing, highlight, spout];
    [-1, 1].forEach(side => {
      const line = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, h - 0.03, 8), edgeMat);
      line.position.set(side * r * 0.94, h / 2 + 0.06, -r * 0.22);
      line.renderOrder = 6;
      g.add(line);
      glassParts.push(line);
    });

    const seg = Q.segments;
    const liquidGeo = new THREE.CylinderGeometry(r * 0.885, r * 0.84, 1.08, seg, 1, false);
    const liquid = new THREE.Mesh(liquidGeo, makeLiquidMaterial());
    liquid.position.y = 0.12;
    liquid.scale.y = 0.001;
    liquid.renderOrder = 8;
    g.add(liquid);

    const surface = new THREE.Mesh(new THREE.CircleGeometry(1, seg), makeSurfaceMaterial());
    surface.rotation.x = -Math.PI / 2;
    surface.scale.set(r * 0.9, r * 0.9, 1);
    surface.position.y = 0.12;
    surface.visible = false;
    surface.renderOrder = 9;
    g.add(surface);

    const meniscus = new THREE.Mesh(
      new THREE.TorusGeometry(r * 0.895, 0.008, 8, seg),
      new THREE.MeshPhysicalMaterial({
        color: 0xd8fbff, roughness: 0.04, metalness: 0,
        transparent: true, opacity: 0.72, depthWrite: false,
        envMapIntensity: 1.25
      })
    );
    meniscus.rotation.x = Math.PI / 2;
    meniscus.position.y = 0.12;
    meniscus.visible = false;
    meniscus.renderOrder = 10;
    g.add(meniscus);

    const gasHaze = new THREE.Mesh(
      new THREE.CylinderGeometry(r * 0.84, r * 0.84, 1, seg, 1, true),
      makeGasMaterial()
    );
    gasHaze.position.y = 0.66;
    gasHaze.visible = false;
    gasHaze.renderOrder = 7;
    g.add(gasHaze);

    const gasMotesGeo = new THREE.BufferGeometry();
    const gasMoteSeeds = [];
    const gasMoteN = Q.gasMotes;
    const gasMotePos = new Float32Array(gasMoteN * 3);
    for (let k = 0; k < gasMoteN; k++) {
      const seed = { x: (Math.random() - 0.5) * 0.84, y: 0.16 + Math.random() * 0.8, z: (Math.random() - 0.5) * 0.54, ph: Math.random() * 6.28, sp: 0.12 + Math.random() * 0.25 };
      gasMoteSeeds.push(seed);
      gasMotePos[k * 3] = seed.x;
      gasMotePos[k * 3 + 1] = seed.y;
      gasMotePos[k * 3 + 2] = seed.z;
    }
    gasMotesGeo.setAttribute('position', new THREE.BufferAttribute(gasMotePos, 3));
    const gasMotes = new THREE.Points(gasMotesGeo, new THREE.PointsMaterial({
      size: 0.10, map: steamTex, transparent: true, opacity: 0.34,
      depthWrite: false, color: 0xcfe6f7, blending: THREE.NormalBlending
    }));
    gasMotes.visible = false;
    gasMotes.renderOrder = 8;
    g.add(gasMotes);

    const bubbles = [];
    const bubbleMat = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.02, transparent: true, opacity: 0.58, depthWrite: false });
    for (let k = 0; k < Q.bubbles; k++) {
      const s = new THREE.Mesh(new THREE.SphereGeometry(0.018 + Math.random() * 0.028, 10, 8), bubbleMat);
      s.visible = false;
      s.renderOrder = 10;
      g.add(s);
      bubbles.push({ m: s, ph: Math.random() * 6.28, sp: 0.18 + Math.random() * 0.34 });
    }

    const steamGeo = new THREE.BufferGeometry();
    const steamN = Q.steam;
    const steamPos = new Float32Array(steamN * 3);
    for (let k = 0; k < steamN; k++) {
      steamPos[k * 3] = (Math.random() - 0.5) * 0.55;
      steamPos[k * 3 + 1] = 0.2 + Math.random() * 0.9;
      steamPos[k * 3 + 2] = (Math.random() - 0.5) * 0.35;
    }
    steamGeo.setAttribute('position', new THREE.BufferAttribute(steamPos, 3));
    const steam = new THREE.Points(steamGeo, new THREE.PointsMaterial({
      size: 0.16, map: steamTex, transparent: true, opacity: 0,
      depthWrite: false, color: 0xffffff, blending: THREE.NormalBlending
    }));
    steam.visible = false;
    steam.renderOrder = 6;
    g.add(steam);

    // silver mirror coating: a BackSide liner shows the reflective film on
    // the far inner wall without turning the whole beaker into a silver cup.
    const mirror = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.975, r * 0.925, 0.94, 64, 1, true), new THREE.MeshPhysicalMaterial({
      color: 0xffffff, metalness: 0.78, roughness: 0.22, side: THREE.BackSide,
      emissive: 0xaebdc7, emissiveIntensity: 0.62,
      envMapIntensity: 2.5, clearcoat: 0.72, clearcoatRoughness: 0.1
    }));
    mirror.position.y = 0.56;
    mirror.renderOrder = 3;
    mirror.visible = false;
    g.add(mirror);
    const mirrorRim = torus(r * 0.965, 0.007, new THREE.MeshStandardMaterial({ color: 0xe8f0f4, metalness: 0.9, roughness: 0.1 }), 64);
    mirrorRim.rotation.x = Math.PI / 2;
    mirrorRim.position.y = 1.03;
    mirrorRim.renderOrder = 4;
    mirrorRim.visible = false;
    g.add(mirrorRim);
    const mirrorBottom = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.54, r * 0.54, 0.006, 48), new THREE.MeshPhysicalMaterial({
      color: 0xf0f5f8, metalness: 0.8, roughness: 0.2,
      emissive: 0x9aabb6, emissiveIntensity: 0.45, envMapIntensity: 2.2
    }));
    mirrorBottom.position.y = 0.075;
    mirrorBottom.renderOrder = 3;
    mirrorBottom.visible = false;
    g.add(mirrorBottom);

    const shards = new THREE.Group();
    shards.visible = false;
    const shardMat = new THREE.MeshPhysicalMaterial({
      color: 0xbdeeff, roughness: 0.08, metalness: 0.02,
      transparent: true, opacity: 0.66, depthWrite: false,
      envMapIntensity: 1.8, side: THREE.DoubleSide
    });
    for (let k = 0; k < 16; k++) {
      const sh = new THREE.Mesh(new THREE.TetrahedronGeometry(0.045 + Math.random() * 0.055, 0), shardMat);
      const ang = Math.random() * Math.PI * 2;
      const rad = 0.12 + Math.random() * 0.35;
      sh.userData = {
        dx: Math.cos(ang) * rad,
        dz: Math.sin(ang) * rad,
        dy: 0.04 + Math.random() * 0.45,
        rot: Math.random() * 6.28,
        spin: (Math.random() * 2 - 1) * 8
      };
      sh.position.set(0, 0.1, 0);
      sh.renderOrder = 10;
      shards.add(sh);
    }
    g.add(shards);

    const breakFlash = new THREE.Mesh(
      new THREE.RingGeometry(0.18, 0.3, 32),
      new THREE.MeshBasicMaterial({ color: 0xffa24a, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide })
    );
    breakFlash.rotation.x = -Math.PI / 2;
    breakFlash.position.y = 0.12;
    breakFlash.visible = false;
    breakFlash.renderOrder = 12;
    g.add(breakFlash);
    const breakLight = new THREE.PointLight(0xff7a36, 0, 3.2);
    breakLight.position.y = 0.62;
    breakLight.visible = false;
    g.add(breakLight);

    // A low sediment bed plus irregular crystal/metal fragments reads as a
    // real solid phase instead of a few floating beads.
    const sediment = new THREE.Group();
    sediment.position.y = 0.125;
    g.add(sediment);
    const sedimentBed = new THREE.Mesh(
      new THREE.CylinderGeometry(r * 0.76, r * 0.68, 0.038, seg, 1, false),
      new THREE.MeshStandardMaterial({ color: 0xd6c69a, roughness: 0.8, metalness: 0.04 })
    );
    sedimentBed.position.y = 0.006;
    sedimentBed.visible = false;
    sedimentBed.renderOrder = 8;
    sediment.add(sedimentBed);
    const solidBits = [];
    const solidGeos = [
      new THREE.IcosahedronGeometry(0.052, 0),
      new THREE.TetrahedronGeometry(0.065, 0),
      new THREE.DodecahedronGeometry(0.046, 0),
      new THREE.OctahedronGeometry(0.052, 0)
    ];
    for (let k = 0; k < Q.solidBits; k++) {
      const bit = new THREE.Mesh(
        solidGeos[k % solidGeos.length],
        new THREE.MeshStandardMaterial({ color: 0xd6c69a, roughness: 0.72, metalness: 0.08, flatShading: true })
      );
      bit.rotation.set(Math.random() * 6.28, Math.random() * 6.28, Math.random() * 6.28);
      bit.visible = false;
      sediment.add(bit);
      solidBits.push(bit);
    }

    // A thin colored layer makes precipitates readable in the 3D beaker.
    // Tiny angular grains around the rim break up the cylinder silhouette.
    const precipLayer = new THREE.Mesh(
      new THREE.CylinderGeometry(r * 0.82, r * 0.74, 0.12, seg, 1, false),
      new THREE.MeshPhysicalMaterial({ color: 0xf4f5f6, roughness: 0.62, metalness: 0.02, transparent: true, opacity: 0.9, clearcoat: 0.12 })
    );
    precipLayer.position.y = 0.135;
    precipLayer.visible = false;
    precipLayer.renderOrder = 9;
    g.add(precipLayer);

    const precipMound = new THREE.Mesh(
      new THREE.SphereGeometry(r * 0.72, seg, 14, 0, Math.PI * 2, 0, Math.PI * 0.5),
      new THREE.MeshStandardMaterial({ color: 0xf4f5f6, roughness: 0.72, metalness: 0.02, flatShading: true })
    );
    precipMound.position.y = 0.075;
    precipMound.scale.y = 0.22;
    precipMound.visible = false;
    precipMound.renderOrder = 9;
    g.add(precipMound);

    const precipSpecks = new THREE.Group();
    precipSpecks.position.y = 0.145;
    precipSpecks.visible = false;
    for (let k = 0; k < 18; k++) {
      const grain = new THREE.Mesh(
        new THREE.TetrahedronGeometry(0.022 + Math.random() * 0.02, 0),
        new THREE.MeshStandardMaterial({ color: 0xf4f5f6, roughness: 0.7, metalness: 0.02, flatShading: true, transparent: true, opacity: 0.98 })
      );
      const ang = Math.random() * Math.PI * 2;
      const rad = 0.14 + Math.random() * 0.5;
      grain.position.set(Math.cos(ang) * rad, 0.01 + Math.random() * 0.05, Math.sin(ang) * rad);
      grain.rotation.set(Math.random() * 6.28, Math.random() * 6.28, Math.random() * 6.28);
      grain.renderOrder = 11;
      precipSpecks.add(grain);
    }
    g.add(precipSpecks);

    const hit = new THREE.Mesh(new THREE.CylinderGeometry(0.78, 0.78, 1.85, 18), hitMat);
    hit.position.y = 0.95;
    hit.userData = { type: 'beaker', index: i };
    g.add(hit);
    pickables.push(hit);

    const label = addLabel(g, '烧杯 ' + b.name, 1.68, '');
    shadowBlob(g, 0.74, 0.17);
    g.scale.setScalar([1.32, 1.12, 0.98][i] || 1.16);
    g.userData = { type: 'beaker', index: i };
    beakerGroup.add(g);
    beakerModels.push({ group: g, liquid, surface, meniscus, gasHaze, gasMotes, gasMoteSeeds, bubbles, steam, mirror, mirrorRim, mirrorBottom, sediment, sedimentBed, solidBits, precipLayer, precipMound, precipSpecks, label, hit, glassParts, shards, breakFlash, breakLight, broken: false, breakAtT: 0, bump: 0, bumpCd: 0, renderY: TOP_Y });
  }
  state.beakers.forEach((_, i) => buildBeaker(i));

  /* ---------- apparatus ---------- */
  const appGroup = new THREE.Group();
  scene.add(appGroup);
  const appModels = new Map();
  let appSig = '';

  function addAppLabel(g, text, y, cls) {
    return addLabel(g, text, y, cls);
  }

  function buildApp(a) {
    const g = new THREE.Group();
    const kind = a.kind;
    let labelY = 1.6;
    let hitW = 0.9, hitH = 1.4, hitD = 0.8;

    if (kind === 'lamp') {
      const base = cyl(0.46, 0.49, 0.09, 48, rubberMat); base.position.y = 0.045; g.add(base);
      const baseRing = torus(0.465, 0.012, metalMat, 48); baseRing.rotation.x = Math.PI / 2; baseRing.position.y = 0.09; g.add(baseRing);
      const body = lathe([[0.02, 0.02], [0.36, 0.02], [0.43, 0.16], [0.42, 0.48], [0.33, 0.66], [0.2, 0.73], [0.16, 0.8], [0.17, 0.84]], 48);
      body.material = lampGlassMat;
      body.position.y = 0.04; body.renderOrder = 3; g.add(body);
      const collar = torus(0.2, 0.02, metalMat, 32); collar.rotation.x = Math.PI / 2; collar.position.y = 0.81; g.add(collar);
      const liquid = cyl(0.33, 0.31, 0.32, 40, new THREE.MeshPhysicalMaterial({ color: 0xffd88a, roughness: 0.1, transmission: 0.1, transparent: true, opacity: 0.42, depthWrite: false }));
      liquid.position.y = 0.2; liquid.renderOrder = 2; g.add(liquid);
      const cap = cyl(0.18, 0.2, 0.12, 32, darkMetalMat); cap.position.y = 0.82; g.add(cap);
      // wick wheel, glass highlight and a short cap chain make the lamp read as
      // a real spirit lamp rather than a glowing bottle.
      const wheel = torus(0.045, 0.012, metalMat, 18);
      wheel.rotation.y = Math.PI / 2; wheel.position.set(0.23, 0.84, 0.02); g.add(wheel);
      const wheelSpoke = box(0.012, 0.075, 0.012, metalMat, 0.003);
      wheelSpoke.rotation.z = 0.4; wheelSpoke.position.set(0.23, 0.84, 0.02); g.add(wheelSpoke);
      for (let k = 0; k < 3; k++) {
        const link = torus(0.024, 0.006, metalMat, 12);
        link.position.set(0.1 + k * 0.018, 0.77 - k * 0.055, 0.05);
        link.rotation.x = Math.PI / 2; link.rotation.y = k * 0.4; g.add(link);
      }
      const shine = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.46, 0.02), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.24, depthWrite: false }));
      shine.position.set(-0.3, 0.38, 0.2); shine.rotation.z = 0.08; shine.renderOrder = 5; g.add(shine);
      const wick = cyl(0.035, 0.04, 0.15, 16, new THREE.MeshStandardMaterial({ color: 0x6d5a45, roughness: 0.9 })); wick.position.y = 0.91; g.add(wick);
      const flame = new THREE.Mesh(new THREE.ConeGeometry(0.115, 0.38, 16), flameMat);
      flame.position.y = 1.06; flame.visible = !!a.lit; g.add(flame);
      const core = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.23, 12), flameCoreMat);
      core.position.y = 1.03; core.visible = !!a.lit; g.add(core);
      const light = new THREE.PointLight(0xffa23d, a.lit ? 4.2 : 0, 3.2, 2);
      light.position.y = 1.05; g.add(light);
      g.userData.flame = flame; g.userData.core = core; g.userData.light = light;
      g.scale.setScalar(1.08);
      labelY = 1.5; hitW = 1.08; hitH = 1.5; hitD = 1.0;
    } else if (kind === 'match') {
      const boxMat = new THREE.MeshStandardMaterial({ color: 0x8d3c2d, roughness: 0.78, metalness: 0.04 });
      const paperMat = new THREE.MeshStandardMaterial({ color: 0xe5d5b6, roughness: 0.92, metalness: 0 });
      const woodMat = new THREE.MeshStandardMaterial({ color: 0xc79a5a, roughness: 0.86, metalness: 0 });
      const headMat = new THREE.MeshStandardMaterial({ color: 0x7e1d1a, roughness: 0.48, metalness: 0.05 });
      const tray = box(0.74, 0.15, 0.48, boxMat, 0.025); tray.position.y = 0.075; g.add(tray);
      const sleeve = box(0.79, 0.026, 0.52, paperMat, 0.012); sleeve.position.y = 0.155; g.add(sleeve);
      const strike = box(0.54, 0.012, 0.3, new THREE.MeshStandardMaterial({ color: 0x3f302a, roughness: 0.98 }), 0.01);
      strike.position.set(0, 0.174, 0); g.add(strike);
      const face = plate('SAFETY MATCHES', 0.52, 0.1, { bg: '#8d3c2d', fg: '#f6e3bf', size: 26, border: false });
      face.position.set(0, 0.09, 0.245); g.add(face);
      const stick = cyl(0.018, 0.022, 0.82, 10, woodMat);
      stick.position.set(-0.16, 0.56, 0.02); stick.rotation.z = 0.2; g.add(stick);
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.048, 14, 10), headMat);
      head.position.set(-0.24, 0.97, 0.02); g.add(head);
      const flame = flameSprite(0.34, 0.58);
      flame.position.set(-0.24, 1.02, 0.02); flame.visible = !!a.lit; flame.renderOrder = 9; g.add(flame);
      const light = new THREE.PointLight(0xffa23d, a.lit ? 1.5 : 0, 1.8, 2);
      light.position.set(-0.24, 1.16, 0.02); g.add(light);
      g.userData.matchFlame = flame; g.userData.matchLight = light;
      labelY = 1.28; hitW = 0.96; hitH = 1.18; hitD = 0.78;
    } else if (kind === 'stand') {
      const base = box(2.12, 0.11, 1.24, darkMetalMat, 0.035); base.position.y = 0.055; g.add(base);
      const baseGlow = box(1.92, 0.012, 1.06, new THREE.MeshBasicMaterial({ color: 0x1b8fc4, transparent: true, opacity: 0.28, toneMapped: false }), 0.02);
      baseGlow.position.y = 0.118; g.add(baseGlow);
      // cast base bolts and corner pads
      for (const sx of [-0.94, 0.94]) for (const sz of [-0.48, 0.48]) {
        const bolt = cyl(0.045, 0.045, 0.045, 12, metalMat);
        bolt.position.set(sx, 0.125, sz); g.add(bolt);
        const pad = cyl(0.075, 0.075, 0.012, 16, rubberMat);
        pad.position.set(sx, 0.006, sz); g.add(pad);
      }
      const rod = cyl(0.045, 0.052, 2.18, 24, metalMat); rod.position.set(-1.0, 1.12, 0); g.add(rod);
      const rodCap = new THREE.Mesh(new THREE.SphereGeometry(0.052, 18, 12), metalMat); rodCap.position.set(-1.0, 2.21, 0); g.add(rodCap);
      for (let k = 0; k < 5; k++) {
        const thread = torus(0.047, 0.006, metalMat, 20);
        thread.rotation.x = Math.PI / 2; thread.position.set(-1.0, 1.2 + k * 0.17, 0); g.add(thread);
      }
      const clamp1 = box(0.58, 0.085, 0.15, metalMat, 0.025); clamp1.position.set(-0.68, 0.98, 0); g.add(clamp1);
      const arm = box(0.52, 0.045, 0.08, metalMat, 0.02); arm.position.set(-0.54, 1.0, 0); g.add(arm);
      const boss1 = box(0.17, 0.18, 0.17, darkMetalMat, 0.025); boss1.position.set(-1.0, 1.0, 0); g.add(boss1);
      const wing1 = cyl(0.05, 0.05, 0.1, 12, metalMat); wing1.rotation.z = Math.PI / 2; wing1.position.set(-1.18, 1.03, 0); g.add(wing1);
      const boss2 = box(0.15, 0.16, 0.15, darkMetalMat, 0.02); boss2.position.set(-1.0, 1.62, 0); g.add(boss2);
      const arm2 = box(0.42, 0.038, 0.07, metalMat, 0.02); arm2.position.set(-0.79, 1.64, 0); g.add(arm2);
      const jaw2 = box(0.1, 0.16, 0.18, metalMat, 0.025); jaw2.position.set(-0.56, 1.64, 0); g.add(jaw2);
      const wing2 = cyl(0.045, 0.045, 0.09, 12, metalMat); wing2.rotation.z = Math.PI / 2; wing2.position.set(-1.16, 1.67, 0); g.add(wing2);
      const ring = torus(0.72, 0.032, metalMat.clone(), 64); ring.rotation.x = Math.PI / 2; ring.position.set(0, 1.0, 0); g.add(ring);
      g.userData.ring = ring;
      // three radial trivet bars carry the bottom of a beaker without hiding it
      const prongs = [];
      for (let k = 0; k < 3; k++) {
        const ang = k * Math.PI * 2 / 3;
        const prong = box(0.72, 0.032, 0.032, metalMat, 0.01);
        prong.position.set(Math.cos(ang) * 0.36, 1.022, Math.sin(ang) * 0.36);
        prong.rotation.y = -ang;
        g.add(prong);
        prongs.push(prong);
      }
      g.userData.prongs = prongs;
      // a heat-proof gauze pad appears while a beaker is seated, so the ring
      // never shows through the glass or the liquid.
      const pad = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 0.8, 0.024, 48), new THREE.MeshStandardMaterial({ color: 0x414d57, roughness: 0.52, metalness: 0.5 }));
      pad.position.y = 1.05; pad.visible = false; g.add(pad);
      const padTop = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.7, 0.008, 48), new THREE.MeshStandardMaterial({ color: 0x5b6a75, roughness: 0.62, metalness: 0.4 }));
      padTop.position.y = 0.017; pad.add(padTop);
      const padShadow = new THREE.Mesh(new THREE.CircleGeometry(0.56, 40), new THREE.MeshBasicMaterial({ color: 0x263b48, transparent: true, opacity: 0.22, depthWrite: false }));
      padShadow.rotation.x = -Math.PI / 2; padShadow.position.y = 0.026; pad.add(padShadow);
      g.userData.supportPad = pad;
      const knob = cyl(0.085, 0.085, 0.07, 16, darkMetalMat); knob.rotation.z = Math.PI / 2; knob.position.set(-1.25, 1.0, 0); g.add(knob);
      labelY = 2.42; hitW = 2.16; hitH = 2.35; hitD = 1.25;

    } else if (kind === 'tripod') {
      for (let k = 0; k < 3; k++) {
        const leg = cyl(0.028, 0.033, 1.02, 12, metalMat);
        leg.rotation.z = 0.28 * (k === 0 ? 1 : -1);
        leg.rotation.x = k === 2 ? 0.28 : 0;
        leg.position.set(Math.sin(k * 2.09) * 0.38, 0.5, Math.cos(k * 2.09) * 0.38);
        g.add(leg);
      }
      const ring = torus(0.36, 0.028, metalMat, 40); ring.rotation.x = Math.PI / 2; ring.position.y = 1.02; g.add(ring);
      labelY = 1.3; hitW = 0.85; hitH = 1.2; hitD = 0.85;
    } else if (kind === 'gauze') {
      const gauze = box(0.78, 0.025, 0.78, new THREE.MeshStandardMaterial({ color: 0x9aa8b2, roughness: 0.6, metalness: 0.15 }), 0.015);
      gauze.position.y = 0.02; g.add(gauze);
      const patch = new THREE.Mesh(new THREE.PlaneGeometry(0.52, 0.52), new THREE.MeshStandardMaterial({ color: 0xd6e2e8, roughness: 0.8 }));
      patch.rotation.x = -Math.PI / 2; patch.position.y = 0.036; g.add(patch);
      labelY = 0.32; hitW = 0.85; hitH = 0.16; hitD = 0.85;
    } else if (kind === 'dish') {
      const bowl = lathe([[0.02, 0.02], [0.38, 0.02], [0.52, 0.22], [0.55, 0.28], [0.51, 0.3], [0.36, 0.09], [0.02, 0.08]], 48);
      bowl.position.y = 0.02; bowl.renderOrder = 3; g.add(bowl);
      const liq = cyl(0.4, 0.32, 0.035, 40, waterMat); liq.position.y = 0.11; liq.visible = false; liq.userData.base = 0.11; g.add(liq);
      g.userData.liquid = liq;
      labelY = 0.55; hitW = 1.0; hitH = 0.5; hitD = 1.0;
    } else if (kind === 'crucible') {
      const cup = cyl(0.33, 0.28, 0.38, 40, new THREE.MeshPhysicalMaterial({ color: 0xe8edf1, roughness: 0.45, metalness: 0.05 })); cup.position.y = 0.22; g.add(cup);
      const rim = torus(0.33, 0.025, metalMat, 36); rim.rotation.x = Math.PI / 2; rim.position.y = 0.41; g.add(rim);
      const lid = cyl(0.34, 0.33, 0.045, 36, new THREE.MeshPhysicalMaterial({ color: 0xe0e7ec, roughness: 0.35 })); lid.position.y = 0.44; lid.visible = !!a.lid; g.add(lid);
      g.userData.lid = lid;
      labelY = 0.62; hitW = 0.8; hitH = 0.6; hitD = 0.8;
    } else if (kind === 'tube') {
      const t = cyl(0.16, 0.13, 1.15, 36, glassMat); t.position.y = 0.62; t.renderOrder = 4; g.add(t);
      const ball = new THREE.Mesh(new THREE.SphereGeometry(0.145, 28, 20), glassMat); ball.position.y = 0.06; ball.scale.y = 0.8; ball.renderOrder = 4; g.add(ball);
      const rim = torus(0.16, 0.012, glassEdgeMat, 40); rim.rotation.x = Math.PI / 2; rim.position.y = 1.2; rim.renderOrder = 5; g.add(rim);
      const liq = cyl(0.135, 0.12, 0.78, 32, waterMat); liq.position.y = 0.39; liq.visible = false; g.add(liq);
      g.userData.liquid = liq; labelY = 1.5; hitW = 0.4; hitH = 1.45; hitD = 0.4;
    } else if (kind === 'flask') {
      const ball = new THREE.Mesh(new THREE.SphereGeometry(0.46, 48, 32), glassMat); ball.position.y = 0.55; ball.renderOrder = 4; g.add(ball);
      const ballShell = new THREE.Mesh(new THREE.SphereGeometry(0.465, 32, 20), glassShellMat); ballShell.position.y = 0.55; ballShell.renderOrder = 7; g.add(ballShell);
      const neck = cyl(0.16, 0.18, 0.65, 36, glassMat); neck.position.y = 1.0; neck.renderOrder = 4; g.add(neck);
      const rim = torus(0.16, 0.012, glassEdgeMat, 40); rim.rotation.x = Math.PI / 2; rim.position.y = 1.33; rim.renderOrder = 5; g.add(rim);
      const liq = new THREE.Mesh(new THREE.SphereGeometry(0.4, 40, 24, 0, Math.PI * 2, Math.PI * 0.52, Math.PI * 0.48), waterMat);
      liq.position.y = 0.55; liq.visible = false; g.add(liq);
      g.userData.liquid = liq; g.userData.liquidSphere = true; labelY = 1.55; hitW = 0.98; hitH = 1.5; hitD = 0.98;
    } else if (kind === 'conical') {
      const body = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.62, 1.12, 48, 1, true), glassMat);
      body.position.y = 0.62; body.renderOrder = 4; g.add(body);
      const bodyShell = new THREE.Mesh(new THREE.CylinderGeometry(0.174, 0.624, 1.12, 40, 1, true), glassShellMat);
      bodyShell.position.y = 0.62; bodyShell.renderOrder = 7; g.add(bodyShell);
      const neck = cyl(0.17, 0.18, 0.25, 36, glassMat); neck.position.y = 1.3; neck.renderOrder = 4; g.add(neck);
      const bottom = cyl(0.62, 0.62, 0.03, 48, glassMat); bottom.position.y = 0.06; bottom.renderOrder = 4; g.add(bottom);
      const rim = torus(0.17, 0.012, glassEdgeMat, 40); rim.rotation.x = Math.PI / 2; rim.position.y = 1.43; rim.renderOrder = 5; g.add(rim);
      const liq = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.5, 0.55, 40), waterMat);
      liq.position.y = 0.34; liq.visible = false; g.add(liq);
      g.userData.liquid = liq; labelY = 1.65; hitW = 1.3; hitH = 1.55; hitD = 1.3;
    } else if (kind === 'sepfunnel') {
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.42, 48, 32), glassMat);
      bulb.position.y = 0.46; bulb.scale.set(1, 1.12, 1); bulb.renderOrder = 4; g.add(bulb);
      const bulbShell = new THREE.Mesh(new THREE.SphereGeometry(0.425, 32, 20), glassShellMat);
      bulbShell.position.y = 0.46; bulbShell.scale.set(1, 1.12, 1); bulbShell.renderOrder = 7; g.add(bulbShell);
      const neck = cyl(0.11, 0.15, 0.3, 32, glassMat); neck.position.y = 0.92; neck.renderOrder = 4; g.add(neck);
      const rim = torus(0.11, 0.012, glassEdgeMat, 36); rim.rotation.x = Math.PI / 2; rim.position.y = 1.08; rim.renderOrder = 5; g.add(rim);
      const stem = cyl(0.045, 0.07, 0.34, 24, glassMat); stem.position.y = 0.14; stem.renderOrder = 4; g.add(stem);
      const cock = cyl(0.065, 0.065, 0.2, 16, metalMat); cock.rotation.z = Math.PI / 2; cock.position.set(0.17, 0.2, 0); g.add(cock);
      const knob = cyl(0.03, 0.03, 0.08, 12, metalMat); knob.rotation.x = Math.PI / 2; knob.position.set(0.29, 0.2, 0); g.add(knob);
      const liq = new THREE.Mesh(new THREE.SphereGeometry(0.36, 32, 20), waterMat);
      liq.position.y = 0.43; liq.visible = false; g.add(liq); g.userData.liquid = liq;
      labelY = 1.32; hitW = 0.95; hitH = 1.25; hitD = 0.95;
    } else if (kind === 'three') {
      const body = new THREE.Mesh(new THREE.SphereGeometry(0.46, 48, 32), glassMat);
      body.position.y = 0.52; body.renderOrder = 4; g.add(body);
      const bodyShell = new THREE.Mesh(new THREE.SphereGeometry(0.465, 32, 20), glassShellMat);
      bodyShell.position.y = 0.52; bodyShell.renderOrder = 7; g.add(bodyShell);
      const neckDefs = [{ x: 0, y: 1.02, h: 0.42, rz: 0 }, { x: -0.25, y: 0.99, h: 0.34, rz: 0.42 }, { x: 0.25, y: 0.99, h: 0.34, rz: -0.42 }];
      neckDefs.forEach(n => {
        const neck = cyl(0.12, 0.15, n.h, 32, glassMat);
        neck.position.set(n.x, n.y, 0); neck.rotation.z = n.rz; neck.renderOrder = 4; g.add(neck);
        const ring = torus(0.12, 0.012, glassEdgeMat, 36);
        ring.rotation.x = Math.PI / 2; ring.rotation.z = n.rz;
        ring.position.set(n.x + Math.sin(-n.rz) * n.h * 0.5, n.y + Math.cos(n.rz) * n.h * 0.5, 0); ring.renderOrder = 5; g.add(ring);
      });
      const liq = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.37, 0.55, 40), waterMat);
      liq.position.y = 0.4; liq.visible = false; g.add(liq); g.userData.liquid = liq;
      labelY = 1.62; hitW = 1.12; hitH = 1.5; hitD = 1.12;
    } else if (kind === 'longfunnel') {
      const cone = new THREE.Mesh(new THREE.ConeGeometry(0.4, 0.4, 40, 1, true), glassMat);
      cone.rotation.x = Math.PI; cone.position.y = 1.0; cone.renderOrder = 4; g.add(cone);
      const rim = torus(0.4, 0.013, glassEdgeMat, 42); rim.rotation.x = Math.PI / 2; rim.position.y = 1.2; rim.renderOrder = 5; g.add(rim);
      const stem = cyl(0.045, 0.06, 0.92, 20, glassMat); stem.position.y = 0.47; stem.renderOrder = 4; g.add(stem);
      const liq = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.05, 0.62, 16), waterMat);
      liq.position.y = 0.35; liq.visible = false; g.add(liq); g.userData.liquid = liq;
      labelY = 1.48; hitW = 0.86; hitH = 1.48; hitD = 0.86;
    } else if (kind === 'gasjar') {
      const jar = cyl(0.55, 0.55, 1.25, 48, glassMat); jar.position.y = 0.68; jar.renderOrder = 4; g.add(jar);
      const bottom = cyl(0.55, 0.55, 0.03, 48, glassMat); bottom.position.y = 0.06; bottom.renderOrder = 4; g.add(bottom);
      const rim = torus(0.56, 0.015, glassEdgeMat, 48); rim.rotation.x = Math.PI / 2; rim.position.y = 1.32; rim.renderOrder = 5; g.add(rim);
      for (let k = 0; k < 4; k++) {
        const mark = torus(0.552, 0.003, new THREE.MeshBasicMaterial({ color: 0xd7f2fa, transparent: true, opacity: 0.58 }), 32);
        mark.rotation.x = Math.PI / 2; mark.position.y = 0.35 + k * 0.24; mark.renderOrder = 6; g.add(mark);
      }
      const cover = box(0.64, 0.018, 0.64, new THREE.MeshPhysicalMaterial({
        color: 0xd9f2fb, transparent: true, opacity: 0.22, roughness: 0.06,
        envMapIntensity: 2.0, clearcoat: 1, depthWrite: false
      }), 0.01);
      cover.position.set(0.02, 1.37, 0); cover.rotation.z = 0.035; cover.renderOrder = 6; g.add(cover);
      const gas = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 1.05, 40, 1, true), makeGasMaterial());
      gas.position.y = 0.66; gas.visible = false; g.add(gas);
      g.userData.gas = gas; labelY = 1.62; hitW = 1.18; hitH = 1.45; hitD = 1.18;
    } else if (kind === 'stopper') {
      const stopperMat = new THREE.MeshStandardMaterial({ color: 0x2b2a2e, roughness: 0.94, metalness: 0.02 });
      const body = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.3, 0.34, 32), stopperMat);
      body.position.y = 0.18; g.add(body);
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.33, 0.33, 0.085, 32), stopperMat);
      cap.position.y = 0.39; g.add(cap);
      const capRing = torus(0.325, 0.012, new THREE.MeshStandardMaterial({ color: 0x4a494e, roughness: 0.86 }), 32);
      capRing.rotation.x = Math.PI / 2; capRing.position.y = 0.435; g.add(capRing);
      const bore = cyl(0.042, 0.048, 0.3, 16, glassMat);
      bore.position.y = 0.54; bore.renderOrder = 5; g.add(bore);
      labelY = 0.88; hitW = 0.72; hitH = 0.78; hitD = 0.72;
    } else if (kind === 'rack') {
      const base = box(1.55, 0.08, 0.55, whiteMat, 0.03); base.position.y = 0.05; g.add(base);
      const rail1 = box(1.5, 0.06, 0.07, metalMat, 0.02); rail1.position.set(0, 0.55, -0.2); g.add(rail1);
      const rail2 = rail1.clone(); rail2.position.z = 0.2; g.add(rail2);
      const tubeColors = [0x8fd3e2, 0xdfbe72, 0x91c79a, 0xd58f8a, 0xa9a0d4];
      for (let k = 0; k < 5; k++) {
        const x = -0.56 + k * 0.28;
        const t = cyl(0.085, 0.078, 0.98, 24, glassMat); t.position.set(x, 0.56, 0); t.renderOrder = 4; g.add(t);
        const rim = torus(0.085, 0.008, glassEdgeMat, 24); rim.rotation.x = Math.PI / 2; rim.position.set(x, 1.04, 0); rim.renderOrder = 5; g.add(rim);
        const tl = cyl(0.07, 0.065, 0.32, 20, new THREE.MeshPhysicalMaterial({
          color: tubeColors[k], transparent: true, opacity: 0.5, roughness: 0.1, depthWrite: false
        }));
        tl.position.set(x, 0.34, 0); tl.renderOrder = 6; g.add(tl);
        const cap = cyl(0.032, 0.035, 0.05, 12, plasticWhite); cap.position.set(x, 0.28, 0); g.add(cap);
      }
      labelY = 1.3; hitW = 1.65; hitH = 1.25; hitD = 0.65;
    } else if (kind === 'trough') {
      const outer = box(1.85, 0.62, 1.35, metalMat, 0.08); outer.position.y = 0.32; g.add(outer);
      const inner = box(1.65, 0.12, 1.15, new THREE.MeshStandardMaterial({ color: 0x6f8797, roughness: 0.28, metalness: 0.65 }), 0.05); inner.position.y = 0.58; g.add(inner);
      const water = new THREE.Mesh(new THREE.PlaneGeometry(1.55, 1.05), new THREE.MeshPhysicalMaterial({ color: 0x91d5e2, transparent: true, opacity: 0.44, roughness: 0.08, depthWrite: false }));
      water.rotation.x = -Math.PI / 2; water.position.y = 0.62; g.add(water); g.userData.water = water;
      labelY = 0.95; hitW = 1.95; hitH = 0.9; hitD = 1.45;
    } else if (kind === 'cylinder') {
      const base = box(0.58, 0.1, 0.58, whiteMat, 0.04); base.position.y = 0.05; g.add(base);
      const baseFoot = torus(0.23, 0.015, metalMat, 32); baseFoot.rotation.x = Math.PI / 2; baseFoot.position.y = 0.105; g.add(baseFoot);
      const body = cyl(0.18, 0.22, 1.5, 40, glassMat); body.position.y = 0.85; body.renderOrder = 4; g.add(body);
      const rim = torus(0.18, 0.01, glassEdgeMat, 36); rim.rotation.x = Math.PI / 2; rim.position.y = 1.6; rim.renderOrder = 5; g.add(rim);
      const spout = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.12, 10, 1, true), glassEdgeMat);
      spout.rotation.z = -Math.PI / 2; spout.position.set(-0.2, 1.59, 0); spout.renderOrder = 5; g.add(spout);
      for (let k = 0; k < 10; k++) {
        const yy = 0.28 + k * 0.13;
        const rr = 0.22 + (0.18 - 0.22) * ((yy - 0.1) / 1.5);
        const mark = torus(rr + 0.002, 0.0035, new THREE.MeshBasicMaterial({ color: 0xd7f2fa, transparent: true, opacity: 0.62 }), 28);
        mark.rotation.x = Math.PI / 2; mark.position.y = yy; mark.renderOrder = 6; g.add(mark);
      }
      const scale = plate('250 mL', 0.22, 0.09, { bg: '#eaf2f4', fg: '#446677', size: 34, border: false });
      scale.position.set(0, 1.02, 0.205); scale.rotation.x = -0.06; g.add(scale);
      const liq = cyl(0.155, 0.19, 1.15, 32, waterMat); liq.position.y = 0.67; liq.visible = false; g.add(liq); g.userData.liquid = liq;
      labelY = 1.85; hitW = 0.58; hitH = 1.75; hitD = 0.58;
    } else if (kind === 'thermometer') {
      const stem = cyl(0.035, 0.035, 1.35, 16, glassMat); stem.position.y = 0.72; stem.renderOrder = 4; g.add(stem);
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.09, 20, 16), new THREE.MeshPhysicalMaterial({ color: 0xe84d46, roughness: 0.18, transparent: true, opacity: 0.85 })); bulb.position.y = 0.09; g.add(bulb);
      const red = cyl(0.012, 0.012, 0.62, 8, new THREE.MeshBasicMaterial({ color: 0xe84d46 })); red.position.y = 0.45; g.add(red);
      const backing = box(0.075, 1.18, 0.012, new THREE.MeshPhysicalMaterial({ color: 0xf3f7f8, roughness: 0.4, clearcoat: 0.4 }), 0.01);
      backing.position.set(0, 0.76, 0.02); g.add(backing);
      for (let k = 0; k < 10; k++) {
        const tick = box(k % 5 === 0 ? 0.05 : 0.03, 0.004, 0.004, new THREE.MeshBasicMaterial({ color: 0x465b66 }), 0.001);
        tick.position.set(k % 5 === 0 ? 0.012 : 0.022, 0.28 + k * 0.095, 0.028); g.add(tick);
      }
      labelY = 1.6; hitW = 0.24; hitH = 1.5; hitD = 0.24;
    } else if (kind === 'spoon') {
      const handle = cyl(0.035, 0.045, 1.2, 12, metalMat); handle.rotation.z = Math.PI / 2.7; handle.position.set(0.3, 0.62, 0); g.add(handle);
      const cup = new THREE.Mesh(new THREE.SphereGeometry(0.14, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.55), metalMat); cup.position.set(-0.3, 0.3, 0); g.add(cup);
      labelY = 1.05; hitW = 1.0; hitH = 1.0; hitD = 0.4;
    } else if (kind === 'balance') {
      const base = box(1.16, 0.14, 0.76, metalMat, 0.04); base.position.y = 0.075; g.add(base);
      for (const sx of [-0.46, 0.46]) for (const sz of [-0.28, 0.28]) {
        const foot = cyl(0.045, 0.05, 0.035, 12, rubberMat); foot.position.set(sx, 0.005, sz); g.add(foot);
      }
      const deck = box(1.02, 0.055, 0.62, new THREE.MeshStandardMaterial({ color: 0xb9c6ce, roughness: 0.22, metalness: 0.55 }), 0.02);
      deck.position.y = 0.16; g.add(deck);
      // analytical draft shield: three glass walls and a top panel
      const shieldMat = new THREE.MeshPhysicalMaterial({
        color: 0xd5f1fb, transparent: true, opacity: 0.12, roughness: 0.05,
        metalness: 0, envMapIntensity: 2.4, clearcoat: 1, depthWrite: false, side: THREE.DoubleSide
      });
      const backGlass = box(1.0, 0.86, 0.018, shieldMat, 0.01); backGlass.position.set(0, 0.63, -0.29); g.add(backGlass);
      for (const side of [-1, 1]) {
        const sideGlass = box(0.018, 0.86, 0.55, shieldMat, 0.01); sideGlass.position.set(side * 0.49, 0.63, 0); g.add(sideGlass);
      }
      const topGlass = box(1.0, 0.018, 0.55, shieldMat, 0.01); topGlass.position.set(0, 1.06, 0); g.add(topGlass);
      const frontDoor = box(0.9, 0.52, 0.015, shieldMat, 0.01); frontDoor.position.set(0, 0.42, 0.3); g.add(frontDoor);
      const doorHandle = cyl(0.012, 0.012, 0.16, 8, metalMat);
      doorHandle.rotation.z = Math.PI / 2; doorHandle.position.set(0, 0.66, 0.325); g.add(doorHandle);
      const pan = cyl(0.27, 0.27, 0.025, 32, metalMat); pan.position.y = 0.58; g.add(pan);
      const panPost = cyl(0.035, 0.045, 0.36, 12, metalMat); panPost.position.y = 0.36; g.add(panPost);
      const level = cyl(0.06, 0.06, 0.012, 20, new THREE.MeshBasicMaterial({ color: 0x8fe7bd }));
      level.position.set(-0.4, 0.19, 0.31); g.add(level);
      const display = plate('0.000 g', 0.35, 0.13, { bg: '#10251f', fg: '#8cf0bf', size: 46, border: false });
      display.position.set(0.23, 0.2, 0.386); g.add(display);
      for (let k = 0; k < 3; k++) {
        const btn = cyl(0.025, 0.025, 0.015, 12, k === 0 ? safetyRed : darkMetalMat);
        btn.rotation.x = Math.PI / 2; btn.position.set(-0.08 + k * 0.07, 0.19, 0.386); g.add(btn);
      }
      const brand = plate('ANALYTICAL', 0.34, 0.055, { bg: '#17242c', fg: '#9fb9c4', size: 28, border: false });
      brand.position.set(0, 0.11, 0.386); g.add(brand);
      labelY = 1.42; hitW = 1.35; hitH = 1.2; hitD = 0.9;
    } else if (kind === 'rod') {
      const rod = cyl(0.035, 0.035, 1.7, 16, glassMat); rod.rotation.z = Math.PI / 2; rod.position.y = 0.18; rod.renderOrder = 4; g.add(rod);
      labelY = 0.45; hitW = 1.75; hitH = 0.3; hitD = 0.3;
    } else if (kind === 'dropper') {
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.14, 24, 18), new THREE.MeshStandardMaterial({ color: 0xc9d6df, roughness: 0.55 })); bulb.position.y = 0.66; g.add(bulb);
      const stem = cyl(0.035, 0.025, 0.72, 16, glassMat); stem.position.y = 0.26; stem.renderOrder = 4; g.add(stem);
      const tip = cyl(0.012, 0.025, 0.14, 12, glassMat); tip.position.y = -0.13; g.add(tip);
      labelY = 0.95; hitW = 0.35; hitH = 0.9; hitD = 0.35;
    } else if (kind === 'delivery') {
      // rendered by updateDelivery(); keep a hit volume here
      labelY = 0.8; hitW = 0.8; hitH = 0.6; hitD = 0.8;
    } else {
      const fallback = box(0.6, 0.6, 0.6, whiteMat, 0.05); fallback.position.y = 0.3; g.add(fallback);
      labelY = 0.8;
    }

    if (kind !== 'delivery') {
      const hit = new THREE.Mesh(new THREE.BoxGeometry(hitW, hitH, hitD), hitMat);
      hit.position.y = hitH / 2 + 0.03;
      hit.userData = { type: 'app', uid: a.uid };
      g.add(hit);
      pickables.push(hit);
    }
    const lbl = addAppLabel(g, lab.appDefs[kind] ? lab.appDefs[kind].name : kind, labelY);
    shadowBlob(g, Math.max(0.38, hitW * 0.48), 0.13);
    g.userData.type = 'app';
    g.userData.uid = a.uid;
    g.userData.kind = kind;
    g.userData.label = lbl;
    appGroup.add(g);
    appModels.set(a.uid, { group: g, kind, def: lab.appDefs[kind], labelY, label: lbl, hitW, hitD, bump: 0, bumpCd: 0 });
    return g;
  }

  function rebuildApps() {
    appGroup.clear();
    appModels.clear();
    for (let i = pickables.length - 1; i >= 0; i--) if (pickables[i].userData.type === 'app') pickables.splice(i, 1);
    state.apparatus.forEach(a => {
      if (a.kind === 'delivery') return;
      buildApp(a);
    });
    // delivery tubes drawn as global curves
    updateDelivery(true);
  }

  const deliveryGroup = new THREE.Group();
  scene.add(deliveryGroup);
  const tubeHandleGroup = new THREE.Group();
  scene.add(tubeHandleGroup);
  const tubeHandleHits = [];
  const tubeRingMat = new THREE.MeshBasicMaterial({ color: 0x6de6ff, transparent: true, opacity: 0.92, depthWrite: false, toneMapped: false });
  const tubeRingLinkedMat = new THREE.MeshBasicMaterial({ color: 0x65ffd2, transparent: true, opacity: 0.95, depthWrite: false, toneMapped: false });
  const tubeGlassMat = new THREE.MeshStandardMaterial({
    color: 0x9ee9ff, emissive: 0x063848, emissiveIntensity: 0.7,
    roughness: 0.12, metalness: 0.02, transparent: true, opacity: 0.52,
    depthWrite: false, side: THREE.DoubleSide
  });
  const tubeCoreMat = new THREE.MeshBasicMaterial({
    color: 0xe4fbff, transparent: true, opacity: 0.38, depthWrite: false
  });
  const tubeFlowCoreMat = new THREE.MeshBasicMaterial({
    color: 0x8ef4ff, transparent: true, opacity: 0.78, depthWrite: false
  });
  const deliveryFlames = [];
  const tubeSnapMarker = new THREE.Mesh(
    new THREE.TorusGeometry(0.18, 0.02, 8, 32),
    new THREE.MeshBasicMaterial({ color: 0x64f5ff, transparent: true, opacity: 0.95, depthWrite: false, toneMapped: false })
  );
  tubeSnapMarker.rotation.x = Math.PI / 2;
  tubeSnapMarker.visible = false;
  scene.add(tubeSnapMarker);
  let lastTubeSig = '';

  function portPoint(uid) {
    if (typeof uid === 'string' && uid.indexOf('beaker-') === 0) {
      const id = parseInt(uid.slice(7), 10);
      const b = state.beakers.find(x => x.id === id);
      return b ? new THREE.Vector3(mapX(b.deskX), 1.72 + (b.supportUid ? 0.999 : 0), mapZ(b.deskY)) : null;
    }
    const a = state.apparatus.find(x => x.uid === uid);
    if (!a) return null;
    const h = (a.kind === 'gasjar' || a.kind === 'trough' || a.kind === 'flask' || a.kind === 'conical' || a.kind === 'tube' || a.kind === 'three' || a.kind === 'sepfunnel' || a.kind === 'longfunnel') ? 1.5 : 1.0;
    return new THREE.Vector3(mapX(a.x), h, mapZ(a.y));
  }

  function freeTubePoint(t, end) {
    const f = t['free' + end];
    if (f) return new THREE.Vector3(mapX(f.x), 0.82, mapZ(f.y));
    const fx = Math.max(3, Math.min(97, t.x + (end === 'A' ? -5 : 5)));
    return new THREE.Vector3(mapX(fx), 0.82, mapZ(t.y));
  }

  function clearTubeHandles() {
    for (let i = tubeHandleHits.length - 1; i >= 0; i--) {
      const idx = pickables.indexOf(tubeHandleHits[i]);
      if (idx >= 0) pickables.splice(idx, 1);
    }
    tubeHandleHits.length = 0;
    tubeHandleGroup.clear();
  }

  function addTubeHandle(t, end, point, linked) {
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(0.105, 0.022, 8, 24),
      linked ? tubeRingLinkedMat : tubeRingMat
    );
    ring.position.copy(point);
    ring.rotation.x = Math.PI / 2;
    ring.renderOrder = 8;
    tubeHandleGroup.add(ring);
    const hit = new THREE.Mesh(new THREE.SphereGeometry(0.27, 10, 8), hitMat);
    hit.position.copy(point);
    hit.userData = {
      type: 'tubeEnd',
      uid: t.uid,
      end: end,
      label: (lab.appDefs.delivery || {}).name || '导管'
    };
    tubeHandleGroup.add(hit);
    pickables.push(hit);
    tubeHandleHits.push(hit);
  }

  function addDeliveryFlame(t, point) {
    const freeEnd = !t.tubeA ? 'A' : (!t.tubeB ? 'B' : null);
    if (!freeEnd) return;
    const p = point || freeTubePoint(t, freeEnd);
    const fg = new THREE.Group();
    fg.position.copy(p);
    fg.position.y += 0.02;
    const flame = flameSprite(0.54, 0.82);
    flame.position.y = 0.34;
    flame.renderOrder = 10;
    fg.add(flame);
    const light = new THREE.PointLight(0xffa23d, 1.35, 1.7, 2);
    light.position.y = 0.24;
    fg.add(light);
    deliveryGroup.add(fg);
    deliveryFlames.push({ group: fg, flame: flame, light: light, seed: Math.random() * 10 });
  }

  function updateDelivery(force) {
    const tubes = [];
    for (let i = 0; i < state.apparatus.length; i++) {
      const a = state.apparatus[i];
      if (a.kind === 'delivery') tubes.push(a);
    }
    const benchSig = state.beakers.map(b => b.deskX + ',' + b.deskY + ',' + (b.supportUid || '')).join(';');
    const appSig = state.apparatus.map(a => a.uid + ',' + a.x + ',' + a.y).join(';');
    let sig = benchSig + '|' + appSig;
    for (let i = 0; i < tubes.length; i++) {
      const t = tubes[i];
      const fa = t.freeA ? (t.freeA.x + ',' + t.freeA.y) : '-';
      const fb = t.freeB ? (t.freeB.x + ',' + t.freeB.y) : '-';
      sig += '|' + t.uid + ':' + (t.tubeA || '') + ':' + (t.tubeB || '') + ':' + t.x + ':' + t.y + ':' + fa + ':' + fb + ':' + (t.flowing ? 1 : 0) + ':' + (t.burning ? 1 : 0) + ':' + (t.burnGas || '');
    }
    if (!force && sig === lastTubeSig) return;
    lastTubeSig = sig;
    deliveryGroup.clear();
    deliveryFlames.length = 0;
    clearTubeHandles();
    tubes.forEach(t => {
      const p1 = t.tubeA ? portPoint(t.tubeA) : null;
      const p2 = t.tubeB ? portPoint(t.tubeB) : null;
      const e1 = p1 || freeTubePoint(t, 'A');
      const e2 = p2 || freeTubePoint(t, 'B');
      let curve;
      if (p1 && p2) {
        const mid = p1.clone().add(p2).multiplyScalar(0.5);
        mid.y = Math.max(p1.y, p2.y) + 0.65;
        curve = new THREE.CatmullRomCurve3([p1, mid, p2]);
      } else {
        const mid = e1.clone().add(e2).multiplyScalar(0.5);
        mid.y = Math.max(e1.y, e2.y) + 0.62;
        curve = new THREE.CatmullRomCurve3([e1, mid, e2]);
      }
      const geo = new THREE.TubeGeometry(curve, 48, 0.05, 10, false);
      const tube = new THREE.Mesh(geo, tubeGlassMat);
      tube.renderOrder = 5;
      deliveryGroup.add(tube);
      const core = new THREE.Mesh(geo, t.flowing ? tubeFlowCoreMat : tubeCoreMat);
      core.scale.setScalar(0.55);
      core.renderOrder = 6;
      deliveryGroup.add(core);
      if (p1) {
        const ring = torus(0.075, 0.012, glassEdgeMat, 24); ring.position.copy(p1); ring.rotation.x = Math.PI / 2; deliveryGroup.add(ring);
      }
      if (p2) {
        const ring = torus(0.075, 0.012, glassEdgeMat, 24); ring.position.copy(p2); ring.rotation.x = Math.PI / 2; deliveryGroup.add(ring);
      }
      addTubeHandle(t, 'A', e1, !!p1);
      addTubeHandle(t, 'B', e2, !!p2);
      if (t.burning) addDeliveryFlame(t);
    });
  }

  const TUBE_PORT_KINDS = { gasjar: 1, trough: 1, tube: 1, flask: 1, conical: 1 };
  function tubePortCandidates(excludeUid) {
    const rect = renderer.domElement.getBoundingClientRect();
    const list = [];
    const add = (uid, label, point) => {
      if (!point || uid === excludeUid) return;
      const v = point.clone().project(camera);
      if (v.z < -1 || v.z > 1) return;
      list.push({
        uid, label, point,
        sx: rect.left + (v.x * 0.5 + 0.5) * rect.width,
        sy: rect.top + (-v.y * 0.5 + 0.5) * rect.height
      });
    };
    state.beakers.forEach(b => add('beaker-' + b.id, '烧杯 ' + b.name, portPoint('beaker-' + b.id)));
    state.apparatus.forEach(a => {
      if (a.kind === 'delivery' || !TUBE_PORT_KINDS[a.kind]) return;
      add(a.uid, (lab.appDefs[a.kind] || {}).name || a.kind, portPoint(a.uid));
    });
    return list;
  }

  function nearestTubePortClient(clientX, clientY, excludeUid) {
    const list = tubePortCandidates(excludeUid);
    let best = null;
    list.forEach(p => {
      const d = Math.hypot(p.sx - clientX, p.sy - clientY);
      if (d <= 76 && (!best || d < best.d)) best = { ...p, d };
    });
    return best;
  }

  function tubeOtherUid(t, end) {
    return end === 'A' ? t.tubeB : t.tubeA;
  }

  rebuildApps();
  appSig = state.apparatus.map(a => a.uid + ':' + a.kind).join('|');

  // more readable depth layout for the 3D bench
  const beakerSpots = [[20, 50], [50, 50], [88, 64]];
  state.beakers.forEach((b, i) => {
    b.deskX = beakerSpots[i][0];
    b.deskY = beakerSpots[i][1];
  });
  const appSpots = {
    lamp: [18, 86], stand: [73, 12], rack: [8, 70],
    rod: [52, 88], gasjar: [62, 40], stopper: [48, 84],
    flask: [40, 18], conical: [55, 15]
  };
  state.apparatus.forEach(a => {
    if (appSpots[a.kind] && !a.parentUid) {
      a.x = appSpots[a.kind][0];
      a.y = appSpots[a.kind][1];
    }
  });
  lab.sync();
  updateDelivery(true);

  /* ---------- state updates ---------- */
  const tmpColor = new THREE.Color();
  const liquidBlue = new THREE.Color(0x2fc3dd);
  const whiteColor = new THREE.Color(0xffffff);
  const METALS = new Set(['Fe', 'Zn', 'Mg', 'Cu', 'Ag', 'Al']);
  const SOLID_PALETTE = { Fe: 0x8e99a4, Zn: 0xaeb8c2, Mg: 0xd6dfe6, Cu: 0xb96a3f, Ag: 0xd8dde2, Al: 0xc8d0d6, Na: 0xd8dde3, CaCO3: 0xd9dde2, CuO: 0x3a3a42, MnO2: 0x332f2c };
  const PRECIP_PALETTE = {
    CaCO3: 0xf2f4f5, AgCl: 0xf7f7f7, BaSO4: 0xf4f4f4,
    'Cu(OH)2': 0x2f8fd0, 'Fe(OH)3': 0x9a4a2f, Fe2O3: 0x9a4a2f,
    Cu: 0xb96a3f, CuCO3: 0x55a68e, BaCO3: 0xf4f4f4,
    MgOH2: 0xffffff, Ag2O: 0x6b5546
  };
  const extraBySolid = new Map();
  (window.__EXTRA_REAGENTS__ || []).forEach(r => {
    if (r.solid && !extraBySolid.has(r.solid)) extraBySolid.set(r.solid, r);
  });
  let appIndex = new Map();
  let supportedUids = new Set();
  function setLabelHTML(m, key, html) {
    if (m.labelKey !== key) {
      m.labelKey = key;
      m.label.el.innerHTML = html;
    }
  }
  function updateBeakerModel(m, b, t) {
    const g = m.group;
    let wx = mapX(b.deskX), wz = mapZ(b.deskY), targetY = TOP_Y;
    if (b.supportUid) {
      const stand = appIndex.get(b.supportUid);
      if (stand && stand.kind === 'stand') {
        wx = mapX(stand.x); wz = mapZ(stand.y);
        targetY = TOP_Y + 0.999;
        b.deskX = stand.x; b.deskY = stand.y;
      } else {
        b.supportUid = null;
      }
    }
    if (typeof m.renderY !== 'number') m.renderY = targetY;
    if (b.supportUid && !m.wasSupported) m.renderY = targetY;
    m.wasSupported = !!b.supportUid;
    m.renderY += (targetY - m.renderY) * 0.18;
    g.position.set(wx, m.renderY, wz);
    const broken = !!b.broken;
    if (m.broken !== broken) {
      m.broken = broken;
      m.glassParts.forEach(part => { part.visible = !broken; });
      m.shards.visible = broken;
      m.breakFlash.visible = false;
      m.breakLight.visible = broken;
      m.breakLight.intensity = 0;
      if (broken) {
        m.breakAtT = t;
        m.liquid.visible = false;
        m.surface.visible = false;
        m.meniscus.visible = false;
        m.gasHaze.visible = false;
        m.gasMotes.visible = false;
        m.steam.visible = false;
        m.bubbles.forEach(bu => { bu.m.visible = false; });
        m.mirror.visible = false;
        m.mirrorRim.visible = false;
        m.mirrorBottom.visible = false;
        m.precipSpecks.visible = false;
        m.precipMound.visible = false;
      }
    }
    if (broken) {
      const age = Math.max(0, t - m.breakAtT);
      const settle = Math.min(1, age / 0.82);
      m.shards.children.forEach((sh, k) => {
        const u = sh.userData;
        const spread = 0.22 + settle * 1.75;
        sh.position.set(
          u.dx * spread,
          0.10 + Math.sin(Math.min(1, age / 0.5) * Math.PI) * u.dy * 0.9 + Math.sin(age * 8 + u.rot) * 0.018 * (1 - settle),
          u.dz * spread
        );
        sh.rotation.set(u.rot + age * u.spin, u.rot * 0.7, u.spin * 0.25);
      });
      const flashAge = age / 0.62;
      m.breakFlash.visible = flashAge < 1;
      if (m.breakFlash.visible) {
        m.breakFlash.scale.setScalar(0.8 + flashAge * 5.2);
        m.breakFlash.material.opacity = (1 - flashAge) * 0.78;
      }
      m.breakLight.intensity = Math.max(0, 1 - age / 0.58) * 7.5;
      setLabelHTML(m, b.name + '|broken', '烧杯 <b>' + b.name + '</b> · <b>已炸裂</b>');
      m.label.el.classList.toggle('selected', state.selected === b.id);
      return;
    }
    const fill = clamp(b.vol / 250, 0, 1);
    const h = 1.08;
    const lh = Math.max(0.018, h * fill);
    m.liquid.visible = b.vol > 0.25;
    m.liquid.scale.y = lh / h;
    m.liquid.position.y = 0.12 + lh / 2;
    m.surface.visible = b.vol > 0.25;
    m.surface.position.y = 0.12 + lh;
    m.meniscus.visible = b.vol > 0.25;
    m.meniscus.position.y = 0.12 + lh;
    const c = b.vis && b.vis.color ? b.vis.color : [190, 235, 245];
    tmpColor.setRGB(c[0] / 255, c[1] / 255, c[2] / 255, THREE.SRGBColorSpace);
    if (b.water) tmpColor.set(0x2fc3dd);
    else tmpColor.lerp(liquidBlue, b.vis && b.vis.color ? 0.10 : 0.34);
    m.liquid.material.uniforms.uColor.value.copy(tmpColor);
    m.liquid.material.uniforms.uDeep.value.copy(tmpColor).multiplyScalar(0.24);
    m.liquid.material.uniforms.uOpacity.value = 0.86;
    m.liquid.material.uniforms.uTime.value = t;
    m.surface.material.uniforms.uColor.value.copy(tmpColor).lerp(whiteColor, 0.32);
    m.surface.material.uniforms.uOpacity.value = 0.94;
    m.surface.material.uniforms.uTime.value = t;
    m.meniscus.material.color.copy(tmpColor).lerp(whiteColor, 0.34);
    m.meniscus.material.opacity = 0.68;

    const hot = b.temp > 45;
    const boil = b.temp > 84 || b.fizz > 0.08;
    m.bubbles.forEach((bu, k) => {
      bu.m.visible = boil && b.vol > 2;
      if (!bu.m.visible) return;
      const ph = (t * bu.sp + bu.ph) % 1;
      const y = 0.13 + (1 - ph) * lh;
      bu.m.position.set(Math.sin(t * 1.6 + bu.ph) * 0.24, y, Math.cos(t * 1.3 + bu.ph) * 0.2);
      bu.m.scale.setScalar(0.7 + ph * 0.9);
    });

    // Gas phase: a tinted, slow-moving haze in the headspace plus a few
    // suspended motes. It deliberately sits behind the glass highlight.
    if (m.rev !== b.rev) {
      m.rev = b.rev;
      m.gasKeys = Object.keys(b.gas || {}).filter(k => b.gas[k] > 1e-5);
      m.solidKeys = Object.keys(b.solids || {}).filter(k => b.solids[k] > 1e-4);
      m.precipKeys = Object.keys(b.precip || {}).filter(k => k !== 'Ag' && b.precip[k] > 1e-4);
    }
    const gasKeys = m.gasKeys || [];
    let gasTotal = 0;
    let gasMain = '';
    for (let k = 0; k < gasKeys.length; k++) {
      const key = gasKeys[k];
      if (b.gas[key] > gasTotal) { gasTotal = b.gas[key]; gasMain = key; }
    }
    const showGas = gasKeys.length > 0 && b.vol > 0.25;
    m.gasHaze.visible = showGas;
    m.gasMotes.visible = showGas;
    if (showGas) {
      const head = Math.max(0.16, h - lh);
      const hazeH = Math.min(0.95, Math.max(0.14, head * 0.92));
      const tint = gasTint(gasMain);
      m.gasHaze.scale.y = hazeH;
      m.gasHaze.position.y = 0.09 + lh + hazeH * 0.5;
      m.gasHaze.material.color.setHex(tint);
      m.gasHaze.material.opacity = clamp(0.42 + gasTotal * 2.0, 0.42, 0.58);
      m.gasMotes.material.color.setHex(tint).lerp(whiteColor, 0.10);
      m.gasMotes.material.opacity = 0.58 + Math.min(0.2, gasTotal * 3.0);
      const gpos = m.gasMotes.geometry.attributes.position;
      for (let k = 0; k < m.gasMoteSeeds.length; k++) {
        const seed = m.gasMoteSeeds[k];
        const rise = ((seed.y + t * seed.sp) % 1 + 1) % 1;
        gpos.setXYZ(
          k,
          seed.x + Math.sin(t * 0.7 + seed.ph) * 0.06,
          0.09 + lh + rise * hazeH,
          seed.z + Math.cos(t * 0.6 + seed.ph) * 0.045
        );
      }
      gpos.needsUpdate = true;
    }

    const steamOn = b.temp > 55 || !!b.steam;
    m.steam.visible = steamOn && b.vol > 0;
    if (m.steam.visible) {
      const pos = m.steam.geometry.attributes.position;
      const speed = 0.08 + clamp((b.temp - 50) / 60, 0, 1) * 0.2;
      for (let k = 0; k < pos.count; k++) {
        let y = pos.getY(k) + speed * 0.016;
        if (y > 1.85) y = 1.05 + Math.random() * 0.2;
        pos.setY(k, y);
        pos.setX(k, pos.getX(k) + Math.sin(t * 1.3 + k) * 0.0008);
      }
      pos.needsUpdate = true;
      m.steam.material.opacity = clamp((b.temp - 48) / 70, 0, 0.42) * (b.vol > 0 ? 1 : 0);
    }

    if (m.mirror) {
      m.mirror.visible = !!b.mirror;
      m.mirrorRim.visible = !!b.mirror;
      m.mirrorBottom.visible = !!b.mirror;
    }

    const solidKeys = m.solidKeys || [];
    const solidSig = solidKeys.length + ':' + (b.rev || 0);
    if (m.solidSig !== solidSig) {
      m.solidSig = solidSig;
      const visibleBits = Math.min(Q.solidBits, Math.max(4, solidKeys.length * 4));
      let mainSolid = '';
      let mainAmt = 0;
      solidKeys.forEach(k => { if (b.solids[k] > mainAmt) { mainAmt = b.solids[k]; mainSolid = k; } });
      const mainRec = extraBySolid.get(mainSolid);
      const mainColor = SOLID_PALETTE[mainSolid] || (mainRec && mainRec.color ? new THREE.Color(mainRec.color).getHex() : 0xd6c69a);
      m.sedimentBed.visible = solidKeys.length > 0;
      m.sedimentBed.material.color.setHex(mainColor);
      m.sedimentBed.material.roughness = METALS.has(mainSolid) ? 0.34 : 0.8;
      m.sedimentBed.material.metalness = METALS.has(mainSolid) ? 0.58 : 0.04;
      m.solidBits.forEach((bit, k) => {
        bit.visible = k < visibleBits;
        if (!bit.visible) return;
        const key = solidKeys[k % solidKeys.length];
        const rec = extraBySolid.get(key);
        const isMetal = METALS.has(key);
        bit.material.color.setHex(SOLID_PALETTE[key] || (rec && rec.color ? new THREE.Color(rec.color).getHex() : 0xd6c69a));
        bit.material.metalness = isMetal ? 0.58 : 0.03;
        bit.material.roughness = isMetal ? 0.34 : 0.76;
        const ang = k * 2.399;
        const rr = 0.10 + ((k * 7) % 5) * 0.035;
        bit.position.set(Math.cos(ang) * rr, 0.018 + ((k * 3) % 4) * 0.015, Math.sin(ang) * rr);
        bit.scale.setScalar(0.78 + ((k * 5) % 4) * 0.16);
      });
    }

    if (m.precipLayer) {
      const precipKeys = m.precipKeys || [];
      let pTot = 0;
      let pKey = '';
      precipKeys.forEach(k => {
        if (b.precip[k] > pTot) { pTot = b.precip[k]; pKey = k; }
      });
      m.precipLayer.visible = pTot > 1e-4;
      m.precipMound.visible = pTot > 1e-4;
      m.precipSpecks.visible = pTot > 1e-4;
      if (m.precipLayer.visible) {
        const tint = PRECIP_PALETTE[pKey] || 0xf0f2f3;
        m.precipLayer.material.color.setHex(tint);
        m.precipLayer.material.opacity = 0.56;
        const ph = Math.min(0.26, 0.025 + pTot * 5.5);
        m.precipLayer.scale.y = ph / 0.12;
        m.precipLayer.position.y = 0.075 + ph / 2;
        m.precipMound.material.color.setHex(tint);
        m.precipMound.material.roughness = pKey === 'Fe2O3' || pKey === 'Cu' ? 0.5 : 0.78;
        m.precipMound.scale.y = clamp(0.08 + ph * 1.25, 0.1, 0.34);
        m.precipMound.position.y = 0.073;
        m.precipSpecks.children.forEach((grain, k) => {
          grain.material.color.setHex(tint);
          grain.material.roughness = 0.72;
          grain.scale.setScalar(0.7 + ((k * 3) % 4) * 0.12);
        });
        m.precipSpecks.position.y = 0.073 + ph + 0.004;
      }
    }

    const labelKey = b.name + '|' + Math.round(b.vol) + '|' + (b.temp > 30 ? Math.round(b.temp) : '') + '|' + (b.supportUid || '') + '|' + (b.mirror ? 1 : 0);
    setLabelHTML(m, labelKey, '烧杯 <b>' + b.name + '</b> · ' + Math.round(b.vol) + ' mL' + (b.temp > 30 ? ' · <b>' + Math.round(b.temp) + '°C</b>' : '') + (b.supportUid ? ' · <b>铁架台</b>' : '') + (b.mirror ? ' · <b>银镜</b>' : ''));
    m.label.el.classList.toggle('selected', state.selected === b.id);
  }

  function updateAppModel(m, a, t) {
    const g = m.group;
    let ay = TOP_Y;
    let px = a.x, py = a.y;
    if (a.kind === 'lamp' && a.parentUid) {
      const parent = appIndex.get(a.parentUid);
      if (parent && parent.kind === 'stand') ay = TOP_Y + 0.11;
    }
    if (a.kind === 'stopper' && a.parentUid) {
      const parent = appIndex.get(a.parentUid);
      const tops = { tube: 1.16, flask: 1.3, conical: 1.4, three: 1.2, gasjar: 1.29 };
      if (parent && tops[parent.kind] != null) {
        ay = TOP_Y + tops[parent.kind];
        px = parent.x;
        py = parent.y;
      }
    }
    g.position.set(mapX(px), ay, mapZ(py));
    if (a.kind === 'lamp') {
      const lit = !!a.lit;
      let covered = false;
      if (a.parentUid) {
        const parent = appIndex.get(a.parentUid);
        covered = !!parent && parent.kind === 'stand' && supportedUids.has(parent.uid);
      }
      g.userData.flame.visible = lit && !covered;
      g.userData.core.visible = lit && !covered;
      g.userData.light.intensity = lit ? (covered ? 0.9 : 3.4 + Math.sin(t * 13) * 0.65) : 0;
      g.userData.flame.scale.y = 0.9 + Math.sin(t * 15) * 0.08;
    }
    if (a.kind === 'match' && g.userData.matchFlame) {
      const lit = !!a.lit;
      const f = g.userData.matchFlame;
      f.visible = lit;
      const bx = f.userData.baseSX || 0.24;
      const by = f.userData.baseSY || 0.4;
      f.scale.set(bx * (0.9 + Math.sin(t * 15) * 0.08), by * (0.9 + Math.sin(t * 18) * 0.12), 1);
      g.userData.matchLight.intensity = lit ? 1.1 + Math.sin(t * 19) * 0.35 : 0;
    }
    if (a.kind === 'stand' && g.userData.ring) {
      const occupied = supportedUids.has(a.uid);
      if (g.userData.supportPad) g.userData.supportPad.visible = occupied;
      const heated = occupied && state.apparatus.some(x => x.kind === 'lamp' && x.lit && x.parentUid === a.uid);
      if (g.userData.supportPad) {
        g.userData.supportPad.material.emissive.setHex(heated ? 0x7a2f0c : 0x000000);
        g.userData.supportPad.material.emissiveIntensity = heated ? 0.6 : 0;
      }
      g.userData.ring.material.emissive.setHex(occupied ? 0x0b5f86 : 0x000000);
      g.userData.ring.material.emissiveIntensity = occupied ? 0.55 : 0;
    }
    if (a.kind === 'crucible' && g.userData.lid) g.userData.lid.visible = !!a.lid;
    if (g.userData.liquid) {
      const liq = g.userData.liquid;
      const vol = a.vol || 0;
      liq.visible = vol > 0.2;
      if (liq.visible) {
        let col = '#bfe9f4';
        if (a.sample && a.sample.color) col = a.sample.color;
        else if (a.water) col = '#bfe9f4';
        try { liq.material.color.set(col); } catch (e) {}
        const frac = clamp(vol / 30, 0.05, 1);
        if (a.kind === 'flask') liq.scale.y = frac;
        else if (a.kind === 'conical') { liq.scale.y = frac; liq.position.y = 0.15 + 0.35 * frac; }
        else if (a.kind === 'tube') { liq.scale.y = frac; liq.position.y = 0.1 + 0.5 * frac; }
        else if (a.kind === 'three') { liq.scale.y = frac; liq.position.y = 0.2 + 0.22 * frac; }
        else if (a.kind === 'longfunnel') { liq.scale.y = frac; liq.position.y = 0.12 + 0.28 * frac; }
        else if (a.kind === 'sepfunnel') { liq.scale.y = frac; liq.position.y = 0.18 + 0.22 * frac; }
        else { liq.scale.y = frac; liq.position.y = 0.1 + 0.45 * frac; }
      }
    }
    if (g.userData.gas) {
      const gas = g.userData.gas;
      gas.visible = !!a.gas;
      if (a.gas) {
        const tint = gasTint(a.gas.id);
        gas.material.color.setHex(tint);
        gas.material.opacity = 0.26 + Math.min(0.18, (a.gas.amount || 0) * 5.0);
      }
    }
    if (a.kind === 'trough' && g.userData.water) g.userData.water.visible = a.water !== false;
    const appName = m.def ? m.def.name : a.kind;
    setLabelHTML(m, appName + '|' + (a.temp > 30 ? Math.round(a.temp) : ''), appName + (a.temp > 30 ? ' <b>' + Math.round(a.temp) + '°C</b>' : ''));
    if (a.kind === 'stand') m.label.el.style.display = supportedUids.has(a.uid) ? 'none' : '';
    m.label.el.classList.toggle('selected', state.selectedApp === a.uid);
  }

  let sceneIndexRev = -1;
  let sceneSupportSig = '';
  function refreshSceneIndex(force) {
    let supportSig = '';
    for (let i = 0; i < state.beakers.length; i++) {
      const b = state.beakers[i];
      if (b.supportUid) supportSig += b.id + ':' + b.supportUid + ';';
    }
    const rev = state.apparatusRev == null ? -1 : state.apparatusRev;
    if (!force && rev === sceneIndexRev && supportSig === sceneSupportSig) return;
    sceneIndexRev = rev;
    sceneSupportSig = supportSig;
    appIndex.clear();
    supportedUids.clear();
    for (let i = 0; i < state.apparatus.length; i++) {
      const a = state.apparatus[i];
      appIndex.set(a.uid, a);
    }
    for (let i = 0; i < state.beakers.length; i++) {
      const b = state.beakers[i];
      if (b.supportUid) supportedUids.add(b.supportUid);
    }
  }

  function syncApps() {
    const sig = state.apparatusRev != null
      ? 'r' + state.apparatusRev
      : state.apparatus.map(a => a.uid + ':' + a.kind).join('|');
    if (sig !== appSig) {
      appSig = sig;
      rebuildApps();
    }
    for (let i = 0; i < state.apparatus.length; i++) {
      const a = state.apparatus[i];
      if (a.kind === 'delivery') continue;
      const m = appModels.get(a.uid);
      if (m) updateAppModel(m, a, performance.now() / 1000);
    }
    updateDelivery();
  }

  /* ---------- selection / toolbar ---------- */
  const actions = document.getElementById('stage3dActions');
  let selectedType = null, selectedIndex = null, selectedUid = null;

  function setSelected(type, value) {
    selectedType = type;
    if (type === 'beaker') { selectedIndex = value; selectedUid = null; }
    else if (type === 'app') { selectedUid = value; selectedIndex = null; }
    else { selectedIndex = null; selectedUid = null; }
    renderActions();
  }

  function renderActions() {
    if (!actions) return;
    actions.innerHTML = '';
    if (selectedType === 'beaker') {
      const i = selectedIndex;
      const b = state.beakers[i];
      if (!b) { actions.classList.remove('on'); return; }
      const name = document.createElement('b');
      name.textContent = '烧杯 ' + b.name;
      actions.appendChild(name);
      const mk = (text, cls, fn) => {
        const btn = document.createElement('button');
        btn.type = 'button'; btn.textContent = text; if (cls) btn.className = cls;
        btn.addEventListener('click', e => { e.stopPropagation(); fn(); });
        actions.appendChild(btn);
        return btn;
      };
      const pouring = state.pourFrom !== null;
      const isSource = state.pourFrom === i;
      mk(isSource ? '取消倾倒' : (pouring ? '倒入这里' : '倾倒'), isSource ? 'pour-on' : '', () => {
        if (isSource) lab.clearPour();
        else if (pouring) lab.pour(state.pourFrom, i);
        else lab.pourMode(i);
        renderActions();
      });
      mk('倒掉', '', () => lab.empty(i));
      mk('清洗', '', () => { lab.empty(i); b.temp = 25; lab.select(i); });
      mk(b.heatManual ? '停止加热' : '加热', 'hot', () => lab.heat(i));
      actions.classList.add('on');
    } else if (selectedType === 'app') {
      const a = state.apparatus.find(x => x.uid === selectedUid);
      if (!a) { actions.classList.remove('on'); return; }
      const name = document.createElement('b');
      name.textContent = (lab.appDefs[a.kind] || {}).name || a.kind;
      actions.appendChild(name);
      if (['tube', 'flask', 'conical', 'gasjar'].includes(a.kind)) {
        const btn = document.createElement('button');
        btn.type = 'button'; btn.textContent = a.heating ? '停止加热' : '开始加热'; btn.className = 'hot';
        btn.addEventListener('click', e => { e.stopPropagation(); lab.heatApp(a.uid); renderActions(); });
        actions.appendChild(btn);
      }
      if (['tube', 'flask', 'conical'].includes(a.kind)) {
        const btn = document.createElement('button');
        btn.type = 'button'; btn.textContent = '取样';
        btn.addEventListener('click', e => { e.stopPropagation(); lab.sampleApp(a.uid); renderActions(); });
        actions.appendChild(btn);
        const empty = document.createElement('button');
        empty.type = 'button'; empty.textContent = '倒空';
        empty.addEventListener('click', e => { e.stopPropagation(); lab.emptyApp(a.uid); renderActions(); });
        actions.appendChild(empty);
      }
      actions.classList.add('on');
    } else {
      actions.classList.remove('on');
    }
  }

  /* ---------- simple bench collision ---------- */
  const impactMat = new THREE.MeshBasicMaterial({
    color: 0x5fd8ff, transparent: true, opacity: 0, depthWrite: false,
    side: THREE.DoubleSide, toneMapped: false
  });
  const impactRing = new THREE.Mesh(new THREE.RingGeometry(0.24, 0.31, 44), impactMat);
  impactRing.rotation.x = -Math.PI / 2;
  impactRing.position.y = TOP_Y + 0.012;
  impactRing.renderOrder = 12;
  scene.add(impactRing);
  let impactLife = 0;

  function beakerRadius(i) {
    const m = beakerModels[i];
    return 0.61 * (m ? m.group.scale.x : 1) + 0.06;
  }
  function appRadius(m) {
    return Math.max(m.hitW || 0.8, m.hitD || 0.8) * 0.46;
  }
  function collidersFor(skipKey, extraSkip) {
    const out = [];
    const skip = extraSkip || [];
    state.beakers.forEach((b, i) => {
      const key = 'b' + i;
      if (key === skipKey || skip.indexOf(key) >= 0) return;
      out.push({ key, x: mapX(b.deskX), z: mapZ(b.deskY), r: beakerRadius(i) });
    });
    state.apparatus.forEach(a => {
      if (a.kind === 'delivery' || a.parentUid) return;
      const key = 'a' + a.uid;
      if (key === skipKey || skip.indexOf(key) >= 0) return;
      const m = appModels.get(a.uid);
      if (!m) return;
      out.push({ key, x: mapX(a.x), z: mapZ(a.y), r: appRadius(m) });
    });
    return out;
  }
  function findStandNear(x, z, maxDist) {
    let best = null;
    state.apparatus.forEach(a => {
      if (a.kind !== 'stand') return;
      const dx = x - mapX(a.x), dz = z - mapZ(a.y);
      const d = Math.sqrt(dx * dx + dz * dz);
      if (d <= (maxDist || 1.35) && (!best || d < best.d)) best = { a, d };
    });
    return best;
  }
  function findStandNearScreen(ev, maxPx) {
    const rect = renderer.domElement.getBoundingClientRect();
    let best = null;
    state.apparatus.forEach(a => {
      if (a.kind !== 'stand') return;
      const m = appModels.get(a.uid);
      if (!m) return;
      const v = new THREE.Vector3();
      m.group.getWorldPosition(v);
      v.y += 1.0;
      v.project(camera);
      const sx = rect.left + (v.x * 0.5 + 0.5) * rect.width;
      const sy = rect.top + (-v.y * 0.5 + 0.5) * rect.height;
      const d = Math.hypot(ev.clientX - sx, ev.clientY - sy);
      if (d <= (maxPx || 86) && (!best || d < best.d)) best = { a, d };
    });
    return best;
  }
  function clampBench(x, z, r) {
    return {
      x: clamp(x, -BENCH_W / 2 + r + 0.18, BENCH_W / 2 - r - 0.18),
      z: clamp(z, -BENCH_D / 2 + r + 0.16, BENCH_D / 2 - r - 0.16)
    };
  }
  // A lit lamp is a physical heat source, not a chinaware that must stop at the
  // beaker wall. When dropped near a beaker, find the nearest free spot on a
  // ring around it and tuck the lamp there. This avoids the old case where the
  // gas jar or flask blocked the lamp from ever reaching beaker B/C.
  function snapLampToHeatingSpot(a, preferX, preferZ) {
    if (!a || a.kind !== 'lamp' || !a.lit || a.parentUid) return;
    const lm = appModels.get(a.uid);
    if (!lm) return;
    const rLamp = appRadius(lm);
    const lx = mapX(a.x), lz = mapZ(a.y);
    // Pick the beaker the pointer was dragged toward, not whichever beaker
    // happens to be nearest after collision pushed the lamp sideways.
    let target = null;
    state.beakers.forEach((b, i) => {
      if (b.supportUid) return;
      const bx = mapX(b.deskX), bz = mapZ(b.deskY);
      const px = (typeof preferX === 'number') ? preferX : lx;
      const pz = (typeof preferZ === 'number') ? preferZ : lz;
      const dTarget = Math.hypot(px - bx, pz - bz);
      if (dTarget < 3.2 && (!target || dTarget < target.d)) target = { b, i, bx, bz, d: dTarget };
    });
    if (!target) return;
    const ring = beakerRadius(target.i) + rLamp + 0.075;
    const colliders = collidersFor('a' + a.uid, ['b' + target.i]);
    let best = null;
    for (let k = 0; k < 24; k++) {
      const ang = k / 24 * Math.PI * 2;
      let x = target.bx + Math.cos(ang) * ring;
      let z = target.bz + Math.sin(ang) * ring;
      const cb = clampBench(x, z, rLamp);
      x = cb.x; z = cb.z;
      if (Math.hypot(x - target.bx, z - target.bz) > 1.5) continue;
      let blocked = false;
      for (let j = 0; j < colliders.length; j++) {
        const c = colliders[j];
        if (Math.hypot(x - c.x, z - c.z) < c.r + rLamp + 0.018) { blocked = true; break; }
      }
      if (blocked) continue;
      // Prefer the side facing the viewer, then the shortest jump from the
      // lamp's current position.
      const score = Math.hypot(x - lx, z - lz) + (z < target.bz ? 0.38 : 0);
      if (!best || score < best.score) best = { x, z, score };
    }
    if (best) {
      a.x = pctX(best.x);
      a.y = pctZ(best.z);
      lm.group.position.x = best.x;
      lm.group.position.z = best.z;
    }
  }
  function resolvePlacement(key, nx, nz, r, skipKeys) {
    let x = nx, z = nz;
    let bumped = false, contact = null;
    let otherKeys = [];
    for (let iter = 0; iter < 5; iter++) {
      let moved = false;
      const others = collidersFor(key, skipKeys);
      for (let k = 0; k < others.length; k++) {
        const c = others[k];
        let dx = x - c.x, dz = z - c.z;
        const min = r + c.r;
        let d2 = dx * dx + dz * dz;
        if (d2 < min * min) {
          let d = Math.sqrt(d2);
          if (d < 0.0001) { dx = 1; dz = 0; d = 0.0001; }
          const push = min - d + 0.012;
          x += (dx / d) * push;
          z += (dz / d) * push;
          bumped = true; moved = true;
          contact = { x: (x + c.x) / 2, z: (z + c.z) / 2 };
          if (otherKeys.indexOf(c.key) < 0) otherKeys.push(c.key);
        }
      }
      const cb = clampBench(x, z, r); x = cb.x; z = cb.z;
      if (!moved) break;
    }
    return { x, z, bumped, contact, otherKeys };
  }
  function bumpModel(m, power, contact) {
    m.bump = Math.min(0.9, (m.bump || 0) + power);
    if (contact) {
      impactRing.position.x = contact.x;
      impactRing.position.z = contact.z;
      impactRing.scale.setScalar(0.7);
      impactMat.opacity = Math.min(0.9, 0.36 + power * 0.9);
      impactLife = 1.15;
    }
  }
  function applyWobble(m, dt, t) {
    const g = m.group;
    if (m.bumpCd > 0) m.bumpCd = Math.max(0, m.bumpCd - dt);
    if (m.bump > 0.002) {
      const amp = m.bump * 0.105;
      g.rotation.z = Math.sin(t * 34) * amp;
      g.rotation.x = Math.cos(t * 29) * amp * 0.72;
      m.bump *= Math.exp(-dt * 6.2);
    } else if (m.bump) {
      m.bump = 0;
      g.rotation.z = 0;
      g.rotation.x = 0;
    }
  }

  /* ---------- pointer ---------- */
  const raycaster = new THREE.Raycaster();
  const ptr = new THREE.Vector2();
  const plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -TOP_Y);
  const dragPlane = new THREE.Vector3();
  let drag = null;

  function pointerNdc(ev) {
    const r = renderer.domElement.getBoundingClientRect();
    ptr.x = ((ev.clientX - r.left) / r.width) * 2 - 1;
    ptr.y = -((ev.clientY - r.top) / r.height) * 2 + 1;
  }

  function pick(ev) {
    pointerNdc(ev);
    raycaster.setFromCamera(ptr, camera);
    const hits = raycaster.intersectObjects(pickables, false);
    if (!hits.length) return null;
    // Tube handles sit on top of beaker mouths and can be a few millimetres
    // behind the glass in ray space; keep them grabbable instead of letting
    // the beaker swallow the pointer.
    const tubeHit = hits.find(h => h.object.userData && h.object.userData.type === 'tubeEnd');
    if (tubeHit && tubeHit.distance <= hits[0].distance + 0.9) return tubeHit.object.userData;
    return hits[0].object.userData;
  }

  function planeAt(ev) {
    pointerNdc(ev);
    raycaster.setFromCamera(ptr, camera);
    if (raycaster.ray.intersectPlane(plane, dragPlane)) return dragPlane.clone();
    return null;
  }

  function onDown(ev) {
    if (ev.button !== 0) return;
    const hit = pick(ev);
    if (!hit) return;
    ev.preventDefault();
    ev.stopPropagation();
    controls.enabled = false;
    if (hit.type === 'tubeEnd') {
      const t = state.apparatus.find(x => x.uid === hit.uid && x.kind === 'delivery');
      if (!t) return;
      drag = {
        hit,
        sx: ev.clientX, sy: ev.clientY,
        moved: false,
        tubeDetached: false,
        tubeTarget: null
      };
      try { renderer.domElement.setPointerCapture(ev.pointerId); } catch (e) {}
      return;
    }
    const p = planeAt(ev);
    drag = {
      hit,
      sx: ev.clientX, sy: ev.clientY,
      moved: false,
      startX: p ? p.x : 0,
      startZ: p ? p.z : 0,
      originX: 0, originZ: 0
    };
    if (hit.type === 'beaker') {
      const b = state.beakers[hit.index];
      drag.originX = mapX(b.deskX); drag.originZ = mapZ(b.deskY);
    } else {
      const a = state.apparatus.find(x => x.uid === hit.uid);
      if (a) { drag.originX = mapX(a.x); drag.originZ = mapZ(a.y); }
    }
    try { renderer.domElement.setPointerCapture(ev.pointerId); } catch (e) {}
  }

  function onMove(ev) {
    if (!drag) return;
    if (!drag.moved && Math.abs(ev.clientX - drag.sx) + Math.abs(ev.clientY - drag.sy) > 4) drag.moved = true;
    if (!drag.moved) return;
    ev.preventDefault();
    if (drag.hit.type === 'tubeEnd') {
      const t = state.apparatus.find(x => x.uid === drag.hit.uid && x.kind === 'delivery');
      if (!t) return;
      const end = drag.hit.end;
      if (!drag.tubeDetached) {
        const linkedUid = t['tube' + end];
        const start = linkedUid ? portPoint(linkedUid) : freeTubePoint(t, end);
        if (start) t['free' + end] = { x: pctX(start.x), y: pctZ(start.z) };
        t['tube' + end] = null;
        drag.tubeDetached = true;
      }
      const p = planeAt(ev);
      if (!p) return;
      const cb = clampBench(p.x, p.z, 0.12);
      t['free' + end] = { x: pctX(cb.x), y: pctZ(cb.z) };
      const near = nearestTubePortClient(ev.clientX, ev.clientY, tubeOtherUid(t, end));
      drag.tubeTarget = near;
      if (near) {
        tubeSnapMarker.position.copy(near.point);
        tubeSnapMarker.position.y += 0.015;
        tubeSnapMarker.visible = true;
      } else {
        tubeSnapMarker.visible = false;
      }
      updateDelivery(true);
      return;
    }
    const p = planeAt(ev);
    if (!p) return;
    const dx = p.x - drag.startX;
    const dz = p.z - drag.startZ;
    let nx = drag.originX + dx;
    let nz = drag.originZ + dz;
    let key = '', radius = 0.4;
    let skipKeys = [];
    if (drag.hit.type === 'beaker') {
      key = 'b' + drag.hit.index;
      radius = beakerRadius(drag.hit.index);
      if (state.beakers[drag.hit.index].supportUid) state.beakers[drag.hit.index].supportUid = null;
      const standNear = findStandNear(nx, nz, 1.35) || findStandNearScreen(ev, 92);
      if (standNear) {
        nx = mapX(standNear.a.x); nz = mapZ(standNear.a.y);
        // A beaker above the ring can pass over bench-level apparatus near the stand.
        state.apparatus.forEach(a => {
          if (a.kind !== 'delivery') skipKeys.push('a' + a.uid);
        });
      }
    } else {
      key = 'a' + drag.hit.uid;
      const am = appModels.get(drag.hit.uid);
      radius = am ? appRadius(am) : 0.4;
      const moving = state.apparatus.find(x => x.uid === drag.hit.uid);
      if (moving && moving.kind === 'stand') {
        state.beakers.forEach((b, i) => {
          if (b.supportUid === moving.uid) skipKeys.push('b' + i);
        });
      }
    }
    const solved = resolvePlacement(key, nx, nz, radius, skipKeys);
    nx = solved.x; nz = solved.z;
    const draggedModel = key.charAt(0) === 'b' ? beakerModels[+key.slice(1)] : appModels.get(key.slice(1));
    if (solved.bumped && draggedModel && !(draggedModel.bumpCd > 0)) {
      bumpModel(draggedModel, 0.32, solved.contact);
      draggedModel.bumpCd = 0.12;
      solved.otherKeys.forEach(function(k){
        const om = k.charAt(0) === 'b' ? beakerModels[+k.slice(1)] : appModels.get(k.slice(1));
        if (om && !(om.bumpCd > 0)) { bumpModel(om, 0.16, null); om.bumpCd = 0.18; }
      });
    }
    if (drag.hit.type === 'beaker') {
      const b = state.beakers[drag.hit.index];
      b.deskX = pctX(nx); b.deskY = pctZ(nz);
      const m = beakerModels[drag.hit.index];
      m.group.position.set(nx, TOP_Y, nz);
    } else {
      const a = state.apparatus.find(x => x.uid === drag.hit.uid);
      if (a) {
        const ox = a.x, oy = a.y;
        a.x = pctX(nx); a.y = pctZ(nz);
        const m = appModels.get(a.uid);
        if (m) m.group.position.set(nx, TOP_Y, nz);
        // keep beaker-attached apparatus roughly in sync in the hidden 2D model
        if (a.parentUid) {
          const dxp = a.x - ox, dyp = a.y - oy;
          state.apparatus.forEach(item => {
            if (item !== a && item.parentUid === a.parentUid) { item.x += dxp; item.y += dyp; }
          });
        }
      }
    }
  }

  function onUp(ev) {
    if (!drag) return;
    const d = drag;
    drag = null;
    controls.enabled = true;
    try { renderer.domElement.releasePointerCapture(ev.pointerId); } catch (e) {}
    if (d.hit.type === 'tubeEnd') {
      tubeSnapMarker.visible = false;
      if (!d.moved) return;
      const t = state.apparatus.find(x => x.uid === d.hit.uid && x.kind === 'delivery');
      if (t && d.tubeTarget) {
        t['tube' + d.hit.end] = d.tubeTarget.uid;
        t['free' + d.hit.end] = {
          x: pctX(d.tubeTarget.point.x),
          y: pctZ(d.tubeTarget.point.z)
        };
        if (lab.toast) lab.toast('导管端点已连接 · ' + d.tubeTarget.label);
      }
      updateDelivery(true);
      lab.sync();
      if (lab.desk) lab.desk();
      return;
    }
    if (!d.moved) {
      if (d.hit.type === 'beaker') {
        const i = d.hit.index;
        if (state.pourFrom !== null && state.pourFrom !== i) lab.pour(state.pourFrom, i);
        else if (state.active) lab.add(i, state.active);
        else { lab.select(i); setSelected('beaker', i); }
      } else {
        lab.interactApp(d.hit.uid);
        const clicked = state.apparatus.find(x => x.uid === d.hit.uid);
        if (clicked && clicked.kind === 'lamp') snapLampToHeatingSpot(clicked);
        lab.selectApp(d.hit.uid);
        setSelected('app', d.hit.uid);
      }
      setTimeout(renderActions, 30);
      return;
    }
    if (d.hit.type === 'beaker') {
      const b = state.beakers[d.hit.index];
      const standNear = findStandNear(mapX(b.deskX), mapZ(b.deskY), 1.35);
      if (standNear) {
        b.supportUid = standNear.a.uid;
        b.deskX = standNear.a.x;
        b.deskY = standNear.a.y;
        setSelected('beaker', d.hit.index);
      } else {
        b.supportUid = null;
      }
      lab.sync();
      if (lab.desk) lab.desk();
      setSelected('beaker', d.hit.index);
    } else {
      const a = state.apparatus.find(x => x.uid === d.hit.uid);
      if (a && lab.tryAssemble) lab.tryAssemble(a.uid);
      if (a && a.kind === 'lamp') {
        const p = planeAt(ev);
        snapLampToHeatingSpot(a, p ? p.x : null, p ? p.z : null);
      }
      lab.sync();
      if (lab.desk) lab.desk();
      setSelected('app', d.hit.uid);
    }
  }

  renderer.domElement.addEventListener('pointerdown', onDown);
  renderer.domElement.addEventListener('pointermove', onMove);
  renderer.domElement.addEventListener('pointerup', onUp);
  renderer.domElement.addEventListener('pointercancel', onUp);

  // HTML5 drag from the reagent shelf / equipment shelf onto the 3D bench.
  host.addEventListener('dragover', function(ev){
    ev.preventDefault();
    try { ev.dataTransfer.dropEffect = 'copy'; } catch (e) {}
  });
  host.addEventListener('drop', function(ev){
    ev.preventDefault();
    let id = '';
    try { id = ev.dataTransfer.getData('text/plain') || ''; } catch (e) {}
    if (!id) return;
    const hit = pick(ev);
    if (!hit || hit.type !== 'beaker') return;
    if (lab.appDefs && lab.appDefs[id]) {
      const def = lab.appDefs[id];
      const b = state.beakers[hit.index];
      lab.addApp(id, b.deskX, b.deskY);
    } else {
      lab.add(hit.index, id);
    }
    lab.select(hit.index);
    setSelected('beaker', hit.index);
  });

  // Double-click is intentionally not bound: adding a reagent with two quick
  // clicks must not empty the beaker. Use the explicit 倒掉 / 清洗 buttons.

  // shelf drag / drop
  host.addEventListener('dragover', ev => { ev.preventDefault(); ev.dataTransfer.dropEffect = 'copy'; });
  host.addEventListener('drop', ev => {
    ev.preventDefault();
    const id = ev.dataTransfer.getData('text/plain');
    if (!id) return;
    const p = planeAt(ev);
    if (!p) return;
    const px = pctX(p.x), pz = pctZ(p.z);
    if (id.indexOf('equip:') === 0) {
      lab.addApp(id.slice(6), clamp(px, 4, 96), clamp(pz, 8, 94));
      lab.sync();
      return;
    }
    const hit = pick(ev);
    if (hit && hit.type === 'beaker') {
      lab.add(hit.index, id);
      lab.select(hit.index);
      setSelected('beaker', hit.index);
    } else {
      // fall back to nearest beaker
      let best = 0, bestD = 1e9;
      state.beakers.forEach((b, i) => {
        const d = Math.hypot(mapX(b.deskX) - p.x, mapZ(b.deskY) - p.z);
        if (d < bestD) { bestD = d; best = i; }
      });
      lab.add(best, id);
      lab.select(best);
      setSelected('beaker', best);
    }
  });

  // click empty stage clears toolbar
  renderer.domElement.addEventListener('click', ev => {
    if (drag) return;
    const hit = pick(ev);
    if (!hit) { setSelected(null); }
  });

  /* ---------- resize / animate ---------- */
  function resize() {
    const w = host.clientWidth || 1;
    const h = host.clientHeight || 1;
    renderer.setSize(w, h, false);
    labelRenderer.setSize(w, h);
    camera.aspect = w / h;
    camera.fov = camera.aspect < 1.3 ? 38 : 32;
    camera.updateProjectionMatrix();
  }
  resize();
  window.addEventListener('resize', resize);
  if (window.ResizeObserver) new ResizeObserver(resize).observe(host);

  let lastT = performance.now();
  function animate(now) {
    requestAnimationFrame(animate);
    const dt = Math.min(0.05, (now - lastT) / 1000);
    lastT = now;
    const t = now / 1000;
    refreshSceneIndex();
    for (let i = 0; i < state.beakers.length; i++) {
      const b = state.beakers[i];
      if (beakerModels[i]) {
        updateBeakerModel(beakerModels[i], b, t);
        applyWobble(beakerModels[i], dt, t);
      }
    }
    syncApps();
    appModels.forEach(m => applyWobble(m, dt, t));
    deliveryFlames.forEach(f => {
      const bx = f.flame.userData.baseSX || 0.36;
      const by = f.flame.userData.baseSY || 0.56;
      f.flame.scale.set(
        bx * (0.9 + Math.sin(t * 15 + f.seed) * 0.08),
        by * (0.9 + Math.sin(t * 20 + f.seed) * 0.14),
        1
      );
      f.light.intensity = 1.05 + Math.sin(t * 21 + f.seed) * 0.35;
    });
    if (impactLife > 0) {
      impactLife = Math.max(0, impactLife - dt * 0.85);
      impactMat.opacity = impactLife * 0.72;
      impactRing.scale.addScalar(dt * 1.4);
    } else if (impactMat.opacity) {
      impactMat.opacity = 0;
    }
    controls.update();
    renderer.render(scene, camera);
    labelRenderer.render(scene, camera);
    if (!document.body.classList.contains('stage3d-ready')) {
      document.body.classList.add('stage3d-ready');
    }
  }
  requestAnimationFrame(animate);

  // initial selection follows the engine
  if (typeof state.selected === 'number') setSelected('beaker', state.selected);
  window.__stage3d = {
    scene, camera, renderer, labelRenderer, THREE,
    beakers: beakerModels,
    apps: appModels,
    engine: stageProfile,
    quality: Q,
    resize,
    select: setSelected,
    resetView: function(){
      camera.position.set(5.6, 5.1, 10.6);
      controls.target.set(0, 0.48, 0);
      controls.update();
    }
  };
  renderer.domElement.addEventListener('webglcontextlost', function (event) {
    event.preventDefault();
    document.body.classList.remove('stage3d-ready');
    document.body.classList.add('stage3d-fallback');
    stageProfile.backend = '2d';
    stageProfile.tier = 'compat';
    mountStageBadge(stageProfile);
  });
}

