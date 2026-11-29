import * as THREE from "three";
import {
  createBoltedFlangeRing,
  createInstancedParticlePool,
  createLabMaterialPalette,
  createOpticalBench,
  tagPartGroup,
} from "../../core/hardware-primitives";
import type { BuiltV3Scene } from "../../core/webgl-stage";
import {
  TOKAMAK_MAJOR_RADIUS,
  TOKAMAK_NEUTRON_POOL_COUNT,
  TOKAMAK_PLASMA_ION_COUNT,
  TOKAMAK_VESSEL_MINOR_RADIUS,
  computeTokamakEquilibrium,
  createInitialTokamakParticleState,
  stepTokamakParticles,
  type TokamakEquilibriumResult,
  type TokamakReactionChannel,
} from "../../physics/tokamak-engine";

export interface TokamakLiveParams {
  readonly channel: TokamakReactionChannel;
  readonly magneticFieldT: number;
  readonly heatingPowerMW: number;
  readonly density20: number;
}

export interface TokamakSceneHandles extends BuiltV3Scene {
  readonly updateLiveParams: (params: TokamakLiveParams) => void;
  readonly plasmaIonMesh: THREE.InstancedMesh;
  readonly fusionNeutronMesh: THREE.InstancedMesh;
}

/** Builds a closed 3D Princeton D-coil loop centered around a poloidal slice at phi = 0 */
function createDCoilGeometry(): THREE.TubeGeometry {
  const pts: THREE.Vector3[] = [];
  const rIn = 0.96;
  const rOut = 3.12;
  const yCenter = 0.98;
  const halfH = 1.24;
  // Straight inboard vertical leg along Central Solenoid
  pts.push(new THREE.Vector3(rIn, yCenter - halfH, 0));
  pts.push(new THREE.Vector3(rIn, yCenter, 0));
  pts.push(new THREE.Vector3(rIn, yCenter + halfH, 0));
  // Curved D-arch around top, outboard, and bottom
  const arcSteps = 18;
  for (let i = 1; i <= arcSteps; i++) {
    const t = -Math.PI / 2 + (i / (arcSteps + 1)) * Math.PI;
    // Map t in (-pi/2 .. +pi/2) from top -> outboard -> bottom
    const ang = Math.PI / 2 - (i / (arcSteps + 1)) * Math.PI;
    const x = rIn + (rOut - rIn) * Math.cos(ang);
    const y = yCenter + halfH * 1.08 * Math.sin(ang);
    pts.push(new THREE.Vector3(x, y, 0));
    void t;
  }
  const curve = new THREE.CatmullRomCurve3(pts, true, "catmullrom", 0.35);
  return new THREE.TubeGeometry(curve, 52, 0.085, 10, true);
}

