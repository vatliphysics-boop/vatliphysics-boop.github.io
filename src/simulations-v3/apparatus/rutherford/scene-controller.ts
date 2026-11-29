/**
 * Imperative Three.js WebGL controller for RutherfordApparatusV3
 * Separates WebGL lifecycle, smooth camera lerp damping, raycasting & InstancedMesh updates from JSX.
 */

import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import type { CameraMode } from "../../core/CameraPresets";
import { disposeObject3DDeep } from "../../core/hardware-primitives";
import { clampSimulationDt } from "../../core/types";
import type { RutherfordRun, RutherfordSample } from "../../physics/rutherford-engine";
import {
  buildExplanatoryModelLayer,
  buildRutherfordApparatus,
  buildScintillationLayer,
  createContinuousBeamLayer,
  DETECTOR_RADIUS_UNITS,
  engineFmToWorld,
  polarAngleToWorld,
  setMicroscopeAngle,
  type BuiltComponent,
  type ContinuousBeamController,
  type ContinuousBeamStats,
} from "./geometry";
import {
  CUTAWAY_HIDDEN_PARTS,
  resolveRutherfordRaycastPart,
  RUTHERFORD_COMPONENTS,
} from "./parts";

export const CAMERA_POSITIONS: Record<
  CameraMode,
  { pos: [number, number, number]; target: [number, number, number] }
> = {
  orbit: { pos: [-2.4, 10.6, -22.8], target: [0, -1.15, 0] },
  cutaway: { pos: [-1.6, 9.6, -18.5], target: [0, -0.6, 0] },
  instrument: { pos: [9.85, 0.06, 0], target: [7.45, 0, 0] },
  top: { pos: [0, 23.5, -0.08], target: [0, 0, 0] },
  exploded: { pos: [-2.0, 12.5, -27.5], target: [0, -0.5, 0] },
  measurement: { pos: [3.2, 14.5, -15.5], target: [0, -0.4, 0] },
  front: { pos: [-16.5, 4.8, -4.5], target: [2.0, 0, 0] },
  back: { pos: [16.5, 4.8, -4.5], target: [-2.0, 0, 0] },
  left: { pos: [0, 3.8, -22.0], target: [0, -1.0, 0] },
  right: { pos: [0, 5.2, 22.0], target: [0, -0.8, 0] },
};

export const EXPLODED_OFFSETS: Record<string, [number, number, number]> = {
  "alpha-source": [-3.6, 1.4, 0],
  "source-housing": [-4.8, -0.6, 0],
  collimator: [-1.8, 0.8, 0],
  "gold-foil": [0, 2.2, 0],
  "foil-holder": [0, -0.8, 0],
  "scintillation-screen": [0, 2.8, 0],
  "rotating-microscope": [2.8, 1.2, -2.0],
  "angular-scale": [0, -1.6, 0],
  "vacuum-chamber": [0, 6.2, 0],
  "chamber-window": [0, 4.8, 0],
  "base-platform": [0, -2.8, 0],
};

export interface PinAnchors {
  R: THREE.Vector3;
  D: THREE.Vector3;
  S: THREE.Vector3;
  M: THREE.Vector3;
  pos1: THREE.Vector3;
  pos2: THREE.Vector3;
  hitFlash: THREE.Vector3 | null;
  trajectory: THREE.Vector3 | null;
  angle: THREE.Vector3 | null;
}

export interface RutherfordWebGLHandle {
  readonly renderer: THREE.WebGLRenderer;
  readonly scene: THREE.Scene;
  readonly camera: THREE.PerspectiveCamera;
  readonly controls: OrbitControls;
  readonly components: Map<string, BuiltComponent>;
  readonly continuousBeam: ContinuousBeamController;
  readonly raycaster: THREE.Raycaster;
  trailGroup: THREE.Group | null;
  scintillationGroup: THREE.Group | null;
  selectionRing: THREE.Mesh | null;
  desiredPos: THREE.Vector3;
  desiredTarget: THREE.Vector3;
  desiredFov: number;
  transitioning: boolean;
  frameId: number;
}

function isolateComponentMaterials(components: Map<string, BuiltComponent>) {
  for (const [, built] of components) {
    built.mesh.traverse((obj) => {
      if (!(obj instanceof THREE.Mesh) || obj.userData.isHitVolume) return;
      if (Array.isArray(obj.material)) {
        obj.material = obj.material.map((m) => m.clone());
      } else if (obj.material) {
        const cloned = obj.material.clone();
        if (cloned instanceof THREE.MeshStandardMaterial) {
          cloned.userData.__origEmissiveHex = cloned.emissive.getHex();
          cloned.userData.__origEmissiveIntensity = cloned.emissiveIntensity;
        }
        obj.material = cloned;
      }
    });
  }
}

