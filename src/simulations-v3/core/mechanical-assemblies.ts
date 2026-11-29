import * as THREE from "three";
import type { ApparatusComponent } from "./types";

/**
 * High-detail curved coaxial BNC signal/HV cable with knurled metallic bayonet connectors
 * and rubber strain-relief boots.
 */
export function createCoaxialCable(
  points: readonly [number, number, number][],
  radius = 0.03,
  jacketColor = 0x0f172a,
): THREE.Group {
  const group = new THREE.Group();
  if (points.length < 2) return group;
  const vecs = points.map(([x, y, z]) => new THREE.Vector3(x, y, z));
  const curve = new THREE.CatmullRomCurve3(vecs);
  const tubeGeo = new THREE.TubeGeometry(curve, 44, radius, 12, false);
  const jacketMat = new THREE.MeshStandardMaterial({
    color: jacketColor,
    roughness: 0.48,
    metalness: 0.22,
  });
  group.add(new THREE.Mesh(tubeGeo, jacketMat));

  const shellMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    roughness: 0.22,
    metalness: 0.9,
  });
  const bootMat = new THREE.MeshStandardMaterial({
    color: 0x334155,
    roughness: 0.72,
    metalness: 0.1,
  });
  const shellGeo = new THREE.CylinderGeometry(radius * 2.05, radius * 2.05, 0.14, 16);
  const ringGeo = new THREE.TorusGeometry(radius * 2.18, radius * 0.28, 8, 16);
  ringGeo.rotateX(Math.PI / 2);
  const bootGeo = new THREE.CylinderGeometry(radius * 1.45, radius * 1.85, 0.11, 14);

  for (const isEnd of [false, true]) {
    const pt = isEnd ? vecs[vecs.length - 1] : vecs[0];
    const tangent = curve.getTangent(isEnd ? 0.99 : 0.01).normalize();
    const connector = new THREE.Group();
    const shell = new THREE.Mesh(shellGeo, shellMat);
    const knurl = new THREE.Mesh(ringGeo, shellMat);
    knurl.position.y = 0.02;
    const boot = new THREE.Mesh(bootGeo, bootMat);
    boot.position.y = isEnd ? -0.11 : 0.11;
    connector.add(shell, knurl, boot);
    connector.position.copy(pt);
    connector.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), tangent);
    group.add(connector);
  }
  return group;
}

/**
 * Curved brass/stainless protractor scale arc with raised 3D degree tick marks.
 */
export function createGraduatedScaleArc(
  radius = 1.6,
  startDeg = -90,
  endDeg = 90,
  majorStepDeg = 10,
  minorStepDeg = 2,
): THREE.Group {
  const group = new THREE.Group();
  const spanRad = ((endDeg - startDeg) * Math.PI) / 180;
  const startRad = (startDeg * Math.PI) / 180;

  const arcGeo = new THREE.RingGeometry(radius - 0.09, radius + 0.09, 72, 1, startRad, spanRad);
  const arcMat = new THREE.MeshStandardMaterial({
    color: 0xd4a44c,
    roughness: 0.28,
    metalness: 0.84,
    side: THREE.DoubleSide,
  });
  const baseArc = new THREE.Mesh(arcGeo, arcMat);
  group.add(baseArc);

  const tickMat = new THREE.MeshBasicMaterial({ color: 0xf8fafc });
  const majorGeo = new THREE.BoxGeometry(0.085, 0.014, 0.016);
  const minorGeo = new THREE.BoxGeometry(0.048, 0.01, 0.012);

  const step = Math.max(1, minorStepDeg);
  for (let deg = startDeg; deg <= endDeg + 0.001; deg += step) {
    const isMajor = Math.abs(deg % majorStepDeg) < 0.01;
    const rad = (deg * Math.PI) / 180;
    const tick = new THREE.Mesh(isMajor ? majorGeo : minorGeo, tickMat);
    const rPos = radius + (isMajor ? 0.035 : 0.05);
    tick.position.set(Math.cos(rad) * rPos, Math.sin(rad) * rPos, 0.01);
    tick.rotation.z = rad;
    group.add(tick);
  }
  return group;
}

/**
 * Extruded aluminum optical/nuclear bench rail with engraved cm/mm graduations.
 */
