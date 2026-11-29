import * as THREE from "three";
import {
  createBoltedFlangeRing,
  createCoaxialCable,
  createCollimatorBarrel,
  createExplodedRigController,
  createInstancedParticlePool,
  createInstrumentChassis,
  createLabMaterialPalette,
  createLeadShieldCastle,
  createOpticalBench,
  createViewPortWindow,
  tagPartGroup,
} from "../../core/hardware-primitives";
import type { BuiltV3Scene } from "../../core/webgl-stage";
import {
  computePenningIonPacketPositions,
  getPenningNuclideSpec,
  type PenningNuclideId,
  type PenningStationMode,
} from "../../physics/penning-gamma-engine";
import { PENNING_GAMMA_COMPONENTS } from "./parts";

export interface PenningGammaLiveParams {
  readonly stationMode: PenningStationMode;
  readonly nuclideId: PenningNuclideId;
  readonly magneticFieldT: number;
  readonly neutronFluxScale: number;
}

export interface PenningGammaSceneHandles extends BuiltV3Scene {
  readonly updateLiveParams: (params: PenningGammaLiveParams) => void;
}

function buildGoldHyperbolicRingGeo(): THREE.LatheGeometry {
  const pts: THREE.Vector2[] = [];
  for (let i = 0; i <= 16; i++) {
    const u = -1 + (2 * i) / 16;
    const z = u * 0.16;
    const rInner = Math.sqrt(0.24 * 0.24 + 2 * z * z);
    pts.push(new THREE.Vector2(rInner, z));
  }
  pts.push(new THREE.Vector2(0.36, 0.16));
  pts.push(new THREE.Vector2(0.36, -0.16));
  pts.push(pts[0].clone());
  const geo = new THREE.LatheGeometry(pts, 40);
  geo.rotateZ(Math.PI / 2);
  return geo;
}

function buildGoldHyperbolicEndcapGeo(sign: -1 | 1): THREE.LatheGeometry {
  const pts: THREE.Vector2[] = [];
  for (let i = 0; i <= 14; i++) {
    const r = (i / 14) * 0.23;
    const zHyper = Math.sqrt(0.19 * 0.19 + 0.5 * r * r);
    pts.push(new THREE.Vector2(r, sign * zHyper));
  }
  const zBack = sign * 0.34;
  pts.push(new THREE.Vector2(0.23, zBack));
  pts.push(new THREE.Vector2(0, zBack));
  const geo = new THREE.LatheGeometry(pts, 36);
  geo.rotateZ(Math.PI / 2);
  return geo;
}

function buildEpicycloidOrbitLine(center: { x: number; y: number; z: number }): THREE.Line {
  const pts: THREE.Vector3[] = [];
  const steps = 220;
  for (let i = 0; i <= steps; i++) {
    const t = (i / steps) * Math.PI * 2;
    const x = center.x + Math.sin(t * 3) * 0.05;
    const y = center.y + Math.cos(t * 9) * 0.145 + Math.cos(t) * 0.075;
    const z = center.z + Math.sin(t * 9) * 0.145 + Math.sin(t) * 0.075;
    pts.push(new THREE.Vector3(x, y, z));
  }
  return new THREE.Line(
    new THREE.BufferGeometry().setFromPoints(pts),
    new THREE.LineBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.52 }),
  );
}

