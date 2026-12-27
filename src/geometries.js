import * as THREE from 'three';

/**
 * 16 high-detail procedural mechanical CAD geometries for the 50,000-part Hyperion-W16 powertrain.
 */
export const GEO_NAMES = [
  'Кованый поршень с выемками клапанов',
  'Титановый H-образный шатун',
  'Цилиндрическая шестерня (18 зубьев)',
  'Титановый тарельчатый клапан ГРМ',
  'Винтовая клапанная пружина (6 витков)',
  'Шестигранный ЧПУ-болт с шайбой',
  'Крыльчатка турбокомпрессора (10 лопаток)',
  'Изогнутый патрубок коллектора 90°',
  'Фрезерованный блок ЧПУ с фасками',
  'Силовая двутавровая балка (I-Beam)',
  'Прецизионный вал / цилиндр / труба',
  'Фланцевое кольцо / обойма подшипника',
  'Прецизионный шар подшипника',
  'Конический раструб / впускная дудка',
  'Криволинейная панель кожуха (15°)',
  'Тонкая пластина теплообменника',
];

function createBuilder() {
  const pos = [];
  const norm = [];
  const idx = [];
  function triFlat(a, b, c) {
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2];
    const vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
    let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    const l = Math.hypot(nx, ny, nz) || 1;
    nx /= l; ny /= l; nz /= l;
    const base = pos.length / 3;
    pos.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]);
    norm.push(nx, ny, nz, nx, ny, nz, nx, ny, nz);
    idx.push(base, base + 1, base + 2);
  }
  function quadFlat(a, b, c, d) {
    triFlat(a, b, c);
    triFlat(a, c, d);
  }
  function addVert(x, y, z, nx, ny, nz) {
    const i = pos.length / 3;
    pos.push(x, y, z);
    const l = Math.hypot(nx, ny, nz) || 1;
    norm.push(nx / l, ny / l, nz / l);
    return i;
  }
  function addIdx(a, b, c) { idx.push(a, b, c); }
  function finalize() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(norm, 3));
    g.setIndex(idx);
    g.computeBoundingSphere();
    return g;
  }
  return { triFlat, quadFlat, addVert, addIdx, finalize };
}

const TAU = Math.PI * 2;

// 0: Forged Motorsport Piston (centered at wrist pin y=0, crown up to y=+0.52, skirt down to y=-0.38, radius 0.5)
function buildPistonGeo() {
  const mb = createBuilder();
  const seg = 20;
  // Stepped profile [y, r] with 3 compression ring grooves!
  const prof = [
    [-0.36, 0.44], [-0.36, 0.48], [-0.04, 0.48],
    [ 0.04, 0.49], [ 0.08, 0.43], [ 0.13, 0.43], [ 0.15, 0.495],
    [ 0.21, 0.495],[ 0.23, 0.43], [ 0.28, 0.43], [ 0.30, 0.50],
    [ 0.36, 0.50], [ 0.38, 0.44], [ 0.42, 0.44], [ 0.44, 0.50],
    [ 0.50, 0.49], [ 0.52, 0.43], [ 0.48, 0.22], [ 0.48, 0.0],
  ];
  for (let p = 0; p < prof.length - 1; p++) {
    const [y0, r0] = prof[p], [y1, r1] = prof[p + 1];
    for (let i = 0; i < seg; i++) {
      const a0 = (i / seg) * TAU, a1 = ((i + 1) / seg) * TAU;
      const c0 = Math.cos(a0), s0 = Math.sin(a0), c1 = Math.cos(a1), s1 = Math.sin(a1);
      if (r1 < 1e-4) {
        mb.triFlat([0, y1, 0], [r0*c1, y0, r0*s1], [r0*c0, y0, r0*s0]);
      } else {
        mb.quadFlat([r0*c0, y0, r0*s0], [r0*c1, y0, r0*s1], [r1*c1, y1, r1*s1], [r1*c0, y1, r1*s0]);
      }
    }
  }
  // Bottom underside cap
  for (let i = 0; i < seg; i++) {
    const a0 = (i / seg) * TAU, a1 = ((i + 1) / seg) * TAU;
    mb.triFlat([0, -0.36, 0], [0.44*Math.cos(a0), -0.36, 0.44*Math.sin(a0)], [0.44*Math.cos(a1), -0.36, 0.44*Math.sin(a1)]);
  }
  return mb.finalize();
}

