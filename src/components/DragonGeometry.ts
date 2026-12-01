import * as THREE from 'three';

// ─── Custom tapered body geometry using Lathe ───
export function buildBodyGeometry() {
  // Cross-section profile of dragon body (chest → tail base)
  // Y = length axis, X = radius
  const points: THREE.Vector2[] = [];
  const segments = 32;
  for (let i = 0; i <= segments; i++) {
    const t = i / segments;
    // Length-wise profile: narrow neck → wide chest → narrow waist → wider hips
    let r: number;
    if (t < 0.15) {
      r = 0.45 + t * 1.8;            // neck base
    } else if (t < 0.5) {
      r = 0.72 + Math.sin((t - 0.15) / 0.35 * Math.PI) * 0.36;  // chest
    } else if (t < 0.75) {
      r = 0.85 - (t - 0.5) * 0.7;    // waist
    } else {
      r = 0.65 + Math.sin((t - 0.75) / 0.25 * Math.PI) * 0.18;  // hips
    }
    points.push(new THREE.Vector2(r, t * 4.5 - 2.25));
  }
  const geo = new THREE.LatheGeometry(points, 32);
  geo.rotateX(Math.PI / 2);
  return geo;
}

// ─── Tube along a curve, for neck/tail with radius variation ───
export function buildTubeAlongCurve(
  curve: THREE.Curve<THREE.Vector3>,
  segmentsLength: number,
  radialSegments: number,
  radiusFn: (t: number) => number
) {
  const tube = new THREE.TubeGeometry(curve, segmentsLength, 1, radialSegments, false);

  // Modify positions to follow radiusFn
  const pos = tube.attributes.position as THREE.BufferAttribute;
  const normal = tube.attributes.normal as THREE.BufferAttribute;

  // Per ring of vertices, scale by radius
  const ringSize = radialSegments + 1;
  for (let s = 0; s <= segmentsLength; s++) {
    const t = s / segmentsLength;
    const r = radiusFn(t);
    for (let i = 0; i < ringSize; i++) {
      const idx = s * ringSize + i;
      // Get curve point at t
      const pt = curve.getPointAt(t);
      const px = pos.getX(idx);
      const py = pos.getY(idx);
      const pz = pos.getZ(idx);
      // Offset from center direction
      const ox = px - pt.x;
      const oy = py - pt.y;
      const oz = pz - pt.z;
      const len = Math.sqrt(ox*ox + oy*oy + oz*oz);
      if (len > 0.0001) {
        const scale = r / len;
        pos.setXYZ(idx, pt.x + ox * scale, pt.y + oy * scale, pt.z + oz * scale);
        normal.setXYZ(idx, ox / len, oy / len, oz / len);
      }
    }
  }
  pos.needsUpdate = true;
  normal.needsUpdate = true;
  tube.computeVertexNormals();
  return tube;
}

// ─── Skull geometry: elongated dragon head ───
export function buildSkullGeometry() {
  // Use a custom shape - lathe + tweak
  const points: THREE.Vector2[] = [];
  const segs = 24;
  for (let i = 0; i <= segs; i++) {
    const t = i / segs;
    let r: number;
    if (t < 0.15) {
      r = 0.04 + t * 0.8;       // snout tip
    } else if (t < 0.45) {
      r = 0.16 + Math.sin((t - 0.15) / 0.3 * Math.PI * 0.5) * 0.22; // snout
    } else if (t < 0.75) {
      r = 0.38 - (t - 0.45) * 0.05;  // skull
    } else {
      r = 0.36 - (t - 0.75) * 1.0;   // back of skull
    }
    points.push(new THREE.Vector2(r, t * 1.4 - 0.7));
  }
  const geo = new THREE.LatheGeometry(points, 28);
  // Flatten slightly on top/bottom for dragon look
  const pos = geo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    // y is length, flatten vertical (z) slightly, widen sides (x)
    pos.setXYZ(i, x * 1.1, y, z * 0.78);
  }
  pos.needsUpdate = true;
  geo.computeVertexNormals();
  geo.rotateZ(Math.PI / 2); // orient forward = +Z
  geo.rotateY(-Math.PI / 2);
  return geo;
}

// ─── Lower jaw geometry ───
export function buildJawGeometry() {
  const points: THREE.Vector2[] = [];
  const segs = 18;
  for (let i = 0; i <= segs; i++) {
    const t = i / segs;
    let r: number;
    if (t < 0.15) {
      r = 0.04 + t * 0.6;
    } else if (t < 0.6) {
      r = 0.14 + Math.sin((t - 0.15) / 0.45 * Math.PI * 0.5) * 0.18;
    } else {
      r = 0.32 - (t - 0.6) * 0.8;
    }
    points.push(new THREE.Vector2(r, t * 1.2 - 0.6));
  }
  const geo = new THREE.LatheGeometry(points, 20);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    pos.setXYZ(i, x * 0.95, y, z * 0.65);
  }
  pos.needsUpdate = true;
  geo.computeVertexNormals();
  geo.rotateZ(Math.PI / 2);
  geo.rotateY(-Math.PI / 2);
  return geo;
}

