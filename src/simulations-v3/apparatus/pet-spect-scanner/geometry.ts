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
  PET_BORE_RADIUS_M,
  PET_RING_MODULE_COUNT,
  type PetSpectData,
} from "../../physics/pet-spect-engine";
import { PET_SPECT_COMPONENTS } from "./parts";
import {
  buildAnatomicalPhantomRig,
  buildGammaCameraHead,
  buildHydraulicPatientCouch,
} from "./pet-subassemblies";

const BORE_CENTER_Y = 1.42;
const SCENE_RING_RADIUS = 1.38;
const METER_TO_SCENE = SCENE_RING_RADIUS / PET_BORE_RADIUS_M;

export interface PetSpectMeshHandles {
  readonly root: THREE.Group;
  readonly cutawayShroudGroup: THREE.Group;
  readonly gantryGroup: THREE.Group;
  readonly lysoGroup: THREE.Group;
  readonly lysoModuleMeshes: readonly THREE.Mesh[];
  readonly spectHeadGroup: THREE.Group;
  readonly spectOppositeHeadGroup: THREE.Group;
  readonly couchGroup: THREE.Group;
  readonly slidingBedGroup: THREE.Group;
  readonly explodedRig: ExplodedRigController;
  readonly updateFromState: (state: PetSpectData, dt: number, elapsedSec: number) => void;
  readonly setCutaway: (enabled: boolean) => void;
  readonly setExploded: (amount: number) => void;
  readonly setSelectedPart: (partId: string | null) => void;
}

