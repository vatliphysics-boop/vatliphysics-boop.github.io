import * as THREE from "three";
import {
  createBncCable,
  createInstancedParticlePool,
  createInstrumentChassis,
  createLabMaterialPalette,
  createLeadCollimatorPig,
  createOpticalBench,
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
  // STATION 1 (Left): Hahn–Frisch Fission Ionization Chamber + Sliding Paraffin
  // =========================================================================
  const beamY = 0.88;
  const beamZ = 0.28;

  const sourceGroup = new THREE.Group();
  const pig = createLeadCollimatorPig(0.96, 0.36, 0.07);
  pig.position.set(-3.35, beamY, beamZ);
  sourceGroup.add(pig);
  const pigStand = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.52, 0.72), mats.darkAnodized);
  pigStand.position.set(-3.35, 0.26, beamZ);
  sourceGroup.add(pigStand);
  tagPartGroup(sourceGroup, "am-be-source");
  root.add(sourceGroup);

  // Mechanical Sliding Paraffin Moderator Block on Twin Steel Guide Rails
  const moderatorGroup = new THREE.Group();
  for (const xRail of [-2.28, -1.86]) {
    const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 1.55, 14), mats.benchRail);
    rail.rotation.x = Math.PI / 2;
    rail.position.set(xRail, 0.16, -0.15);
    moderatorGroup.add(rail);
  }
  const carriageGroup = new THREE.Group();
  const carriageSled = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.14, 0.56), mats.darkAnodized);
  carriageSled.position.set(0, 0.24, 0);
  carriageGroup.add(carriageSled);

  const paraffinSlab = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.74, 0.58), mats.paraffinWax);
  paraffinSlab.position.set(0, beamY - 0.04, 0);
  carriageGroup.add(paraffinSlab);
  carriageGroup.position.set(-2.07, 0, beamZ);
  moderatorGroup.add(carriageGroup);

  tagPartGroup(moderatorGroup, "paraffin-moderator");
  root.add(moderatorGroup);

  // Parallel-Plate ²³⁵U₃O₈ Fission Ionization Chamber
  const chamberGroup = new THREE.Group();
  const chX = -0.86;
  const chStand = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.44, 0.76), mats.darkAnodized);
  chStand.position.set(chX, 0.22, beamZ);
  chamberGroup.add(chStand);

  const chShellFull = new THREE.Mesh(
    new THREE.CylinderGeometry(0.46, 0.46, 0.92, 32),
    mats.stainlessSteel,
  );
  chShellFull.rotation.z = Math.PI / 2;
  chShellFull.position.set(chX, beamY, beamZ);
  chamberGroup.add(chShellFull);

  const chShellCut = new THREE.Mesh(
    new THREE.CylinderGeometry(0.46, 0.46, 0.92, 32, 1, true, Math.PI * 0.4, Math.PI * 1.2),
    new THREE.MeshStandardMaterial({
      color: 0xcbd5e1,
      roughness: 0.26,
      metalness: 0.86,
      side: THREE.DoubleSide,
    }),
  );
  chShellCut.rotation.z = Math.PI / 2;
  chShellCut.position.set(chX, beamY, beamZ);
  chamberGroup.add(chShellCut);

  // Parallel electrode discs: U₃O₈-coated cathode & collector anode
  const cathodePlate = new THREE.Mesh(
    new THREE.CylinderGeometry(0.35, 0.35, 0.03, 28),
    mats.brass,
  );
  cathodePlate.rotation.z = Math.PI / 2;
  cathodePlate.position.set(chX - 0.18, beamY, beamZ);
  chamberGroup.add(cathodePlate);

  const u235Coating = new THREE.Mesh(
    new THREE.CylinderGeometry(0.28, 0.28, 0.014, 28),
    mats.amberInsulator,
  );
  u235Coating.rotation.z = Math.PI / 2;
  u235Coating.position.set(chX - 0.16, beamY, beamZ);
  chamberGroup.add(u235Coating);

  const anodePlate = new THREE.Mesh(
    new THREE.CylinderGeometry(0.35, 0.35, 0.03, 28),
    mats.copperCoil,
  );
  anodePlate.rotation.z = Math.PI / 2;
  anodePlate.position.set(chX + 0.18, beamY, beamZ);
  chamberGroup.add(anodePlate);

  tagPartGroup(chamberGroup, "ionization-chamber");
  root.add(chamberGroup);

  // Preamplifier + BNC + Digital Storage Oscilloscope
  const scopeGroup = new THREE.Group();
  const preampBox = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.22, 0.28), mats.brass);
  preampBox.position.set(chX, beamY + 0.54, beamZ);
  scopeGroup.add(preampBox);

  const dsoChassis = createInstrumentChassis(1.68, 1.06, 1.05, 0x052e16);
  dsoChassis.position.set(-2.05, 0, -1.55);
  scopeGroup.add(dsoChassis);

  const dsoBnc = createBncCable(
    [
      [chX, beamY + 0.56, beamZ - 0.14],
      [-1.35, 1.12, -0.75],
      [-1.85, 0.58, -1.02],
    ],
    0.028,
    0x0f172a,
  );
  scopeGroup.add(dsoBnc);
  tagPartGroup(scopeGroup, "preamp-oscilloscope");
  root.add(scopeGroup);

  const beamPool = createInstancedParticlePool(84, 0.032, 0xf59e0b, 10);
  beamPool.mesh.userData.partId = "paraffin-moderator";
  root.add(beamPool.mesh);

  // =========================================================================
  // STATION 2 (Right, X = +2.15): 5×5 ²³⁵U Fuel Rod Lattice + Control Rods
  // =========================================================================
  const latticeOrigin = { x: 2.15, z: 0.1 };
  const latticeGroup = new THREE.Group();

  const tankBase = new THREE.Mesh(new THREE.CylinderGeometry(1.22, 1.28, 0.18, 36), mats.darkAnodized);
  tankBase.position.set(latticeOrigin.x, 0.09, latticeOrigin.z);
  latticeGroup.add(tankBase);

  const tankWallFull = new THREE.Mesh(
    new THREE.CylinderGeometry(1.16, 1.16, 1.48, 36, 1, true),
    mats.stainlessSteel,
  );
  tankWallFull.position.set(latticeOrigin.x, 0.88, latticeOrigin.z);
  latticeGroup.add(tankWallFull);

  const tankWallCut = new THREE.Mesh(
    new THREE.CylinderGeometry(1.16, 1.16, 1.48, 36, 1, true, Math.PI * 0.36, Math.PI * 1.28),
    new THREE.MeshStandardMaterial({
      color: 0xcbd5e1,
      roughness: 0.28,
      metalness: 0.84,
      side: THREE.DoubleSide,
    }),
  );
  tankWallCut.position.set(latticeOrigin.x, 0.88, latticeOrigin.z);
  latticeGroup.add(tankWallCut);

  const waterModerator = new THREE.Mesh(
    new THREE.CylinderGeometry(1.11, 1.11, 1.34, 32),
    new THREE.MeshPhysicalMaterial({
      color: 0x0284c7,
      transparent: true,
      opacity: 0.22,
      roughness: 0.08,
      depthWrite: false,
    }),
  );
  waterModerator.position.set(latticeOrigin.x, 0.84, latticeOrigin.z);
  latticeGroup.add(waterModerator);

  // 25 (5×5) Zircaloy-clad ²³⁵U Fuel Pins
  const pinCoords = getFuelPinLocalCoords();
  const pinGeo = new THREE.CylinderGeometry(0.052, 0.052, 1.26, 14);
  const fuelPinMats: THREE.MeshStandardMaterial[] = [];
  for (const pc of pinCoords) {
    const pMat = new THREE.MeshStandardMaterial({
      color: 0xd4a44c,
      emissive: 0x0ea5e9,
      emissiveIntensity: 0.08,
      roughness: 0.32,
      metalness: 0.78,
    });
    fuelPinMats.push(pMat);
    const pinMesh = new THREE.Mesh(pinGeo, pMat);
    pinMesh.position.set(latticeOrigin.x + pc.x, 0.82, latticeOrigin.z + pc.z);
    latticeGroup.add(pinMesh);
  }

  tagPartGroup(latticeGroup, "fuel-rod-lattice");
  root.add(latticeGroup);

  // Movable Boron/Cadmium Control Rod Spider Assembly
  const controlSpiderGroup = new THREE.Group();
  const spiderPlate = new THREE.Mesh(new THREE.CylinderGeometry(0.76, 0.76, 0.07, 24), mats.darkAnodized);
  spiderPlate.position.set(0, 1.28, 0);
  controlSpiderGroup.add(spiderPlate);

  const driveStem = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.55, 14), mats.benchRail);
  driveStem.position.set(0, 1.56, 0);
  controlSpiderGroup.add(driveStem);

  const rodGeo = new THREE.CylinderGeometry(0.038, 0.038, 1.18, 12);
  const absorberMat = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    roughness: 0.4,
    metalness: 0.65,
  });
  // 16 interstitial control absorber rods between the 5×5 fuel pins
  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < 4; c++) {
      const rx = (c - 1.5) * 0.34;
      const rz = (r - 1.5) * 0.34;
      const rod = new THREE.Mesh(rodGeo, absorberMat);
      rod.position.set(rx, 0.68, rz);
      controlSpiderGroup.add(rod);
    }
  }
  controlSpiderGroup.position.set(latticeOrigin.x, 0.42, latticeOrigin.z);
  tagPartGroup(controlSpiderGroup, "control-rod-spider");
  root.add(controlSpiderGroup);

  // 320-Capacity Multi-Generation Lattice Neutron Pool
  const latticePool = createInstancedParticlePool(320, 0.03, 0x38bdf8, 8);
  latticePool.mesh.userData.partId = "fuel-rod-lattice";
  root.add(latticePool.mesh);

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
    if (clamped < 0.25) {
      // Slide paraffin carriage completely out of the neutron beam along the guide rails!
      carriageGroup.position.z = -0.68;
      paraffinSlab.scale.x = 0.25;
    } else {
      const engageFrac = Math.min(1, clamped / 2.0);
      carriageGroup.position.z = -0.68 + engageFrac * (beamZ + 0.68);
      paraffinSlab.scale.x = 0.22 + (clamped / 12) * 0.95;
    }
  }

  function setControlRodInsertion(pct: number): void {
    const clamped = clampParameter(pct, 0, 100);
    live.controlRodInsertionPct = clamped;
    // 0% inserted -> lifted high above core (+0.96); 100% inserted -> fully seated (+0.12)
    controlSpiderGroup.position.y = 0.96 - (clamped / 100) * 0.84;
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

  function setSelectedPart(partId: string | null): void {
    const map: Record<string, [number, number, number, number]> = {
      "am-be-source": [-3.35, 0.08, beamZ, 1.05],
      "paraffin-moderator": [-2.07, 0.08, carriageGroup.position.z, 0.95],
      "ionization-chamber": [chX, 0.08, beamZ, 1.1],
      "preamp-oscilloscope": [-2.05, 0.08, -1.55, 1.65],
      "fuel-rod-lattice": [latticeOrigin.x, 0.08, latticeOrigin.z, 2.15],
      "control-rod-spider": [latticeOrigin.x, 1.48, latticeOrigin.z, 1.45],
    };
    const spec = partId ? map[partId] : undefined;
    if (!spec) {
      halo.visible = false;
      return;
    }
    halo.visible = true;
    halo.position.set(spec[0], spec[1], spec[2]);
    halo.scale.setScalar(spec[3]);
  }

  let latticeState: FissionLatticeState = createInitialFissionLatticeState(235092);
  let lastUiNotify = 0;

  const fastColor = new THREE.Color(0xf59e0b);
  const thermalColor = new THREE.Color(0x38bdf8);
  const fragmentColor = new THREE.Color(0xfb7185);

  function onFrame(dt: number, elapsedSec: number): void {
    // 1) Animate Hahn–Frisch beam neutrons & fission fragment tracks inside parallel-plate chamber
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

    // Back-to-back ~168 MeV heavy fission fragments between parallel plates when thermalized!
    if (xMod >= 1.0) {
      const burstCount = Math.min(36, Math.round(xMod * 3));
      for (let b = 0; b < burstCount; b++) {
        const u = (elapsedSec * 3.6 + b / burstCount) % 1;
        const dir = b % 2 === 0 ? 1 : -1;
        const fx = chX - 0.14 + u * 0.28;
        const fy = beamY + dir * u * 0.24 * Math.sin(b * 1.7);
        const fz = beamZ + dir * u * 0.24 * Math.cos(b * 1.7);
        beamPool.setParticle(idx++, fx, fy, fz, 1.35 * (1 - u * 0.4), fragmentColor);
      }
    }
    beamPool.hideFrom(idx);
    beamPool.commit(idx);

    // 2) Step 5×5 Fuel Rod Lattice multi-generation neutrons at 60 FPS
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
