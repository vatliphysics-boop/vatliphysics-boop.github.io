"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { disposeObject3DDeep } from "../../core/hardware-primitives";
import { Schematic2DPaneWrapper } from "../../core/png-export";
import { DualModalityModeBar, useSharedViewModality } from "../../core/view-mode-context";
import { detectWebGLSupportV3 } from "../../core/webgl-stage";
import {
  buildBlackettTrackDataset,
  type BlackettRunMode,
  type BlackettStageInfo,
} from "../../physics/blackett-engine";
import { BlackettFallbackDiagram } from "./BlackettFallbackDiagram";
import {
  BlackettProjectedLabels,
  BlackettStageToolbar,
  BlackettStereoPovOverlay,
} from "./BlackettStageOverlays";
import { buildBlackettApparatus, type BlackettSceneHandles } from "./geometry";
import {
  BLACKETT_CAMERA_TARGETS,
  BLACKETT_COMPONENTS,
  BLACKETT_PART_GUIDES,
  decollideProjectedPins,
  resolveBlackettRaycastPart,
  type BlackettCameraMode,
  type BlackettPartId,
  type ProjectedPin,
} from "./parts";

const NOOP_SUB = () => () => {};
const SERVER_SNAP = () => false;
const STAGE_TITLE = "Buồng sương giãn nở Wilson–Blackett 1925 (⁴₂He + ¹⁴₇N → ¹⁷₈O + ¹₁H)";

export interface BlackettStageViewportProps {
  readonly cameraMode: BlackettCameraMode;
  readonly onCameraModeChange: (mode: BlackettCameraMode) => void;
  readonly cutaway: boolean;
  readonly onCutawayChange: (cutaway: boolean) => void;
  readonly selectedPartId: BlackettPartId | null;
  readonly onSelectPart: (partId: BlackettPartId) => void;
  readonly activeRun: BlackettRunMode;
  readonly progress: number;
  readonly stageInfo: BlackettStageInfo;
  readonly showPartPins: boolean;
  readonly identitiesUnlocked: boolean;
  readonly isHiddenAncestor: boolean;
}

