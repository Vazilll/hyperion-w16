import * as THREE from 'three';

export const SUBSYSTEMS = [
  { id: 0,  key: 'crank_pistons',       name: 'Коленвал, маховик и 16 поршней',   target: 4200, color: '#e2e8f0' },
  { id: 1,  key: 'engine_block',        name: 'Блок цилиндров W16 (ЧПУ-разрез)',  target: 4600, color: '#94a3b8' },
  { id: 2,  key: 'heads_valvetrain',    name: '4 ГБЦ, распредвалы и 64 клапана',  target: 6400, color: '#ef4444' },
  { id: 3,  key: 'quad_turbos',         name: '4 Турбины и выпускные коллекторы', target: 5200, color: '#f97316' },
  { id: 4,  key: 'carbon_intake',       name: 'Карбоновые ресиверы и дроссели',   target: 3400, color: '#64748b' },
  { id: 5,  key: 'fuel_ignition',       name: 'Топливные рампы, 32 форсунки',     target: 3200, color: '#fb7185' },
  { id: 6,  key: 'intercoolers',        name: 'Интеркулеры и радиаторы (4800 рёбер)', target: 7400, color: '#38bdf8' },
  { id: 7,  key: 'dct_gearbox',         name: '7-ступенчатая КПП DCT (24 шест.)', target: 5800, color: '#fbbf24' },
  { id: 8,  key: 'lubrication_cooling', name: 'Сухой картер, маслонасос и помпы', target: 2800, color: '#22d3ee' },
  { id: 9,  key: 'ecu_wiring',          name: 'Двойной ECU, датчики и жгуты',     target: 2200, color: '#a78bfa' },
  { id: 10, key: 'subframe_stand',      name: 'Титановый подрамник и подвеска',   target: 2400, color: '#34d399' },
  { id: 11, key: 'fasteners_bearings',  name: 'Подшипники и титановый крепёж',    target: 2400, color: '#cbd5e1' },
];

// Material presets: [r, g, b, metalness, roughness, emissive, thermalFlag, label]
// thermalFlag: 0=none, 1=exhaust incandescence (glows with RPM!), 2=combustion flash (dynamic), 3=LED accent
export const MAT = {
  BILLET_ALU:   [0.78, 0.81, 0.85, 0.90, 0.25, 0.0, 0, 'Кованый авиационный алюминий 7075-T6'],
  BILLET_DARK:  [0.34, 0.37, 0.42, 0.86, 0.34, 0.0, 0, 'Анодированный литой магний'],
  TI_FORGED:    [0.64, 0.67, 0.72, 0.93, 0.23, 0.0, 0, 'Кованый титан Ti-6Al-4V'],
  TI_BLUED:     [0.44, 0.50, 0.66, 0.95, 0.18, 0.0, 0, 'Термосиний титан выхлопа'],
  CHROME:       [0.91, 0.93, 0.96, 0.98, 0.09, 0.0, 0, 'Полированная сталь 300M / хром'],
  STEEL_GEAR:   [0.62, 0.65, 0.70, 0.93, 0.22, 0.0, 0, 'Цементированная сталь 9310'],
  CARBON:       [0.12, 0.13, 0.16, 0.22, 0.28, 0.0, 0, 'Глянцевый автоклавный карбон CFRP'],
  CRIMSON_ANO:  [0.82, 0.13, 0.14, 0.78, 0.24, 0.0, 0, 'Анодированный магний (кармин)'],
  COBALT_ANO:   [0.12, 0.44, 0.90, 0.84, 0.22, 0.0, 0, 'Анодированный алюминий AN (кобальт)'],
  GOLD_BRASS:   [0.86, 0.68, 0.28, 0.95, 0.19, 0.0, 0, 'Синхронизаторная бронза / латунь'],
  COPPER:       [0.86, 0.46, 0.26, 0.93, 0.22, 0.0, 0, 'Медно-никелевый теплообменный сплав'],
  INCONEL_HOT:  [0.54, 0.47, 0.44, 0.92, 0.26, 0.0, 1, 'Жаропрочный Инконель 718 (выпуск)'],
  SPRING_BLUE:  [0.24, 0.36, 0.58, 0.88, 0.26, 0.0, 0, 'Хром-кремниевая пружинная сталь'],
  FIRE_PLASMA:  [1.00, 0.46, 0.10, 0.00, 0.35, 3.2, 2, 'Вспышка сгорания в цилиндре'],
  LED_CYAN:     [0.18, 0.88, 1.00, 0.10, 0.20, 2.2, 3, 'Индикатор телеметрии ECU'],
  RUBBER_HOSE:  [0.14, 0.15, 0.18, 0.08, 0.68, 0.0, 0, 'Армированный силикон / кевлар'],
};

const PI = Math.PI;
const TAU = Math.PI * 2;
const _vA = new THREE.Vector3();
const _vB = new THREE.Vector3();
const _vX = new THREE.Vector3(1, 0, 0);
const _vY = new THREE.Vector3(0, 1, 0);
const _qA = new THREE.Quaternion();
const _qB = new THREE.Quaternion();

function qAxis(ax, ay, az, rad) {
  return new THREE.Quaternion().setFromAxisAngle(_vA.set(ax, ay, az).normalize(), rad).toArray();
}
function qMul(a, b) {
  return _qA.fromArray(a).multiply(_qB.fromArray(b)).toArray();
}
function qAlignX(dx, dy, dz) {
  _vB.set(dx, dy, dz);
  if (_vB.lengthSq() < 1e-10) return [0, 0, 0, 1];
  return new THREE.Quaternion().setFromUnitVectors(_vX, _vB.normalize()).toArray();
}
function qAlignY(dx, dy, dz) {
  _vB.set(dx, dy, dz);
  if (_vB.lengthSq() < 1e-10) return [0, 0, 0, 1];
  return new THREE.Quaternion().setFromUnitVectors(_vY, _vB.normalize()).toArray();
}

// Exact W16 Cylinder Bank Geometry Constants
export const CRANK_R = 0.45;
export const ROD_LEN = 1.58;
export const BANK_ANGLES = [
  -52.5 * PI / 180, // Bank 0: Outer Left
  -37.5 * PI / 180, // Bank 1: Inner Left
   37.5 * PI / 180, // Bank 2: Inner Right
   52.5 * PI / 180, // Bank 3: Outer Right
];
// Authentic 16-cylinder 45-degree-spaced firing phases across 720 deg (4*PI)
const FIRING_SLOT = [
  0, 4, 8, 12,   // Bank 0
  2, 6, 10, 14,  // Bank 1
  1, 5, 9, 13,   // Bank 2
  3, 7, 11, 15,  // Bank 3
];

