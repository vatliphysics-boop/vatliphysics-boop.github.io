/**
 * Modular 3D PBR hardware sub-assemblies for the Geiger–Müller counter apparatus:
 * Optical bench rail, sealed sample holder, internal GM tube sub-assemblies (protective mesh cap,
 * thin mica end-window, cylindrical cathode shell, central tungsten anode wire + Townsend cones),
 * coaxial BNC connectors, and shielded BNC cable.
 */

import * as THREE from "three";
import {
  createCoaxialCable,
  createGraduatedLinearRail,
  createOpticalBench,
} from "../../core/hardware-primitives";

export function addHitBox(
  group: THREE.Group,
  size: [number, number, number],
  center: [number, number, number] = [0, 0, 0],
) {
  const hitMesh = new THREE.Mesh(
    new THREE.BoxGeometry(size[0], size[1], size[2]),
    new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0,
      depthWrite: false,
    }),
  );
  hitMesh.position.set(center[0], center[1], center[2]);
  hitMesh.userData.isHitVolume = true;
  group.add(hitMesh);
}

export function stdMat(color: number, metalness = 0.5, roughness = 0.35, side?: THREE.Side) {
  return new THREE.MeshStandardMaterial({
    color,
    metalness,
    roughness,
    ...(side ? { side } : {}),
  });
}

export function addPos<T extends THREE.Object3D>(
  group: THREE.Object3D,
  obj: T,
  x: number,
  y: number,
  z: number,
): T {
  obj.position.set(x, y, z);
  group.add(obj);
  return obj;
}

export function buildOpticalBenchBase(): THREE.Group {
  const g = new THREE.Group();
  g.add(createOpticalBench(15.6, 6.6, -1.4));
  const rail = createGraduatedLinearRail(6.8, 0.5, 0.1);
  rail.position.set(-4.15, -1.4, 0);
  g.add(rail);
  return g;
}

export function buildSampleHolder(): THREE.Group {
  const g = new THREE.Group();
  g.position.set(-6.25, 0, 0);
  const standMat = stdMat(0x475569, 0.78, 0.28);
  const brassMat = stdMat(0xd4a44c, 0.84, 0.24);

  addPos(g, new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.34, 1.25), standMat), 0, -1.08, 0);
  const screw = addPos(
    g,
    new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.26, 16), brassMat),
    0,
    -1.08,
    0.72,
  );
  screw.rotation.x = Math.PI / 2;
  addPos(g, new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 1.38, 20), standMat), 0, -0.26, 0);
  addPos(g, new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.78, 0.84), brassMat), 0, 0.38, 0);

  const disc = addPos(
    g,
    new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.18, 28), stdMat(0xfacc15, 0.25, 0.38)),
    0.31,
    0.38,
    0,
  );
  disc.rotation.z = Math.PI / 2;

  const activeCore = addPos(
    g,
    new THREE.Mesh(
      new THREE.CylinderGeometry(0.13, 0.13, 0.06, 20),
      new THREE.MeshStandardMaterial({
        color: 0xef4444,
        emissive: 0x7f1d1d,
        emissiveIntensity: 0.5,
        roughness: 0.28,
      }),
    ),
    0.39,
    0.38,
    0,
  );
  activeCore.rotation.z = Math.PI / 2;
  addHitBox(g, [1.4, 2.3, 1.5], [0.05, -0.2, 0]);
  return g;
}

export interface BuiltGmTubeAssembly {
  readonly group: THREE.Group;
  readonly ionizationGlow: THREE.Mesh;
  readonly avalancheCones: THREE.Group;
  readonly upperCathodeCover: THREE.Mesh;
  readonly protectiveMeshCap: THREE.Group;
  readonly micaEndWindow: THREE.Group;
  readonly cathodeShellGroup: THREE.Group;
  readonly tungstenAnodeGroup: THREE.Group;
}