export function BlackettStageViewport({
  cameraMode,
  onCameraModeChange,
  cutaway,
  onCutawayChange,
  selectedPartId,
  onSelectPart,
  activeRun,
  progress,
  stageInfo,
  showPartPins,
  identitiesUnlocked,
  isHiddenAncestor,
}: BlackettStageViewportProps) {
  const canvasHostRef = useRef<HTMLDivElement>(null);
  const onSelectPartRef = useRef(onSelectPart);
  const progressRef = useRef(progress);
  const activeRunRef = useRef(activeRun);
  const showPartPinsRef = useRef(showPartPins);
  const stageInfoRef = useRef(stageInfo);
  const selectedPartRef = useRef(selectedPartId);

  const [viewMode, setViewMode] = useSharedViewModality("3d");
  const [exploded, setExploded] = useState(false);
  const [showPov, setShowPov] = useState(true);
  const [retryNonce, setRetryNonce] = useState(0);
  const targetExplodedRef = useRef(0);

  useEffect(() => {
    onSelectPartRef.current = onSelectPart;
    showPartPinsRef.current = showPartPins;
    stageInfoRef.current = stageInfo;
    selectedPartRef.current = selectedPartId;
    targetExplodedRef.current = exploded ? 1 : 0;
  }, [onSelectPart, showPartPins, stageInfo, selectedPartId, exploded]);

  const sceneRef = useRef<{
    renderer: THREE.WebGLRenderer;
    scene: THREE.Scene;
    camera: THREE.PerspectiveCamera;
    controls: OrbitControls;
    handles: BlackettSceneHandles;
    desiredPos: THREE.Vector3;
    desiredTarget: THREE.Vector3;
    desiredFov: number;
    transitioning: boolean;
    currentExploded: number;
  } | null>(null);

  const [resolvedPins, setResolvedPins] = useState<readonly ProjectedPin[]>([]);
  const probedWebGL = useSyncExternalStore(NOOP_SUB, () => detectWebGLSupportV3(), SERVER_SNAP);
  const [webglError, setWebglError] = useState(false);

  const canUseWebGL = probedWebGL && !webglError;
  const wants3DPane = viewMode === "3d" || viewMode === "split";
  const shouldMountWebGL = canUseWebGL && wants3DPane && !isHiddenAncestor;

  useEffect(() => {
    progressRef.current = progress;
    activeRunRef.current = activeRun;
    sceneRef.current?.handles.updateTracks(activeRun, progress);
  }, [activeRun, progress]);

  useEffect(() => {
    sceneRef.current?.handles.setHighlightPart(selectedPartId);
  }, [selectedPartId]);

  useEffect(() => {
    sceneRef.current?.handles.setCutaway(cutaway);
  }, [cutaway]);

  const triggerSmoothCameraGlide = useCallback((mode: BlackettCameraMode) => {
    const inst = sceneRef.current;
    if (!inst) return;
    const spec = BLACKETT_CAMERA_TARGETS[mode];
    inst.desiredPos.set(...spec.pos);
    inst.desiredTarget.set(...spec.target);
    inst.desiredFov = spec.fov;
    inst.transitioning = true;
  }, []);

  useEffect(() => {
    triggerSmoothCameraGlide(cameraMode);
  }, [cameraMode, triggerSmoothCameraGlide]);

  const handleRetryWebGL = useCallback(() => {
    detectWebGLSupportV3(true);
    setWebglError(false);
    setRetryNonce((n) => n + 1);
  }, []);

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
      queueMicrotask(() => setWebglError(true));
      return;
    }

    const width = Math.max(300, host.clientWidth || 720);
    const height = Math.max(320, host.clientHeight || 425);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    host.innerHTML = "";
    host.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x060b16);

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
      // Fallback cleanly if PMREM unavailable
    }

    const initCam = BLACKETT_CAMERA_TARGETS[cameraMode];
    const camera = new THREE.PerspectiveCamera(initCam.fov, width / height, 0.1, 80);
    camera.position.set(...initCam.pos);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.minDistance = 2.0;
    controls.maxDistance = 15.0;
    controls.maxPolarAngle = Math.PI * 0.495;
    controls.target.set(...initCam.target);
    controls.update();

    scene.add(new THREE.HemisphereLight(0xe2e8f0, 0x0f172a, 0.88));
    const keyLight = new THREE.DirectionalLight(0xffffff, 1.38);
    keyLight.position.set(4.5, 7.8, 5.5);
    scene.add(keyLight);
    const slitLampPoint = new THREE.PointLight(0x7dd3fc, 1.22, 9.5);
    slitLampPoint.position.set(0, 0.62, -2.05);
    scene.add(slitLampPoint);

    const handles = buildBlackettApparatus(BLACKETT_COMPONENTS);
    const initExp = targetExplodedRef.current;
    handles.setExploded(initExp);
    handles.updateTracks(activeRunRef.current, progressRef.current);
    handles.setHighlightPart(selectedPartRef.current);
    handles.setCutaway(cutaway);
    scene.add(handles.root);

    if (typeof window !== "undefined") {
      const prev = window.__V3_GPU_MEMORY__ ?? {
        activeContexts: 0,
        lastDisposedGeometries: 0,
        lastDisposedTextures: 0,
        liveGeometries: 0,
        liveTextures: 0,
      };
      window.__V3_GPU_MEMORY__ = { ...prev, activeContexts: prev.activeContexts + 1 };
    }

    const desiredPos = new THREE.Vector3(...initCam.pos);
    const desiredTarget = new THREE.Vector3(...initCam.target);
    const instObj = {
      renderer,
      scene,
      camera,
      controls,
      handles,
      desiredPos,
      desiredTarget,
      desiredFov: initCam.fov,
      transitioning: false,
      currentExploded: initExp,
    };
    sceneRef.current = instObj;

    const onControlStart = () => {
      instObj.transitioning = false;
    };
    controls.addEventListener("start", onControlStart);

    const yDataset = buildBlackettTrackDataset("y_fork");
    const raycaster = new THREE.Raycaster();
    const pointerNdc = new THREE.Vector2();
    let downPos: { x: number; y: number } | null = null;

    const onPointerDown = (ev: PointerEvent) => {
      downPos = { x: ev.clientX, y: ev.clientY };
    };
    const onPointerUp = (ev: PointerEvent) => {
      if (!downPos) return;
      const moved = Math.hypot(ev.clientX - downPos.x, ev.clientY - downPos.y);
      downPos = null;
      if (moved > 6) return;

      const rect = renderer.domElement.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      pointerNdc.x = ((ev.clientX - rect.left) / rect.width) * 2 - 1;
      pointerNdc.y = -((ev.clientY - rect.top) / rect.height) * 2 + 1;

      raycaster.setFromCamera(pointerNdc, camera);
      const hits = raycaster.intersectObjects(handles.root.children, true);
      const orderedIds: string[] = [];
      for (const h of hits) {
        const pid = h.object.userData?.partId;
        if (typeof pid === "string" && !orderedIds.includes(pid)) {
          orderedIds.push(pid);
        }
      }
      const chosen = resolveBlackettRaycastPart(orderedIds);
      if (chosen) onSelectPartRef.current(chosen);
    };

    renderer.domElement.addEventListener("pointerdown", onPointerDown);
    renderer.domElement.addEventListener("pointerup", onPointerUp);

    const onContextLost = (ev: Event) => {
      ev.preventDefault();
      setWebglError(true);
    };
    renderer.domElement.addEventListener("webglcontextlost", onContextLost, false);

    const ro = new ResizeObserver(() => {
      const w = Math.max(280, host.clientWidth);
      const h = Math.max(300, host.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    });
    ro.observe(host);

    const tmpVec = new THREE.Vector3();
    let lastPinSync = 0;
    let lastMs = performance.now();

    const projectWorld = (wx: number, wy: number, wz: number, id: string, active: boolean): ProjectedPin => {
      tmpVec.set(wx, wy, wz).project(camera);
      const inFront = tmpVec.z >= -1 && tmpVec.z <= 1;
      const xPct = (tmpVec.x * 0.5 + 0.5) * 100;
      const yPct = (-tmpVec.y * 0.5 + 0.5) * 100;
      return {
        id,
        xPct,
        yPct,
        visible: active && inFront && xPct >= 4 && xPct <= 96 && yPct >= 6 && yPct <= 94,
      };
    };

    let frameId = 0;
    const animate = (nowMs: number) => {
      frameId = requestAnimationFrame(animate);
      const rawDt = Math.max(0, (nowMs - lastMs) / 1000);
      lastMs = nowMs;
      const dt = Math.min(rawDt, 0.033);

      if (instObj.transitioning) {
        const alpha = 1 - Math.exp(-8.0 * Math.max(dt, 0.008));
        camera.position.lerp(instObj.desiredPos, alpha);
        controls.target.lerp(instObj.desiredTarget, alpha);
        if (Math.abs(camera.fov - instObj.desiredFov) > 0.04) {
          camera.fov = THREE.MathUtils.lerp(camera.fov, instObj.desiredFov, alpha);
          camera.updateProjectionMatrix();
        }
        if (
          camera.position.distanceToSquared(instObj.desiredPos) < 0.0004 &&
          controls.target.distanceToSquared(instObj.desiredTarget) < 0.0004
        ) {
          camera.position.copy(instObj.desiredPos);
          controls.target.copy(instObj.desiredTarget);
          instObj.transitioning = false;
        }
      }

      const targetExp = targetExplodedRef.current;
      if (Math.abs(targetExp - instObj.currentExploded) > 0.002) {
        instObj.currentExploded +=
          (targetExp - instObj.currentExploded) * Math.min(1, Math.max(dt, 0.012) * 7.5);
        if (Math.abs(targetExp - instObj.currentExploded) <= 0.003) {
          instObj.currentExploded = targetExp;
        }
        handles.setExploded(instObj.currentExploded);
        handles.setHighlightPart(selectedPartRef.current);
      }

      controls.update();
      renderer.render(scene, camera);

      if (typeof window !== "undefined" && window.__V3_GPU_MEMORY__) {
        window.__V3_GPU_MEMORY__.liveGeometries = renderer.info.memory.geometries;
        window.__V3_GPU_MEMORY__.liveTextures = renderer.info.memory.textures;
      }

      if (nowMs - lastPinSync > 85) {
        lastPinSync = nowMs;
        const expAmt = instObj.currentExploded;
        const combined: ProjectedPin[] = [];
        for (const guide of BLACKETT_PART_GUIDES) {
          const built = handles.components.get(guide.partId);
          if (!built) continue;
          const a = built.labelAnchorLocal;
          const off = built.component.explodedOffset ?? [0, 0, 0];
          combined.push(
            projectWorld(
              a.x + off[0] * expAmt,
              a.y + off[1] * expAmt,
              a.z + off[2] * expAmt,
              `part:${guide.partId}`,
              showPartPinsRef.current,
            ),
          );
        }

        const trackOffY = 0.36 * expAmt;
        const anc = yDataset.anchors;
        const vis = stageInfoRef.current.visibleLabels;
        const isYFork = activeRunRef.current === "y_fork";
        combined.push(projectWorld(anc.incidentMid.x, anc.incidentMid.y + trackOffY, anc.incidentMid.z, "seg:1", isYFork && vis.show1));
        combined.push(projectWorld(anc.vertex.x, anc.vertex.y + trackOffY, anc.vertex.z, "seg:2", isYFork && vis.show2));
        combined.push(projectWorld(anc.thinBranchTip.x, anc.thinBranchTip.y + trackOffY, anc.thinBranchTip.z, "seg:3", isYFork && vis.show3));
        combined.push(projectWorld(anc.thickBranchTip.x, anc.thickBranchTip.y + trackOffY, anc.thickBranchTip.z, "seg:4", isYFork && vis.show4));

        setResolvedPins(decollideProjectedPins(combined));
      }
    };
    frameId = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(frameId);
      ro.disconnect();
      controls.removeEventListener("start", onControlStart);
      renderer.domElement.removeEventListener("pointerdown", onPointerDown);
      renderer.domElement.removeEventListener("pointerup", onPointerUp);
      renderer.domElement.removeEventListener("webglcontextlost", onContextLost);
      controls.dispose();
      handles.disposeExtra();
      scene.environment = null;
      envRT?.dispose();
      disposeObject3DDeep(scene);
      const afterGeos = renderer.info.memory.geometries;
      const afterTex = renderer.info.memory.textures;
      renderer.dispose();
      renderer.forceContextLoss();
      if (renderer.domElement.parentNode === host) {
        host.removeChild(renderer.domElement);
      }
      sceneRef.current = null;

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
  }, [shouldMountWebGL, viewMode, retryNonce]);

  const diagramElement = (
    <BlackettFallbackDiagram
      cameraMode={cameraMode}
      cutaway={cutaway}
      selectedPartId={selectedPartId}
      onSelectPart={onSelectPart}
      activeRun={activeRun}
      progress={progress}
      identitiesUnlocked={identitiesUnlocked}
    />
  );

  return (
    <div style={{ display: "grid", gap: "8px", padding: "10px 12px 0", background: "#060b16" }}>
      <DualModalityModeBar
        apparatusId="blackett"
        viewMode={viewMode}
        onViewModeChange={setViewMode}
        webglAvailable={canUseWebGL}
        onRetryWebGL={handleRetryWebGL}
      />

      <div
        data-blackett-stage
        data-apparatus-v3="blackett"
        data-view-modality={viewMode}
        data-blackett-render-mode={!canUseWebGL ? "fallback" : isHiddenAncestor ? "webgl-released" : "webgl-active"}
        style={{ position: "relative", background: "#060b16", border: "1px solid #1e293b", borderRadius: "10px", overflow: "hidden" }}
      >
        <BlackettStageToolbar
          cameraMode={cameraMode}
          onCameraModeChange={onCameraModeChange}
          cutaway={cutaway}
          onCutawayChange={onCutawayChange}
          exploded={exploded}
          onExplodedChange={setExploded}
          showPov={showPov}
          onTogglePov={() => setShowPov((v) => !v)}
          canUseWebGL={canUseWebGL && wants3DPane}
          onResetCamera={() => triggerSmoothCameraGlide(cameraMode)}
        />

        {viewMode === "2d" || !canUseWebGL ? (
          <div data-testid={!canUseWebGL ? "blackett-webgl-fallback" : undefined}>
            <Schematic2DPaneWrapper apparatusId="blackett" title={STAGE_TITLE}>
              {diagramElement}
            </Schematic2DPaneWrapper>
          </div>
        ) : viewMode === "split" ? (
          <div
            data-testid="v3-split-grid-blackett"
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 460px), 1fr))",
              gap: "10px",
              padding: "10px",
              background: "#060c18",
              alignItems: "stretch",
            }}
          >
            <div style={{ position: "relative", minHeight: "425px", background: "#060b16", border: "1px solid #1e293b", borderRadius: "10px", overflow: "hidden" }}>
              <div ref={canvasHostRef} data-blackett-canvas data-testid="v3-webgl-canvas-blackett" style={{ width: "100%", height: "425px", touchAction: "pan-y", cursor: "grab" }} />
              <BlackettProjectedLabels resolvedPins={resolvedPins} selectedPartId={selectedPartId} onSelectPart={onSelectPart} identitiesUnlocked={identitiesUnlocked} />
            </div>

            <Schematic2DPaneWrapper apparatusId="blackett" title={STAGE_TITLE} compact>
              {diagramElement}
            </Schematic2DPaneWrapper>
          </div>
        ) : (
          <div style={{ position: "relative", minHeight: "425px" }}>
            <div ref={canvasHostRef} data-blackett-canvas data-testid="v3-webgl-canvas-blackett" style={{ width: "100%", height: "425px", touchAction: "pan-y", cursor: "grab" }} />
            <BlackettProjectedLabels resolvedPins={resolvedPins} selectedPartId={selectedPartId} onSelectPart={onSelectPart} identitiesUnlocked={identitiesUnlocked} />
            {showPov && <BlackettStereoPovOverlay activeRun={activeRun} progress={progress} identitiesUnlocked={identitiesUnlocked} />}
          </div>
        )}

        <div
          style={{
            padding: "7px 12px",
            background: "rgba(2, 6, 23, 0.92)",
            borderTop: "1px solid #1e293b",
            display: "flex",
            flexWrap: "wrap",
            justifyContent: "space-between",
            alignItems: "center",
            gap: "8px",
            fontSize: "12px",
            color: "#cbd5e1",
          }}
        >
          <span data-testid="blackett-stage-badge" style={{ color: "#7dd3fc", fontWeight: 700 }}>
            {stageInfo.stepBadge}
          </span>
          <span>Kéo để xoay 360° · Cuộn để thu phóng · Chạm linh kiện để xem vật liệu &amp; chức năng</span>
        </div>
      </div>
    </div>
  );
}