export function buildHyperionW16() {
  const parts = [];
  const subCounts = new Int32Array(12);

  // Kinematic metadata for exact slider-crank & Otto-cycle animation
  const cylinders = []; // 16 cylinders: { bank, x, alpha, crankPhase, firePhase, pistonIdx, ringIdxs, pinIdx, rodIdx, flashIdx, valves: [{idx, springIdx, isExhaust, baseS, localX, localZ}] }

  // 22 GPU rotation axles: [pivotY, pivotZ, speedRatio, axisType (0=X, 1=Z)]
  // 0: unused/static
  // 1: Crankshaft (1.0x)
  // 2..5: 4 Camshafts (0.5x)
  // 6..9: 4 Quad-Turbochargers (4.5x)
  // 10..13: Front timing/oil/water accessories
  // 14..21: 7-Speed DCT shafts & differential!
  const rotAxles = Array.from({ length: 22 }, () => ({ py: 0, pz: 0, ratio: 0, axisType: 0, role: 'static' }));
  rotAxles[1] = { py: 0, pz: 0, ratio: 1.0, axisType: 0, role: 'crank' };

  let rng = 16092026;
  const rand = () => {
    rng = (rng * 1664525 + 1013904223) >>> 0;
    return rng / 4294967296;
  };

  /**
   * cutFlag: 0 = never cut (internals, pistons, turbos wheels, gears, shafts)
   *          1 = cuttable outer block / heads / valve covers / turbo shells / gearbox cover!
   *          2 = upper carbon airboxes / top shields (opens first in cutaway!)
   * rotCh: 0 = static, 1..21 = GPU rotating axle, -1 = CPU kinematic (pistons/rods/valves/flashes)
   */
  function addPart(geoId, px, py, pz, quat, sx, sy, sz, mat, subId, cutFlag, ex, ey, ez, rotCh, name) {
    const jitter = mat[6] === 0 ? (rand() - 0.5) * 0.032 : 0;
    const r = Math.min(1, Math.max(0, mat[0] + jitter));
    const g = Math.min(1, Math.max(0, mat[1] + jitter));
    const b = Math.min(1, Math.max(0, mat[2] + jitter));
    const scaleVec = geoId === 11
      ? [Math.max(0.14, sy / 0.13), sx, sz]
      : [sx, sy, sz];
    const idx = parts.length;
    parts.push({
      id: idx + 1,
      geoId,
      pos: [px, py, pz],
      quat: quat || [0, 0, 0, 1],
      scale: scaleVec,
      color: [r, g, b],
      metalness: mat[3],
      roughness: Math.min(0.95, Math.max(0.06, mat[4] + (rand() - 0.5) * 0.035)),
      emissive: mat[5],
      thermalFlag: mat[6],
      matLabel: mat[7],
      subId,
      cutFlag,
      explode: [ex, ey, ez],
      rotCh,
      name,
    });
    subCounts[subId]++;
    return idx;
  }

  function addStrut(a, b, thick, mat, subId, cutFlag, ex, ey, ez, rotCh, name, geoId = 9) {
    const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2];
    const len = Math.hypot(dx, dy, dz);
    const q = geoId === 10 ? qAlignY(dx, dy, dz) : qAlignX(dx, dy, dz);
    const sx = geoId === 10 ? thick : len;
    const sy = geoId === 10 ? len : thick;
    return addPart(geoId, (a[0]+b[0])*0.5, (a[1]+b[1])*0.5, (a[2]+b[2])*0.5, q, sx, sy, thick, mat, subId, cutFlag, ex, ey, ez, rotCh, name);
  }

  // Helper: place along cylinder bank axis (alpha around X, s = distance from crankshaft center, t = transverse offset)
  function bankPoint(x, alpha, s, t = 0) {
    const ca = Math.cos(alpha), sa = Math.sin(alpha);
    return [x, s * ca - t * sa, s * sa + t * ca];
  }
  function addBankPart(geoId, x, alpha, s, t, localQ, sx, sy, sz, mat, subId, cutFlag, exX, exRadial, rotCh, name) {
    const p = bankPoint(x, alpha, s, t);
    const qBank = qAxis(1, 0, 0, alpha);
    const q = localQ ? qMul(qBank, localQ) : qBank;
    return addPart(geoId, p[0], p[1], p[2], q, sx, sy, sz, mat, subId, cutFlag, exX, Math.cos(alpha) * exRadial, Math.sin(alpha) * exRadial, rotCh, name);
  }

  // Build 16 cylinder descriptors in exact VR8x2 W16 geometry
  const outerXs = [-3.36, -1.68, 0.00, 1.68];
  const innerXs = [-2.52, -0.84, 0.84, 2.52];
  for (let bank = 0; bank < 4; bank++) {
    const alpha = BANK_ANGLES[bank];
    const xs = (bank === 0 || bank === 3) ? outerXs : innerXs;
    for (let k = 0; k < 4; k++) {
      const cIdx = bank * 4 + k;
      const fireSlot = FIRING_SLOT[cIdx];
      const firePhase = (fireSlot / 16) * (4 * PI); // 0..4*PI (720 deg Otto cycle)
      // At TDC firing (theta + crankPhase - alpha = 0 mod 2PI), choose crankPhase so firing aligns cleanly
      const crankPhase = alpha - firePhase;
      cylinders.push({
        id: cIdx + 1,
        bank,
        k,
        x: xs[k] + (bank < 2 ? -0.13 : 0.13),
        alpha,
        crankPhase,
        firePhase,
        pistonIdx: -1,
        ringIdxs: [],
        pinIdx: -1,
        rodIdx: -1,
        flashIdx: -1,
        valves: [],
      });
    }
  }

  // ==========================================================================
  // SUBSYSTEM 0: CRANKSHAFT, FLYWHEEL & 16 PISTON-ROD ASSEMBLIES — EXACTLY 4,200
  // ==========================================================================
  {
    const S = 0;
    // 1. Billet Forged Steel Crankshaft (9 main journals + 16 crankpins/cheek webs + damper + flywheel = 160 parts, rotCh = 1)
    for (let j = 0; j < 9; j++) {
      const jx = -3.78 + j * 0.84;
      addPart(10, jx, 0, 0, qAxis(0, 0, 1, PI*0.5), 0.44, 0.34, 0.44, MAT.CHROME, S, 0, 0, -1.4, 0, 1, `Коренная шейка коленвала #${j+1}`);
      addPart(11, jx, 0, 0, null, 0.50, 0.05, 0.50, MAT.GOLD_BRASS, S, 0, 0, -1.4, 0, 1, `Масляная канавка шейки #${j+1}`);
    }
    // 16 crankpins + 16 sculpted crank cheek webs connecting pin cleanly to centerline + 16 tungsten balance plugs (48)
    for (let c = 0; c < 16; c++) {
      const cyl = cylinders[c];
      const pinAng = cyl.crankPhase;
      const py = CRANK_R * Math.cos(pinAng), pz = CRANK_R * Math.sin(pinAng);
      const cheekSide = cyl.bank < 2 ? -0.12 : 0.12;
      addPart(10, cyl.x, py, pz, qAxis(0, 0, 1, PI*0.5), 0.32, 0.21, 0.32, MAT.CHROME, S, 0, 0, -1.4, 0, 1, `Шатунная шейка коленвала #${c+1}`);
      // Connected crank cheek web spanning from counterweight (-0.42) across main journal (0) to crankpin (+0.45)
      addPart(8, cyl.x + cheekSide, py * 0.06, pz * 0.06, qAxis(1, 0, 0, pinAng), 0.09, 1.08, 0.48, MAT.TI_FORGED, S, 0, 0, -1.4, 0, 1, `Щека и противовес коленвала #${c+1}`);
      addPart(5, cyl.x + cheekSide, -py * 0.96, -pz * 0.96, qAxis(1, 0, 0, pinAng + PI), 0.055, 0.085, 0.055, MAT.GOLD_BRASS, S, 0, 0, -1.4, 0, 1, `Балансировочный груз вольфрама #${c+1}`);
    }
    // Front torsional harmonic damper + rear billet flywheel with 72 starter ring-gear teeth (94 parts -> 18+48+94 = 160!)
    addPart(10, -4.24, 0, 0, qAxis(0, 0, 1, PI*0.5), 1.02, 0.22, 1.02, MAT.BILLET_DARK, S, 0, -1.2, 0, 0, 1, 'Демпфер крутильных колебаний коленвала');
    addPart(2,  -4.08, 0, 0, null, 0.16, 0.80, 0.80, MAT.STEEL_GEAR, S, 0, -1.0, 0, 0, 1, 'Ведущая шестерня ГРМ коленвала');
    addPart(10,  3.35, 0, 0, qAxis(0, 0, 1, PI*0.5), 2.15, 0.18, 2.15, MAT.TI_FORGED, S, 0, 1.4, 0, 0, 1, 'Облегчённый титановый маховик');
    addPart(11,  3.35, 0, 0, null, 2.22, 0.14, 2.22, MAT.STEEL_GEAR, S, 0, 1.4, 0, 0, 1, 'Венец стартера маховика');
    for (let i = 0; i < 18; i++) {
      const th = (i / 18) * TAU;
      addPart(5, 3.44, Math.cos(th)*0.52, Math.sin(th)*0.52, qAxis(0, 0, 1, -PI*0.5), 0.05, 0.08, 0.05, MAT.CHROME, S, 0, 1.4, 0, 0, 1, 'Титановый болт крепления маховика');
    }
    for (let i = 0; i < 72; i++) {
      const th = (i / 72) * TAU;
      addPart(8, 3.35, Math.cos(th)*1.12, Math.sin(th)*1.12, qAxis(1, 0, 0, th), 0.14, 0.07, 0.045, MAT.CHROME, S, 0, 1.4, 0, 0, 1, 'Зуб стартерного венца маховика');
    }

    // 2. 16 Live Reciprocating Forged Pistons + 48 Rings + 16 Wrist Pins + 16 Articulated Connecting Rods (= 96 LIVE KINEMATIC PARTS, rotCh = -1!)
    for (let c = 0; c < 16; c++) {
      const cyl = cylinders[c];
      const pIdx = addBankPart(0, cyl.x, cyl.alpha, 1.80, 0, null, 0.78, 0.78, 0.78, MAT.BILLET_ALU, S, 0, 0, 1.2, -1, `Кованый поршень W16 #${c+1}`);
      const r0 = addBankPart(11, cyl.x, cyl.alpha, 2.11, 0, qAxis(0, 0, 1, PI*0.5), 0.79, 0.026, 0.79, MAT.CHROME, S, 0, 0, 1.2, -1, `Верхнее компрессионное кольцо #${c+1}`);
      const r1 = addBankPart(11, cyl.x, cyl.alpha, 2.00, 0, qAxis(0, 0, 1, PI*0.5), 0.79, 0.026, 0.79, MAT.TI_FORGED, S, 0, 0, 1.2, -1, `Нижнее компрессионное кольцо #${c+1}`);
      const r2 = addBankPart(11, cyl.x, cyl.alpha, 1.88, 0, qAxis(0, 0, 1, PI*0.5), 0.79, 0.026, 0.79, MAT.GOLD_BRASS, S, 0, 0, 1.2, -1, `Маслосъёмное кольцо поршня #${c+1}`);
      const pinIdx = addBankPart(10, cyl.x, cyl.alpha, 1.80, 0, qAxis(0, 0, 1, PI*0.5), 0.18, 0.72, 0.18, MAT.CHROME, S, 0, 0, 1.2, -1, `Поршневой палец с DLC-покрытием #${c+1}`);
      const rodIdx = addBankPart(1, cyl.x, cyl.alpha, 0.45, 0, null, 0.88, ROD_LEN, 0.88, MAT.TI_FORGED, S, 0, 0, 0.4, -1, `Титановый H-образный шатун #${c+1}`);
      cyl.pistonIdx = pIdx;
      cyl.ringIdxs = [r0, r1, r2];
      cyl.pinIdx = pinIdx;
      cyl.rodIdx = rodIdx;
    }

    // 3. Main Bearing Caps, Tri-Metal Shells, Oil Squirters, Crank Web Bolts & Micro-Hardware (remaining: 4200 - (160 + 96) = 3,944)
    // 9 Main bearing bulkhead caps x 44 parts = 396
    for (let j = 0; j < 9; j++) {
      const jx = -3.78 + j * 0.84;
      addPart(8, jx, -0.48, 0, null, 0.30, 0.56, 1.50, MAT.BILLET_DARK, S, 0, 0, -1.6, 0, 0, `Коренная крышка подшипника #${j+1}`);
      addPart(11, jx, 0, 0, null, 0.54, 0.24, 0.54, MAT.GOLD_BRASS, S, 0, 0, -1.5, 0, 0, `Триметаллический вкладыш #${j+1}`);
      for (let b = 0; b < 42; b++) {
        const side = b < 21 ? -1 : 1;
        const k = b % 21;
        const bz = side * (0.36 + (k % 7) * 0.062);
        const by = -0.32 - Math.floor(k / 7) * 0.20;
        addPart(b % 3 === 0 ? 5 : 12, jx + ((k % 3) - 1) * 0.08, by, bz, qAxis(0, 0, 1, PI), 0.044, 0.09, 0.044, b % 5 === 0 ? MAT.GOLD_BRASS : MAT.CHROME, S, 0, 0, -1.65, 0, 0, 'Силовая шпилька коренной крышки ARP');
      }
    }
    // 16 Piston Oil-Cooling Squirter Jets + Clean Lower Bulkhead Hardware (3,548 parts -> 16 x 221 + 12 = 3,548!)
    for (let c = 0; c < 16; c++) {
      const cyl = cylinders[c];
      // Oil cooling jet beneath each cylinder
      addBankPart(7, cyl.x + (cyl.bank < 2 ? -0.18 : 0.18), cyl.alpha, 0.88, 0.26, null, 0.15, 0.15, 0.15, MAT.COPPER, S, 0, 0, -0.8, 0, `Масляная форсунка охлаждения поршня #${c+1}`);
      // 220 structured lower main-bearing bulkhead ribs, oil-gallery plugs & locking studs (kept cleanly below y=-0.28!)
      for (let k = 0; k < 220; k++) {
        const row = k % 10;
        const col = Math.floor(k / 10); // 0..21
        const side = row < 5 ? -1 : 1;
        const rIdx = row % 5;
        const bx = cyl.x - 0.34 + (col / 21) * 0.68;
        const by = -0.32 - rIdx * 0.155;
        const bz = side * (0.38 + (col % 4) * 0.14);
        const isPlug = (k % 5 === 0);
        addPart(isPlug ? 5 : 8, bx, by, bz, isPlug ? qAxis(0, 0, 1, PI) : null, isPlug ? 0.032 : 0.042, isPlug ? 0.055 : 0.08, isPlug ? 0.032 : 0.06, k % 7 === 0 ? MAT.GOLD_BRASS : (isPlug ? MAT.CHROME : MAT.BILLET_DARK), S, 0, 0, -1.5, 0, 0, 'Узел коренной опоры и маслоканала картера');
      }
    }
    for (let i = 0; i < 12; i++) {
      const th = (i / 12) * TAU;
      addPart(5, -4.35, Math.cos(th)*0.36, Math.sin(th)*0.36, qAxis(0, 0, 1, PI*0.5), 0.045, 0.08, 0.045, MAT.CHROME, S, 0, -1.3, 0, 0, 1, 'Болт демпфера коленвала');
    }
  }

  // ==========================================================================
  // SUBSYSTEM 1: CNC BILLET W16 CYLINDER BLOCK (CUTAWAY!) — EXACTLY 4,600
  // ==========================================================================
  {
    const S = 1;
    // 1. 16 Nikasil-Plated Honed Cylinder Sleeves (16 x 48 sleeve/cooling-jacket segments = 768)
    for (let c = 0; c < 16; c++) {
      const cyl = cylinders[c];
      for (let ring = 0; ring < 3; ring++) {
        const rs = 1.10 + ring * 0.48;
        for (let seg = 0; seg < 16; seg++) {
          const a = (seg / 16) * TAU;
          const cutF = (cyl.bank >= 2 && Math.sin(a) > -0.15) ? 1 : 0; // Right side sleeves cleanly slice open in cutaway!
          const p = bankPoint(cyl.x + Math.cos(a) * 0.44, cyl.alpha, rs, Math.sin(a) * 0.44);
          const q = qMul(qAxis(1, 0, 0, cyl.alpha), qAxis(0, 1, 0, -a));
          addPart(8, p[0], p[1], p[2], q, 0.16, 0.44, 0.07, ring === 1 ? MAT.STEEL_GEAR : MAT.BILLET_ALU, S, cutF, 0, Math.cos(cyl.alpha)*0.8, Math.sin(cyl.alpha)*0.8, 0, `Гильза цилиндра с покрытием Никасил #${c+1}`);
        }
      }
    }

    // 2. Main CNC Billet W16 Block Casting Flanks, Water-Jacket Fins & Deck Plates (2,552 parts)
    // Left & Right VR8 block outer walls + cooling fins + internal crankcase ladder ribs
    for (let side = 0; side < 2; side++) {
      const sgn = side === 0 ? -1 : 1;
      const bankAng = sgn * 45 * PI / 180;
      const cutF = side === 1 ? 1 : 0; // Right-front side opens cleanly in cutaway so all 8 right pistons shine!
      // Centered deck plate + flush outer billet crankcase wall panels (44 axial stations x 29 = 1,276 per side -> 2,552 total!)
      for (let st = 0; st < 44; st++) {
        const bx = -3.85 + (st / 43) * 6.85;
        // Centered deck rail spanning both VR8 cylinder banks + flush outer skirt + 10 recessed cooling ribs + 10 internal ribs + 7 bolts = 29!
        addBankPart(8, bx, bankAng, 2.48, 0.0, null, 0.165, 0.14, 1.75, MAT.BILLET_ALU, S, cutF, 0, 1.4, 0, 'Верхняя плита блока цилиндров W16');
        addBankPart(8, bx, bankAng, 1.55, sgn * 0.92, null, 0.165, 1.66, 0.16, MAT.BILLET_DARK, S, cutF, 0, 1.6, 0, 'Силовая стенка блока W16 (фрезеровка ЧПУ)');
        for (let r = 0; r < 10; r++) {
          const rs = 0.72 + r * 0.18;
          addBankPart(15, bx, bankAng, rs, sgn * 0.99, qAxis(0, 0, 1, PI*0.5), 0.14, 0.08, 0.11, r % 2 === 0 ? MAT.BILLET_DARK : MAT.TI_FORGED, S, cutF, 0, 1.7, 0, 'Ребро охлаждения рубашки блока W16');
          addBankPart(8, bx, bankAng, rs, sgn * -0.58, null, 0.14, 0.14, 0.22, MAT.BILLET_DARK, S, cutF, 0, 1.1, 0, 'Внутренняя перегородка развала блока');
        }
        for (let b = 0; b < 7; b++) {
          const bs = 0.45 + b * 0.30;
          addBankPart(5, bx, bankAng, bs, sgn * 1.03, qAxis(0, 0, 1, sgn * -PI*0.5), 0.036, 0.055, 0.036, b % 3 === 0 ? MAT.GOLD_BRASS : MAT.CHROME, S, cutF, 0, 1.8, 0, 'Болт силовой рамы блока цилиндров');
        }
      }
    }

    // 3. 128 Heavy Titanium Cylinder Head Studs + 128 Washers + 128 Hex Nuts + 896 Crankcase Cross-Bolts & Bellhousing Flange (= 1,280; 768+2552+1280 = 4,600!)
    for (let i = 0; i < 128; i++) {
      const bank = i % 4;
      const idx = Math.floor(i / 4);
      const alpha = BANK_ANGLES[bank];
      const bx = -3.75 + (idx / 31) * 6.55;
      const tOff = (idx % 2 === 0 ? -0.46 : 0.46);
      const cutF = bank >= 2 ? 1 : 0;
      addBankPart(10, bx, alpha, 2.58, tOff, null, 0.055, 0.46, 0.055, MAT.TI_FORGED, S, cutF, 0, 1.8, 0, 'Титановая шпилька ГБЦ M12');
      addBankPart(11, bx, alpha, 2.78, tOff, qAxis(0, 0, 1, PI*0.5), 0.11, 0.025, 0.11, MAT.GOLD_BRASS, S, cutF, 0, 1.9, 0, 'Шайба шпильки ГБЦ');
      addBankPart(5,  bx, alpha, 2.82, tOff, null, 0.068, 0.09, 0.068, MAT.CHROME, S, cutF, 0, 1.95, 0, 'Гайка шпильки ГБЦ');
    }
    // Rear bellhousing mounting flange & crankcase ladder webbing (896 parts)
    for (let i = 0; i < 896; i++) {
      if (i < 96) {
        const th = (i / 96) * TAU;
        addPart(i % 2 === 0 ? 8 : 5, 3.12, Math.cos(th)*1.38, Math.sin(th)*1.38, qAxis(1, 0, 0, th), 0.18, 0.22, 0.16, i % 2 === 0 ? MAT.BILLET_ALU : MAT.CHROME, S, Math.sin(th) > 0 && Math.cos(th) > -0.2 ? 1 : 0, 0.5, Math.cos(th)*0.8, Math.sin(th)*0.8, 0, 'Фланец стыковки блока с колоколом КПП');
      } else {
        const k = i - 96; // 800 crankcase structural webs, cross-bolts & freeze plugs
        const row = k % 10;
        const col = Math.floor(k / 10);
        const bx = -3.80 + (col / 79) * 6.80;
        const side = row < 5 ? -1 : 1;
        const by = -0.15 - (row % 5) * 0.18;
        const bz = side * (0.95 + (row % 5) * 0.06);
        addPart(k % 3 === 0 ? 5 : 8, bx, by, bz, null, 0.085, 0.14, 0.14, k % 5 === 0 ? MAT.CHROME : MAT.BILLET_DARK, S, side > 0 ? 1 : 0, 0, -0.8, side * 1.2, 0, 'Поперечное ребро жёсткости картера W16');
      }
    }
  }

  // ==========================================================================
  // SUBSYSTEM 2: 4 CYLINDER HEADS, 4 CAMSHAFTS, 64 VALVES & TIMING TRAIN — EXACTLY 6,400
  // ==========================================================================
  {
    const S = 2;
    // 1. 4 Overhead Camshafts (rotCh = 2..5) + 64 Egg-Shaped Cam Lobes + 32 Cam Caps + 64 Cap Bolts = 164 parts
    for (let b = 0; b < 4; b++) {
      const alpha = BANK_ANGLES[b];
      const camPt = bankPoint(-0.42, alpha, 3.42, 0);
      rotAxles[2 + b] = { py: camPt[1], pz: camPt[2], ratio: 0.5, axisType: 0, role: 'cam' };
      addBankPart(10, -0.42, alpha, 3.42, 0, qAxis(0, 0, 1, PI*0.5), 0.19, 7.25, 0.19, MAT.CHROME, S, 0, 0, 2.5, 2 + b, `Верхний распредвал ГБЦ #${b+1}`);
      for (let k = 0; k < 16; k++) {
        const lx = -3.55 + k * 0.42;
        addBankPart(8, lx, alpha, 3.42, 0.08, qAxis(1, 0, 0, k * 0.8), 0.12, 0.34, 0.24, MAT.STEEL_GEAR, S, 0, 0, 2.5, 2 + b, `Кулачок распредвала #${b+1}-${k+1}`);
      }
      for (let cap = 0; cap < 8; cap++) {
        const cx = -3.65 + cap * 0.92;
        addBankPart(8, cx, alpha, 3.44, 0, null, 0.18, 0.28, 0.52, MAT.BILLET_ALU, S, b >= 2 ? 1 : 0, 0, 2.6, 0, 'Постель распредвала ГБЦ');
        addBankPart(5, cx, alpha, 3.58,  0.20, null, 0.036, 0.07, 0.036, MAT.CHROME, S, b >= 2 ? 1 : 0, 0, 2.65, 0, 'Болт постели распредвала');
        addBankPart(5, cx, alpha, 3.58, -0.20, null, 0.036, 0.07, 0.036, MAT.CHROME, S, b >= 2 ? 1 : 0, 0, 2.65, 0, 'Болт постели распредвала');
      }
    }

    // 2. 64 LIVE RECIPROCATING TITANIUM POPPET VALVES + 64 HELICAL COIL SPRINGS + 16 COMBUSTION PLASMA FLASHES (= 144 LIVE KINEMATIC PARTS, rotCh = -1!)
    for (let c = 0; c < 16; c++) {
      const cyl = cylinders[c];
      // 4 valves per cylinder (2 intake on inner side, 2 exhaust on outer side)
      const outerSide = cyl.bank < 2 ? -1 : 1;
      const vOffsets = [
        { dx: -0.17, dt: -outerSide * 0.18, isExhaust: false },
        { dx:  0.17, dt: -outerSide * 0.18, isExhaust: false },
        { dx: -0.17, dt:  outerSide * 0.18, isExhaust: true  },
        { dx:  0.17, dt:  outerSide * 0.18, isExhaust: true  },
      ];
      for (let v = 0; v < 4; v++) {
        const vo = vOffsets[v];
        const vIdx = addBankPart(3, cyl.x + vo.dx, cyl.alpha, 2.58, vo.dt, null, 0.25, 0.85, 0.25, vo.isExhaust ? MAT.INCONEL_HOT : MAT.TI_FORGED, S, 0, 0, 2.2, -1, vo.isExhaust ? `Выпускной титановый клапан #${c+1}` : `Впускной титановый клапан #${c+1}`);
        const sIdx = addBankPart(4, cyl.x + vo.dx, cyl.alpha, 3.08, vo.dt, null, 0.22, 0.42, 0.22, MAT.SPRING_BLUE, S, 0, 0, 2.35, -1, `Винтовая клапанная пружина #${c+1}`);
        cyl.valves.push({ idx: vIdx, springIdx: sIdx, isExhaust: vo.isExhaust, dx: vo.dx, dt: vo.dt, baseS: 2.58 });
      }
      // Glowing Spark-Ignition Combustion Chamber Plasma Flash (hidden/dim until firing stroke!)
      const fIdx = addBankPart(12, cyl.x, cyl.alpha, 2.48, 0, null, 0.58, 0.22, 0.58, MAT.FIRE_PLASMA, S, 0, 0, 1.5, -1, `Камера сгорания цилиндра #${c+1}`);
      cyl.flashIdx = fIdx;
    }

    // 3. Concentric Front Timing Gear Train & Perimeter Roller Chains (x = -4.08: 420 parts)
    const camPts = [0, 1, 2, 3].map(b => bankPoint(-4.08, BANK_ANGLES[b], 3.42, 0));
    const timingGears = [
      { px: -3.94, py:  0.00, pz:  0.00, r: 0.36, ch: 1,  mat: MAT.STEEL_GEAR }, // Duplex accessory drive sprocket
      { px: -4.08, py:  1.18, pz: -0.98, r: 0.38, ch: 10, mat: MAT.GOLD_BRASS }, // Left tensioner idler
      { px: -4.08, py:  1.18, pz:  0.98, r: 0.38, ch: 11, mat: MAT.GOLD_BRASS }, // Right tensioner idler
      { px: -4.08, py: camPts[0][1], pz: camPts[0][2], r: 0.44, ch: 2, mat: MAT.STEEL_GEAR }, // Exact concentric Cam 0
      { px: -4.08, py: camPts[1][1], pz: camPts[1][2], r: 0.44, ch: 3, mat: MAT.STEEL_GEAR }, // Exact concentric Cam 1
      { px: -4.08, py: camPts[2][1], pz: camPts[2][2], r: 0.44, ch: 4, mat: MAT.STEEL_GEAR }, // Exact concentric Cam 2
      { px: -4.08, py: camPts[3][1], pz: camPts[3][2], r: 0.44, ch: 5, mat: MAT.STEEL_GEAR }, // Exact concentric Cam 3
      { px: -3.94, py: -0.78, pz: -0.64, r: 0.34, ch: 12, mat: MAT.COPPER },     // Oil pump drive gear
      { px: -3.94, py: -0.78, pz:  0.64, r: 0.34, ch: 13, mat: MAT.COBALT_ANO }, // Water pump drive gear
    ];
    rotAxles[10] = { py:  1.18, pz: -0.98, ratio: -0.85, axisType: 0, role: 'timing' };
    rotAxles[11] = { py:  1.18, pz:  0.98, ratio: -0.85, axisType: 0, role: 'timing' };
    rotAxles[12] = { py: -0.78, pz: -0.64, ratio: -1.10, axisType: 0, role: 'oilpump' };
    rotAxles[13] = { py: -0.78, pz:  0.64, ratio: -1.10, axisType: 0, role: 'waterpump' };

    for (let g = 0; g < timingGears.length; g++) {
      const tg = timingGears[g];
      addPart(2, tg.px, tg.py, tg.pz, null, 0.14, tg.r*2, tg.r*2, tg.mat, S, 0, -1.6, 0, 0, tg.ch, `Шестерня привода ГРМ #${g+1}`);
      addPart(5, tg.px - 0.09, tg.py, tg.pz, qAxis(0, 0, 1, PI*0.5), 0.075, 0.12, 0.075, MAT.CHROME, S, 0, -1.6, 0, 0, tg.ch, `Центральный болт шестерни ГРМ #${g+1}`);
    }
    // 402 Individual Roller Timing Chain Links wrapping along the OUTER TANGENT perimeter (zero hub cutting!)
    for (let side = 0; side < 2; side++) {
      const sgn = side === 0 ? -1 : 1;
      const cOut = side === 0 ? camPts[0] : camPts[3];
      const cIn  = side === 0 ? camPts[1] : camPts[2];
      const chainLoop = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-4.08, -0.34, sgn * 0.22),
        new THREE.Vector3(-4.08,  0.96, sgn * 1.38),
        new THREE.Vector3(-4.08, cOut[1] - 0.10, cOut[2] + sgn * 0.45),
        new THREE.Vector3(-4.08, cOut[1] + 0.44, cOut[2] + sgn * 0.08),
        new THREE.Vector3(-4.08, cIn[1]  + 0.46, cIn[2]),
        new THREE.Vector3(-4.08, cIn[1]  + 0.05, cIn[2]  - sgn * 0.45),
        new THREE.Vector3(-4.08,  1.28, sgn * 0.62),
        new THREE.Vector3(-4.08,  0.34, sgn * 0.20),
      ], true);
      for (let i = 0; i < 201; i++) {
        const u0 = i / 201;
        const u1 = ((i + 1) % 201) / 201;
        const p0 = chainLoop.getPointAt(u0);
        const p1 = chainLoop.getPointAt(u1);
        const ang = Math.atan2(p1.z - p0.z, p1.y - p0.y);
        addPart(i % 2 === 0 ? 8 : 10, -4.08, p0.y, p0.z, qAxis(1, 0, 0, ang), 0.095, 0.072, 0.052, i % 3 === 0 ? MAT.GOLD_BRASS : MAT.STEEL_GEAR, S, 0, -1.65, 0, 0, 0, 'Звено роликовой цепи ГРМ');
      }
    }

    // 4. 4 CNC Billet Cylinder Heads, Crimson Anodized Magnesium Valve Covers & Structured Valvetrain Hardware (exact: 5,672 -> 4 x 1,418)
    for (let b = 0; b < 4; b++) {
      const alpha = BANK_ANGLES[b];
      const cutF = b >= 2 ? 1 : 0; // Right-side valve covers & heads open in cutaway so all 32 right valves & springs visibly dance!
      const xs = (b === 0 || b === 3) ? outerXs : innerXs;
      const bankXOff = b < 2 ? -0.13 : 0.13;
      // Main head casting + crimson anodized magnesium valve cover (2 parts)
      addBankPart(8, -0.42, alpha, 2.86, 0, null, 7.10, 0.64, 1.02, MAT.BILLET_ALU, S, cutF, 0, 2.2, 0, `Головка блока цилиндров (ряд ${b+1})`);
      addBankPart(8, -0.42, alpha, 3.68, 0, null, 7.00, 0.34, 0.94, MAT.CRIMSON_ANO, S, cutF, 0, 3.2, 0, `Клапанная крышка из анодированного магния (ряд ${b+1})`);
      // 4 sleek longitudinal billet pinstripes along X + 16 recessed machined corner/flange caps (20 parts -> total 22!)
      for (let r = 0; r < 4; r++) {
        const tz = (r - 1.5) * 0.23;
        addBankPart(8, -0.42, alpha, 3.865, tz, null, 6.72, 0.036, 0.045, (r === 1 || r === 2) ? MAT.TI_FORGED : MAT.BILLET_ALU, S, cutF, 0, 3.35, 0, 'Продольное ребро клапанной крышки');
      }
      for (let cp = 0; cp < 16; cp++) {
        const cpx = -3.72 + (cp % 8) * 0.94;
        const cpt = cp < 8 ? -0.42 : 0.42;
        addBankPart(5, cpx, alpha, 3.87, cpt, null, 0.046, 0.055, 0.046, MAT.CHROME, S, cutF, 0, 3.35, 0, 'Торцевой болт клапанной крышки');
      }
      // 1,396 structured valvetrain guides, spring retainers, cam oil jets & perimeter Torx flange bolts (NO floating grey cube wall!)
      for (let k = 0; k < 1396; k++) {
        if (k < 256) {
          // 64 parts per cylinder slot x 4 = 256: valve guides, spring retainers & oil squirters seated directly around real valve locations
          const cylK = Math.floor(k / 64);
          const subK = k % 64;
          const vIdx = subK % 4;
          const tier = Math.floor(subK / 4); // 0..15
          const dx = (vIdx < 2 ? -0.17 : 0.17);
          const dt = (vIdx % 2 === 0 ? -0.18 : 0.18);
          const sPos = 2.74 + (tier / 15) * 0.42;
          const isRet = (tier >= 13);
          addBankPart(isRet ? 11 : 10, xs[cylK] + bankXOff + dx, alpha, sPos, dt, isRet ? qAxis(0, 0, 1, PI*0.5) : null, isRet ? 0.19 : 0.095, isRet ? 0.025 : 0.06, isRet ? 0.19 : 0.095, isRet ? MAT.TI_FORGED : MAT.GOLD_BRASS, S, cutF, 0, 2.35, 0, isRet ? 'Титановая тарелка клапанной пружины' : 'Бронзовая направляющая клапана ГРМ');
        } else {
          // 1,140 flush perimeter Torx bolts & stiffening bosses tightly hugging the valve-cover / cylinder-head parting flange!
          const m = k - 256;
          const rail = m % 4; // 0,1 = head deck seam (s=3.18); 2,3 = valve cover seam (s=3.54)
          const col = Math.floor(m / 4); // 0..284
          const kx = -3.82 + (col / 284) * 6.80;
          const sPos = rail < 2 ? 3.16 : 3.53;
          const tOff = (rail % 2 === 0 ? -1 : 1) * (rail < 2 ? 0.50 : 0.47);
          const isBolt = (m % 2 === 0);
          addBankPart(isBolt ? 5 : 8, kx, alpha, sPos, tOff, qAxis(0, 0, 1, (rail % 2 === 0 ? 1 : -1) * PI*0.5), isBolt ? 0.032 : 0.055, isBolt ? 0.05 : 0.04, isBolt ? 0.032 : 0.04, isBolt ? MAT.CHROME : (rail >= 2 ? MAT.CRIMSON_ANO : MAT.BILLET_DARK), S, cutF, 0, rail >= 2 ? 3.2 : 2.3, 0, isBolt ? 'Болт крепления клапанной крышки Torx' : 'Прилив фланца ГБЦ');
        }
      }
    }
  }

  // ==========================================================================
  // SUBSYSTEM 3: 4 QUAD-TURBOCHARGERS & GLOWING INCONEL HEADERS — EXACTLY 5,200
  // ==========================================================================
  {
    const S = 3;
    // 4 Quad-Turbochargers (2 on Left Z=-3.45, 2 on Right Z=+3.45; Front X=-1.95, Rear X=+1.25; Y=+1.65)
    // Each Turbo = 450 parts -> 4 x 450 = 1,800!
    // 16 Sweeping Tubular Inconel Exhaust Runners (16 x 170 = 2,720) + 4 Titanium Tailpipe Collectors (4 x 170 = 680) = 3,400!
    // Total = 1,800 + 3,400 = 5,200!
    const turboPos = [
      { x: -1.95, y: 1.65, z: -3.45, side: -1, ch: 6 },
      { x:  1.25, y: 1.65, z: -3.45, side: -1, ch: 7 },
      { x: -1.95, y: 1.65, z:  3.45, side:  1, ch: 8 },
      { x:  1.25, y: 1.65, z:  3.45, side:  1, ch: 9 },
    ];
    for (let t = 0; t < 4; t++) {
      const tb = turboPos[t];
      const cutF = tb.side > 0 ? 1 : 0; // Right-side turbos slice open in cutaway to reveal spinning billet compressor & glowing turbine wheels!
      const exX = tb.x * 0.25, exY = 1.2, exZ = tb.side * 3.4;
      rotAxles[tb.ch] = { py: tb.y, pz: tb.z, ratio: 4.5, axisType: 0, role: 'turbo' };

      // 1. Spinning 10-Blade Billet Compressor Wheel (front) + Hot Inconel Turbine Wheel (rear) + Central Shaft (rotCh = tb.ch)
      addPart(6, tb.x - 0.58, tb.y, tb.z, null, 0.52, 1.18, 1.18, MAT.CHROME, S, 0, exX, exY, exZ, tb.ch, `Колесо компрессора турбины #${t+1}`);
      addPart(6, tb.x + 0.58, tb.y, tb.z, qAxis(0, 1, 0, PI), 0.48, 1.06, 1.06, MAT.INCONEL_HOT, S, 0, exX, exY, exZ, tb.ch, `Колесо горячей турбины #${t+1}`);
      addPart(10, tb.x, tb.y, tb.z, qAxis(0, 0, 1, PI*0.5), 0.18, 1.48, 0.18, MAT.CHROME, S, 0, exX, exY, exZ, tb.ch, `Вал ротора турбокомпрессора #${t+1}`);
      // Central bearing cartridge (CHRA) + V-band clamps + external wastegate & BOV + funnels (7 parts -> total 10)
      addPart(10, tb.x, tb.y, tb.z, qAxis(0, 0, 1, PI*0.5), 0.72, 0.72, 0.72, MAT.BILLET_DARK, S, 0, exX, exY, exZ, 0, `Картридж подшипников CHRA турбины #${t+1}`);
      addPart(11, tb.x - 0.34, tb.y, tb.z, null, 0.88, 0.10, 0.88, MAT.GOLD_BRASS, S, 0, exX, exY, exZ, 0, `Хомут V-Band компрессорной части #${t+1}`);
      addPart(11, tb.x + 0.34, tb.y, tb.z, null, 0.84, 0.10, 0.84, MAT.TI_FORGED, S, 0, exX, exY, exZ, 0, `Хомут V-Band горячей улитки #${t+1}`);
      addPart(10, tb.x + 0.55, tb.y + 0.94, tb.z + tb.side*0.26, null, 0.40, 0.48, 0.40, MAT.CRIMSON_ANO, S, 0, exX, exY+0.4, exZ, 0, `Внешний клапан сброса Wastegate #${t+1}`);
      addPart(10, tb.x - 0.55, tb.y + 0.90, tb.z - tb.side*0.18, null, 0.32, 0.40, 0.32, MAT.COBALT_ANO, S, 0, exX, exY+0.4, exZ, 0, `Перепускной клапан Blow-Off #${t+1}`);
      addPart(13, tb.x - 1.04, tb.y, tb.z, qAxis(0, 0, 1, PI*0.5), 0.92, 0.44, 0.92, MAT.BILLET_ALU, S, cutF, exX-0.3, exY, exZ, 0, `Входной раструб компрессора #${t+1}`);
      addPart(13, tb.x + 1.06, tb.y, tb.z, qAxis(0, 0, 1,-PI*0.5), 0.88, 0.48, 0.88, MAT.INCONEL_HOT, S, cutF, exX+0.3, exY, exZ, 0, `Выходной фланец турбины #${t+1}`);

      // 2. Continuous Periodic Volute Snail Housings (zero seam/gap at th=0/2PI!): 48 parts
      for (let i = 0; i < 24; i++) {
        const th = (i / 24) * TAU;
        const voluteR = 0.66 + 0.12 * (0.5 - 0.5 * Math.cos(th));
        const cy = Math.cos(th), cz = Math.sin(th);
        const cf = (tb.side > 0 && cz > -0.15 && cy > -0.3) ? 1 : 0;
        addPart(14, tb.x - 0.58, tb.y, tb.z, qAxis(1, 0, 0, th), 0.50, voluteR, voluteR, MAT.BILLET_ALU, S, cf, exX, exY, exZ, 0, `Холодная улитка компрессора #${t+1}`);
        addPart(14, tb.x + 0.58, tb.y, tb.z, qAxis(1, 0, 0, th), 0.46, voluteR*0.92, voluteR*0.92, MAT.INCONEL_HOT, S, cf, exX, exY, exZ, 0, `Горячая улитка турбины (Инконель) #${t+1}`);
      }
      // 2 Connected Flanged Mounting Necks (Wastegate & BOV) + 390 CHRA/V-band hardware seated flush (zero floating rings!) = 392 (+58 = 450!)
      addStrut([tb.x + 0.55, tb.y + 0.58, tb.z + tb.side*0.14], [tb.x + 0.55, tb.y + 0.78, tb.z + tb.side*0.24], 0.16, MAT.INCONEL_HOT, S, 0, exX, exY+0.2, exZ, 0, `Патрубок клапана Wastegate #${t+1}`, 10);
      addStrut([tb.x - 0.55, tb.y + 0.58, tb.z - tb.side*0.10], [tb.x - 0.55, tb.y + 0.76, tb.z - tb.side*0.17], 0.14, MAT.BILLET_ALU, S, 0, exX, exY+0.2, exZ, 0, `Патрубок клапана Blow-Off #${t+1}`, 10);
      for (let k = 0; k < 390; k++) {
        const ring = k % 6; // 0,1 = inside CHRA cartridge bearings; 2,3 = V-band flange r=0.44; 4,5 = outer housing flange r=0.62
        const idx = Math.floor(k / 6); // 0..64
        const th = (idx / 65) * TAU;
        const isHot = (ring % 2 === 1);
        const px = tb.x + (ring < 2 ? (isHot ? 0.14 : -0.14) : (ring < 4 ? (isHot ? 0.34 : -0.34) : (isHot ? 0.52 : -0.52)));
        const pR = ring < 2 ? (0.26 + (idx % 2) * 0.06) : (ring < 4 ? 0.44 : 0.62);
        const isBall = (ring < 2);
        addPart(isBall ? 12 : (k % 3 === 0 ? 5 : 8), px, tb.y + Math.cos(th)*pR, tb.z + Math.sin(th)*pR, qAxis(1, 0, 0, th), isBall ? 0.036 : 0.034, isBall ? 0.036 : 0.048, isBall ? 0.036 : 0.034, isBall ? MAT.CHROME : (isHot ? MAT.INCONEL_HOT : (k % 5 === 0 ? MAT.COBALT_ANO : MAT.BILLET_ALU)), S, (tb.side > 0 && ring >= 4 && Math.sin(th) > 0) ? 1 : 0, exX, exY, exZ, 0, isBall ? 'Керамический шарик подшипника турбины' : 'Фланцевый крепёж корпуса турбины');
      }
    }

    // 3. 16 Clean 4-into-1 Tubular Inconel Exhaust Header Runners (sweeping around outer bank into tangential hot scroll throat!) (16 x 170 = 2,720)
    for (let c = 0; c < 16; c++) {
      const cyl = cylinders[c];
      const side = cyl.bank < 2 ? -1 : 1;
      const isRear = cyl.k >= 2;
      const isInner = (cyl.bank === 1 || cyl.bank === 2);
      const tb = turboPos[(side < 0 ? 0 : 2) + (isRear ? 1 : 0)];
      const startPt = bankPoint(cyl.x, cyl.alpha, 2.76, side * 0.48);
      // Inner-bank runners arch smoothly through staggered X gaps between outer cylinders to stay 100% clear of pistons & valves!
      const mid1 = isInner
        ? [cyl.x, 1.48, side * 2.55]
        : [cyl.x * 0.85 + tb.x * 0.15, startPt[1] - 0.34, side * 2.78];
      const mid2 = [cyl.x * 0.25 + tb.x * 0.75, tb.y - 0.78, side * 2.98];
      const endPt = [tb.x + 0.58, tb.y - 0.58, tb.z - side * 0.62]; // bottom-inboard tangential throat of hot volute!
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(...startPt), new THREE.Vector3(...mid1),
        new THREE.Vector3(...mid2), new THREE.Vector3(...endPt),
      ]);
      const exX = tb.x * 0.15, exY = 0.6, exZ = side * 2.6;
      for (let s = 0; s < 85; s++) {
        const p0 = curve.getPointAt(s / 85);
        const p1 = curve.getPointAt((s + 1) / 85);
        addStrut([p0.x, p0.y, p0.z], [p1.x, p1.y, p1.z], 0.17, MAT.INCONEL_HOT, S, 0, exX, exY, exZ, 0, `Равнодлинный выпускной коллектор цилиндра #${c+1}`, 10);
        const isFlangeBolt = (s < 4 || s > 81);
        const isWeldAccent = (s % 6 === 0);
        addPart(isFlangeBolt ? 5 : 11, p0.x, p0.y, p0.z, qAlignX(p1.x-p0.x, p1.y-p0.y, p1.z-p0.z), isFlangeBolt ? 0.036 : (isWeldAccent ? 0.184 : 0.172), isFlangeBolt ? 0.06 : 0.016, isFlangeBolt ? 0.036 : (isWeldAccent ? 0.184 : 0.172), isFlangeBolt ? MAT.COPPER : (isWeldAccent ? MAT.TI_BLUED : MAT.INCONEL_HOT), S, 0, exX, exY, exZ, 0, isFlangeBolt ? 'Медная гайка выпускного коллектора' : 'Сварной шов TIG коллектора Инконель');
      }
    }

    // 4. 4 High-Exit Quad Blued-Titanium Exhaust Downpipes (front pipes sweep cleanly around rear turbos; 100% clear of 7-DCT!) (4 x 170 = 680 parts!)
    for (let t = 0; t < 4; t++) {
      const tb = turboPos[t];
      const exZ = tb.side * 3.0;
      const isFront = (t % 2 === 0);
      const curve = isFront
        ? new THREE.CatmullRomCurve3([
            new THREE.Vector3(tb.x + 1.08, tb.y, tb.z),
            new THREE.Vector3(tb.x + 1.45, tb.y + 0.58, tb.side * 4.02),
            new THREE.Vector3(1.55,        tb.y + 0.92, tb.side * 4.08),
            new THREE.Vector3(4.20,        2.42,        tb.side * 2.86),
            new THREE.Vector3(6.80,        2.48,        tb.side * 2.38),
            new THREE.Vector3(8.50,        2.44,        tb.side * 2.18),
          ])
        : new THREE.CatmullRomCurve3([
            new THREE.Vector3(tb.x + 1.08, tb.y, tb.z),
            new THREE.Vector3(3.60,        2.18, tb.side * 2.32),
            new THREE.Vector3(6.20,        2.40, tb.side * 1.82),
            new THREE.Vector3(8.50,        2.38, tb.side * 1.64),
          ]);
      for (let s = 0; s < 85; s++) {
        const p0 = curve.getPointAt(s / 85);
        const p1 = curve.getPointAt((s + 1) / 85);
        const mat = s < 28 ? MAT.INCONEL_HOT : (s > 64 ? MAT.TI_BLUED : MAT.TI_FORGED);
        const isPieWeld = (s % 5 === 0);
        addStrut([p0.x, p0.y, p0.z], [p1.x, p1.y, p1.z], 0.30, mat, S, 0, 2.2, 0.9, exZ, 0, `Титановый выхлопной тракт турбины #${t+1}`, 10);
        addPart(11, p0.x, p0.y, p0.z, qAlignX(p1.x-p0.x, p1.y-p0.y, p1.z-p0.z), isPieWeld ? 0.314 : 0.296, 0.016, isPieWeld ? 0.314 : 0.296, isPieWeld ? (s > 64 ? MAT.TI_BLUED : MAT.GOLD_BRASS) : mat, S, 0, 2.2, 0.9, exZ, 0, 'Термошов титанового выхлопа');
      }
    }
  }

  // ==========================================================================
  // SUBSYSTEM 4: TWIN GLOSS CARBON-FIBER INTAKE PLENUMS & THROTTLES — EXACTLY 3,400
  // ==========================================================================
  {
    const S = 4;
    // Twin sculpted gloss CFRP airboxes spanning flush atop the W16 valley (Z = ±0.92, cutFlag = 2 so cutaway lifts right lid!)
    // 1. 16 CNC Velocity Stack Intake Trumpets feeding all 16 intake ports (16 x 25 = 400)
    for (let c = 0; c < 16; c++) {
      const cyl = cylinders[c];
      const side = cyl.bank < 2 ? -1 : 1;
      addBankPart(13, cyl.x, cyl.alpha, 3.22, -side * 0.42, null, 0.36, 0.50, 0.36, MAT.BILLET_ALU, S, 0, 0, 3.8, 0, `Впускная дудка-диффузор цилиндра #${c+1}`);
      for (let k = 0; k < 24; k++) {
        const th = (k / 24) * TAU;
        addBankPart(k % 2 === 0 ? 5 : 11, cyl.x + Math.cos(th)*0.20, cyl.alpha, 3.44, -side*0.42 + Math.sin(th)*0.20, null, 0.032, 0.04, 0.032, k % 3 === 0 ? MAT.COBALT_ANO : MAT.CHROME, S, 0, 0, 3.9, 0, 'Фланец впускной дудки');
      }
    }

    // 2. Smooth Sculpted Gloss Carbon-Fiber Plenums + 4 DBW Throttles + Split Intercooler Charge Plumbing (2 sides x 1,500 = 3,000!)
    for (let side = 0; side < 2; side++) {
      const sgn = side === 0 ? -1 : 1;
      const cutF = side === 1 ? 2 : 0; // Right carbon plenum opens in cutaway!
      // Smooth curved CFRP shell with satin-titanium central spine & flush perimeter bolts (24 x 55 = 1,320)
      for (let st = 0; st < 24; st++) {
        const px = -3.45 + (st / 23) * 6.30;
        const archY = 3.55 + Math.sin((st / 23) * PI) * 0.16;
        addPart(14, px, archY - 0.36, sgn * 0.92, qAxis(1, 0, 0, sgn * 0.18), 0.30, 0.72, 0.72, MAT.CARBON, S, cutF, 0, 4.4, sgn * 1.4, 0, 'Карбоновый корпус ресивера впуска CFRP');
        addPart(8, px, archY - 0.28, sgn * 0.92, null, 0.29, 0.12, 0.98, MAT.BILLET_DARK, S, cutF, 0, 4.1, sgn * 1.3, 0, 'Основание карбонового ресивера');
        for (let k = 0; k < 53; k++) {
          if (k === 26) {
            // Sleek satin-titanium central spine rib
            addPart(8, px, archY + 0.36, sgn * 0.92, null, 0.295, 0.04, 0.12, MAT.TI_FORGED, S, cutF, 0, 4.5, sgn * 1.4, 0, 'Титановое ребро ресивера CFRP');
          } else if (k === 0 || k === 52) {
            // Flush perimeter bolts along the billet base flange
            const bz = sgn * 0.92 + (k === 0 ? -0.46 : 0.46);
            addPart(5, px, archY - 0.22, bz, null, 0.030, 0.05, 0.030, MAT.CHROME, S, cutF, 0, 4.5, sgn * 1.4, 0, 'Титановый крепёж карбонового ресивера');
          } else {
            const a = -0.98 + (k / 52) * 1.96;
            const rC = 0.725;
            addPart(8, px, archY - 0.36 + Math.cos(a)*rC, sgn*0.92 + Math.sin(a)*rC, qAxis(1, 0, 0, a), 0.295, 0.025, 0.055, (st % 2 === 0) ? MAT.CARBON : MAT.BILLET_DARK, S, cutF, 0, 4.5, sgn * 1.4, 0, 'Карбоновая панель ресивера CFRP');
          }
        }
      }
      // 2 Drive-by-wire Electronic Throttle Bodies + Split Hot/Cold Intercooler Charge Plumbing (zero intercooler clipping!) (2 x 90 = 180)
      for (let tbIdx = 0; tbIdx < 2; tbIdx++) {
        const tx = tbIdx === 0 ? -2.53 : 0.67;
        // Throttle body housing + brass butterfly plate + servo motor (3 parts) + 3 bolts = 6
        addPart(10, tx, 3.60, sgn * 1.48, qAxis(1, 0, 0, PI*0.5), 0.48, 0.32, 0.48, MAT.BILLET_ALU, S, cutF, 0, 4.3, sgn * 1.8, 0, 'Электронная дроссельная заслонка DBW');
        addPart(10, tx, 3.60, sgn * 1.48, qAxis(1, 0, 0, 0.4), 0.40, 0.04, 0.40, MAT.GOLD_BRASS, S, cutF, 0, 4.3, sgn * 1.8, 0, 'Латунная пластина дросселя');
        addPart(8,  tx + 0.28, 3.68, sgn * 1.50, null, 0.24, 0.26, 0.22, MAT.BILLET_DARK, S, cutF, 0, 4.3, sgn * 1.8, 0, 'Сервопривод дроссельной заслонки');
        for (let cl = 0; cl < 3; cl++) {
          addPart(5, tx, 3.84, sgn * (1.36 + cl * 0.12), null, 0.040, 0.07, 0.040, MAT.CHROME, S, cutF, 0, 4.3, sgn * 1.8, 0, 'Болт крепления дросселя');
        }
        // Hot charge pipe: compressor outlet -> outer/bottom inlet of raised intercooler (22 segs x 2 = 44)
        const hotCurve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(tx, 2.31, sgn * 3.45),
          new THREE.Vector3(tx, 2.95, sgn * 3.55),
          new THREE.Vector3(tx, 3.48, sgn * 3.38),
          new THREE.Vector3(tx, 3.56, sgn * 3.16),
        ]);
        for (let s = 0; s < 22; s++) {
          const p0 = hotCurve.getPointAt(s / 22);
          const p1 = hotCurve.getPointAt((s + 1) / 22);
          const isCoupler = (s < 2 || s > 19);
          const isClamp = (s === 2 || s === 19 || s % 6 === 0);
          addStrut([p0.x, p0.y, p0.z], [p1.x, p1.y, p1.z], isCoupler ? 0.30 : 0.26, isCoupler ? MAT.COBALT_ANO : MAT.TI_FORGED, S, cutF, 0, 3.6, sgn * 2.4, 0, 'Горячий наддувный пайпинг (турбина -> интеркулер)', 10);
          addPart(11, p0.x, p0.y, p0.z, qAlignX(p1.x-p0.x, p1.y-p0.y, p1.z-p0.z), isClamp ? 0.315 : 0.258, 0.016, isClamp ? 0.315 : 0.258, isCoupler ? MAT.CHROME : (isClamp ? MAT.TI_BLUED : MAT.TI_FORGED), S, cutF, 0, 3.6, sgn * 2.4, 0, 'Силовой Т-хомут наддува');
        }
        // Cold charge pipe: intercooler inner exit -> DBW throttle body (20 segs x 2 = 40 -> total 6+44+40 = 90!)
        const coldCurve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(tx, 3.68, sgn * 2.34),
          new THREE.Vector3(tx, 3.68, sgn * 2.02),
          new THREE.Vector3(tx, 3.64, sgn * 1.74),
          new THREE.Vector3(tx, 3.60, sgn * 1.48),
        ]);
        for (let s = 0; s < 20; s++) {
          const p0 = coldCurve.getPointAt(s / 20);
          const p1 = coldCurve.getPointAt((s + 1) / 20);
          const isCoupler = (s < 2 || s > 17);
          const isClamp = (s === 2 || s === 17 || s % 5 === 0);
          addStrut([p0.x, p0.y, p0.z], [p1.x, p1.y, p1.z], isCoupler ? 0.30 : 0.26, isCoupler ? MAT.COBALT_ANO : MAT.BILLET_ALU, S, cutF, 0, 3.8, sgn * 2.0, 0, 'Холодный пайпинг (интеркулер -> дроссель)', 10);
          addPart(11, p0.x, p0.y, p0.z, qAlignX(p1.x-p0.x, p1.y-p0.y, p1.z-p0.z), isClamp ? 0.315 : 0.258, 0.016, isClamp ? 0.315 : 0.258, isCoupler ? MAT.CHROME : (isClamp ? MAT.GOLD_BRASS : MAT.BILLET_ALU), S, cutF, 0, 3.8, sgn * 2.0, 0, 'Т-хомут впуска');
        }
      }
    }
  }

  // ==========================================================================
  // SUBSYSTEM 5: DIRECT FUEL RAILS, 32 PIEZO INJECTORS & 16 COIL PACKS — EXACTLY 3,200
  // ==========================================================================
  {
    const S = 5;
    // 4 High-Pressure Anodized-Red Fuel Rails + 32 Piezo Injectors + 16 Pencil Ignition Coils + 16 Spark Plugs + Braided Lines (= 3,200)
    // Right-side fuel rails & coils use cutFlag=1 so "64 клапана" view shows unobstructed valves & springs!
    for (let b = 0; b < 4; b++) {
      const alpha = BANK_ANGLES[b];
      const side = b < 2 ? -1 : 1;
      const cutF = b >= 2 ? 1 : 0;
      const xs = (b === 0 || b === 3) ? outerXs : innerXs;
      const bankXOff = b < 2 ? -0.13 : 0.13;
      // CNC Anodized-Red Fuel Rail bar + end caps + pressure sensor (4 parts)
      addBankPart(8, -0.42, alpha, 3.44, -side * 0.56, null, 6.85, 0.15, 0.15, MAT.CRIMSON_ANO, S, cutF, 0, 3.6, 0, `Топливная рампа высокого давления 350 бар (ряд ${b+1})`);
      addBankPart(5, -3.88, alpha, 3.44, -side * 0.56, qAxis(0, 0, 1, PI*0.5), 0.11, 0.15, 0.11, MAT.COBALT_ANO, S, cutF, 0, 3.6, 0, 'Фитинг подвода топлива AN-8');
      addBankPart(5,  3.04, alpha, 3.44, -side * 0.56, qAxis(0, 0, 1,-PI*0.5), 0.11, 0.15, 0.11, MAT.GOLD_BRASS, S, cutF, 0, 3.6, 0, 'Датчик давления топлива в рампе');
      addBankPart(10, 2.85, alpha, 3.64, -side * 0.22, null, 0.30, 0.42, 0.30, MAT.BILLET_ALU, S, cutF, 0, 3.7, 0, 'ТНВД высокого давления с приводом от ГРМ');

      // 4 cylinders per bank x 199 parts = 796 (+4 = 800!)
      for (let k = 0; k < 4; k++) {
        const cx = xs[k] + bankXOff;
        // Red-top pencil ignition coil seated cleanly flush on head (s=3.48..3.88, well below intercoolers!)
        addBankPart(10, cx, alpha, 3.58, 0, null, 0.16, 0.44, 0.16, MAT.CRIMSON_ANO, S, cutF, 0, 3.9, 0, `Индивидуальная катушка зажигания #${b*4+k+1}`);
        addBankPart(8,  cx, alpha, 3.82, 0, null, 0.22, 0.08, 0.24, MAT.CRIMSON_ANO, S, cutF, 0, 3.95, 0, `Разъём катушки зажигания #${b*4+k+1}`);
        addBankPart(10, cx, alpha, 2.95, 0, null, 0.10, 0.90, 0.10, MAT.CHROME, S, cutF, 0, 3.1, 0, `Иридиевая свеча зажигания #${b*4+k+1}`);
        // Dual Piezo Direct Fuel Injectors (2 per cylinder = 32 total!)
        for (let inj = 0; inj < 2; inj++) {
          const ix = cx + (inj === 0 ? -0.18 : 0.18);
          addBankPart(10, ix, alpha, 3.12, -side * 0.44, qAxis(1, 0, 0, side * 0.38), 0.10, 0.56, 0.10, MAT.COBALT_ANO, S, cutF, 0, 3.5, 0, `Пьезофорсунка прямого впрыска #${b*8+k*2+inj+1}`);
          addBankPart(11, ix, alpha, 2.88, -side * 0.36, qAxis(0, 0, 1, PI*0.5), 0.13, 0.025, 0.13, MAT.COPPER, S, cutF, 0, 3.5, 0, 'Медная уплотнительная шайба форсунки');
        }
        // 192 braided stainless fuel sub-lines, retaining clips & micro-fasteners per cylinder (+7 = 199!)
        for (let m = 0; m < 192; m++) {
          const row = m % 6;
          const col = Math.floor(m / 6);
          const mx = cx - 0.62 + (col / 31) * 1.24;
          const ms = 3.36 + (row % 3) * 0.09;
          const mt = -side * (0.34 + Math.floor(row / 3) * 0.24);
          addBankPart(m % 4 === 0 ? 5 : (m % 4 === 1 ? 11 : 10), mx, alpha, ms, mt, null, 0.034, 0.055, 0.034, m % 5 === 0 ? MAT.COBALT_ANO : (m % 5 === 1 ? MAT.CRIMSON_ANO : MAT.CHROME), S, cutF, 0, 3.65, 0, 'Фитинг и крепёж топливной системы 350 бар');
        }
      }
    }
  }

  // ==========================================================================
  // SUBSYSTEM 6: TWIN LIQUID INTERCOOLERS & DUAL OIL RADIATORS (4,800+ FINS!) — EXACTLY 7,400
  // ==========================================================================
  {
    const S = 6;
    // 2 Open-Frame Raised Liquid-to-Air Charge Intercoolers (X=-0.55, Y=3.66, Z=±2.86) -> 2 x 2,100 = 4,200!
    // 2 Lower Side Dry-Sump Oil Radiators (X=-0.35, Y=-0.58, Z=±2.95) -> 2 x 1,600 = 3,200!
    // Total = 4,200 + 3,200 = 7,400!
    for (let side = 0; side < 2; side++) {
      const sgn = side === 0 ? -1 : 1;
      const icCut = side === 1 ? 2 : 0;  // Right intercooler opens in cutaway to expose W16 heads & 64 valves!
      const oilCut = side === 1 ? 1 : 0; // Right lower oil cooler opens in cutaway to expose W16 pistons & crank!
      // 1. Open-Frame Charge Intercooler Core (22 + 1400 + 678 = 2,100 parts!)
      const ix = -0.55, iy = 3.66, iz = sgn * 2.86;
      const qTilt = qAxis(1, 0, 0, sgn * 0.28);
      const qT = new THREE.Quaternion().fromArray(qTilt);
      const exY = 3.2, exZ = sgn * 3.6;
      // Cast aluminum end tanks + 4 slim edge rails (no solid slab covering the fins!) + 16 copper coolant tubes = 22
      addPart(8, ix - 2.35, iy, iz, qTilt, 0.52, 0.62, 1.18, MAT.BILLET_DARK, S, icCut, -0.5, exY, exZ, 0, 'Передний бачок интеркулера');
      addPart(8, ix + 2.35, iy, iz, qTilt, 0.52, 0.62, 1.18, MAT.BILLET_DARK, S, icCut,  0.5, exY, exZ, 0, 'Задний бачок интеркулера');
      for (const ry of [-0.30, 0.30]) {
        for (const rz of [-0.54, 0.54]) {
          const roff = new THREE.Vector3(0, ry, rz).applyQuaternion(qT);
          addPart(8, ix + roff.x, iy + roff.y, iz + roff.z, qTilt, 4.4, 0.065, 0.10, MAT.BILLET_DARK, S, icCut, 0, exY, exZ, 0, 'Силовая рейка рамы интеркулера');
        }
      }
      for (let t = 0; t < 16; t++) {
        const tz = (t / 15 - 0.5) * 0.96;
        const off = new THREE.Vector3(0, 0, tz).applyQuaternion(qT);
        addPart(10, ix + off.x, iy + off.y, iz + off.z, qMul(qTilt, qAxis(0, 0, 1, PI*0.5)), 0.058, 4.42, 0.058, MAT.COPPER, S, icCut, 0, exY, exZ, 0, 'Медная трубка охлаждения интеркулера');
      }
      // 1,400 ultra-crisp visible micro cooling fins (2 stacked rows x 700 fins) + 678 brazed edge louvers/bolts = 2,078 (+22 = 2,100!)
      const offT = new THREE.Vector3(0,  0.13, 0).applyQuaternion(qT);
      const offB = new THREE.Vector3(0, -0.13, 0).applyQuaternion(qT);
      for (let f = 0; f < 700; f++) {
        const fx = ix - 2.08 + (f / 699) * 4.16;
        addPart(15, fx + offT.x, iy + offT.y, iz + offT.z, qTilt, 0.004, 0.25, 1.08, f % 14 === 0 ? MAT.COPPER : MAT.BILLET_ALU, S, icCut, 0, exY, exZ, 0, 'Охлаждающая ламель интеркулера (верх)');
        addPart(15, fx + offB.x, iy + offB.y, iz + offB.z, qTilt, 0.004, 0.25, 1.08, f % 14 === 0 ? MAT.COPPER : MAT.BILLET_ALU, S, icCut, 0, exY, exZ, 0, 'Охлаждающая ламель интеркулера (низ)');
      }
      for (let b = 0; b < 678; b++) {
        const row = b % 4;
        const col = Math.floor(b / 4);
        const bx = ix - 2.18 + (col / 169) * 4.36;
        const off = new THREE.Vector3(0, row < 2 ? 0.33 : -0.33, row % 2 === 0 ? 0.56 : -0.56).applyQuaternion(qT);
        addPart(b % 3 === 0 ? 5 : 8, bx + off.x, iy + off.y, iz + off.z, qTilt, 0.024, 0.042, 0.042, b % 5 === 0 ? MAT.COBALT_ANO : MAT.CHROME, S, icCut, 0, exY, exZ, 0, 'Пайка и крепёж сердечника интеркулера');
      }

      // 2. Lower Side Dry-Sump Oil Radiator (1,600 parts)
      const ox = -0.35, oy = -0.58, oz = sgn * 2.95;
      const qOil = qAxis(1, 0, 0, sgn * -0.25);
      const qO = new THREE.Quaternion().fromArray(qOil);
      const oExY = -1.2, oExZ = sgn * 3.8;
      addPart(8, ox - 2.05, oy, oz, qOil, 0.42, 0.82, 0.48, MAT.BILLET_DARK, S, oilCut, 0, oExY, oExZ, 0, 'Коллектор маслорадиатора передний');
      addPart(8, ox + 2.05, oy, oz, qOil, 0.42, 0.82, 0.48, MAT.BILLET_DARK, S, oilCut, 0, oExY, oExZ, 0, 'Коллектор маслорадиатора задний');
      for (let t = 0; t < 18; t++) {
        const ty = (t / 17 - 0.5) * 0.72;
        const off = new THREE.Vector3(0, ty, 0).applyQuaternion(qO);
        addPart(10, ox + off.x, oy + off.y, oz + off.z, qMul(qOil, qAxis(0, 0, 1, PI*0.5)), 0.042, 3.85, 0.042, MAT.GOLD_BRASS, S, oilCut, 0, oExY, oExZ, 0, 'Трубка маслорадиатора высокого давления');
      }
      // 1,000 micro oil-cooler fins (2 x 500) + 580 shroud louvers & AN fittings = 1,580 (+20 = 1,600!)
      const off1 = new THREE.Vector3(0,  0.19, 0).applyQuaternion(qO);
      const off2 = new THREE.Vector3(0, -0.19, 0).applyQuaternion(qO);
      for (let f = 0; f < 500; f++) {
        const fx = ox - 1.82 + (f / 499) * 3.64;
        addPart(15, fx + off1.x, oy + off1.y, oz + off1.z, qOil, 0.004, 0.36, 0.42, f % 10 === 0 ? MAT.GOLD_BRASS : MAT.BILLET_ALU, S, oilCut, 0, oExY, oExZ, 0, 'Пластина маслорадиатора (верх)');
        addPart(15, fx + off2.x, oy + off2.y, oz + off2.z, qOil, 0.004, 0.36, 0.42, f % 10 === 0 ? MAT.GOLD_BRASS : MAT.BILLET_ALU, S, oilCut, 0, oExY, oExZ, 0, 'Пластина маслорадиатора (низ)');
      }
      for (let b = 0; b < 580; b++) {
        const row = b % 4;
        const col = Math.floor(b / 4);
        const bx = ox - 1.95 + (col / 144) * 3.90;
        const off = new THREE.Vector3(0, row < 2 ? 0.43 : -0.43, row % 2 === 0 ? 0.22 : -0.22).applyQuaternion(qO);
        addPart(b % 2 === 0 ? 5 : 8, bx + off.x, oy + off.y, oz + off.z, qOil, 0.028, 0.045, 0.045, b % 6 === 0 ? MAT.CRIMSON_ANO : MAT.CHROME, S, oilCut, 0, oExY, oExZ, 0, 'Крепёж и фитинг маслорадиатора');
      }
    }
  }

  // ==========================================================================
  // SUBSYSTEM 7: 7-SPEED DUAL-CLUTCH TRANSMISSION (DCT) — EXACTLY 5,800
  // ==========================================================================
  {
    const S = 7;
    const EX = 4.2;
    // Configure GPU rotating axles 14..21 for the 7-Speed DCT!
    // 14: Input Shaft Odd (1,3,5,7) at (y=0, z=0)
    // 15: Input Shaft Even (2,4,6) hollow coaxial at (y=0, z=0)
    // 16: Upper Countershaft at (y=+0.95, z=-0.52)
    // 17: Lower Countershaft at (y=-0.95, z=+0.52)
    // 18: Final Drive Pinion Shaft at (y=0, z=0)
    // 19: Differential Ring Gear & Twin Output Axles (rotates around Z-axis! axisType = 1, centered at x=6.85, y=-0.45)
    rotAxles[14] = { py:  0.00, pz:  0.00, ratio:  1.00, axisType: 0, role: 'dct_in_odd' };
    rotAxles[15] = { py:  0.00, pz:  0.00, ratio:  1.00, axisType: 0, role: 'dct_in_even' };
    rotAxles[16] = { py:  0.96, pz: -0.45, ratio: -0.65, axisType: 0, role: 'dct_cnt_up' };
    rotAxles[17] = { py: -0.96, pz:  0.45, ratio: -0.65, axisType: 0, role: 'dct_cnt_dn' };
    rotAxles[18] = { py:  0.00, pz:  0.00, ratio:  0.45, axisType: 0, role: 'dct_out' };
    rotAxles[19] = { py: -0.45, pz:  6.85, ratio:  0.32, axisType: 1, role: 'dct_diff' }; // for axisType=1: py=pivotY, pz=pivotX!

    // 1. Dual Wet Multi-Plate Clutch Pack (x = 3.65..4.15: 20 alternating friction & steel plates + basket + 160 springs/rivets = 184 parts)
    addPart(10, 3.88, 0, 0, qAxis(0, 0, 1, PI*0.5), 1.88, 0.56, 1.88, MAT.BILLET_DARK, S, 1, EX-1.0, 0, 0, 1, 'Корзина двойного мокрого сцепления DCT');
    for (let p = 0; p < 20; p++) {
      const px = 3.64 + p * 0.025;
      const isOdd = p < 10;
      addPart(11, px, 0, 0, null, isOdd ? 1.65 : 1.32, 0.018, isOdd ? 1.65 : 1.32, p % 2 === 0 ? MAT.STEEL_GEAR : MAT.GOLD_BRASS, S, 0, EX-0.9, 0, 0, isOdd ? 14 : 15, isOdd ? 'Фрикционный диск сцепления K1 (нечётн.)' : 'Фрикционный диск сцепления K2 (чётн.)');
    }
    for (let i = 0; i < 163; i++) {
      const ring = i % 3;
      const th = (Math.floor(i / 3) / 55) * TAU;
      const rC = 0.65 + ring * 0.16;
      addPart(ring === 0 ? 4 : 5, 3.88, Math.cos(th)*rC, Math.sin(th)*rC, qAxis(0, 0, 1, PI*0.5), 0.06, 0.24, 0.06, ring === 0 ? MAT.SPRING_BLUE : MAT.CHROME, S, 0, EX-0.9, 0, 0, 1, 'Демпферная пружина сцепления DCT');
    }

    // 2. Coaxial Input Shafts + Twin Countershafts + 24 Meshing Precision Spur/Helical Gears + 7 Bronze Synchronizers (= 160 parts)
    addPart(10, 5.45, 0, 0, qAxis(0, 0, 1, PI*0.5), 0.26, 3.60, 0.26, MAT.CHROME, S, 0, EX, 0, 0, 14, 'Внутренний первичный вал K1 (1-3-5-7)');
    addPart(11, 4.72, 0, 0, null, 0.42, 1.45, 0.42, MAT.TI_FORGED, S, 0, EX, 0, 0, 15, 'Полый первичный вал K2 (2-4-6)');
    addPart(10, 5.55,  0.96, -0.45, qAxis(0, 0, 1, PI*0.5), 0.32, 3.15, 0.32, MAT.CHROME, S, 0, EX, 0.8, -0.4, 16, 'Верхний промежуточный вал КПП');
    addPart(10, 5.55, -0.96,  0.45, qAxis(0, 0, 1, PI*0.5), 0.32, 3.15, 0.32, MAT.CHROME, S, 0, EX,-0.8,  0.4, 17, 'Нижний промежуточный вал КПП');

    // 8 Gear Pairs across 7 forward speeds + reverse (24 toothed gears meshing mathematically at center dist = hypot(0.96, 0.45) = 1.06!)
    const gearRadiiIn  = [0.30, 0.38, 0.44, 0.50, 0.56, 0.62, 0.68, 0.34];
    for (let g = 0; g < 8; g++) {
      const gx = 4.25 + g * 0.36;
      const rIn = gearRadiiIn[g];
      const rOut = 1.11 - rIn; // exact meshing outer-to-root pitch overlap for center dist 1.06!
      const isOdd = (g % 2 === 0);
      const halfToothQ = qAxis(1, 0, 0, PI / 18);
      addPart(2, gx, 0, 0, null, 0.22, rIn * 2, rIn * 2, isOdd ? MAT.STEEL_GEAR : MAT.TI_FORGED, S, 0, EX, 0, 0, isOdd ? 14 : 15, `Ведущая шестерня ${g < 7 ? g+1 : 'R'}-й передачи DCT`);
      addPart(2, gx,  0.96, -0.45, halfToothQ, 0.22, rOut * 2, rOut * 2, MAT.STEEL_GEAR, S, 0, EX, 0.8, -0.4, 16, `Ведомая шестерня (верхн. вал) #${g+1}`);
      addPart(2, gx, -0.96,  0.45, halfToothQ, 0.22, rOut * 2, rOut * 2, MAT.STEEL_GEAR, S, 0, EX,-0.8,  0.4, 17, `Ведомая шестерня (нижн. вал) #${g+1}`);
    }
    // 7 Bronze Synchronizer Blocker Rings + 4 Shift Forks + Selector Rails + Differential Crown Gear & Twin CV Axles (= 132 parts -> 4+24+132 = 160!)
    for (let s = 0; s < 7; s++) {
      const sx = 4.43 + s * 0.36;
      addPart(11, sx, s % 2 === 0 ? 0.96 : -0.96, s % 2 === 0 ? -0.45 : 0.45, null, 0.62, 0.12, 0.62, MAT.GOLD_BRASS, S, 0, EX, s % 2 === 0 ? 0.8 : -0.8, 0, s % 2 === 0 ? 16 : 17, `Бронзовое кольцо синхронизатора #${s+1}`);
      addPart(8,  sx, s % 2 === 0 ? 1.38 : -1.38, s % 2 === 0 ? -0.45 : 0.45, null, 0.12, 0.45, 0.32, MAT.CRIMSON_ANO, S, 0, EX, s % 2 === 0 ? 1.2 : -1.2, 0, 0, `Вилка переключения передач #${s+1}`);
    }
    // Differential Crown Ring Gear + Twin CV Output Half-Shafts (rotating around Z-axis, rotCh = 19!)
    addPart(2, 6.85, -0.45, 0, qAxis(0, 1, 0, PI*0.5), 0.24, 1.56, 1.56, MAT.GOLD_BRASS, S, 0, EX+1.2, -0.4, 0, 19, 'Ведомая шестерня главной пары дифференциала');
    addPart(10, 6.85, -0.45, 0, qAxis(1, 0, 0, PI*0.5), 0.34, 6.20, 0.34, MAT.CHROME, S, 0, EX+1.2, -0.4, 0, 19, 'Выходные приводные валы ШРУС (лев./прав.)');
    for (const sgn of [-1, 1]) {
      addPart(10, 6.85, -0.45, sgn * 1.95, qAxis(1, 0, 0, PI*0.5), 0.72, 0.62, 0.72, MAT.BILLET_DARK, S, 0, EX+1.2, -0.4, sgn*1.4, 19, 'Корпус внутреннего ШРУС привода');
      addPart(11, 6.85, -0.45, sgn * 2.95, qAxis(0, 1, 0, PI*0.5), 0.92, 0.14, 0.92, MAT.TI_FORGED, S, 0, EX+1.2, -0.4, sgn*2.0, 19, 'Выходной фланец полуоси колеса');
    }
    // 112 Mechatronic Valve-Body Solenoids, Hydraulic Galleries, Shift Rails & Bearings (= 132!)
    for (let m = 0; m < 112; m++) {
      const col = m % 14;
      const row = Math.floor(m / 14);
      addPart(m % 4 === 0 ? 10 : (m % 4 === 1 ? 5 : 8), 4.25 + col * 0.24, -1.48 - (row % 2)*0.16, -0.75 + (row / 7) * 1.50, null, 0.14, 0.22, 0.14, row % 3 === 0 ? MAT.COBALT_ANO : (row % 3 === 1 ? MAT.GOLD_BRASS : MAT.BILLET_ALU), S, 0, EX, -1.8, 0, 0, 'Соленоид гидроблока мехатроники DCT');
    }

    // 3. Cutaway Ribbed Magnesium DCT Gearbox Housing, Cooling Ribs & Perimeter Flange Bolts (remaining: 5800 - (184+160) = 5,456!)
    // 16 axial stations x 24 radial sectors x 14 structural casing/rib/bolt/fin parts = 5,376 + 80 tail-cone mount bolts = 5,456!
    for (let st = 0; st < 16; st++) {
      const gx = 3.55 + st * 0.275;
      const rEnv = st < 4 ? 1.55 - st * 0.04 : 1.48 - (st - 4) * 0.032;
      for (let i = 0; i < 24; i++) {
        const th = (i / 24) * TAU;
        const cy = Math.cos(th), cz = Math.sin(th);
        const cf = (cz > -0.25 && cy > -0.25) ? 1 : 0; // Front-upper quadrant of gearbox slices wide open in cutaway!
        addPart(14, gx, 0, 0, qAxis(1, 0, 0, th), 0.265, rEnv, rEnv, st % 2 === 0 ? MAT.BILLET_DARK : MAT.BILLET_ALU, S, cf, EX, cy*1.4, cz*1.4, 0, 'Магниевый оребрённый картер КПП DCT');
        // 13 stiffening ribs, heat fins & perimeter bolts per arc panel (+1 = 14!)
        for (let k = 0; k < 13; k++) {
          const rK = rEnv + 0.04 + (k % 3) * 0.035;
          const aK = th + ((k % 4) - 1.5) * 0.055;
          const isBolt = (k % 4 === 0);
          addPart(isBolt ? 5 : 15, gx + ((k % 3) - 1) * 0.07, Math.cos(aK)*rK, Math.sin(aK)*rK, qAxis(1, 0, 0, aK), isBolt ? 0.032 : 0.24, isBolt ? 0.055 : 0.04, isBolt ? 0.032 : 0.05, isBolt ? MAT.CHROME : (k % 5 === 0 ? MAT.GOLD_BRASS : MAT.BILLET_ALU), S, cf, EX, Math.cos(aK)*1.6, Math.sin(aK)*1.6, 0, isBolt ? 'Болт картера КПП M8' : 'Силовое ребро охлаждения КПП');
        }
      }
    }
    for (let i = 0; i < 80; i++) {
      const th = (i / 80) * TAU;
      addPart(i % 2 === 0 ? 5 : 8, 7.82, Math.cos(th)*0.82, Math.sin(th)*0.82, qAxis(0, 0, 1, -PI*0.5), 0.06, 0.14, 0.06, i % 2 === 0 ? MAT.CHROME : MAT.BILLET_DARK, S, 0, EX+1.6, 0, 0, 0, 'Задняя крышка и опора КПП DCT');
    }
  }

  // ==========================================================================
  // SUBSYSTEM 8: DRY-SUMP OIL PAN, 6-STAGE SCAVENGE PUMP & COOLING — EXACTLY 2,800
  // ==========================================================================
  {
    const S = 8;
    // Finned Billet Dry-Sump Oil Pan (y = -1.25..-1.85) + 6-Stage External Scavenge Pump + High-Flow Water Pump + Oil Tank + Braided AN-12 Hoses (= 2,800)
    // 1. Finned Billet Dry-Sump Pan (1,400 parts: 70 longitudinal rows x 20 cooling fins/bolts/baffles)
    for (let x = 0; x < 70; x++) {
      const px = -3.75 + (x / 69) * 6.75;
      for (let z = 0; z < 20; z++) {
        const pz = -1.35 + (z / 19) * 2.70;
        const isEdge = (z === 0 || z === 19 || x === 0 || x === 69);
        addPart(isEdge ? 5 : 15, px, isEdge ? -1.16 : -1.52 - (z % 2) * 0.06, pz, isEdge ? qAxis(0, 0, 1, PI) : null, isEdge ? 0.042 : 0.09, isEdge ? 0.08 : 0.18, isEdge ? 0.042 : 0.11, isEdge ? MAT.CHROME : (z % 3 === 0 ? MAT.BILLET_DARK : MAT.BILLET_ALU), S, 0, 0, -2.6, 0, 0, isEdge ? 'Болт поддона сухого картера' : 'Ребро охлаждения поддона сухого картера');
      }
    }
    // 2. External 6-Stage Dry-Sump Oil Pump + Water Pump + Oil-Air Separator Tank + Billet Filter (400 parts)
    for (let st = 0; st < 6; st++) {
      addPart(8, -3.55 + st * 0.34, -1.18, -2.05, null, 0.30, 0.56, 0.56, st % 2 === 0 ? MAT.COBALT_ANO : MAT.BILLET_ALU, S, 0, -1.0, -2.2, -2.2, 0, `Секция 6-ступенчатого маслонасоса #${st+1}`);
      addPart(10, -3.55 + st * 0.34, -0.92, -2.25, qAxis(1, 0, 0, PI*0.5), 0.14, 0.32, 0.14, MAT.CRIMSON_ANO, S, 0, -1.0, -2.2, -2.2, 0, 'Фитинг откачки масла AN-12');
    }
    // Dry-sump separator tank & spin-on billet filter tucked cleanly on LEFT front so right cutaway flank stays wide open!
    addPart(10, -3.45, -0.65, -2.55, null, 0.68, 1.75, 0.68, MAT.BILLET_ALU, S, 0, -1.2, -1.4, -2.5, 0, 'Маслобак сухого картера с деаэратором');
    addPart(10, -2.45, -1.12, -2.55, null, 0.42, 0.82, 0.42, MAT.CRIMSON_ANO, S, 0, -1.0, -2.0, -2.4, 0, 'Масляный фильтр высокого давления');
    for (let k = 0; k < 386; k++) {
      const th = ((k % 32) / 32) * TAU;
      const tier = Math.floor(k / 32);
      const isPump = tier < 6;
      addPart(k % 3 === 0 ? 5 : 11, (isPump ? -3.55 : -3.45) + (tier % 6) * 0.32, (isPump ? -1.18 : -1.25 + (tier - 6)*0.22) + Math.cos(th)*0.26, (isPump ? -2.05 : -2.55) + Math.sin(th)*0.26, null, 0.04, 0.03, 0.04, k % 4 === 0 ? MAT.COBALT_ANO : MAT.CHROME, S, 0, -1.0, -2.0, -2.4, 0, 'Фитинг и крепёж насосной станции');
    }
    // 3. 10 Braided Stainless Coolant & Oil Transfer Hoses with AN Fittings (10 x 100 = 1,000 parts -> 1400+400+1000 = 2,800!)
    for (let h = 0; h < 10; h++) {
      const sgn = h % 2 === 0 ? -1 : 1;
      const yBase = -1.55 + (Math.floor(h / 2) * 0.14);
      const zLane = 1.48 + (Math.floor(h / 2) * 0.14);
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-3.45, yBase, sgn * zLane),
        new THREE.Vector3(-1.20, yBase - 0.10, sgn * (zLane + 0.18)),
        new THREE.Vector3( 1.40, yBase - 0.08, sgn * (zLane + 0.12)),
        new THREE.Vector3( 3.80, yBase + 0.05, sgn * (zLane - 0.25)),
      ]);
      for (let s = 0; s < 50; s++) {
        const p0 = curve.getPointAt(s / 50);
        const p1 = curve.getPointAt((s + 1) / 50);
        addStrut([p0.x, p0.y, p0.z], [p1.x, p1.y, p1.z], 0.095, h % 3 === 0 ? MAT.COPPER : (h % 3 === 1 ? MAT.CHROME : MAT.RUBBER_HOSE), S, 0, 0, -1.8, sgn * 2.0, 0, 'Армированная магистраль масла / ОЖ AN-12', 10);
        const isAn = (s % 10 === 0);
        addPart(isAn ? 5 : 11, p0.x, p0.y, p0.z, qAlignX(p1.x-p0.x, p1.y-p0.y, p1.z-p0.z), isAn ? 0.075 : 0.102, isAn ? 0.10 : 0.016, isAn ? 0.075 : 0.102, isAn ? (h % 2 === 0 ? MAT.COBALT_ANO : MAT.CRIMSON_ANO) : MAT.CHROME, S, 0, 0, -1.8, sgn * 2.0, 0, isAn ? 'Анодированный фитинг AN-12' : 'Оплётка магистрали охлаждения');
      }
    }
  }

  // ==========================================================================
  // SUBSYSTEM 9: DUAL MOTORSPORT ECU, MIL-SPEC CONNECTORS & LOOMS — EXACTLY 2,200
  // ==========================================================================
  {
    const S = 9;
    // Dual CNC Finned ECU Computers mounted cleanly on top of the rear bellhousing bridge (X=3.55, Y=2.25, Z=±0.86)
    // 2 ECUs x 240 parts = 480 + 1,720 telemetry sensors, MIL connectors & aligned tubular Kevlar looms = 2,200!
    for (let side = 0; side < 2; side++) {
      const sgn = side === 0 ? -1 : 1;
      const ex = 3.62, ey = 2.22, ez = sgn * 0.86;
      addPart(8, ex, ey, ez, null, 1.12, 0.26, 0.82, MAT.BILLET_DARK, S, 0, 1.8, 3.2, sgn * 1.4, 0, `Блок управления двигателем ECU-Master #${side+1}`);
      addPart(8, ex + 0.42, ey + 0.15, ez, null, 0.14, 0.05, 0.14, MAT.LED_CYAN, S, 0, 1.8, 3.2, sgn * 1.4, 0, 'Светодиод телеметрии CAN-FD');
      for (let f = 0; f < 38; f++) {
        addPart(15, ex - 0.48 + (f / 37) * 0.96, ey + 0.17, ez, null, 0.012, 0.11, 0.76, MAT.BILLET_ALU, S, 0, 1.8, 3.2, sgn * 1.4, 0, 'Ребро радиатора блока ECU');
      }
      for (let p = 0; p < 200; p++) {
        const isConn = p < 24;
        const px = ex - 0.52 + (p % 20) * 0.055;
        const pz = ez - 0.36 + Math.floor(p / 20) * 0.078;
        addPart(isConn ? 10 : 5, px, ey + (isConn ? 0.0 : -0.13), isConn ? ez + sgn * 0.46 : pz, isConn ? qAxis(1, 0, 0, PI*0.5) : null, isConn ? 0.085 : 0.026, isConn ? 0.15 : 0.042, isConn ? 0.085 : 0.026, isConn ? (p % 3 === 0 ? MAT.COBALT_ANO : MAT.GOLD_BRASS) : MAT.CHROME, S, 0, 1.8, 3.2, sgn * 1.4, 0, isConn ? 'Разъём Deutsch Autosport MIL-38999' : 'Винт экранирования ECU');
      }
    }
    // 1,720 Smoothly Aligned Tubular Kevlar Wiring Looms, P-Clamps & Knock/EGT Sensors hugged cleanly along valley & lower rails!
    for (let h = 0; h < 8; h++) {
      const sgn = h < 4 ? -1 : 1;
      const lane = h % 4;
      const isValley = lane < 2;
      const loomCurve = isValley
        ? new THREE.CatmullRomCurve3([
            new THREE.Vector3(-3.55, 2.52 + lane * 0.10, sgn * (0.28 + lane * 0.14)),
            new THREE.Vector3(-0.40, 2.56 + lane * 0.10, sgn * (0.30 + lane * 0.14)),
            new THREE.Vector3( 2.85, 2.42 + lane * 0.08, sgn * (0.55 + lane * 0.14)),
            new THREE.Vector3( 3.62, 2.22,               sgn * (0.72 + lane * 0.12)),
          ])
        : new THREE.CatmullRomCurve3([
            new THREE.Vector3(-3.85, -1.62 + (lane - 2) * 0.14, sgn * (1.75 + (lane - 2) * 0.12)),
            new THREE.Vector3( 0.00, -1.65 + (lane - 2) * 0.14, sgn * (1.82 + (lane - 2) * 0.12)),
            new THREE.Vector3( 3.60, -1.55 + (lane - 2) * 0.12, sgn * (1.58 + (lane - 2) * 0.10)),
            new THREE.Vector3( 6.95, -1.35 + (lane - 2) * 0.10, sgn * (1.35 + (lane - 2) * 0.10)),
          ]);
      for (let s = 0; s < 215; s++) {
        const u0 = s / 215;
        const u1 = (s + 1) / 215;
        const p0 = loomCurve.getPointAt(u0);
        const p1 = loomCurve.getPointAt(u1);
        const isSensor = (s % 24 === 12);
        const isClamp = (s % 12 === 0);
        if (isSensor) {
          addPart(10, p0.x, p0.y + 0.04, p0.z, null, 0.055, 0.14, 0.055, MAT.GOLD_BRASS, S, 0, 0, isValley ? 2.4 : -1.8, sgn * 1.4, 0, 'Датчик детонации / термопара EGT');
        } else if (isClamp) {
          addPart(11, p0.x, p0.y, p0.z, qAlignX(p1.x-p0.x, p1.y-p0.y, p1.z-p0.z), 0.068, 0.022, 0.068, MAT.COBALT_ANO, S, 0, 0, isValley ? 2.4 : -1.8, sgn * 1.4, 0, 'Клипса P-Clamp жгута ECU');
        } else {
          addStrut([p0.x, p0.y, p0.z], [p1.x, p1.y, p1.z], 0.046, MAT.RUBBER_HOSE, S, 0, 0, isValley ? 2.4 : -1.8, sgn * 1.4, 0, 'Кевларовый жгут автоспортивной проводки', 10);
        }
      }
    }
  }

  // ==========================================================================
  // SUBSYSTEM 10: TITANIUM HYPERCAR SUBFRAME, PUSHROD SUSPENSION & STAND — EXACTLY 2,400
  // ==========================================================================
  {
    const S = 10;
    // Sleek low-profile motorsport dyno cradle + rear titanium pushrod suspension tower around the 7-Speed DCT!
    // Front-right upper rail sits low so the cutaway W16 pistons & quad-turbos have a 100% unobstructed showroom view!
    const nodes = [
      // Base dyno rail frame (y = -2.25)
      [-4.6, -2.25, -2.4], [8.1, -2.25, -2.4], [-4.6, -2.25, 2.4], [8.1, -2.25, 2.4],
      // Low chassis cradle rails (left side full height, right side sculpted low below cutaway window!)
      [-4.1, -1.05, -2.6], [3.4, -1.05, -2.6], [7.4, -0.55, -2.1],
      [-4.1, -1.65,  2.6], [3.4, -1.65,  2.6], [7.4, -0.55,  2.1],
      // Front lower bulkhead cross-bridge (drops clear below oil/water pump gears!) & rear pushrod shock tower
      [-4.55, -1.78, -1.9], [-4.55, -1.78,  1.9], [7.1,  2.10, -1.5], [7.1,  2.10,  1.5],
    ];
    const edges = [
      [0,1],[2,3],[0,2],[1,3],
      [4,5],[5,6],[7,8],[8,9],
      [0,4],[1,6],[2,7],[3,9],[0,5],[1,5],[2,8],[3,8],
      [4,10],[7,11],[10,11],[5,10],[8,11],
      [6,12],[9,13],[12,13],[5,12],[8,13],
    ];
    for (const [ia, ib] of edges) {
      addStrut(nodes[ia], nodes[ib], 0.17, MAT.TI_FORGED, S, 0, 0, -2.8, 0, 0, 'Титановая труба силового подрамника гиперкара', 10);
    }
    for (const n of nodes) {
      addPart(12, n[0], n[1], n[2], null, 0.30, 0.30, 0.30, MAT.GOLD_BRASS, S, 0, 0, -2.8, 0, 0, 'Кованый узловой фитинг подрамника');
    }
    // Twin Rear Inboard Pushrod Coilover Shock Absorbers mounted cleanly above DCT (x=5.65, y=2.08, z=±0.92)! (12 parts)
    for (const sgn of [-1, 1]) {
      addPart(10, 5.65, 2.08, sgn * 0.92, qAxis(0, 0, 1, PI*0.5), 0.24, 1.95, 0.24, MAT.GOLD_BRASS, S, 0, 2.2, 2.2, sgn*1.2, 0, 'Амортизатор Öhlins pushrod подвески');
      addPart(4,  5.65, 2.08, sgn * 0.92, qAxis(0, 0, 1, PI*0.5), 0.42, 1.25, 0.42, MAT.CRIMSON_ANO, S, 0, 2.2, 2.2, sgn*1.2, 0, 'Винтовая титановая пружина подвески');
      addPart(10, 5.65, 2.08, sgn * 0.92, qAxis(0, 0, 1, PI*0.5), 0.11, 2.45, 0.11, MAT.CHROME, S, 0, 2.2, 2.2, sgn*1.2, 0, 'Шток амортизатора подвески');
      addPart(8,  6.85, 2.04, sgn * 0.92, null, 0.34, 0.22, 0.36, MAT.BILLET_ALU, S, 0, 2.2, 2.2, sgn*1.2, 0, 'Коромысло-рокер подвески pushrod');
      addStrut([6.85, 2.04, sgn * 0.92], [6.85, -0.35, sgn * 2.55], 0.11, MAT.CARBON, S, 0, 2.2, 0.8, sgn*1.6, 0, 'Карбоновая толкающая штанга pushrod', 10);
      addPart(10, 4.48, 2.08, sgn * 0.92, null, 0.26, 0.36, 0.26, MAT.COBALT_ANO, S, 0, 2.2, 2.2, sgn*1.2, 0, 'Выносной газовый резервуар амортизатора');
    }
    // 2,348 CNC Dyno Pedestal Gussets, Billet Engine Mounts, Anti-Vibration Bushings & Subframe Shear Bolts! (26+14+12+2348 = 2,400!)
    for (let i = 0; i < 2348; i++) {
      const edgeIdx = i % edges.length;
      const step = Math.floor(i / edges.length);
      const u = (step + 0.5) / 91;
      const a = nodes[edges[edgeIdx][0]], b = nodes[edges[edgeIdx][1]];
      const px = a[0] + (b[0] - a[0]) * u;
      const py = a[1] + (b[1] - a[1]) * u;
      const pz = a[2] + (b[2] - a[2]) * u;
      const isCollar = (step % 4 === 0);
      addPart(isCollar ? 11 : 5, px, py, pz, isCollar ? qAlignX(b[0]-a[0], b[1]-a[1], b[2]-a[2]) : null, isCollar ? 0.188 : 0.032, isCollar ? 0.022 : 0.055, isCollar ? 0.188 : 0.032, step % 12 === 0 ? MAT.GOLD_BRASS : (isCollar ? MAT.BILLET_DARK : MAT.CHROME), S, 0, 0, -2.8, 0, 0, isCollar ? 'Сварной хомут рамы подрамника' : 'Срезной болт подрамника гиперкара');
    }
  }

  // ==========================================================================
  // SUBSYSTEM 11: PRECISION BEARINGS, AEROSPACE FASTENERS & HYDRAULICS — EXACTLY 2,400
  // ==========================================================================
  {
    const S = 11;
    // Precision visible ball/roller bearings across front timing hubs, turbo shafts & gearbox main bearings + Torx aerospace bolt rings (= 2,400)
    const bearHubs = [
      { x: -4.05, y:  0.00, z:  0.00, r: 0.42 },
      { x:  3.35, y:  0.00, z:  0.00, r: 0.62 },
      { x:  4.18, y:  0.00, z:  0.00, r: 0.36 },
      { x:  4.18, y:  0.96, z: -0.45, r: 0.34 },
      { x:  4.18, y: -0.96, z:  0.45, r: 0.34 },
      { x:  7.05, y:  0.96, z: -0.45, r: 0.34 },
      { x:  7.05, y: -0.96, z:  0.45, r: 0.34 },
      { x:  6.85, y: -0.45, z:  1.45, r: 0.44 },
      { x:  6.85, y: -0.45, z: -1.45, r: 0.44 },
      { x: -1.95, y:  1.65, z: -3.45, r: 0.26 },
      { x:  1.25, y:  1.65, z: -3.45, r: 0.26 },
      { x: -1.95, y:  1.65, z:  3.45, r: 0.26 },
      { x:  1.25, y:  1.65, z:  3.45, r: 0.26 },
    ];
    // 13 bearing assemblies x 60 parts (outer race + inner race + brass cage + 57 balls/retainers) = 780
    for (let b = 0; b < bearHubs.length; b++) {
      const bh = bearHubs[b];
      const q = (b === 7 || b === 8) ? qAxis(0, 1, 0, PI*0.5) : null;
      addPart(11, bh.x, bh.y, bh.z, q, bh.r * 2.25, 0.14, bh.r * 2.25, MAT.STEEL_GEAR, S, 0, bh.x * 0.2, 0, 0, 0, `Наружная обойма прецизионного подшипника #${b+1}`);
      addPart(11, bh.x, bh.y, bh.z, q, bh.r * 1.65, 0.14, bh.r * 1.65, MAT.CHROME, S, 0, bh.x * 0.2, 0, 0, 0, `Внутренняя обойма подшипника #${b+1}`);
      addPart(11, bh.x, bh.y, bh.z, q, bh.r * 1.95, 0.10, bh.r * 1.95, MAT.GOLD_BRASS, S, 0, bh.x * 0.2, 0, 0, 0, `Латунный сепаратор подшипника #${b+1}`);
      for (let k = 0; k < 57; k++) {
        const th = ((k % 19) / 19) * TAU;
        const row = Math.floor(k / 19) - 1;
        const isZ = (b === 7 || b === 8);
        const bx = isZ ? bh.x + Math.cos(th)*bh.r : bh.x + row * 0.055;
        const by = bh.y + (isZ ? Math.sin(th)*bh.r : Math.cos(th)*bh.r);
        const bz = isZ ? bh.z + row * 0.055 : bh.z + Math.sin(th)*bh.r;
        addPart(12, bx, by, bz, null, 0.052, 0.052, 0.052, MAT.CHROME, S, 0, bh.x * 0.2, 0, 0, 0, `Прецизионный стальной шар подшипника #${b+1}`);
      }
    }
    // 1,620 Aerospace Ti-6Al-4V Flange Bolts & Lock-Wire Collars anchored strictly flush to Engine Block & DCT Casing flanges! (780+1620 = 2,400!)
    for (let i = 0; i < 1620; i++) {
      const zone = i % 6;
      const idx = Math.floor(i / 6);
      const u = idx / 269;
      const side = (zone % 2 === 0) ? -1 : 1;
      const px = -3.85 + u * 11.45;
      const isDct = px > 3.35;
      const py = isDct
        ? [-0.95, -0.95, 0.00, 0.00, 0.95, 0.95][zone]
        : [-1.18, -1.18, -0.35, -0.35, 1.38, 1.38][zone];
      const pz = side * (isDct
        ? [1.05, 1.05, 1.38, 1.38, 1.05, 1.05][zone]
        : [1.34, 1.34, 1.28, 1.28, 1.72, 1.72][zone]);
      const cf = (side > 0 && py > -0.25) ? 1 : 0;
      addPart(i % 4 === 0 ? 11 : 5, px, py, pz, qAxis(1, 0, 0, side * PI*0.5), 0.036, 0.052, 0.036, i % 9 === 0 ? MAT.COBALT_ANO : (i % 9 === 1 ? MAT.GOLD_BRASS : MAT.CHROME), S, cf, isDct ? 4.2 : 0, py * 0.4, side * 1.6, 0, 'Авиационный титановый крепёж 12-гранный');
    }
  }

  // Exact 50,000 part count verification!
  let sum = 0;
  for (let i = 0; i < 12; i++) {
    sum += subCounts[i];
    if (subCounts[i] !== SUBSYSTEMS[i].target) {
      console.warn(`W16 subsystem ${SUBSYSTEMS[i].key} count=${subCounts[i]} expected=${SUBSYSTEMS[i].target}`);
    }
  }
  console.info(`HYPERION-W16 assembled: ${parts.length} parts (sum=${sum})`);

  return { parts, subCounts, cylinders, rotAxles };
}