export function buildGmTube(): BuiltGmTubeAssembly {
  const g = new THREE.Group();
  g.position.set(-3.05, 0.38, 0);

  const cathodeMat = stdMat(0x1e293b, 0.86, 0.24, THREE.DoubleSide);
  const mountMat = stdMat(0x64748b, 0.76, 0.3);
  const brassMat = stdMat(0xd4a44c, 0.85, 0.24);
  const anodeMat = new THREE.MeshStandardMaterial({
    color: 0xf97316,
    emissive: 0x9a3412,
    emissiveIntensity: 0.42,
    metalness: 0.82,
    roughness: 0.18,
  });

  const cradleRing = addPos(g, new THREE.Mesh(new THREE.TorusGeometry(0.6, 0.058, 12, 32), mountMat), -0.15, 0, 0);
  cradleRing.rotation.y = Math.PI / 2;
  addPos(g, new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 1.08, 18), mountMat), -0.15, -1.02, 0);
  addPos(g, new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.3, 1.22), mountMat), -0.15, -1.46, 0);

  // Sub-part A: Protective Mesh Cap
  const protectiveMeshCap = new THREE.Group();
  protectiveMeshCap.position.set(-1.66, 0, 0);
  const capRing = new THREE.Mesh(new THREE.TorusGeometry(0.575, 0.052, 12, 32), brassMat);
  capRing.rotation.y = Math.PI / 2;
  protectiveMeshCap.add(capRing);
  const wireBarGeo = new THREE.CylinderGeometry(0.014, 0.014, 1.06, 8);
  for (const offset of [-0.3, -0.15, 0, 0.15, 0.3]) {
    const vBar = new THREE.Mesh(wireBarGeo, brassMat);
    vBar.position.set(-0.02, 0, offset);
    protectiveMeshCap.add(vBar);
    const hBar = new THREE.Mesh(wireBarGeo, brassMat);
    hBar.rotation.x = Math.PI / 2;
    hBar.position.set(-0.02, offset, 0);
    protectiveMeshCap.add(hBar);
  }
  g.add(protectiveMeshCap);

  // Sub-part B: Thin Mica End-Window
  const micaEndWindow = new THREE.Group();
  micaEndWindow.position.set(-1.53, 0, 0);
  const bezel = new THREE.Mesh(new THREE.TorusGeometry(0.545, 0.042, 12, 32), mountMat);
  bezel.rotation.y = Math.PI / 2;
  micaEndWindow.add(bezel);
  const micaDisc = new THREE.Mesh(
    new THREE.CylinderGeometry(0.515, 0.515, 0.035, 32),
    new THREE.MeshPhysicalMaterial({ color: 0xf59e0b, transparent: true, opacity: 0.74, roughness: 0.18, metalness: 0.05 }),
  );
  micaDisc.rotation.z = Math.PI / 2;
  micaEndWindow.add(micaDisc);
  g.add(micaEndWindow);

  // Sub-part C: Cylindrical Cathode Shell
  const cathodeShellGroup = new THREE.Group();
  const lowerShell = new THREE.Mesh(
    new THREE.CylinderGeometry(0.56, 0.56, 3.06, 32, 1, true, Math.PI * 0.2, Math.PI * 1.6),
    cathodeMat,
  );
  lowerShell.rotation.z = Math.PI / 2;
  cathodeShellGroup.add(lowerShell);

  const upperCathodeCover = new THREE.Mesh(
    new THREE.CylinderGeometry(0.563, 0.563, 3.06, 24, 1, true, -Math.PI * 0.2, Math.PI * 0.4),
    cathodeMat.clone(),
  );
  upperCathodeCover.rotation.z = Math.PI / 2;
  upperCathodeCover.visible = false;
  cathodeShellGroup.add(upperCathodeCover);

  const inspectionGlass = new THREE.Mesh(
    new THREE.CylinderGeometry(0.542, 0.542, 2.88, 28, 1, false),
    new THREE.MeshPhysicalMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.24, roughness: 0.08, depthWrite: false }),
  );
  inspectionGlass.rotation.z = Math.PI / 2;
  cathodeShellGroup.add(inspectionGlass);

  const rearCap = addPos(cathodeShellGroup, new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.52, 0.22, 28), cathodeMat), 1.55, 0, 0);
  rearCap.rotation.z = Math.PI / 2;
  g.add(cathodeShellGroup);

  // Sub-part D: Central Tungsten Anode Wire + Townsend Avalanche Cones
  const tungstenAnodeGroup = new THREE.Group();
  const anodeWire = addPos(tungstenAnodeGroup, new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 2.94, 14), anodeMat), 0.02, 0, 0);
  anodeWire.rotation.z = Math.PI / 2;
  addPos(tungstenAnodeGroup, new THREE.Mesh(new THREE.SphereGeometry(0.06, 14, 14), anodeMat), -1.43, 0, 0);
  const ceramicFeed = addPos(tungstenAnodeGroup, new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.19, 0.26, 20), stdMat(0xfef3c7, 0.08, 0.4)), 1.54, 0, 0);
  ceramicFeed.rotation.z = Math.PI / 2;

  const ionizationGlow = new THREE.Mesh(
    new THREE.CylinderGeometry(0.41, 0.41, 2.62, 24),
    new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0, depthWrite: false }),
  );
  ionizationGlow.rotation.z = Math.PI / 2;
  tungstenAnodeGroup.add(ionizationGlow);

  const avalancheCones = new THREE.Group();
  const coneMat = new THREE.MeshBasicMaterial({ color: 0x67e8f9, transparent: true, opacity: 0, depthWrite: false });
  for (const xPos of [-0.75, -0.1, 0.55]) {
    const c1 = addPos(avalancheCones, new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.42, 12), coneMat), xPos, 0.21, 0);
    c1.rotation.z = Math.PI;
    addPos(avalancheCones, new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.42, 12), coneMat), xPos, -0.21, 0);
  }
  tungstenAnodeGroup.add(avalancheCones);
  g.add(tungstenAnodeGroup);

  addHitBox(g, [3.6, 2.3, 1.4], [0, -0.45, 0]);
  return {
    group: g,
    ionizationGlow,
    avalancheCones,
    upperCathodeCover,
    protectiveMeshCap,
    micaEndWindow,
    cathodeShellGroup,
    tungstenAnodeGroup,
  };
}

