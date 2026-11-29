"use client";

import type { ReactNode } from "react";
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { disposeObject3DDeep } from "./hardware-primitives";
import { PartsInspectorPanel } from "./PartsInspectorPanel";
import { decollideScreenPins, type RawScreenPin, type ResolvedScreenPin } from "./pin-projection";
import { Schematic2DPaneWrapper } from "./png-export";
import { ProjectedPinsOverlay } from "./ProjectedPinsOverlay";
import { clampSimulationDt, type ApparatusCameraSpec, type ApparatusComponent } from "./types";
import { DualModalityModeBar, useSharedViewModality } from "./view-mode-context";

export interface BuiltV3Scene {
  readonly root: THREE.Group;
  /** Called every animation frame with clamped dt <= 0.033 s and elapsed clock (s) */
  onFrame?: (dt: number, elapsedSec: number) => void;
  /** Toggle cutaway visibility on outer chamber / dome / shield housings */
  setCutaway?: (enabled: boolean) => void;
  /** Smoothly interpolate exploded assembly separation (0 = assembled, 1 = exploded) */
  setExploded?: (amount: number) => void;
  /** Highlight a selected part ID on 3D meshes */
  setSelectedPart?: (partId: string | null) => void;
  /** Optional dynamic world anchors overriding static part.anchor3D (e.g. moving carriages) */
  getDynamicAnchors?: () => Partial<Record<string, readonly [number, number, number]>>;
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

export function detectWebGLSupportV3(forceReprobe = false): boolean {
  if (typeof window === "undefined") return true;
  if (window.__FORCE_DISABLE_WEBGL__) return false;
  if (!forceReprobe && cachedWebGLAvail !== null) return cachedWebGLAvail;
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

function isInstrumentCameraMode(mode: string): boolean {
  const m = mode.toLowerCase();
  return (
    m === "instrument" ||
    m === "detector" ||
    m === "eyepiece" ||
    m === "screen" ||
    m === "scada" ||
    m === "console" ||
    m === "readout" ||
    m === "mca"
  );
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
  readonly exploded?: boolean;
  readonly onExplodedChange?: (exploded: boolean) => void;
  readonly components: readonly ApparatusComponent[];
  readonly selectedPartId: string | null;
  readonly onSelectPart: (partId: string | null) => void;
  /** Builds the Three.js scene content; re-invoked only on mount */
  readonly buildScene: (scene: THREE.Scene) => BuiltV3Scene;
  /** Interactive 2D pedagogical schematic SVG sharing the exact same physics state */
  readonly fallbackDiagram: ReactNode;
  /** Optional live Instrument POV / Eyepiece / Scope PIP window */
  readonly renderPovOverlay?: () => ReactNode;
  readonly povTitle?: string;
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
  exploded: controlledExploded,
  onExplodedChange,
  components,
  selectedPartId,
  onSelectPart,
  buildScene,
  fallbackDiagram,
  renderPovOverlay,
  povTitle = "Cận cảnh Đầu dò / Thị kính",
  statusBadges,
  minHeightPx = 440,
}: ApparatusViewportV3Props<M>) {
  const rootRef = useRef<HTMLDivElement>(null);
  const canvasHostRef = useRef<HTMLDivElement>(null);
  const buildSceneRef = useRef(buildScene);
  const onSelectPartRef = useRef(onSelectPart);
  const componentsRef = useRef(components);

  const [viewMode, setViewMode] = useSharedViewModality("3d");
  const [internalExploded, setInternalExploded] = useState(false);
  const effectiveExploded = controlledExploded ?? internalExploded;
  const setEffectiveExploded = useCallback(
    (next: boolean) => {
      if (onExplodedChange) onExplodedChange(next);
      else setInternalExploded(next);
    },
    [onExplodedChange],
  );

  const [show3DPins, setShow3DPins] = useState(true);
  const [showPovPip, setShowPovPip] = useState(true);
  const [resolvedPins, setResolvedPins] = useState<readonly ResolvedScreenPin[]>([]);
  const [webglFailed, setWebglFailed] = useState(false);
  const [retryNonce, setRetryNonce] = useState(0);
  const [isHiddenAncestor, setIsHiddenAncestor] = useState(false);

  const show3DPinsRef = useRef(show3DPins);
  const targetExplodedRef = useRef(effectiveExploded ? 1 : 0);

  useEffect(() => {
    buildSceneRef.current = buildScene;
    onSelectPartRef.current = onSelectPart;
    componentsRef.current = components;
    show3DPinsRef.current = show3DPins;
    targetExplodedRef.current = effectiveExploded ? 1 : 0;
  }, [buildScene, onSelectPart, components, show3DPins, effectiveExploded]);

  const webglProbed = useSyncExternalStore(
    NOOP_SUBSCRIBE,
    () => detectWebGLSupportV3(),
    SERVER_WEBGL_SNAP,
  );

  const canRender3D = webglProbed && !webglFailed;
  const wants3DPane = viewMode === "3d" || viewMode === "split";
  const shouldMountWebGL = canRender3D && wants3DPane && !isHiddenAncestor;

  const sceneHandleRef = useRef<{
    built: BuiltV3Scene;
    camera: THREE.PerspectiveCamera;
    controls: OrbitControls;
    desiredPos: THREE.Vector3;
    desiredTarget: THREE.Vector3;
    desiredFov: number;
    transitioning: boolean;
    currentExploded: number;
  } | null>(null);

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

  // Smooth camera glide to either selected component close-up OR active camera preset
  useEffect(() => {
    const inst = sceneHandleRef.current;
    if (!inst) return;

    const selComp = components.find((c) => c.id === selectedPartId);
    if (selComp?.anchor3D) {
      const exp = effectiveExploded && selComp.explodedOffset ? 1 : 0;
      const tx = selComp.anchor3D[0] + (selComp.explodedOffset?.[0] ?? 0) * exp;
      const ty = selComp.anchor3D[1] + (selComp.explodedOffset?.[1] ?? 0) * exp;
      const tz = selComp.anchor3D[2] + (selComp.explodedOffset?.[2] ?? 0) * exp;
      const off = selComp.inspectCameraOffset ?? [1.8, 1.35, 2.6];
      inst.desiredTarget.set(tx, ty, tz);
      inst.desiredPos.set(tx + off[0], ty + off[1], tz + off[2]);
      inst.desiredFov = 36;
      inst.transitioning = true;
      return;
    }

    if (currentPreset) {
      inst.desiredPos.set(...currentPreset.position);
      inst.desiredTarget.set(...currentPreset.target);
      inst.desiredFov = currentPreset.fov ?? 42;
      inst.transitioning = true;
    }
  }, [currentPreset, selectedPartId, components, effectiveExploded]);

  useEffect(() => {
    sceneHandleRef.current?.built.setCutaway?.(cutaway);
  }, [cutaway]);

  useEffect(() => {
    sceneHandleRef.current?.built.setSelectedPart?.(selectedPartId);
  }, [selectedPartId]);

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

    const w0 = Math.max(300, host.clientWidth || 720);
    const h0 = Math.max(minHeightPx, host.clientHeight || minHeightPx);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(w0, h0);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    host.innerHTML = "";
    host.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x08101f);

