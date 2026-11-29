"use client";

/**
 * Custom WebGL lifecycle & smooth damped camera hook (`dt = Math.min(rawDt, 0.033)`)
 * for the 3D Geiger–Müller apparatus.
 */

import { useEffect, useRef, type RefObject } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { detectWebGLSupportV3 } from "../../core/webgl-stage";
import {
  GEIGER_COMPONENTS,
  resolveGeigerRaycastPart,
  writeGeigerV3State,
  type GeigerCameraMode,
  type GeigerMeasurementStatus,
} from "./parts";
import { buildGeigerApparatus, type GeigerLiveVisualHandles } from "./geometry";
import {
  applyGeigerPartHighlight,
  disposeGeigerObjectTree,
  GEIGER_CAMERA_TARGETS,
  GEIGER_PIN_ANCHORS,
  GEIGER_SELECTION_RING_LAYOUT,
  isolateGeigerMaterials,
} from "./geiger-screens";

interface GeigerSceneState {
  renderer: THREE.WebGLRenderer;
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  controls: OrbitControls;
  handles: GeigerLiveVisualHandles;
  raycaster: THREE.Raycaster;
  selectionRing: THREE.Mesh | null;
  desiredPos: THREE.Vector3;
  desiredTarget: THREE.Vector3;
  desiredFov: number;
  transitioning: boolean;
  frameId: number;
}

