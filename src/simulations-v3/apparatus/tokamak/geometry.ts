import * as THREE from "three";
import {
  createBoltedFlangeRing,
  createExplodedRigController,
  createInstancedParticlePool,
  createLabMaterialPalette,
  createOpticalBench,
  createViewPortWindow,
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
import { TOKAMAK_COMPONENTS } from "./parts";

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

function createDCoilGeometry(): THREE.TubeGeometry {
  const pts: THREE.Vector3[] = [];
  const rIn = 0.96;
  const rOut = 3.12;
  const yCenter = 0.98;
  const halfH = 1.24;
  pts.push(new THREE.Vector3(rIn, yCenter - halfH, 0));
  pts.push(new THREE.Vector3(rIn, yCenter, 0));
  pts.push(new THREE.Vector3(rIn, yCenter + halfH, 0));
  const arcSteps = 18;
  for (let i = 1; i <= arcSteps; i++) {
    const ang = Math.PI / 2 - (i / (arcSteps + 1)) * Math.PI;
    const x = rIn + (rOut - rIn) * Math.cos(ang);
    const y = yCenter + halfH * 1.08 * Math.sin(ang);
    pts.push(new THREE.Vector3(x, y, 0));
  }
  const curve = new THREE.CatmullRomCurve3(pts, true, "catmullrom", 0.35);
  return new THREE.TubeGeometry(curve, 52, 0.085, 10, true);
}

function buildTangentialNbiUnit(
  mats: ReturnType<typeof createLabMaterialPalette>,
  glowMat: THREE.Material,
  posX: number,
  posZ: number,
  yawRad: number,
): THREE.Group {
  const unit = new THREE.Group();
  const box = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.84, 0.78), mats.stainlessSteel);
  box.position.set(-0.92, 0, 0);
  unit.add(box);

  const duct = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.26, 1.28, 22), mats.darkAnodized);
  duct.rotation.z = Math.PI / 2;
  duct.position.set(0.12, 0, 0);
  unit.add(duct);

  const cfFlange = createBoltedFlangeRing(0.34, 0.19, 0.08, 10);
  cfFlange.rotation.y = Math.PI / 2;
  cfFlange.position.set(-0.22, 0, 0);
  unit.add(cfFlange);

  const viewPort = createViewPortWindow(0.18, 0.05, 8, 0xd4a44c);
  viewPort.position.set(-0.88, 0.12, 0.41);
  unit.add(viewPort);

  const beamCone = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.16, 1.65, 16), glowMat);
  beamCone.rotation.z = Math.PI / 2;
  beamCone.position.set(0.62, 0, 0);
  unit.add(beamCone);

  unit.position.set(posX, 0.98, posZ);
  unit.rotation.y = yawRad;
  return unit;
}

