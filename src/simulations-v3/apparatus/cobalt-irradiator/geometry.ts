import * as THREE from "three";
import {
  createInstancedParticlePool,
  createInstrumentChassis,
  createLabMaterialPalette,
  tagPartGroup,
} from "../../core/hardware-primitives";
import type { BuiltV3Scene } from "../../core/webgl-stage";
import {
  computeDosimeterHexColor,
  type CobaltIrradiatorData,
} from "../../physics/cobalt-irradiator-engine";

export interface CobaltIrradiatorMeshHandles {
  readonly root: THREE.Group;
  readonly cutawayWallGroup: THREE.Group;
  readonly sourceRackGroup: THREE.Group;
  readonly interlockDoorMesh: THREE.Mesh;
  readonly cherenkovHaloMat: THREE.MeshBasicMaterial;
  readonly primaryDosimeterMat: THREE.MeshStandardMaterial;
  readonly updateFromState: (state: CobaltIrradiatorData, dt: number, elapsedSec: number) => void;
  readonly setCutaway: (enabled: boolean) => void;
  readonly setSelectedPart: (partId: string | null) => void;
}

export function createCobaltIrradiatorMeshes(): CobaltIrradiatorMeshHandles {
  const root = new THREE.Group();
  const palette = createLabMaterialPalette();
  const partGroups = new Map<string, THREE.Object3D>();
  const registerPart = (id: string, obj: THREE.Object3D) => {
    tagPartGroup(obj, id);
    partGroups.set(id, obj);
    root.add(obj);
  };

  // 1. Thick Biological Concrete Labyrinth Bunker
  const bunkerGroup = new THREE.Group();
  const floorLeft = new THREE.Mesh(
    new THREE.BoxGeometry(3.85, 0.32, 4.6),
    palette.concreteShield,
  );
  floorLeft.position.set(-3.05, -0.16, 0);
  bunkerGroup.add(floorLeft);

  const floorRight = new THREE.Mesh(
    new THREE.BoxGeometry(3.85, 0.32, 4.6),
    palette.concreteShield,
  );
  floorRight.position.set(3.05, -0.16, 0);
  bunkerGroup.add(floorRight);

  const backWall = new THREE.Mesh(
    new THREE.BoxGeometry(8.8, 2.85, 0.55),
    palette.concreteShield,
  );
  backWall.position.set(0, 1.42, -2.05);
  bunkerGroup.add(backWall);

  // Chicane labyrinth internal concrete baffles stopping scattered gamma rays
  const leftBaffle = new THREE.Mesh(
    new THREE.BoxGeometry(0.52, 2.65, 2.75),
    palette.concreteShield,
  );
  leftBaffle.position.set(-2.15, 1.32, -0.35);
  bunkerGroup.add(leftBaffle);

  const rightBaffle = new THREE.Mesh(
    new THREE.BoxGeometry(0.52, 2.65, 2.75),
    palette.concreteShield,
  );
  rightBaffle.position.set(2.15, 1.32, -0.35);
  bunkerGroup.add(rightBaffle);

  // Toggleable front concrete shield wall & roof slab for cutaway toggle
  const cutawayWallGroup = new THREE.Group();
  const frontShieldMat = new THREE.MeshPhysicalMaterial({
    color: 0x64748b,
    transparent: true,
    opacity: 0.72,
    roughness: 0.78,
  });
  const frontWall = new THREE.Mesh(new THREE.BoxGeometry(6.8, 2.85, 0.45), frontShieldMat);
  frontWall.position.set(0, 1.42, 2.05);
  cutawayWallGroup.add(frontWall);

  const roofSlab = new THREE.Mesh(new THREE.BoxGeometry(8.8, 0.42, 4.55), frontShieldMat);
  roofSlab.position.set(0, 2.95, 0);
  cutawayWallGroup.add(roofSlab);
  bunkerGroup.add(cutawayWallGroup);
  registerPart("concrete-labyrinth", bunkerGroup);

  // 2. Deep Deionized Water Storage Pool & Blue Cherenkov Glow
  const poolGroup = new THREE.Group();
  const poolBack = new THREE.Mesh(
    new THREE.BoxGeometry(2.35, 2.25, 0.16),
    palette.stainlessSteel,
  );
  poolBack.position.set(0, -1.15, -0.95);
  poolGroup.add(poolBack);

  const poolBottom = new THREE.Mesh(
    new THREE.BoxGeometry(2.35, 0.18, 1.95),
    palette.stainlessSteel,
  );
  poolBottom.position.set(0, -2.25, 0);
  poolGroup.add(poolBottom);

  for (const px of [-1.14, 1.14]) {
    const sideWall = new THREE.Mesh(
      new THREE.BoxGeometry(0.16, 2.25, 1.95),
      palette.stainlessSteel,
    );
    sideWall.position.set(px, -1.15, 0);
    poolGroup.add(sideWall);
  }

  const waterVolume = new THREE.Mesh(
    new THREE.BoxGeometry(2.12, 2.05, 1.76),
    new THREE.MeshPhysicalMaterial({
      color: 0x0284c7,
      transparent: true,
      opacity: 0.42,
      roughness: 0.08,
      metalness: 0.02,
      depthWrite: false,
    }),
  );
  waterVolume.position.set(0, -1.14, 0);
  poolGroup.add(waterVolume);

  const cherenkovHaloMat = new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.55,
    depthWrite: false,
  });
  const cherenkovHalo = new THREE.Mesh(new THREE.SphereGeometry(0.72, 24, 18), cherenkovHaloMat);
  cherenkovHalo.position.set(0, -1.42, 0);
  poolGroup.add(cherenkovHalo);

  const cherenkovLight = new THREE.PointLight(0x38bdf8, 2.2, 4.5);
  cherenkovLight.position.set(0, -1.35, 0);
  poolGroup.add(cherenkovLight);
  registerPart("deionized-pool", poolGroup);

  // 3. Double-Encapsulated Co-60 Pencil-Rod Source Rack
  const sourceRackGroup = new THREE.Group();
  sourceRackGroup.position.set(0, -1.42, 0);

  const rackFrameTop = new THREE.Mesh(
    new THREE.BoxGeometry(1.32, 0.06, 0.08),
    palette.stainlessSteel,
  );
  rackFrameTop.position.y = 0.46;
  sourceRackGroup.add(rackFrameTop);

  const rackFrameBot = new THREE.Mesh(
    new THREE.BoxGeometry(1.32, 0.06, 0.08),
    palette.stainlessSteel,
  );
  rackFrameBot.position.y = -0.46;
  sourceRackGroup.add(rackFrameBot);

  const pencilMat = new THREE.MeshStandardMaterial({
    color: 0x7dd3fc,
    emissive: 0x0ea5e9,
    emissiveIntensity: 1.25,
    roughness: 0.22,
    metalness: 0.65,
  });
  const pencilGeo = new THREE.CylinderGeometry(0.024, 0.024, 0.86, 10);
  for (let i = 0; i < 11; i++) {
    const rx = -0.55 + i * 0.11;
    const pencil = new THREE.Mesh(pencilGeo, pencilMat);
    pencil.position.set(rx, 0, 0);
    sourceRackGroup.add(pencil);
  }
  registerPart("co60-source-rack", sourceRackGroup);

  // 4. Cable Hoist Winch & Guide Rails
  const hoistGroup = new THREE.Group();
  const winchDrum = new THREE.Mesh(
    new THREE.CylinderGeometry(0.2, 0.2, 0.72, 18),
    palette.superconductorBlue,
  );
  winchDrum.rotation.z = Math.PI / 2;
  winchDrum.position.set(0, 3.32, 0);
  hoistGroup.add(winchDrum);

  const cableGeo = new THREE.CylinderGeometry(0.014, 0.014, 1, 8);
  const leftCable = new THREE.Mesh(cableGeo, palette.stainlessSteel);
  const rightCable = new THREE.Mesh(cableGeo, palette.stainlessSteel);
  hoistGroup.add(leftCable, rightCable);
  registerPart("cable-hoist", hoistGroup);

  // 5. Hardwired Safety Interlock Door & Status Beacon
  const interlockGroup = new THREE.Group();
  const doorMat = new THREE.MeshStandardMaterial({
    color: 0xfacc15,
    roughness: 0.42,
    metalness: 0.35,
  });
  const interlockDoorMesh = new THREE.Mesh(
    new THREE.BoxGeometry(0.24, 2.05, 1.25),
    doorMat,
  );
  interlockDoorMesh.position.set(-3.85, 1.02, 1.15);
  interlockGroup.add(interlockDoorMesh);

  const interlockBeaconMat = new THREE.MeshStandardMaterial({
    color: 0x22c55e,
    emissive: 0x22c55e,
    emissiveIntensity: 0.9,
  });
  const interlockBeacon = new THREE.Mesh(
    new THREE.SphereGeometry(0.1, 14, 12),
    interlockBeaconMat,
  );
  interlockBeacon.position.set(-3.85, 2.22, 1.15);
  interlockGroup.add(interlockBeacon);
  registerPart("interlock-door", interlockGroup);

  // 6. Overhead Monorail Conveyor & Product Cartons with Radiochromic Dosimeters
  const conveyorGroup = new THREE.Group();
  const trackCurve = new THREE.CatmullRomCurve3(
    [
      new THREE.Vector3(-4.55, 2.18, 0.95),
      new THREE.Vector3(-2.85, 2.18, 1.25),
      new THREE.Vector3(-1.25, 2.18, 0.62),
      new THREE.Vector3(0, 2.18, 0.58),
      new THREE.Vector3(1.15, 2.18, 0.52),
      new THREE.Vector3(1.15, 2.18, -0.58),
      new THREE.Vector3(0, 2.18, -0.62),
      new THREE.Vector3(-1.15, 2.18, -0.52),
      new THREE.Vector3(1.55, 2.18, 0.98),
      new THREE.Vector3(2.85, 2.18, 1.22),
      new THREE.Vector3(4.45, 2.18, 0.95),
    ],
    false,
  );

  const railMesh = new THREE.Mesh(
    new THREE.TubeGeometry(trackCurve, 72, 0.036, 10, false),
    palette.benchRail,
  );
  conveyorGroup.add(railMesh);

  const cartonMat = new THREE.MeshStandardMaterial({
    color: 0xd97706,
    roughness: 0.68,
    metalness: 0.08,
  });
  const primaryDosimeterMat = new THREE.MeshStandardMaterial({
    color: 0xfacc15,
    emissive: 0xfacc15,
    emissiveIntensity: 0.35,
    roughness: 0.3,
  });

  const toteCarriers: {
    readonly group: THREE.Group;
    readonly dosimeterMat: THREE.MeshStandardMaterial;
    readonly phaseOffset: number;
  }[] = [];

  for (let c = 0; c < 4; c++) {
    const carrier = new THREE.Group();
    const hanger = new THREE.Mesh(
      new THREE.CylinderGeometry(0.018, 0.018, 0.72, 8),
      palette.stainlessSteel,
    );
    hanger.position.y = -0.36;
    carrier.add(hanger);

    const box = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.46, 0.44), cartonMat);
    box.position.y = -0.88;
    carrier.add(box);

    const dosMat =
      c === 0
        ? primaryDosimeterMat
        : new THREE.MeshStandardMaterial({
            color: 0xfacc15,
            emissive: 0xfacc15,
            emissiveIntensity: 0.3,
            roughness: 0.3,
          });
    const sticker = new THREE.Mesh(new THREE.PlaneGeometry(0.18, 0.12), dosMat);
    sticker.position.set(0, -0.86, 0.226);
    carrier.add(sticker);

    conveyorGroup.add(carrier);
    toteCarriers.push({ group: carrier, dosimeterMat: dosMat, phaseOffset: c * 0.24 });
  }
  registerPart("monorail-conveyor", conveyorGroup);

  // 7. Exit Portal GM Contamination Monitor (0 Bq Residual Verification)
  const gmPortalGroup = new THREE.Group();
  for (const gz of [0.42, 1.48]) {
    const pillar = new THREE.Mesh(
      new THREE.BoxGeometry(0.22, 2.35, 0.18),
      palette.stainlessSteel,
    );
    pillar.position.set(3.75, 1.18, gz);
    gmPortalGroup.add(pillar);
  }
  const archTop = new THREE.Mesh(
    new THREE.BoxGeometry(0.26, 0.2, 1.26),
    palette.superconductorBlue,
  );
  archTop.position.set(3.75, 2.42, 0.95);
  gmPortalGroup.add(archTop);

  const gmMeterUnit = createInstrumentChassis(0.75, 0.85, 0.58, 0x052e16);
  gmMeterUnit.position.set(4.15, 0, 1.65);
  gmPortalGroup.add(gmMeterUnit);
  registerPart("gm-exit-portal", gmPortalGroup);

  // 60 FPS InstancedMesh Isotropic 1.17 & 1.33 MeV Gamma Field
  const gammaPool = createInstancedParticlePool(56, 0.038, 0x38bdf8, 8);
  root.add(gammaPool.mesh);

  const tmpPos = new THREE.Vector3();
  const gammaCol1 = new THREE.Color(0x38bdf8);
  const gammaCol2 = new THREE.Color(0xfacc15);

  const updateFromState = (state: CobaltIrradiatorData, _dt: number, elapsedSec: number) => {
    // 1. Source rack vertical position (-1.42 m in pool -> +1.08 m in chamber)
    const hoistFrac = THREE.MathUtils.clamp(state.sourceHoistPct / 100, 0, 1);
    const rackY = THREE.MathUtils.lerp(-1.42, 1.08, hoistFrac);
    sourceRackGroup.position.y = rackY;

    // Update hoist cables length & midpoint
    const cableLen = Math.max(0.3, 3.32 - (rackY + 0.46));
    for (const [cab, cx] of [
      [leftCable, -0.48],
      [rightCable, 0.48],
    ] as const) {
      cab.scale.set(1, cableLen, 1);
      cab.position.set(cx, 3.32 - cableLen / 2, 0);
    }

    // 2. Cherenkov glow inside deionized water pool
    cherenkovHalo.position.y = Math.min(-0.35, rackY);
    cherenkovHaloMat.opacity = THREE.MathUtils.clamp(state.cherenkovGlowNorm * 0.58, 0.08, 0.68);
    cherenkovLight.intensity = 0.5 + state.cherenkovGlowNorm * 2.4;

    // 3. Safety Interlock Door position & warning beacon
    interlockDoorMesh.position.z = state.interlockClosed ? 1.15 : 1.98;
    const safeOk = state.interlockClosed && !state.interlockAlarmLatched;
    interlockBeaconMat.color.setHex(safeOk ? 0x22c55e : 0xef4444);
    interlockBeaconMat.emissive.setHex(safeOk ? 0x22c55e : 0xef4444);

    // 4. Conveyor cartons & Radiochromic Dosimeter smooth color change (Yellow -> Red)
    primaryDosimeterMat.color.set(state.dosimeterHex);
    primaryDosimeterMat.emissive.set(state.dosimeterHex);

    for (let i = 0; i < toteCarriers.length; i++) {
      const tc = toteCarriers[i];
      const u = (state.conveyorPhase + tc.phaseOffset) % 1;
      trackCurve.getPointAt(u, tmpPos);
      tc.group.position.copy(tmpPos);
      if (i > 0) {
        // Peer cartons reflect spatial progress past the source zone (u > 0.52 = irradiated red)
        const estRatio = hoistFrac > 0.25 ? THREE.MathUtils.clamp((u - 0.22) / 0.5, 0, 1) : 0;
        const hex = computeDosimeterHexColor(estRatio * state.targetDoseKgy, state.targetDoseKgy);
        tc.dosimeterMat.color.set(hex);
        tc.dosimeterMat.emissive.set(hex);
      }
    }

    // 5. Isotropic 1.17 & 1.33 MeV Gamma Wave-Packets
    const maxRadius = hoistFrac > 0.22 ? 1.95 : 0.52;
    const count = gammaPool.capacity;
    for (let i = 0; i < count; i++) {
      const prog = (elapsedSec * 1.85 + i * 0.137) % 1;
      const theta = i * 2.39996;
      const zDir = ((i % 13) / 6) - 1;
      const rXY = Math.sqrt(Math.max(0.05, 1 - zDir * zDir * 0.65));
      const rad = 0.18 + prog * maxRadius;
      const gx = Math.cos(theta) * rXY * rad;
      const gy = rackY + zDir * rad * 0.68;
      const gz = Math.sin(theta) * rXY * rad * 0.72;
      gammaPool.setParticle(
        i,
        THREE.MathUtils.clamp(gx, -2.02, 2.02),
        THREE.MathUtils.clamp(gy, -2.15, 2.65),
        gz,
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
    sourceRackGroup,
    interlockDoorMesh,
    cherenkovHaloMat,
    primaryDosimeterMat,
    updateFromState,
    setCutaway,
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
    setSelectedPart: handles.setSelectedPart,
  };
}