export function useGeigerWebGLStage(params: {
  readonly containerRef: RefObject<HTMLDivElement | null>;
  readonly pinElsRef: RefObject<Record<string, HTMLButtonElement | null>>;
  readonly isWebGLActive: boolean;
  readonly isHostVisible: boolean;
  readonly retryNonce: number;
  readonly cameraMode: GeigerCameraMode;
  readonly cutaway: boolean;
  readonly selectedPartId: string | null;
  readonly displayedPulses: number;
  readonly effectiveElapsedSec: number;
  readonly activeDuration: number;
  readonly effectiveStatus: GeigerMeasurementStatus;
  readonly pulseProgress: number | null;
  readonly onWebGLError: () => void;
}): { resetCameraGlide: () => void } {
  const {
    containerRef,
    pinElsRef,
    isWebGLActive,
    isHostVisible,
    retryNonce,
    cameraMode,
    cutaway,
    selectedPartId,
    displayedPulses,
    effectiveElapsedSec,
    activeDuration,
    effectiveStatus,
    pulseProgress,
    onWebGLError,
  } = params;

  const sceneRef = useRef<GeigerSceneState | null>(null);
  const syncSceneRef = useRef<(() => void) | null>(null);
  const prevCameraModeRef = useRef<string>("");

  useEffect(() => {
    const syncNow = () => {
      const state = sceneRef.current;
      if (!state) return;

      if (prevCameraModeRef.current !== cameraMode) {
        const isFirstInit = prevCameraModeRef.current === "";
        prevCameraModeRef.current = cameraMode;
        const preset = GEIGER_CAMERA_TARGETS[cameraMode];
        state.desiredPos.set(...preset.pos);
        state.desiredTarget.set(...preset.target);
        state.desiredFov = preset.fov;
        if (isFirstInit) {
          state.camera.fov = preset.fov;
          state.camera.updateProjectionMatrix();
          state.controls.target.set(...preset.target);
          state.camera.position.set(...preset.pos);
          state.controls.update();
          state.transitioning = false;
        } else {
          state.transitioning = true;
        }
      }

      state.handles.setCutaway(cutaway);
      applyGeigerPartHighlight(state.handles.components, selectedPartId);

      if (state.selectionRing) {
        state.scene.remove(state.selectionRing);
        state.selectionRing.geometry.dispose();
        (state.selectionRing.material as THREE.Material).dispose();
        state.selectionRing = null;
      }

      if (selectedPartId && GEIGER_SELECTION_RING_LAYOUT[selectedPartId]) {
        const cfg = GEIGER_SELECTION_RING_LAYOUT[selectedPartId];
        const ring = new THREE.Mesh(
          new THREE.TorusGeometry(cfg.radius, 0.065, 12, 56),
          new THREE.MeshBasicMaterial({ color: 0x22d3ee }),
        );
        ring.position.set(...cfg.pos);
        ring.rotation.x = Math.PI / 2;
        state.scene.add(ring);
        state.selectionRing = ring;
      }

      state.handles.updateReadoutScreens({
        pulses: displayedPulses,
        elapsedSec: effectiveElapsedSec,
        durationSec: activeDuration,
        status: effectiveStatus,
        pulseProgress,
      });
    };

    syncSceneRef.current = syncNow;
    syncNow();
  }, [
    cameraMode,
    cutaway,
    selectedPartId,
    displayedPulses,
    effectiveElapsedSec,
    activeDuration,
    effectiveStatus,
    pulseProgress,
  ]);

  useEffect(() => {
    if (!isWebGLActive || !isHostVisible || !detectWebGLSupportV3()) return;
    const container = containerRef.current;
    if (!container) return;

    const initW = Math.max(container.clientWidth, 1);
    const initH = Math.max(container.clientHeight, 1);

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
    } catch {
      queueMicrotask(onWebGLError);
      return;
    }

    let disposed = false;
    renderer.setSize(initW, initH);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    container.appendChild(renderer.domElement);

    const onContextLost = (e: Event) => {
      e.preventDefault();
      if (!disposed) onWebGLError();
    };
    renderer.domElement.addEventListener("webglcontextlost", onContextLost);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x09111f);

    const camera = new THREE.PerspectiveCamera(40, initW / initH, 0.1, 160);
    camera.position.set(...GEIGER_CAMERA_TARGETS.overview.pos);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.minDistance = 2.8;
    controls.maxDistance = 26;
    controls.target.set(...GEIGER_CAMERA_TARGETS.overview.target);
    controls.update();

    scene.add(new THREE.AmbientLight(0xffffff, 0.72));
    const keyLight = new THREE.DirectionalLight(0xffffff, 1.05);
    keyLight.position.set(8, 14, 11);
    scene.add(keyLight);
    const rimLight = new THREE.DirectionalLight(0x93c5fd, 0.45);
    rimLight.position.set(-10, 6, -8);
    scene.add(rimLight);

    const handles = buildGeigerApparatus(GEIGER_COMPONENTS);
    isolateGeigerMaterials(handles.components);
    scene.add(handles.benchBase);
    for (const [, built] of handles.components) {
      scene.add(built.mesh);
    }

    const stateObj: GeigerSceneState = {
      renderer,
      scene,
      camera,
      controls,
      handles,
      raycaster: new THREE.Raycaster(),
      selectionRing: null,
      desiredPos: new THREE.Vector3(...GEIGER_CAMERA_TARGETS.overview.pos),
      desiredTarget: new THREE.Vector3(...GEIGER_CAMERA_TARGETS.overview.target),
      desiredFov: GEIGER_CAMERA_TARGETS.overview.fov,
      transitioning: false,
      frameId: 0,
    };
    sceneRef.current = stateObj;

    const onControlStart = () => {
      stateObj.transitioning = false;
    };
    controls.addEventListener("start", onControlStart);

    prevCameraModeRef.current = "";
    syncSceneRef.current?.();

    const projected = new THREE.Vector3();
    function updatePinPosition(partId: string, worldPos: THREE.Vector3, w: number, h: number) {
      const el = pinElsRef.current[partId];
      if (!el) return;
      projected.copy(worldPos).project(camera);
      if (
        projected.z > 1 ||
        projected.x < -0.95 ||
        projected.x > 0.95 ||
        projected.y < -0.93 ||
        projected.y > 0.91
      ) {
        if (el.style.opacity !== "0") el.style.opacity = "0";
        if (el.style.pointerEvents !== "none") el.style.pointerEvents = "none";
        return;
      }
      const px = (projected.x * 0.5 + 0.5) * w;
      const py = (-projected.y * 0.5 + 0.5) * h;
      const nextTransform = `translate(-50%, -50%) translate(${px.toFixed(1)}px, ${py.toFixed(1)}px)`;
      if (el.style.opacity !== "1") el.style.opacity = "1";
      if (el.style.pointerEvents !== "auto") el.style.pointerEvents = "auto";
      if (el.style.transform !== nextTransform) el.style.transform = nextTransform;
    }

    let lastMs = performance.now();
    function animate(now = performance.now()) {
      if (disposed || !sceneRef.current || !container) return;
      const rawDt = Math.max(0, (now - lastMs) / 1000);
      lastMs = now;
      const dt = Math.min(rawDt, 0.033);

      const cur = sceneRef.current;
      if (cur.transitioning) {
        const alpha = 1 - Math.exp(-7.5 * Math.max(dt, 0.008));
        cur.camera.position.lerp(cur.desiredPos, alpha);
        cur.controls.target.lerp(cur.desiredTarget, alpha);
        if (Math.abs(cur.camera.fov - cur.desiredFov) > 0.05) {
          cur.camera.fov = THREE.MathUtils.lerp(cur.camera.fov, cur.desiredFov, alpha);
          cur.camera.updateProjectionMatrix();
        }
        if (
          cur.camera.position.distanceToSquared(cur.desiredPos) < 0.0004 &&
          cur.controls.target.distanceToSquared(cur.desiredTarget) < 0.0004
        ) {
          cur.camera.position.copy(cur.desiredPos);
          cur.controls.target.copy(cur.desiredTarget);
          cur.transitioning = false;
        }
      }

      cur.controls.update();
      cur.renderer.render(cur.scene, cur.camera);

      const w = container.clientWidth;
      const h = container.clientHeight;
      if (w > 0 && h > 0) {
        for (const [partId, anchor] of Object.entries(GEIGER_PIN_ANCHORS)) {
          updatePinPosition(partId, anchor, w, h);
        }
      }
      cur.frameId = requestAnimationFrame(animate);
    }
    stateObj.frameId = requestAnimationFrame(animate);

    const resizeObserver = new ResizeObserver(() => {
      if (disposed || !container || !sceneRef.current) return;
      const w = container.clientWidth;
      const h = container.clientHeight;
      if (w <= 0 || h <= 0) return;
      sceneRef.current.camera.aspect = w / h;
      sceneRef.current.camera.updateProjectionMatrix();
      sceneRef.current.renderer.setSize(w, h);
    });
    resizeObserver.observe(container);

    let downPt: { x: number; y: number } | null = null;
    const onPointerDown = (e: PointerEvent) => {
      downPt = { x: e.clientX, y: e.clientY };
    };
    const onClick = (e: MouseEvent) => {
      if (disposed || !sceneRef.current) return;
      if (downPt && Math.hypot(e.clientX - downPt.x, e.clientY - downPt.y) > 6) return;
      const rect = renderer.domElement.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      const mouse = new THREE.Vector2(
        ((e.clientX - rect.left) / rect.width) * 2 - 1,
        -((e.clientY - rect.top) / rect.height) * 2 + 1,
      );
      sceneRef.current.raycaster.setFromCamera(mouse, sceneRef.current.camera);
      const roots: THREE.Object3D[] = [];
      for (const [, built] of sceneRef.current.handles.components) {
        if (built.mesh.visible) roots.push(built.mesh);
      }
      const hits = sceneRef.current.raycaster.intersectObjects(roots, true);
      const hitIds: string[] = [];
      for (const hit of hits) {
        let cur: THREE.Object3D | null = hit.object;
        while (cur) {
          for (const [id, built] of sceneRef.current.handles.components) {
            if (built.mesh === cur && !hitIds.includes(id)) hitIds.push(id);
          }
          cur = cur.parent;
        }
      }
      writeGeigerV3State((prev) => ({
        ...prev,
        selectedPartId: resolveGeigerRaycastPart(hitIds),
      }));
    };

    renderer.domElement.addEventListener("pointerdown", onPointerDown);
    renderer.domElement.addEventListener("click", onClick);

    return () => {
      disposed = true;
      controls.removeEventListener("start", onControlStart);
      renderer.domElement.removeEventListener("webglcontextlost", onContextLost);
      renderer.domElement.removeEventListener("pointerdown", onPointerDown);
      renderer.domElement.removeEventListener("click", onClick);
      resizeObserver.disconnect();
      if (sceneRef.current) {
        cancelAnimationFrame(sceneRef.current.frameId);
        sceneRef.current.controls.dispose();
        sceneRef.current.handles.disposeLiveTextures();
        disposeGeigerObjectTree(sceneRef.current.scene);
      }
      try {
        renderer.forceContextLoss?.();
      } catch {
        // Ignore
      }
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
      sceneRef.current = null;
    };
  }, [isWebGLActive, isHostVisible, retryNonce, containerRef, pinElsRef, onWebGLError]);

  return {
    resetCameraGlide: () => {
      if (sceneRef.current) {
        const preset = GEIGER_CAMERA_TARGETS.overview;
        sceneRef.current.desiredPos.set(...preset.pos);
        sceneRef.current.desiredTarget.set(...preset.target);
        sceneRef.current.desiredFov = preset.fov;
        sceneRef.current.transitioning = true;
      }
    },
  };
}