    // Studio PBR environment reflection (metallic stainless steel, brass, copper, borosilicate)
    let envRT: THREE.WebGLRenderTarget | null = null;
    try {
      const pmrem = new THREE.PMREMGenerator(renderer);
      const roomEnv = new RoomEnvironment();
      envRT = pmrem.fromScene(roomEnv, 0.04);
      scene.environment = envRT.texture;
      scene.environmentIntensity = 0.85;
      roomEnv.dispose();
      pmrem.dispose();
    } catch {
      // Fallback gracefully if PMREM unavailable
    }

    const hemi = new THREE.HemisphereLight(0xe2e8f0, 0x1e293b, 0.82);
    scene.add(hemi);
    const keyLight = new THREE.DirectionalLight(0xffffff, 1.38);
    keyLight.position.set(6.5, 9.8, 7.2);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(1024, 1024);
    scene.add(keyLight);
    const rimLight = new THREE.DirectionalLight(0x93c5fd, 0.62);
    rimLight.position.set(-7.0, 5.2, -5.8);
    scene.add(rimLight);

    const preset0 = cameraPresets.find((p) => p.mode === activeCamera) ?? cameraPresets[0];
    const camera = new THREE.PerspectiveCamera(preset0?.fov ?? 42, w0 / h0, 0.08, 180);
    camera.position.set(...(preset0?.position ?? [0, 4.5, 8.5]));

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.minDistance = 0.95;
    controls.maxDistance = 44;
    controls.maxPolarAngle = Math.PI * 0.495;
    controls.target.set(...(preset0?.target ?? [0, 0.6, 0]));
    controls.update();

