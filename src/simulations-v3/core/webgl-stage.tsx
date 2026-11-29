"use client";

import type { ReactNode } from "react";
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { clampSimulationDt, type ApparatusCameraSpec, type ApparatusComponent } from "./types";
import { disposeObject3DDeep } from "./hardware-primitives";

export interface BuiltV3Scene {
  readonly root: THREE.Group;
  /** Called every animation frame with clamped dt <= 0.033 s and elapsed clock (s) */
  onFrame?: (dt: number, elapsedSec: number) => void;
  /** Toggle cutaway visibility on outer chamber / dome / shield housings */
  setCutaway?: (enabled: boolean) => void;
  /** Highlight a selected part ID on 3D meshes */
  setSelectedPart?: (partId: string | null) => void;
  /** Optional extra cleanup for custom renderTargets or canvas textures */
  disposeExtra?: () => void;
}

declare global {
  interface Window {
    __V3_GPU_MEMORY__?: {
      activeContexts: number;
      lastDisposedGeometries: number;
      lastDisposedTextures: number;
      liveGeometries: number;
      liveTextures: number;
    };
    __FORCE_DISABLE_WEBGL__?: boolean;
  }
}

const NOOP_SUBSCRIBE = () => () => {};
const SERVER_WEBGL_SNAP = () => false;
let cachedWebGLAvail: boolean | null = null;

export function detectWebGLSupportV3(): boolean {
  if (typeof window === "undefined") return true;
  if (window.__FORCE_DISABLE_WEBGL__) return false;
  if (cachedWebGLAvail !== null) return cachedWebGLAvail;
  try {
    const canvas = document.createElement("canvas");
    const gl =
      canvas.getContext("webgl2") ||
      canvas.getContext("webgl") ||
      canvas.getContext("experimental-webgl");
    cachedWebGLAvail = Boolean(gl);
    return cachedWebGLAvail;
  } catch {
    cachedWebGLAvail = false;
    return false;
  }
}

export interface ApparatusViewportV3Props<M extends string> {
  readonly apparatusId: string;
  readonly title: string;
  readonly subtitle?: string;
  readonly cameraPresets: readonly ApparatusCameraSpec<M>[];
  readonly activeCamera: M;
  readonly onCameraChange: (mode: M) => void;
  readonly cutaway: boolean;
  readonly onCutawayChange: (cutaway: boolean) => void;
  readonly components: readonly ApparatusComponent[];
  readonly selectedPartId: string | null;
  readonly onSelectPart: (partId: string | null) => void;
  /** Builds the Three.js scene content; re-invoked only on mount */
  readonly buildScene: (scene: THREE.Scene) => BuiltV3Scene;
  /** Interactive 2D technical cross-section SVG diagram sharing the exact same state */
  readonly fallbackDiagram: ReactNode;
  /** Optional live HUD badges rendered neatly in top-left corner */
  readonly statusBadges?: ReactNode;
  readonly minHeightPx?: number;
}

