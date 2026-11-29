/**
 * Modular 3D PBR hardware sub-assemblies for the Radiation Field Deflection & Cloud Chamber Apparatus:
 * Brass-framed glass vacuum box (`createViewPortWindow`), deep-drilled lead collimator (`createCollimatorBarrel`),
 * HV parallel capacitor plates with Red/Black binding posts, copper-wound U-shaped electromagnet,
 * mechanical DPDT knife switch, sliding Paper/Al/Pb barrier gate, and curved mm-graduated ZnS screen.
 */

import * as THREE from "three";
import {
  createCoaxialCable,
  createCollimatorBarrel,
  createGraduatedScaleArc,
  createViewPortWindow,
  tagPartGroup,
} from "../../core/hardware-primitives";
import {
  computePhosphorScreenX,
  RADIATION_ABSORBER_X,
} from "../../physics/radiation-field-engine";

export function addAt<T extends THREE.Object3D>(
  parent: THREE.Object3D,
  mesh: T,
  x: number,
  y: number,
  z: number,
): T {
  mesh.position.set(x, y, z);
  parent.add(mesh);
  return mesh;
}

export function buildRadiationFieldHardware(root: THREE.Group) {
  const brassMat = new THREE.MeshStandardMaterial({ color: 0xd4a44c, roughness: 0.28, metalness: 0.85 });
  addAt(
    root,
    new THREE.Mesh(
      new THREE.BoxGeometry(9.5, 0.16, 3.4),
      new THREE.MeshStandardMaterial({ color: 0x0b1324, roughness: 0.65, metalness: 0.28 }),
    ),
    0.35,
    -2.74,
    0,
  );

  for (const cx of [-4.38, 5.08]) {
    for (const cz of [-1.68, 1.68]) {
      addAt(root, new THREE.Mesh(new THREE.BoxGeometry(0.11, 5.38, 0.11), brassMat), cx, -0.05, cz);
    }
  }
  for (const cy of [-2.72, 2.64]) {
    for (const cz of [-1.68, 1.68]) {
      addAt(root, new THREE.Mesh(new THREE.BoxGeometry(9.56, 0.09, 0.09), brassMat), 0.35, cy, cz);
    }
  }

  const chamberHoodGroup = new THREE.Group();
  const glassPane = addAt(
    chamberHoodGroup,
    new THREE.Mesh(
      new THREE.BoxGeometry(9.4, 5.26, 3.3),
      new THREE.MeshPhysicalMaterial({ color: 0xe0f2fe, transparent: true, opacity: 0.15, roughness: 0.07, depthWrite: false }),
    ),
    0.35,
    -0.05,
    0,
  );
  glassPane.renderOrder = 2;
  const topViewport = createViewPortWindow(0.72, 0.08, 12, 0xd4a44c);
  topViewport.rotation.x = Math.PI / 2;
  addAt(chamberHoodGroup, topViewport, 0.35, 2.66, 0);
  addAt(chamberHoodGroup, createViewPortWindow(0.62, 0.07, 10, 0xd4a44c), 2.15, 1.35, 1.68);
  root.add(chamberHoodGroup);

  // 1. Deep-drilled Lead Collimator Block
  const pigGroup = new THREE.Group();
  pigGroup.position.set(-5.25, 0, 0);
  const leadLowerMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.62, metalness: 0.58, side: THREE.DoubleSide });
  addAt(pigGroup, createCollimatorBarrel(1.32, 0.44, 0.072), 0.28, 0, 0);
  addAt(pigGroup, new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.82, 1.38), leadLowerMat), -0.18, -0.44, 0);
  const pigUpperCutaway = addAt(pigGroup, new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.78, 1.38), leadLowerMat.clone()), -0.18, 0.44, 0);

  const sourceCapsule = addAt(
    pigGroup,
    new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.34, 18), new THREE.MeshStandardMaterial({ color: 0xf97316, emissive: 0xc2410c, emissiveIntensity: 0.78 })),
    -0.42,
    0,
    0,
  );
  sourceCapsule.rotation.z = Math.PI / 2;
  const boreChannel = addAt(pigGroup, new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.068, 1.24, 16), new THREE.MeshBasicMaterial({ color: 0xfef08a })), 0.26, 0, 0);
  boreChannel.rotation.z = Math.PI / 2;
  addAt(pigGroup, new THREE.Mesh(new THREE.BoxGeometry(1.18, 1.92, 1.2), new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.5, metalness: 0.62 })), -0.1, -1.82, 0);
  tagPartGroup(pigGroup, "lead-collimator-pig");
  root.add(pigGroup);

  // 2. Parallel Capacitor Plates + Red/Black HV Binding Posts
  const capGroup = new THREE.Group();
  const topPlateMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, metalness: 0.55, roughness: 0.28 });
  const botPlateMat = new THREE.MeshStandardMaterial({ color: 0x2563eb, metalness: 0.55, roughness: 0.28 });
  addAt(capGroup, new THREE.Mesh(new THREE.BoxGeometry(6.2, 0.2, 2.75), topPlateMat), 0, 2.45, 0);
  addAt(capGroup, new THREE.Mesh(new THREE.BoxGeometry(6.2, 0.2, 2.75), botPlateMat), 0, -2.45, 0);

  const standoffMat = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.34, metalness: 0.2 });
  for (const sx of [-2.4, 2.4]) {
    addAt(capGroup, new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.36, 14), standoffMat), sx, 2.7, 0);
    addAt(capGroup, new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.36, 14), standoffMat), sx, -2.68, 0);
  }

  const redPostMat = new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.28, metalness: 0.35 });
  const blackPostMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.35, metalness: 0.4 });
  addAt(capGroup, new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, 0.28, 16), redPostMat), -2.85, 2.68, 1.15);
  addAt(capGroup, new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, 0.28, 16), blackPostMat), -2.85, -2.55, 1.15);
  capGroup.add(createCoaxialCable([[-3.25, -2.55, 1.75], [-3.15, 0.2, 1.62], [-2.85, 2.68, 1.18]], 0.028, 0xb91c1c));
  capGroup.add(createCoaxialCable([[-3.55, -2.55, 1.75], [-3.2, -2.62, 1.48], [-2.85, -2.55, 1.18]], 0.028, 0x1e293b));
  tagPartGroup(capGroup, "hv-capacitor-plates");
  root.add(capGroup);

  // 3. Copper-wound U-shaped Electromagnet
  const magGroup = new THREE.Group();
  const ironYokeMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.78, roughness: 0.34 });
  const frontPoleMat = new THREE.MeshStandardMaterial({ color: 0xb91c1c, transparent: true, opacity: 0.56, metalness: 0.48, roughness: 0.28 });
  const backPoleMat = new THREE.MeshStandardMaterial({ color: 0x1d4ed8, transparent: true, opacity: 0.74, metalness: 0.48, roughness: 0.28 });
  const coilMat = new THREE.MeshStandardMaterial({ color: 0xc26a2d, metalness: 0.86, roughness: 0.24 });

  addAt(magGroup, new THREE.Mesh(new THREE.BoxGeometry(1.65, 0.36, 4.35), ironYokeMat), 0, -2.58, 0);
  addAt(magGroup, new THREE.Mesh(new THREE.BoxGeometry(1.55, 2.85, 0.42), ironYokeMat), 0, -1.25, -2.02);
  addAt(magGroup, new THREE.Mesh(new THREE.BoxGeometry(1.25, 1.65, 0.34), ironYokeMat), 0, -1.85, 2.02);
  const backPole = addAt(magGroup, new THREE.Mesh(new THREE.CylinderGeometry(2.15, 2.15, 0.44, 36), backPoleMat), 0, 0, -1.86);
  backPole.rotation.x = Math.PI / 2;
  addAt(magGroup, new THREE.Mesh(new THREE.TorusGeometry(2.26, 0.18, 14, 48), coilMat), 0, 0, -1.86);
  addAt(magGroup, new THREE.Mesh(new THREE.TorusGeometry(2.26, 0.18, 14, 48), coilMat), 0, 0, 1.86);
  addAt(magGroup, new THREE.Mesh(new THREE.TorusGeometry(2.04, 0.12, 12, 48), frontPoleMat), 0, 0, 1.82);
  tagPartGroup(magGroup, "electromagnet-poles");
  root.add(magGroup);

  // 4. Mechanical DPDT Knife Switch
  const switchGroup = new THREE.Group();
  switchGroup.position.set(-3.4, -2.72, 1.95);
  switchGroup.add(new THREE.Mesh(new THREE.BoxGeometry(1.38, 0.18, 0.94), new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.52, metalness: 0.32 })));
  const copperContactMat = new THREE.MeshStandardMaterial({ color: 0xd97706, metalness: 0.86, roughness: 0.22 });
  for (const cx of [-0.42, 0, 0.42]) {
    for (const cz of [-0.24, 0.24]) {
      addAt(switchGroup, new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.22, 0.12), copperContactMat), cx, 0.16, cz);
    }
  }
  const switchLeverPivot = new THREE.Group();
  switchLeverPivot.position.set(0, 0.2, 0);
  for (const cz of [-0.24, 0.24]) {
    addAt(switchLeverPivot, new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.05, 0.06), copperContactMat), 0.22, 0.12, cz);
  }
  const handleBar = addAt(switchLeverPivot, new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 0.68, 14), new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.35 })), 0.48, 0.18, 0);
  handleBar.rotation.x = Math.PI / 2;
  switchGroup.add(switchLeverPivot);
  tagPartGroup(switchGroup, "polarity-reversal-switch");
  root.add(switchGroup);

  // 5. Sliding Absorber Gate
  const gateGroup = new THREE.Group();
  gateGroup.position.set(RADIATION_ABSORBER_X, 0, 0);
  const frameRailMat = new THREE.MeshStandardMaterial({ color: 0x64748b, metalness: 0.76, roughness: 0.32 });
  for (const gz of [-1.42, 1.42]) {
    addAt(gateGroup, new THREE.Mesh(new THREE.BoxGeometry(0.22, 5.15, 0.16), frameRailMat), 0, -0.1, gz);
  }
  const absorberSlabMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.4, metalness: 0.5 });
  const absorberSlab = new THREE.Mesh(new THREE.BoxGeometry(0.18, 4.35, 2.52), absorberSlabMat);
  gateGroup.add(absorberSlab);
  tagPartGroup(gateGroup, "sliding-absorber-gate");
  root.add(gateGroup);

  // 6. Millimeter-graduated Curved ZnS Screen
  const screenGroup = new THREE.Group();
  const arcPts: THREE.Vector3[] = [];
  for (let i = 0; i <= 32; i++) {
    const y = -2.45 + (4.9 * i) / 32;
    arcPts.push(new THREE.Vector3(computePhosphorScreenX(y), y, 0));
  }
  const screenGeo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(arcPts), 36, 0.11, 12, false);
  screenGeo.scale(0.55, 1, 10.5);
  screenGroup.add(new THREE.Mesh(screenGeo, new THREE.MeshStandardMaterial({ color: 0x064e3b, emissive: 0x052e16, emissiveIntensity: 0.58, roughness: 0.34 })));
  addAt(screenGroup, createGraduatedScaleArc(5.88, -24, 24, 6, 2), -0.78, 0, 1.18);

  const spotAlpha = new THREE.Mesh(new THREE.SphereGeometry(0.16, 14, 14), new THREE.MeshBasicMaterial({ color: 0xfb923c, transparent: true, opacity: 0.9 }));
  const spotBetaMinus = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.82, 0.42), new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.72 }));
  const spotBetaPlus = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.82, 0.42), new THREE.MeshBasicMaterial({ color: 0xfb7185, transparent: true, opacity: 0.72 }));
  const spotGamma = new THREE.Mesh(new THREE.SphereGeometry(0.14, 14, 14), new THREE.MeshBasicMaterial({ color: 0x4ade80, transparent: true, opacity: 0.9 }));
  screenGroup.add(spotAlpha, spotBetaMinus, spotBetaPlus, spotGamma);
  tagPartGroup(screenGroup, "curved-phosphor-screen");
  root.add(screenGroup);

  return {
    chamberHoodGroup,
    pigGroup,
    pigUpperCutaway,
    capGroup,
    topPlateMat,
    botPlateMat,
    redPostMat,
    blackPostMat,
    magGroup,
    frontPoleMat,
    backPoleMat,
    switchGroup,
    switchLeverPivot,
    gateGroup,
    absorberSlab,
    absorberSlabMat,
    screenGroup,
    spotAlpha,
    spotBetaMinus,
    spotBetaPlus,
    spotGamma,
  };
}