    const built = buildSceneRef.current(scene);
    scene.add(built.root);

    // Collect tagged part groups for fallback exploded translation & hover highlight
    const autoPartMap = new Map<string, { obj: THREE.Object3D; base: THREE.Vector3 }>();
    built.root.traverse((child) => {
      const pid = child.userData?.partId as string | undefined;
      if (pid && child.parent === built.root && !autoPartMap.has(pid)) {
        autoPartMap.set(pid, { obj: child, base: child.position.clone() });
      }
    });

    built.setCutaway?.(cutaway);
    built.setSelectedPart?.(selectedPartId);
    const initExp = targetExplodedRef.current;
    if (built.setExploded) {
      built.setExploded(initExp);
    }

    const desiredPos = new THREE.Vector3(...(preset0?.position ?? [0, 4.5, 8.5]));
    const desiredTarget = new THREE.Vector3(...(preset0?.target ?? [0, 0.6, 0]));
    const handleObj = {
      built,
      camera,
      controls,
      desiredPos,
      desiredTarget,
      desiredFov: preset0?.fov ?? 42,
      transitioning: false,
      currentExploded: initExp,
    };
    sceneHandleRef.current = handleObj;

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

    const raycaster = new THREE.Raycaster();
    const ndc = new THREE.Vector2();
    let downX = 0;
    let downY = 0;
    let hoveredPartId: string | null = null;
    const savedEmissives = new Map<THREE.MeshStandardMaterial, number>();

    const clearHoverTint = () => {
      for (const [mat, hex] of savedEmissives.entries()) {
        mat.emissive.setHex(hex);
      }
      savedEmissives.clear();
      hoveredPartId = null;
    };