export function buildTokamakScene(): TokamakSceneHandles {
  const root = new THREE.Group();
  const mats = createLabMaterialPalette();

  // Reactor hall optical/bioshield base
  root.add(createOpticalBench(9.2, 7.2, 0));
  const cryostatRing = new THREE.Mesh(
    new THREE.CylinderGeometry(3.45, 3.6, 0.18, 48),
    mats.concreteShield,
  );
  cryostatRing.position.set(0, 0.09, 0);
  root.add(cryostatRing);

  let currentEq: TokamakEquilibriumResult = computeTokamakEquilibrium({
    channel: "D_T",
    magneticFieldT: 4.8,
    heatingPowerMW: 45,
    density20: 1.0,
  });

  // =========================================================================
  // 1. CENTRAL SOLENOID (CS) — Trục biến áp cảm ứng dòng plasma ở tâm xuyến
  // =========================================================================
  const csGroup = new THREE.Group();
  const csCore = new THREE.Mesh(
    new THREE.CylinderGeometry(0.68, 0.68, 2.55, 32),
    mats.stainlessSteel,
  );
  csCore.position.set(0, 1.28, 0);
  csGroup.add(csCore);

  for (let k = 0; k < 7; k++) {
    const pancake = new THREE.Mesh(
      new THREE.TorusGeometry(0.72, 0.075, 12, 36),
      k % 2 === 0 ? mats.copperCoil : mats.superconductorBlue,
    );
    pancake.rotation.x = Math.PI / 2;
    pancake.position.set(0, 0.38 + k * 0.3, 0);
    csGroup.add(pancake);
  }
  tagPartGroup(csGroup, "central-solenoid");
  root.add(csGroup);

  // =========================================================================
  // 2. STAINLESS TORUS VACUUM VESSEL & TUNGSTEN DIVERTER (Full vs 270° Cutaway)
  // =========================================================================
  const vesselGroup = new THREE.Group();
  const yAxis = 0.98;
  const vesselMat = new THREE.MeshStandardMaterial({
    color: 0xcbd5e1,
    roughness: 0.28,
    metalness: 0.85,
    side: THREE.DoubleSide,
  });

  const vesselFull = new THREE.Mesh(
    new THREE.TorusGeometry(TOKAMAK_MAJOR_RADIUS, TOKAMAK_VESSEL_MINOR_RADIUS + 0.05, 28, 64),
    vesselMat,
  );
  vesselFull.rotation.x = Math.PI / 2;
  vesselFull.scale.set(1, 1, 1.24); // Vertical elongation in world Y after X-rotation
  vesselFull.position.set(0, yAxis, 0);
  vesselGroup.add(vesselFull);

  // 270° Cutaway Torus (leaves front-right quadrant [0 .. pi/2] open to camera!)
  const vesselCut = new THREE.Mesh(
    new THREE.TorusGeometry(
      TOKAMAK_MAJOR_RADIUS,
      TOKAMAK_VESSEL_MINOR_RADIUS + 0.05,
      28,
      54,
      Math.PI * 1.5,
    ),
    vesselMat,
  );
  vesselCut.rotation.x = Math.PI / 2;
  vesselCut.rotation.z = Math.PI * 0.5;
  vesselCut.scale.set(1, 1, 1.24);
  vesselCut.position.set(0, yAxis, 0);
  vesselGroup.add(vesselCut);

  // Lower Tungsten Diverter trough ring at bottom of vessel
  const diverterArc = new THREE.Mesh(
    new THREE.TorusGeometry(TOKAMAK_MAJOR_RADIUS, 0.13, 14, 52, Math.PI * 1.5),
    mats.darkAnodized,
  );
  diverterArc.rotation.x = Math.PI / 2;
  diverterArc.rotation.z = Math.PI * 0.5;
  diverterArc.position.set(0, yAxis - 0.78, 0);
  vesselGroup.add(diverterArc);

  tagPartGroup(vesselGroup, "vacuum-vessel-diverter");
  root.add(vesselGroup);

  // =========================================================================
  // 3. LITHIUM BREEDING BLANKET — Tấm chăn Lithium hấp thụ neutron 14,1 MeV
  // =========================================================================
  const blanketGroup = new THREE.Group();
  const blanketMat = new THREE.MeshStandardMaterial({
    color: 0xd97706,
    emissive: 0xb45309,
    emissiveIntensity: 0.22,
    roughness: 0.38,
    metalness: 0.55,
    side: THREE.DoubleSide,
  });
  const blanketCut = new THREE.Mesh(
    new THREE.TorusGeometry(
      TOKAMAK_MAJOR_RADIUS,
      TOKAMAK_VESSEL_MINOR_RADIUS - 0.02,
      24,
      48,
      Math.PI * 1.5,
    ),
    blanketMat,
  );
  blanketCut.rotation.x = Math.PI / 2;
  blanketCut.rotation.z = Math.PI * 0.5;
  blanketCut.scale.set(1, 1, 1.22);
  blanketCut.position.set(0, yAxis, 0);
  blanketGroup.add(blanketCut);
  tagPartGroup(blanketGroup, "lithium-blanket");
  root.add(blanketGroup);

  // =========================================================================
  // 4. 16 D-SHAPED TOROIDAL FIELD (TF) COILS & 6 POLOIDAL FIELD (PF) RINGS
  // =========================================================================
  const coilsGroup = new THREE.Group();
  const dCoilGeo = createDCoilGeometry();
  const frontQuadrantCoils: THREE.Mesh[] = [];

  for (let c = 0; c < 16; c++) {
    const phi = (c / 16) * Math.PI * 2;
    const coilMat = c % 2 === 0 ? mats.superconductorBlue : mats.copperCoil;
    const coilMesh = new THREE.Mesh(dCoilGeo, coilMat);
    // Rotate around world Y so coil sits at azimuthal angle phi
    coilMesh.rotation.y = -phi;
    coilsGroup.add(coilMesh);
    // Coils in front-right cutaway window (phi in [0.08 .. 1.48] rad) toggle with cutaway
    if (phi > 0.05 && phi < Math.PI * 0.48) {
      frontQuadrantCoils.push(coilMesh);
    }
  }

  // Horizontal Poloidal Field (PF) outer rings
  for (const [pfR, pfY] of [
    [3.32, 2.08],
    [3.48, 1.42],
    [3.48, 0.54],
    [3.28, 0.2],
    [1.85, 2.38],
    [1.85, 0.16],
  ]) {
    const pfRing = new THREE.Mesh(
      new THREE.TorusGeometry(pfR, 0.055, 12, 56),
      mats.copperCoil,
    );
    pfRing.rotation.x = Math.PI / 2;
    pfRing.position.set(0, pfY, 0);
    coilsGroup.add(pfRing);
  }
  tagPartGroup(coilsGroup, "tf-pf-coils");
  root.add(coilsGroup);

  // =========================================================================
  // 5. NEUTRAL BEAM INJECTOR (NBI) DUCT & ICRH RF ANTENNA PORT
  // =========================================================================
  const nbiGroup = new THREE.Group();
  const nbiBox = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.92, 0.86), mats.stainlessSteel);
  nbiBox.position.set(-3.75, 0.96, 0.72);
  nbiBox.rotation.y = 0.24;
  nbiGroup.add(nbiBox);

  const nbiDuct = new THREE.Mesh(
    new THREE.CylinderGeometry(0.24, 0.28, 1.35, 22),
    mats.darkAnodized,
  );
  nbiDuct.rotation.z = Math.PI / 2;
  nbiDuct.rotation.y = 0.24;
  nbiDuct.position.set(-2.72, 0.98, 0.48);
  nbiGroup.add(nbiDuct);

  const nbiFlange = createBoltedFlangeRing(0.36, 0.2, 0.09, 10);
  nbiFlange.rotation.y = Math.PI / 2 + 0.24;
  nbiFlange.position.set(-3.08, 0.98, 0.56);
  nbiGroup.add(nbiFlange);

  const nbiBeamGlowMat = new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.35,
    depthWrite: false,
  });
  const nbiBeamCone = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.18, 1.75, 18), nbiBeamGlowMat);
  nbiBeamCone.rotation.z = Math.PI / 2;
  nbiBeamCone.rotation.y = 0.24;
  nbiBeamCone.position.set(-2.2, 0.98, 0.35);
  nbiGroup.add(nbiBeamCone);

  // ICRH RF Antenna Port on back-right (-Z)
  const rfPort = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.56, 0.88), mats.brass);
  rfPort.position.set(0.15, 0.98, -3.12);
  nbiGroup.add(rfPort);

  tagPartGroup(nbiGroup, "nbi-rf-heating");
  root.add(nbiGroup);

  // =========================================================================
  // 6. >= 1,200 HELICAL PLASMA IONS (InstancedMesh) + 14.1 MeV NEUTRONS
  // =========================================================================
  const plasmaGroup = new THREE.Group();

  // Translucent pinched toroidal plasma core aura
  const plasmaAuraMat = new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.16,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const plasmaAura = new THREE.Mesh(
    new THREE.TorusGeometry(TOKAMAK_MAJOR_RADIUS, TOKAMAK_VESSEL_MINOR_RADIUS * 0.65, 22, 56),
    plasmaAuraMat,
  );
  plasmaAura.rotation.x = Math.PI / 2;
  plasmaAura.position.set(0, yAxis, 0);
  plasmaGroup.add(plasmaAura);

  // Visible helical magnetic field line guide (q = 2.25) showing B_tor + B_pol twist
  const fieldLinePts: THREE.Vector3[] = [];
  for (let s = 0; s <= 240; s++) {
    const phi = (s / 240) * Math.PI * 4;
    const theta = phi / 2.25;
    const rM = TOKAMAK_MAJOR_RADIUS + 0.38 * Math.cos(theta);
    fieldLinePts.push(
      new THREE.Vector3(rM * Math.cos(phi), yAxis + 0.46 * Math.sin(theta), rM * Math.sin(phi)),
    );
  }
  const fieldLine = new THREE.Line(
    new THREE.BufferGeometry().setFromPoints(fieldLinePts),
    new THREE.LineBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.42 }),
  );
  plasmaGroup.add(fieldLine);

  const ionPool = createInstancedParticlePool(TOKAMAK_PLASMA_ION_COUNT, 0.026, 0x38bdf8, 8);
  ionPool.mesh.userData.partId = "helical-plasma";
  plasmaGroup.add(ionPool.mesh);

  const neutronPool = createInstancedParticlePool(TOKAMAK_NEUTRON_POOL_COUNT, 0.032, 0xfef08a, 8);
  neutronPool.mesh.userData.partId = "lithium-blanket";
  plasmaGroup.add(neutronPool.mesh);

  tagPartGroup(plasmaGroup, "helical-plasma");
  root.add(plasmaGroup);

  const particleState = createInitialTokamakParticleState(
    TOKAMAK_PLASMA_ION_COUNT,
    TOKAMAK_NEUTRON_POOL_COUNT,
  );
  const ionCoords = new Float32Array(TOKAMAK_PLASMA_ION_COUNT * 3);

  const deuteriumColor = new THREE.Color(0x38bdf8);
  const tritiumColor = new THREE.Color(0xfb7185);
  const alphaHotColor = new THREE.Color(0xfde047);
  const neutronColor = new THREE.Color(0xfef08a);

  // Selection Halo
  const halo = new THREE.Mesh(
    new THREE.TorusGeometry(0.85, 0.024, 12, 56),
    new THREE.MeshBasicMaterial({ color: 0x38bdf8 }),
  );
  halo.rotation.x = Math.PI / 2;
  halo.visible = false;
  root.add(halo);

  function setCutaway(enabled: boolean): void {
    vesselFull.visible = !enabled;
    vesselCut.visible = enabled;
    blanketCut.visible = enabled;
    for (const c of frontQuadrantCoils) {
      c.visible = !enabled;
    }
  }
  setCutaway(true);

  function setSelectedPart(partId: string | null): void {
    const map: Record<string, [number, number, number, number]> = {
      "tf-pf-coils": [0, 0.22, 0, 3.9],
      "central-solenoid": [0, 1.25, 0, 0.95],
      "vacuum-vessel-diverter": [0, 0.25, 0, 2.85],
      "lithium-blanket": [1.85, 0.98, 0.55, 0.95],
      "nbi-rf-heating": [-3.2, 0.98, 0.55, 1.35],
      "helical-plasma": [0, 0.98, 0, 2.45],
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

  // Initialize particle matrices immediately so headless unit tests see >= 1,000 active instances
  stepTokamakParticles(particleState, 0.016, currentEq, ionCoords);
  for (let i = 0; i < TOKAMAK_PLASMA_ION_COUNT; i++) {
    const ion = particleState.ions[i];
    const col = ion.isSecondSpecies ? tritiumColor : deuteriumColor;
    ionPool.setParticle(i, ionCoords[i * 3], ionCoords[i * 3 + 1], ionCoords[i * 3 + 2], 1, col);
  }
  ionPool.commit(TOKAMAK_PLASMA_ION_COUNT);

  function onFrame(dt: number): void {
    stepTokamakParticles(particleState, dt, currentEq, ionCoords);

    const burning = currentEq.qGain >= 1.0;
    for (let i = 0; i < TOKAMAK_PLASMA_ION_COUNT; i++) {
      const ion = particleState.ions[i];
      const col =
        burning && i % 9 === 0
          ? alphaHotColor
          : ion.isSecondSpecies && currentEq.channel === "D_T"
            ? tritiumColor
            : deuteriumColor;
      ionPool.setParticle(
        i,
        ionCoords[i * 3],
        ionCoords[i * 3 + 1],
        ionCoords[i * 3 + 2],
        burning ? 1.08 : 0.92,
        col,
      );
    }
    ionPool.commit(TOKAMAK_PLASMA_ION_COUNT);

    // Update escaping 14.1 MeV fusion neutrons flying straight into Li blanket
    let activeN = 0;
    for (const n of particleState.neutrons) {
      if (!n.active) continue;
      neutronPool.setParticle(activeN++, n.x, n.y, n.z, 1.05, neutronColor);
    }
    neutronPool.hideFrom(activeN);
    neutronPool.commit(activeN);

    // Visual feedback for plasma pinch, NBI heating beam, and blanket thermal glow
    const pinchScale = currentEq.pinchRadiusNorm / 0.65;
    plasmaAura.scale.set(1, 1, 1.2 * pinchScale);
    plasmaAuraMat.opacity = 0.08 + Math.min(0.22, currentEq.temperatureMK / 650);
    nbiBeamGlowMat.opacity = 0.14 + (currentEq.heatingPowerMW / 60) * 0.45;
    blanketMat.emissiveIntensity = 0.12 + Math.min(0.95, currentEq.neutronWallPowerMW / 360);
  }

  return {
    root,
    onFrame,
    setCutaway,
    setSelectedPart,
    updateLiveParams(params) {
      currentEq = computeTokamakEquilibrium(params);
    },
    plasmaIonMesh: ionPool.mesh,
    fusionNeutronMesh: neutronPool.mesh,
  };
}
