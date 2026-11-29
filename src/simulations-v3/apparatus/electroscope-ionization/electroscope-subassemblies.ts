import * as THREE from "three";
import {
  createCollimatorBarrel,
  createGraduatedLinearRail,
  createHandwheelActuator,
  tagPartGroup,
  type HandwheelActuatorHandle,
  type createLabMaterialPalette,
} from "../../core/hardware-primitives";
import { ABSORBER_SLOT_X_3D, KNOB_POS_3D } from "../../physics/electroscope-engine";

type LabPalette = ReturnType<typeof createLabMaterialPalette>;

export function buildCurvedGoldLeafMesh(material: THREE.Material): THREE.Mesh {
  const shape = new THREE.Shape();
  shape.moveTo(0.002, 0);
  shape.quadraticCurveTo(0.018, -0.24, 0.048, -0.49);
  shape.lineTo(0.039, -0.494);
  shape.quadraticCurveTo(0.010, -0.24, -0.002, 0);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.074,
    bevelEnabled: false,
    curveSegments: 20,
  });
  geo.translate(0, 0, -0.037);
  return new THREE.Mesh(geo, material);
}

export function buildEboniteChargingStand(
  palette: LabPalette,
  polishedBrassMat: THREE.Material,
): {
  readonly chargerGroup: THREE.Group;
  readonly chargingArmPivot: THREE.Group;
} {
  const chargerGroup = new THREE.Group();
  const chargerColumn = new THREE.Mesh(
    new THREE.CylinderGeometry(0.06, 0.078, 2.04, 18),
    palette.darkAnodized,
  );
  chargerColumn.position.set(2.06, 1.02, -0.24);
  chargerGroup.add(chargerColumn);

  const chargerInsulator = new THREE.Mesh(
    new THREE.CylinderGeometry(0.068, 0.068, 0.16, 18),
    palette.amberInsulator,
  );
  chargerInsulator.position.set(2.06, 2.08, -0.24);
  chargerGroup.add(chargerInsulator);

  const chargingArmPivot = new THREE.Group();
  chargingArmPivot.position.set(2.06, 2.14, -0.24);
  const eboniteRod = new THREE.Mesh(
    new THREE.CylinderGeometry(0.036, 0.04, 1.24, 18),
    new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.2, metalness: 0.12 }),
  );
  eboniteRod.rotation.z = Math.PI / 2;
  eboniteRod.position.set(-0.54, 0.14, 0.18);
  chargingArmPivot.add(eboniteRod);

  const woolSleeve = new THREE.Mesh(
    new THREE.CylinderGeometry(0.052, 0.052, 0.28, 18),
    new THREE.MeshStandardMaterial({ color: 0x991b1b, roughness: 0.88, metalness: 0.04 }),
  );
  woolSleeve.rotation.z = Math.PI / 2;
  woolSleeve.position.set(-0.18, 0.14, 0.18);
  chargingArmPivot.add(woolSleeve);

  const transferSphere = new THREE.Mesh(
    new THREE.SphereGeometry(0.055, 18, 14),
    polishedBrassMat,
  );
  transferSphere.position.set(-1.16, 0.14, 0.18);
  chargingArmPivot.add(transferSphere);
  chargerGroup.add(chargingArmPivot);

  tagPartGroup(chargerGroup, "hv_charging_probe");
  return { chargerGroup, chargingArmPivot };
}

