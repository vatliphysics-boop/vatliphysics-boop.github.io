import * as THREE from "three";
import {
  createBoltedFlangeRing,
  createControlRodDrive,
  createExplodedRigController,
  createInstancedParticlePool,
  createLabMaterialPalette,
  tagPartGroup,
  type ExplodedRigController,
} from "../../core/hardware-primitives";
import type { BuiltV3Scene } from "../../core/webgl-stage";
import type { PwrPlantData } from "../../physics/pwr-plant-engine";
import { PWR_PLANT_COMPONENTS } from "./parts";
import {
  buildPowerConversionIslands,
  buildPwrPipeMesh,
  buildSteamGeneratorAssembly,
  createPwrFluidCurves,
} from "./pwr-subassemblies";

export interface PwrPlantMeshHandles {
  readonly root: THREE.Group;
  readonly cutawayShellGroup: THREE.Group;
  readonly containmentGroup: THREE.Group;
  readonly crdmGroup: THREE.Group;
  readonly sgUpperShellGroup: THREE.Group;
  readonly turbineCasingGroup: THREE.Group;
  readonly controlRodAssembly: THREE.Group;
  readonly turbineRotorGroup: THREE.Group;
  readonly fuelCoreMat: THREE.MeshStandardMaterial;
  readonly cherenkovCoreMat: THREE.MeshBasicMaterial;
  readonly scramBeaconMat: THREE.MeshStandardMaterial;
  readonly explodedRig: ExplodedRigController;
  readonly updateFromState: (state: PwrPlantData, dt: number, elapsedSec: number) => void;
  readonly setCutaway: (enabled: boolean) => void;
  readonly setExploded: (amount: number) => void;
  readonly setSelectedPart: (partId: string | null) => void;
}

