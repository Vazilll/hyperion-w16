import './style.css';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';

import { buildAllMechanicalGeos, GEO_NAMES } from './geometries.js';
import { createMotorsportStudioEnv, createStudioFloor } from './studioEnv.js';
import { buildHyperionW16, SUBSYSTEMS, CRANK_R, ROD_LEN } from './w16Assembly.js';
import { createW16Engine } from './w16Engine.js';
import { buildW16GlbBinary } from './glbExporter.js';

// ============================================================================
// 1. RENDERER, SCENE, HDR STUDIO ENVIRONMENT & POST-PROCESSING (UNREALBLOOM)
// ============================================================================
const canvas = document.getElementById('gl');
const isTouch = 'ontouchstart' in window || navigator.maxTouchPoints > 0;
const isMobile = window.innerWidth < 768 || isTouch;

const subEl = document.getElementById('sidebarSub');
if (subEl) {
  subEl.textContent = isTouch
    ? '1 палец — вращение • 2 пальца — зум • Тап — инспектор'
    : 'ЛКМ — вращение • Колесо — зум • Клик — инспектор';
}

const renderer = new THREE.WebGLRenderer({
  canvas,
  antialias: !isMobile,
  powerPreference: 'high-performance',
});
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isMobile ? 1.5 : 2));
renderer.setSize(canvas.clientWidth || window.innerWidth, canvas.clientHeight || window.innerHeight, false);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 0.98;
renderer.outputColorSpace = THREE.SRGBColorSpace;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x090d14);

// Procedural Motorsport Photo-Studio HDRI Environment
const envTex = createMotorsportStudioEnv(renderer);
scene.environment = envTex;

// Balanced Three-Point Key + Rim + Warm Accent Lights
const keyLight = new THREE.DirectionalLight(0xfff7ec, 1.45);
keyLight.position.set(-7, 14, 11);
scene.add(keyLight);

const rimLight = new THREE.DirectionalLight(0x66b8ff, 0.95);
rimLight.position.set(12, 8, -11);
scene.add(rimLight);

const warmLight = new THREE.DirectionalLight(0xffa45b, 0.58);
warmLight.position.set(-9, -4, -9);
scene.add(warmLight);

scene.add(new THREE.HemisphereLight(0x7c98be, 0x121720, 0.32));

// Camera & OrbitControls (silky damping + native pinch-zoom & 2-finger pan)
const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 200);
camera.position.set(-7.0, 4.9, 12.8);

const controls = new OrbitControls(camera, canvas);
controls.enableDamping = true;
controls.dampingFactor = 0.065;
controls.minDistance = 2.0;
controls.maxDistance = 36.0;
controls.target.set(1.0, 0.75, 0.0);
controls.update();

// HDR Post-Processing Pipeline: RenderPass -> UnrealBloomPass -> OutputPass
const composer = new EffectComposer(renderer);
const renderPass = new RenderPass(scene, camera);
const bloomPass = new UnrealBloomPass(
  new THREE.Vector2(window.innerWidth, window.innerHeight),
  0.18, // crisp HDR bloom strength
  0.34, // tight halo radius
  1.85  // high HDR threshold: chrome/aluminum stay sharp, only molten exhaust, sparks & LEDs bloom!
);
const outputPass = new OutputPass();
composer.addPass(renderPass);
composer.addPass(bloomPass);
composer.addPass(outputPass);

// Reflective Automotive Dyno Floor Grid
const studioFloor = createStudioFloor();
scene.add(studioFloor.mesh);

// ============================================================================
// 2. ASSEMBLE 50,000 PARAMETRIC PARTS & HYBRID KINEMATIC ENGINE
// ============================================================================
document.getElementById('loaderBar').style.width = '45%';
const geos = buildAllMechanicalGeos();
const w16Data = buildHyperionW16();
document.getElementById('loaderBar').style.width = '78%';

const engine = createW16Engine(geos, w16Data);
scene.add(engine.group);

// 3D Selection Targeting Box Wireframe (tracks selected part live!)
const selectBox = new THREE.LineSegments(
  new THREE.EdgesGeometry(new THREE.BoxGeometry(1, 1, 1)),
  new THREE.LineBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.95 })
);
selectBox.visible = false;
scene.add(selectBox);
const _selPos = new THREE.Vector3();