function applyPartHighlight(components: Map<string, BuiltComponent>, selectedId: string | null) {
  for (const [id, built] of components) {
    const isHighlighted = selectedId !== null && id === selectedId;
    built.mesh.traverse((obj) => {
      if (!(obj instanceof THREE.Mesh) || obj.userData.isHitVolume) return;
      const mat = obj.material;
      if (mat instanceof THREE.MeshStandardMaterial) {
        const baseHex =
          typeof mat.userData.__origEmissiveHex === "number"
            ? (mat.userData.__origEmissiveHex as number)
            : 0x000000;
        const baseIntensity =
          typeof mat.userData.__origEmissiveIntensity === "number"
            ? (mat.userData.__origEmissiveIntensity as number)
            : 0;
        if (isHighlighted) {
          mat.emissive.setHex(0x22d3ee);
          mat.emissiveIntensity = Math.max(0.65, baseIntensity + 0.55);
        } else {
          mat.emissive.setHex(baseHex);
          mat.emissiveIntensity = baseIntensity;
        }
      }
    });
  }
}

export function syncRutherfordWebGLState(
  state: RutherfordWebGLHandle,
  anchors: PinAnchors,
  prevCamSig: { current: string },
  params: {
    cameraMode: CameraMode;
    effectiveCutaway: boolean;
    beamMode: "single" | "continuous";
    observerAngleDeg: number;
    selectedPartId: string | null;
    showScintillation: boolean;
    showBeam: boolean;
    hasReachedScreen: boolean;
    run: RutherfordRun | null;
    visibleTrailSamples: readonly RutherfordSample[];
    impactFm: number;
  },
) {
  const {
    cameraMode,
    effectiveCutaway,
    beamMode,
    observerAngleDeg,
    selectedPartId,
    showScintillation,
    showBeam,
    hasReachedScreen,
    run,
    visibleTrailSamples,
    impactFm,
  } = params;
  const isExploded = cameraMode === "exploded";

  const camSig = `${cameraMode}:${observerAngleDeg}`;
  if (prevCamSig.current !== camSig) {
    const isFirst = prevCamSig.current === "";
    prevCamSig.current = camSig;
    if (cameraMode === "instrument") {
      state.desiredFov = 34;
      state.desiredPos.copy(polarAngleToWorld(observerAngleDeg, DETECTOR_RADIUS_UNITS + 2.35, 0.06));
      state.desiredTarget.copy(polarAngleToWorld(observerAngleDeg, DETECTOR_RADIUS_UNITS - 0.05, 0));
    } else {
      const preset = CAMERA_POSITIONS[cameraMode];
      state.desiredFov = 42;
      state.desiredPos.set(...preset.pos);
      state.desiredTarget.set(...preset.target);
    }
    if (isFirst) {
      state.camera.fov = state.desiredFov;
      state.camera.updateProjectionMatrix();
      state.camera.position.copy(state.desiredPos);
      state.controls.target.copy(state.desiredTarget);
      state.camera.lookAt(state.desiredTarget);
      state.transitioning = false;
    } else {
      state.transitioning = true;
    }
  }

  for (const [id, built] of state.components) {
    if (id === "rotating-microscope") {
      setMicroscopeAngle(built, observerAngleDeg, isExploded ? EXPLODED_OFFSETS[id] : undefined);
      continue;
    }
    const base = built.originalPosition;
    if (isExploded) {
      const off = EXPLODED_OFFSETS[id] ?? [0, 0, 0];
      built.mesh.position.set(base.x + off[0], base.y + off[1], base.z + off[2]);
    } else {
      built.mesh.position.copy(base);
    }
  }

  for (const [id, built] of state.components) {
    const hideCut = effectiveCutaway && CUTAWAY_HIDDEN_PARTS.includes(id);
    const hidePov =
      cameraMode === "instrument" && (id === "rotating-microscope" || id === "chamber-window");
    built.mesh.traverse((obj) => {
      obj.visible = !(hideCut || hidePov);
    });
  }

  applyPartHighlight(state.components, selectedPartId);

  if (state.selectionRing) {
    state.scene.remove(state.selectionRing);
    disposeObject3DDeep(state.selectionRing);
    state.selectionRing = null;
  }
  if (selectedPartId) {
    const targetBuilt = state.components.get(selectedPartId);
    if (targetBuilt && targetBuilt.mesh.visible) {
      const ringRadius =
        selectedPartId === "scintillation-screen" || selectedPartId === "angular-scale"
          ? 7.65
          : selectedPartId === "vacuum-chamber" || selectedPartId === "chamber-window"
            ? 9.25
            : selectedPartId === "base-platform"
              ? 5.2
              : 1.6;
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(ringRadius, 0.095, 12, 64),
        new THREE.MeshBasicMaterial({ color: 0x22d3ee }),
      );
      if (selectedPartId === "rotating-microscope") {
        ring.position.copy(polarAngleToWorld(observerAngleDeg, 9.4, 0));
      } else {
        ring.position.copy(targetBuilt.mesh.position);
        if (selectedPartId === "base-platform") ring.position.y = -4.2;
      }
      ring.rotation.x = Math.PI / 2;
      state.scene.add(ring);
      state.selectionRing = ring;
    }
  }

  state.continuousBeam.group.visible = beamMode === "continuous";

  if (state.scintillationGroup) {
    state.scene.remove(state.scintillationGroup);
    disposeObject3DDeep(state.scintillationGroup);
    state.scintillationGroup = null;
  }
  if (!showScintillation || beamMode === "continuous") {
    anchors.hitFlash = null;
  } else {
    const hitVec = run ? engineFmToWorld(run.hit.xFm, run.hit.yFm) : null;
    anchors.hitFlash =
      hitVec && hasReachedScreen ? hitVec.clone().add(new THREE.Vector3(0, 0.92, 0)) : null;
    const group = buildScintillationLayer(hitVec, hasReachedScreen);
    state.scene.add(group);
    state.scintillationGroup = group;
  }

  if (state.trailGroup) {
    state.scene.remove(state.trailGroup);
    disposeObject3DDeep(state.trailGroup);
    state.trailGroup = null;
  }
  if (!showBeam || beamMode === "continuous" || visibleTrailSamples.length < 2 || !run) {
    anchors.trajectory = null;
    anchors.angle = null;
  } else {
    const points3D = visibleTrailSamples.map((s) => engineFmToWorld(s.xFm, s.yFm));
    const builtModel = buildExplanatoryModelLayer(
      points3D,
      impactFm,
      run.scatteringAngleDeg,
      run.detectorAngleDeg,
    );
    anchors.trajectory = builtModel.trajectoryLabelAnchor;
    anchors.angle = builtModel.angleLabelAnchor;
    state.scene.add(builtModel.group);
    state.trailGroup = builtModel.group;
  }
}