// 1: Forged Titanium H-Beam Connecting Rod (spans y=0 at crankpin big-end to y=1.0 at wrist pin small-end, Z crank width)
function buildConRodGeo() {
  const mb = createBuilder();
  function box(x0, x1, y0, y1, z0, z1) {
    mb.quadFlat([x0,y0,z1],[x1,y0,z1],[x1,y1,z1],[x0,y1,z1]);
    mb.quadFlat([x1,y0,z0],[x0,y0,z0],[x0,y1,z0],[x1,y1,z0]);
    mb.quadFlat([x0,y1,z0],[x0,y1,z1],[x1,y1,z1],[x1,y1,z0]);
    mb.quadFlat([x0,y0,z1],[x0,y0,z0],[x1,y0,z0],[x1,y0,z1]);
    mb.quadFlat([x1,y0,z0],[x1,y1,z0],[x1,y1,z1],[x1,y0,z1]);
    mb.quadFlat([x0,y0,z1],[x0,y1,z1],[x0,y1,z0],[x0,y0,z0]);
  }
  // H-beam shank flanges + recessed web along Y [0.22..0.86]
  box(-0.08, 0.08, 0.22, 0.86,  0.07,  0.14);
  box(-0.08, 0.08, 0.22, 0.86, -0.14, -0.07);
  box(-0.035,0.035,0.22, 0.86, -0.07,  0.07);
  // Big-end ring around X-axis at y=0 (radius 0.24 outer, 0.16 inner)
  const seg = 16;
  const ring = (cy, ro, ri, hx) => {
    for (let i = 0; i < seg; i++) {
      const a0 = (i / seg) * TAU, a1 = ((i + 1) / seg) * TAU;
      const c0 = Math.cos(a0), s0 = Math.sin(a0), c1 = Math.cos(a1), s1 = Math.sin(a1);
      mb.quadFlat([-hx, cy+ro*c0, ro*s0], [-hx, cy+ro*c1, ro*s1], [hx, cy+ro*c1, ro*s1], [hx, cy+ro*c0, ro*s0]);
      mb.quadFlat([ hx, cy+ri*c0, ri*s0], [ hx, cy+ri*c1, ri*s1], [-hx, cy+ri*c1, ri*s1], [-hx, cy+ri*c0, ri*s0]);
      mb.quadFlat([ hx, cy+ri*c0, ri*s0], [ hx, cy+ro*c0, ro*s0], [ hx, cy+ro*c1, ro*s1], [ hx, cy+ri*c1, ri*s1]);
      mb.quadFlat([-hx, cy+ro*c0, ro*s0], [-hx, cy+ri*c0, ri*s0], [-hx, cy+ri*c1, ri*s1], [-hx, cy+ro*c1, ro*s1]);
    }
  };
  ring(0.0, 0.25, 0.15, 0.11); // crankpin big-end
  ring(1.0, 0.15, 0.09, 0.09); // wristpin small-end
  // Big-end bolt bosses
  box(-0.10, 0.10, -0.12, 0.14,  0.22,  0.30);
  box(-0.10, 0.10, -0.12, 0.14, -0.30, -0.22);
  return mb.finalize();
}

