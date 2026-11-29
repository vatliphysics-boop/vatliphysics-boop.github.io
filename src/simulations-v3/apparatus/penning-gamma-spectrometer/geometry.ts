import * as THREE from "three";
import {
  createBncCable,
  createBoltedFlangeRing,
  createInstancedParticlePool,
  createInstrumentChassis,
  createLabMaterialPalette,
  createLeadCollimatorPig,
  createOpticalBench,
  tagPartGroup,
} from "../../core/hardware-primitives";
import type { BuiltV3Scene } from "../../core/webgl-stage";
import {
  computePenningIonPacketPositions,
  getPenningNuclideSpec,
  type PenningNuclideId,
  type PenningStationMode,
} from "../../physics/penning-gamma-engine";

export interface PenningGammaLiveParams {
  readonly stationMode: PenningStationMode;
  readonly nuclideId: PenningNuclideId;
  readonly magneticFieldT: number;
  readonly neutronFluxScale: number;
}

export interface PenningGammaSceneHandles extends BuiltV3Scene {
  readonly updateLiveParams: (params: PenningGammaLiveParams) => void;
}

export function buildPenningGammaScene(): PenningGammaSceneHandles {
  const root = new THREE.Group();
  const mats = createLabMaterialPalette();

  // Shared Optical Bench
  root.add(createOpticalBench(9.4, 4.8, 0));

  const live: {
    stationMode: PenningStationMode;
    nuclideId: PenningNuclideId;
    magneticFieldT: number;
    neutronFluxScale: number;
  } = {
    stationMode: "penning_trap",
    nuclideId: "Fe56",
    magneticFieldT: 7.0,
    neutronFluxScale: 1.0,
  };

  // =========================================================================
  // STATION 1 (Left, X = -1.95): Superconducting Solenoid + UHV Penning Trap
  // =========================================================================
  const solenoidGroup = new THREE.Group();
  const trapCenter = { x: -1.95, y: 1.05, z: 0 };

  // Support cradles on optical bench
  for (const xOff of [-2.65, -1.25]) {
    const cradle = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.56, 1.35), mats.darkAnodized);
    cradle.position.set(xOff, 0.28, 0);
    solenoidGroup.add(cradle);
  }

  // Liquid-Helium cryogenic turret on top of solenoid
  const cryoTower = new THREE.Mesh(
    new THREE.CylinderGeometry(0.16, 0.2, 0.62, 20),
    mats.stainlessSteel,
  );
  cryoTower.position.set(-2.35, 2.02, -0.18);
  solenoidGroup.add(cryoTower);

  // Full vs Cutaway Superconducting Solenoid Cryostat + Windings
  const solenoidFull = new THREE.Group();
  const outerCryoFull = new THREE.Mesh(
    new THREE.CylinderGeometry(0.78, 0.78, 1.85, 36, 1, true),
    mats.superconductorBlue,
  );
  outerCryoFull.rotation.z = Math.PI / 2;
  outerCryoFull.position.set(trapCenter.x, trapCenter.y, trapCenter.z);
  solenoidFull.add(outerCryoFull);

  const uhvTubeFull = new THREE.Mesh(
    new THREE.CylinderGeometry(0.46, 0.46, 2.18, 32, 1, true),
    mats.stainlessSteel,
  );
  uhvTubeFull.rotation.z = Math.PI / 2;
  uhvTubeFull.position.set(trapCenter.x, trapCenter.y, trapCenter.z);
  solenoidFull.add(uhvTubeFull);
  solenoidGroup.add(solenoidFull);

  const solenoidCut = new THREE.Group();
  const cutArcStart = Math.PI * 0.42;
  const cutArcLen = Math.PI * 1.18;
  const outerCryoCut = new THREE.Mesh(
    new THREE.CylinderGeometry(0.78, 0.78, 1.85, 36, 1, true, cutArcStart, cutArcLen),
    new THREE.MeshStandardMaterial({
      color: 0x1d4ed8,
      roughness: 0.34,
      metalness: 0.72,
      side: THREE.DoubleSide,
    }),
  );
  outerCryoCut.rotation.z = Math.PI / 2;
  outerCryoCut.position.set(trapCenter.x, trapCenter.y, trapCenter.z);
  solenoidCut.add(outerCryoCut);

  const coilWindingsCut = new THREE.Mesh(
    new THREE.CylinderGeometry(0.64, 0.64, 1.56, 32, 1, true, cutArcStart, cutArcLen),
    new THREE.MeshStandardMaterial({
      color: 0xc26a2d,
      roughness: 0.28,
      metalness: 0.84,
      side: THREE.DoubleSide,
    }),
  );
  coilWindingsCut.rotation.z = Math.PI / 2;
  coilWindingsCut.position.set(trapCenter.x, trapCenter.y, trapCenter.z);
  solenoidCut.add(coilWindingsCut);

  const uhvTubeCut = new THREE.Mesh(
    new THREE.CylinderGeometry(0.46, 0.46, 2.18, 32, 1, true, cutArcStart, cutArcLen),
    new THREE.MeshStandardMaterial({
      color: 0xcbd5e1,
      roughness: 0.26,
      metalness: 0.86,
      side: THREE.DoubleSide,
    }),
  );
  uhvTubeCut.rotation.z = Math.PI / 2;
  uhvTubeCut.position.set(trapCenter.x, trapCenter.y, trapCenter.z);
  solenoidCut.add(uhvTubeCut);
  solenoidGroup.add(solenoidCut);

  // ConFlat bolted vacuum flanges on both ends of UHV bore
  for (const xFlange of [-3.06, -0.84]) {
    const flange = createBoltedFlangeRing(0.56, 0.22, 0.1, 12);
    flange.rotation.y = Math.PI / 2;
    flange.position.set(xFlange, trapCenter.y, trapCenter.z);
    solenoidGroup.add(flange);
  }

  tagPartGroup(solenoidGroup, "superconducting-solenoid");
  root.add(solenoidGroup);

  // Hyperbolic Quadrupole Ring & Endcap Electrodes inside UHV Trap Center
  const electrodeGroup = new THREE.Group();
  const ringElectrode = new THREE.Mesh(
    new THREE.TorusGeometry(0.29, 0.055, 18, 40),
    mats.brass,
  );
  ringElectrode.rotation.y = Math.PI / 2;
  ringElectrode.position.set(trapCenter.x, trapCenter.y, trapCenter.z);
  electrodeGroup.add(ringElectrode);

  for (const dir of [-1, 1]) {
    const endcap = new THREE.Mesh(
      new THREE.SphereGeometry(0.24, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.44),
      mats.amberInsulator,
    );
    endcap.rotation.z = dir < 0 ? -Math.PI / 2 : Math.PI / 2;
    endcap.position.set(trapCenter.x + dir * 0.34, trapCenter.y, trapCenter.z);
    electrodeGroup.add(endcap);
  }
  tagPartGroup(electrodeGroup, "hyperbolic-electrodes");
  root.add(electrodeGroup);

  // Circulating Penning Trap Ion Packet (InstancedMesh)
  const ionPool = createInstancedParticlePool(72, 0.028, 0x38bdf8, 10);
  ionPool.mesh.userData.partId = "hyperbolic-electrodes";
  root.add(ionPool.mesh);

  // Digital Cyclotron Frequency Counter + Coaxial BNC Pickup Cable
  const counterGroup = new THREE.Group();
  const counterChassis = createInstrumentChassis(1.62, 1.04, 1.05, 0x082f49);
  counterChassis.position.set(-2.45, 0, -1.55);
  counterGroup.add(counterChassis);

  const pickupBnc = createBncCable(
    [
      [-1.95, 1.48, -0.32],
      [-2.15, 1.25, -0.88],
      [-2.35, 0.62, -1.02],
    ],
    0.026,
    0x0284c7,
  );
  counterGroup.add(pickupBnc);
  tagPartGroup(counterGroup, "cyclotron-counter");
  root.add(counterGroup);

  // =========================================================================
  // STATION 2 (Right, X = +0.55 .. +3.25): Chadwick–Goldhaber ¹₁H(n, γ)²₁H
  // =========================================================================
  const collimatorGroup = new THREE.Group();
  const pig = createLeadCollimatorPig(0.95, 0.36, 0.07);
  pig.position.set(0.55, 0.86, 0.38);
  collimatorGroup.add(pig);
  const pigPedestal = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.5, 0.68), mats.darkAnodized);
  pigPedestal.position.set(0.55, 0.25, 0.38);
  collimatorGroup.add(pigPedestal);
  tagPartGroup(collimatorGroup, "thermal-neutron-collimator");
  root.add(collimatorGroup);

  // Hydrogen-Rich Paraffin / Pure Water Target Cell
  const targetGroup = new THREE.Group();
  const targetStand = new THREE.Mesh(
    new THREE.CylinderGeometry(0.08, 0.14, 0.58, 18),
    mats.benchRail,
  );
  targetStand.position.set(1.78, 0.29, 0.38);
  targetGroup.add(targetStand);

  const hydrogenCell = new THREE.Mesh(
    new THREE.CylinderGeometry(0.28, 0.28, 0.56, 28),
    mats.paraffinWax,
  );
  hydrogenCell.position.set(1.78, 0.86, 0.38);
  targetGroup.add(hydrogenCell);
  tagPartGroup(targetGroup, "hydrogen-target");
  root.add(targetGroup);

  // Lead-Shielded NaI(Tl) / HPGe Scintillation Detector + PMT + MCA
  const detectorGroup = new THREE.Group();
  const detX = 2.98;
  const detY = 0.86;
  const detZ = 0.38;

  const detStand = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.48, 0.76), mats.darkAnodized);
  detStand.position.set(detX, 0.24, detZ);
  detectorGroup.add(detStand);

  const leadCastleFull = new THREE.Mesh(
    new THREE.CylinderGeometry(0.38, 0.38, 1.05, 28),
    mats.leadShield,
  );
  leadCastleFull.rotation.z = Math.PI / 2;
  leadCastleFull.position.set(detX, detY, detZ);
  detectorGroup.add(leadCastleFull);

  const leadCastleCut = new THREE.Mesh(
    new THREE.CylinderGeometry(0.38, 0.38, 1.05, 28, 1, true, cutArcStart, cutArcLen),
    new THREE.MeshStandardMaterial({
      color: 0x475569,
      roughness: 0.68,
      metalness: 0.52,
      side: THREE.DoubleSide,
    }),
  );
  leadCastleCut.rotation.z = Math.PI / 2;
  leadCastleCut.position.set(detX, detY, detZ);
  detectorGroup.add(leadCastleCut);

  // Scintillation / HPGe crystal + Photomultiplier Tube inside lead shield
  const crystalMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(0.22, 0.22, 0.38, 24),
    new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0284c7,
      emissiveIntensity: 0.55,
      roughness: 0.16,
    }),
  );
  crystalMesh.rotation.z = Math.PI / 2;
  crystalMesh.position.set(detX - 0.24, detY, detZ);
  detectorGroup.add(crystalMesh);

  const pmtTube = new THREE.Mesh(
    new THREE.CylinderGeometry(0.16, 0.19, 0.48, 22),
    mats.brass,
  );
  pmtTube.rotation.z = Math.PI / 2;
  pmtTube.position.set(detX + 0.2, detY, detZ);
  detectorGroup.add(pmtTube);

  const mcaChassis = createInstrumentChassis(1.65, 1.06, 1.05, 0x052e16);
  mcaChassis.position.set(2.35, 0, -1.55);
  detectorGroup.add(mcaChassis);

  const mcaBnc = createBncCable(
    [
      [detX + 0.45, detY, detZ],
      [3.35, 0.65, -0.45],
      [2.65, 0.55, -1.02],
    ],
    0.028,
    0x0f172a,
  );
  detectorGroup.add(mcaBnc);

  tagPartGroup(detectorGroup, "shielded-gamma-detector");
  root.add(detectorGroup);

  // Thermal Neutron Beam + 2.2246 MeV Gamma Photon Pool
  const neutronGammaPool = createInstancedParticlePool(64, 0.03, 0x38bdf8, 10);
  neutronGammaPool.mesh.userData.partId = "hydrogen-target";
  root.add(neutronGammaPool.mesh);

  // Selection Halo
  const halo = new THREE.Mesh(
    new THREE.TorusGeometry(0.56, 0.018, 12, 48),
    new THREE.MeshBasicMaterial({ color: 0x38bdf8 }),
  );
  halo.rotation.x = Math.PI / 2;
  halo.visible = false;
  root.add(halo);

  const ionColor = new THREE.Color(0x38bdf8);
  const heavyIonColor = new THREE.Color(0xfacc15);
  const neutronColor = new THREE.Color(0x7dd3fc);
  const gammaColor = new THREE.Color(0xfbbf24);

  function setCutaway(enabled: boolean): void {
    solenoidFull.visible = !enabled;
    solenoidCut.visible = enabled;
    leadCastleFull.visible = !enabled;
    leadCastleCut.visible = enabled;
  }
  setCutaway(true);

  function setSelectedPart(partId: string | null): void {
    const posMap: Record<string, [number, number, number, number]> = {
      "superconducting-solenoid": [-1.95, 0.12, 0, 2.2],
      "hyperbolic-electrodes": [-1.95, 1.05, 0, 0.72],
      "cyclotron-counter": [-2.45, 0.08, -1.55, 1.65],
      "thermal-neutron-collimator": [0.55, 0.12, 0.38, 1.05],
      "hydrogen-target": [1.78, 0.12, 0.38, 0.75],
      "shielded-gamma-detector": [2.98, 0.12, 0.38, 1.25],
    };
    const spec = partId ? posMap[partId] : undefined;
    if (!spec) {
      halo.visible = false;
      return;
    }
    halo.visible = true;
    halo.position.set(spec[0], spec[1], spec[2]);
    halo.scale.setScalar(spec[3]);
  }

  function onFrame(_dt: number, elapsedSec: number): void {
    const nuc = getPenningNuclideSpec(live.nuclideId);
    const zOverA = nuc.z / nuc.a;
    const pts = computePenningIonPacketPositions(
      72,
      elapsedSec,
      live.magneticFieldT,
      zOverA,
      trapCenter,
    );
    const activePenning = live.stationMode === "penning_trap";
    const col = nuc.a >= 56 ? heavyIonColor : ionColor;
    for (let i = 0; i < pts.length; i++) {
      const p = pts[i];
      ionPool.setParticle(i, p.x, p.y, p.z, activePenning ? 1.05 : 0.65, col);
    }
    ionPool.commit(pts.length);

    // Animate thermal neutrons (x: 1.08 -> 1.75) & emitted 2.2246 MeV gamma wavelets (x: 1.80 -> 2.75)
    const activeGammaCount = Math.min(64, Math.max(16, Math.round(32 * live.neutronFluxScale)));
    const half = Math.floor(activeGammaCount / 2);
    for (let i = 0; i < activeGammaCount; i++) {
      if (i < half) {
        const u = (elapsedSec * 0.95 + i / half) % 1;
        const x = 1.08 + u * 0.66;
        const y = 0.86 + Math.sin(i * 2.1) * 0.05;
        const z = 0.38 + Math.cos(i * 1.7) * 0.05;
        neutronGammaPool.setParticle(i, x, y, z, 0.88, neutronColor);
      } else {
        const j = i - half;
        const u = (elapsedSec * 2.4 + j / Math.max(1, activeGammaCount - half)) % 1;
        const x = 1.8 + u * 0.92;
        const spread = u * 0.12;
        const y = 0.86 + Math.sin(j * 2.7) * spread;
        const z = 0.38 + Math.cos(j * 2.3) * spread;
        neutronGammaPool.setParticle(i, x, y, z, 0.95, gammaColor);
      }
    }
    neutronGammaPool.hideFrom(activeGammaCount);
    neutronGammaPool.commit(activeGammaCount);
  }

  return {
    root,
    onFrame,
    setCutaway,
    setSelectedPart,
    updateLiveParams(params) {
      live.stationMode = params.stationMode;
      live.nuclideId = params.nuclideId;
      live.magneticFieldT = params.magneticFieldT;
      live.neutronFluxScale = params.neutronFluxScale;
    },
  };
}