// ============================================================================
// 3. STATE, CAMERA PRESETS & CINEMATIC AUTO-DIRECTOR TOUR
// ============================================================================
const state = {
  rpm: 3200,
  gear: 3,
  cutaway: 0.62,
  explode: 0.0,
  renderMode: 0,
  bloomEnabled: true,
  autoOrbit: true,
  cinemaTour: false,
  crankAngle: 0,
  tourTime: 0,
  selectedPart: null,
};

const CAM_PRESETS = {
  hero:    { pos: [-7.0, 4.9, 12.8], target: [ 1.0, 0.75, 0.0] },
  pistons: { pos: [-1.0, 1.15, 2.95], target: [-0.8, 0.75, 0.25] },
  valves:  { pos: [-0.8, 3.25, 3.85], target: [-0.6, 2.25, 1.40] },
  turbos:  { pos: [-0.3, 2.20, 7.60], target: [-0.3, 1.55, 3.10] },
  dct:     { pos: [ 5.8, 2.15, 5.20], target: [ 5.5, 0.05, 0.0] },
  timing:  { pos: [-8.5, 1.35, 2.50], target: [-4.08, 0.85, 0.0] },
  coolers: { pos: [-3.5, 5.60, -7.80], target: [-0.5, 2.85, -1.70] },
  top:     { pos: [ 1.2, 16.2, 1.4], target: [ 1.2, 0.4, 0.0] },
};

// Smooth 6-waypoint Cinema Auto-Director Tour Splines!
const tourPosCurve = new THREE.CatmullRomCurve3([
  new THREE.Vector3(-7.0,  4.9, 12.8),
  new THREE.Vector3(-1.0,  2.2,  6.0),
  new THREE.Vector3( 5.8,  2.4,  5.8),
  new THREE.Vector3( 9.4,  4.4, -7.2),
  new THREE.Vector3(-4.8,  5.6, -9.2),
  new THREE.Vector3(-8.8,  2.0,  3.8),
], true);
const tourTargetCurve = new THREE.CatmullRomCurve3([
  new THREE.Vector3( 1.0, 0.8, 0.0),
  new THREE.Vector3(-0.8, 1.2, 0.8),
  new THREE.Vector3( 5.5, 0.1, 0.0),
  new THREE.Vector3( 1.4, 1.2,-0.5),
  new THREE.Vector3(-0.5, 2.4,-1.4),
  new THREE.Vector3(-4.0, 0.85, 0.0),
], true);

let camAnim = null;
function flyToPreset(key, instant = false) {
  const p = CAM_PRESETS[key];
  if (!p) return;
  state.cinemaTour = false;
  syncToggleBtns();
  if (instant) {
    camera.position.set(...p.pos);
    controls.target.set(...p.target);
    controls.update();
    camAnim = null;
  } else {
    camAnim = {
      t: 0,
      p0: camera.position.clone(),
      p1: new THREE.Vector3(...p.pos),
      t0: controls.target.clone(),
      t1: new THREE.Vector3(...p.target),
    };
  }
  document.querySelectorAll('.cam-btn').forEach(b => b.classList.toggle('active', b.dataset.cam === key));
}

// ============================================================================
// 4. UI WIRE-UP, BOM LIST, ANALYTICAL PART INSPECTOR & GLB EXPORT
// ============================================================================
document.getElementById('hudTotal').textContent = `${w16Data.parts.length.toLocaleString('ru-RU')} деталей`;
document.getElementById('hudTris').textContent = `${(engine.totalTriangles / 1e6).toFixed(2)}M`;

function updateVisCount() {
  let vis = 0;
  for (let i = 0; i < 12; i++) if (engine.sharedUniforms.uSubVis.value[i] > 0.5) vis += w16Data.subCounts[i];
  document.getElementById('hudVis').textContent = vis.toLocaleString('ru-RU');
}