export function createGraduatedLinearRail(
  length = 5.2,
  majorStepUnits = 0.5,
  minorStepUnits = 0.1,
): THREE.Group {
  const group = new THREE.Group();
  const railMat = new THREE.MeshStandardMaterial({
    color: 0x94a3b8,
    roughness: 0.3,
    metalness: 0.82,
  });
  const slotMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.65,
    metalness: 0.35,
  });
  const tickMat = new THREE.MeshBasicMaterial({ color: 0xf8fafc });

  const beam = new THREE.Mesh(new THREE.BoxGeometry(length, 0.14, 0.34), railMat);
  beam.position.y = 0.07;
  group.add(beam);

  const slot = new THREE.Mesh(new THREE.BoxGeometry(length - 0.08, 0.024, 0.08), slotMat);
  slot.position.set(0, 0.135, 0);
  group.add(slot);

  const majorGeo = new THREE.BoxGeometry(0.012, 0.008, 0.11);
  const minorGeo = new THREE.BoxGeometry(0.007, 0.006, 0.06);
  const half = length * 0.46;
  const count = Math.floor((half * 2) / Math.max(0.04, minorStepUnits));
  for (let i = 0; i <= count; i++) {
    const x = -half + i * minorStepUnits;
    const ratio = (x + half) / majorStepUnits;
    const isMajor = Math.abs(ratio - Math.round(ratio)) < 0.08;
    const tick = new THREE.Mesh(isMajor ? majorGeo : minorGeo, tickMat);
    tick.position.set(x, 0.142, 0.11);
    group.add(tick);
  }
  return group;
}

/**
 * Quartz / Borosilicate observation viewport window framed in a bolted brass/stainless ring.
 */
export function createViewPortWindow(
  radius = 0.55,
  thickness = 0.09,
  boltCount = 10,
  frameHex = 0xd4a44c,
): THREE.Group {
  const group = new THREE.Group();
  const frameMat = new THREE.MeshStandardMaterial({
    color: frameHex,
    roughness: 0.26,
    metalness: 0.86,
  });
  const gasketMat = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    roughness: 0.85,
    metalness: 0.05,
  });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0xe0f2fe,
    transparent: true,
    opacity: 0.3,
    roughness: 0.06,
    metalness: 0.02,
    depthWrite: false,
  });
  const boltMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    roughness: 0.25,
    metalness: 0.9,
  });

  const ringShape = new THREE.Shape();
  ringShape.absarc(0, 0, radius * 1.18, 0, Math.PI * 2, false);
  const hole = new THREE.Path();
  hole.absarc(0, 0, radius * 0.88, 0, Math.PI * 2, true);
  ringShape.holes.push(hole);
  const bezelGeo = new THREE.ExtrudeGeometry(ringShape, {
    depth: thickness,
    bevelEnabled: true,
    bevelSegments: 2,
    steps: 1,
    bevelSize: 0.01,
    bevelThickness: 0.01,
    curveSegments: 32,
  });
  bezelGeo.center();
  group.add(new THREE.Mesh(bezelGeo, frameMat));

  const gasket = new THREE.Mesh(new THREE.TorusGeometry(radius * 0.91, 0.018, 10, 36), gasketMat);
  gasket.position.z = thickness * 0.42;
  group.add(gasket);

  const paneGeo = new THREE.CylinderGeometry(radius * 0.89, radius * 0.89, thickness * 0.45, 32);
  paneGeo.rotateX(Math.PI / 2);
  group.add(new THREE.Mesh(paneGeo, glassMat));

  const boltGeo = new THREE.CylinderGeometry(0.024, 0.024, thickness + 0.04, 6);
  boltGeo.rotateX(Math.PI / 2);
  const pitchR = radius * 1.04;
  for (let i = 0; i < boltCount; i++) {
    const a = (i / boltCount) * Math.PI * 2;
    const bolt = new THREE.Mesh(boltGeo, boltMat);
    bolt.position.set(Math.cos(a) * pitchR, Math.sin(a) * pitchR, 0);
    group.add(bolt);
  }
  return group;
}

/**
 * Interlocking V-joint stacked lead brick shield castle with cutaway support.
 */
export function createLeadShieldCastle(
  innerRadius = 0.48,
  height = 1.5,
  ringCount = 5,
  cutawayArc = false,
): THREE.Group {
  const group = new THREE.Group();
  const leadMat = new THREE.MeshStandardMaterial({
    color: 0x475569,
    roughness: 0.64,
    metalness: 0.58,
    side: THREE.DoubleSide,
  });
  const seamMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.72,
    metalness: 0.45,
  });
  const ringH = height / Math.max(1, ringCount);
  const outerR = innerRadius + 0.24;
  const arcLen = cutawayArc ? Math.PI * 1.35 : Math.PI * 2;
  const startAng = cutawayArc ? Math.PI * 0.32 : 0;

  for (let i = 0; i < ringCount; i++) {
    const y = i * ringH + ringH / 2;
    const cyl = new THREE.Mesh(
      new THREE.CylinderGeometry(outerR, outerR, ringH * 0.94, 28, 1, false, startAng, arcLen),
      leadMat,
    );
    cyl.position.y = y;
    group.add(cyl);

    const vSeam = new THREE.Mesh(
      new THREE.TorusGeometry(outerR + 0.006, 0.012, 8, 32, arcLen),
      seamMat,
    );
    vSeam.rotation.x = Math.PI / 2;
    vSeam.rotation.z = startAng;
    vSeam.position.y = i * ringH;
    group.add(vSeam);
  }
  return group;
}

