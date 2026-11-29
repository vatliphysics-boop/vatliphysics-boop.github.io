import * as THREE from "three";
import {
  createCoaxialCable,
  createExplodedRigController,
  createInstancedParticlePool,
  createInstrumentChassis,
  createLabMaterialPalette,
  tagPartGroup,
  type ExplodedRigController,
} from "../../core/hardware-primitives";
import type { BuiltV3Scene } from "../../core/webgl-stage";
import {
  computeDosimeterHexColor,
  type CobaltIrradiatorData,
} from "../../physics/cobalt-irradiator-engine";
import { COBALT_IRRADIATOR_COMPONENTS } from "./parts";

export interface CobaltIrradiatorMeshHandles {
  readonly root: THREE.Group;
  readonly cutawayWallGroup: THREE.Group;
  readonly bunkerGroup: THREE.Group;
  readonly sourceRackHolder: THREE.Group;
  readonly sourceRackGroup: THREE.Group;
  readonly hoistGroup: THREE.Group;
  readonly conveyorGroup: THREE.Group;
  readonly interlockDoorMesh: THREE.Mesh;
  readonly cherenkovHaloMat: THREE.MeshBasicMaterial;
  readonly primaryDosimeterMat: THREE.MeshStandardMaterial;
  readonly explodedRig: ExplodedRigController;
  readonly updateFromState: (state: CobaltIrradiatorData, dt: number, elapsedSec: number) => void;
  readonly setCutaway: (enabled: boolean) => void;
  readonly setExploded: (amount: number) => void;
  readonly setSelectedPart: (partId: string | null) => void;
}

