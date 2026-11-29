import * as THREE from "three";
import {
  createInstancedParticlePool,
  createInstrumentChassis,
  createLabMaterialPalette,
  tagPartGroup,
} from "../../core/hardware-primitives";
import type { BuiltV3Scene } from "../../core/webgl-stage";
import {
  PET_BORE_RADIUS_M,
  PET_RING_MODULE_COUNT,
  type PetSpectData,
} from "../../physics/pet-spect-engine";

const BORE_CENTER_Y = 1.42;
const SCENE_RING_RADIUS = 1.38;
const METER_TO_SCENE = SCENE_RING_RADIUS / PET_BORE_RADIUS_M;

export interface PetSpectMeshHandles {
  readonly root: THREE.Group;
  readonly cutawayShroudGroup: THREE.Group;
  readonly lysoModuleMeshes: readonly THREE.Mesh[];
  readonly spectHeadGroup: THREE.Group;
  readonly slidingBedGroup: THREE.Group;
  readonly updateFromState: (state: PetSpectData, dt: number, elapsedSec: number) => void;
  readonly setCutaway: (enabled: boolean) => void;
  readonly setSelectedPart: (partId: string | null) => void;
}

export function createPetSpectMeshes(): PetSpectMeshHandles {
  const root = new THREE.Group();
  const palette = createLabMaterialPalette();
  const partGroups = new Map<string, THREE.Object3D>();
  const registerPart = (id: string, obj: THREE.Object3D) => {
    tagPartGroup(obj, id);
    partGroups.set(id, obj);
    root.add(obj);
  };

  // Clinical imaging suite floor slab
  const floor = new THREE.Mesh(
    new THREE.BoxGeometry(9.6, 0.22, 6.8),
    palette.benchTop,
  );
  floor.position.set(0, -0.11, 0.35);
  root.add(floor);

  // 1. Circular PET-CT Gantry Housing
  const gantryGroup = new THREE.Group();
  const gantryBase = new THREE.Mesh(
    new THREE.BoxGeometry(2.6, 0.48, 1.15),
    palette.leadShield,
  );
  gantryBase.position.set(0, 0.24, 0);
  gantryGroup.add(gantryBase);

  const rearRingShape = new THREE.Shape();
  rearRingShape.absarc(0, 0, 1.82, 0, Math.PI * 2, false);
  const boreHole = new THREE.Path();
  boreHole.absarc(0, 0, 1.12, 0, Math.PI * 2, true);
  rearRingShape.holes.push(boreHole);

  const rearGantryGeo = new THREE.ExtrudeGeometry(rearRingShape, {
    depth: 0.56,
    bevelEnabled: true,
    bevelSegments: 2,
    bevelSize: 0.04,
    bevelThickness: 0.04,
    curveSegments: 40,
  });
  const gantryHousingMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    roughness: 0.32,
    metalness: 0.22,
  });
  const rearGantry = new THREE.Mesh(rearGantryGeo, gantryHousingMat);
  rearGantry.position.set(0, BORE_CENTER_Y, -0.62);
  gantryGroup.add(rearGantry);

  // Toggleable front gantry cover for cutaway view
  const cutawayShroudGroup = new THREE.Group();
  const frontShroudGeo = new THREE.ExtrudeGeometry(rearRingShape, {
    depth: 0.52,
    bevelEnabled: true,
    bevelSegments: 2,
    bevelSize: 0.04,
    bevelThickness: 0.04,
    curveSegments: 40,
  });
  const frontShroudMat = new THREE.MeshPhysicalMaterial({
    color: 0xf1f5f9,
    transparent: true,
    opacity: 0.88,
    roughness: 0.25,
  });
  const frontShroud = new THREE.Mesh(frontShroudGeo, frontShroudMat);
  frontShroud.position.set(0, BORE_CENTER_Y, 0.08);
  cutawayShroudGroup.add(frontShroud);
  gantryGroup.add(cutawayShroudGroup);
  registerPart("scanner-gantry", gantryGroup);

  // 2. 28-Module LYSO Scintillation PET Detector Ring
  const lysoGroup = new THREE.Group();
  const lysoModuleMeshes: THREE.Mesh[] = [];
  const lysoModuleMats: THREE.MeshStandardMaterial[] = [];
  const crystalGeo = new THREE.BoxGeometry(0.22, 0.16, 0.42);
  const pmtGeo = new THREE.BoxGeometry(0.18, 0.14, 0.36);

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
      emissiveIntensity: 0.22,
      roughness: 0.2,
      metalness: 0.35,
    });
    const crystal = new THREE.Mesh(crystalGeo, mat);
    modHolder.add(crystal);

    const pmt = new THREE.Mesh(pmtGeo, palette.darkAnodized);
    pmt.position.y = -0.15;
    modHolder.add(pmt);

    lysoModuleMeshes.push(crystal);
    lysoModuleMats.push(mat);
    lysoGroup.add(modHolder);
  }
  registerPart("lyso-detector-ring", lysoGroup);

  // 3. Rotating SPECT Gamma Camera Head with Multi-Hole Lead Parallel Collimator
  const spectPivotGroup = new THREE.Group();
  spectPivotGroup.position.set(0, BORE_CENTER_Y, 0);
  const spectHeadGroup = new THREE.Group();

  const detectorCasing = new THREE.Mesh(
    new THREE.BoxGeometry(0.86, 0.22, 0.56),
    palette.stainlessSteel,
  );
  detectorCasing.position.set(0, 1.02, 0);
  spectHeadGroup.add(detectorCasing);

  // Multi-hole parallel lead collimator septa bars
  const collimatorPlate = new THREE.Mesh(
    new THREE.BoxGeometry(0.82, 0.11, 0.52),
    palette.leadShield,
  );
  collimatorPlate.position.set(0, 0.86, 0);
  spectHeadGroup.add(collimatorPlate);

  const septumGeo = new THREE.BoxGeometry(0.016, 0.13, 0.5);
  for (let s = -0.35; s <= 0.351; s += 0.07) {
    const septum = new THREE.Mesh(septumGeo, palette.darkAnodized);
    septum.position.set(s, 0.85, 0);
    spectHeadGroup.add(septum);
  }
  spectPivotGroup.add(spectHeadGroup);
  registerPart("spect-gamma-head", spectPivotGroup);

  // 4. Motorized Carbon-Fiber Sliding Patient Couch
  const couchGroup = new THREE.Group();
  const couchPedestal = new THREE.Mesh(
    new THREE.BoxGeometry(0.68, 0.96, 1.65),
    palette.stainlessSteel,
  );
  couchPedestal.position.set(0, 0.48, 2.05);
  couchGroup.add(couchPedestal);

  const slidingBedGroup = new THREE.Group();
  const carbonBed = new THREE.Mesh(
    new THREE.BoxGeometry(0.66, 0.07, 3.35),
    palette.darkAnodized,
  );
  carbonBed.position.set(0, 1.02, 1.05);
  slidingBedGroup.add(carbonBed);
  couchGroup.add(slidingBedGroup);
  registerPart("patient-couch", couchGroup);

  // 5. Neutral Anatomical Phantom & Target Radiotracer Lesion
  const phantomGroup = new THREE.Group();
  const phantomMat = new THREE.MeshPhysicalMaterial({
    color: 0xbae6fd,
    transparent: true,
    opacity: 0.34,
    roughness: 0.18,
    metalness: 0.02,
    depthWrite: false,
  });
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.26, 1.15, 22), phantomMat);
  torso.rotation.x = Math.PI / 2;
  torso.scale.set(1.22, 1, 0.82);
  torso.position.set(0, 1.32, 0.35);
  phantomGroup.add(torso);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.16, 20, 16), phantomMat);
  head.position.set(0, 1.34, -0.38);
  phantomGroup.add(head);

  const lesionSceneX = 0.068 * METER_TO_SCENE;
  const lesionSceneY = BORE_CENTER_Y + 0.048 * METER_TO_SCENE;
  const lesionMat = new THREE.MeshStandardMaterial({
    color: 0xf97316,
    emissive: 0xf59e0b,
    emissiveIntensity: 1.05,
    roughness: 0.25,
  });
  const lesionSphere = new THREE.Mesh(new THREE.SphereGeometry(0.085, 18, 14), lesionMat);
  lesionSphere.position.set(lesionSceneX, lesionSceneY, 0);
  phantomGroup.add(lesionSphere);
  registerPart("anatomical-phantom", phantomGroup);

  // 6. Fast Coincidence Timing Unit & 7. Radiologist Workstation
  const coincRack = createInstrumentChassis(0.92, 1.28, 0.78, 0x082f49);
  coincRack.position.set(2.38, 0, -0.45);
  coincRack.rotation.y = -0.35;
  registerPart("coincidence-electronics", coincRack);

  const workstation = createInstrumentChassis(1.52, 1.06, 0.88, 0x064e3b);
  workstation.position.set(-2.25, 0, 1.75);
  workstation.rotation.y = 0.42;
  registerPart("radiologist-workstation", workstation);

  // Dynamic 3D Lines of Response (LOR) / SPECT Rays
  const maxSegments = 20;
  const linePositions = new Float32Array(maxSegments * 2 * 3);
  const lineColors = new Float32Array(maxSegments * 2 * 3);
  const lineGeo = new THREE.BufferGeometry();
  lineGeo.setAttribute("position", new THREE.BufferAttribute(linePositions, 3));
  lineGeo.setAttribute("color", new THREE.BufferAttribute(lineColors, 3));
  const lineMat = new THREE.LineBasicMaterial({
    vertexColors: true,
    transparent: true,
    opacity: 0.88,
  });
  const rayLines = new THREE.LineSegments(lineGeo, lineMat);
  rayLines.frustumCulled = false;
  root.add(rayLines);

  // 60 FPS InstancedMesh photon / beta / alpha particle pool
  const particlePool = createInstancedParticlePool(56, 0.036, 0xfacc15, 8);
  root.add(particlePool.mesh);

  const goldCol = new THREE.Color(0xfacc15);
  const greenCol = new THREE.Color(0x4ade80);
  const orangeCol = new THREE.Color(0xf97316);
  const cyanCol = new THREE.Color(0x38bdf8);

  const updateFromState = (state: PetSpectData, _dt: number, elapsedSec: number) => {
    const zShift = (state.couchOffsetMm / 260) * 1.05;
    slidingBedGroup.position.z = zShift;
    phantomGroup.position.z = zShift;

    // Highlight active LYSO coincidence modules
    for (let i = 0; i < lysoModuleMats.length; i++) {
      const isHit =
        state.mode === "pet_coincidence" &&
        state.activeModules !== null &&
        (state.activeModules[0] === i || state.activeModules[1] === i);
      lysoModuleMats[i].color.setHex(isHit ? 0xfef08a : 0x38bdf8);
      lysoModuleMats[i].emissive.setHex(isHit ? 0xf59e0b : 0x0284c7);
      lysoModuleMats[i].emissiveIntensity = isHit ? 1.35 : 0.2;
    }

    // SPECT gamma camera rotation
    spectPivotGroup.visible = state.mode === "spect_collimator";
    if (state.mode === "spect_collimator") {
      // At gantryAngleDeg = 90 deg, camera sits at +Y; general angle rad -> Z rotation = rad - PI/2
      const camRad = (state.gantryAngleDeg * Math.PI) / 180;
      spectPivotGroup.rotation.z = camRad - Math.PI / 2;
    }

    // Populate 3D LORs / SPECT rays & flying particle pairs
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
        linePositions[base + 2] = 0;
        linePositions[base + 3] = bx;
        linePositions[base + 4] = by;
        linePositions[base + 5] = 0;

        const fade = Math.max(0.25, 1 - i * 0.065);
        lineColors[base] = 0.22 * fade;
        lineColors[base + 1] = 0.78 * fade;
        lineColors[base + 2] = 0.98 * fade;
        lineColors[base + 3] = 0.98 * fade;
        lineColors[base + 4] = 0.82 * fade;
        lineColors[base + 5] = 0.2 * fade;
        segCount += 1;

        // Back-to-back 180 deg 511 keV photon pairs flying outward from annihilation vertex
        if (pIdx + 1 < particlePool.capacity) {
          const prog = (elapsedSec * 2.8 + i * 0.19) % 1;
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
        linePositions[base + 2] = 0;
        linePositions[base + 3] = ex;
        linePositions[base + 4] = ey;
        linePositions[base + 5] = 0;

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
      // Mode 3: Short-range localized beta- (I-131) or ultra-short alpha (Ra-223) tracks inside tumor!
      lineGeo.setDrawRange(0, 0);
      const maxRangeScene = state.isotopeId === "Ra223" ? 0.048 : 0.092;
      const trackCol = state.isotopeId === "Ra223" ? goldCol : cyanCol;
      const count = 36;
      for (let i = 0; i < count; i++) {
        const a1 = i * 2.399 + elapsedSec * 3.5;
        const a2 = i * 1.17 + elapsedSec * 2.1;
        const rad = maxRangeScene * ((elapsedSec * 1.8 + i * 0.11) % 1);
        const px = lesionSceneX + Math.cos(a1) * Math.sin(a2) * rad;
        const py = lesionSceneY + Math.sin(a1) * Math.sin(a2) * rad;
        const pz = zShift + Math.cos(a2) * rad;
        particlePool.setParticle(i, px, py, pz, state.isotopeId === "Ra223" ? 1.2 : 0.85, trackCol);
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
    lysoModuleMeshes,
    spectHeadGroup,
    slidingBedGroup,
    updateFromState,
    setCutaway,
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
    setSelectedPart: handles.setSelectedPart,
  };
}
