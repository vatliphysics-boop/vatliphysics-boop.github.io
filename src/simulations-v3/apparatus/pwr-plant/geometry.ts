import * as THREE from "three";
import {
  createBoltedFlangeRing,
  createInstancedParticlePool,
  createInstrumentChassis,
  createLabMaterialPalette,
  tagPartGroup,
} from "../../core/hardware-primitives";
import type { BuiltV3Scene } from "../../core/webgl-stage";
import type { PwrPlantData } from "../../physics/pwr-plant-engine";

export interface PwrPlantMeshHandles {
  readonly root: THREE.Group;
  readonly cutawayShellGroup: THREE.Group;
  readonly controlRodAssembly: THREE.Group;
  readonly turbineRotorGroup: THREE.Group;
  readonly fuelCoreMat: THREE.MeshStandardMaterial;
  readonly scramBeaconMat: THREE.MeshStandardMaterial;
  readonly updateFromState: (state: PwrPlantData, dt: number, elapsedSec: number) => void;
  readonly setCutaway: (enabled: boolean) => void;
  readonly setSelectedPart: (partId: string | null) => void;
}

function buildPipeMesh(
  points: readonly [number, number, number][],
  radius: number,
  colorHex: number,
): THREE.Mesh {
  const curve = new THREE.CatmullRomCurve3(
    points.map(([x, y, z]) => new THREE.Vector3(x, y, z)),
  );
  const geo = new THREE.TubeGeometry(curve, 40, radius, 12, false);
  const mat = new THREE.MeshStandardMaterial({
    color: colorHex,
    roughness: 0.32,
    metalness: 0.72,
  });
  return new THREE.Mesh(geo, mat);
}