const bomList = document.getElementById('bomList');
function renderBom() {
  bomList.innerHTML = '';
  for (const sub of SUBSYSTEMS) {
    const on = engine.sharedUniforms.uSubVis.value[sub.id] > 0.5;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `bom-row${on ? '' : ' off'}`;
    btn.innerHTML = `
      <span class="bom-left">
        <span class="bom-dot" style="background:${sub.color}"></span>
        <span class="bom-name">${sub.name}</span>
      </span>
      <span class="bom-cnt">${w16Data.subCounts[sub.id].toLocaleString('ru-RU')}</span>
    `;
    btn.addEventListener('click', () => {
      engine.sharedUniforms.uSubVis.value[sub.id] = on ? 0.0 : 1.0;
      updateVisCount();
      renderBom();
    });
    btn.addEventListener('mouseenter', () => { engine.sharedUniforms.uHoverSub.value = sub.id; });
    btn.addEventListener('mouseleave', () => { if (engine.sharedUniforms.uHoverSub.value === sub.id) engine.sharedUniforms.uHoverSub.value = -1; });
    bomList.appendChild(btn);
  }
}
renderBom();
updateVisCount();

const sldRpm = document.getElementById('sldRpm');
const sldCut = document.getElementById('sldCut');
const sldExp = document.getElementById('sldExp');
const MODE_NAMES = ['PBR', 'CAD', 'Рентген', 'Термо'];

function updateTelemetryReadout() {
  const rpm = state.rpm;
  const load = rpm / 9000;
  const hp = rpm < 100 ? 0 : Math.round(95 + 1755 * Math.pow(load, 1.28));
  const boost = rpm < 800 ? 0.0 : +(2.85 * Math.pow(load, 1.35)).toFixed(1);
  const egt = Math.round(95 + 945 * Math.pow(load, 0.92));

  document.getElementById('valRpm').textContent = `${rpm.toLocaleString('ru-RU')} об/мин`;
  document.getElementById('teleRpm').textContent = `${rpm.toLocaleString('ru-RU')} об/мин`;
  document.getElementById('teleHp').textContent = `${hp.toLocaleString('ru-RU')} л.с.`;
  document.getElementById('teleBoost').textContent = `${boost.toFixed(1)} бар`;
  document.getElementById('teleTemp').textContent = `${egt} °C`;
  document.getElementById('teleGear').textContent = state.gear === 0 ? 'КПП: N' : `КПП: ${state.gear}`;
  document.getElementById('valGear').textContent = state.gear === 0 ? 'Нейтраль (N)' : `${state.gear}-я передача`;

  document.getElementById('mobCut').textContent = `Разрез: ${Math.round(state.cutaway * 100)}%`;
  document.getElementById('mobExp').textContent = `Взрыв: ${Math.round(state.explode * 100)}%`;
  document.getElementById('mobRpm').textContent = `Газ: ${rpm}`;
  document.getElementById('mobMode').textContent = MODE_NAMES[state.renderMode];
}
updateTelemetryReadout();

function syncToggleBtns() {
  const bC = document.getElementById('btnCinema');
  bC.textContent = `Кинотур: ${state.cinemaTour ? 'ВКЛ' : 'ВЫКЛ'}`;
  bC.className = state.cinemaTour ? 'ctrl-btn active' : 'ctrl-btn';
  document.getElementById('mobTour').classList.toggle('active', state.cinemaTour);

  const bB = document.getElementById('btnBloom');
  bB.textContent = `HDR Bloom: ${state.bloomEnabled ? 'ВКЛ' : 'ВЫКЛ'}`;
  bB.className = state.bloomEnabled ? 'ctrl-btn soft' : 'ctrl-btn';

  const bO = document.getElementById('btnOrbit');
  bO.textContent = `Автооблёт: ${state.autoOrbit ? 'ВКЛ' : 'ВЫКЛ'}`;
  bO.className = state.autoOrbit ? 'ctrl-btn soft' : 'ctrl-btn';
}

sldRpm.addEventListener('input', () => { state.rpm = Number(sldRpm.value); updateTelemetryReadout(); });
sldCut.addEventListener('input', () => {
  const pct = Number(sldCut.value);
  state.cutaway = pct / 100;
  engine.sharedUniforms.uCutaway.value = state.cutaway;
  document.getElementById('valCut').textContent = `${pct}%`;
  updateTelemetryReadout();
});
sldExp.addEventListener('input', () => {
  const pct = Number(sldExp.value);
  state.explode = pct / 100;
  document.getElementById('valExp').textContent = `${pct}%`;
  updateTelemetryReadout();
});

