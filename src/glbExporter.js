import * as THREE from 'three';
import { SUBSYSTEMS } from './w16Assembly.js';

/**
 * Standards-compliant glTF 2.0 binary (.glb) exporter for all 50,000 parts
 * grouped cleanly into 12 named engineering assemblies using lightweight closed LOD prisms
 * so the 50,000-part file exports in ~1 second and opens effortlessly in Blender / any 3D viewer.
 */
function createBoxLod() {
  const g = new THREE.BoxGeometry(1, 1, 1);
  return {
    pos: g.attributes.position.array,
    norm: g.attributes.normal.array,
    idx: g.index.array,
  };
}
function createCylLod(seg = 6, alignX = false) {
  const g = new THREE.CylinderGeometry(0.5, 0.5, 1, seg, 1);
  if (alignX) g.rotateZ(Math.PI * 0.5);
  return {
    pos: g.attributes.position.array,
    norm: g.attributes.normal.array,
    idx: g.index.array,
  };
}

export function buildW16GlbBinary(parts, subVis, explode) {
  const boxLod = createBoxLod();
  const cylYLod = createCylLod(6, false);
  const cylXLod = createCylLod(6, true);
  const lodFor = (geoId) => {
    if (geoId === 2 || geoId === 6 || geoId === 11) return cylXLod;
    if (geoId === 0 || geoId === 3 || geoId === 5 || geoId === 10 || geoId === 13) return cylYLod;
    return boxLod;
  };

  const groups = Array.from({ length: 12 }, () => []);
  for (let i = 0; i < parts.length; i++) {
    const p = parts[i];
    if (subVis[p.subId] > 0.5) groups[p.subId].push(p);
  }

  const bufferViews = [];
  const accessors = [];
  const gltfMeshes = [];
  const gltfNodes = [];
  const binChunks = [];
  let byteOffset = 0;

  function pushBin(typedArr, target) {
    const pad = (4 - (byteOffset % 4)) % 4;
    if (pad > 0) {
      binChunks.push(new Uint8Array(pad));
      byteOffset += pad;
    }
    const bytes = new Uint8Array(typedArr.buffer, typedArr.byteOffset, typedArr.byteLength);
    const bvIdx = bufferViews.length;
    bufferViews.push({ buffer: 0, byteOffset, byteLength: bytes.byteLength, ...(target ? { target } : {}) });
    binChunks.push(bytes);
    byteOffset += bytes.byteLength;
    return bvIdx;
  }

  const _v = new THREE.Vector3();
  const _n = new THREE.Vector3();
  const _q = new THREE.Quaternion();

  for (let s = 0; s < 12; s++) {
    const grp = groups[s];
    if (grp.length === 0) continue;

    let totalVerts = 0, totalIdx = 0;
    for (let i = 0; i < grp.length; i++) {
      const m = lodFor(grp[i].geoId);
      totalVerts += m.pos.length / 3;
      totalIdx += m.idx.length;
    }

    const posOut = new Float32Array(totalVerts * 3);
    const normOut = new Float32Array(totalVerts * 3);
    const colOut = new Uint8Array(totalVerts * 4);
    const idxOut = new Uint32Array(totalIdx);

    let vOff = 0, iOff = 0;
    let minX = Infinity, minY = Infinity, minZ = Infinity;
    let maxX = -Infinity, maxY = -Infinity, maxZ = -Infinity;

    for (let i = 0; i < grp.length; i++) {
      const p = grp[i];
      const m = lodFor(p.geoId);
      const mVerts = m.pos.length / 3;
      _q.fromArray(p.quat);
      const sx = p.scale[0], sy = p.scale[1], sz = p.scale[2];
      const wx0 = p.pos[0] + p.explode[0] * explode;
      const wy0 = p.pos[1] + p.explode[1] * explode;
      const wz0 = p.pos[2] + p.explode[2] * explode;
      const r8 = Math.round(p.color[0] * 255);
      const g8 = Math.round(p.color[1] * 255);
      const b8 = Math.round(p.color[2] * 255);

      for (let v = 0; v < mVerts; v++) {
        _v.set(m.pos[v * 3] * sx, m.pos[v * 3 + 1] * sy, m.pos[v * 3 + 2] * sz).applyQuaternion(_q);
        const wx = _v.x + wx0, wy = _v.y + wy0, wz = _v.z + wz0;
        const vo3 = (vOff + v) * 3;
        posOut[vo3] = wx; posOut[vo3 + 1] = wy; posOut[vo3 + 2] = wz;
        if (wx < minX) minX = wx; if (wx > maxX) maxX = wx;
        if (wy < minY) minY = wy; if (wy > maxY) maxY = wy;
        if (wz < minZ) minZ = wz; if (wz > maxZ) maxZ = wz;

        _n.set(m.norm[v * 3] / (Math.abs(sx) || 1e-4), m.norm[v * 3 + 1] / (Math.abs(sy) || 1e-4), m.norm[v * 3 + 2] / (Math.abs(sz) || 1e-4)).applyQuaternion(_q).normalize();
        normOut[vo3] = _n.x; normOut[vo3 + 1] = _n.y; normOut[vo3 + 2] = _n.z;

        const vo4 = (vOff + v) * 4;
        colOut[vo4] = r8; colOut[vo4 + 1] = g8; colOut[vo4 + 2] = b8; colOut[vo4 + 3] = 255;
      }
      for (let k = 0; k < m.idx.length; k++) {
        idxOut[iOff + k] = m.idx[k] + vOff;
      }
      vOff += mVerts;
      iOff += m.idx.length;
    }

    const bvPos = pushBin(posOut, 34962);
    const bvNorm = pushBin(normOut, 34962);
    const bvCol = pushBin(colOut, 34962);
    const bvIdx = pushBin(idxOut, 34963);

    const accPos = accessors.length;
    accessors.push({ bufferView: bvPos, componentType: 5126, count: totalVerts, type: 'VEC3', min: [minX, minY, minZ], max: [maxX, maxY, maxZ] });
    const accNorm = accessors.length;
    accessors.push({ bufferView: bvNorm, componentType: 5126, count: totalVerts, type: 'VEC3' });
    const accCol = accessors.length;
    accessors.push({ bufferView: bvCol, componentType: 5121, normalized: true, count: totalVerts, type: 'VEC4' });
    const accIdx = accessors.length;
    accessors.push({ bufferView: bvIdx, componentType: 5125, count: totalIdx, type: 'SCALAR' });

    const meshIdx = gltfMeshes.length;
    gltfMeshes.push({
      name: SUBSYSTEMS[s].key,
      primitives: [{ attributes: { POSITION: accPos, NORMAL: accNorm, COLOR_0: accCol }, indices: accIdx, material: 0 }],
    });
    gltfNodes.push({ name: SUBSYSTEMS[s].name, mesh: meshIdx });
  }

  const binPad = (4 - (byteOffset % 4)) % 4;
  if (binPad > 0) { binChunks.push(new Uint8Array(binPad)); byteOffset += binPad; }

  const gltf = {
    asset: { version: '2.0', generator: 'HYPERION-W16 50K Parametric Exporter' },
    scene: 0,
    scenes: [{ name: 'HYPERION_W16_50K', nodes: gltfNodes.map((_, i) => i) }],
    nodes: gltfNodes,
    meshes: gltfMeshes,
    materials: [{ name: 'Motorsport_PBR_Alloy', pbrMetallicRoughness: { baseColorFactor: [1, 1, 1, 1], metallicFactor: 0.78, roughnessFactor: 0.28 } }],
    accessors,
    bufferViews,
    buffers: [{ byteLength: byteOffset }],
  };

  const jsonBytes = new TextEncoder().encode(JSON.stringify(gltf));
  const jsonPad = (4 - (jsonBytes.length % 4)) % 4;
  const jsonLen = jsonBytes.length + jsonPad;
  const totalLen = 12 + 8 + jsonLen + 8 + byteOffset;

  const out = new Uint8Array(totalLen);
  const dv = new DataView(out.buffer);
  dv.setUint32(0, 0x46546C67, true);
  dv.setUint32(4, 2, true);
  dv.setUint32(8, totalLen, true);
  dv.setUint32(12, jsonLen, true);
  dv.setUint32(16, 0x4E4F534A, true);
  out.set(jsonBytes, 20);
  for (let i = 0; i < jsonPad; i++) out[20 + jsonBytes.length + i] = 0x20;
  const binStart = 20 + jsonLen;
  dv.setUint32(binStart, byteOffset, true);
  dv.setUint32(binStart + 4, 0x004E4942, true);
  let cursor = binStart + 8;
  for (const ch of binChunks) { out.set(ch, cursor); cursor += ch.length; }
  return { out, totalLen, nodeCount: gltfNodes.length, meshCount: gltfMeshes.length };
}
