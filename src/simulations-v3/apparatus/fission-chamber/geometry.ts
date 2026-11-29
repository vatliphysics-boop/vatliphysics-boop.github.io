import * as THREE from "three";
import {
  createBoltedFlangeRing,
  createCoaxialCable,
  createCollimatorBarrel,
  createControlRodDrive,
  createExplodedRigController,
  createGraduatedLinearRail,
  createHandwheelActuator,
  createInstancedParticlePool,
  createInstrumentChassis,
  createLabMaterialPalette,
  createOpticalBench,
  createViewPortWindow,
  tagPartGroup,
} from "../../core/hardware-primitives";
import { clampParameter } from "../../core/types";
import type { BuiltV3Scene } from "../../core/webgl-stage";
import {
  PARAFFIN_MODERATOR_SPEC,
  createInitialFissionLatticeState,
  getFuelPinLocalCoords,
  stepFissionLatticeState,
  type FissionLatticeState,
  type FissionStationMode,
} from "../../physics/fission-chamber-engine";
import { FISSION_CHAMBER_COMPONENTS } from "./parts";

export interface FissionChamberLiveParams {
  readonly stationMode: FissionStationMode;
  readonly paraffinThicknessCm: number;
  readonly controlRodInsertionPct: number;
  readonly onLatticeCountSample?: (activeNeutronCount: number, generation: number) => void;
}

export interface FissionChamberSceneHandles extends BuiltV3Scene {
  readonly setParaffinThickness: (cm: number) => void;
  readonly setControlRodInsertion: (pct: number) => void;
  readonly updateLiveParams: (params: FissionChamberLiveParams) => void;
  readonly beamParticlePool: THREE.InstancedMesh;
  readonly latticeNeutronPool: THREE.InstancedMesh;
}