// ─── Wing membrane shape (anatomically more correct: 4 fingers) ───
export function buildWingMembraneShape() {
  const shape = new THREE.Shape();
  // Start at shoulder root
  shape.moveTo(0, 0);
  // Leading edge to first finger tip (top of wing)
  shape.bezierCurveTo(1.6, 0.6, 3.4, 0.7, 5.2, 0.15);
  // To wing tip (longest finger)
  shape.bezierCurveTo(6.8, -0.3, 7.6, -1.6, 7.8, -2.4);
  // Trailing edge : scalloped between fingers
  shape.bezierCurveTo(7.2, -3.2, 6.4, -3.6, 5.9, -3.1);
  shape.bezierCurveTo(5.6, -3.5, 5.2, -3.8, 4.6, -3.2);
  shape.bezierCurveTo(4.2, -3.6, 3.6, -3.8, 3.2, -3.2);
  shape.bezierCurveTo(2.7, -3.6, 2.0, -3.8, 1.6, -3.2);
  // Body trailing edge
  shape.bezierCurveTo(1.0, -3.0, 0.4, -2.4, 0, -1.2);
  shape.closePath();
  return shape;
}

// ─── Horn with curve ───
export function buildHornGeometry(length: number, baseRadius: number, curve = 0.3, segments = 12) {
  // Build along a curve
  const curvePts: THREE.Vector3[] = [];
  const ringPts = 12;
  for (let i = 0; i <= segments; i++) {
    const t = i / segments;
    curvePts.push(new THREE.Vector3(
      Math.sin(t * Math.PI * 0.6) * curve * length,
      0,
      t * length
    ));
  }
  const curveObj = new THREE.CatmullRomCurve3(curvePts);
  const tube = new THREE.TubeGeometry(curveObj, segments, baseRadius, ringPts, false);
  // Taper
  const pos = tube.attributes.position as THREE.BufferAttribute;
  const normal = tube.attributes.normal as THREE.BufferAttribute;
  const ringSize = ringPts + 1;
  for (let s = 0; s <= segments; s++) {
    const t = s / segments;
    const r = baseRadius * (1 - t * 0.95); // taper to point
    for (let i = 0; i < ringSize; i++) {
      const idx = s * ringSize + i;
      const pt = curveObj.getPointAt(t);
      const ox = pos.getX(idx) - pt.x;
      const oy = pos.getY(idx) - pt.y;
      const oz = pos.getZ(idx) - pt.z;
      const len = Math.sqrt(ox*ox + oy*oy + oz*oz);
      if (len > 0.0001) {
        const scale = r / len;
        pos.setXYZ(idx, pt.x + ox * scale, pt.y + oy * scale, pt.z + oz * scale);
        normal.setXYZ(idx, ox / len, oy / len, oz / len);
      }
    }
  }
  pos.needsUpdate = true;
  normal.needsUpdate = true;
  tube.computeVertexNormals();
  return tube;
}

// ─── Tooth geometry ───
export function buildToothGeometry(length: number, baseR: number) {
  const points: THREE.Vector2[] = [];
  const segs = 8;
  for (let i = 0; i <= segs; i++) {
    const t = i / segs;
    const r = baseR * (1 - Math.pow(t, 0.7));
    points.push(new THREE.Vector2(r, t * length));
  }
  const geo = new THREE.LatheGeometry(points, 10);
  return geo;
}

// ─── Curved claw ───
export function buildClawGeometry(length: number, baseR: number) {
  const points: THREE.Vector3[] = [];
  const segments = 10;
  for (let i = 0; i <= segments; i++) {
    const t = i / segments;
    points.push(new THREE.Vector3(
      Math.pow(t, 1.3) * length * 0.35,  // curve
      -t * length * 0.95,
      0
    ));
  }
  const curve = new THREE.CatmullRomCurve3(points);
  const tube = new THREE.TubeGeometry(curve, segments, baseR, 10, false);
  const pos = tube.attributes.position as THREE.BufferAttribute;
  const ringSize = 11;
  for (let s = 0; s <= segments; s++) {
    const t = s / segments;
    const r = baseR * (1 - Math.pow(t, 0.7));
    for (let i = 0; i < ringSize; i++) {
      const idx = s * ringSize + i;
      const pt = curve.getPointAt(t);
      const ox = pos.getX(idx) - pt.x;
      const oy = pos.getY(idx) - pt.y;
      const oz = pos.getZ(idx) - pt.z;
      const len = Math.sqrt(ox*ox + oy*oy + oz*oz);
      if (len > 0.0001) {
        const scale = r / len;
        pos.setXYZ(idx, pt.x + ox * scale, pt.y + oy * scale, pt.z + oz * scale);
      }
    }
  }
  pos.needsUpdate = true;
  tube.computeVertexNormals();
  return tube;
}