export function buildSourceRailAndAbsorberSlot(palette: LabPalette): {
  readonly sourceRailGroup: THREE.Group;
  readonly sourceCarriage: THREE.Group;
  readonly carriageHandwheel: HandwheelActuatorHandle;
  readonly shutterBlade: THREE.Mesh;
  readonly slotGroup: THREE.Group;
  readonly slotInnerGroup: THREE.Group;
  readonly paperMesh: THREE.Mesh;
  readonly aluminumMesh: THREE.Mesh;
} {
  const sourceRailGroup = new THREE.Group();
  const linearRail = createGraduatedLinearRail(3.75, 0.5, 0.125);
  linearRail.position.set(-1.62, 0, 0);
  sourceRailGroup.add(linearRail);

  const sourceCarriage = new THREE.Group();
  const carriageSaddle = new THREE.Mesh(
    new THREE.BoxGeometry(0.62, 0.16, 0.48),
    palette.darkAnodized,
  );
  carriageSaddle.position.set(-0.46, 0.18, 0);
  sourceCarriage.add(carriageSaddle);

  const carriageHandwheel = createHandwheelActuator(0.15, 4);
  carriageHandwheel.group.position.set(-0.46, 0.2, 0.32);
  sourceCarriage.add(carriageHandwheel.group);

  const riserPillar = new THREE.Mesh(
    new THREE.CylinderGeometry(0.065, 0.08, 2.02, 20),
    palette.stainlessSteel,
  );
  riserPillar.position.set(-0.46, 1.22, 0);
  sourceCarriage.add(riserPillar);

  const collimatorBarrel = createCollimatorBarrel(0.72, 0.24, 0.055);
  collimatorBarrel.position.set(-0.48, KNOB_POS_3D.y, 0);
  sourceCarriage.add(collimatorBarrel);

  const warningRing = new THREE.Mesh(
    new THREE.CylinderGeometry(0.248, 0.248, 0.1, 24),
    palette.warningYellow,
  );
  warningRing.rotation.z = Math.PI / 2;
  warningRing.position.set(-0.66, KNOB_POS_3D.y, 0);
  sourceCarriage.add(warningRing);

  const shutterBlade = new THREE.Mesh(
    new THREE.CylinderGeometry(0.115, 0.115, 0.03, 22),
    new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.32, metalness: 0.55 }),
  );
  shutterBlade.rotation.z = Math.PI / 2;
  shutterBlade.position.set(0.02, KNOB_POS_3D.y, 0);
  sourceCarriage.add(shutterBlade);

  sourceRailGroup.add(sourceCarriage);
  tagPartGroup(sourceRailGroup, "source_clamp_rail");

  // Precision Absorber Filter Slot (0.1 mm Paper / 3.0 mm Al)
  const slotGroup = new THREE.Group();
  const slotInnerGroup = new THREE.Group();

  for (const sz of [-0.28, 0.28]) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.98, 0.12), palette.darkAnodized);
    post.position.set(ABSORBER_SLOT_X_3D, 0.99, sz);
    slotInnerGroup.add(post);
  }
  const slotCrossbar = new THREE.Mesh(
    new THREE.BoxGeometry(0.12, 0.09, 0.68),
    palette.stainlessSteel,
  );
  slotCrossbar.position.set(ABSORBER_SLOT_X_3D, 1.92, 0);
  slotInnerGroup.add(slotCrossbar);

  const apertureRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.31, 0.026, 12, 28),
    palette.stainlessSteel,
  );
  apertureRing.rotation.y = Math.PI / 2;
  apertureRing.position.set(ABSORBER_SLOT_X_3D, KNOB_POS_3D.y, 0);
  slotInnerGroup.add(apertureRing);

  const paperMesh = new THREE.Mesh(
    new THREE.BoxGeometry(0.014, 0.64, 0.56),
    new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.86, metalness: 0.02 }),
  );
  paperMesh.position.set(ABSORBER_SLOT_X_3D, KNOB_POS_3D.y, 0);
  paperMesh.visible = false;
  slotInnerGroup.add(paperMesh);

  const aluminumMesh = new THREE.Mesh(
    new THREE.BoxGeometry(0.056, 0.66, 0.58),
    new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.22, metalness: 0.9 }),
  );
  aluminumMesh.position.set(ABSORBER_SLOT_X_3D, KNOB_POS_3D.y, 0);
  aluminumMesh.visible = false;
  slotInnerGroup.add(aluminumMesh);

  slotGroup.add(slotInnerGroup);
  tagPartGroup(slotGroup, "absorber_slot");

  return {
    sourceRailGroup,
    sourceCarriage,
    carriageHandwheel,
    shutterBlade,
    slotGroup,
    slotInnerGroup,
    paperMesh,
    aluminumMesh,
  };
}

export function buildDigitalMechanicalStopwatch(
  palette: LabPalette,
  polishedBrassMat: THREE.Material,
): {
  readonly stopwatchGroup: THREE.Group;
  readonly secondHandPivot: THREE.Group;
  readonly watchScreen: THREE.Mesh;
} {
  const stopwatchGroup = new THREE.Group();
  const stopwatchConsole = new THREE.Group();
  stopwatchConsole.position.set(2.35, 0, 1.05);
  stopwatchConsole.rotation.y = -0.35;

  const watchHousing = new THREE.Mesh(
    new THREE.BoxGeometry(0.92, 0.58, 0.48),
    palette.darkAnodized,
  );
  watchHousing.position.y = 0.29;
  stopwatchConsole.add(watchHousing);

  const dialFace = new THREE.Mesh(
    new THREE.CylinderGeometry(0.17, 0.17, 0.02, 28),
    new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.4, metalness: 0.08 }),
  );
  dialFace.rotation.x = Math.PI / 2;
  dialFace.position.set(-0.2, 0.33, 0.245);
  stopwatchConsole.add(dialFace);

  const dialRim = new THREE.Mesh(new THREE.TorusGeometry(0.175, 0.018, 10, 28), polishedBrassMat);
  dialRim.position.set(-0.2, 0.33, 0.25);
  stopwatchConsole.add(dialRim);

  const secondHandPivot = new THREE.Group();
  secondHandPivot.position.set(-0.2, 0.33, 0.262);
  const secondHand = new THREE.Mesh(
    new THREE.BoxGeometry(0.014, 0.14, 0.01),
    new THREE.MeshBasicMaterial({ color: 0xef4444 }),
  );
  secondHand.position.y = 0.055;
  secondHandPivot.add(secondHand);
  stopwatchConsole.add(secondHandPivot);

  for (const [bx, col] of [
    [-0.2, 0xd4a44c],
    [0.05, 0x22c55e],
    [0.24, 0xef4444],
  ] as const) {
    const btn = new THREE.Mesh(
      new THREE.CylinderGeometry(0.036, 0.04, 0.09, 14),
      new THREE.MeshStandardMaterial({ color: col, roughness: 0.3, metalness: 0.7 }),
    );
    btn.position.set(bx, 0.62, 0);
    stopwatchConsole.add(btn);
  }

  const watchScreen = new THREE.Mesh(
    new THREE.PlaneGeometry(0.4, 0.22),
    new THREE.MeshStandardMaterial({
      color: 0x052e16,
      emissive: 0x10b981,
      emissiveIntensity: 0.75,
      roughness: 0.18,
    }),
  );
  watchScreen.position.set(0.2, 0.33, 0.246);
  stopwatchConsole.add(watchScreen);

  stopwatchGroup.add(stopwatchConsole);
  tagPartGroup(stopwatchGroup, "digital_stopwatch");
  return { stopwatchGroup, secondHandPivot, watchScreen };
}
