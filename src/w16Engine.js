import * as THREE from 'three';
import { CRANK_R, ROD_LEN } from './w16Assembly.js';

/**
 * Hybrid GPU + Exact Slider-Crank Kinematic Three.js PBR Engine for 50,000 parts.
 * - 49,700+ parts run 100% on GPU (22 rotating axles, live cutaway, exploded view, RPM thermal glow, 4 render modes)
 * - 240 live reciprocating parts (16 pistons + 48 rings + 16 pins + 16 articulated H-rods + 64 poppet valves + 64 compressing springs + 16 combustion plasma flashes) run exact Otto-cycle & slider-crank physics!
 * - Includes < 1.5 ms analytical ray-picker (`pickPart`) & live tracking (`getPartLivePos`).
 */
export function createW16Engine(geos, data) {
  const { parts, cylinders, rotAxles } = data;
  const group = new THREE.Group();

  // Pack 22 rotating axle uniforms: vec4(pivotY, pivotZ_or_X, currentAngle, axisType)
  const axleVecs = Array.from({ length: 22 }, (_, i) =>
    new THREE.Vector4(rotAxles[i].py, rotAxles[i].pz, 0, rotAxles[i].axisType)
  );
  const axleAngles = new Float64Array(22);
  const dctVel = new Float64Array(22);
  let prevCrankAngle = null;

  const sharedUniforms = {
    uExplode: { value: 0.0 },
    uCutaway: { value: 0.62 }, // 0=closed, 1=deep cutaway revealing right-front banks, turbos & 7-speed DCT
    uHeat: { value: 0.35 },    // 0..1 driven by RPM (makes Inconel headers & turbos glow fiery cherry/orange!)
    uTime: { value: 0.0 },
    uRenderMode: { value: 0 }, // 0=Studio PBR, 1=CAD Blueprint, 2=X-Ray, 3=FLIR Thermal Map
    uHoverSub: { value: -1 },
    uSubVis: { value: new Float32Array(12).fill(1.0) },
    uRotAxles: { value: axleVecs },
  };

  const material = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    metalness: 1.0,
    roughness: 1.0,
    envMapIntensity: 0.96,
    side: THREE.DoubleSide,
  });

  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, sharedUniforms);

    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
        attribute vec4 aExplodeRot;   // xyz = explodeVec, w = rotCh (0=static, 1..21=axle, -1=CPU kinematic)
        attribute vec4 aMatParams;    // x = metalness, y = roughness, z = emissive, w = thermalFlag
        attribute vec2 aSubCut;       // x = subId, y = cutFlag (0=never, 1=cuttable, 2=top cover)

        uniform float uExplode;
        uniform vec4 uRotAxles[22];
        uniform float uSubVis[12];
        uniform int uHoverSub;

        varying vec4 vMatParams;
        varying vec3 vObjPos;
        varying float vCutFlag;
        varying float vHoverBoost;
        varying float vKinHighlight;

        vec3 rotAroundX(vec3 p, vec2 pivYZ, float a) {
          float c = cos(a), s = sin(a);
          float dy = p.y - pivYZ.x, dz = p.z - pivYZ.y;
          return vec3(p.x, pivYZ.x + dy * c - dz * s, pivYZ.y + dy * s + dz * c);
        }
        vec3 rotNormalX(vec3 n, float a) {
          float c = cos(a), s = sin(a);
          return vec3(n.x, n.y * c - n.z * s, n.y * s + n.z * c);
        }
        vec3 rotAroundZ(vec3 p, vec2 pivYX, float a) {
          float c = cos(a), s = sin(a);
          float dx = p.x - pivYX.y, dy = p.y - pivYX.x;
          return vec3(pivYX.y + dx * c - dy * s, pivYX.x + dx * s + dy * c, p.z);
        }
        vec3 rotNormalZ(vec3 n, float a) {
          float c = cos(a), s = sin(a);
          return vec3(n.x * c - n.y * s, n.x * s + n.y * c, n.z);
        }`
      )
      .replace(
        'transformedNormal = normalMatrix * transformedNormal;',
        `int wRotN = int(aExplodeRot.w + (aExplodeRot.w >= 0.0 ? 0.5 : -0.5));
        if (wRotN >= 1 && wRotN <= 21) {
          vec4 axN = uRotAxles[wRotN];
          if (axN.w < 0.5) transformedNormal = rotNormalX(transformedNormal, axN.z);
          else transformedNormal = rotNormalZ(transformedNormal, axN.z);
        }
        transformedNormal = normalMatrix * transformedNormal;`
      )
      .replace(
        '#include <project_vertex>',
        `vMatParams = aMatParams;
        vCutFlag = aSubCut.y;
        int wSub = int(aSubCut.x + 0.5);
        vHoverBoost = (uHoverSub == wSub) ? 1.0 : 0.0;
        vKinHighlight = (abs(aExplodeRot.w) > 0.5) ? 1.0 : 0.0;

        vec4 mvPosition = vec4( transformed, 1.0 );
        #ifdef USE_INSTANCING
          mvPosition = instanceMatrix * mvPosition;
        #endif

        if (uSubVis[wSub] < 0.5) {
          gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
        } else {
          int wRot = int(aExplodeRot.w + (aExplodeRot.w >= 0.0 ? 0.5 : -0.5));
          if (wRot >= 1 && wRot <= 21) {
            vec4 ax = uRotAxles[wRot];
            if (ax.w < 0.5) mvPosition.xyz = rotAroundX(mvPosition.xyz, ax.xy, ax.z);
            else mvPosition.xyz = rotAroundZ(mvPosition.xyz, ax.xy, ax.z);
          }
          vObjPos = mvPosition.xyz;
          if (uExplode > 0.0005 && wRot >= 0) {
            mvPosition.xyz += aExplodeRot.xyz * uExplode;
          }
          mvPosition = modelViewMatrix * mvPosition;
          gl_Position = projectionMatrix * mvPosition;
        }`
      );

    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        uniform float uCutaway;
        uniform float uHeat;
        uniform float uTime;
        uniform int uRenderMode;
        varying vec4 vMatParams;
        varying vec3 vObjPos;
        varying float vCutFlag;
        varying float vHoverBoost;
        varying float vKinHighlight;

        vec3 heatBlackbody(float h) {
          h = clamp(h, 0.0, 1.0);
          vec3 c0 = vec3(0.0);
          vec3 c1 = vec3(0.95, 0.08, 0.01);
          vec3 c2 = vec3(2.45, 0.44, 0.03);
          vec3 c3 = vec3(4.20, 1.52, 0.28);
          if (h < 0.35) return mix(c0, c1, h / 0.35);
          if (h < 0.72) return mix(c1, c2, (h - 0.35) / 0.37);
          return mix(c2, c3, (h - 0.72) / 0.28);
        }

        vec3 thermalFalseColor(float t) {
          t = clamp(t, 0.0, 1.0);
          vec3 a = vec3(0.04, 0.06, 0.44);
          vec3 b = vec3(0.02, 0.42, 0.88);
          vec3 c = vec3(0.06, 0.82, 0.56);
          vec3 d = vec3(0.96, 0.80, 0.08);
          vec3 e = vec3(1.00, 0.20, 0.02);
          vec3 f = vec3(1.00, 0.96, 0.80);
          if (t < 0.22) return mix(a, b, t / 0.22);
          if (t < 0.44) return mix(b, c, (t - 0.22) / 0.22);
          if (t < 0.66) return mix(c, d, (t - 0.44) / 0.22);
          if (t < 0.86) return mix(d, e, (t - 0.66) / 0.20);
          return mix(e, f, (t - 0.86) / 0.14);
        }`
      )
      .replace(
        '#include <clipping_planes_fragment>',
        `#include <clipping_planes_fragment>
        float cutEdge = 0.0;
        if (vCutFlag > 0.5 && uCutaway > 0.01) {
          // Calibrated showroom cutaway: at 62% cleanly reveals right W16 pistons, rods, valves, turbos & 7-Speed DCT!
          float cutAmt = pow(clamp(uCutaway, 0.0, 1.0), 0.58);
          float cutZ = mix(3.25, -0.75, cutAmt);
          float cutY = mix(3.25, -0.95, cutAmt);
          if (vCutFlag > 1.5) {
            // Right carbon airbox & right top intercooler peel back first to reveal velocity stacks & valvetrain!
            float cutTop = mix(4.2, -0.30, clamp(uCutaway * 1.45, 0.0, 1.0));
            if (vObjPos.z > 0.08 && vObjPos.y > cutTop) discard;
            float dT = abs(vObjPos.y - cutTop);
            if (vObjPos.z > 0.08 && dT < 0.08) cutEdge = 1.0 - dT / 0.08;
          } else {
            if (vObjPos.z > cutZ && vObjPos.y > cutY) discard;
            float dZ = abs(vObjPos.z - cutZ);
            float dY = abs(vObjPos.y - cutY);
            if ((vObjPos.y >= cutY && dZ < 0.09) || (vObjPos.z >= cutZ && dY < 0.09)) {
              cutEdge = max(vObjPos.y >= cutY ? (1.0 - dZ / 0.09) : 0.0, vObjPos.z >= cutZ ? (1.0 - dY / 0.09) : 0.0);
            }
          }
        }`
      )
      .replace(
        '#include <roughnessmap_fragment>',
        `float roughnessFactor = vMatParams.y;
        if (uRenderMode == 3) roughnessFactor = 0.72;
        if (cutEdge > 0.05 && uRenderMode == 0) roughnessFactor = 0.28;`
      )
      .replace(
        '#include <metalnessmap_fragment>',
        `float metalnessFactor = vMatParams.x;
        if (uRenderMode == 3) metalnessFactor = 0.04;
        if (cutEdge > 0.05 && uRenderMode == 0) metalnessFactor = 0.25;`
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        vec3 flirCol = vec3(0.0);
        if (uRenderMode == 1) {
          diffuseColor.rgb = vec3(0.05, 0.16, 0.34);
        } else if (uRenderMode == 2) {
          diffuseColor.rgb = vec3(0.02, 0.10, 0.22);
        } else if (uRenderMode == 3) {
          // True linear-space FLIR infrared dyno heat-map (indigo -> blue -> emerald -> amber -> crimson -> white-hot)!
          float tVal = 0.06;
          if (vMatParams.w > 0.5 && vMatParams.w < 1.5) tVal = 0.78 + uHeat * 0.22;       // Red-orange -> white-hot Inconel headers & turbos
          else if (vMatParams.w > 1.5 && vMatParams.w < 2.5) tVal = 1.00;                // White-hot combustion chambers
          else if (vObjPos.y < -1.25) tVal = 0.04;                                       // Deep indigo-violet titanium subframe
          else if (abs(vObjPos.z) > 2.0 && vObjPos.y > 2.5) tVal = 0.16;                 // Cold electric-blue liquid intercoolers
          else if (vObjPos.y < -0.65) tVal = 0.32;                                       // Teal-cyan dry-sump oil pan
          else if (vObjPos.x > 3.45) tVal = 0.44 + uHeat * 0.16;                         // Emerald-yellow 7-Speed DCT oil bath
          else tVal = 0.52 + uHeat * 0.26 * smoothstep(-0.2, 2.6, vObjPos.y);            // Warm amber W16 block & heads
          flirCol = pow(thermalFalseColor(tVal), vec3(2.2));
          diffuseColor.rgb = flirCol * 0.22;
        } else if (cutEdge > 0.05) {
          // Crisp crimson-red motorsport cutaway bevel paint!
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.95, 0.14, 0.08), cutEdge * 0.92);
        }`
      )
      .replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>
        float thFlag = vMatParams.w;
        if (uRenderMode == 1) {
          // Crisp CAD Blueprint edge highlight
          vec3 Vcad = normalize(vViewPosition);
          float fresC = pow(1.0 - abs(dot(normalize(normal), Vcad)), 2.2);
          totalEmissiveRadiance += vec3(0.28, 0.84, 1.0) * (fresC * 1.10 + cutEdge * 1.35);
        } else if (uRenderMode == 2) {
          // Clean X-Ray Hologram (no white blowout!): translucent sapphire shell, glowing amber/orange internals!
          vec3 Vx = normalize(vViewPosition);
          float fresX = pow(1.0 - abs(dot(normalize(normal), Vx)), 1.9);
          vec3 shellCol = vec3(0.06, 0.42, 0.88);
          vec3 coreCol  = (thFlag > 0.5 && thFlag < 1.5) ? vec3(1.0, 0.26, 0.04) : vec3(1.0, 0.68, 0.14);
          totalEmissiveRadiance += mix(shellCol * (0.04 + fresX * 0.42), coreCol * (0.42 + fresX * 0.72), vKinHighlight);
        } else if (uRenderMode == 3) {
          // Rich saturated FLIR self-emission in linear space (only molten exhaust & flashes glow!)
          totalEmissiveRadiance += flirCol * 0.88;
          if (thFlag > 0.5 && thFlag < 1.5 && uHeat > 0.55) {
            totalEmissiveRadiance += heatBlackbody((uHeat - 0.55) / 0.45) * 0.24;
          }
          if (vMatParams.z > 0.5) {
            totalEmissiveRadiance += vec3(1.0, 0.90, 0.55) * 1.9;
          }
        } else {
          // Studio PBR + HDR Bloom emission
          if (vMatParams.z > 0.01) {
            totalEmissiveRadiance += diffuseColor.rgb * vMatParams.z;
          }
          // Live RPM Blackbody Thermal Glow on Inconel Exhaust Headers & Turbo Turbines!
          if (thFlag > 0.5 && thFlag < 1.5 && uHeat > 0.08) {
            float localH = clamp((uHeat - 0.08) / 0.92 * (0.85 + 0.15 * sin(vObjPos.x * 2.2 + uTime * 2.0)), 0.0, 1.0);
            totalEmissiveRadiance += heatBlackbody(localH);
          }
          if (cutEdge > 0.05) {
            totalEmissiveRadiance += vec3(0.95, 0.16, 0.06) * cutEdge * 0.42;
          }
        }
        if (vHoverBoost > 0.5) {
          totalEmissiveRadiance += vec3(0.18, 0.52, 0.95) * 0.45;
        }`
      );
  };

  // Bucket 50,000 parts by geometry ID
  const buckets = Array.from({ length: geos.length }, () => []);
  const partLookup = new Array(parts.length);
  for (let i = 0; i < parts.length; i++) {
    const p = parts[i];
    const instIdx = buckets[p.geoId].length;
    buckets[p.geoId].push(p);
    partLookup[i] = { meshIdx: p.geoId, instIdx };
  }

  const instancedMeshes = [];
  const dummy = new THREE.Object3D();
  const col = new THREE.Color();
  let totalTriangles = 0;

  for (let gId = 0; gId < geos.length; gId++) {
    const list = buckets[gId];
    if (list.length === 0) {
      instancedMeshes.push(null);
      continue;
    }

    const baseGeo = geos[gId].clone();
    const triPer = baseGeo.index ? baseGeo.index.count / 3 : baseGeo.attributes.position.count / 3;
    totalTriangles += triPer * list.length;

    const explodeRot = new Float32Array(list.length * 4);
    const matParams = new Float32Array(list.length * 4);
    const subCut = new Float32Array(list.length * 2);

    const mesh = new THREE.InstancedMesh(baseGeo, material, list.length);
    mesh.frustumCulled = false;
    mesh.userData = { geoId: gId, partList: list };

    for (let i = 0; i < list.length; i++) {
      const p = list[i];
      dummy.position.set(p.pos[0], p.pos[1], p.pos[2]);
      dummy.quaternion.set(p.quat[0], p.quat[1], p.quat[2], p.quat[3]);
      dummy.scale.set(p.scale[0], p.scale[1], p.scale[2]);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);

      col.setRGB(p.color[0], p.color[1], p.color[2], THREE.SRGBColorSpace);
      mesh.setColorAt(i, col);

      explodeRot[i * 4 + 0] = p.explode[0];
      explodeRot[i * 4 + 1] = p.explode[1];
      explodeRot[i * 4 + 2] = p.explode[2];
      explodeRot[i * 4 + 3] = p.rotCh;

      matParams[i * 4 + 0] = p.metalness;
      matParams[i * 4 + 1] = p.roughness;
      matParams[i * 4 + 2] = p.emissive;
      matParams[i * 4 + 3] = p.thermalFlag;

      subCut[i * 2 + 0] = p.subId;
      subCut[i * 2 + 1] = p.cutFlag;
    }

    baseGeo.setAttribute('aExplodeRot', new THREE.InstancedBufferAttribute(explodeRot, 4));
    baseGeo.setAttribute('aMatParams', new THREE.InstancedBufferAttribute(matParams, 4));
    baseGeo.setAttribute('aSubCut', new THREE.InstancedBufferAttribute(subCut, 2));

    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;

    group.add(mesh);
    instancedMeshes.push(mesh);
  }

  // Track CPU kinematic parts (live positions cached for instant ray-picking & selection tracking!)
  const kinMeshIds = new Set();
  const kinLivePos = new Map(); // partIdx -> [x, y, z]
  function cacheKin(partIdx, x, y, z) {
    let arr = kinLivePos.get(partIdx);
    if (!arr) { arr = [x, y, z]; kinLivePos.set(partIdx, arr); }
    else { arr[0] = x; arr[1] = y; arr[2] = z; }
  }
  for (const cyl of cylinders) {
    kinMeshIds.add(partLookup[cyl.pistonIdx].meshIdx);
    kinMeshIds.add(partLookup[cyl.pinIdx].meshIdx);
    kinMeshIds.add(partLookup[cyl.rodIdx].meshIdx);
    kinMeshIds.add(partLookup[cyl.flashIdx].meshIdx);
    for (const ri of cyl.ringIdxs) kinMeshIds.add(partLookup[ri].meshIdx);
    for (const v of cyl.valves) {
      kinMeshIds.add(partLookup[v.idx].meshIdx);
      kinMeshIds.add(partLookup[v.springIdx].meshIdx);
    }
  }

  // Precompute real local center offset & bounding radius for housing arcs (geoId === 14) so picking hits the shell, not the pivot!
  const pickRadii = new Float32Array(parts.length);
  const pickLocalOff = new Float32Array(parts.length * 3); // world offset from p.pos for geoId 14
  const _offQ = new THREE.Quaternion();
  const _offV = new THREE.Vector3();
  for (let i = 0; i < parts.length; i++) {
    const p = parts[i];
    if (p.geoId === 14) {
      _offQ.fromArray(p.quat);
      _offV.set(0, 0.95 * p.scale[1], 0).applyQuaternion(_offQ);
      pickLocalOff[i * 3 + 0] = _offV.x;
      pickLocalOff[i * 3 + 1] = _offV.y;
      pickLocalOff[i * 3 + 2] = _offV.z;
      pickRadii[i] = Math.max(0.14, Math.max(p.scale[0] * 0.52, p.scale[1] * 0.16));
    } else if (p.geoId === 11) {
      pickRadii[i] = Math.max(0.06, Math.max(p.scale[1], p.scale[2]) * 0.54);
    } else if (p.geoId === 15) {
      pickRadii[i] = Math.max(0.04, Math.max(p.scale[0], p.scale[1], p.scale[2]) * 0.35);
    } else {
      pickRadii[i] = Math.max(0.06, Math.max(p.scale[0], p.scale[1], p.scale[2]) * 0.56);
    }
  }

  const _m = new THREE.Matrix4();
  const _p = new THREE.Vector3();
  const _q = new THREE.Quaternion();
  const _q2 = new THREE.Quaternion();
  const _s = new THREE.Vector3();
  const _xAxis = new THREE.Vector3(1, 0, 0);
  const _zAxis = new THREE.Vector3(0, 0, 1);

  // Selected gear ratios for the 7-Speed DCT (N = 0, Gears 1..7)
  const DCT_RATIOS = [0.0, 0.30, 0.44, 0.60, 0.78, 0.96, 1.18, 1.42];

  // Live point light inside the W16 combustion valley & glowing quad-turbos
  const fireLight = new THREE.PointLight(0xff6b1a, 0.0, 12, 1.8);
  fireLight.position.set(-0.4, 2.2, 1.6);
  group.add(fireLight);

  function updateKinematics(crankAngle, rpm, gearNum, explode) {
    const heat = Math.max(0, Math.min(1, (rpm - 1400) / 7400));
    sharedUniforms.uHeat.value = heat;
    sharedUniforms.uExplode.value = explode;

    // 1. Smooth incremental integration of all 22 GPU Rotating Axles (ZERO angular snap on gear shift / Neutral!)
    const dCrank = prevCrankAngle === null ? 0 : (crankAngle - prevCrankAngle);
    prevCrankAngle = crankAngle;

    const gearRatio = DCT_RATIOS[gearNum] || 0;
    const oddEngaged = (gearNum > 0 && gearNum % 2 === 1);
    const evenEngaged = (gearNum > 0 && gearNum % 2 === 0);

    for (let i = 1; i < 22; i++) {
      const r = rotAxles[i];
      let targetMult = r.ratio;
      if (r.role === 'dct_in_odd') targetMult = oddEngaged ? 1.0 : (gearNum === 0 ? 0.0 : 0.25);
      else if (r.role === 'dct_in_even') targetMult = evenEngaged ? 1.0 : (gearNum === 0 ? 0.0 : 0.25);
      else if (r.role === 'dct_cnt_up') targetMult = gearNum === 0 ? 0.0 : -gearRatio * 0.78;
      else if (r.role === 'dct_cnt_dn') targetMult = gearNum === 0 ? 0.0 : -gearRatio * 0.78;
      else if (r.role === 'dct_out') targetMult = gearNum === 0 ? 0.0 : gearRatio;
      else if (r.role === 'dct_diff') targetMult = gearNum === 0 ? 0.0 : gearRatio * 0.42;

      if (i >= 14) {
        dctVel[i] += (targetMult - dctVel[i]) * 0.14;
        axleAngles[i] += dCrank * dctVel[i];
      } else {
        axleAngles[i] = crankAngle * targetMult;
      }
      axleVecs[i].z = axleAngles[i];
    }

    // 2. Exact Slider-Crank Kinematics & 4-Stroke Otto-Cycle Valvetrain for ALL 16 Cylinders!
    let flashEnergySum = 0;
    const cycleMod = 4 * Math.PI; // 720 degrees = full 4-stroke cycle

    for (let c = 0; c < 16; c++) {
      const cyl = cylinders[c];
      const alpha = cyl.alpha;
      const ca = Math.cos(alpha), sa = Math.sin(alpha);
      const exP = explode * 1.2;
      const exR = explode * 0.4;

      // Exact crankpin world position (pinY, pinZ)
      const pinAng = crankAngle + cyl.crankPhase;
      const pinY = CRANK_R * Math.cos(pinAng);
      const pinZ = CRANK_R * Math.sin(pinAng);

      // Relative angle along cylinder axis
      const gamma = pinAng - alpha;
      const uPin = CRANK_R * Math.cos(gamma);
      const vPin = CRANK_R * Math.sin(gamma);
      const sPiston = uPin + Math.sqrt(Math.max(0.01, ROD_LEN * ROD_LEN - vPin * vPin));

      const wristY = sPiston * ca;
      const wristZ = sPiston * sa;

      // Piston + 3 compression rings + DLC wrist pin
      _q.setFromAxisAngle(_xAxis, alpha);
      const lkP = partLookup[cyl.pistonIdx];
      const pxW = cyl.x, pyW = wristY + ca * exP, pzW = wristZ + sa * exP;
      _p.set(pxW, pyW, pzW);
      _m.compose(_p, _q, _s.set(0.78, 0.78, 0.78));
      instancedMeshes[lkP.meshIdx].setMatrixAt(lkP.instIdx, _m);
      cacheKin(cyl.pistonIdx, pxW, pyW, pzW);

      // Rings matched cleanly to machined piston grooves (crown at +0.405, grooves at +0.312, +0.198, +0.082)
      const ringOffsets = [0.312, 0.198, 0.082];
      _q2.setFromAxisAngle(_zAxis, Math.PI * 0.5).premultiply(_q);
      for (let r = 0; r < 3; r++) {
        const sRing = sPiston + ringOffsets[r];
        const lkR = partLookup[cyl.ringIdxs[r]];
        const rx = cyl.x, ry = sRing * ca + ca * exP, rz = sRing * sa + sa * exP;
        _p.set(rx, ry, rz);
        _m.compose(_p, _q2, _s.set(0.20, 0.79, 0.79));
        instancedMeshes[lkR.meshIdx].setMatrixAt(lkR.instIdx, _m);
        cacheKin(cyl.ringIdxs[r], rx, ry, rz);
      }
      const lkPin = partLookup[cyl.pinIdx];
      _p.set(pxW, pyW, pzW);
      _m.compose(_p, _q2, _s.set(0.18, 0.72, 0.18));
      instancedMeshes[lkPin.meshIdx].setMatrixAt(lkPin.instIdx, _m);
      cacheKin(cyl.pinIdx, pxW, pyW, pzW);

      // Articulated H-Beam Connecting Rod: big-end locked on crankpin, small-end locked on wrist pin!
      const dy = wristY - pinY;
      const dz = wristZ - pinZ;
      const rodAng = Math.atan2(dz, dy);
      _q.setFromAxisAngle(_xAxis, rodAng);
      const lkRod = partLookup[cyl.rodIdx];
      const rBaseY = pinY + ca * exR, rBaseZ = pinZ + sa * exR;
      _p.set(cyl.x, rBaseY, rBaseZ);
      _m.compose(_p, _q, _s.set(0.88, ROD_LEN, 0.88));
      instancedMeshes[lkRod.meshIdx].setMatrixAt(lkRod.instIdx, _m);
      cacheKin(cyl.rodIdx, cyl.x, rBaseY + dy * 0.5, rBaseZ + dz * 0.5);

      // Exact 4-Stroke Otto Cycle Phase [0..4PI] — FIXED sign so crankAngle === cyl.firePhase -> TDC + Spark Ignition (otto === 2*PI)!
      // 0..PI = Intake stroke (piston descending, intake valves open)
      // PI..2PI = Compression stroke (both valves closed)
      // 2PI..3PI = Power stroke (SPARK IGNITION FLASH at 2PI!)
      // 3PI..4PI = Exhaust stroke (piston rising, exhaust valves open)
      const otto = ((crankAngle - cyl.firePhase + 2 * Math.PI) % cycleMod + cycleMod) % cycleMod;

      // Intake & Exhaust cam lift curves (max lift 0.18 from baseS=2.58 -> clears TDC piston crown 2.435!)
      const intakeLift = (otto < Math.PI) ? Math.pow(Math.sin(otto), 2) * 0.18 : 0.0;
      const exhaustLift = (otto > 3 * Math.PI) ? Math.pow(Math.sin(otto - 3 * Math.PI), 2) * 0.18 : 0.0;

      // Update 4 Poppet Valves + 4 Compressing Helical Springs!
      _q.setFromAxisAngle(_xAxis, alpha);
      for (let v = 0; v < 4; v++) {
        const vv = cyl.valves[v];
        const lift = vv.isExhaust ? exhaustLift : intakeLift;
        const sVal = vv.baseS - lift;
        const exV = explode * 2.2;
        const vx = cyl.x + vv.dx;
        const vy = sVal * ca - vv.dt * sa + ca * exV;
        const vz = sVal * sa + vv.dt * ca + sa * exV;
        const lkV = partLookup[vv.idx];
        _p.set(vx, vy, vz);
        _m.compose(_p, _q, _s.set(0.25, 0.85, 0.25));
        instancedMeshes[lkV.meshIdx].setMatrixAt(lkV.instIdx, _m);
        cacheKin(vv.idx, vx, vy, vz);

        // Helical coil spring compresses dynamically as valve opens!
        const springH = 0.42 - lift * 0.65;
        const sSpr = 3.08 - lift * 0.35;
        const exS = explode * 2.35;
        const sxW = cyl.x + vv.dx;
        const syW = sSpr * ca - vv.dt * sa + ca * exS;
        const szW = sSpr * sa + vv.dt * ca + sa * exS;
        const lkSp = partLookup[vv.springIdx];
        _p.set(sxW, syW, szW);
        _m.compose(_p, _q, _s.set(0.22, springH, 0.22));
        instancedMeshes[lkSp.meshIdx].setMatrixAt(lkSp.instIdx, _m);
        cacheKin(vv.springIdx, sxW, syW, szW);
      }

      // Spark-Ignition Combustion Plasma Flash inside the firing chamber!
      let flashScale = 0.0001;
      if (rpm > 50 && otto >= 2 * Math.PI && otto < 2 * Math.PI + 0.95) {
        const ft = (otto - 2 * Math.PI) / 0.95;
        const pulse = Math.sin(ft * Math.PI) * (1.0 - ft * 0.45);
        flashScale = 0.15 + pulse * 0.85;
        flashEnergySum += pulse;
      }
      const lkF = partLookup[cyl.flashIdx];
      const sFlash = 2.48;
      const exF = explode * 1.5;
      const fx = cyl.x, fy = sFlash * ca + ca * exF, fz = sFlash * sa + sa * exF;
      _p.set(fx, fy, fz);
      _m.compose(_p, _q, _s.set(0.58 * flashScale, 0.22 * flashScale, 0.58 * flashScale));
      instancedMeshes[lkF.meshIdx].setMatrixAt(lkF.instIdx, _m);
      cacheKin(cyl.flashIdx, fx, fy, fz);
    }

    fireLight.intensity = rpm > 50 ? (0.45 + flashEnergySum * 3.2 + heat * 4.8) : 0.0;

    for (const mId of kinMeshIds) {
      if (instancedMeshes[mId]) instancedMeshes[mId].instanceMatrix.needsUpdate = true;
    }
  }

  function getPartLivePos(partIdx, outVec) {
    const p = parts[partIdx];
    if (!p) return outVec.set(0, 0, 0);
    if (p.rotCh === -1) {
      const lp = kinLivePos.get(partIdx);
      if (lp) return outVec.set(lp[0], lp[1], lp[2]);
    }
    let px = p.pos[0] + pickLocalOff[partIdx * 3 + 0];
    let py = p.pos[1] + pickLocalOff[partIdx * 3 + 1];
    let pz = p.pos[2] + pickLocalOff[partIdx * 3 + 2];
    if (p.rotCh >= 1 && p.rotCh <= 21) {
      const ax = axleVecs[p.rotCh];
      const c = Math.cos(ax.z), s = Math.sin(ax.z);
      if (ax.w < 0.5) {
        const dy = py - ax.x, dz = pz - ax.y;
        py = ax.x + dy * c - dz * s;
        pz = ax.y + dy * s + dz * c;
      } else {
        const dx = px - ax.y, dy = py - ax.x;
        px = ax.y + dx * c - dy * s;
        py = ax.x + dx * s + dy * c;
      }
    }
    const ex = sharedUniforms.uExplode.value;
    if (ex > 0.0005 && p.rotCh >= 0) {
      px += p.explode[0] * ex;
      py += p.explode[1] * ex;
      pz += p.explode[2] * ex;
    }
    return outVec.set(px, py, pz);
  }

  // Ultra-fast (< 1.5 ms) analytical ray-sphere picker over all 50,000 parts respecting visibility, GPU rotation, cutaway & explode!
  function pickPart(ray, cutaway, explode) {
    const ox = ray.origin.x, oy = ray.origin.y, oz = ray.origin.z;
    const dx = ray.direction.x, dy = ray.direction.y, dz = ray.direction.z;
    const subVis = sharedUniforms.uSubVis.value;
    const cutAmt = Math.pow(Math.min(1, Math.max(0, cutaway)), 0.58);
    const cutZ = 3.25 + (-0.75 - 3.25) * cutAmt;
    const cutY = 3.25 + (-0.95 - 3.25) * cutAmt;
    const cutTop = 4.2 + (-0.30 - 4.2) * Math.min(1, cutaway * 1.45);
    const doCut = cutaway > 0.01;

    let bestT = Infinity;
    let bestPart = null;

    for (let i = 0; i < parts.length; i++) {
      const p = parts[i];
      if (subVis[p.subId] < 0.5) continue;

      let cx, cy, cz;
      let rotX = p.pos[0], rotY = p.pos[1], rotZ = p.pos[2];
      if (p.rotCh === -1) {
        const lp = kinLivePos.get(i);
        if (lp) { cx = lp[0]; cy = lp[1]; cz = lp[2]; }
        else { cx = rotX; cy = rotY; cz = rotZ; }
      } else {
        let px = rotX + pickLocalOff[i * 3 + 0];
        let py = rotY + pickLocalOff[i * 3 + 1];
        let pz = rotZ + pickLocalOff[i * 3 + 2];
        if (p.rotCh >= 1 && p.rotCh <= 21) {
          const ax = axleVecs[p.rotCh];
          const c = Math.cos(ax.z), s = Math.sin(ax.z);
          if (ax.w < 0.5) {
            const rdy = py - ax.x, rdz = pz - ax.y;
            py = ax.x + rdy * c - rdz * s;
            pz = ax.y + rdy * s + rdz * c;
          } else {
            const rdx = px - ax.y, rdy = py - ax.x;
            px = ax.y + rdx * c - rdy * s;
            py = ax.x + rdx * s + rdy * c;
          }
        }
        if (doCut && p.cutFlag > 0.5) {
          if (p.cutFlag > 1.5) {
            if (pz > 0.08 && py > cutTop) continue;
          } else {
            if (pz > cutZ && py > cutY) continue;
          }
        }
        cx = px + p.explode[0] * explode;
        cy = py + p.explode[1] * explode;
        cz = pz + p.explode[2] * explode;
      }

      const rx = cx - ox, ry = cy - oy, rz = cz - oz;
      const t = rx * dx + ry * dy + rz * dz;
      const rad = pickRadii[i];
      if (t < 0 || t - rad > bestT) continue;
      const d2 = (rx * rx + ry * ry + rz * rz) - t * t;
      if (d2 <= rad * rad) {
        const hitT = Math.max(0, t - Math.sqrt(rad * rad - d2));
        if (hitT < bestT) {
          bestT = hitT;
          bestPart = p;
        }
      }
    }
    return bestPart;
  }

  return {
    group,
    instancedMeshes,
    sharedUniforms,
    material,
    totalTriangles,
    axleVecs,
    updateKinematics,
    getPartLivePos,
    pickPart,
  };
}