    const pickPartAtEvent = (ev: PointerEvent): string | null => {
      const rect = renderer.domElement.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return null;
      ndc.x = ((ev.clientX - rect.left) / rect.width) * 2 - 1;
      ndc.y = -((ev.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(ndc, camera);
      const hits = raycaster.intersectObjects(built.root.children, true);
      for (const hit of hits) {
        let cur: THREE.Object3D | null = hit.object;
        while (cur && cur !== scene) {
          if (typeof cur.userData?.partId === "string" && cur.visible) {
            return cur.userData.partId;
          }
          cur = cur.parent;
        }
      }
      return null;
    };

    const onPointerDown = (ev: PointerEvent) => {
      downX = ev.clientX;
      downY = ev.clientY;
    };
    const onPointerMove = (ev: PointerEvent) => {
      const pid = pickPartAtEvent(ev);
      renderer.domElement.style.cursor = pid ? "pointer" : "grab";
      if (pid === hoveredPartId) return;
      clearHoverTint();
      if (!pid) return;
      hoveredPartId = pid;
      built.root.traverse((obj) => {
        if (obj.userData?.partId === pid && obj instanceof THREE.Mesh) {
          const mat = obj.material;
          if (mat instanceof THREE.MeshStandardMaterial && !savedEmissives.has(mat)) {
            savedEmissives.set(mat, mat.emissive.getHex());
            mat.emissive.setHex(0x0c4a6e);
          }
        }
      });
    };
    const onPointerLeave = () => {
      clearHoverTint();
      renderer.domElement.style.cursor = "grab";
    };
    const onPointerUp = (ev: PointerEvent) => {
      if (Math.hypot(ev.clientX - downX, ev.clientY - downY) > 6) return;
      const pid = pickPartAtEvent(ev);
      if (pid) {
        onSelectPartRef.current(pid);
      }
    };

    const stopGlide = () => {
      handleObj.transitioning = false;
    };
    controls.addEventListener("start", stopGlide);
    renderer.domElement.addEventListener("pointerdown", onPointerDown);
    renderer.domElement.addEventListener("pointermove", onPointerMove);
    renderer.domElement.addEventListener("pointerleave", onPointerLeave);
    renderer.domElement.addEventListener("pointerup", onPointerUp);

    const resizeObs = new ResizeObserver(() => {
      const nw = Math.max(260, host.clientWidth || 640);
      const nh = Math.max(minHeightPx, host.clientHeight || minHeightPx);
      camera.aspect = nw / nh;
      camera.updateProjectionMatrix();
      renderer.setSize(nw, nh);
    });
    resizeObs.observe(host);

    let rafId = 0;
    let lastMs = performance.now();
    let elapsedSec = 0;
    let frameCounter = 0;
    let lastPinSig = "";
    const projVec = new THREE.Vector3();

    const animate = (nowMs: number) => {
      rafId = requestAnimationFrame(animate);
      const dt = clampSimulationDt((nowMs - lastMs) / 1000);
      lastMs = nowMs;
      elapsedSec += dt;
      frameCounter += 1;

      if (handleObj.transitioning) {
        const alpha = 1 - Math.exp(-8.5 * Math.max(dt, 0.008));
        camera.position.lerp(handleObj.desiredPos, alpha);
        controls.target.lerp(handleObj.desiredTarget, alpha);
        camera.fov += (handleObj.desiredFov - camera.fov) * alpha;
        camera.updateProjectionMatrix();
        if (
          camera.position.distanceTo(handleObj.desiredPos) < 0.02 &&
          controls.target.distanceTo(handleObj.desiredTarget) < 0.02
        ) {
          handleObj.transitioning = false;
        }
      }

      // Smooth Exploded View interpolation
      const targetExp = targetExplodedRef.current;
      if (Math.abs(targetExp - handleObj.currentExploded) > 0.002) {
        handleObj.currentExploded +=
          (targetExp - handleObj.currentExploded) * Math.min(1, Math.max(dt, 0.012) * 7.5);
        if (Math.abs(targetExp - handleObj.currentExploded) <= 0.003) {
          handleObj.currentExploded = targetExp;
        }
        if (built.setExploded) {
          built.setExploded(handleObj.currentExploded);
        } else {
          for (const comp of componentsRef.current) {
            const entry = autoPartMap.get(comp.id);
            if (entry && comp.explodedOffset) {
              entry.obj.position.set(
                entry.base.x + comp.explodedOffset[0] * handleObj.currentExploded,
                entry.base.y + comp.explodedOffset[1] * handleObj.currentExploded,
                entry.base.z + comp.explodedOffset[2] * handleObj.currentExploded,
              );
            }
          }
        }
      }

      controls.update();
      built.onFrame?.(dt, elapsedSec);
      renderer.render(scene, camera);

      // Project 3D callout pins at 20 Hz without unnecessary React commits
      if (frameCounter % 3 === 1) {
        if (!show3DPinsRef.current) {
          if (lastPinSig !== "HIDDEN") {
            lastPinSig = "HIDDEN";
            setResolvedPins([]);
          }
        } else {
          const vw = renderer.domElement.clientWidth || w0;
          const vh = renderer.domElement.clientHeight || h0;
          const dynAnchors = built.getDynamicAnchors?.() ?? {};
          const rawPins: RawScreenPin[] = [];

          componentsRef.current.forEach((comp, idx) => {
            const dyn = dynAnchors[comp.id];
            const base = dyn ?? comp.anchor3D;
            if (!base) return;
            const expOff = dyn ? [0, 0, 0] : (comp.explodedOffset ?? [0, 0, 0]);
            projVec.set(
              base[0] + expOff[0] * handleObj.currentExploded,
              base[1] + expOff[1] * handleObj.currentExploded,
              base[2] + expOff[2] * handleObj.currentExploded,
            );
            projVec.project(camera);
            if (projVec.z > 1 || projVec.z < -1) return;
            const sx = (projVec.x * 0.5 + 0.5) * vw;
            const sy = (-projVec.y * 0.5 + 0.5) * vh;
            if (sx < -20 || sx > vw + 20 || sy < -20 || sy > vh + 20) return;
            rawPins.push({
              id: comp.id,
              code: comp.pinCode ?? String(idx + 1),
              label: comp.pinLabel ?? comp.nameVi,
              accent: comp.pinAccent ?? "#38bdf8",
              anchorX: sx,
              anchorY: sy,
              visible: true,
            });
          });

          const solved = decollideScreenPins(rawPins, vw, vh, 46, 18);
          const sig = solved.map((p) => `${p.id}:${Math.round(p.boxX)},${Math.round(p.boxY)}`).join("|");
          if (sig !== lastPinSig) {
            lastPinSig = sig;
            setResolvedPins(solved);
          }
        }
      }

      if (typeof window !== "undefined" && window.__V3_GPU_MEMORY__) {
        window.__V3_GPU_MEMORY__.liveGeometries = renderer.info.memory.geometries;
        window.__V3_GPU_MEMORY__.liveTextures = renderer.info.memory.textures;
      }
    };
    rafId = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(rafId);
      resizeObs.disconnect();
      clearHoverTint();
      controls.removeEventListener("start", stopGlide);
      renderer.domElement.removeEventListener("pointerdown", onPointerDown);
      renderer.domElement.removeEventListener("pointermove", onPointerMove);
      renderer.domElement.removeEventListener("pointerleave", onPointerLeave);
      renderer.domElement.removeEventListener("pointerup", onPointerUp);
      controls.dispose();
      built.disposeExtra?.();
      scene.environment = null;
      envRT?.dispose();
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
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [shouldMountWebGL, minHeightPx, retryNonce]);

  const handlePresetSelect = useCallback(
    (preset: ApparatusCameraSpec<M>) => {
      onSelectPart(null);
      onCameraChange(preset.mode);
      if (preset.autoCutaway !== undefined) {
        onCutawayChange(preset.autoCutaway);
      }
      if (preset.autoExploded !== undefined) {
        setEffectiveExploded(preset.autoExploded);
      } else if (String(preset.mode).toLowerCase() === "exploded") {
        setEffectiveExploded(true);
      }
    },
    [onCameraChange, onCutawayChange, onSelectPart, setEffectiveExploded],
  );

  const handleRetryWebGL = useCallback(() => {
    detectWebGLSupportV3(true);
    setWebglFailed(false);
    setRetryNonce((n) => n + 1);
  }, []);

  const isInstrumentMode = isInstrumentCameraMode(String(activeCamera));

  return (
    <div style={{ display: "grid", gap: "10px", minWidth: 0 }}>
      <DualModalityModeBar
        apparatusId={apparatusId}
        viewMode={viewMode}
        onViewModeChange={setViewMode}
        webglAvailable={canRender3D}
        onRetryWebGL={handleRetryWebGL}
      />

      <div
        ref={rootRef}
        data-apparatus-v3={apparatusId}
        data-view-modality={viewMode}
        style={{
          background: "#0b1220",
          border: "1px solid #1e293b",
          borderRadius: "12px",
          overflow: "hidden",
          color: "#f8fafc",
        }}
      >
        {/* Top Instrumentation Header & 3D Camera / Cutaway / Exploded / POV Toolbar */}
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

          {wants3DPane && canRender3D && (
            <div style={{ display: "flex", flexWrap: "wrap", gap: "6px", alignItems: "center" }}>
              {cameraPresets.map((preset) => {
                const active = preset.mode === activeCamera && !selectedPartId;
                return (
                  <button
                    key={preset.mode}
                    type="button"
                    data-testid={`v3-cam-${apparatusId}-${preset.mode}`}
                    onClick={() => handlePresetSelect(preset)}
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

              <button
                type="button"
                data-testid={`v3-exploded-${apparatusId}`}
                aria-pressed={effectiveExploded}
                onClick={() => setEffectiveExploded(!effectiveExploded)}
                style={{
                  padding: "5px 10px",
                  borderRadius: "6px",
                  fontSize: "12px",
                  fontWeight: 600,
                  cursor: "pointer",
                  border: effectiveExploded ? "1px solid #22d3ee" : "1px solid #334155",
                  background: effectiveExploded ? "#0e7490" : "#1e293b",
                  color: effectiveExploded ? "#ecfeff" : "#cbd5e1",
                }}
              >
                {effectiveExploded ? "Tách rời linh kiện: BẬT" : "Tách rời linh kiện"}
              </button>

              {renderPovOverlay && (
                <button
                  type="button"
                  data-testid={`v3-pov-toggle-${apparatusId}`}
                  aria-pressed={showPovPip}
                  onClick={() => setShowPovPip((v) => !v)}
                  style={{
                    padding: "5px 10px",
                    borderRadius: "6px",
                    fontSize: "12px",
                    fontWeight: 600,
                    cursor: "pointer",
                    border: showPovPip ? "1px solid #4ade80" : "1px solid #334155",
                    background: showPovPip ? "#14532d" : "#1e293b",
                    color: showPovPip ? "#dcfce7" : "#cbd5e1",
                  }}
                >
                  {showPovPip ? "Cửa sổ Đầu dò: BẬT" : "Cửa sổ Đầu dò"}
                </button>
              )}
            </div>
          )}
        </div>

        {/* Main Viewport Stage: 2D Schematic Only, or Unified 3D / Side-by-Side Split */}
        {viewMode === "2d" || !canRender3D ? (
          <Schematic2DPaneWrapper apparatusId={apparatusId} title={title}>
            {fallbackDiagram}
          </Schematic2DPaneWrapper>
        ) : (
          <div
            data-testid={viewMode === "split" ? `v3-split-grid-${apparatusId}` : `v3-3d-stage-${apparatusId}`}
            style={
              viewMode === "split"
                ? {
                    display: "grid",
                    gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 470px), 1fr))",
                    gap: "10px",
                    padding: "10px",
                    background: "#060c18",
                    alignItems: "stretch",
                  }
                : {
                    display: "block",
                    background: "#08101f",
                  }
            }
          >
            {/* Primary 3D Apparatus Pane — stays at stable child[0] across 3d <-> split */}
            <div
              style={{
                position: "relative",
                minHeight: `${minHeightPx}px`,
                background: "#08101f",
                border: viewMode === "split" ? "1px solid #1e293b" : "none",
                borderRadius: viewMode === "split" ? "10px" : "0",
                overflow: "hidden",
              }}
            >
              <div
                ref={canvasHostRef}
                data-testid={`v3-webgl-canvas-${apparatusId}`}
                style={{ width: "100%", height: `${minHeightPx}px`, cursor: "grab" }}
              />

              {show3DPins && (viewMode === "split" || !isInstrumentMode) && (
                <ProjectedPinsOverlay
                  apparatusId={apparatusId}
                  pins={resolvedPins}
                  selectedPartId={selectedPartId}
                  onSelectPart={onSelectPart}
                />
              )}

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
                    maxWidth:
                      viewMode !== "split" && renderPovOverlay && showPovPip
                        ? "calc(100% - 290px)"
                        : "calc(100% - 20px)",
                    zIndex: 5,
                  }}
                >
                  {statusBadges}
                </div>
              )}

              {viewMode !== "split" && renderPovOverlay && (showPovPip || isInstrumentMode) && (
                <div
                  data-testid={`v3-pov-scope-${apparatusId}`}
                  style={{
                    position: "absolute",
                    top: "10px",
                    right: "10px",
                    width: isInstrumentMode ? "min(360px, calc(100% - 20px))" : "256px",
                    background: "rgba(9, 17, 34, 0.93)",
                    border: "1.5px solid #22d3ee",
                    borderRadius: "10px",
                    padding: "8px 10px",
                    zIndex: 6,
                    boxShadow: "0 8px 24px rgba(0, 0, 0, 0.55)",
                  }}
                >
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      gap: "6px",
                      marginBottom: "6px",
                      borderBottom: "1px solid #1e293b",
                      paddingBottom: "4px",
                    }}
                  >
                    <span style={{ fontSize: "11px", fontWeight: 800, color: "#67e8f9" }}>
                      ◉ {povTitle}
                    </span>
                  </div>
                  {renderPovOverlay()}
                </div>
              )}
            </div>

            {viewMode === "split" && (
              <Schematic2DPaneWrapper apparatusId={apparatusId} title={title} compact>
                {fallbackDiagram}
              </Schematic2DPaneWrapper>
            )}
          </div>
        )}

        {/* Rutherford-V3-Grade Parts Inspector Panel */}
        <PartsInspectorPanel
          apparatusId={apparatusId}
          components={components}
          selectedPartId={selectedPartId}
          onSelectPart={onSelectPart}
          show3DPins={show3DPins}
          onToggleShow3DPins={setShow3DPins}
          showPinToggle={wants3DPane && canRender3D}
        />
      </div>
    </div>
  );
}