export function buildSignalConnectors(): THREE.Group {
  const g = new THREE.Group();
  const nickelMat = stdMat(0xe2e8f0, 0.9, 0.18);
  const goldPinMat = stdMat(0xfbbf24, 0.88, 0.2);
  const bootMat = stdMat(0x0ea5e9, 0.18, 0.44);

  const outSocket = addPos(g, new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.28, 22), nickelMat), -1.24, 0.38, 0);
  outSocket.rotation.z = Math.PI / 2;
  const outRing = addPos(g, new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.035, 10, 24), goldPinMat), -1.12, 0.38, 0);
  outRing.rotation.y = Math.PI / 2;
  const outBoot = addPos(g, new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.11, 0.32, 18), bootMat), -0.92, 0.38, 0);
  outBoot.rotation.z = Math.PI / 2;

  addPos(g, new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.46, 0.08), goldPinMat), 1.42, -0.35, 1.42);
  const inBarrel = addPos(g, new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.34, 22), nickelMat), 1.42, -0.35, 1.58);
  inBarrel.rotation.x = Math.PI / 2;
  const inBoot = addPos(g, new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, 0.3, 18), bootMat), 1.42, -0.35, 1.84);
  inBoot.rotation.x = Math.PI / 2;

  addHitBox(g, [0.95, 0.75, 0.75], [-1.08, 0.38, 0]);
  addHitBox(g, [0.85, 0.85, 0.9], [1.42, -0.35, 1.65]);
  return g;
}

export function buildSignalCable(): {
  group: THREE.Group;
  curve: THREE.CatmullRomCurve3;
  pulseBead: THREE.Mesh;
} {
  const g = new THREE.Group();
  const pts: readonly [number, number, number][] = [
    [-0.78, 0.38, 0],
    [-0.15, 0.32, 0.55],
    [0.35, -0.55, 1.55],
    [0.95, -0.62, 2.08],
    [1.42, -0.35, 1.96],
  ];
  const curve = new THREE.CatmullRomCurve3(pts.map(([x, y, z]) => new THREE.Vector3(x, y, z)));

  g.add(createCoaxialCable(pts, 0.072, 0x0f172a));
  const stripeMat = stdMat(0x38bdf8, 0.55, 0.28);
  for (const t of [0.22, 0.5, 0.78]) {
    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.088, 0.018, 8, 18), stripeMat);
    collar.position.copy(curve.getPoint(t));
    collar.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), curve.getTangent(t));
    g.add(collar);
  }

  const hitMesh = new THREE.Mesh(
    new THREE.TubeGeometry(curve, 24, 0.28, 8, false),
    new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false }),
  );
  hitMesh.userData.isHitVolume = true;
  g.add(hitMesh);

  const pulseBead = new THREE.Mesh(
    new THREE.SphereGeometry(0.17, 16, 16),
    new THREE.MeshBasicMaterial({ color: 0x4ade80, transparent: true, opacity: 0 }),
  );
  pulseBead.position.copy(curve.getPoint(0));
  g.add(pulseBead);
  return { group: g, curve, pulseBead };
}
