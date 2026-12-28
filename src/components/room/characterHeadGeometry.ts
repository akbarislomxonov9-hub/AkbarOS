import * as THREE from 'three';

/**
 * Smoothly shapes a unit sphere point (nx, ny, nz) into a sleek, natural,
 * non-round masculine oval/angular head silhouette:
 * - narrower flatter temples & side cheeks (no basketball roundness)
 * - subtle cheekbone plane
 * - clean tapered angular jawline leading to a gently squared chin
 * - balanced cranium and refined back occiput
 */
export function sculptHeadPoint(nx: number, ny: number, nz: number, out: THREE.Vector3): THREE.Vector3 {
  const rx = 0.132; // narrower sleek width
  const ry = 0.168; // taller natural proportion
  const rz = 0.146; // balanced front-to-back depth

  let x = nx * rx;
  let y = ny * ry;
  let z = nz * rz;

  // Lower face jaw taper (ny < 0): narrows smoothly instead of ballooning like a sphere
  if (ny < 0) {
    const t = Math.min(1, -ny);
    // Keep slight jaw angle around t=0.45, then taper cleanly into a defined chin
    const jawWidthScale = 1 - 0.14 * Math.pow(t, 1.1) - 0.24 * Math.pow(Math.max(0, t - 0.3), 1.45);
    x *= jawWidthScale;

    // Slight frontward chin projection so profile isn't flat/round
    if (nz > 0) {
      const chinFactor = Math.exp(-Math.pow((ny + 0.78) / 0.28, 2)) * nz;
      z += 0.012 * chinFactor;
    }

    // Subtle cleaner flattening beneath the jaw (under-chin plane)
    if (ny < -0.78) {
      const under = (-ny - 0.78) / 0.22;
      y += under * 0.012;
    }

    // Tuck back of lower neck/jaw inward cleanly
    if (nz < 0) {
      z *= 1 - 0.18 * Math.pow(t, 1.2);
    }
  }

  // Upper cranium slight sleek temple taper
  if (ny > 0.15) {
    const u = (ny - 0.15) / 0.85;
    x *= 1 - 0.06 * Math.pow(u, 1.6);
  }

  // Subtle cheekbone definition (flat sleek side planes, never puffy)
  const cheekBand = Math.exp(-Math.pow((ny + 0.12) / 0.26, 2));
  const frontSide = Math.max(0, nz) * Math.abs(nx);
  x *= 1 + cheekBand * 0.028 * frontSide;

  // Subtle flatter sides above the ear so head reads crisp & structured
  const sideFlat = Math.pow(Math.abs(nx), 2.8) * Math.exp(-Math.pow(ny / 0.55, 2));
  x *= 1 - 0.07 * sideFlat;

  // Very subtle sculpted front face plane softening (keeps eyes/nose/mouth natural)
  if (nz > 0.35 && ny > -0.6 && ny < 0.55) {
    const planeMask = Math.pow((nz - 0.35) / 0.65, 1.5);
    z -= 0.006 * planeMask;
  }

  return out.set(x, y, z);
}

/**
 * Generates the smooth sculpted non-round head BufferGeometry with exact vertex normals.
 */
export function buildSculptedHeadGeometry(widthSegs = 44, heightSegs = 36): THREE.BufferGeometry {
  const geom = new THREE.SphereGeometry(1, widthSegs, heightSegs);
  const pos = geom.attributes.position as THREE.BufferAttribute;
  const v = new THREE.Vector3();

  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i).normalize();
    sculptHeadPoint(v.x, v.y, v.z, v);
    pos.setXYZ(i, v.x, v.y, v.z);
  }
  pos.needsUpdate = true;
  geom.computeVertexNormals();
  geom.computeBoundingSphere();
  return geom;
}

/**
 * Generates a planar-UV frontal shell that conforms EXACTLY to sculptHeadPoint()
 * offset outward along the surface normal by `offset` so the painted face texture
 * hugs the sculpted non-round face seamlessly with zero gap or Z-fighting.
 */