document.querySelectorAll('.gear-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    state.gear = Number(btn.dataset.gear);
    document.querySelectorAll('.gear-btn').forEach(b => b.classList.toggle('active', Number(b.dataset.gear) === state.gear));
    updateTelemetryReadout();
  });
});

function setRenderMode(m) {
  state.renderMode = m;
  engine.sharedUniforms.uRenderMode.value = m;
  studioFloor.mat.uniforms.uRenderMode.value = m;
  if (m === 2) {
    engine.material.transparent = true;
    engine.material.opacity = 0.24;
    engine.material.blending = THREE.NormalBlending;
    engine.material.depthWrite = false;
    scene.background.setHex(0x02060f);
  } else {
    engine.material.transparent = false;
    engine.material.opacity = 1.0;
    engine.material.blending = THREE.NormalBlending;
    engine.material.depthWrite = true;
    scene.background.setHex(m === 1 ? 0x051022 : (m === 3 ? 0x04060b : 0x090d14));
  }
  engine.material.needsUpdate = true;
  document.querySelectorAll('.mode-btn').forEach(b => b.classList.toggle('active', Number(b.dataset.mode) === m));
  updateTelemetryReadout();
}
document.querySelectorAll('.mode-btn').forEach(b => b.addEventListener('click', () => setRenderMode(Number(b.dataset.mode))));

document.querySelectorAll('.cam-btn').forEach(b => {
  b.addEventListener('click', () => {
    state.autoOrbit = false;
    flyToPreset(b.dataset.cam);
  });
});

document.getElementById('btnCinema').addEventListener('click', () => {
  state.cinemaTour = !state.cinemaTour;
  if (state.cinemaTour) { state.autoOrbit = false; camAnim = null; }
  syncToggleBtns();
});
document.getElementById('btnBloom').addEventListener('click', () => {
  state.bloomEnabled = !state.bloomEnabled;
  syncToggleBtns();
});
document.getElementById('btnOrbit').addEventListener('click', () => {
  state.autoOrbit = !state.autoOrbit;
  if (state.autoOrbit) state.cinemaTour = false;
  syncToggleBtns();
});
document.getElementById('btnReset').addEventListener('click', () => {
  state.rpm = 3200; sldRpm.value = 3200;
  state.gear = 3;
  document.querySelectorAll('.gear-btn').forEach(b => b.classList.toggle('active', Number(b.dataset.gear) === 3));
  state.cutaway = 0.62; sldCut.value = 62; engine.sharedUniforms.uCutaway.value = 0.62; document.getElementById('valCut').textContent = '62%';
  state.explode = 0; sldExp.value = 0; document.getElementById('valExp').textContent = '0%';
  state.bloomEnabled = true;
  engine.sharedUniforms.uHoverSub.value = -1;
  setRenderMode(0);
  engine.sharedUniforms.uSubVis.value.fill(1.0);
  state.selectedPart = null;
  selectBox.visible = false;
  document.getElementById('inspector').classList.add('hidden');
  updateVisCount(); renderBom(); updateTelemetryReadout();
  state.autoOrbit = true; state.cinemaTour = false; syncToggleBtns();
  flyToPreset('hero');
});

document.getElementById('btnBomAll').addEventListener('click', () => {
  engine.sharedUniforms.uSubVis.value.fill(1.0);
  updateVisCount(); renderBom();
});
document.getElementById('btnBomCore').addEventListener('click', () => {
  const keep = new Set([0, 2, 3, 7, 11]);
  for (let i = 0; i < 12; i++) engine.sharedUniforms.uSubVis.value[i] = keep.has(i) ? 1.0 : 0.0;
  updateVisCount(); renderBom();
});

// Mobile Quick Thumb Pills & Slide-Over Drawer
const sidebar = document.getElementById('sidebar');
document.getElementById('btnOpenDrawer').addEventListener('click', () => sidebar.classList.add('open'));
document.getElementById('btnCloseDrawer').addEventListener('click', () => sidebar.classList.remove('open'));
document.getElementById('mobTour').addEventListener('click', () => document.getElementById('btnCinema').click());
document.getElementById('mobCut').addEventListener('click', () => {
  const steps = [0, 62, 100];
  const cur = Math.round(state.cutaway * 100);
  const next = steps.find(v => v > cur) ?? steps[0];
  sldCut.value = next; sldCut.dispatchEvent(new Event('input'));
});
document.getElementById('mobExp').addEventListener('click', () => {
  const next = state.explode < 0.25 ? 68 : 0;
  sldExp.value = next; sldExp.dispatchEvent(new Event('input'));
});
document.getElementById('mobRpm').addEventListener('click', () => {
  const steps = [900, 3200, 6800, 9000];
  const next = steps.find(v => v > state.rpm) ?? steps[0];
  sldRpm.value = next; sldRpm.dispatchEvent(new Event('input'));
});
document.getElementById('mobMode').addEventListener('click', () => setRenderMode((state.renderMode + 1) % 4));