/**
 * Precision-bored lead collimator barrel with brass aperture insert and warning collar.
 */
export function createCollimatorBarrel(
  length = 1.2,
  outerRadius = 0.4,
  boreRadius = 0.065,
): THREE.Group {
  const group = new THREE.Group();
  const leadMat = new THREE.MeshStandardMaterial({
    color: 0x475569,
    roughness: 0.62,
    metalness: 0.58,
  });
  const brassMat = new THREE.MeshStandardMaterial({
    color: 0xd4a44c,
    roughness: 0.28,
    metalness: 0.85,
  });
  const bodyGeo = new THREE.CylinderGeometry(outerRadius, outerRadius, length, 28);
  bodyGeo.rotateZ(Math.PI / 2);
  group.add(new THREE.Mesh(bodyGeo, leadMat));

  for (const xFrac of [-0.32, 0, 0.32]) {
    const fin = new THREE.Mesh(
      new THREE.TorusGeometry(outerRadius + 0.022, 0.018, 10, 28),
      brassMat,
    );
    fin.rotation.y = Math.PI / 2;
    fin.position.x = length * xFrac;
    group.add(fin);
  }

  const snoutGeo = new THREE.CylinderGeometry(boreRadius * 1.9, boreRadius * 2.3, 0.24, 24);
  snoutGeo.rotateZ(Math.PI / 2);
  const snout = new THREE.Mesh(snoutGeo, brassMat);
  snout.position.x = length / 2 + 0.11;
  group.add(snout);

  const bore = new THREE.Mesh(
    new THREE.CircleGeometry(boreRadius, 20),
    new THREE.MeshBasicMaterial({ color: 0x020617 }),
  );
  bore.rotation.y = Math.PI / 2;
  bore.position.x = length / 2 + 0.232;
  group.add(bore);

  return group;
}

export interface HandwheelActuatorHandle {
  readonly group: THREE.Group;
  setNormalized(t: number): void;
}

/**
 * Mechanical spoked handwheel + lead-screw actuator that rotates smoothly as parameters change.
 */
export function createHandwheelActuator(
  wheelRadius = 0.26,
  spokeCount = 4,
): HandwheelActuatorHandle {
  const group = new THREE.Group();
  const wheelGroup = new THREE.Group();
  const brassMat = new THREE.MeshStandardMaterial({
    color: 0xd4a44c,
    roughness: 0.28,
    metalness: 0.85,
  });
  const steelMat = new THREE.MeshStandardMaterial({
    color: 0xcbd5e1,
    roughness: 0.24,
    metalness: 0.88,
  });

  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.38, 16), steelMat);
  shaft.rotation.x = Math.PI / 2;
  shaft.position.z = -0.18;
  group.add(shaft);

  const rim = new THREE.Mesh(new THREE.TorusGeometry(wheelRadius, 0.028, 12, 32), brassMat);
  wheelGroup.add(rim);

  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 0.07, 16), steelMat);
  hub.rotation.x = Math.PI / 2;
  wheelGroup.add(hub);

  for (let i = 0; i < spokeCount; i++) {
    const a = (i / spokeCount) * Math.PI * 2;
    const spoke = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, wheelRadius * 1.9, 10), steelMat);
    spoke.rotation.z = a;
    wheelGroup.add(spoke);
  }

  const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.12, 12), brassMat);
  grip.rotation.x = Math.PI / 2;
  grip.position.set(wheelRadius * 0.86, 0, 0.06);
  wheelGroup.add(grip);

  group.add(wheelGroup);
  return {
    group,
    setNormalized(t: number) {
      const clamped = Math.max(0, Math.min(1, Number.isFinite(t) ? t : 0));
      wheelGroup.rotation.z = clamped * Math.PI * 4;
    },
  };
}

export interface ControlRodDriveHandle {
  readonly group: THREE.Group;
  setInsertionFraction(fraction: number): void;
}

