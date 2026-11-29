import * as THREE from "three";
import {
  createExplodedRigController,
  createGraduatedScaleArc,
  createInstancedParticlePool,
  createLabMaterialPalette,
  createOpticalBench,
  createViewPortWindow,
  tagPartGroup,
} from "../../core/hardware-primitives";
import {
  ABSORBER_SLOT_X_3D,
  distanceCmToSourceNozzleX,
  ELECTROSCOPE_DISTANCE_SPEC,
  KNOB_POS_3D,
  type ElectroscopeStateData,
} from "../../physics/electroscope-engine";
import {
  buildCurvedGoldLeafMesh,
  buildDigitalMechanicalStopwatch,
  buildEboniteChargingStand,
  buildSourceRailAndAbsorberSlot,
} from "./electroscope-subassemblies";
import { ELECTROSCOPE_COMPONENTS } from "./parts";

export interface ElectroscopeRigHandle {
  readonly root: THREE.Group;
  updateFromState(data: ElectroscopeStateData, elapsedSec: number): void;
  setCutaway(enabled: boolean): void;
  setExploded(amount: number): void;
  setSelectedPart(partId: string | null): void;
  getDynamicAnchors(): Partial<Record<string, readonly [number, number, number]>>;
}

export function buildElectroscopeSceneRig(): ElectroscopeRigHandle {
  const root = new THREE.Group();
  const palette = createLabMaterialPalette();

  // Laboratory optical breadboard bench
  const bench = createOpticalBench(7.8, 4.0, 0);
  root.add(bench);

  // 1. Classic laboratory powder-coated cylindrical housing + front/rear bolted glass viewports
  const caseCenterX = KNOB_POS_3D.x;
  const caseCenterY = 1.12;
  const drumRadius = 0.72;
  const drumDepth = 0.54;

  const caseGroup = new THREE.Group();
  const powderCoatMat = new THREE.MeshStandardMaterial({
    color: 0x1e3a4c,
    roughness: 0.46,
    metalness: 0.48,
    side: THREE.DoubleSide,
  });

  const castFoot = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.18, 0.9), palette.darkAnodized);
  castFoot.position.set(caseCenterX, 0.09, 0);
  caseGroup.add(castFoot);

  for (const sx of [-0.36, 0.36]) {
    const gusset = new THREE.Mesh(
      new THREE.CylinderGeometry(0.065, 0.09, 0.32, 16),
      palette.stainlessSteel,
    );
    gusset.position.set(caseCenterX + sx, 0.3, 0);
    caseGroup.add(gusset);
  }

  const saddleBlock = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.22, 0.48), powderCoatMat);
  saddleBlock.position.set(caseCenterX, 0.31, 0);
  caseGroup.add(saddleBlock);

  const fullShellGeo = new THREE.CylinderGeometry(drumRadius, drumRadius, drumDepth, 44, 1, true);
  fullShellGeo.rotateX(Math.PI / 2);
  const fullShellMesh = new THREE.Mesh(fullShellGeo, powderCoatMat);
  fullShellMesh.position.set(caseCenterX, caseCenterY, 0);
  caseGroup.add(fullShellMesh);

  const cutawayShellGeo = new THREE.CylinderGeometry(
    drumRadius,
    drumRadius,
    drumDepth * 0.5,
    44,
    1,
    true,
  );
  cutawayShellGeo.rotateX(Math.PI / 2);
  const cutawayShellMesh = new THREE.Mesh(cutawayShellGeo, powderCoatMat);
  cutawayShellMesh.position.set(caseCenterX, caseCenterY, -drumDepth * 0.25);
  cutawayShellMesh.visible = false;
  caseGroup.add(cutawayShellMesh);

  const innerLinerGeo = new THREE.CylinderGeometry(
    drumRadius - 0.018,
    drumRadius - 0.018,
    drumDepth - 0.04,
    40,
    1,
    true,
  );
  innerLinerGeo.rotateX(Math.PI / 2);
  const innerLiner = new THREE.Mesh(innerLinerGeo, palette.darkAnodized);
  innerLiner.position.set(caseCenterX, caseCenterY, 0);
  caseGroup.add(innerLiner);

  const frontViewportBaseZ = drumDepth / 2 + 0.025;
  const frontViewport = createViewPortWindow(drumRadius * 0.9, 0.065, 12, 0xd4a44c);
  frontViewport.position.set(caseCenterX, caseCenterY, frontViewportBaseZ);
  caseGroup.add(frontViewport);

  const rearViewport = createViewPortWindow(drumRadius * 0.9, 0.065, 12, 0x94a3b8);
  rearViewport.rotation.y = Math.PI;
  rearViewport.position.set(caseCenterX, caseCenterY, -drumDepth / 2 - 0.025);
  caseGroup.add(rearViewport);

  const earthPost = new THREE.Mesh(
    new THREE.CylinderGeometry(0.042, 0.048, 0.18, 16),
    palette.brass,
  );
  earthPost.position.set(caseCenterX + 0.56, 0.25, 0.3);
  caseGroup.add(earthPost);
  const earthWasher = new THREE.Mesh(
    new THREE.CylinderGeometry(0.068, 0.068, 0.03, 16),
    new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.4, metalness: 0.25 }),
  );
  earthWasher.position.set(caseCenterX + 0.56, 0.19, 0.3);
  caseGroup.add(earthWasher);

  tagPartGroup(caseGroup, "metal_case");
  root.add(caseGroup);

  // 2. Polished brass top sphere, ribbed amber insulator bushing, and central brass stem
  const rodGroup = new THREE.Group();
  const polishedBrassMat = new THREE.MeshStandardMaterial({
    color: 0xeab308,
    roughness: 0.16,
    metalness: 0.92,
  });

  const neckBoss = new THREE.Mesh(
    new THREE.CylinderGeometry(0.2, 0.23, 0.13, 28),
    palette.stainlessSteel,
  );
  neckBoss.position.set(caseCenterX, caseCenterY + drumRadius + 0.04, 0);
  rodGroup.add(neckBoss);

  const amberBushing = new THREE.Mesh(
    new THREE.CylinderGeometry(0.135, 0.145, 0.26, 28),
    palette.amberInsulator,
  );
  amberBushing.position.set(caseCenterX, caseCenterY + drumRadius + 0.11, 0);
  rodGroup.add(amberBushing);

  for (const ry of [0.06, 0.13, 0.2]) {
    const shedRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.145, 0.016, 10, 28),
      palette.amberInsulator,
    );
    shedRing.rotation.x = Math.PI / 2;
    shedRing.position.set(caseCenterX, caseCenterY + drumRadius + ry, 0);
    rodGroup.add(shedRing);
  }

  const centralStem = new THREE.Mesh(
    new THREE.CylinderGeometry(0.034, 0.034, 1.34, 22),
    polishedBrassMat,
  );
  centralStem.position.set(caseCenterX, 1.57, 0);
  rodGroup.add(centralStem);

  const topSphere = new THREE.Mesh(new THREE.SphereGeometry(0.19, 32, 24), polishedBrassMat);
  topSphere.position.set(KNOB_POS_3D.x, KNOB_POS_3D.y + 0.02, KNOB_POS_3D.z);
  rodGroup.add(topSphere);

  const sphereCollar = new THREE.Mesh(
    new THREE.TorusGeometry(0.11, 0.024, 12, 24),
    polishedBrassMat,
  );
  sphereCollar.rotation.x = Math.PI / 2;
  sphereCollar.position.set(KNOB_POS_3D.x, KNOB_POS_3D.y - 0.13, KNOB_POS_3D.z);
  rodGroup.add(sphereCollar);

  tagPartGroup(rodGroup, "brass_knob_rod");
  root.add(rodGroup);

  // 3. Fixed brass deflection plate, curved 24K gold leaf, and crisp white-graduated protractor arc
  const leafScaleGroup = new THREE.Group();
  const hingeY = 1.37;

  const fixedStemPlate = new THREE.Mesh(
    new THREE.BoxGeometry(0.024, 0.56, 0.088),
    polishedBrassMat,
  );
  fixedStemPlate.position.set(caseCenterX - 0.013, hingeY - 0.26, 0);
  leafScaleGroup.add(fixedStemPlate);

  const hingeClamp = new THREE.Mesh(
    new THREE.BoxGeometry(0.052, 0.055, 0.1),
    palette.stainlessSteel,
  );
  hingeClamp.position.set(caseCenterX, hingeY + 0.01, 0);
  leafScaleGroup.add(hingeClamp);

  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xffe047,
    emissive: 0x6b4c00,
    emissiveIntensity: 0.38,
    roughness: 0.16,
    metalness: 0.94,
    side: THREE.DoubleSide,
  });

  const leafPivot = new THREE.Group();
  leafPivot.position.set(caseCenterX + 0.008, hingeY, 0);
  const goldLeafMesh = buildCurvedGoldLeafMesh(goldMat);
  leafPivot.add(goldLeafMesh);
  leafScaleGroup.add(leafPivot);

  const protractorArc = createGraduatedScaleArc(0.5, -90, -38, 15, 5);
  protractorArc.position.set(caseCenterX, hingeY, -0.075);
  leafScaleGroup.add(protractorArc);

  const enamelBacking = new THREE.Mesh(
    new THREE.RingGeometry(0.41, 0.59, 40, 1, -Math.PI / 2 - 0.04, (56 * Math.PI) / 180),
    new THREE.MeshStandardMaterial({
      color: 0xf8fafc,
      roughness: 0.65,
      metalness: 0.08,
      side: THREE.DoubleSide,
    }),
  );
  enamelBacking.position.set(caseCenterX, hingeY, -0.088);
  leafScaleGroup.add(enamelBacking);

  tagPartGroup(leafScaleGroup, "gold_leaf_scale");
  root.add(leafScaleGroup);

  // 4–7. Modular charging stand, graduated source rail, absorber slot & stopwatch
  const { chargerGroup, chargingArmPivot } = buildEboniteChargingStand(palette, polishedBrassMat);
  root.add(chargerGroup);

  const {
    sourceRailGroup,
    sourceCarriage,
    carriageHandwheel,
    shutterBlade,
    slotGroup,
    slotInnerGroup,
    paperMesh,
    aluminumMesh,
  } = buildSourceRailAndAbsorberSlot(palette);
  root.add(sourceRailGroup);
  root.add(slotGroup);

  const { stopwatchGroup, secondHandPivot, watchScreen } = buildDigitalMechanicalStopwatch(
    palette,
    polishedBrassMat,
  );
  root.add(stopwatchGroup);

  // 8. High-density 60 FPS InstancedMesh pools for primary tracks & (+/-) air ions
  const trackPool = createInstancedParticlePool(56, 0.032, 0xfbbf24, 10);
  const ionPool = createInstancedParticlePool(160, 0.028, 0x38bdf8, 10);
  root.add(trackPool.mesh);
  root.add(ionPool.mesh);

  const alphaColor = new THREE.Color(0xfbbf24);
  const betaColor = new THREE.Color(0x38bdf8);
  const gammaColor = new THREE.Color(0x4ade80);
  const posIonColor = new THREE.Color(0xfb7185);
  const negIonColor = new THREE.Color(0x38bdf8);

  const partGroups: Record<string, THREE.Object3D> = {
    metal_case: caseGroup,
    brass_knob_rod: rodGroup,
    gold_leaf_scale: leafScaleGroup,
    hv_charging_probe: chargerGroup,
    source_clamp_rail: sourceRailGroup,
    absorber_slot: slotGroup,
    digital_stopwatch: stopwatchGroup,
  };

  const explodedController = createExplodedRigController(
    root,
    partGroups,
    ELECTROSCOPE_COMPONENTS,
  );

  let latestNozzleX = distanceCmToSourceNozzleX(ELECTROSCOPE_DISTANCE_SPEC.defaultValue);
  let latestSlotX = ABSORBER_SLOT_X_3D;
  let explodedAmount = 0;

  return {
    root,

    updateFromState(data) {
      leafPivot.rotation.z = (data.leafAngleDeg * Math.PI) / 180;

      const swing = data.chargingPulseSec > 0 ? Math.sin(data.chargingPulseSec * Math.PI) : 0;
      chargingArmPivot.rotation.y = 0.42 * (1 - swing);
      chargingArmPivot.rotation.z = -0.2 * (1 - swing);

      const nozzleX = distanceCmToSourceNozzleX(data.distanceCm);
      latestNozzleX = nozzleX;
      sourceCarriage.position.set(nozzleX, explodedAmount * 0.24, 0);
      const normD =
        (data.distanceCm - ELECTROSCOPE_DISTANCE_SPEC.min) /
        (ELECTROSCOPE_DISTANCE_SPEC.max - ELECTROSCOPE_DISTANCE_SPEC.min);
      carriageHandwheel.setNormalized(normD);

      shutterBlade.position.y = data.shutterOpen ? KNOB_POS_3D.y + 0.21 : KNOB_POS_3D.y;

      const effectiveSlotX = Math.min(
        KNOB_POS_3D.x - 0.26,
        Math.max(nozzleX + 0.18, ABSORBER_SLOT_X_3D),
      );
      latestSlotX = effectiveSlotX;
      slotInnerGroup.position.x = effectiveSlotX - ABSORBER_SLOT_X_3D;
      paperMesh.visible = data.absorber === "paper_01mm";
      aluminumMesh.visible = data.absorber === "aluminum_3mm";

      secondHandPivot.rotation.z = -((data.stopwatchSec % 60) / 60) * Math.PI * 2;

      const trackCount = Math.min(trackPool.capacity, data.primaryTracks.length);
      for (let i = 0; i < trackCount; i++) {
        const tr = data.primaryTracks[i];
        const col =
          tr.source === "po210_alpha"
            ? alphaColor
            : tr.source === "sr90_beta"
              ? betaColor
              : gammaColor;
        const sc = tr.source === "po210_alpha" ? 1.25 : tr.source === "sr90_beta" ? 0.85 : 0.72;
        trackPool.setParticle(i, tr.x, tr.y, tr.z, sc, col);
      }
      trackPool.hideFrom(trackCount);
      trackPool.commit(trackCount);

      const ionCount = Math.min(ionPool.capacity, data.airIons.length);
      for (let i = 0; i < ionCount; i++) {
        const ion = data.airIons[i];
        const col = ion.chargeSign > 0 ? posIonColor : negIonColor;
        const sc = 0.75 + 0.45 * ion.lifeRatio;
        ionPool.setParticle(i, ion.x, ion.y, ion.z, sc, col);
      }
      ionPool.hideFrom(ionCount);
      ionPool.commit(ionCount);
    },

    setCutaway(enabled) {
      fullShellMesh.visible = !enabled;
      innerLiner.visible = !enabled;
      cutawayShellMesh.visible = enabled;
      frontViewport.visible = !enabled;
    },

    setExploded(amount) {
      explodedController.setExploded(amount);
      explodedAmount = explodedController.getAmount();
      frontViewport.position.z = frontViewportBaseZ + explodedAmount * 0.96;
      sourceCarriage.position.y = explodedAmount * 0.24;
    },

    setSelectedPart(partId) {
      for (const [id, grp] of Object.entries(partGroups)) {
        const selected = id === partId;
        grp.traverse((obj) => {
          if (obj instanceof THREE.Mesh && obj.material instanceof THREE.MeshStandardMaterial) {
            if (obj === watchScreen || obj === goldLeafMesh) return;
            obj.material.emissive.setHex(selected ? 0x075985 : 0x000000);
            obj.material.emissiveIntensity = selected ? 0.55 : 0;
          }
        });
      }
    },

    getDynamicAnchors() {
      return {
        source_clamp_rail: [
          latestNozzleX - 0.36 - 0.88 * explodedAmount,
          KNOB_POS_3D.y + 0.24 * explodedAmount,
          0,
        ],
        absorber_slot: [
          latestSlotX - 0.22 * explodedAmount,
          KNOB_POS_3D.y + 0.56 * explodedAmount,
          0.38 * explodedAmount,
        ],
      };
    },
  };
}