// 2: 18-Tooth Precision Involute Spur Gear (axle along X, radius 0.5, thickness 1.0 along X)
function buildGearGeo() {
  const mb = createBuilder();
  const teeth = 18;
  const rRoot = 0.40, rTip = 0.50, rHub = 0.17, hx = 0.5;
  const pts = [];
  for (let t = 0; t < teeth; t++) {
    const a0 = (t / teeth) * TAU, da = TAU / teeth;
    pts.push([rRoot * Math.cos(a0), rRoot * Math.sin(a0)]);
    pts.push([rTip  * Math.cos(a0 + da * 0.22), rTip  * Math.sin(a0 + da * 0.22)]);
    pts.push([rTip  * Math.cos(a0 + da * 0.48), rTip  * Math.sin(a0 + da * 0.48)]);
    pts.push([rRoot * Math.cos(a0 + da * 0.70), rRoot * Math.sin(a0 + da * 0.70)]);
  }
  const N = pts.length;
  for (let i = 0; i < N; i++) {
    const j = (i + 1) % N;
    const p0 = pts[i], p1 = pts[j];
    mb.quadFlat([-hx, p0[0], p0[1]], [-hx, p1[0], p1[1]], [hx, p1[0], p1[1]], [hx, p0[0], p0[1]]);
    const a0 = Math.atan2(p0[1], p0[0]), a1 = Math.atan2(p1[1], p1[0]);
    const h0 = [rHub * Math.cos(a0), rHub * Math.sin(a0)];
    const h1 = [rHub * Math.cos(a1), rHub * Math.sin(a1)];
    mb.quadFlat([hx, h0[0], h0[1]], [hx, p0[0], p0[1]], [hx, p1[0], p1[1]], [hx, h1[0], h1[1]]);
    mb.quadFlat([-hx, h1[0], h1[1]], [-hx, p1[0], p1[1]], [-hx, p0[0], p0[1]], [-hx, h0[0], h0[1]]);
    mb.quadFlat([hx, h0[0], h0[1]], [hx, h1[0], h1[1]], [-hx, h1[0], h1[1]], [-hx, h0[0], h0[1]]);
  }
  return mb.finalize();
}

// 3: Titanium Poppet Valve (head at y=0, stem extending to y=+1.0)
function buildPoppetValveGeo() {
  const mb = createBuilder();
  const seg = 14;
  const prof = [[0.0, 0.0], [0.0, 0.48], [0.07, 0.50], [0.16, 0.16], [0.24, 0.11], [1.0, 0.11], [1.0, 0.0]];
  for (let p = 0; p < prof.length - 1; p++) {
    const [y0, r0] = prof[p], [y1, r1] = prof[p + 1];
    for (let i = 0; i < seg; i++) {
      const a0 = (i / seg) * TAU, a1 = ((i + 1) / seg) * TAU;
      const c0 = Math.cos(a0), s0 = Math.sin(a0), c1 = Math.cos(a1), s1 = Math.sin(a1);
      if (r0 < 1e-4) mb.triFlat([0, y0, 0], [r1*c0, y1, r1*s0], [r1*c1, y1, r1*s1]);
      else if (r1 < 1e-4) mb.triFlat([0, y1, 0], [r0*c1, y0, r0*s1], [r0*c0, y0, r0*s0]);
      else mb.quadFlat([r0*c0, y0, r0*s0], [r0*c1, y0, r0*s1], [r1*c1, y1, r1*s1], [r1*c0, y1, r1*s0]);
    }
  }
  return mb.finalize();
}

// 4: Helical Valve / Suspension Coil Spring (6 turns along Y in [-0.5, 0.5], radius 0.45)
function buildCoilSpringGeo() {
  const pts = [];
  const turns = 5.5, steps = 56, R = 0.42;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const a = t * turns * TAU;
    pts.push(new THREE.Vector3(Math.cos(a) * R, -0.48 + t * 0.96, Math.sin(a) * R));
  }
  const curve = new THREE.CatmullRomCurve3(pts);
  return new THREE.TubeGeometry(curve, 36, 0.075, 5, false);
}