export function createCobaltIrradiatorMeshes(): CobaltIrradiatorMeshHandles {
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

  // 1. Cutaway 1.8 m-Thick Biological Concrete Labyrinth Walls (Zig-Zag Radiation Maze)
  const bunkerGroup = new THREE.Group();
  const floorLeft = new THREE.Mesh(new THREE.BoxGeometry(3.95, 0.34, 4.9), palette.concreteShield);
  floorLeft.position.set(-3.15, -0.17, 0);
  const floorRight = new THREE.Mesh(new THREE.BoxGeometry(3.95, 0.34, 4.9), palette.concreteShield);
  floorRight.position.set(3.15, -0.17, 0);
  const backWall = new THREE.Mesh(new THREE.BoxGeometry(9.2, 2.9, 0.68), palette.concreteShield);
  backWall.position.set(0, 1.45, -2.18);
  const leftEndWall = new THREE.Mesh(new THREE.BoxGeometry(0.65, 2.9, 3.1), palette.concreteShield);
  leftEndWall.position.set(-4.35, 1.45, -0.55);
  const rightEndWall = new THREE.Mesh(new THREE.BoxGeometry(0.65, 2.9, 3.1), palette.concreteShield);
  rightEndWall.position.set(4.35, 1.45, -0.55);
  bunkerGroup.add(floorLeft, floorRight, backWall, leftEndWall, rightEndWall);

  // Zig-zag chicane maze baffles forcing multi-bounce gamma attenuation
  for (const [bx, bz, depthZ] of [
    [-2.95, 0.55, 2.15],
    [-1.95, -0.55, 2.45],
    [1.95, -0.55, 2.45],
    [2.95, 0.55, 2.15],
  ] as const) {
    const baffle = new THREE.Mesh(new THREE.BoxGeometry(0.56, 2.75, depthZ), palette.concreteShield);
    baffle.position.set(bx, 1.38, bz);
    bunkerGroup.add(baffle);
  }

  const cutawayWallGroup = new THREE.Group();
  const frontShieldMat = new THREE.MeshPhysicalMaterial({
    color: 0x64748b,
    transparent: true,
    opacity: 0.7,
    roughness: 0.78,
  });
  const frontWall = new THREE.Mesh(new THREE.BoxGeometry(7.1, 2.9, 0.58), frontShieldMat);
  frontWall.position.set(0, 1.45, 2.18);
  const roofSlab = new THREE.Mesh(new THREE.BoxGeometry(9.2, 0.48, 4.92), frontShieldMat);
  roofSlab.position.set(0, 3.04, 0);
  cutawayWallGroup.add(frontWall, roofSlab);
  bunkerGroup.add(cutawayWallGroup);
  registerPart("concrete-labyrinth", bunkerGroup);

  // 2. 6 m-Deep Stainless-Lined Deionized Water Pool & Volumetric Blue Cherenkov Glow
  const poolGroup = new THREE.Group();
  const poolBack = new THREE.Mesh(new THREE.BoxGeometry(2.36, 2.42, 0.16), palette.stainlessSteel);
  poolBack.position.set(0, -1.22, -0.96);
  const poolBottom = new THREE.Mesh(new THREE.BoxGeometry(2.36, 0.18, 1.98), palette.stainlessSteel);
  poolBottom.position.set(0, -2.38, 0);
  poolGroup.add(poolBack, poolBottom);

  for (const px of [-1.14, 1.14]) {
    const sideWall = new THREE.Mesh(new THREE.BoxGeometry(0.16, 2.42, 1.98), palette.stainlessSteel);
    sideWall.position.set(px, -1.22, 0);
    poolGroup.add(sideWall);
  }
  const poolCurb = new THREE.Mesh(new THREE.BoxGeometry(2.48, 0.08, 0.12), palette.warningYellow);
  poolCurb.position.set(0, 0.04, 0.96);
  poolGroup.add(poolCurb);

  // Stainless inspection ladder rungs along left liner wall
  for (let r = 0; r < 6; r++) {
    const rung = new THREE.Mesh(
      new THREE.CylinderGeometry(0.016, 0.016, 0.36, 8),
      palette.stainlessSteel,
    );
    rung.rotation.x = Math.PI / 2;
    rung.position.set(-1.02, -0.35 - r * 0.34, -0.55);
    poolGroup.add(rung);
  }

  const waterVolume = new THREE.Mesh(
    new THREE.BoxGeometry(2.12, 2.22, 1.78),
    new THREE.MeshPhysicalMaterial({
      color: 0x0284c7,
      transparent: true,
      opacity: 0.42,
      roughness: 0.08,
      metalness: 0.02,
      depthWrite: false,
    }),
  );
  waterVolume.position.set(0, -1.22, 0);
  poolGroup.add(waterVolume);

  const cherenkovHaloMat = new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.56,
    depthWrite: false,
  });
  const cherenkovHalo = new THREE.Mesh(new THREE.SphereGeometry(0.68, 24, 18), cherenkovHaloMat);
  cherenkovHalo.position.set(0, -1.46, 0);

  const cherenkovOuterConeMat = new THREE.MeshBasicMaterial({
    color: 0x0ea5e9,
    transparent: true,
    opacity: 0.24,
    depthWrite: false,
  });
  const cherenkovOuterCone = new THREE.Mesh(
    new THREE.CylinderGeometry(0.92, 0.58, 1.45, 24),
    cherenkovOuterConeMat,
  );
  cherenkovOuterCone.position.set(0, -1.32, 0);
  poolGroup.add(cherenkovHalo, cherenkovOuterCone);

  const cherenkovLight = new THREE.PointLight(0x38bdf8, 2.4, 4.8);
  cherenkovLight.position.set(0, -1.38, 0);
  poolGroup.add(cherenkovLight);
  registerPart("deionized-pool", poolGroup);

  // 3. Double-Encapsulated Co-60 Pencil Source Rack (child sourceRackGroup preserves exact hoist y)
  const sourceRackHolder = new THREE.Group();
  for (const gx of [-0.74, 0.74]) {
    const guidePost = new THREE.Mesh(
      new THREE.CylinderGeometry(0.024, 0.024, 4.5, 10),
      palette.benchRail,
    );
    guidePost.position.set(gx, 0.15, 0);
    sourceRackHolder.add(guidePost);
  }

  const sourceRackGroup = new THREE.Group();
  sourceRackGroup.position.set(0, -1.46, 0);

  const rackFrameTop = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.065, 0.09), palette.stainlessSteel);
  rackFrameTop.position.y = 0.46;
  const rackFrameBot = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.065, 0.09), palette.stainlessSteel);
  rackFrameBot.position.y = -0.46;
  sourceRackGroup.add(rackFrameTop, rackFrameBot);

  const pencilMat = new THREE.MeshStandardMaterial({
    color: 0x7dd3fc,
    emissive: 0x0ea5e9,
    emissiveIntensity: 1.3,
    roughness: 0.2,
    metalness: 0.68,
  });
  const pencilGeo = new THREE.CylinderGeometry(0.022, 0.022, 0.84, 10);
  const capGeo = new THREE.CylinderGeometry(0.028, 0.028, 0.06, 10);
  for (let i = 0; i < 12; i++) {
    const rx = -0.58 + (i * 1.16) / 11;
    const pencil = new THREE.Mesh(pencilGeo, pencilMat);
    pencil.position.set(rx, 0, 0);
    const capTop = new THREE.Mesh(capGeo, palette.stainlessSteel);
    capTop.position.set(rx, 0.41, 0);
    const capBot = new THREE.Mesh(capGeo, palette.stainlessSteel);
    capBot.position.set(rx, -0.41, 0);
    sourceRackGroup.add(pencil, capTop, capBot);
  }
  sourceRackHolder.add(sourceRackGroup);
  registerPart("co60-source-rack", sourceRackHolder);

  // 4. Overhead Cable Hoist & Grooved Pulley Sheaves
  const hoistGroup = new THREE.Group();
  const winchDrum = new THREE.Mesh(
    new THREE.CylinderGeometry(0.2, 0.2, 0.68, 20),
    palette.superconductorBlue,
  );
  winchDrum.rotation.z = Math.PI / 2;
  winchDrum.position.set(0, 3.44, -0.32);
  hoistGroup.add(winchDrum);

  const pulleySheaves: THREE.Group[] = [];
  for (const sx of [-0.48, 0.48]) {
    const bracket = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.26, 0.24), palette.darkAnodized);
    bracket.position.set(sx, 3.36, 0);
    hoistGroup.add(bracket);

    const sheave = new THREE.Group();
    sheave.position.set(sx, 3.36, 0);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.026, 10, 24), palette.brass);
    rim.rotation.y = Math.PI / 2;
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.06, 14), palette.stainlessSteel);
    hub.rotation.z = Math.PI / 2;
    sheave.add(rim, hub);
    hoistGroup.add(sheave);
    pulleySheaves.push(sheave);
  }

  const cableGeo = new THREE.CylinderGeometry(0.014, 0.014, 1, 8);
  const leftCable = new THREE.Mesh(cableGeo, palette.stainlessSteel);
  const rightCable = new THREE.Mesh(cableGeo, palette.stainlessSteel);
  hoistGroup.add(leftCable, rightCable);
  registerPart("cable-hoist", hoistGroup);

  // 5. Hardwired Safety Interlock Door & Status Beacon
  const interlockGroup = new THREE.Group();
  const interlockDoorMesh = new THREE.Mesh(
    new THREE.BoxGeometry(0.24, 2.08, 1.26),
    new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.4, metalness: 0.35 }),
  );
  interlockDoorMesh.position.set(-3.85, 1.04, 1.15);
  const interlockBeaconMat = new THREE.MeshStandardMaterial({
    color: 0x22c55e,
    emissive: 0x22c55e,
    emissiveIntensity: 0.9,
  });
  const interlockBeacon = new THREE.Mesh(new THREE.SphereGeometry(0.1, 14, 12), interlockBeaconMat);
  interlockBeacon.position.set(-3.85, 2.24, 1.15);
  interlockGroup.add(interlockDoorMesh, interlockBeacon);
  registerPart("interlock-door", interlockGroup);

  // 6. Closed-Loop Overhead Monorail Carrying Dragon-Fruit / Medical-Kit Cartons & Dosimeter Patches
  const conveyorGroup = new THREE.Group();
  const trackCurve = new THREE.CatmullRomCurve3(
    [
      new THREE.Vector3(-4.2, 2.18, 1.48),
      new THREE.Vector3(-2.45, 2.18, 1.42),
      new THREE.Vector3(-1.32, 2.18, 0.64),
      new THREE.Vector3(0, 2.18, 0.62),
      new THREE.Vector3(1.32, 2.18, 0.62),
      new THREE.Vector3(1.32, 2.18, -0.62),
      new THREE.Vector3(0, 2.18, -0.64),
      new THREE.Vector3(-1.32, 2.18, -0.6),
      new THREE.Vector3(2.45, 2.18, 1.38),
      new THREE.Vector3(4.15, 2.18, 1.48),
      new THREE.Vector3(1.85, 2.18, 1.88),
      new THREE.Vector3(-1.85, 2.18, 1.88),
    ],
    true,
  );
  conveyorGroup.add(
    new THREE.Mesh(new THREE.TubeGeometry(trackCurve, 96, 0.036, 10, true), palette.benchRail),
  );

  const cartonMat = new THREE.MeshStandardMaterial({
    color: 0xd97706,
    roughness: 0.66,
    metalness: 0.08,
  });
  const productBandMat = new THREE.MeshStandardMaterial({
    color: 0xe11d48,
    roughness: 0.42,
    metalness: 0.12,
  });
  const primaryDosimeterMat = new THREE.MeshStandardMaterial({
    color: 0xfacc15,
    emissive: 0xfacc15,
    emissiveIntensity: 0.4,
    roughness: 0.28,
  });

  const toteCarriers: {
    readonly group: THREE.Group;
    readonly dosimeterMat: THREE.MeshStandardMaterial;
    readonly phaseOffset: number;
  }[] = [];

  for (let c = 0; c < 5; c++) {
    const carrier = new THREE.Group();
    const trolley = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.09, 0.12), palette.darkAnodized);
    const hanger = new THREE.Mesh(
      new THREE.CylinderGeometry(0.018, 0.018, 0.72, 8),
      palette.stainlessSteel,
    );
    hanger.position.y = -0.36;
    const box = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.46, 0.44), cartonMat);
    box.position.y = -0.88;
    const band = new THREE.Mesh(new THREE.BoxGeometry(0.53, 0.1, 0.45), productBandMat);
    band.position.y = -0.76;

    const dosMat =
      c === 0
        ? primaryDosimeterMat
        : new THREE.MeshStandardMaterial({
            color: 0xfacc15,
            emissive: 0xfacc15,
            emissiveIntensity: 0.32,
            roughness: 0.3,
          });
    const patchFront = new THREE.Mesh(new THREE.PlaneGeometry(0.18, 0.12), dosMat);
    patchFront.position.set(0, -0.92, 0.226);
    const patchBack = new THREE.Mesh(new THREE.PlaneGeometry(0.18, 0.12), dosMat);
    patchBack.rotation.y = Math.PI;
    patchBack.position.set(0, -0.92, -0.226);

    carrier.add(trolley, hanger, box, band, patchFront, patchBack);
    conveyorGroup.add(carrier);
    toteCarriers.push({ group: carrier, dosimeterMat: dosMat, phaseOffset: c * 0.2 });
  }
  registerPart("monorail-conveyor", conveyorGroup);

  // 7. Exit GM Portal Monitor & Coaxial Cable Harness (0 Bq Verification)
  const gmPortalGroup = new THREE.Group();
  for (const gz of [0.92, 1.98]) {
    const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.22, 2.38, 0.18), palette.stainlessSteel);
    pillar.position.set(3.75, 1.19, gz);
    gmPortalGroup.add(pillar);
  }
  const archTop = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.2, 1.26), palette.superconductorBlue);
  archTop.position.set(3.75, 2.44, 1.45);
  const gmMeterUnit = createInstrumentChassis(0.76, 0.88, 0.58, 0x052e16);
  gmMeterUnit.position.set(4.22, 0, 1.95);
  gmPortalGroup.add(
    archTop,
    gmMeterUnit,
    createCoaxialCable(
      [
        [3.75, 1.85, 1.98],
        [3.98, 1.15, 2.08],
        [4.22, 0.72, 1.95],
      ],
      0.024,
      0x0f172a,
    ),
  );
  registerPart("gm-exit-portal", gmPortalGroup);

  // Exploded Rig Controller
  const explodedRig = createExplodedRigController(root, partRecord, COBALT_IRRADIATOR_COMPONENTS);
  const setExploded = (amount: number) => {
    explodedRig.setExploded(amount);
  };

  // Isotropic 1.17 & 1.33 MeV Gamma Field Pool
  const gammaPool = createInstancedParticlePool(56, 0.038, 0x38bdf8, 8);
  root.add(gammaPool.mesh);

  const tmpPos = new THREE.Vector3();
  const gammaCol1 = new THREE.Color(0x38bdf8);
  const gammaCol2 = new THREE.Color(0xfacc15);

  const updateFromState = (state: CobaltIrradiatorData, _dt: number, elapsedSec: number) => {
    const hoistFrac = THREE.MathUtils.clamp(state.sourceHoistPct / 100, 0, 1);
    const rackY = THREE.MathUtils.lerp(-1.46, 1.08, hoistFrac);
    sourceRackGroup.position.y = rackY;

    for (const sh of pulleySheaves) {
      sh.rotation.x = hoistFrac * Math.PI * 5;
    }

    const cableLen = Math.max(0.28, 3.36 - (rackY + 0.46));
    for (const [cab, cx] of [
      [leftCable, -0.48],
      [rightCable, 0.48],
    ] as const) {
      cab.scale.set(1, cableLen, 1);
      cab.position.set(cx, 3.36 - cableLen / 2, 0);
    }

    cherenkovHalo.position.y = Math.min(-0.35, rackY);
    cherenkovHaloMat.opacity = THREE.MathUtils.clamp(state.cherenkovGlowNorm * 0.58, 0.08, 0.68);
    cherenkovOuterConeMat.opacity = THREE.MathUtils.clamp(state.cherenkovGlowNorm * 0.28, 0.04, 0.34);
    cherenkovLight.intensity = 0.55 + state.cherenkovGlowNorm * 2.5;

    interlockDoorMesh.position.z = state.interlockClosed ? 1.15 : 1.98;
    const safeOk = state.interlockClosed && !state.interlockAlarmLatched;
    interlockBeaconMat.color.setHex(safeOk ? 0x22c55e : 0xef4444);
    interlockBeaconMat.emissive.setHex(safeOk ? 0x22c55e : 0xef4444);

    // Carton label band reflects product preset (dragon-fruit crimson, surgical sterile sky, seed amber)
    productBandMat.color.setHex(
      state.productId === "surgical_kit"
        ? 0x0284c7
        : state.productId === "dragon_fruit"
          ? 0xe11d48
          : 0x65a30d,
    );
    cartonMat.color.setHex(state.productId === "surgical_kit" ? 0xe2e8f0 : 0xd97706);

    primaryDosimeterMat.color.set(state.dosimeterHex);
    primaryDosimeterMat.emissive.set(state.dosimeterHex);

    for (let i = 0; i < toteCarriers.length; i++) {
      const tc = toteCarriers[i];
      const u = (state.conveyorPhase + tc.phaseOffset) % 1;
      trackCurve.getPointAt(u, tmpPos);
      tc.group.position.copy(tmpPos);
      if (i > 0) {
        const estRatio = hoistFrac > 0.25 ? THREE.MathUtils.clamp((u - 0.18) / 0.48, 0, 1) : 0;
        const hex = computeDosimeterHexColor(estRatio * state.targetDoseKgy, state.targetDoseKgy);
        tc.dosimeterMat.color.set(hex);
        tc.dosimeterMat.emissive.set(hex);
      }
    }

    const maxRadius = hoistFrac > 0.22 ? 1.88 : 0.52;
    const count = gammaPool.capacity;
    for (let i = 0; i < count; i++) {
      const prog = (elapsedSec * 1.85 + i * 0.137) % 1;
      const theta = i * 2.39996;
      const zDir = (i % 13) / 6 - 1;
      const rXY = Math.sqrt(Math.max(0.05, 1 - zDir * zDir * 0.65));
      const rad = 0.18 + prog * maxRadius;
      gammaPool.setParticle(
        i,
        sourceRackHolder.position.x + THREE.MathUtils.clamp(Math.cos(theta) * rXY * rad, -1.9, 1.9),
        sourceRackHolder.position.y + THREE.MathUtils.clamp(rackY + zDir * rad * 0.68, -2.2, 2.65),
        sourceRackHolder.position.z + Math.sin(theta) * rXY * rad * 0.72,
        0.92,
        i % 2 === 0 ? gammaCol1 : gammaCol2,
      );
    }
    gammaPool.commit(count);
  };

  const setCutaway = (enabled: boolean) => {
    cutawayWallGroup.visible = !enabled;
  };

  const setSelectedPart = (partId: string | null) => {
    for (const [id, grp] of partGroups.entries()) {
      const selected = id === partId;
      grp.traverse((child) => {
        if (child instanceof THREE.Mesh && child.material instanceof THREE.MeshStandardMaterial) {
          if (
            child.material === pencilMat ||
            child.material === interlockBeaconMat ||
            child.material === primaryDosimeterMat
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
    cutawayWallGroup,
    bunkerGroup,
    sourceRackHolder,
    sourceRackGroup,
    hoistGroup,
    conveyorGroup,
    interlockDoorMesh,
    cherenkovHaloMat,
    primaryDosimeterMat,
    explodedRig,
    updateFromState,
    setCutaway,
    setExploded,
    setSelectedPart,
  };
}

export function buildCobaltIrradiatorScene(
  _scene: THREE.Scene,
  getLiveState: () => CobaltIrradiatorData,
): BuiltV3Scene {
  const handles = createCobaltIrradiatorMeshes();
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