export function mountRutherfordWebGL(
  container: HTMLDivElement,
  anchorsRef: { current: PinAnchors },
  labelElsRef: { current: Record<string, HTMLDivElement | HTMLButtonElement | null> },
  liveRefs: {
    current: {
      beamMode: "single" | "continuous";
      continuousRunning: boolean;
      energyMeV: number;
      showScintillation: boolean;
      onSelectPart: (id: string | null) => void;
      onContinuousStats: (stats: ContinuousBeamStats) => void;
    };
  },
  onInitialSync: (handle: RutherfordWebGLHandle) => void,
  onWebglRuntimeError: () => void,
): { handle: RutherfordWebGLHandle; cleanup: () => void } | null {
  let renderer: THREE.WebGLRenderer;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
  } catch {
    queueMicrotask(onWebglRuntimeError);
    return null;
  }

  let disposed = false;
  const onContextLost = (ev: Event) => {
    ev.preventDefault();
    if (!disposed) onWebglRuntimeError();
  };
  renderer.domElement.addEventListener("webglcontextlost", onContextLost);

  const initW = Math.max(container.clientWidth, 1);
  const initH = Math.max(container.clientHeight, 1);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(initW, initH);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;
  renderer.setClearColor(0x080f1e, 1);
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(0x080f1e, 38, 78);

  let envRT: THREE.WebGLRenderTarget | null = null;
  let pmrem: THREE.PMREMGenerator | null = null;
  try {
    pmrem = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    envRT = pmrem.fromScene(roomEnv, 0.04);
    scene.environment = envRT.texture;
    scene.environmentIntensity = 0.82;
    roomEnv.dispose();
  } catch {
    // Fallback gracefully if PMREM environment setup fails
  }

  scene.add(new THREE.AmbientLight(0xffffff, 0.72));
  const keyLight = new THREE.DirectionalLight(0xfffbeb, 1.35);
  keyLight.position.set(-8, 18, -14);
  scene.add(keyLight);
  const fillLight = new THREE.DirectionalLight(0x93c5fd, 0.58);
  fillLight.position.set(14, 10, 12);
  scene.add(fillLight);

  if (typeof window !== "undefined") {
    const prev = window.__V3_GPU_MEMORY__ ?? {
      activeContexts: 0,
      lastDisposedGeometries: 0,
      lastDisposedTextures: 0,
      liveGeometries: 0,
      liveTextures: 0,
    };
    window.__V3_GPU_MEMORY__ = {
      ...prev,
      activeContexts: prev.activeContexts + 1,
    };
  }

  const camera = new THREE.PerspectiveCamera(42, initW / initH, 0.1, 200);
  camera.position.set(...CAMERA_POSITIONS.orbit.pos);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.08;
  controls.minDistance = 1.6;
  controls.maxDistance = 46;
  controls.target.set(...CAMERA_POSITIONS.orbit.target);

  const grid = new THREE.GridHelper(54, 27, 0x233554, 0x132038);
  grid.position.y = -5.95;
  scene.add(grid);

  const components = buildRutherfordApparatus(RUTHERFORD_COMPONENTS);
  isolateComponentMaterials(components);
  for (const [, built] of components) scene.add(built.mesh);

  const continuousBeam = createContinuousBeamLayer(202621);
  scene.add(continuousBeam.group);

  const handle: RutherfordWebGLHandle = {
    renderer,
    scene,
    camera,
    controls,
    components,
    continuousBeam,
    raycaster: new THREE.Raycaster(),
    trailGroup: null,
    scintillationGroup: null,
    selectionRing: null,
    desiredPos: new THREE.Vector3(...CAMERA_POSITIONS.orbit.pos),
    desiredTarget: new THREE.Vector3(...CAMERA_POSITIONS.orbit.target),
    desiredFov: 42,
    transitioning: false,
    frameId: 0,
  };

  const onControlStart = () => {
    handle.transitioning = false;
  };
  controls.addEventListener("start", onControlStart);

  onInitialSync(handle);

  const projected = new THREE.Vector3();
  const updatePin = (key: string, worldPos: THREE.Vector3 | null, w: number, h: number) => {
    const el = labelElsRef.current[key];
    if (!el) return;
    if (!worldPos) {
      el.style.opacity = "0";
      el.style.pointerEvents = "none";
      return;
    }
    projected.copy(worldPos).project(camera);
    if (projected.z > 1 || Math.abs(projected.x) > 0.96 || Math.abs(projected.y) > 0.93) {
      el.style.opacity = "0";
      el.style.pointerEvents = "none";
      return;
    }
    const px = (projected.x * 0.5 + 0.5) * w;
    const py = (-projected.y * 0.5 + 0.5) * h;
    el.style.opacity = "1";
    el.style.pointerEvents = el.tagName === "BUTTON" ? "auto" : "none";
    el.style.transform = `translate(-50%, -50%) translate(${px.toFixed(1)}px, ${py.toFixed(1)}px)`;
  };

  let lastMs = performance.now();
  let statsTimer = 0;

  const animate = (nowMs: number) => {
    if (disposed) return;
    handle.frameId = requestAnimationFrame(animate);
    const dt = clampSimulationDt((nowMs - lastMs) / 1000);
    lastMs = nowMs;

    if (handle.transitioning) {
      const alpha = 1 - Math.exp(-7.5 * Math.max(dt, 0.008));
      camera.position.lerp(handle.desiredPos, alpha);
      controls.target.lerp(handle.desiredTarget, alpha);
      if (Math.abs(camera.fov - handle.desiredFov) > 0.05) {
        camera.fov = THREE.MathUtils.lerp(camera.fov, handle.desiredFov, alpha);
        camera.updateProjectionMatrix();
      }
      if (
        camera.position.distanceToSquared(handle.desiredPos) < 0.0004 &&
        controls.target.distanceToSquared(handle.desiredTarget) < 0.0004
      ) {
        camera.position.copy(handle.desiredPos);
        controls.target.copy(handle.desiredTarget);
        handle.transitioning = false;
      }
    }

    if (liveRefs.current.beamMode === "continuous" && liveRefs.current.continuousRunning) {
      const st = continuousBeam.step(dt, liveRefs.current.energyMeV, liveRefs.current.showScintillation);
      statsTimer += dt;
      if (statsTimer >= 0.16) {
        statsTimer = 0;
        liveRefs.current.onContinuousStats(st);
      }
    }

    controls.update();
    renderer.render(scene, camera);

    if (typeof window !== "undefined" && window.__V3_GPU_MEMORY__) {
      window.__V3_GPU_MEMORY__.liveGeometries = renderer.info.memory.geometries;
      window.__V3_GPU_MEMORY__.liveTextures = renderer.info.memory.textures;
    }

    const w = container.clientWidth;
    const h = container.clientHeight;
    if (w > 0 && h > 0) {
      const a = anchorsRef.current;
      updatePin("R", a.R, w, h);
      updatePin("D", a.D, w, h);
      updatePin("S", a.S, w, h);
      updatePin("M", a.M, w, h);
      updatePin("pos1", a.pos1, w, h);
      updatePin("pos2", a.pos2, w, h);
      updatePin("hitFlash", a.hitFlash, w, h);
      updatePin("trajectory", a.trajectory, w, h);
      updatePin("angle", a.angle, w, h);
    }
  };
  handle.frameId = requestAnimationFrame(animate);

  const resizeObs = new ResizeObserver(() => {
    if (disposed) return;
    const w = container.clientWidth;
    const h = container.clientHeight;
    if (w <= 0 || h <= 0) return;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
  });
  resizeObs.observe(container);

  let pointerDown: { x: number; y: number } | null = null;
  const onPointerDown = (e: PointerEvent) => {
    pointerDown = { x: e.clientX, y: e.clientY };
  };
  const onClick = (ev: MouseEvent) => {
    if (disposed) return;
    if (pointerDown && Math.hypot(ev.clientX - pointerDown.x, ev.clientY - pointerDown.y) > 6) return;
    const rect = renderer.domElement.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    const mouse = new THREE.Vector2(
      ((ev.clientX - rect.left) / rect.width) * 2 - 1,
      -((ev.clientY - rect.top) / rect.height) * 2 + 1,
    );
    handle.raycaster.setFromCamera(mouse, camera);
    const visibleRoots = [...components.values()].filter((b) => b.mesh.visible).map((b) => b.mesh);
    const hits = handle.raycaster.intersectObjects(visibleRoots, true);
    const hitIds: string[] = [];
    for (const hit of hits) {
      if (!hit.object.visible) continue;
      let obj: THREE.Object3D | null = hit.object;
      let hiddenAnc = false;
      let matched: string | null = null;
      while (obj) {
        if (!obj.visible) {
          hiddenAnc = true;
          break;
        }
        if (!matched) {
          for (const [id, built] of components) {
            if (built.mesh === obj) {
              matched = id;
              break;
            }
          }
        }
        obj = obj.parent;
      }
      if (!hiddenAnc && matched && !hitIds.includes(matched)) hitIds.push(matched);
    }
    liveRefs.current.onSelectPart(resolveRutherfordRaycastPart(hitIds));
  };

  renderer.domElement.addEventListener("pointerdown", onPointerDown);
  renderer.domElement.addEventListener("click", onClick);

  const cleanup = () => {
    disposed = true;
    cancelAnimationFrame(handle.frameId);
    controls.removeEventListener("start", onControlStart);
    renderer.domElement.removeEventListener("webglcontextlost", onContextLost);
    renderer.domElement.removeEventListener("pointerdown", onPointerDown);
    renderer.domElement.removeEventListener("click", onClick);
    resizeObs.disconnect();
    controls.dispose();
    scene.environment = null;
    envRT?.dispose();
    pmrem?.dispose();
    disposeObject3DDeep(scene);
    const afterGeos = renderer.info.memory.geometries;
    const afterTex = renderer.info.memory.textures;
    try {
      renderer.forceContextLoss?.();
    } catch {
      // ignore
    }
    renderer.dispose();
    if (renderer.domElement.parentNode === container) container.removeChild(renderer.domElement);

    if (typeof window !== "undefined" && window.__V3_GPU_MEMORY__) {
      window.__V3_GPU_MEMORY__ = {
        activeContexts: Math.max(0, window.__V3_GPU_MEMORY__.activeContexts - 1),
        lastDisposedGeometries: afterGeos,
        lastDisposedTextures: afterTex,
        liveGeometries: afterGeos,
        liveTextures: afterTex,
      };
    }
  };

  return { handle, cleanup };
}