export function createPetSpectMeshes(): PetSpectMeshHandles {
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

  const floor = new THREE.Mesh(new THREE.BoxGeometry(9.8, 0.22, 7.0), palette.benchTop);
  floor.position.set(0, -0.11, 0.35);
  root.add(floor);

  // 1. Curved Medical-White Gantry Housing with Transparent Cutaway Cowling
  const gantryGroup = new THREE.Group();
  const gantryPedestal = new THREE.Mesh(
    new THREE.BoxGeometry(2.85, 0.46, 1.24),
    new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.38, metalness: 0.35 }),
  );
  gantryPedestal.position.set(0, 0.23, -0.05);
  gantryGroup.add(gantryPedestal);

  const ringShape = new THREE.Shape();
  ringShape.absarc(0, 0, 1.88, 0, Math.PI * 2, false);
  const boreHole = new THREE.Path();
  boreHole.absarc(0, 0, 1.1, 0, Math.PI * 2, true);
  ringShape.holes.push(boreHole);

  const medicalWhiteMat = new THREE.MeshStandardMaterial({
    color: 0xf1f5f9,
    roughness: 0.26,
    metalness: 0.14,
  });
  const rearGantryGeo = new THREE.ExtrudeGeometry(ringShape, {
    depth: 0.58,
    bevelEnabled: true,
    bevelSegments: 3,
    bevelSize: 0.055,
    bevelThickness: 0.055,
    curveSegments: 44,
  });
  const rearGantry = new THREE.Mesh(rearGantryGeo, medicalWhiteMat);
  rearGantry.position.set(0, BORE_CENTER_Y, -0.66);
  const boreTrim = new THREE.Mesh(
    new THREE.TorusGeometry(1.11, 0.026, 12, 56),
    new THREE.MeshStandardMaterial({
      color: 0x0ea5e9,
      emissive: 0x0284c7,
      emissiveIntensity: 0.45,
      roughness: 0.25,
    }),
  );
  boreTrim.position.set(0, BORE_CENTER_Y, -0.04);
  gantryGroup.add(rearGantry, boreTrim);

  const cutawayShroudGroup = new THREE.Group();
  const frontShroudGeo = new THREE.ExtrudeGeometry(ringShape, {
    depth: 0.5,
    bevelEnabled: true,
    bevelSegments: 3,
    bevelSize: 0.055,
    bevelThickness: 0.055,
    curveSegments: 44,
  });
  const frontShroud = new THREE.Mesh(
    frontShroudGeo,
    new THREE.MeshPhysicalMaterial({
      color: 0xf8fafc,
      transparent: true,
      opacity: 0.86,
      roughness: 0.22,
    }),
  );
  frontShroud.position.set(0, BORE_CENTER_Y, 0.1);
  cutawayShroudGroup.add(frontShroud);
  gantryGroup.add(cutawayShroudGroup);
  registerPart("scanner-gantry", gantryGroup);

  // 2. 28-Block LYSO Scintillation Crystal + SiPM Ring
  const lysoGroup = new THREE.Group();
  const supportRing = new THREE.Mesh(
    new THREE.TorusGeometry(SCENE_RING_RADIUS + 0.19, 0.045, 12, 56),
    palette.benchRail,
  );
  supportRing.position.set(0, BORE_CENTER_Y, 0);
  lysoGroup.add(supportRing);

  const lysoModuleMeshes: THREE.Mesh[] = [];
  const lysoModuleMats: THREE.MeshStandardMaterial[] = [];
  const crystalGeo = new THREE.BoxGeometry(0.21, 0.15, 0.42);
  const sipmGeo = new THREE.BoxGeometry(0.2, 0.045, 0.39);
  const asicGeo = new THREE.BoxGeometry(0.18, 0.08, 0.36);
  const sipmMat = new THREE.MeshStandardMaterial({
    color: 0x0f766e,
    roughness: 0.3,
    metalness: 0.68,
  });

  for (let i = 0; i < PET_RING_MODULE_COUNT; i++) {
    const ang = ((i + 0.5) / PET_RING_MODULE_COUNT) * Math.PI * 2;
    const modHolder = new THREE.Group();
    modHolder.position.set(
      Math.cos(ang) * SCENE_RING_RADIUS,
      BORE_CENTER_Y + Math.sin(ang) * SCENE_RING_RADIUS,
      0,
    );
    modHolder.rotation.z = ang + Math.PI / 2;

    const mat = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0284c7,
      emissiveIntensity: 0.24,
      roughness: 0.16,
      metalness: 0.32,
    });
    const crystal = new THREE.Mesh(crystalGeo, mat);
    const sipmWafer = new THREE.Mesh(sipmGeo, sipmMat);
    sipmWafer.position.y = -0.1;
    const asicBoard = new THREE.Mesh(asicGeo, palette.copperCoil);
    asicBoard.position.y = -0.17;
    modHolder.add(crystal, sipmWafer, asicBoard);

    lysoModuleMeshes.push(crystal);
    lysoModuleMats.push(mat);
    lysoGroup.add(modHolder);
  }
  registerPart("lyso-detector-ring", lysoGroup);

  // 3. Dual-Head Gamma Camera with Honeycomb Parallel-Hole Lead Collimator
  const spectPivotGroup = new THREE.Group();
  spectPivotGroup.position.set(0, BORE_CENTER_Y, 0);
  const spectHeadGroup = buildGammaCameraHead(palette);
  spectHeadGroup.position.set(0, 0.9, 0);
  const spectOppositeHeadGroup = buildGammaCameraHead(palette);
  spectOppositeHeadGroup.rotation.z = Math.PI;
  spectOppositeHeadGroup.position.set(0, -0.9, 0);
  spectPivotGroup.add(spectHeadGroup, spectOppositeHeadGroup);
  registerPart("spect-gamma-head", spectPivotGroup);

  // 4. Hydraulic Scissor-Lift Carbon-Fiber Couch & 5. Anatomical Phantom
  const { couchGroup, slidingBedGroup } = buildHydraulicPatientCouch(palette);
  registerPart("patient-couch", couchGroup);

  const lesionSceneX = 0.068 * METER_TO_SCENE;
  const lesionSceneY = BORE_CENTER_Y + 0.048 * METER_TO_SCENE;
  const {
    phantomGroup,
    phantomSlideGroup,
    lesionMat,
    annihilationFlash,
    annihilationFlashMat,
  } = buildAnatomicalPhantomRig(lesionSceneX, lesionSceneY);
  registerPart("anatomical-phantom", phantomGroup);

  // 6-7. Fast Coincidence Timing Unit & Radiologist Workstation + Coaxial Harnesses
  const coincGroup = new THREE.Group();
  const coincRack = createInstrumentChassis(0.95, 1.3, 0.8, 0x082f49);
  coincRack.position.set(2.38, 0, -0.45);
  coincRack.rotation.y = -0.35;
  coincGroup.add(
    coincRack,
    createCoaxialCable(
      [
        [1.42, 0.42, -0.35],
        [1.88, 0.16, -0.42],
        [2.12, 0.48, -0.45],
      ],
      0.026,
      0x0f172a,
    ),
    createCoaxialCable(
      [
        [1.38, 0.62, -0.25],
        [1.85, 0.24, -0.3],
        [2.12, 0.66, -0.38],
      ],
      0.024,
      0x0284c7,
    ),
  );
  registerPart("coincidence-electronics", coincGroup);

  const workstationGroup = new THREE.Group();
  const workstation = createInstrumentChassis(1.54, 1.06, 0.88, 0x064e3b);
  workstation.position.set(-2.25, 0, 1.75);
  workstation.rotation.y = 0.42;
  workstationGroup.add(
    workstation,
    createCoaxialCable(
      [
        [-1.62, 0.35, 1.58],
        [-0.85, 0.08, 1.15],
        [-0.38, 0.25, 0.38],
      ],
      0.025,
      0x1e293b,
    ),
  );
  registerPart("radiologist-workstation", workstationGroup);

  let explodedAmount = 0;
  const explodedRig = createExplodedRigController(root, partRecord, PET_SPECT_COMPONENTS);
  const setExploded = (amount: number) => {
    explodedAmount = Math.max(0, Math.min(1, Number.isFinite(amount) ? amount : 0));
    explodedRig.setExploded(explodedAmount);
    spectHeadGroup.position.y = 0.9 + 0.36 * explodedAmount;
    spectOppositeHeadGroup.position.y = -0.9 - 0.36 * explodedAmount;
    if (explodedAmount > 0.05) {
      spectPivotGroup.visible = true;
    }
  };

  const maxSegments = 20;
  const linePositions = new Float32Array(maxSegments * 2 * 3);
  const lineColors = new Float32Array(maxSegments * 2 * 3);
  const lineGeo = new THREE.BufferGeometry();
  lineGeo.setAttribute("position", new THREE.BufferAttribute(linePositions, 3));
  lineGeo.setAttribute("color", new THREE.BufferAttribute(lineColors, 3));
  const rayLines = new THREE.LineSegments(
    lineGeo,
    new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.88 }),
  );
  rayLines.frustumCulled = false;
  root.add(rayLines);

  const particlePool = createInstancedParticlePool(64, 0.038, 0xfacc15, 8);
  root.add(particlePool.mesh);

  const goldCol = new THREE.Color(0xfacc15);
  const flashWhiteCol = new THREE.Color(0xfef9c3);
  const greenCol = new THREE.Color(0x4ade80);
  const orangeCol = new THREE.Color(0xf97316);
  const cyanCol = new THREE.Color(0x38bdf8);

  const updateFromState = (state: PetSpectData, _dt: number, elapsedSec: number) => {
    const zShift = (state.couchOffsetMm / 260) * 1.05;
    slidingBedGroup.position.z = zShift;
    phantomSlideGroup.position.z = zShift;

    const pulse = 0.5 + 0.5 * Math.sin(elapsedSec * 14);
    annihilationFlash.visible = state.mode === "pet_coincidence";
    annihilationFlash.scale.setScalar(0.85 + 0.45 * pulse);
    annihilationFlashMat.opacity = 0.28 + 0.48 * pulse;

    for (let i = 0; i < lysoModuleMats.length; i++) {
      const isHit =
        state.mode === "pet_coincidence" &&
        state.activeModules !== null &&
        (state.activeModules[0] === i || state.activeModules[1] === i);
      lysoModuleMats[i].color.setHex(isHit ? 0xfef08a : 0x38bdf8);
      lysoModuleMats[i].emissive.setHex(isHit ? 0xf59e0b : 0x0284c7);
      lysoModuleMats[i].emissiveIntensity = isHit ? 1.45 : 0.22;
    }

    spectPivotGroup.visible = state.mode === "spect_collimator" || explodedAmount > 0.05;
    if (state.mode === "spect_collimator") {
      spectPivotGroup.rotation.z = (state.gantryAngleDeg * Math.PI) / 180 - Math.PI / 2;
    }

    linePositions.fill(0);
    lineColors.fill(0);

    if (state.mode === "pet_coincidence") {
      const lors = state.recentLors;
      let segCount = 0;
      let pIdx = 0;
      for (let i = 0; i < lors.length && segCount < maxSegments; i++) {
        const ev = lors[i];
        const ax = ev.hitA[0] * METER_TO_SCENE;
        const ay = BORE_CENTER_Y + ev.hitA[1] * METER_TO_SCENE;
        const bx = ev.hitB[0] * METER_TO_SCENE;
        const by = BORE_CENTER_Y + ev.hitB[1] * METER_TO_SCENE;
        const base = segCount * 6;
        linePositions[base] = ax;
        linePositions[base + 1] = ay;
        linePositions[base + 3] = bx;
        linePositions[base + 4] = by;

        const fade = Math.max(0.25, 1 - i * 0.065);
        lineColors[base] = 0.22 * fade;
        lineColors[base + 1] = 0.78 * fade;
        lineColors[base + 2] = 0.98 * fade;
        lineColors[base + 3] = 0.98 * fade;
        lineColors[base + 4] = 0.82 * fade;
        lineColors[base + 5] = 0.2 * fade;
        segCount += 1;

        if (pIdx + 3 < particlePool.capacity) {
          const prog = (elapsedSec * 2.9 + i * 0.19) % 1;
          const sx = ev.sourceXY[0] * METER_TO_SCENE;
          const sy = BORE_CENTER_Y + ev.sourceXY[1] * METER_TO_SCENE;
          particlePool.setParticle(
            pIdx++,
            THREE.MathUtils.lerp(sx, ax, prog),
            THREE.MathUtils.lerp(sy, ay, prog),
            0,
            1.05,
            goldCol,
          );
          particlePool.setParticle(
            pIdx++,
            THREE.MathUtils.lerp(sx, bx, prog),
            THREE.MathUtils.lerp(sy, by, prog),
            0,
            1.05,
            goldCol,
          );
          if (i < 2) {
            const hitScale = 1.35 * (1 - Math.abs(prog - 0.92) * 2.5);
            if (hitScale > 0.3) {
              particlePool.setParticle(pIdx++, ax, ay, 0, hitScale, flashWhiteCol);
              particlePool.setParticle(pIdx++, bx, by, 0, hitScale, flashWhiteCol);
            }
          }
        }
      }
      lineGeo.setDrawRange(0, segCount * 2);
      particlePool.hideFrom(pIdx);
      particlePool.commit(pIdx);
    } else if (state.mode === "spect_collimator") {
      const rays = state.recentSpectRays;
      let segCount = 0;
      let pIdx = 0;
      for (let i = 0; i < rays.length && segCount < maxSegments; i++) {
        const r = rays[i];
        const ox = r.originXY[0] * METER_TO_SCENE;
        const oy = BORE_CENTER_Y + r.originXY[1] * METER_TO_SCENE;
        const ex = r.endXY[0] * METER_TO_SCENE;
        const ey = BORE_CENTER_Y + r.endXY[1] * METER_TO_SCENE;
        const base = segCount * 6;
        linePositions[base] = ox;
        linePositions[base + 1] = oy;
        linePositions[base + 3] = ex;
        linePositions[base + 4] = ey;

        const col = r.accepted ? greenCol : orangeCol;
        lineColors[base] = col.r;
        lineColors[base + 1] = col.g;
        lineColors[base + 2] = col.b;
        lineColors[base + 3] = col.r;
        lineColors[base + 4] = col.g;
        lineColors[base + 5] = col.b;
        segCount += 1;

        if (pIdx < particlePool.capacity) {
          const prog = (elapsedSec * 2.4 + i * 0.14) % 1;
          particlePool.setParticle(
            pIdx++,
            THREE.MathUtils.lerp(ox, ex, prog),
            THREE.MathUtils.lerp(oy, ey, prog),
            0,
            0.95,
            col,
          );
        }
      }
      lineGeo.setDrawRange(0, segCount * 2);
      particlePool.hideFrom(pIdx);
      particlePool.commit(pIdx);
    } else {
      lineGeo.setDrawRange(0, 0);
      const maxRangeScene = state.isotopeId === "Ra223" ? 0.048 : 0.092;
      const trackCol = state.isotopeId === "Ra223" ? goldCol : cyanCol;
      const count = 36;
      for (let i = 0; i < count; i++) {
        const a1 = i * 2.399 + elapsedSec * 3.5;
        const a2 = i * 1.17 + elapsedSec * 2.1;
        const rad = maxRangeScene * ((elapsedSec * 1.8 + i * 0.11) % 1);
        particlePool.setParticle(
          i,
          lesionSceneX + phantomGroup.position.x + Math.cos(a1) * Math.sin(a2) * rad,
          lesionSceneY + phantomGroup.position.y + Math.sin(a1) * Math.sin(a2) * rad,
          zShift + phantomGroup.position.z + Math.cos(a2) * rad,
          state.isotopeId === "Ra223" ? 1.2 : 0.85,
          trackCol,
        );
      }
      particlePool.hideFrom(count);
      particlePool.commit(count);
    }

    lineGeo.attributes.position.needsUpdate = true;
    lineGeo.attributes.color.needsUpdate = true;
  };

  const setCutaway = (enabled: boolean) => {
    cutawayShroudGroup.visible = !enabled;
  };

  const setSelectedPart = (partId: string | null) => {
    for (const [id, grp] of partGroups.entries()) {
      const selected = id === partId;
      grp.traverse((child) => {
        if (child instanceof THREE.Mesh && child.material instanceof THREE.MeshStandardMaterial) {
          if (lysoModuleMats.includes(child.material) || child.material === lesionMat) return;
          child.material.emissive.setHex(selected ? 0x0284c7 : 0x000000);
          child.material.emissiveIntensity = selected ? 0.35 : 0;
        }
      });
    }
  };

  return {
    root,
    cutawayShroudGroup,
    gantryGroup,
    lysoGroup,
    lysoModuleMeshes,
    spectHeadGroup,
    spectOppositeHeadGroup,
    couchGroup,
    slidingBedGroup,
    explodedRig,
    updateFromState,
    setCutaway,
    setExploded,
    setSelectedPart,
  };
}

export function buildPetSpectScene(
  _scene: THREE.Scene,
  getLiveState: () => PetSpectData,
): BuiltV3Scene {
  const handles = createPetSpectMeshes();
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