// 5: Precision Chamfered Hex Bolt + Washer (axle along Y)
function buildHexBoltGeo() {
  const mb = createBuilder();
  const rHead = 0.48, rWash = 0.62, rShank = 0.24;
  for (let i = 0; i < 6; i++) {
    const a0 = (i / 6) * TAU, a1 = ((i + 1) / 6) * TAU;
    const c0 = Math.cos(a0), s0 = Math.sin(a0), c1 = Math.cos(a1), s1 = Math.sin(a1);
    mb.quadFlat([rHead*c0, 0.05, rHead*s0], [rHead*c1, 0.05, rHead*s1], [rHead*c1, 0.44, rHead*s1], [rHead*c0, 0.44, rHead*s0]);
    mb.triFlat([0, 0.50, 0], [rHead*c0, 0.44, rHead*s0], [rHead*c1, 0.44, rHead*s1]);
    mb.quadFlat([rWash*c0, -0.05, rWash*s0], [rWash*c1, -0.05, rWash*s1], [rWash*c1, 0.05, rWash*s1], [rWash*c0, 0.05, rWash*s0]);
    mb.quadFlat([rHead*c0, 0.05, rHead*s0], [rWash*c0, 0.05, rWash*s0], [rWash*c1, 0.05, rWash*s1], [rHead*c1, 0.05, rHead*s1]);
    mb.quadFlat([rShank*c0, -0.50, rShank*s0], [rShank*c1, -0.50, rShank*s1], [rShank*c1, -0.05, rShank*s1], [rShank*c0, -0.05, rShank*s0]);
  }
  return mb.finalize();
}

// 6: 10-Blade Machined Billet Turbocharger Impeller Wheel (axle along X, radius 0.5)
function buildTurboWheelGeo() {
  const mb = createBuilder();
  const blades = 10;
  const hubSeg = 20;
  // Smooth stepped hub + nose spinner + solid backplate
  const prof = [
    [-0.44, 0.0],  [-0.44, 0.50], [-0.36, 0.50],
    [-0.32, 0.30], [-0.08, 0.22], [ 0.20, 0.14],
    [ 0.34, 0.12], [ 0.34, 0.085],[ 0.46, 0.0],
  ];
  for (let p = 0; p < prof.length - 1; p++) {
    const [x0, r0] = prof[p], [x1, r1] = prof[p + 1];
    for (let i = 0; i < hubSeg; i++) {
      const a0 = (i / hubSeg) * TAU, a1 = ((i + 1) / hubSeg) * TAU;
      const c0 = Math.cos(a0), s0 = Math.sin(a0), c1 = Math.cos(a1), s1 = Math.sin(a1);
      if (r0 < 1e-4) {
        mb.triFlat([x0, 0, 0], [x1, r1*c1, r1*s1], [x1, r1*c0, r1*s0]);
      } else if (r1 < 1e-4) {
        mb.triFlat([x1, 0, 0], [x0, r0*c0, r0*s0], [x0, r0*c1, r0*s1]);
      } else {
        mb.quadFlat([x0, r0*c0, r0*s0], [x0, r0*c1, r0*s1], [x1, r1*c1, r1*s1], [x1, r1*c0, r1*s0]);
      }
    }
  }
  // 10 clean 3-segment swept curved impeller vanes with real blade thickness
  const vaneSteps = 3;
  const halfT = 0.018;
  for (let i = 0; i < blades; i++) {
    const baseA = (i / blades) * TAU;
    for (let s = 0; s < vaneSteps; s++) {
      const t0 = s / vaneSteps, t1 = (s + 1) / vaneSteps;
      const x0 = -0.35 + t0 * 0.65, x1 = -0.35 + t1 * 0.65;
      const rIn0 = 0.28 - t0 * 0.14, rIn1 = 0.28 - t1 * 0.14;
      const rOut0 = 0.49 - t0 * 0.10, rOut1 = 0.49 - t1 * 0.10;
      const twist0 = baseA + t0 * t0 * 0.46;
      const twist1 = baseA + t1 * t1 * 0.46;
      const c0 = Math.cos(twist0), s0 = Math.sin(twist0);
      const c1 = Math.cos(twist1), s1 = Math.sin(twist1);
      const n0y = -s0 * halfT, n0z = c0 * halfT;
      const n1y = -s1 * halfT, n1z = c1 * halfT;

      const a0 = [x0, rIn0*c0 + n0y,  rIn0*s0 + n0z], b0 = [x0, rOut0*c0 + n0y, rOut0*s0 + n0z];
      const c0p= [x1, rOut1*c1 + n1y, rOut1*s1 + n1z], d0 = [x1, rIn1*c1 + n1y,  rIn1*s1 + n1z];
      const a1 = [x0, rIn0*c0 - n0y,  rIn0*s0 - n0z], b1 = [x0, rOut0*c0 - n0y, rOut0*s0 - n0z];
      const c1p= [x1, rOut1*c1 - n1y, rOut1*s1 - n1z], d1 = [x1, rIn1*c1 - n1y,  rIn1*s1 - n1z];

      mb.quadFlat(a0, b0, c0p, d0); // pressure side
      mb.quadFlat(d1, c1p, b1, a1); // suction side
      mb.quadFlat(b0, b1, c1p, c0p); // outer shroud edge
      if (s === vaneSteps - 1) mb.quadFlat(c0p, c1p, d1, d0); // leading edge
    }
  }
  return mb.finalize();
}