export function buildFissionChamberScene(): FissionChamberSceneHandles {
  const root = new THREE.Group();
  const mats = createLabMaterialPalette();

  root.add(createOpticalBench(9.6, 5.0, 0));

  const live: {
    stationMode: FissionStationMode;
    paraffinThicknessCm: number;
    controlRodInsertionPct: number;
    onLatticeCountSample?: (activeNeutronCount: number, generation: number) => void;
  } = {
    stationMode: "hahn_frisch_chamber",
    paraffinThicknessCm: PARAFFIN_MODERATOR_SPEC.defaultValue,
    controlRodInsertionPct: 50,
  };

  // =========================================================================
  // STATION 1 (Left): Steel Am–Be Barrel + Graduated Rail + ConFlat Chamber
  // =========================================================================
  const beamY = 0.88;
  const beamZ = 0.28;

  const sourceGroup = new THREE.Group();
  const amBeBarrel = createCollimatorBarrel(1.02, 0.35, 0.068);
  amBeBarrel.position.set(-3.38, beamY, beamZ);
  sourceGroup.add(amBeBarrel);

  const rearCap = createBoltedFlangeRing(0.37, 0.12, 0.07, 8);
  rearCap.rotation.y = Math.PI / 2;
  rearCap.position.set(-3.92, beamY, beamZ);
  sourceGroup.add(rearCap);

  const pigStand = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.52, 0.72), mats.darkAnodized);
  pigStand.position.set(-3.38, 0.26, beamZ);
  sourceGroup.add(pigStand);
  tagPartGroup(sourceGroup, "am-be-source");
  root.add(sourceGroup);

  // Graduated Linear Rail + Mechanical Handwheel Actuator + Translucent Paraffin Block
  const moderatorGroup = new THREE.Group();
  const linearRail = createGraduatedLinearRail(1.92, 0.4, 0.1);
  linearRail.rotation.y = Math.PI / 2;
  linearRail.position.set(-2.07, 0.01, -0.08);
  moderatorGroup.add(linearRail);

  const handwheel = createHandwheelActuator(0.22, 4);
  handwheel.group.position.set(-2.07, 0.26, 1.02);
  moderatorGroup.add(handwheel.group);

  const leadScrew = new THREE.Mesh(
    new THREE.CylinderGeometry(0.022, 0.022, 1.85, 14),
    mats.stainlessSteel,
  );
  leadScrew.rotation.x = Math.PI / 2;
  leadScrew.position.set(-2.07, 0.22, -0.05);
  moderatorGroup.add(leadScrew);

  const carriageGroup = new THREE.Group();
  const carriageSled = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.14, 0.56), mats.darkAnodized);
  carriageSled.position.set(0, 0.21, 0);
  carriageGroup.add(carriageSled);

  const clampBracket = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.08, 0.62), mats.brass);
  clampBracket.position.set(0, 0.3, 0);
  carriageGroup.add(clampBracket);

  const paraffinSlab = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.76, 0.58), mats.paraffinWax);
  paraffinSlab.position.set(0, beamY - 0.02, 0);
  carriageGroup.add(paraffinSlab);
  carriageGroup.position.set(-2.07, 0, beamZ);
  moderatorGroup.add(carriageGroup);

  const beamPool = createInstancedParticlePool(88, 0.032, 0xf59e0b, 10);
  moderatorGroup.add(beamPool.mesh);

  tagPartGroup(moderatorGroup, "paraffin-moderator");
  root.add(moderatorGroup);

  // Cutaway Stainless ConFlat Ionization Chamber + U₃O₈ Brass Electrode + Back-to-Back Tracks
  const chamberGroup = new THREE.Group();
  const chX = -0.86;
  const chStand = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.44, 0.76), mats.darkAnodized);
  chStand.position.set(chX, 0.22, beamZ);
  chamberGroup.add(chStand);

  const chShellFull = new THREE.Group();
  const fullCyl = new THREE.Mesh(
    new THREE.CylinderGeometry(0.46, 0.46, 0.94, 36),
    mats.stainlessSteel,
  );
  fullCyl.rotation.z = Math.PI / 2;
  fullCyl.position.set(chX, beamY, beamZ);
  chShellFull.add(fullCyl);

  const frontQuartzPort = createViewPortWindow(0.23, 0.06, 8, 0xd4a44c);
  frontQuartzPort.position.set(chX, beamY, beamZ + 0.48);
  chShellFull.add(frontQuartzPort);
  chamberGroup.add(chShellFull);

  const chShellCut = new THREE.Mesh(
    new THREE.CylinderGeometry(0.46, 0.46, 0.94, 36, 1, true, Math.PI * 0.4, Math.PI * 1.2),
    new THREE.MeshStandardMaterial({
      color: 0xcbd5e1,
      roughness: 0.24,
      metalness: 0.88,
      side: THREE.DoubleSide,
    }),
  );
  chShellCut.rotation.z = Math.PI / 2;
  chShellCut.position.set(chX, beamY, beamZ);
  chamberGroup.add(chShellCut);

  for (const xFl of [chX - 0.47, chX + 0.47]) {
    const cfFlange = createBoltedFlangeRing(0.55, 0.34, 0.08, 12);
    cfFlange.rotation.y = Math.PI / 2;
    cfFlange.position.set(xFl, beamY, beamZ);
    chamberGroup.add(cfFlange);
  }

  // Brass Cathode Plate + U₃O₈ Active Layer + Copper Collector Anode
  const cathodePlate = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, 0.032, 28), mats.brass);
  cathodePlate.rotation.z = Math.PI / 2;
  cathodePlate.position.set(chX - 0.18, beamY, beamZ);
  chamberGroup.add(cathodePlate);

  const u3o8Layer = new THREE.Mesh(
    new THREE.CylinderGeometry(0.28, 0.28, 0.016, 28),
    new THREE.MeshStandardMaterial({
      color: 0xd97706,
      emissive: 0x78350f,
      emissiveIntensity: 0.28,
      roughness: 0.42,
    }),
  );
  u3o8Layer.rotation.z = Math.PI / 2;
  u3o8Layer.position.set(chX - 0.16, beamY, beamZ);
  chamberGroup.add(u3o8Layer);

  const anodePlate = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, 0.03, 28), mats.copperCoil);
  anodePlate.rotation.z = Math.PI / 2;
  anodePlate.position.set(chX + 0.18, beamY, beamZ);
  chamberGroup.add(anodePlate);

  // Back-to-back dense ionization track streaks (⁹⁵Y & ¹³⁸I fragments recoiling 180° apart!)
  const backToBackTracksGroup = new THREE.Group();
  backToBackTracksGroup.position.set(chX - 0.14, beamY, beamZ);
  const trackLightMat = new THREE.MeshBasicMaterial({
    color: 0xfb7185,
    transparent: true,
    opacity: 0.86,
  });
  const trackHeavyMat = new THREE.MeshBasicMaterial({
    color: 0x4ade80,
    transparent: true,
    opacity: 0.88,
  });
  const lightStreak = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.028, 0.3, 12), trackLightMat);
  lightStreak.position.set(0.11, 0.11, 0.04);
  lightStreak.rotation.z = -Math.PI / 4;
  backToBackTracksGroup.add(lightStreak);

  const heavyStreak = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.016, 0.21, 12), trackHeavyMat);
  heavyStreak.position.set(0.08, -0.08, -0.03);
  heavyStreak.rotation.z = (3 * Math.PI) / 4;
  backToBackTracksGroup.add(heavyStreak);
  chamberGroup.add(backToBackTracksGroup);

  tagPartGroup(chamberGroup, "ionization-chamber");
  root.add(chamberGroup);

  // HV-RC Preamplifier + Coaxial BNC Cables + 3D CRT Oscilloscope
  const scopeGroup = new THREE.Group();
  const preampBox = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.22, 0.28), mats.brass);
  preampBox.position.set(chX, beamY + 0.56, beamZ);
  scopeGroup.add(preampBox);

  const crtChassis = createInstrumentChassis(1.72, 1.08, 1.08, 0x052e16);
  crtChassis.position.set(-2.05, 0, -1.55);
  scopeGroup.add(crtChassis);

  // Glowing green CRT trace line on the 3D oscilloscope front glass
  const crtSpikePts = [
    new THREE.Vector3(-2.68, 0.52, -0.965),
    new THREE.Vector3(-2.42, 0.53, -0.965),
    new THREE.Vector3(-2.34, 0.78, -0.965),
    new THREE.Vector3(-2.26, 0.54, -0.965),
    new THREE.Vector3(-1.98, 0.52, -0.965),
    new THREE.Vector3(-1.9, 0.76, -0.965),
    new THREE.Vector3(-1.82, 0.52, -0.965),
  ];
  const crtTraceLine = new THREE.Line(
    new THREE.BufferGeometry().setFromPoints(crtSpikePts),
    new THREE.LineBasicMaterial({ color: 0x4ade80 }),
  );
  scopeGroup.add(crtTraceLine);

  scopeGroup.add(
    createCoaxialCable([[-0.86, beamY + 0.58, beamZ - 0.14], [-1.35, 1.12, -0.75], [-1.82, 0.58, -1.0]], 0.028, 0x0f172a),
    createCoaxialCable([[-0.72, beamY + 0.54, beamZ - 0.14], [-1.18, 0.94, -0.82], [-1.56, 0.42, -1.0]], 0.022, 0xb45309),
  );
  tagPartGroup(scopeGroup, "preamp-oscilloscope");
  root.add(scopeGroup);

  // STATION 2 (Right, X = +2.15): 5×5 Fuel Assembly + Control Rod Drive (CRDM)
  const latticeOrigin = { x: 2.15, z: 0.1 };
  const latticeGroup = new THREE.Group();

  const tankBase = new THREE.Mesh(new THREE.CylinderGeometry(1.22, 1.28, 0.18, 36), mats.darkAnodized);
  tankBase.position.set(latticeOrigin.x, 0.09, latticeOrigin.z);
  latticeGroup.add(tankBase);

  const tankWallFull = new THREE.Mesh(new THREE.CylinderGeometry(1.16, 1.16, 1.48, 36, 1, true), mats.stainlessSteel);
  tankWallFull.position.set(latticeOrigin.x, 0.88, latticeOrigin.z);
  latticeGroup.add(tankWallFull);

  const tankWallCut = new THREE.Mesh(
    new THREE.CylinderGeometry(1.16, 1.16, 1.48, 36, 1, true, Math.PI * 0.36, Math.PI * 1.28),
    new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.28, metalness: 0.84, side: THREE.DoubleSide }),
  );
  tankWallCut.position.set(latticeOrigin.x, 0.88, latticeOrigin.z);
  latticeGroup.add(tankWallCut);

  const topVesselFlange = createBoltedFlangeRing(1.26, 1.08, 0.08, 16);
  topVesselFlange.rotation.x = Math.PI / 2;
  topVesselFlange.position.set(latticeOrigin.x, 1.62, latticeOrigin.z);
  latticeGroup.add(topVesselFlange);

  const waterModerator = new THREE.Mesh(
    new THREE.CylinderGeometry(1.11, 1.11, 1.34, 32),
    new THREE.MeshPhysicalMaterial({ color: 0x0284c7, transparent: true, opacity: 0.22, roughness: 0.08, depthWrite: false }),
  );
  waterModerator.position.set(latticeOrigin.x, 0.84, latticeOrigin.z);
  latticeGroup.add(waterModerator);

  const pinCoords = getFuelPinLocalCoords();
  const pinGeo = new THREE.CylinderGeometry(0.052, 0.052, 1.26, 14);
  const fuelPinMats: THREE.MeshStandardMaterial[] = [];
  for (const pc of pinCoords) {
    const pMat = new THREE.MeshStandardMaterial({ color: 0xd4a44c, emissive: 0x0ea5e9, emissiveIntensity: 0.08, roughness: 0.32, metalness: 0.78 });
    fuelPinMats.push(pMat);
    const pinMesh = new THREE.Mesh(pinGeo, pMat);
    pinMesh.position.set(latticeOrigin.x + pc.x, 0.82, latticeOrigin.z + pc.z);
    latticeGroup.add(pinMesh);
  }

  const latticePool = createInstancedParticlePool(320, 0.03, 0x38bdf8, 8);
  latticeGroup.add(latticePool.mesh);

  tagPartGroup(latticeGroup, "fuel-rod-lattice");
  root.add(latticeGroup);

  // Control Rod Drive Mechanism (CRDM) + Interstitial Boron Absorber Spider
  const controlRodGroup = new THREE.Group();
  const crdm = createControlRodDrive(0.86, 5);
  crdm.group.position.set(latticeOrigin.x, 1.62, latticeOrigin.z);
  controlRodGroup.add(crdm.group);

  const interstitialSpider = new THREE.Group();
  const spiderPlate = new THREE.Mesh(new THREE.CylinderGeometry(0.74, 0.74, 0.06, 24), mats.darkAnodized);
  spiderPlate.position.set(0, 1.26, 0);
  interstitialSpider.add(spiderPlate);

  const rodGeo = new THREE.CylinderGeometry(0.036, 0.036, 1.16, 12);
  const absorberMat = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    roughness: 0.38,
    metalness: 0.7,
  });
  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < 4; c++) {
      const rod = new THREE.Mesh(rodGeo, absorberMat);
      rod.position.set((c - 1.5) * 0.34, 0.66, (r - 1.5) * 0.34);
      interstitialSpider.add(rod);
    }
  }
  interstitialSpider.position.set(latticeOrigin.x, 0.42, latticeOrigin.z);
  controlRodGroup.add(interstitialSpider);

  tagPartGroup(controlRodGroup, "control-rod-spider");
  root.add(controlRodGroup);

  // =========================================================================
  // EXPLODED RIG CONTROLLER
  // =========================================================================
  const partGroups: Record<string, THREE.Object3D> = {
    "am-be-source": sourceGroup,
    "paraffin-moderator": moderatorGroup,
    "ionization-chamber": chamberGroup,
    "preamp-oscilloscope": scopeGroup,
    "fuel-rod-lattice": latticeGroup,
    "control-rod-spider": controlRodGroup,
  };
  const explodedRig = createExplodedRigController(root, partGroups, FISSION_CHAMBER_COMPONENTS);

  const halo = new THREE.Mesh(
    new THREE.TorusGeometry(0.56, 0.018, 12, 48),
    new THREE.MeshBasicMaterial({ color: 0x38bdf8 }),
  );
  halo.rotation.x = Math.PI / 2;
  halo.visible = false;
  root.add(halo);

  function setParaffinThickness(cm: number): void {
    const clamped = clampParameter(cm, PARAFFIN_MODERATOR_SPEC.min, PARAFFIN_MODERATOR_SPEC.max);
    live.paraffinThicknessCm = clamped;
    handwheel.setNormalized(clamped / PARAFFIN_MODERATOR_SPEC.max);
    if (clamped < 0.25) {
      carriageGroup.position.z = -0.68;
      paraffinSlab.scale.x = 0.25;
      backToBackTracksGroup.visible = false;
      crtTraceLine.visible = false;
    } else {
      const engageFrac = Math.min(1, clamped / 2.0);
      carriageGroup.position.z = -0.68 + engageFrac * (beamZ + 0.68);
      paraffinSlab.scale.x = 0.22 + (clamped / 12) * 0.95;
      backToBackTracksGroup.visible = clamped >= 1.0;
      crtTraceLine.visible = clamped >= 1.0;
    }
  }

  function setControlRodInsertion(pct: number): void {
    const clamped = clampParameter(pct, 0, 100);
    live.controlRodInsertionPct = clamped;
    const frac = clamped / 100;
    crdm.setInsertionFraction(frac);
    interstitialSpider.position.y = 0.96 - frac * 0.84;
  }

  setParaffinThickness(live.paraffinThicknessCm);
  setControlRodInsertion(live.controlRodInsertionPct);

  function setCutaway(enabled: boolean): void {
    chShellFull.visible = !enabled;
    chShellCut.visible = enabled;
    tankWallFull.visible = !enabled;
    tankWallCut.visible = enabled;
  }
  setCutaway(true);

  let activeSelectedId: string | null = null;
  function updateSelectionHalo(): void {
    const map: Record<string, [number, number, number, number]> = {
      "am-be-source": [-3.38, 0.08, beamZ, 1.05],
      "paraffin-moderator": [-2.07, 0.08, carriageGroup.position.z, 0.95],
      "ionization-chamber": [chX, 0.08, beamZ, 1.1],
      "preamp-oscilloscope": [-2.05, 0.08, -1.55, 1.65],
      "fuel-rod-lattice": [latticeOrigin.x, 0.08, latticeOrigin.z, 2.15],
      "control-rod-spider": [latticeOrigin.x, 1.62, latticeOrigin.z, 1.45],
    };
    const spec = activeSelectedId ? map[activeSelectedId] : undefined;
    if (!spec) {
      halo.visible = false;
      return;
    }
    const comp = FISSION_CHAMBER_COMPONENTS.find((c) => c.id === activeSelectedId);
    const exp = explodedRig.getAmount();
    const ox = (comp?.explodedOffset?.[0] ?? 0) * exp;
    const oy = (comp?.explodedOffset?.[1] ?? 0) * exp;
    const oz = (comp?.explodedOffset?.[2] ?? 0) * exp;
    halo.visible = true;
    halo.position.set(spec[0] + ox, spec[1] + oy, spec[2] + oz);
    halo.scale.setScalar(spec[3]);
  }

  function setSelectedPart(partId: string | null): void {
    activeSelectedId = partId;
    updateSelectionHalo();
  }

  let latticeState: FissionLatticeState = createInitialFissionLatticeState(235092);
  let lastUiNotify = 0;

  const fastColor = new THREE.Color(0xf59e0b);
  const thermalColor = new THREE.Color(0x38bdf8);
  const fragmentLightCol = new THREE.Color(0xfb7185);
  const fragmentHeavyCol = new THREE.Color(0x4ade80);

  function onFrame(dt: number, elapsedSec: number): void {
    const xMod = live.paraffinThicknessCm;
    const isThermalized = xMod >= 1.5;
    let idx = 0;
    for (let i = 0; i < 42; i++) {
      const speed = isThermalized ? 0.85 : 2.35;
      const u = (elapsedSec * speed + i / 42) % 1;
      const x = -2.78 + u * 1.92;
      const inChamber = x > -1.16;
      const afterParaffin = x > -2.02;
      const col = afterParaffin && isThermalized ? thermalColor : fastColor;
      const jitter = afterParaffin && isThermalized ? 0.08 : 0.035;
      const y = beamY + Math.sin(i * 2.3 + elapsedSec * 4) * jitter;
      const z = beamZ + Math.cos(i * 1.9 + elapsedSec * 3) * jitter;
      beamPool.setParticle(idx++, x, y, z, inChamber ? 0.85 : 0.95, col);
    }

    if (xMod >= 1.0) {
      backToBackTracksGroup.rotation.x = Math.sin(elapsedSec * 7.5) * 0.35;
      const burstCount = Math.min(40, Math.round(xMod * 3.2));
      for (let b = 0; b < burstCount; b++) {
        const u = (elapsedSec * 3.6 + b / burstCount) % 1;
        const dir = b % 2 === 0 ? 1 : -1;
        const fx = chX - 0.14 + u * 0.28;
        const fy = beamY + dir * u * 0.24 * Math.sin(b * 1.7);
        const fz = beamZ + dir * u * 0.24 * Math.cos(b * 1.7);
        beamPool.setParticle(
          idx++,
          fx,
          fy,
          fz,
          1.35 * (1 - u * 0.4),
          dir > 0 ? fragmentLightCol : fragmentHeavyCol,
        );
      }
    }
    beamPool.hideFrom(idx);
    beamPool.commit(idx);

    latticeState = stepFissionLatticeState(
      latticeState,
      dt,
      live.controlRodInsertionPct,
      320,
    );

    const nList = latticeState.neutrons;
    for (let i = 0; i < nList.length; i++) {
      const n = nList[i];
      latticePool.setParticle(
        i,
        latticeOrigin.x + n.x,
        n.y,
        latticeOrigin.z + n.z,
        n.thermal ? 0.95 : 1.08,
        n.thermal ? thermalColor : fastColor,
      );
    }
    latticePool.hideFrom(nList.length);
    latticePool.commit(nList.length);

    for (let p = 0; p < fuelPinMats.length; p++) {
      fuelPinMats[p].emissiveIntensity = 0.06 + latticeState.activePinFlashes[p] * 0.72;
    }

    if (elapsedSec - lastUiNotify > 0.22) {
      lastUiNotify = elapsedSec;
      live.onLatticeCountSample?.(nList.length, latticeState.generationCounter);
    }
  }

  return {
    root,
    onFrame,
    setCutaway,
    setSelectedPart,
    setExploded(amount: number) {
      explodedRig.setExploded(amount);
      updateSelectionHalo();
    },
    setParaffinThickness,
    setControlRodInsertion,
    updateLiveParams(params) {
      live.stationMode = params.stationMode;
      live.onLatticeCountSample = params.onLatticeCountSample;
      setParaffinThickness(params.paraffinThicknessCm);
      setControlRodInsertion(params.controlRodInsertionPct);
    },
    beamParticlePool: beamPool.mesh,
    latticeNeutronPool: latticePool.mesh,
  };
}