/**
 * Reactor / absorber Control Rod Drive Mechanism (CRDM) with finned magnetic jack housing
 * and translating absorber cluster spider.
 */
export function createControlRodDrive(
  strokeLength = 1.4,
  rodCount = 5,
): ControlRodDriveHandle {
  const group = new THREE.Group();
  const housingMat = new THREE.MeshStandardMaterial({
    color: 0x64748b,
    roughness: 0.34,
    metalness: 0.8,
  });
  const absorberMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.42,
    metalness: 0.72,
  });
  const spiderGroup = new THREE.Group();

  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, strokeLength * 1.05, 18), housingMat);
  mast.position.y = strokeLength * 0.85;
  group.add(mast);

  const spiderHub = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.06, 18), housingMat);
  spiderGroup.add(spiderHub);

  for (let i = 0; i < rodCount; i++) {
    const r = i === 0 ? 0 : 0.19;
    const a = (i / Math.max(1, rodCount - 1)) * Math.PI * 2;
    const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, strokeLength, 12), absorberMat);
    rod.position.set(Math.cos(a) * r, -strokeLength / 2, Math.sin(a) * r);
    spiderGroup.add(rod);
  }
  group.add(spiderGroup);

  return {
    group,
    setInsertionFraction(fraction: number) {
      const f = Math.max(0, Math.min(1, Number.isFinite(fraction) ? fraction : 0));
      spiderGroup.position.y = strokeLength * (1 - f);
    },
  };
}

export interface ExplodedRigController {
  setExploded(amount: number): void;
  getAmount(): number;
}

/**
 * Automates smooth Exploded View separation (`0 -> 1`) across named `partGroups`
 * and renders dashed 3D assembly guide lines connecting base -> exploded positions.
 */
export function createExplodedRigController(
  root: THREE.Group,
  partGroups: Readonly<Record<string, THREE.Object3D | undefined>>,
  components: readonly ApparatusComponent[],
): ExplodedRigController {
  const entries: {
    id: string;
    obj: THREE.Object3D;
    basePos: THREE.Vector3;
    offset: THREE.Vector3;
    anchorBase: THREE.Vector3;
  }[] = [];

  for (const comp of components) {
    const obj = partGroups[comp.id];
    const off = comp.explodedOffset;
    if (!obj || !off || (off[0] === 0 && off[1] === 0 && off[2] === 0)) continue;
    entries.push({
      id: comp.id,
      obj,
      basePos: obj.position.clone(),
      offset: new THREE.Vector3(off[0], off[1], off[2]),
      anchorBase: comp.anchor3D
        ? new THREE.Vector3(comp.anchor3D[0], comp.anchor3D[1], comp.anchor3D[2])
        : obj.position.clone(),
    });
  }

  const linePositions = new Float32Array(Math.max(2, entries.length * 6));
  const lineGeo = new THREE.BufferGeometry();
  lineGeo.setAttribute("position", new THREE.BufferAttribute(linePositions, 3));
  const lineMat = new THREE.LineDashedMaterial({
    color: 0x38bdf8,
    dashSize: 0.14,
    gapSize: 0.09,
    transparent: true,
    opacity: 0.78,
  });
  const guideLines = new THREE.LineSegments(lineGeo, lineMat);
  guideLines.visible = false;
  guideLines.frustumCulled = false;
  root.add(guideLines);

  let currentAmount = 0;

  return {
    setExploded(amount: number) {
      currentAmount = Math.max(0, Math.min(1, Number.isFinite(amount) ? amount : 0));
      if (entries.length === 0) return;

      const posAttr = lineGeo.getAttribute("position") as THREE.BufferAttribute;
      entries.forEach((item, idx) => {
        item.obj.position.set(
          item.basePos.x + item.offset.x * currentAmount,
          item.basePos.y + item.offset.y * currentAmount,
          item.basePos.z + item.offset.z * currentAmount,
        );
        const ax = item.anchorBase.x;
        const ay = item.anchorBase.y;
        const az = item.anchorBase.z;
        posAttr.setXYZ(idx * 2, ax, ay, az);
        posAttr.setXYZ(
          idx * 2 + 1,
          ax + item.offset.x * currentAmount,
          ay + item.offset.y * currentAmount,
          az + item.offset.z * currentAmount,
        );
      });
      posAttr.needsUpdate = true;
      guideLines.visible = currentAmount > 0.02;
      if (guideLines.visible) {
        guideLines.computeLineDistances();
      }
    },
    getAmount() {
      return currentAmount;
    },
  };
}