// 7: Smooth 90-deg Curved Exhaust / Charge Pipe Elbow in XY plane
function buildCurvedPipeGeo() {
  const pts = [];
  for (let i = 0; i <= 10; i++) {
    const a = (i / 10) * Math.PI * 0.5;
    pts.push(new THREE.Vector3(Math.cos(a) * 0.5 - 0.25, Math.sin(a) * 0.5 - 0.25, 0));
  }
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 10, 0.18, 10, false);
}

// 8: CNC Chamfered Billet Block
function buildChamferBoxGeo() {
  const mb = createBuilder();
  const h = 0.5, b = 0.42;
  const faces = [
    [[h,-b,-b],[h, b,-b],[h, b, b],[h,-b, b]],
    [[-h,-b, b],[-h, b, b],[-h, b,-b],[-h,-b,-b]],
    [[-b, h,-b],[-b, h, b],[ b, h, b],[ b, h,-b]],
    [[-b,-h, b],[-b,-h,-b],[ b,-h,-b],[ b,-h, b]],
    [[-b,-b, h],[ b,-b, h],[ b, b, h],[-b, b, h]],
    [[ b,-b,-h],[-b,-b,-h],[-b, b,-h],[ b, b,-h]],
  ];
  for (const f of faces) mb.quadFlat(f[0], f[1], f[2], f[3]);
  const edges = [
    [[ b, h,-b],[ b, h, b],[ h, b, b],[ h, b,-b]],
    [[-b, h, b],[-b, h,-b],[-h, b,-b],[-h, b, b]],
    [[-b, h, b],[ b, h, b],[ b, b, h],[-b, b, h]],
    [[ b, h,-b],[-b, h,-b],[-b, b,-h],[ b, b,-h]],
    [[ b,-h, b],[ b,-h,-b],[ h,-b,-b],[ h,-b, b]],
    [[-b,-h,-b],[-b,-h, b],[-h,-b, b],[-h,-b,-b]],
    [[ b,-h, b],[-b,-h, b],[-b,-b, h],[ b,-b, h]],
    [[-b,-h,-b],[ b,-h,-b],[ b,-b,-h],[-b,-b,-h]],
    [[ h,-b, b],[ h, b, b],[ b, b, h],[ b,-b, h]],
    [[ b,-b,-h],[ b, b,-h],[ h, b,-b],[ h,-b,-b]],
    [[-b,-b, h],[-b, b, h],[-h, b, b],[-h,-b, b]],
    [[-h,-b,-b],[-h, b,-b],[-b, b,-h],[-b,-b,-h]],
  ];
  for (const e of edges) mb.quadFlat(e[0], e[1], e[2], e[3]);
  return mb.finalize();
}