export function buildTokamakScene(): TokamakSceneHandles {
  const root = new THREE.Group();
  const mats = createLabMaterialPalette();
  const yAxis = 0.98;

  root.add(createOpticalBench(9.4, 7.4, 0));
  const bioshieldBase = new THREE.Mesh(
    new THREE.CylinderGeometry(3.82, 3.96, 0.18, 48),
    mats.concreteShield,
  );
  bioshieldBase.position.set(0, 0.09, 0);
  root.add(bioshieldBase);

  let currentEq: TokamakEquilibriumResult = computeTokamakEquilibrium({
    channel: "D_T",
    magneticFieldT: 4.8,
    heatingPowerMW: 45,
    density20: 1.0,
  });

  // =========================================================================
  // 1. SEGMENTED CENTRAL SOLENOID (CS)
  // =========================================================================
  const csGroup = new THREE.Group();
  const csCore = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 2.58, 32), mats.stainlessSteel);
  csCore.position.set(0, 1.29, 0);
  csGroup.add(csCore);

  for (let k = 0; k < 6; k++) {
    const segCyl = new THREE.Mesh(
      new THREE.CylinderGeometry(0.76, 0.76, 0.28, 32),
      k % 2 === 0 ? mats.copperCoil : mats.superconductorBlue,
    );
    segCyl.position.set(0, 0.36 + k * 0.36, 0);
    csGroup.add(segCyl);

    const spacer = new THREE.Mesh(new THREE.CylinderGeometry(0.78, 0.78, 0.04, 32), mats.benchRail);
    spacer.position.set(0, 0.52 + k * 0.36, 0);
    csGroup.add(spacer);
  }

  // 4 Vertical Pre-Compression Tie-Rods
  for (let t = 0; t < 4; t++) {
    const ang = (t * Math.PI) / 2 + Math.PI / 4;
    const tieRod = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 2.65, 12), mats.benchRail);
    tieRod.position.set(Math.cos(ang) * 0.81, 1.32, Math.sin(ang) * 0.81);
    csGroup.add(tieRod);
  }

  tagPartGroup(csGroup, "central-solenoid");
  root.add(csGroup);

  // =========================================================================
  // 2. VACUUM VESSEL, INNER BERYLLIUM TILES & BOTTOM DIVERTOR CASSETTE
  // =========================================================================
  const vesselGroup = new THREE.Group();
  const vesselMat = new THREE.MeshStandardMaterial({
    color: 0xcbd5e1,
    roughness: 0.26,
    metalness: 0.86,
    side: THREE.DoubleSide,
  });

  const vesselFull = new THREE.Mesh(
    new THREE.TorusGeometry(TOKAMAK_MAJOR_RADIUS, TOKAMAK_VESSEL_MINOR_RADIUS + 0.06, 28, 64),
    vesselMat,
  );
  vesselFull.rotation.x = Math.PI / 2;
  vesselFull.scale.set(1, 1, 1.24);
  vesselFull.position.set(0, yAxis, 0);
  vesselGroup.add(vesselFull);

  const vesselCut = new THREE.Mesh(
    new THREE.TorusGeometry(
      TOKAMAK_MAJOR_RADIUS,
      TOKAMAK_VESSEL_MINOR_RADIUS + 0.06,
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

  // Inner Beryllium First-Wall Armored Tile Rings (Cutaway-visible)
  const berylliumTileMat = new THREE.MeshStandardMaterial({
    color: 0x94a3b8,
    roughness: 0.34,
    metalness: 0.78,
    side: THREE.DoubleSide,
  });
  const berylliumWall = new THREE.Mesh(
    new THREE.TorusGeometry(
      TOKAMAK_MAJOR_RADIUS,
      TOKAMAK_VESSEL_MINOR_RADIUS - 0.06,
      16,
      36,
      Math.PI * 1.5,
    ),
    berylliumTileMat,
  );
  berylliumWall.rotation.x = Math.PI / 2;
  berylliumWall.rotation.z = Math.PI * 0.5;
  berylliumWall.scale.set(1, 1, 1.18);
  berylliumWall.position.set(0, yAxis + 0.02, 0);
  vesselGroup.add(berylliumWall);

  // Bottom Tungsten Divertor Cassette (Central Dome + Inner/Outer Baffle Targets)
  const tungstenMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    emissive: 0x78350f,
    emissiveIntensity: 0.16,
    roughness: 0.38,
    metalness: 0.82,
  });
  for (const [dr, dy, rTube] of [
    [TOKAMAK_MAJOR_RADIUS, yAxis - 0.76, 0.085],
    [TOKAMAK_MAJOR_RADIUS - 0.18, yAxis - 0.72, 0.055],
    [TOKAMAK_MAJOR_RADIUS + 0.18, yAxis - 0.72, 0.055],
  ] as const) {
    const cassetteArc = new THREE.Mesh(
      new THREE.TorusGeometry(dr, rTube, 12, 52, Math.PI * 1.5),
      tungstenMat,
    );
    cassetteArc.rotation.x = Math.PI / 2;
    cassetteArc.rotation.z = Math.PI * 0.5;
    cassetteArc.position.set(0, dy, 0);
    vesselGroup.add(cassetteArc);
  }

  tagPartGroup(vesselGroup, "vacuum-vessel-diverter");
  root.add(vesselGroup);

  // =========================================================================
  // 3. LITHIUM BREEDING BLANKET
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
      TOKAMAK_VESSEL_MINOR_RADIUS - 0.015,
      24,
      48,
      Math.PI * 1.5,
    ),
    blanketMat,
  );
  blanketCut.rotation.x = Math.PI / 2;
  blanketCut.rotation.z = Math.PI * 0.5;
  blanketCut.scale.set(1, 1, 1.21);
  blanketCut.position.set(0, yAxis, 0);
  blanketGroup.add(blanketCut);
  tagPartGroup(blanketGroup, "lithium-blanket");
  root.add(blanketGroup);

  // =========================================================================
  // 4. OUTER CRYOSTAT RIB CAGE + 16 FINNED D-SHAPED TF COILS + 6 PF RINGS
  // =========================================================================
  const coilsGroup = new THREE.Group();
  const dCoilGeo = createDCoilGeometry();
  const finGeo = new THREE.BoxGeometry(0.28, 1.55, 0.045);
  const frontQuadrantItems: THREE.Object3D[] = [];

  for (let c = 0; c < 16; c++) {
    const phi = (c / 16) * Math.PI * 2;
    const coilAssembly = new THREE.Group();
    const coilMat = c % 2 === 0 ? mats.superconductorBlue : mats.copperCoil;
    const coilMesh = new THREE.Mesh(dCoilGeo, coilMat);
    coilAssembly.add(coilMesh);

    // Outboard structural stiffening fin
    const fin = new THREE.Mesh(finGeo, mats.benchRail);
    fin.position.set(3.16, yAxis, 0);
    coilAssembly.add(fin);

    coilAssembly.rotation.y = -phi;
    coilsGroup.add(coilAssembly);

    if (phi > 0.05 && phi < Math.PI * 0.48) {
      frontQuadrantItems.push(coilAssembly);
    }
  }

  // 6 Poloidal Field (PF) Rings
  for (const [pfR, pfY] of [[3.32, 2.08], [3.48, 1.42], [3.48, 0.54], [3.28, 0.2], [1.85, 2.38], [1.85, 0.16]] as const) {
    const pfRing = new THREE.Mesh(new THREE.TorusGeometry(pfR, 0.055, 12, 56), mats.copperCoil);
    pfRing.rotation.x = Math.PI / 2;
    pfRing.position.set(0, pfY, 0);
    coilsGroup.add(pfRing);
  }

  // Outer Cryostat Rib Cage (12 vertical posts + upper/lower ring girders)
  const ribCageMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.36, metalness: 0.78 });
  for (const cryY of [0.24, 2.32]) {
    const cryRingCut = new THREE.Mesh(new THREE.TorusGeometry(3.74, 0.045, 10, 56, Math.PI * 1.52), ribCageMat);
    cryRingCut.rotation.x = Math.PI / 2;
    cryRingCut.rotation.z = Math.PI * 0.49;
    cryRingCut.position.set(0, cryY, 0);
    coilsGroup.add(cryRingCut);
  }
  for (let r = 0; r < 12; r++) {
    const phi = (r / 12) * Math.PI * 2;
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.09, 2.18, 0.14), ribCageMat);
    post.position.set(Math.cos(phi) * 3.74, 1.28, Math.sin(phi) * 3.74);
    post.rotation.y = -phi;
    coilsGroup.add(post);
    if (phi > -0.05 && phi < Math.PI * 0.52) frontQuadrantItems.push(post);
  }

  tagPartGroup(coilsGroup, "tf-pf-coils");
  root.add(coilsGroup);

  // 5. Twin Tangential Neutral Beam Injectors (NBI) & ICRH RF Port
  const nbiGroup = new THREE.Group();
  const nbiBeamGlowMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.36, depthWrite: false });
  nbiGroup.add(
    buildTangentialNbiUnit(mats, nbiBeamGlowMat, -2.85, 0.56, 0.24),
    buildTangentialNbiUnit(mats, nbiBeamGlowMat, -2.55, -1.25, -0.32),
  );
  const rfPort = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.58, 0.92), mats.brass);
  rfPort.position.set(0.18, yAxis, -3.18);
  nbiGroup.add(rfPort);
  tagPartGroup(nbiGroup, "nbi-rf-heating");
  root.add(nbiGroup);

  // 6. Multi-Shell Volumetric Helical Plasma + >= 1,200 Ions + 14.1 MeV Neutrons
  const plasmaGroup = new THREE.Group();
  const coreShellMat = new THREE.MeshBasicMaterial({ color: 0xfef08a, transparent: true, opacity: 0.22, depthWrite: false, side: THREE.DoubleSide });
  const midShellMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.15, depthWrite: false, side: THREE.DoubleSide });
  const outerScrapeMat = new THREE.MeshBasicMaterial({ color: 0x0284c7, transparent: true, opacity: 0.08, depthWrite: false, side: THREE.DoubleSide });

  const coreShell = new THREE.Mesh(
    new THREE.TorusGeometry(TOKAMAK_MAJOR_RADIUS, TOKAMAK_VESSEL_MINOR_RADIUS * 0.34, 20, 56),
    coreShellMat,
  );
  const midShell = new THREE.Mesh(
    new THREE.TorusGeometry(TOKAMAK_MAJOR_RADIUS, TOKAMAK_VESSEL_MINOR_RADIUS * 0.58, 22, 56),
    midShellMat,
  );
  const outerShell = new THREE.Mesh(
    new THREE.TorusGeometry(TOKAMAK_MAJOR_RADIUS, TOKAMAK_VESSEL_MINOR_RADIUS * 0.76, 22, 56),
    outerScrapeMat,
  );
  for (const sh of [coreShell, midShell, outerShell]) {
    sh.rotation.x = Math.PI / 2;
    sh.position.set(0, yAxis, 0);
    plasmaGroup.add(sh);
  }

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
    new THREE.LineBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.46 }),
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

  // =========================================================================
  // EXPLODED RIG CONTROLLER
  // =========================================================================
  const partGroups: Record<string, THREE.Object3D> = {
    "tf-pf-coils": coilsGroup,
    "central-solenoid": csGroup,
    "vacuum-vessel-diverter": vesselGroup,
    "lithium-blanket": blanketGroup,
    "nbi-rf-heating": nbiGroup,
    "helical-plasma": plasmaGroup,
  };
  const explodedRig = createExplodedRigController(root, partGroups, TOKAMAK_COMPONENTS);

  const particleState = createInitialTokamakParticleState(
    TOKAMAK_PLASMA_ION_COUNT,
    TOKAMAK_NEUTRON_POOL_COUNT,
  );
  const ionCoords = new Float32Array(TOKAMAK_PLASMA_ION_COUNT * 3);

  const deuteriumColor = new THREE.Color(0x38bdf8);
  const tritiumColor = new THREE.Color(0xfb7185);
  const alphaHotColor = new THREE.Color(0xfde047);
  const neutronColor = new THREE.Color(0xfef08a);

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
    berylliumWall.visible = enabled;
    blanketCut.visible = enabled;
    for (const item of frontQuadrantItems) {
      item.visible = !enabled;
    }
  }
  setCutaway(true);

  let activeSelectedId: string | null = null;
  function updateSelectionHalo(): void {
    const map: Record<string, [number, number, number, number]> = {
      "tf-pf-coils": [0, 0.22, 0, 3.9],
      "central-solenoid": [0, 1.25, 0, 0.95],
      "vacuum-vessel-diverter": [0, 0.25, 0, 2.85],
      "lithium-blanket": [1.85, 0.98, 0.55, 0.95],
      "nbi-rf-heating": [-3.1, 0.98, 0.2, 1.55],
      "helical-plasma": [0, 0.98, 0, 2.45],
    };
    const spec = activeSelectedId ? map[activeSelectedId] : undefined;
    if (!spec) {
      halo.visible = false;
      return;
    }
    const comp = TOKAMAK_COMPONENTS.find((c) => c.id === activeSelectedId);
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

    let activeN = 0;
    for (const n of particleState.neutrons) {
      if (!n.active) continue;
      neutronPool.setParticle(activeN++, n.x, n.y, n.z, 1.05, neutronColor);
    }
    neutronPool.hideFrom(activeN);
    neutronPool.commit(activeN);

    const pinchScale = currentEq.pinchRadiusNorm / 0.65;
    coreShell.scale.set(1, 1, 1.18 * pinchScale);
    midShell.scale.set(1, 1, 1.2 * pinchScale);
    outerShell.scale.set(1, 1, 1.22 * pinchScale);
    coreShellMat.opacity = burning ? 0.28 : 0.12;
    midShellMat.opacity = 0.09 + Math.min(0.2, currentEq.temperatureMK / 680);
    nbiBeamGlowMat.opacity = 0.14 + (currentEq.heatingPowerMW / 60) * 0.45;
    blanketMat.emissiveIntensity = 0.12 + Math.min(0.95, currentEq.neutronWallPowerMW / 360);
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
      currentEq = computeTokamakEquilibrium(params);
    },
    plasmaIonMesh: ionPool.mesh,
    fusionNeutronMesh: neutronPool.mesh,
  };
}