export function buildPenningGammaScene(): PenningGammaSceneHandles {
  const root = new THREE.Group();
  const mats = createLabMaterialPalette();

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
  // STATION 1 (Left, X = -1.95): Cutaway Superconducting Cryostat & Solenoid
  // =========================================================================
  const solenoidGroup = new THREE.Group();
  const trapCenter = { x: -1.95, y: 1.05, z: 0 };

  for (const xOff of [-2.65, -1.25]) {
    const cradle = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.56, 1.38), mats.darkAnodized);
    cradle.position.set(xOff, 0.28, 0);
    solenoidGroup.add(cradle);
  }

  // LHe & LN2 cryogenic refill turrets on top of cryostat
  for (const [tx, tz, rTop] of [
    [-2.38, -0.18, 0.14],
    [-1.52, -0.18, 0.11],
  ] as const) {
    const turret = new THREE.Mesh(
      new THREE.CylinderGeometry(rTop, rTop * 1.25, 0.62, 20),
      mats.stainlessSteel,
    );
    turret.position.set(tx, 2.04, tz);
    solenoidGroup.add(turret);

    const cap = createBoltedFlangeRing(rTop * 1.45, rTop * 0.55, 0.05, 8);
    cap.rotation.x = Math.PI / 2;
    cap.position.set(tx, 2.36, tz);
    solenoidGroup.add(cap);
  }

  const solenoidFull = new THREE.Group();
  const outerCryoFull = new THREE.Mesh(
    new THREE.CylinderGeometry(0.8, 0.8, 1.88, 40, 1, true),
    mats.superconductorBlue,
  );
  outerCryoFull.rotation.z = Math.PI / 2;
  outerCryoFull.position.set(trapCenter.x, trapCenter.y, trapCenter.z);
  solenoidFull.add(outerCryoFull);

  const uhvTubeFull = new THREE.Mesh(
    new THREE.CylinderGeometry(0.45, 0.45, 2.2, 32, 1, true),
    mats.stainlessSteel,
  );
  uhvTubeFull.rotation.z = Math.PI / 2;
  uhvTubeFull.position.set(trapCenter.x, trapCenter.y, trapCenter.z);
  solenoidFull.add(uhvTubeFull);

  const frontPort = createViewPortWindow(0.24, 0.06, 8, 0xd4a44c);
  frontPort.position.set(trapCenter.x, trapCenter.y, 0.82);
  solenoidFull.add(frontPort);
  solenoidGroup.add(solenoidFull);

  const solenoidCut = new THREE.Group();
  const cutArcStart = Math.PI * 0.42;
  const cutArcLen = Math.PI * 1.18;

  const outerCryoCut = new THREE.Mesh(
    new THREE.CylinderGeometry(0.8, 0.8, 1.88, 40, 1, true, cutArcStart, cutArcLen),
    new THREE.MeshStandardMaterial({
      color: 0x1d4ed8,
      roughness: 0.32,
      metalness: 0.74,
      side: THREE.DoubleSide,
    }),
  );
  outerCryoCut.rotation.z = Math.PI / 2;
  outerCryoCut.position.set(trapCenter.x, trapCenter.y, trapCenter.z);
  solenoidCut.add(outerCryoCut);

  // 77 K Copper thermal radiation shield
  const copperShieldCut = new THREE.Mesh(
    new THREE.CylinderGeometry(0.71, 0.71, 1.72, 36, 1, true, cutArcStart, cutArcLen),
    new THREE.MeshStandardMaterial({
      color: 0xd97706,
      roughness: 0.3,
      metalness: 0.86,
      side: THREE.DoubleSide,
    }),
  );
  copperShieldCut.rotation.z = Math.PI / 2;
  copperShieldCut.position.set(trapCenter.x, trapCenter.y, trapCenter.z);
  solenoidCut.add(copperShieldCut);

  // Segmented NbTi superconducting solenoid winding spools
  const nbtiMat = new THREE.MeshStandardMaterial({
    color: 0xb45309,
    roughness: 0.26,
    metalness: 0.88,
    side: THREE.DoubleSide,
  });
  for (const xSpool of [-0.52, -0.18, 0.18, 0.52]) {
    const spool = new THREE.Mesh(
      new THREE.CylinderGeometry(0.61, 0.61, 0.26, 32, 1, false, cutArcStart, cutArcLen),
      nbtiMat,
    );
    spool.rotation.z = Math.PI / 2;
    spool.position.set(trapCenter.x + xSpool, trapCenter.y, trapCenter.z);
    solenoidCut.add(spool);
  }

  const uhvTubeCut = new THREE.Mesh(
    new THREE.CylinderGeometry(0.45, 0.45, 2.2, 32, 1, true, cutArcStart, cutArcLen),
    new THREE.MeshStandardMaterial({
      color: 0xcbd5e1,
      roughness: 0.24,
      metalness: 0.88,
      side: THREE.DoubleSide,
    }),
  );
  uhvTubeCut.rotation.z = Math.PI / 2;
  uhvTubeCut.position.set(trapCenter.x, trapCenter.y, trapCenter.z);
  solenoidCut.add(uhvTubeCut);
  solenoidGroup.add(solenoidCut);

  for (const xFlange of [-3.06, -0.84]) {
    const flange = createBoltedFlangeRing(0.56, 0.22, 0.1, 12);
    flange.rotation.y = Math.PI / 2;
    flange.position.set(xFlange, trapCenter.y, trapCenter.z);
    solenoidGroup.add(flange);
  }

  tagPartGroup(solenoidGroup, "superconducting-solenoid");
  root.add(solenoidGroup);

  // =========================================================================
  // 3 GOLD-PLATED HYPERBOLIC ELECTRODES (1 Ring + 2 Endcaps) + EPICYCLOID IONS
  // =========================================================================
  const electrodeGroup = new THREE.Group();
  const goldPlateMat = new THREE.MeshStandardMaterial({
    color: 0xfbbf24,
    emissive: 0x78350f,
    emissiveIntensity: 0.12,
    roughness: 0.16,
    metalness: 0.92,
    side: THREE.DoubleSide,
  });
  const sapphireMat = new THREE.MeshStandardMaterial({
    color: 0xe0f2fe,
    roughness: 0.18,
    metalness: 0.08,
  });

  // Central Ring Electrode (-U_0 / 2)
  const ringElectrode = new THREE.Mesh(buildGoldHyperbolicRingGeo(), goldPlateMat);
  ringElectrode.position.set(trapCenter.x, trapCenter.y, trapCenter.z);
  electrodeGroup.add(ringElectrode);

  // 2 Hyperbolic Endcaps (+U_0 / 2)
  const leftEndcap = new THREE.Mesh(buildGoldHyperbolicEndcapGeo(-1), goldPlateMat);
  leftEndcap.position.set(trapCenter.x, trapCenter.y, trapCenter.z);
  electrodeGroup.add(leftEndcap);

  const rightEndcap = new THREE.Mesh(buildGoldHyperbolicEndcapGeo(1), goldPlateMat);
  rightEndcap.position.set(trapCenter.x, trapCenter.y, trapCenter.z);
  electrodeGroup.add(rightEndcap);

  // Sapphire insulating tie-rods holding the 3 hyperbolic electrodes
  for (const ang of [Math.PI * 0.25, Math.PI * 0.75, Math.PI * 1.25, Math.PI * 1.75]) {
    const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.76, 10), sapphireMat);
    rod.rotation.z = Math.PI / 2;
    rod.position.set(
      trapCenter.x,
      trapCenter.y + Math.sin(ang) * 0.37,
      trapCenter.z + Math.cos(ang) * 0.37,
    );
    electrodeGroup.add(rod);
  }

  const epicycloidOrbit = buildEpicycloidOrbitLine(trapCenter);
  electrodeGroup.add(epicycloidOrbit);

  const ionPool = createInstancedParticlePool(72, 0.026, 0x38bdf8, 10);
  ionPool.mesh.userData.partId = "hyperbolic-electrodes";
  electrodeGroup.add(ionPool.mesh);

  tagPartGroup(electrodeGroup, "hyperbolic-electrodes");
  root.add(electrodeGroup);

  // =========================================================================
  // FT-ICR CYCLOTRON COUNTER + COAXIAL BNC PICKUP CABLE
  // =========================================================================
  const counterGroup = new THREE.Group();
  const counterChassis = createInstrumentChassis(1.62, 1.04, 1.05, 0x082f49);
  counterChassis.position.set(-2.45, 0, -1.55);
  counterGroup.add(counterChassis);

  const pickupBnc = createCoaxialCable(
    [
      [-1.95, 1.52, -0.34],
      [-2.18, 1.24, -0.88],
      [-2.38, 0.62, -1.02],
    ],
    0.026,
    0x0284c7,
  );
  counterGroup.add(pickupBnc);
  tagPartGroup(counterGroup, "cyclotron-counter");
  root.add(counterGroup);

  // =========================================================================
  // STATION 2 (Right): Chadwick–Goldhaber ¹₁H(n, γ)²₁H + LN₂ HPGe + Lead Castle
  // =========================================================================
  const collimatorGroup = new THREE.Group();
  const neutronBarrel = createCollimatorBarrel(0.95, 0.34, 0.065);
  neutronBarrel.position.set(0.55, 0.86, 0.38);
  collimatorGroup.add(neutronBarrel);

  const pigPedestal = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.5, 0.68), mats.darkAnodized);
  pigPedestal.position.set(0.55, 0.25, 0.38);
  collimatorGroup.add(pigPedestal);
  tagPartGroup(collimatorGroup, "thermal-neutron-collimator");
  root.add(collimatorGroup);

  const targetGroup = new THREE.Group();
  const targetStand = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.14, 0.58, 18), mats.benchRail);
  targetStand.position.set(1.78, 0.29, 0.38);
  targetGroup.add(targetStand);

  const hydrogenCell = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.56, 28), mats.paraffinWax);
  hydrogenCell.position.set(1.78, 0.86, 0.38);
  targetGroup.add(hydrogenCell);

  const neutronGammaPool = createInstancedParticlePool(64, 0.03, 0x38bdf8, 10);
  targetGroup.add(neutronGammaPool.mesh);
  tagPartGroup(targetGroup, "hydrogen-target");
  root.add(targetGroup);

  // LN2 Dewar-cooled HPGe Detector inside Interlocking Lead Shield Castle + NIM/MCA
  const detectorGroup = new THREE.Group();
  const detX = 2.98;
  const detY = 0.86;
  const detZ = 0.38;

  const detStand = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.44, 0.72), mats.darkAnodized);
  detStand.position.set(detX - 0.05, 0.22, detZ);
  detectorGroup.add(detStand);

  const leadCastleFull = createLeadShieldCastle(0.22, 1.02, 5, false);
  leadCastleFull.rotation.z = -Math.PI / 2;
  leadCastleFull.position.set(detX - 0.52, detY, detZ);
  detectorGroup.add(leadCastleFull);

  const leadCastleCut = createLeadShieldCastle(0.22, 1.02, 5, true);
  leadCastleCut.rotation.z = -Math.PI / 2;
  leadCastleCut.rotation.x = -Math.PI * 0.12;
  leadCastleCut.position.set(detX - 0.52, detY, detZ);
  detectorGroup.add(leadCastleCut);

  // Coaxial HPGe high-purity Germanium crystal capsule (77 K)
  const hpgeCrystal = new THREE.Mesh(
    new THREE.CylinderGeometry(0.19, 0.19, 0.38, 28),
    new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0284c7,
      emissiveIntensity: 0.52,
      roughness: 0.14,
      metalness: 0.35,
    }),
  );
  hpgeCrystal.rotation.z = Math.PI / 2;
  hpgeCrystal.position.set(detX - 0.22, detY, detZ);
  detectorGroup.add(hpgeCrystal);

  const preampHead = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.17, 0.42, 22), mats.brass);
  preampHead.rotation.z = Math.PI / 2;
  preampHead.position.set(detX + 0.18, detY, detZ);
  detectorGroup.add(preampHead);

  // Copper Cold-Finger + Stainless Steel Liquid-Nitrogen (LN2) Cryogenic Dewar
  const coldFingerElbow = new THREE.Mesh(
    new THREE.CylinderGeometry(0.055, 0.055, 0.62, 16),
    mats.copperCoil,
  );
  coldFingerElbow.rotation.z = Math.PI / 3.2;
  coldFingerElbow.position.set(detX + 0.52, detY + 0.08, detZ - 0.12);
  detectorGroup.add(coldFingerElbow);

  const ln2Dewar = new THREE.Mesh(
    new THREE.CylinderGeometry(0.36, 0.38, 0.92, 32),
    mats.stainlessSteel,
  );
  ln2Dewar.position.set(detX + 0.78, 0.46, detZ - 0.24);
  detectorGroup.add(ln2Dewar);

  const dewarNeck = new THREE.Mesh(
    new THREE.CylinderGeometry(0.11, 0.14, 0.28, 20),
    new THREE.MeshStandardMaterial({ color: 0xe0f2fe, roughness: 0.35, metalness: 0.6 }),
  );
  dewarNeck.position.set(detX + 0.78, 1.04, detZ - 0.24);
  detectorGroup.add(dewarNeck);

  // NIM / MCA Spectrometer Console + Dual Coaxial BNC Cables (Signal + HV Bias)
  const mcaChassis = createInstrumentChassis(1.68, 1.06, 1.05, 0x052e16);
  mcaChassis.position.set(2.35, 0, -1.55);
  detectorGroup.add(mcaChassis);

  const signalBnc = createCoaxialCable(
    [
      [detX + 0.38, detY, detZ - 0.08],
      [3.18, 0.68, -0.52],
      [2.58, 0.56, -1.02],
    ],
    0.026,
    0x0f172a,
  );
  detectorGroup.add(signalBnc);

  const hvBiasBnc = createCoaxialCable(
    [
      [detX + 0.36, detY - 0.09, detZ + 0.06],
      [3.02, 0.48, -0.62],
      [2.18, 0.42, -1.02],
    ],
    0.022,
    0xb45309,
  );
  detectorGroup.add(hvBiasBnc);

  tagPartGroup(detectorGroup, "shielded-gamma-detector");
  root.add(detectorGroup);

  // =========================================================================
  // EXPLODED RIG CONTROLLER
  // =========================================================================
  const partGroups: Record<string, THREE.Object3D> = {
    "superconducting-solenoid": solenoidGroup,
    "hyperbolic-electrodes": electrodeGroup,
    "cyclotron-counter": counterGroup,
    "thermal-neutron-collimator": collimatorGroup,
    "hydrogen-target": targetGroup,
    "shielded-gamma-detector": detectorGroup,
  };
  const explodedRig = createExplodedRigController(root, partGroups, PENNING_GAMMA_COMPONENTS);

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

  let activeSelectedId: string | null = null;
  function updateSelectionHalo(): void {
    const posMap: Record<string, [number, number, number, number]> = {
      "superconducting-solenoid": [-1.95, 0.12, 0, 2.2],
      "hyperbolic-electrodes": [-1.95, 1.05, 0, 0.72],
      "cyclotron-counter": [-2.45, 0.08, -1.55, 1.65],
      "thermal-neutron-collimator": [0.55, 0.12, 0.38, 1.05],
      "hydrogen-target": [1.78, 0.12, 0.38, 0.75],
      "shielded-gamma-detector": [3.15, 0.12, 0.18, 1.55],
    };
    const spec = activeSelectedId ? posMap[activeSelectedId] : undefined;
    if (!spec) {
      halo.visible = false;
      return;
    }
    const comp = PENNING_GAMMA_COMPONENTS.find((c) => c.id === activeSelectedId);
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
    epicycloidOrbit.rotation.x = elapsedSec * 0.45;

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
    setExploded(amount: number) {
      explodedRig.setExploded(amount);
      updateSelectionHalo();
    },
    updateLiveParams(params) {
      live.stationMode = params.stationMode;
      live.nuclideId = params.nuclideId;
      live.magneticFieldT = params.magneticFieldT;
      live.neutronFluxScale = params.neutronFluxScale;
    },
  };
}