// Stop auto-orbit/cinema tour when user grabs controls
controls.addEventListener('start', () => {
  state.autoOrbit = false;
  state.cinemaTour = false;
  camAnim = null;
  syncToggleBtns();
});

// Ultra-Fast (< 1.5 ms) Analytical Part Inspector on Tap/Click
const raycaster = new THREE.Raycaster();
const ptrNdc = new THREE.Vector2();
let downX = 0, downY = 0, downT = 0, lastTapT = 0;

function showPartInspector(p) {
  state.selectedPart = p;
  document.getElementById('inspector').classList.remove('hidden');
  document.getElementById('inspSerial').textContent = `#${String(p.id).padStart(5, '0')} / ${w16Data.parts.length.toLocaleString('ru-RU')}`;
  document.getElementById('inspName').textContent = p.name;
  document.getElementById('inspSub').textContent = SUBSYSTEMS[p.subId].name;
  document.getElementById('inspMat').textContent = p.matLabel;
  document.getElementById('inspGeo').textContent = GEO_NAMES[p.geoId];
  document.getElementById('inspKin').textContent =
    p.rotCh === -1 ? 'Возвратно-поступательная (КШМ / ГРМ)' :
    p.rotCh === 0  ? 'Неподвижный корпусной узел' :
    p.rotCh === 1  ? 'Вращение коленвала (1.0× RPM)' :
    p.rotCh <= 5   ? 'Вращение распредвала (0.5× RPM)' :
    p.rotCh <= 9   ? 'Ротор турбины (4.5× RPM)' :
    p.rotCh <= 13  ? 'Привод ГРМ / насосов' :
    'Передаточный вал КПП 7-DCT';

  engine.getPartLivePos(p.id - 1, _selPos);
  selectBox.position.copy(_selPos);
  const rad = p.geoId === 14 ? 0.52 : Math.max(0.22, Math.max(p.scale[0], p.scale[1], p.scale[2]) * 1.12);
  selectBox.scale.set(rad, rad, rad);
  selectBox.visible = true;
}

canvas.addEventListener('pointerdown', (e) => {
  if (e.isPrimary) { downX = e.clientX; downY = e.clientY; downT = performance.now(); }
});
canvas.addEventListener('pointerup', (e) => {
  if (!e.isPrimary || e.button === 2) return;
  const dist = Math.hypot(e.clientX - downX, e.clientY - downY);
  if (dist < 10) {
    const now = performance.now();
    if (now - lastTapT < 280) {
      flyToPreset('hero');
      lastTapT = 0;
      return;
    }
    lastTapT = now;
    const rect = canvas.getBoundingClientRect();
    ptrNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    ptrNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(ptrNdc, camera);
    const p = engine.pickPart(raycaster.ray, state.cutaway, state.explode);
    if (p) showPartInspector(p);
  }
});
document.getElementById('btnCloseInsp').addEventListener('click', () => {
  state.selectedPart = null;
  selectBox.visible = false;
  document.getElementById('inspector').classList.add('hidden');
});

