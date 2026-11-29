"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { disposeObject3DDeep } from "../../core/hardware-primitives";
import { detectWebGLSupportV3 } from "../../core/webgl-stage";
import {
  buildBlackettTrackDataset,
  type BlackettRunMode,
  type BlackettStageInfo,
} from "../../physics/blackett-engine";
import { BlackettFallbackDiagram } from "./BlackettFallbackDiagram";
import { BlackettProjectedLabels, BlackettStageToolbar } from "./BlackettStageOverlays";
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

  useEffect(() => {
    onSelectPartRef.current = onSelectPart;
    showPartPinsRef.current = showPartPins;
    stageInfoRef.current = stageInfo;
  }, [onSelectPart, showPartPins, stageInfo]);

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
  } | null>(null);

  const [resolvedPins, setResolvedPins] = useState<readonly ProjectedPin[]>([]);
  const probedWebGL = useSyncExternalStore(NOOP_SUB, detectWebGLSupportV3, SERVER_SNAP);
  const [webglError, setWebglError] = useState(false);

  const canUseWebGL = probedWebGL && !webglError;
  const shouldMountWebGL = canUseWebGL && !isHiddenAncestor;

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
    const height = Math.max(320, host.clientHeight || 420);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    host.innerHTML = "";
    host.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x060b16);

    const initCam = BLACKETT_CAMERA_TARGETS[cameraMode];
    const camera = new THREE.PerspectiveCamera(initCam.fov, width / height, 0.1, 80);
    camera.position.set(...initCam.pos);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.minDistance = 2.2;
    controls.maxDistance = 12.5;
    controls.maxPolarAngle = Math.PI * 0.495;
    controls.target.set(...initCam.target);
    controls.update();

    scene.add(new THREE.HemisphereLight(0xe2e8f0, 0x0f172a, 0.95));
    const keyLight = new THREE.DirectionalLight(0xffffff, 1.45);
    keyLight.position.set(4.5, 7.5, 5.5);
    scene.add(keyLight);
    const slitLampPoint = new THREE.PointLight(0x7dd3fc, 1.25, 9.5);
    slitLampPoint.position.set(0, 0.62, -2.05);
    scene.add(slitLampPoint);

    const handles = buildBlackettApparatus(BLACKETT_COMPONENTS);
    handles.updateTracks(activeRunRef.current, progressRef.current);
    handles.setHighlightPart(selectedPartId);
    handles.setCutaway(cutaway);
    scene.add(handles.root);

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

      controls.update();
      renderer.render(scene, camera);

      if (nowMs - lastPinSync > 85) {
        lastPinSync = nowMs;
        const combined: ProjectedPin[] = [];
        for (const guide of BLACKETT_PART_GUIDES) {
          const built = handles.components.get(guide.partId);
          if (!built) continue;
          const a = built.labelAnchorLocal;
          combined.push(projectWorld(a.x, a.y, a.z, `part:${guide.partId}`, showPartPinsRef.current));
        }

        const anc = yDataset.anchors;
        const vis = stageInfoRef.current.visibleLabels;
        const isYFork = activeRunRef.current === "y_fork";
        combined.push(projectWorld(anc.incidentMid.x, anc.incidentMid.y, anc.incidentMid.z, "seg:1", isYFork && vis.show1));
        combined.push(projectWorld(anc.vertex.x, anc.vertex.y, anc.vertex.z, "seg:2", isYFork && vis.show2));
        combined.push(projectWorld(anc.thinBranchTip.x, anc.thinBranchTip.y, anc.thinBranchTip.z, "seg:3", isYFork && vis.show3));
        combined.push(projectWorld(anc.thickBranchTip.x, anc.thickBranchTip.y, anc.thickBranchTip.z, "seg:4", isYFork && vis.show4));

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
      disposeObject3DDeep(scene);
      renderer.dispose();
      renderer.forceContextLoss();
      if (renderer.domElement.parentNode === host) {
        host.removeChild(renderer.domElement);
      }
      sceneRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [shouldMountWebGL]);

  return (
    <div
      data-blackett-stage
      data-blackett-render-mode={
        !canUseWebGL ? "fallback" : isHiddenAncestor ? "webgl-released" : "webgl-active"
      }
      style={{
        position: "relative",
        background: "#060b16",
        minHeight: "395px",
      }}
    >
      <BlackettStageToolbar
        cameraMode={cameraMode}
        onCameraModeChange={onCameraModeChange}
        cutaway={cutaway}
        onCutawayChange={onCutawayChange}
        canUseWebGL={canUseWebGL}
        onResetCamera={() => triggerSmoothCameraGlide(cameraMode)}
      />

      {!canUseWebGL ? (
        <div data-testid="blackett-webgl-fallback" style={{ paddingTop: "52px" }}>
          <div
            role="status"
            style={{
              margin: "0 12px 8px",
              padding: "8px 12px",
              borderRadius: "7px",
              background: "rgba(30, 41, 59, 0.95)",
              border: "1px solid #38bdf8",
              color: "#e0f2fe",
              fontSize: "12.5px",
            }}
          >
            Trình duyệt hiện tại chưa bật WebGL 3D — đang hiển thị <strong>Sơ đồ quan sát dự phòng</strong> dùng chung 100% trạng thái góc nhìn, mặt cắt pít-tông, bộ phận và hai lượt chạy.
          </div>
          <BlackettFallbackDiagram
            cameraMode={cameraMode}
            cutaway={cutaway}
            selectedPartId={selectedPartId}
            onSelectPart={onSelectPart}
            activeRun={activeRun}
            progress={progress}
            identitiesUnlocked={identitiesUnlocked}
          />
        </div>
      ) : (
        <>
          <div
            ref={canvasHostRef}
            data-blackett-canvas
            style={{
              width: "100%",
              height: "415px",
              touchAction: "pan-y",
              cursor: "grab",
            }}
          />

          <BlackettProjectedLabels
            resolvedPins={resolvedPins}
            selectedPartId={selectedPartId}
            onSelectPart={onSelectPart}
            identitiesUnlocked={identitiesUnlocked}
          />
        </>
      )}

      {/* Bottom HUD */}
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
        <span>Kéo để xoay 360° · Cuộn/chụm 2 ngón để thu phóng · Chạm bộ phận để xem chức năng</span>
      </div>
    </div>
  );
}