// 9: Structural I-Beam along X
function buildIBeamGeo() {
  const mb = createBuilder();
  const hx = 0.5;
  function box(y0, y1, z0, z1) {
    mb.quadFlat([-hx,y0,z1],[ hx,y0,z1],[ hx,y1,z1],[-hx,y1,z1]);
    mb.quadFlat([ hx,y0,z0],[-hx,y0,z0],[-hx,y1,z0],[ hx,y1,z0]);
    mb.quadFlat([-hx,y1,z0],[-hx,y1,z1],[ hx,y1,z1],[ hx,y1,z0]);
    mb.quadFlat([-hx,y0,z1],[-hx,y0,z0],[ hx,y0,z0],[ hx,y0,z1]);
    mb.quadFlat([ hx,y0,z0],[ hx,y1,z0],[ hx,y1,z1],[ hx,y0,z1]);
    mb.quadFlat([-hx,y0,z1],[-hx,y1,z1],[-hx,y1,z0],[-hx,y0,z0]);
  }
  box(0.30, 0.50, -0.38, 0.38);
  box(-0.50, -0.30, -0.38, 0.38);
  box(-0.30, 0.30, -0.12, 0.12);
  return mb.finalize();
}

// 14: Curved 15-deg Housing Arc (around X axis, +Y centered, rOut=1.0, rIn=0.90)
function buildHousingArcGeo() {
  const mb = createBuilder();
  const segs = 3, halfA = (14.6 * Math.PI / 180) * 0.5, ro = 1.0, ri = 0.90, hx = 0.5;
  for (let i = 0; i < segs; i++) {
    const a0 = -halfA + (i / segs) * (2 * halfA);
    const a1 = -halfA + ((i + 1) / segs) * (2 * halfA);
    const c0 = Math.cos(a0), s0 = Math.sin(a0), c1 = Math.cos(a1), s1 = Math.sin(a1);
    mb.quadFlat([-hx, ro*c0, ro*s0], [-hx, ro*c1, ro*s1], [hx, ro*c1, ro*s1], [hx, ro*c0, ro*s0]);
    mb.quadFlat([ hx, ri*c0, ri*s0], [ hx, ri*c1, ri*s1], [-hx, ri*c1, ri*s1], [-hx, ri*c0, ri*s0]);
    mb.quadFlat([ hx, ri*c0, ri*s0], [ hx, ro*c0, ro*s0], [ hx, ro*c1, ro*s1], [ hx, ri*c1, ri*s1]);
    mb.quadFlat([-hx, ro*c0, ro*s0], [-hx, ri*c0, ri*s0], [-hx, ri*c1, ri*s1], [-hx, ro*c1, ro*s1]);
  }
  return mb.finalize();
}

export function buildAllMechanicalGeos() {
  const cyl = new THREE.CylinderGeometry(0.5, 0.5, 1.0, 12);
  const torus = new THREE.TorusGeometry(0.46, 0.065, 8, 16);
  torus.rotateY(Math.PI * 0.5); // ring in YZ plane, axle X
  const sphere = new THREE.SphereGeometry(0.5, 8, 6);
  const cone = new THREE.CylinderGeometry(0.28, 0.50, 1.0, 14); // velocity trumpet / funnel
  const fin = new THREE.BoxGeometry(1.0, 0.12, 1.0);

  return [
    buildPistonGeo(),      // 0: Piston
    buildConRodGeo(),      // 1: H-Beam Connecting Rod
    buildGearGeo(),        // 2: 18-Tooth Involute Spur Gear (axle X)
    buildPoppetValveGeo(), // 3: Titanium Poppet Valve (stem +Y)
    buildCoilSpringGeo(),  // 4: Helical Coil Spring (along Y)
    buildHexBoltGeo(),     // 5: Hex Bolt + Washer (along Y)
    buildTurboWheelGeo(),  // 6: 12-Blade Turbo Impeller Wheel (axle X)
    buildCurvedPipeGeo(),  // 7: Curved 90-deg Exhaust/Charge Elbow
    buildChamferBoxGeo(),  // 8: CNC Chamfered Billet Block
    buildIBeamGeo(),       // 9: Structural I-Beam (along X)
    cyl,                   // 10: Cylinder / Shaft / Pipe (along Y)
    torus,                 // 11: Torus Flange / Bearing Race (axle X)
    sphere,                // 12: Precision Bearing Ball / Rivet
    cone,                  // 13: Velocity Stack Trumpet / Funnel (along Y)
    buildHousingArcGeo(),  // 14: Curved Housing Arc (axle X, +Y)
    fin,                   // 15: Thin Precision Intercooler / Radiator Fin
  ];
}