// GLB Export Button
document.getElementById('btnExport').addEventListener('click', () => {
  const stEl = document.getElementById('exportStatus');
  stEl.textContent = 'Сборка бинарного .GLB (50 000 деталей)…';
  setTimeout(() => {
    try {
      const { out, totalLen } = buildW16GlbBinary(w16Data.parts, engine.sharedUniforms.uSubVis.value, state.explode);
      const blob = new Blob([out], { type: 'model/gltf-binary' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'hyperion_w16_50k.glb';
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 5000);
      stEl.textContent = `Экспортировано: ${(totalLen / 1048576).toFixed(1)} МБ (.glb)`;
    } catch (err) {
      stEl.textContent = `Ошибка: ${err.message}`;
    }
  }, 30);
});

// ============================================================================
// 5. ADAPTIVE PORTRAIT FOV RESIZE, TEST HOOK & 60 FPS RENDER LOOP
// ============================================================================
function handleResize() {
  const w = Math.max(1, canvas.parentElement.clientWidth);
  const h = Math.max(1, canvas.parentElement.clientHeight);
  const aspect = w / h;
  camera.fov = aspect < 1.0 ? Math.min(86, 42 / Math.pow(Math.max(0.32, aspect), 0.80)) : 42;
  camera.aspect = aspect;
  camera.updateProjectionMatrix();
  const pr = Math.min(window.devicePixelRatio || 1, w < 768 ? 1.5 : 2);
  renderer.setPixelRatio(pr);
  renderer.setSize(w, h, false);
  composer.setSize(w, h);
  bloomPass.setSize(Math.floor(w * (w < 768 ? 0.5 : 1)), Math.floor(h * (w < 768 ? 0.5 : 1)));
}
window.addEventListener('resize', handleResize);
handleResize();

// Hide loader cleanly
document.getElementById('loaderBar').style.width = '100%';
setTimeout(() => {
  const l = document.getElementById('loader');
  l.style.opacity = '0';
  setTimeout(() => l.remove(), 350);
}, 140);

// Automated inspection, fix verification & GLB validation API
window.__W16_API = {
  getStats: () => ({
    totalParts: w16Data.parts.length,
    subCounts: Array.from(w16Data.subCounts),
    totalTriangles: engine.totalTriangles,
  }),
  verifyFixes: () => {
    // 1. Cam timing gear eccentricity check against rotAxles[2..5]
    let maxCamEcc = 0;
    for (let b = 0; b < 4; b++) {
      const targetName = `Шестерня привода ГРМ #${b + 4}`;
      const gear = w16Data.parts.find(p => p.name === targetName);
      const ax = engine.axleVecs[2 + b];
      if (gear && ax) {
        maxCamEcc = Math.max(maxCamEcc, Math.hypot(gear.pos[1] - ax.x, gear.pos[2] - ax.y));
      } else {
        maxCamEcc = 999;
      }
    }
    // 2. Otto-cycle TDC firing alignment check across all 16 cylinders
    const cycleMod = 4 * Math.PI;
    let ottoTdcOk = true;
    for (const cyl of w16Data.cylinders) {
      const theta = cyl.firePhase;
      const gamma = theta + cyl.crankPhase - cyl.alpha;
      const sPiston = CRANK_R * Math.cos(gamma) + Math.sqrt(Math.max(0.01, ROD_LEN * ROD_LEN - Math.pow(CRANK_R * Math.sin(gamma), 2)));
      const otto = ((theta - cyl.firePhase + 2 * Math.PI) % cycleMod + cycleMod) % cycleMod;
      if (Math.abs(sPiston - (CRANK_R + ROD_LEN)) > 1e-4 || Math.abs(otto - 2 * Math.PI) > 1e-4) {
        ottoTdcOk = false;
      }
    }
    // 3. Analytical ray-picker speed & hit test at screen center
    const t0 = performance.now();
    raycaster.setFromCamera(new THREE.Vector2(0, 0), camera);
    const hit = engine.pickPart(raycaster.ray, state.cutaway, state.explode);
    const pickMs = +(performance.now() - t0).toFixed(2);
    return {
      totalParts: w16Data.parts.length,
      subCounts: Array.from(w16Data.subCounts),
      exact50k: w16Data.parts.length === 50000 && w16Data.subCounts.reduce((a, b) => a + b, 0) === 50000,
      maxCamEcc: +maxCamEcc.toFixed(6),
      ottoTdcOk,
      pickMs,
      pickedName: hit ? hit.name : null,
      pickedId: hit ? hit.id : null,
    };
  },
  validateGlb: () => {
    const t0 = performance.now();
    const { out, totalLen, nodeCount, meshCount } = buildW16GlbBinary(w16Data.parts, engine.sharedUniforms.uSubVis.value, state.explode);
    const dv = new DataView(out.buffer);
    const jsonLen = dv.getUint32(12, true);
    return {
      validMagic: dv.getUint32(0, true) === 0x46546C67,
      version: dv.getUint32(4, true),
      validChunks: dv.getUint32(16, true) === 0x4E4F534A && dv.getUint32(20 + jsonLen + 4, true) === 0x004E4942,
      sizeMB: +(totalLen / 1048576).toFixed(2),
      nodeCount, meshCount,
      buildMs: Math.round(performance.now() - t0),
    };
  },
  setPreset: (k) => { state.autoOrbit = false; state.cinemaTour = false; syncToggleBtns(); flyToPreset(k, true); },
  setState: (o) => {
    if (o.rpm !== undefined) { state.rpm = o.rpm; sldRpm.value = o.rpm; }
    if (o.gear !== undefined) {
      state.gear = o.gear;
      document.querySelectorAll('.gear-btn').forEach(b => b.classList.toggle('active', Number(b.dataset.gear) === state.gear));
    }
    if (o.cutaway !== undefined) { state.cutaway = o.cutaway; sldCut.value = Math.round(o.cutaway * 100); engine.sharedUniforms.uCutaway.value = o.cutaway; document.getElementById('valCut').textContent = `${Math.round(o.cutaway * 100)}%`; }
    if (o.explode !== undefined) { state.explode = o.explode; sldExp.value = Math.round(o.explode * 100); document.getElementById('valExp').textContent = `${Math.round(o.explode * 100)}%`; }
    if (o.renderMode !== undefined) setRenderMode(o.renderMode);
    if (o.autoOrbit !== undefined) { state.autoOrbit = o.autoOrbit; syncToggleBtns(); }
    updateTelemetryReadout();
  },
};

let lastNow = performance.now();
let fpsN = 0, fpsAcc = 0;

function animate(now) {
  requestAnimationFrame(animate);
  const dt = Math.min(0.05, (now - lastNow) * 0.001);
  lastNow = now;

  fpsN++; fpsAcc += dt;
  if (fpsAcc >= 0.4) {
    document.getElementById('hudFps').textContent = Math.round(fpsN / fpsAcc);
    fpsN = 0; fpsAcc = 0;
  }

  // Advance crankshaft smoothly (scaled so pistons, valves & sparks stay readable at 9,000 RPM)
  const visualOmega = (state.rpm / 9000) * 14.5;
  state.crankAngle += dt * visualOmega;
  engine.sharedUniforms.uTime.value = now * 0.001;

  // Update all 50,000 parts (22 GPU axles + 16 pistons/rods + 64 valves/springs + 16 firing flashes!)
  engine.updateKinematics(state.crankAngle, state.rpm, state.gear, state.explode);
  studioFloor.mat.uniforms.uHeat.value = engine.sharedUniforms.uHeat.value;

  // Keep 3D selection wireframe locked onto moving/exploding part
  if (state.selectedPart && selectBox.visible) {
    engine.getPartLivePos(state.selectedPart.id - 1, _selPos);
    selectBox.position.copy(_selPos);
  }

  // Camera transitions / Cinema Tour / Auto-Orbit
  if (state.cinemaTour) {
    state.tourTime = (state.tourTime + dt * 0.032) % 1.0;
    camera.position.copy(tourPosCurve.getPointAt(state.tourTime));
    controls.target.copy(tourTargetCurve.getPointAt(state.tourTime));
    controls.update();
  } else if (camAnim) {
    camAnim.t = Math.min(1, camAnim.t + dt * 2.2);
    const e = 1 - Math.pow(1 - camAnim.t, 3);
    camera.position.lerpVectors(camAnim.p0, camAnim.p1, e);
    controls.target.lerpVectors(camAnim.t0, camAnim.t1, e);
    controls.update();
    if (camAnim.t >= 1) camAnim = null;
  } else {
    if (state.autoOrbit) {
      const off = camera.position.clone().sub(controls.target);
      off.applyAxisAngle(new THREE.Vector3(0, 1, 0), dt * 0.18);
      camera.position.copy(controls.target).add(off);
    }
    controls.update();
  }

  // Render with HDR UnrealBloom or direct crisp pass
  if (state.bloomEnabled && state.renderMode !== 2) {
    bloomPass.strength = state.renderMode === 3 ? 0.14 : (0.18 + engine.sharedUniforms.uHeat.value * 0.28);
    composer.render();
  } else {
    renderer.render(scene, camera);
  }
}

requestAnimationFrame(animate);