export function createPwrPlantMeshes(): PwrPlantMeshHandles {
  const root = new THREE.Group();
  const palette = createLabMaterialPalette();
  const partGroups = new Map<string, THREE.Object3D>();
  const registerPart = (id: string, obj: THREE.Object3D) => {
    tagPartGroup(obj, id);
    partGroups.set(id, obj);
    root.add(obj);
  };

  // Base industrial foundation slab
  const foundation = new THREE.Mesh(
    new THREE.BoxGeometry(12.6, 0.28, 5.6),
    palette.benchTop,
  );
  foundation.position.set(0, -0.14, 0);
  root.add(foundation);

  // 1. Containment Building (back half permanent + front cutaway shell)
  const containmentGroup = new THREE.Group();
  const backWall = new THREE.Mesh(
    new THREE.CylinderGeometry(2.55, 2.55, 3.6, 32, 1, true, Math.PI, Math.PI),
    new THREE.MeshStandardMaterial({
      color: 0x475569,
      roughness: 0.82,
      metalness: 0.12,
      side: THREE.DoubleSide,
    }),
  );
  backWall.position.set(-2.95, 1.8, 0);
  containmentGroup.add(backWall);

  const backDome = new THREE.Mesh(
    new THREE.SphereGeometry(2.55, 32, 18, Math.PI, Math.PI, 0, Math.PI / 2),
    new THREE.MeshStandardMaterial({
      color: 0x64748b,
      roughness: 0.78,
      metalness: 0.15,
      side: THREE.DoubleSide,
    }),
  );
  backDome.position.set(-2.95, 3.6, 0);
  containmentGroup.add(backDome);

  const containmentRim = new THREE.Mesh(
    new THREE.RingGeometry(2.38, 2.58, 36),
    palette.warningYellow,
  );
  containmentRim.rotation.x = -Math.PI / 2;
  containmentRim.position.set(-2.95, 0.01, 0);
  containmentGroup.add(containmentRim);

  const cutawayShellGroup = new THREE.Group();
  const frontWall = new THREE.Mesh(
    new THREE.CylinderGeometry(2.56, 2.56, 3.6, 32, 1, true, 0, Math.PI),
    new THREE.MeshPhysicalMaterial({
      color: 0x94a3b8,
      transparent: true,
      opacity: 0.52,
      roughness: 0.45,
      side: THREE.DoubleSide,
    }),
  );
  frontWall.position.set(-2.95, 1.8, 0);
  cutawayShellGroup.add(frontWall);

  const frontDome = new THREE.Mesh(
    new THREE.SphereGeometry(2.56, 32, 18, 0, Math.PI, 0, Math.PI / 2),
    new THREE.MeshPhysicalMaterial({
      color: 0x94a3b8,
      transparent: true,
      opacity: 0.52,
      roughness: 0.45,
      side: THREE.DoubleSide,
    }),
  );
  frontDome.position.set(-2.95, 3.6, 0);
  cutawayShellGroup.add(frontDome);
  containmentGroup.add(cutawayShellGroup);
  registerPart("containment-dome", containmentGroup);

  // 2. Reactor Pressure Vessel (RPV) & UO2 Core
  const rpvGroup = new THREE.Group();
  rpvGroup.position.set(-4.0, 0, 0);
  const rpvBackShell = new THREE.Mesh(
    new THREE.CylinderGeometry(0.68, 0.68, 2.1, 28, 1, false, Math.PI * 0.85, Math.PI * 1.3),
    palette.stainlessSteel,
  );
  rpvBackShell.position.y = 1.45;
  rpvGroup.add(rpvBackShell);

  const rpvBottom = new THREE.Mesh(
    new THREE.SphereGeometry(0.68, 24, 14, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2),
    palette.stainlessSteel,
  );
  rpvBottom.position.y = 0.42;
  rpvGroup.add(rpvBottom);

  const rpvFlange = createBoltedFlangeRing(0.76, 0.58, 0.12, 16);
  rpvFlange.rotation.x = Math.PI / 2;
  rpvFlange.position.y = 2.52;
  rpvGroup.add(rpvFlange);

  const rpvTopDome = new THREE.Mesh(
    new THREE.SphereGeometry(0.66, 24, 14, 0, Math.PI * 2, 0, Math.PI / 2),
    palette.stainlessSteel,
  );
  rpvTopDome.position.y = 2.56;
  rpvGroup.add(rpvTopDome);

  const fuelCoreMat = new THREE.MeshStandardMaterial({
    color: 0xf97316,
    emissive: 0xea580c,
    emissiveIntensity: 0.85,
    roughness: 0.35,
    metalness: 0.3,
  });
  const fuelGeo = new THREE.CylinderGeometry(0.042, 0.042, 1.18, 10);
  for (const fx of [-0.24, -0.08, 0.08, 0.24]) {
    for (const fz of [-0.24, -0.08, 0.08, 0.24]) {
      const rod = new THREE.Mesh(fuelGeo, fuelCoreMat);
      rod.position.set(fx, 1.15, fz);
      rpvGroup.add(rod);
    }
  }
  registerPart("rpv-core", rpvGroup);

  // 3. CRDM & Control Rod Cluster (B4C / Cd)
  const crdmGroup = new THREE.Group();
  crdmGroup.position.set(-4.0, 0, 0);
  const crdmHousingGeo = new THREE.CylinderGeometry(0.048, 0.048, 0.95, 10);
  for (const [cx, cz] of [
    [-0.16, -0.16],
    [0.16, -0.16],
    [0, 0],
    [-0.16, 0.16],
    [0.16, 0.16],
  ]) {
    const housing = new THREE.Mesh(crdmHousingGeo, palette.darkAnodized);
    housing.position.set(cx, 3.35, cz);
    crdmGroup.add(housing);
  }

  const controlRodAssembly = new THREE.Group();
  const absorberMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x0284c7,
    emissiveIntensity: 0.35,
    roughness: 0.3,
    metalness: 0.78,
  });
  const spiderPlate = new THREE.Mesh(
    new THREE.CylinderGeometry(0.28, 0.28, 0.05, 16),
    palette.brass,
  );
  spiderPlate.position.y = 0.62;
  controlRodAssembly.add(spiderPlate);

  const absorberGeo = new THREE.CylinderGeometry(0.032, 0.032, 1.16, 10);
  for (const [rx, rz] of [
    [-0.16, -0.16],
    [0.16, -0.16],
    [0, 0],
    [-0.16, 0.16],
    [0.16, 0.16],
  ]) {
    const absRod = new THREE.Mesh(absorberGeo, absorberMat);
    absRod.position.set(rx, 0, rz);
    controlRodAssembly.add(absRod);
  }
  controlRodAssembly.position.y = 1.72;
  crdmGroup.add(controlRodAssembly);
  registerPart("crdm-rods", crdmGroup);

  // 4. Pressurizer (~15.5 MPa)
  const pzrGroup = new THREE.Group();
  pzrGroup.position.set(-2.95, 0, -0.95);
  const pzrBody = new THREE.Mesh(
    new THREE.CylinderGeometry(0.32, 0.32, 1.85, 20),
    new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.38, metalness: 0.65 }),
  );
  pzrBody.position.y = 1.85;
  pzrGroup.add(pzrBody);
  const pzrCap = new THREE.Mesh(
    new THREE.SphereGeometry(0.32, 20, 12),
    new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.35, metalness: 0.7 }),
  );
  pzrCap.position.y = 2.77;
  pzrGroup.add(pzrCap);
  pzrGroup.add(
    buildPipeMesh(
      [
        [0, 0.92, 0],
        [0, 0.65, 0.45],
        [-0.25, 1.9, 0.95],
      ],
      0.055,
      0xf97316,
    ),
  );
  registerPart("pressurizer", pzrGroup);

  // 5. Main Coolant Pump (MCP)
  const mcpGroup = new THREE.Group();
  mcpGroup.position.set(-2.85, 0, 0.92);
  const volute = new THREE.Mesh(
    new THREE.CylinderGeometry(0.36, 0.38, 0.65, 20),
    palette.stainlessSteel,
  );
  volute.position.y = 0.72;
  mcpGroup.add(volute);
  const motor = new THREE.Mesh(
    new THREE.CylinderGeometry(0.28, 0.28, 0.92, 20),
    palette.superconductorBlue,
  );
  motor.position.y = 1.56;
  mcpGroup.add(motor);
  registerPart("coolant-pump", mcpGroup);

  // 6. Steam Generator with inverted U-tubes
  const sgGroup = new THREE.Group();
  sgGroup.position.set(-1.68, 0, 0);
  const sgBackShell = new THREE.Mesh(
    new THREE.CylinderGeometry(0.64, 0.56, 2.95, 28, 1, false, Math.PI * 0.85, Math.PI * 1.3),
    palette.stainlessSteel,
  );
  sgBackShell.position.y = 1.75;
  sgGroup.add(sgBackShell);

  const sgTopDome = new THREE.Mesh(
    new THREE.SphereGeometry(0.64, 24, 14, 0, Math.PI * 2, 0, Math.PI / 2),
    palette.stainlessSteel,
  );
  sgTopDome.position.y = 3.22;
  sgGroup.add(sgTopDome);

  const sgTubeSheet = new THREE.Mesh(
    new THREE.CylinderGeometry(0.56, 0.56, 0.14, 24),
    palette.leadShield,
  );
  sgTubeSheet.position.y = 0.62;
  sgGroup.add(sgTubeSheet);

  // Inverted U-tube bundle separating Loop 1 (inside tubes) from Loop 2 (outside tubes)
  for (const [zOff, hTop] of [
    [-0.18, 2.25],
    [0, 2.48],
    [0.18, 2.25],
  ]) {
    sgGroup.add(
      buildPipeMesh(
        [
          [-0.26, 0.68, zOff],
          [-0.26, hTop - 0.35, zOff],
          [0, hTop, zOff],
          [0.26, hTop - 0.35, zOff],
          [0.26, 0.68, zOff],
        ],
        0.042,
        0xfb923c,
      ),
    );
  }
  registerPart("steam-generator", sgGroup);

  // Loop 1 primary hot & cold legs
  root.add(
    buildPipeMesh(
      [
        [-3.45, 1.92, 0],
        [-2.55, 1.92, -0.15],
        [-1.95, 0.52, -0.15],
      ],
      0.095,
      0xea580c,
    ),
  );
  root.add(
    buildPipeMesh(
      [
        [-1.42, 0.52, 0.25],
        [-2.45, 0.72, 0.92],
        [-3.32, 0.85, 0.65],
        [-3.58, 1.55, 0.25],
      ],
      0.095,
      0x0284c7,
    ),
  );

  // 7. Multi-Stage Steam Turbine + Main Steam Line
  const turbineGroup = new THREE.Group();
  const shaft = new THREE.Mesh(
    new THREE.CylinderGeometry(0.085, 0.085, 3.2, 18),
    palette.stainlessSteel,
  );
  shaft.rotation.z = Math.PI / 2;
  shaft.position.set(1.85, 1.55, 0);
  turbineGroup.add(shaft);

  const turbineRotorGroup = new THREE.Group();
  turbineRotorGroup.position.set(1.15, 1.55, 0);
  const discSpecs: readonly [number, number][] = [
    [-0.55, 0.36],
    [-0.28, 0.44],
    [0.05, 0.56],
    [0.38, 0.68],
  ];
  for (const [dx, rad] of discSpecs) {
    const disc = new THREE.Mesh(
      new THREE.CylinderGeometry(rad, rad * 0.92, 0.11, 20),
      palette.stainlessSteel,
    );
    disc.rotation.z = Math.PI / 2;
    disc.position.x = dx;
    turbineRotorGroup.add(disc);

    for (let b = 0; b < 8; b++) {
      const ang = (b / 8) * Math.PI * 2;
      const fin = new THREE.Mesh(
        new THREE.BoxGeometry(0.05, rad * 0.42, 0.12),
        palette.brass,
      );
      fin.position.set(dx, Math.cos(ang) * (rad + 0.08), Math.sin(ang) * (rad + 0.08));
      fin.rotation.x = ang;
      turbineRotorGroup.add(fin);
    }
  }
  turbineGroup.add(turbineRotorGroup);

  // Main Steam Line (SG top -> Turbine HP inlet) & Condensate Return Line
  turbineGroup.add(
    buildPipeMesh(
      [
        [-1.68, 3.62, 0],
        [-0.35, 3.62, 0],
        [0.58, 2.15, 0],
      ],
      0.085,
      0xe2e8f0,
    ),
  );
  turbineGroup.add(
    buildPipeMesh(
      [
        [1.15, 0.38, 0.35],
        [-0.45, 0.38, 0.42],
        [-1.35, 1.25, 0.25],
      ],
      0.068,
      0x38bdf8,
    ),
  );
  registerPart("steam-turbine", turbineGroup);

  // 8. 3-Phase AC Generator & Step-up Transformer
  const genGroup = new THREE.Group();
  const stator = new THREE.Mesh(
    new THREE.CylinderGeometry(0.56, 0.56, 1.15, 24),
    palette.superconductorBlue,
  );
  stator.rotation.z = Math.PI / 2;
  stator.position.set(2.65, 1.55, 0);
  genGroup.add(stator);

  const genPedestal = new THREE.Mesh(
    new THREE.BoxGeometry(1.25, 1.05, 1.1),
    palette.leadShield,
  );
  genPedestal.position.set(2.65, 0.52, 0);
  genGroup.add(genPedestal);

  const xfmrTank = new THREE.Mesh(
    new THREE.BoxGeometry(0.95, 1.12, 0.95),
    palette.darkAnodized,
  );
  xfmrTank.position.set(3.85, 0.56, 0.55);
  genGroup.add(xfmrTank);

  for (const bz of [0.28, 0.55, 0.82]) {
    const bushing = new THREE.Mesh(
      new THREE.CylinderGeometry(0.05, 0.07, 0.55, 12),
      palette.amberInsulator,
    );
    bushing.position.set(3.85, 1.38, bz);
    genGroup.add(bushing);
  }
  registerPart("ac-generator", genGroup);

  // 9. Surface Condenser & Hyperbolic Cooling Tower (Loop 3)
  const coolingGroup = new THREE.Group();
  const condenser = new THREE.Mesh(
    new THREE.BoxGeometry(1.48, 0.78, 1.16),
    new THREE.MeshStandardMaterial({ color: 0x0f766e, roughness: 0.45, metalness: 0.55 }),
  );
  condenser.position.set(1.15, 0.42, 0);
  coolingGroup.add(condenser);

  // Hyperbolic natural-draft cooling tower via LatheGeometry
  const towerPts: THREE.Vector2[] = [];
  for (let i = 0; i <= 16; i++) {
    const t = i / 16;
    const y = t * 3.45;
    const u = (t - 0.68) * 2.1;
    const r = 0.68 * Math.sqrt(1 + u * u * 0.65);
    towerPts.push(new THREE.Vector2(r, y));
  }
  const towerMesh = new THREE.Mesh(
    new THREE.LatheGeometry(towerPts, 28),
    palette.concreteShield,
  );
  towerMesh.position.set(4.95, 0.12, -0.75);
  coolingGroup.add(towerMesh);

  coolingGroup.add(
    buildPipeMesh(
      [
        [1.88, 0.48, -0.25],
        [3.45, 0.48, -0.55],
        [4.55, 0.55, -0.75],
      ],
      0.072,
      0x14b8a6,
    ),
  );
  coolingGroup.add(
    buildPipeMesh(
      [
        [4.55, 0.24, -0.52],
        [3.35, 0.24, -0.22],
        [1.88, 0.28, 0.12],
      ],
      0.072,
      0x0ea5e9,
    ),
  );
  registerPart("condenser-cooling", coolingGroup);

  // 10. SCADA Console + SCRAM status beacon
  const scadaGroup = new THREE.Group();
  const desk = createInstrumentChassis(1.55, 0.98, 0.88, 0x064e3b);
  desk.position.set(2.35, 0, 1.72);
  desk.rotation.y = -0.22;
  scadaGroup.add(desk);

  const scramBeaconMat = new THREE.MeshStandardMaterial({
    color: 0x22c55e,
    emissive: 0x22c55e,
    emissiveIntensity: 0.75,
    roughness: 0.25,
  });
  const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.09, 14, 12), scramBeaconMat);
  beacon.position.set(2.82, 1.08, 1.65);
  scadaGroup.add(beacon);
  registerPart("scada-console", scadaGroup);

  // High-density 60 FPS InstancedMesh particle pools for Core Neutrons + Loops 1, 2, 3
  const neutronPool = createInstancedParticlePool(54, 0.036, 0xfef08a, 8);
  const loop1Pool = createInstancedParticlePool(40, 0.048, 0xf97316, 8);
  const loop2Pool = createInstancedParticlePool(42, 0.046, 0xe0f2fe, 8);
  const loop3Pool = createInstancedParticlePool(32, 0.045, 0x2dd4bf, 8);
  root.add(neutronPool.mesh, loop1Pool.mesh, loop2Pool.mesh, loop3Pool.mesh);

  const loop1Curve = new THREE.CatmullRomCurve3(
    [
      new THREE.Vector3(-4.0, 0.75, 0),
      new THREE.Vector3(-4.0, 1.85, 0),
      new THREE.Vector3(-2.6, 1.92, -0.12),
      new THREE.Vector3(-1.94, 0.68, 0),
      new THREE.Vector3(-1.68, 2.42, 0),
      new THREE.Vector3(-1.42, 0.68, 0.2),
      new THREE.Vector3(-2.85, 0.72, 0.92),
      new THREE.Vector3(-3.62, 1.35, 0.3),
    ],
    true,
  );

  const loop2Curve = new THREE.CatmullRomCurve3(
    [
      new THREE.Vector3(-1.68, 2.65, 0),
      new THREE.Vector3(-1.68, 3.62, 0),
      new THREE.Vector3(-0.35, 3.62, 0),
      new THREE.Vector3(0.65, 1.85, 0),
      new THREE.Vector3(1.52, 1.45, 0),
      new THREE.Vector3(1.15, 0.38, 0.32),
      new THREE.Vector3(-0.45, 0.38, 0.4),
      new THREE.Vector3(-1.45, 1.35, 0.18),
    ],
    true,
  );

  const loop3Curve = new THREE.CatmullRomCurve3(
    [
      new THREE.Vector3(1.5, 0.48, -0.2),
      new THREE.Vector3(3.4, 0.48, -0.52),
      new THREE.Vector3(4.85, 0.65, -0.75),
      new THREE.Vector3(4.95, 2.85, -0.75),
      new THREE.Vector3(4.65, 0.24, -0.52),
      new THREE.Vector3(2.8, 0.24, -0.1),
    ],
    true,
  );

  let phase1 = 0;
  let phase2 = 0;
  let phase3 = 0;
  const tmpPt = new THREE.Vector3();
  const hotColor = new THREE.Color(0xf97316);
  const coldColor = new THREE.Color(0x38bdf8);
  const steamColor = new THREE.Color(0xf8fafc);

  const updateFromState = (state: PwrPlantData, dt: number, elapsedSec: number) => {
    // 1. Control rod smooth insertion (0% -> y = 2.18 withdrawn, 100% -> y = 1.15 fully inserted)
    const rodFrac = THREE.MathUtils.clamp(state.rodInsertionPct / 100, 0, 1);
    controlRodAssembly.position.y = THREE.MathUtils.lerp(2.18, 1.15, rodFrac);

    // 2. Fuel core thermal/fission glow
    fuelCoreMat.emissiveIntensity = 0.18 + 1.15 * THREE.MathUtils.clamp(state.neutronFluxNorm, 0, 1.4);

    // 3. Steam turbine rotor spin
    const omega = (state.turbineRpm / 60) * 0.42;
    turbineRotorGroup.rotation.x += omega * dt;

    // 4. SCRAM beacon alert
    if (state.scramActive) {
      const blink = Math.sin(elapsedSec * 10) > 0 ? 1.25 : 0.35;
      scramBeaconMat.color.setHex(0xef4444);
      scramBeaconMat.emissive.setHex(0xef4444);
      scramBeaconMat.emissiveIntensity = blink;
    } else {
      scramBeaconMat.color.setHex(0x22c55e);
      scramBeaconMat.emissive.setHex(0x22c55e);
      scramBeaconMat.emissiveIntensity = 0.7;
    }

    // 5. Core thermal neutrons
    const activeNeutrons = Math.min(
      neutronPool.capacity,
      Math.max(state.scramActive ? 1 : 4, Math.round(state.neutronFluxNorm * 44)),
    );
    for (let i = 0; i < activeNeutrons; i++) {
      const seedA = i * 1.618 + elapsedSec * (3.2 + (i % 5) * 0.4);
      const r = 0.32 * (0.25 + 0.75 * ((i * 7) % 11) / 11);
      const nx = -4.0 + Math.cos(seedA) * r;
      const nz = Math.sin(seedA * 1.3) * r;
      const ny = 1.15 + Math.sin(seedA * 0.9 + i) * 0.52;
      neutronPool.setParticle(i, nx, ny, nz, 0.85 + 0.35 * Math.min(1.3, state.neutronFluxNorm));
    }
    neutronPool.hideFrom(activeNeutrons);
    neutronPool.commit(activeNeutrons);

    // 6. Loop 1, Loop 2, Loop 3 animated closed-circuit particles
    phase1 = (phase1 + dt * 0.19 * (state.coolantPumpPct / 100)) % 1;
    for (let i = 0; i < loop1Pool.capacity; i++) {
      const u = (phase1 + i / loop1Pool.capacity) % 1;
      loop1Curve.getPointAt(u, tmpPt);
      loop1Pool.setParticle(i, tmpPt.x, tmpPt.y, tmpPt.z, 1, u < 0.52 ? hotColor : coldColor);
    }
    loop1Pool.commit(loop1Pool.capacity);

    const steamSpeed = 0.04 + 0.24 * THREE.MathUtils.clamp(state.thermalTransferMw / 3000, 0, 1.35);
    phase2 = (phase2 + dt * steamSpeed) % 1;
    for (let i = 0; i < loop2Pool.capacity; i++) {
      const u = (phase2 + i / loop2Pool.capacity) % 1;
      loop2Curve.getPointAt(u, tmpPt);
      loop2Pool.setParticle(i, tmpPt.x, tmpPt.y, tmpPt.z, u < 0.62 ? 1.15 : 0.85, u < 0.62 ? steamColor : coldColor);
    }
    loop2Pool.commit(loop2Pool.capacity);

    phase3 = (phase3 + dt * (0.06 + 0.14 * THREE.MathUtils.clamp(state.rejectedHeatMw / 2000, 0, 1.3))) % 1;
    for (let i = 0; i < loop3Pool.capacity; i++) {
      const u = (phase3 + i / loop3Pool.capacity) % 1;
      loop3Curve.getPointAt(u, tmpPt);
      loop3Pool.setParticle(i, tmpPt.x, tmpPt.y, tmpPt.z, u > 0.52 && u < 0.78 ? 1.45 : 0.95);
    }
    loop3Pool.commit(loop3Pool.capacity);
  };

  const setCutaway = (enabled: boolean) => {
    cutawayShellGroup.visible = !enabled;
  };

  const setSelectedPart = (partId: string | null) => {
    for (const [id, grp] of partGroups.entries()) {
      const selected = id === partId;
      grp.traverse((child) => {
        if (child instanceof THREE.Mesh && child.material instanceof THREE.MeshStandardMaterial) {
          if (child.material === fuelCoreMat || child.material === scramBeaconMat) return;
          child.material.emissive.setHex(selected ? 0x0284c7 : 0x000000);
          child.material.emissiveIntensity = selected ? 0.35 : 0;
        }
      });
    }
  };

  return {
    root,
    cutawayShellGroup,
    controlRodAssembly,
    turbineRotorGroup,
    fuelCoreMat,
    scramBeaconMat,
    updateFromState,
    setCutaway,
    setSelectedPart,
  };
}

export function buildPwrPlantScene(
  _scene: THREE.Scene,
  getLiveState: () => PwrPlantData,
): BuiltV3Scene {
  const handles = createPwrPlantMeshes();
  return {
    root: handles.root,
    onFrame(dt, elapsedSec) {
      handles.updateFromState(getLiveState(), dt, elapsedSec);
    },
    setCutaway: handles.setCutaway,
    setSelectedPart: handles.setSelectedPart,
  };
}