export function buildSculptedFaceShellGeometry(
  halfSpanX = 0.78,
  halfSpanY = 0.74,
  segs = 32,
  offset = 0.0022
): THREE.BufferGeometry {
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  const p = new THREE.Vector3();
  const px = new THREE.Vector3();
  const py = new THREE.Vector3();
  const t1 = new THREE.Vector3();
  const t2 = new THREE.Vector3();
  const n = new THREE.Vector3();
  const eps = 0.008;

  for (let iy = 0; iy <= segs; iy++) {
    const v = iy / segs;
    const ny = (v * 2 - 1) * halfSpanY;
    for (let ix = 0; ix <= segs; ix++) {
      const u = ix / segs;
      const nx = (u * 2 - 1) * halfSpanX;

      const rSq = nx * nx + ny * ny;
      let sx = nx;
      let sy = ny;
      if (rSq > 0.92) {
        const s = Math.sqrt(0.92 / rSq);
        sx *= s;
        sy *= s;
      }
      const sz = Math.sqrt(Math.max(0.02, 1 - sx * sx - sy * sy));

      sculptHeadPoint(sx, sy, sz, p);

      // Finite-difference normal so offset follows exact sculpted contour
      const sxx = sx + eps;
      const szx = Math.sqrt(Math.max(0.02, 1 - sxx * sxx - sy * sy));
      sculptHeadPoint(sxx, sy, szx, px);

      const syy = sy + eps;
      const szy = Math.sqrt(Math.max(0.02, 1 - sx * sx - syy * syy));
      sculptHeadPoint(sx, syy, szy, py);

      t1.subVectors(px, p);
      t2.subVectors(py, p);
      n.crossVectors(t1, t2).normalize();
      if (n.z < 0) n.negate();

      p.addScaledVector(n, offset);
      positions.push(p.x, p.y, p.z);
      uvs.push(u, v);
    }
  }

  const row = segs + 1;
  for (let iy = 0; iy < segs; iy++) {
    for (let ix = 0; ix < segs; ix++) {
      const a = iy * row + ix;
      const b = a + 1;
      const c = a + row;
      const d = c + 1;
      indices.push(a, b, d, a, d, c);
    }
  }

  const geom = new THREE.BufferGeometry();
  geom.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geom.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geom.setIndex(indices);
  geom.computeVertexNormals();
  geom.computeBoundingSphere();
  return geom;
}

// Reusable scratch vectors for zero-GC two-bone IK solving
const _toTarget = new THREE.Vector3();
const _dir = new THREE.Vector3();
const _bendAxis = new THREE.Vector3();
const _pole = new THREE.Vector3();
const _upperDir = new THREE.Vector3();
const _foreDir = new THREE.Vector3();
const _down = new THREE.Vector3(0, -1, 0);
const _upperQuat = new THREE.Quaternion();
const _invUpperQuat = new THREE.Quaternion();
const _localForeDir = new THREE.Vector3();
const _foreQuat = new THREE.Quaternion();

/**
 * Analytical 2-bone arm IK solver in torso local space.
 * Upper arm bone points along local -Y (length L1).
 * Forearm bone points along local -Y (length L2), pivoted at (0, -L1, 0).
 * Solves exact quaternions so the wrist/hand hits `target` precisely!
 */
export function solveTwoBoneArmIK(
  upperArm: THREE.Object3D,
  forearm: THREE.Object3D,
  shoulderLocal: THREE.Vector3,
  targetLocal: THREE.Vector3,
  poleHintLocal: THREE.Vector3,
  upperLen: number,
  foreLen: number,
  dampFactor = 1
): void {
  _toTarget.subVectors(targetLocal, shoulderLocal);
  const rawDist = _toTarget.length();
  const minDist = Math.abs(upperLen - foreLen) + 0.015;
  const maxDist = upperLen + foreLen - 0.008;
  const dist = THREE.MathUtils.clamp(rawDist, minDist, maxDist);

  if (rawDist < 1e-4) return;
  _dir.copy(_toTarget).divideScalar(rawDist);

  // Law of cosines for shoulder angle alpha
  const cosAlpha = THREE.MathUtils.clamp(
    (upperLen * upperLen + dist * dist - foreLen * foreLen) / (2 * upperLen * dist),
    -1,
    1
  );
  const sinAlpha = Math.sqrt(Math.max(0, 1 - cosAlpha * cosAlpha));

  // Project pole vector perpendicular to target direction
  _pole.copy(poleHintLocal).addScaledVector(_dir, -poleHintLocal.dot(_dir));
  if (_pole.lengthSq() < 1e-5) {
    _pole.set(0, -1, 0);
  } else {
    _pole.normalize();
  }

  // Exact elbow direction & position
  _upperDir.copy(_dir).multiplyScalar(cosAlpha).addScaledVector(_pole, sinAlpha).normalize();
  _bendAxis.copy(_upperDir).multiplyScalar(upperLen).add(shoulderLocal); // elbowLocal
  _foreDir.subVectors(targetLocal, _bendAxis).normalize();

  // Orient upper arm so local (0, -1, 0) points along _upperDir
  _upperQuat.setFromUnitVectors(_down, _upperDir);
  if (dampFactor >= 1) {
    upperArm.quaternion.copy(_upperQuat);
  } else {
    upperArm.quaternion.slerp(_upperQuat, dampFactor);
  }

  // Orient forearm in upperArm's local space so local (0, -1, 0) points along _foreDir
  _invUpperQuat.copy(upperArm.quaternion).invert();
  _localForeDir.copy(_foreDir).applyQuaternion(_invUpperQuat).normalize();
  _foreQuat.setFromUnitVectors(_down, _localForeDir);
  if (dampFactor >= 1) {
    forearm.quaternion.copy(_foreQuat);
  } else {
    forearm.quaternion.slerp(_foreQuat, dampFactor);
  }
}