export function ApparatusViewportV3<M extends string>({
  apparatusId,
  title,
  subtitle,
  cameraPresets,
  activeCamera,
  onCameraChange,
  cutaway,
  onCutawayChange,
  components,
  selectedPartId,
  onSelectPart,
  buildScene,
  fallbackDiagram,
  statusBadges,
  minHeightPx = 430,
}: ApparatusViewportV3Props<M>) {
  const rootRef = useRef<HTMLDivElement>(null);
  const canvasHostRef = useRef<HTMLDivElement>(null);
  const buildSceneRef = useRef(buildScene);
  const onSelectPartRef = useRef(onSelectPart);

  useEffect(() => {
    buildSceneRef.current = buildScene;
    onSelectPartRef.current = onSelectPart;
  }, [buildScene, onSelectPart]);

  const webglProbed = useSyncExternalStore(
    NOOP_SUBSCRIBE,
    detectWebGLSupportV3,
    SERVER_WEBGL_SNAP,
  );
  const [webglFailed, setWebglFailed] = useState(false);
  const [forceSchematic2D, setForceSchematic2D] = useState(false);
  const [isHiddenAncestor, setIsHiddenAncestor] = useState(false);

  const canRender3D = webglProbed && !webglFailed && !forceSchematic2D;
  const shouldMountWebGL = canRender3D && !isHiddenAncestor;

  const sceneHandleRef = useRef<{
    built: BuiltV3Scene;
    camera: THREE.PerspectiveCamera;
    controls: OrbitControls;
    desiredPos: THREE.Vector3;
    desiredTarget: THREE.Vector3;
    desiredFov: number;
    transitioning: boolean;
  } | null>(null);

  // Release WebGL context automatically if an ancestor tab sets [hidden]
  useEffect(() => {
    const el = rootRef.current;
    if (!el || typeof MutationObserver === "undefined") return;
    const syncHidden = () => setIsHiddenAncestor(Boolean(el.closest("[hidden]")));
    syncHidden();
    const obs = new MutationObserver(syncHidden);
    obs.observe(document.body, {
      attributes: true,
      subtree: true,
      attributeFilter: ["hidden"],
    });
    return () => obs.disconnect();
  }, []);

  const currentPreset =
    cameraPresets.find((p) => p.mode === activeCamera) ?? cameraPresets[0];

  // Smoothly update camera preset target without tearing down scene
  useEffect(() => {
    const inst = sceneHandleRef.current;
    if (!inst || !currentPreset) return;
    inst.desiredPos.set(...currentPreset.position);
    inst.desiredTarget.set(...currentPreset.target);
    inst.desiredFov = currentPreset.fov ?? 42;
    inst.transitioning = true;
  }, [currentPreset]);

  useEffect(() => {
    sceneHandleRef.current?.built.setCutaway?.(cutaway);
  }, [cutaway]);

  useEffect(() => {
    sceneHandleRef.current?.built.setSelectedPart?.(selectedPartId);
  }, [selectedPartId]);

  // Mount & strictly clean up Three.js WebGL context
  useEffect(() => {
    if (!shouldMountWebGL || !detectWebGLSupportV3()) return;
    const host = canvasHostRef.current;
    if (!host) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        powerPreference: "high-performance",
      });
    } catch {
      queueMicrotask(() => setWebglFailed(true));
      return;
    }

    const w0 = Math.max(300, host.clientWidth || 760);
    const h0 = Math.max(minHeightPx, host.clientHeight || minHeightPx);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(w0, h0);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    host.innerHTML = "";
    host.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x08101f);

    // Balanced 3-point laboratory lighting so metallic & glass instruments have crisp depth
    const hemi = new THREE.HemisphereLight(0xe2e8f0, 0x1e293b, 0.95);
    scene.add(hemi);
    const keyLight = new THREE.DirectionalLight(0xffffff, 1.35);
    keyLight.position.set(6.5, 9.5, 7.2);
    scene.add(keyLight);
    const rimLight = new THREE.DirectionalLight(0x93c5fd, 0.65);
    rimLight.position.set(-7.0, 5.2, -5.8);
    scene.add(rimLight);

    const preset0 = cameraPresets.find((p) => p.mode === activeCamera) ?? cameraPresets[0];
    const camera = new THREE.PerspectiveCamera(preset0?.fov ?? 42, w0 / h0, 0.08, 180);
    camera.position.set(...(preset0?.position ?? [0, 4.5, 8.5]));

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.minDistance = 1.1;
    controls.maxDistance = 42;
    controls.maxPolarAngle = Math.PI * 0.495;
    controls.target.set(...(preset0?.target ?? [0, 0.6, 0]));
    controls.update();

    const desiredPos = new THREE.Vector3(...(preset0?.position ?? [0, 4.5, 8.5]));
    const desiredTarget = new THREE.Vector3(...(preset0?.target ?? [0, 0.6, 0]));
    const handleObj = {
      built: buildSceneRef.current(scene),
      camera,
      controls,
      desiredPos,
      desiredTarget,
      desiredFov: preset0?.fov ?? 42,
      transitioning: false,
    };
    scene.add(handleObj.built.root);
    handleObj.built.setCutaway?.(cutaway);
    handleObj.built.setSelectedPart?.(selectedPartId);
    sceneHandleRef.current = handleObj;

    // Stop preset glide immediately if user manually orbits or zooms
    const onControlStart = () => {
      handleObj.transitioning = false;
    };
    controls.addEventListener("start", onControlStart);

    // Raycast click to inspect apparatus components
    const raycaster = new THREE.Raycaster();
    const pointerDown = { x: 0, y: 0 };
    const onPointerDown = (ev: PointerEvent) => {
      pointerDown.x = ev.clientX;
      pointerDown.y = ev.clientY;
    };
    const onPointerUp = (ev: PointerEvent) => {
      if (Math.hypot(ev.clientX - pointerDown.x, ev.clientY - pointerDown.y) > 6) return;
      const rect = renderer.domElement.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      const ndc = new THREE.Vector2(
        ((ev.clientX - rect.left) / rect.width) * 2 - 1,
        -((ev.clientY - rect.top) / rect.height) * 2 + 1,
      );
      raycaster.setFromCamera(ndc, camera);
      const hits = raycaster.intersectObjects(handleObj.built.root.children, true);
      for (const hit of hits) {
        let cur: THREE.Object3D | null = hit.object;
        while (cur) {
          if (typeof cur.userData?.partId === "string") {
            onSelectPartRef.current(cur.userData.partId);
            return;
          }
          cur = cur.parent;
        }
      }
    };
    renderer.domElement.addEventListener("pointerdown", onPointerDown);
    renderer.domElement.addEventListener("pointerup", onPointerUp);

    const resizeObs = new ResizeObserver(() => {
      const nw = Math.max(280, host.clientWidth || 760);
      const nh = Math.max(minHeightPx, host.clientHeight || minHeightPx);
      camera.aspect = nw / nh;
      camera.updateProjectionMatrix();
      renderer.setSize(nw, nh);
    });
    resizeObs.observe(host);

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
        liveGeometries: renderer.info.memory.geometries,
        liveTextures: renderer.info.memory.textures,
      };
    }

    let rafId = 0;
    let lastMs = performance.now();
    let elapsedSec = 0;

    const animate = (nowMs: number) => {
      const dt = clampSimulationDt((nowMs - lastMs) / 1000);
      lastMs = nowMs;
      elapsedSec += dt;

      if (handleObj.transitioning) {
        const alpha = 1 - Math.exp(-7.5 * Math.max(dt, 0.008));
        camera.position.lerp(handleObj.desiredPos, alpha);
        controls.target.lerp(handleObj.desiredTarget, alpha);
        if (Math.abs(camera.fov - handleObj.desiredFov) > 0.05) {
          camera.fov = THREE.MathUtils.lerp(camera.fov, handleObj.desiredFov, alpha);
          camera.updateProjectionMatrix();
        }
        if (
          camera.position.distanceToSquared(handleObj.desiredPos) < 0.0004 &&
          controls.target.distanceToSquared(handleObj.desiredTarget) < 0.0004
        ) {
          camera.position.copy(handleObj.desiredPos);
          controls.target.copy(handleObj.desiredTarget);
          handleObj.transitioning = false;
        }
      }

      handleObj.built.onFrame?.(dt, elapsedSec);
      controls.update();
      renderer.render(scene, camera);

      if (typeof window !== "undefined" && window.__V3_GPU_MEMORY__) {
        window.__V3_GPU_MEMORY__.liveGeometries = renderer.info.memory.geometries;
        window.__V3_GPU_MEMORY__.liveTextures = renderer.info.memory.textures;
      }

      rafId = requestAnimationFrame(animate);
    };
    rafId = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(rafId);
      resizeObs.disconnect();
      controls.removeEventListener("start", onControlStart);
      renderer.domElement.removeEventListener("pointerdown", onPointerDown);
      renderer.domElement.removeEventListener("pointerup", onPointerUp);
      controls.dispose();
      handleObj.built.disposeExtra?.();
      disposeObject3DDeep(scene);
      const afterGeos = renderer.info.memory.geometries;
      const afterTex = renderer.info.memory.textures;
      renderer.dispose();
      if (renderer.domElement.parentNode === host) {
        host.removeChild(renderer.domElement);
      }
      sceneHandleRef.current = null;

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
    // Camera/cutaway/selection updates are handled via dedicated effects so WebGL context is never recreated unnecessarily
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [shouldMountWebGL, minHeightPx]);

  const handlePresetSelect = useCallback(
    (preset: ApparatusCameraSpec<M>) => {
      onCameraChange(preset.mode);
      if (preset.autoCutaway !== undefined) {
        onCutawayChange(preset.autoCutaway);
      }
    },
    [onCameraChange, onCutawayChange],
  );

  const selectedMeta = components.find((c) => c.id === selectedPartId) ?? null;

  return (
    <div
      ref={rootRef}
      data-apparatus-v3={apparatusId}
      style={{
        background: "#0b1220",
        border: "1px solid #1e293b",
        borderRadius: "12px",
        overflow: "hidden",
        color: "#f8fafc",
      }}
    >
      {/* Top Instrumentation Header & Camera / Cutaway Toolbar */}
      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          alignItems: "center",
          justifyContent: "space-between",
          gap: "10px",
          padding: "10px 14px",
          background: "#0f172a",
          borderBottom: "1px solid #1e293b",
        }}
      >
        <div>
          <div style={{ fontSize: "14px", fontWeight: 700, color: "#f8fafc" }}>{title}</div>
          {subtitle && (
            <div style={{ fontSize: "12px", color: "#94a3b8", marginTop: "2px" }}>{subtitle}</div>
          )}
        </div>

        <div style={{ display: "flex", flexWrap: "wrap", gap: "6px", alignItems: "center" }}>
          {cameraPresets.map((preset) => {
            const active = preset.mode === activeCamera && canRender3D;
            return (
              <button
                key={preset.mode}
                type="button"
                data-testid={`v3-cam-${apparatusId}-${preset.mode}`}
                onClick={() => {
                  if (forceSchematic2D) setForceSchematic2D(false);
                  handlePresetSelect(preset);
                }}
                style={{
                  padding: "5px 10px",
                  borderRadius: "6px",
                  fontSize: "12px",
                  fontWeight: active ? 700 : 500,
                  cursor: "pointer",
                  border: active ? "1px solid #38bdf8" : "1px solid #334155",
                  background: active ? "#0284c7" : "#1e293b",
                  color: "#f8fafc",
                }}
              >
                {preset.label}
              </button>
            );
          })}

          <button
            type="button"
            data-testid={`v3-cutaway-${apparatusId}`}
            aria-pressed={cutaway}
            onClick={() => onCutawayChange(!cutaway)}
            style={{
              padding: "5px 10px",
              borderRadius: "6px",
              fontSize: "12px",
              fontWeight: 600,
              cursor: "pointer",
              border: cutaway ? "1px solid #f59e0b" : "1px solid #334155",
              background: cutaway ? "#78350f" : "#1e293b",
              color: cutaway ? "#fef3c7" : "#cbd5e1",
            }}
          >
            {cutaway ? "Mặt cắt vỏ: BẬT" : "Mặt cắt vỏ: TẮT"}
          </button>

          {webglProbed && !webglFailed && (
            <button
              type="button"
              data-testid={`v3-schematic-toggle-${apparatusId}`}
              aria-pressed={forceSchematic2D}
              onClick={() => setForceSchematic2D((v) => !v)}
              style={{
                padding: "5px 10px",
                borderRadius: "6px",
                fontSize: "12px",
                fontWeight: 600,
                cursor: "pointer",
                border: forceSchematic2D ? "1px solid #22c55e" : "1px solid #334155",
                background: forceSchematic2D ? "#14532d" : "#1e293b",
                color: "#e2e8f0",
              }}
            >
              {forceSchematic2D ? "Đang xem Bản vẽ 2D" : "Bản vẽ mặt cắt 2D"}
            </button>
          )}
        </div>
      </div>

      {/* Main 3D Stage or Synchronized 2D Technical Cutaway SVG */}
      <div style={{ position: "relative", minHeight: `${minHeightPx}px`, background: "#08101f" }}>
        {canRender3D ? (
          <div
            ref={canvasHostRef}
            data-testid={`v3-webgl-canvas-${apparatusId}`}
            style={{ width: "100%", height: `${minHeightPx}px`, cursor: "grab" }}
          />
        ) : (
          <div
            data-testid={`v3-fallback-svg-${apparatusId}`}
            style={{ padding: "12px", minHeight: `${minHeightPx}px` }}
          >
            {fallbackDiagram}
          </div>
        )}

        {/* Non-overlapping Top-Left Live Measurement HUD */}
        {statusBadges && (
          <div
            style={{
              position: "absolute",
              top: "10px",
              left: "10px",
              display: "flex",
              flexWrap: "wrap",
              gap: "6px",
              pointerEvents: "none",
              maxWidth: "calc(100% - 20px)",
            }}
          >
            {statusBadges}
          </div>
        )}

        {/* Selected Component Technical Callout Card (Bottom Overlay, never overlaps inside metal) */}
        {selectedMeta && (
          <div
            role="region"
            aria-label="Chi tiết bộ phận thiết bị"
            style={{
              position: "absolute",
              left: "12px",
              right: "12px",
              bottom: "10px",
              background: "rgba(15, 23, 42, 0.92)",
              border: "1px solid #38bdf8",
              borderRadius: "8px",
              padding: "8px 12px",
              display: "flex",
              alignItems: "flex-start",
              justifyContent: "space-between",
              gap: "12px",
              fontSize: "12.5px",
            }}
          >
            <div>
              <strong style={{ color: "#7dd3fc" }}>
                {selectedMeta.nameVi} ({selectedMeta.nameEn})
              </strong>
              <p style={{ margin: "3px 0 0", color: "#e2e8f0", lineHeight: 1.45 }}>
                {selectedMeta.role}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onSelectPart(null)}
              aria-label="Đóng chú thích bộ phận"
              style={{
                background: "transparent",
                border: "1px solid #475569",
                color: "#cbd5e1",
                borderRadius: "4px",
                padding: "2px 7px",
                cursor: "pointer",
                fontSize: "12px",
              }}
            >
              ×
            </button>
          </div>
        )}
      </div>

      {/* Interactive Component Inspector Strip */}
      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          gap: "6px",
          padding: "8px 12px",
          background: "#0f172a",
          borderTop: "1px solid #1e293b",
          alignItems: "center",
        }}
      >
        <span style={{ fontSize: "11.5px", color: "#94a3b8", fontWeight: 600 }}>
          Cấu tạo thiết bị:
        </span>
        {components.map((comp, idx) => {
          const isSel = comp.id === selectedPartId;
          return (
            <button
              key={comp.id}
              type="button"
              onClick={() => onSelectPart(isSel ? null : comp.id)}
              style={{
                padding: "4px 9px",
                borderRadius: "999px",
                fontSize: "11.5px",
                cursor: "pointer",
                border: isSel ? "1px solid #38bdf8" : "1px solid #334155",
                background: isSel ? "#0369a1" : "#1e293b",
                color: isSel ? "#ffffff" : "#cbd5e1",
              }}
            >
              {idx + 1}. {comp.nameVi}
            </button>
          );
        })}
      </div>
    </div>
  );
}