export function createPwrPlantMeshes(): PwrPlantMeshHandles {
  const root = new THREE.Group();
  const palette = createLabMaterialPalette();
  const partGroups = new Map<string, THREE.Object3D>();
  const partRecord: Record<string, THREE.Object3D> = {};

  const registerPart = (id: string, obj: THREE.Object3D) => {
    tagPartGroup(obj, id);
    partGroups.set(id, obj);
    partRecord[id] = obj;
    root.add(obj);
  };

  const foundation = new THREE.Mesh(new THREE.BoxGeometry(12.8, 0.28, 5.8), palette.benchTop);
  foundation.position.set(0, -0.14, 0);
  root.add(foundation);

  // 1. 120°-Cutaway Prestressed Concrete Containment Dome
  const containmentGroup = new THREE.Group();
  const concreteWallMat = new THREE.MeshStandardMaterial({
    color: 0x475569,
    roughness: 0.82,
    metalness: 0.14,
    side: THREE.DoubleSide,
  });
  const innerLinerMat = new THREE.MeshStandardMaterial({
    color: 0x94a3b8,
    roughness: 0.38,
    metalness: 0.72,
    side: THREE.DoubleSide,
  });

  const permWall = new THREE.Mesh(
    new THREE.CylinderGeometry(2.58, 2.58, 3.6, 40, 1, true, Math.PI / 3, (4 * Math.PI) / 3),
    concreteWallMat,
  );
  permWall.position.set(-2.95, 1.8, 0);
  const permLiner = new THREE.Mesh(
    new THREE.CylinderGeometry(2.44, 2.44, 3.58, 36, 1, true, Math.PI / 3, (4 * Math.PI) / 3),
    innerLinerMat,
  );
  permLiner.position.set(-2.95, 1.8, 0);
  const permDome = new THREE.Mesh(
    new THREE.SphereGeometry(2.58, 36, 20, (5 * Math.PI) / 6, (4 * Math.PI) / 3, 0, Math.PI / 2),
    concreteWallMat,
  );
  permDome.position.set(-2.95, 3.6, 0);
  const containmentRim = new THREE.Mesh(new THREE.RingGeometry(2.4, 2.62, 40), palette.warningYellow);
  containmentRim.rotation.x = -Math.PI / 2;
  containmentRim.position.set(-2.95, 0.01, 0);
  containmentGroup.add(permWall, permLiner, permDome, containmentRim);

  for (const tendonY of [0.75, 1.75, 2.75, 3.55]) {
    const tendon = new THREE.Mesh(
      new THREE.TorusGeometry(2.61, 0.028, 8, 40, (4 * Math.PI) / 3),
      palette.benchRail,
    );
    tendon.rotation.x = Math.PI / 2;
    tendon.rotation.z = -Math.PI / 6;
    tendon.position.set(-2.95, tendonY, 0);
    containmentGroup.add(tendon);
  }

  const cutawayShellGroup = new THREE.Group();
  const frontCutMat = new THREE.MeshPhysicalMaterial({
    color: 0x94a3b8,
    transparent: true,
    opacity: 0.48,
    roughness: 0.42,
    side: THREE.DoubleSide,
  });
  const frontWall = new THREE.Mesh(
    new THREE.CylinderGeometry(2.59, 2.59, 3.6, 24, 1, true, -Math.PI / 3, (2 * Math.PI) / 3),
    frontCutMat,
  );
  frontWall.position.set(-2.95, 1.8, 0);
  const frontDome = new THREE.Mesh(
    new THREE.SphereGeometry(2.59, 24, 16, Math.PI / 6, (2 * Math.PI) / 3, 0, Math.PI / 2),
    frontCutMat,
  );
  frontDome.position.set(-2.95, 3.6, 0);
  cutawayShellGroup.add(frontWall, frontDome);
  containmentGroup.add(cutawayShellGroup);
  registerPart("containment-dome", containmentGroup);

  // 2. Thick Steel RPV with Bolted Head & Soft-Blue Cherenkov UO2 Core
  const rpvGroup = new THREE.Group();
  rpvGroup.position.set(-4.0, 0, 0);
  const rpvOuterShell = new THREE.Mesh(
    new THREE.CylinderGeometry(0.7, 0.7, 2.12, 32, 1, false, Math.PI / 3, (4 * Math.PI) / 3),
    palette.stainlessSteel,
  );
  rpvOuterShell.position.y = 1.45;
  const rpvInnerWall = new THREE.Mesh(
    new THREE.CylinderGeometry(0.58, 0.58, 2.08, 28, 1, true, Math.PI / 3, (4 * Math.PI) / 3),
    palette.darkAnodized,
  );
  rpvInnerWall.position.y = 1.45;
  const rpvBottom = new THREE.Mesh(
    new THREE.SphereGeometry(0.7, 28, 14, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2),
    palette.stainlessSteel,
  );
  rpvBottom.position.y = 0.4;
  const rpvFlange = createBoltedFlangeRing(0.78, 0.56, 0.13, 18);
  rpvFlange.rotation.x = Math.PI / 2;
  rpvFlange.position.y = 2.52;
  const rpvTopDome = new THREE.Mesh(
    new THREE.SphereGeometry(0.68, 26, 14, 0, Math.PI * 2, 0, Math.PI / 2),
    palette.stainlessSteel,
  );
  rpvTopDome.position.y = 2.56;
  rpvGroup.add(rpvOuterShell, rpvInnerWall, rpvBottom, rpvFlange, rpvTopDome);

  const cherenkovCoreMat = new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.44,
    depthWrite: false,
  });
  const cherenkovGlow = new THREE.Mesh(
    new THREE.CylinderGeometry(0.46, 0.46, 1.32, 24),
    cherenkovCoreMat,
  );
  cherenkovGlow.position.y = 1.18;
  const coreCherenkovLight = new THREE.PointLight(0x38bdf8, 1.8, 3.6);
  coreCherenkovLight.position.set(0, 1.25, 0.18);
  rpvGroup.add(cherenkovGlow, coreCherenkovLight);

  const fuelCoreMat = new THREE.MeshStandardMaterial({
    color: 0x7dd3fc,
    emissive: 0x0284c7,
    emissiveIntensity: 0.95,
    roughness: 0.28,
    metalness: 0.45,
  });
  const fuelGeo = new THREE.CylinderGeometry(0.038, 0.038, 1.2, 10);
  for (const fx of [-0.24, -0.08, 0.08, 0.24]) {
    for (const fz of [-0.24, -0.08, 0.08, 0.24]) {
      const rod = new THREE.Mesh(fuelGeo, fuelCoreMat);
      rod.position.set(fx, 1.15, fz);
      rpvGroup.add(rod);
    }
  }
  for (const gridY of [0.72, 1.15, 1.58]) {
    const spacer = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.03, 0.62), palette.brass);
    spacer.position.y = gridY;
    rpvGroup.add(spacer);
  }
  registerPart("rpv-core", rpvGroup);

  // 3. Overhead CRDM Drive Assembly & Absorber Spider
  const crdmGroup = new THREE.Group();
  crdmGroup.position.set(-4.0, 0, 0);
  const crdmDrive = createControlRodDrive(1.05, 5);
  crdmDrive.group.position.set(0, 2.62, 0);
  crdmGroup.add(crdmDrive.group);

  const crdmCoilGeo = new THREE.CylinderGeometry(0.055, 0.055, 0.85, 12);
  for (const [cx, cz] of [
    [-0.18, -0.18],
    [0.18, -0.18],
    [-0.18, 0.18],
    [0.18, 0.18],
  ]) {
    const jack = new THREE.Mesh(crdmCoilGeo, palette.darkAnodized);
    jack.position.set(cx, 3.25, cz);
    crdmGroup.add(jack);
  }

  const controlRodAssembly = new THREE.Group();
  const absorberMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    emissive: 0x0ea5e9,
    emissiveIntensity: 0.28,
    roughness: 0.28,
    metalness: 0.82,
  });
  const spiderPlate = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.05, 18), palette.brass);
  spiderPlate.position.y = 0.62;
  controlRodAssembly.add(spiderPlate);
  const absorberGeo = new THREE.CylinderGeometry(0.03, 0.03, 1.16, 10);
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
  controlRodAssembly.position.y = 1.66;
  crdmGroup.add(controlRodAssembly);
  registerPart("crdm-rods", crdmGroup);

  // 4. Cutaway Pressurizer (155 bar) with Immersion Heaters & Spray Nozzle
  const pzrGroup = new THREE.Group();
  pzrGroup.position.set(-2.95, 0, -0.95);
  const pzrShell = new THREE.Mesh(
    new THREE.CylinderGeometry(0.34, 0.34, 1.88, 24, 1, false, Math.PI * 0.28, Math.PI * 1.44),
    new THREE.MeshStandardMaterial({
      color: 0xf59e0b,
      roughness: 0.36,
      metalness: 0.68,
      side: THREE.DoubleSide,
    }),
  );
  pzrShell.position.y = 1.86;
  const pzrCap = new THREE.Mesh(
    new THREE.SphereGeometry(0.34, 22, 12, 0, Math.PI * 2, 0, Math.PI / 2),
    new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.34, metalness: 0.72 }),
  );
  pzrCap.position.y = 2.8;
  const pzrLiquid = new THREE.Mesh(
    new THREE.CylinderGeometry(0.29, 0.29, 1.05, 20),
    new THREE.MeshPhysicalMaterial({ color: 0x0284c7, transparent: true, opacity: 0.55, roughness: 0.12 }),
  );
  pzrLiquid.position.y = 1.46;
  pzrGroup.add(pzrShell, pzrCap, pzrLiquid);

  const heaterMat = new THREE.MeshStandardMaterial({
    color: 0xf97316,
    emissive: 0xea580c,
    emissiveIntensity: 0.9,
    roughness: 0.3,
  });
  for (const hx of [-0.11, 0, 0.11]) {
    const heater = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.52, 8), heaterMat);
    heater.position.set(hx, 1.2, 0.06);
    pzrGroup.add(heater);
  }
  const sprayNozzle = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.26, 14), palette.stainlessSteel);
  sprayNozzle.position.set(0, 2.66, 0);
  const sprayMist = new THREE.Mesh(
    new THREE.ConeGeometry(0.22, 0.42, 14),
    new THREE.MeshBasicMaterial({ color: 0xbae6fd, transparent: true, opacity: 0.32, depthWrite: false }),
  );
  sprayMist.position.set(0, 2.38, 0);
  pzrGroup.add(
    sprayNozzle,
    sprayMist,
    buildPwrPipeMesh(
      [
        [0, 0.92, 0],
        [0, 0.65, 0.45],
        [-0.25, 1.9, 0.95],
      ],
      0.052,
      0xf97316,
    ),
  );
  registerPart("pressurizer", pzrGroup);

  // 5. Main Coolant Pump (MCP)
  const mcpGroup = new THREE.Group();
  mcpGroup.position.set(-2.85, 0, 0.92);
  const volute = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.39, 0.65, 22), palette.stainlessSteel);
  volute.position.y = 0.72;
  const mcpFlange = createBoltedFlangeRing(0.42, 0.28, 0.08, 12);
  mcpFlange.rotation.x = Math.PI / 2;
  mcpFlange.position.y = 1.08;
  const motor = new THREE.Mesh(new THREE.CylinderGeometry(0.29, 0.29, 0.94, 22), palette.superconductorBlue);
  motor.position.y = 1.58;
  mcpGroup.add(volute, mcpFlange, motor);
  registerPart("coolant-pump", mcpGroup);

  // 6-10. Steam Generator, Turbine, Generator, Cooling Tower & SCADA
  const { sgGroup, sgUpperShellGroup } = buildSteamGeneratorAssembly(palette);
  registerPart("steam-generator", sgGroup);

  root.add(
    buildPwrPipeMesh(
      [
        [-3.42, 1.92, 0],
        [-2.55, 1.92, -0.14],
        [-1.95, 0.52, -0.14],
      ],
      0.095,
      0xea580c,
    ),
    buildPwrPipeMesh(
      [
        [-1.42, 0.52, 0.24],
        [-2.45, 0.72, 0.92],
        [-3.32, 0.85, 0.64],
        [-3.56, 1.55, 0.24],
      ],
      0.095,
      0x0284c7,
    ),
  );

  const {
    turbineGroup,
    turbineRotorGroup,
    turbineCasingGroup,
    genGroup,
    coolingGroup,
    scadaGroup,
    scramBeaconMat,
  } = buildPowerConversionIslands(palette);
  registerPart("steam-turbine", turbineGroup);
  registerPart("ac-generator", genGroup);
  registerPart("condenser-cooling", coolingGroup);
  registerPart("scada-console", scadaGroup);

  const explodedRig = createExplodedRigController(root, partRecord, PWR_PLANT_COMPONENTS);
  const setExploded = (amount: number) => {
    const clamped = Math.max(0, Math.min(1, Number.isFinite(amount) ? amount : 0));
    explodedRig.setExploded(clamped);
    sgUpperShellGroup.position.y = 0.85 * clamped;
    turbineCasingGroup.position.y = 0.82 * clamped;
  };

  const neutronPool = createInstancedParticlePool(48, 0.035, 0x7dd3fc, 8);
  const loop1Pool = createInstancedParticlePool(38, 0.048, 0xf97316, 8);
  const loop2Pool = createInstancedParticlePool(40, 0.045, 0xe0f2fe, 8);
  const loop3Pool = createInstancedParticlePool(28, 0.044, 0x2dd4bf, 8);
  const vaporPool = createInstancedParticlePool(26, 0.12, 0xf1f5f9, 8);
  root.add(neutronPool.mesh, loop1Pool.mesh, loop2Pool.mesh, loop3Pool.mesh, vaporPool.mesh);

  const { loop1Curve, loop2Curve, loop3Curve } = createPwrFluidCurves();

  let phase1 = 0;
  let phase2 = 0;
  let phase3 = 0;
  const tmpPt = new THREE.Vector3();
  const hotColor = new THREE.Color(0xf97316);
  const coldColor = new THREE.Color(0x38bdf8);
  const steamColor = new THREE.Color(0xf8fafc);
  const vaporColor = new THREE.Color(0xe2e8f0);

  const updateFromState = (state: PwrPlantData, dt: number, elapsedSec: number) => {
    const rodFrac = THREE.MathUtils.clamp(state.rodInsertionPct / 100, 0, 1);
    controlRodAssembly.position.y = THREE.MathUtils.lerp(2.18, 1.15, rodFrac);
    crdmDrive.setInsertionFraction(rodFrac);

    const fluxClamped = THREE.MathUtils.clamp(state.neutronFluxNorm, 0, 1.4);
    fuelCoreMat.emissiveIntensity = 0.22 + 1.15 * fluxClamped;
    cherenkovCoreMat.opacity = THREE.MathUtils.clamp(0.14 + 0.44 * fluxClamped, 0.12, 0.68);
    coreCherenkovLight.intensity = 0.45 + 2.1 * fluxClamped;

    turbineRotorGroup.rotation.x += (state.turbineRpm / 60) * 0.42 * dt;

    if (state.scramActive) {
      scramBeaconMat.color.setHex(0xef4444);
      scramBeaconMat.emissive.setHex(0xef4444);
      scramBeaconMat.emissiveIntensity = Math.sin(elapsedSec * 10) > 0 ? 1.25 : 0.35;
    } else {
      scramBeaconMat.color.setHex(0x22c55e);
      scramBeaconMat.emissive.setHex(0x22c55e);
      scramBeaconMat.emissiveIntensity = 0.72;
    }

    const activeNeutrons = Math.min(
      neutronPool.capacity,
      Math.max(state.scramActive ? 2 : 5, Math.round(fluxClamped * 40)),
    );
    for (let i = 0; i < activeNeutrons; i++) {
      const seedA = i * 1.618 + elapsedSec * (3.2 + (i % 5) * 0.4);
      const r = 0.32 * (0.25 + (0.75 * ((i * 7) % 11)) / 11);
      neutronPool.setParticle(
        i,
        rpvGroup.position.x + Math.cos(seedA) * r,
        rpvGroup.position.y + 1.15 + Math.sin(seedA * 0.9 + i) * 0.5,
        rpvGroup.position.z + Math.sin(seedA * 1.3) * r,
        0.85 + 0.3 * Math.min(1.3, fluxClamped),
      );
    }
    neutronPool.hideFrom(activeNeutrons);
    neutronPool.commit(activeNeutrons);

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
      loop2Pool.setParticle(
        i,
        tmpPt.x,
        tmpPt.y,
        tmpPt.z,
        u < 0.62 ? 1.12 : 0.85,
        u < 0.62 ? steamColor : coldColor,
      );
    }
    loop2Pool.commit(loop2Pool.capacity);

    const rejectNorm = THREE.MathUtils.clamp(state.rejectedHeatMw / 2000, 0, 1.3);
    phase3 = (phase3 + dt * (0.06 + 0.14 * rejectNorm)) % 1;
    for (let i = 0; i < loop3Pool.capacity; i++) {
      const u = (phase3 + i / loop3Pool.capacity) % 1;
      loop3Curve.getPointAt(u, tmpPt);
      loop3Pool.setParticle(i, tmpPt.x, tmpPt.y, tmpPt.z, 0.95);
    }
    loop3Pool.commit(loop3Pool.capacity);

    const activeVapor = Math.max(4, Math.round(vaporPool.capacity * Math.min(1, 0.25 + rejectNorm)));
    const towerBaseX = 4.95 + coolingGroup.position.x;
    const towerBaseY = 3.55 + coolingGroup.position.y;
    const towerBaseZ = -0.75 + coolingGroup.position.z;
    for (let i = 0; i < activeVapor; i++) {
      const rise = (elapsedSec * 0.42 + i / activeVapor) % 1;
      const swirl = elapsedSec * 1.1 + i * 2.1;
      const spread = 0.28 + rise * 0.56;
      vaporPool.setParticle(
        i,
        towerBaseX + Math.cos(swirl) * spread,
        towerBaseY + rise * 1.85,
        towerBaseZ + Math.sin(swirl) * spread,
        0.75 + rise * 1.15,
        vaporColor,
      );
    }
    vaporPool.hideFrom(activeVapor);
    vaporPool.commit(activeVapor);
  };

  const setCutaway = (enabled: boolean) => {
    cutawayShellGroup.visible = !enabled;
  };

  const setSelectedPart = (partId: string | null) => {
    for (const [id, grp] of partGroups.entries()) {
      const selected = id === partId;
      grp.traverse((child) => {
        if (child instanceof THREE.Mesh && child.material instanceof THREE.MeshStandardMaterial) {
          if (
            child.material === fuelCoreMat ||
            child.material === scramBeaconMat ||
            child.material === heaterMat
          ) {
            return;
          }
          child.material.emissive.setHex(selected ? 0x0284c7 : 0x000000);
          child.material.emissiveIntensity = selected ? 0.35 : 0;
        }
      });
    }
  };

  return {
    root,
    cutawayShellGroup,
    containmentGroup,
    crdmGroup,
    sgUpperShellGroup,
    turbineCasingGroup,
    controlRodAssembly,
    turbineRotorGroup,
    fuelCoreMat,
    cherenkovCoreMat,
    scramBeaconMat,
    explodedRig,
    updateFromState,
    setCutaway,
    setExploded,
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
    setExploded: handles.setExploded,
    setSelectedPart: handles.setSelectedPart,
  };
}
