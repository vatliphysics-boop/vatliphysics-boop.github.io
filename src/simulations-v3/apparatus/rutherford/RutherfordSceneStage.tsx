"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";
import type { CameraMode } from "../../core/CameraPresets";
import { Schematic2DPaneWrapper } from "../../core/png-export";
import type { HistogramBin } from "../../core/types";
import { DualModalityModeBar, useSharedViewModality } from "../../core/view-mode-context";
import type { RutherfordRun, RutherfordSample } from "../../physics/rutherford-engine";
import {
  DETECTOR_RADIUS_UNITS,
  polarAngleToWorld,
  type ContinuousBeamStats,
} from "./geometry";
import type { ObserverPositionSummary } from "./parts";
import { RutherfordEyepieceOverlay } from "./RutherfordEyepieceOverlay";
import { RutherfordFallbackDiagram } from "./RutherfordFallbackDiagram";
import {
  RutherfordProjectedPins,
  RutherfordStageToolbarAndFooter,
} from "./RutherfordStagePinsAndToolbar";
import {
  EXPLODED_OFFSETS,
  mountRutherfordWebGL,
  syncRutherfordWebGLState,
  type PinAnchors,
  type RutherfordWebGLHandle,
} from "./scene-controller";

export interface RutherfordSceneStageProps {
  readonly isWebGLActive: boolean;
  readonly isFallbackActive: boolean;
  readonly isHostVisible: boolean;
  readonly retryNonce: number;
  readonly cameraMode: CameraMode;
  readonly cutawayShell: boolean;
  readonly beamMode: "single" | "continuous";
  readonly continuousRunning: boolean;
  readonly resetBeamSignal: number;
  readonly energyMeV: number;
  readonly impactFm: number;
  readonly histogram: readonly HistogramBin[];
  readonly selectedPartId: string | null;
  readonly activeCorePartId: string | null;
  readonly observerAngleDeg: number;
  readonly observerSummary: ObserverPositionSummary;
  readonly show3DPins: boolean;
  readonly showScintillation: boolean;
  readonly showBeam: boolean;
  readonly hasReachedScreen: boolean;
  readonly isHitInsideMicroscopeWindow: boolean;
  readonly run: RutherfordRun | null;
  readonly visibleTrailSamples: readonly RutherfordSample[];
  readonly eyepieceFlashSpots: readonly (readonly [number, number, number])[];
  readonly flashBeat: number;
  readonly eyepiecePaused: boolean;
  readonly onSelectPart: (partId: string | null) => void;
  readonly onCameraModeChange: (mode: CameraMode) => void;
  readonly onCutawayShellChange: (cutaway: boolean) => void;
  readonly onObserverAngleChange: (deg: number) => void;
  readonly onContinuousStats: (stats: ContinuousBeamStats) => void;
  readonly onWebglRuntimeError: () => void;
  readonly onRetryWebGL: () => void;
}

export function RutherfordSceneStage({
  isWebGLActive,
  isFallbackActive,
  isHostVisible,
  retryNonce,
  cameraMode,
  cutawayShell,
  beamMode,
  continuousRunning,
  resetBeamSignal,
  energyMeV,
  impactFm,
  histogram,
  selectedPartId,
  activeCorePartId,
  observerAngleDeg,
  observerSummary,
  show3DPins,
  showScintillation,
  showBeam,
  hasReachedScreen,
  isHitInsideMicroscopeWindow,
  run,
  visibleTrailSamples,
  eyepieceFlashSpots,
  flashBeat,
  eyepiecePaused,
  onSelectPart,
  onCameraModeChange,
  onCutawayShellChange,
  onObserverAngleChange,
  onContinuousStats,
  onWebglRuntimeError,
  onRetryWebGL,
}: RutherfordSceneStageProps) {
  const [viewMode, setViewMode] = useSharedViewModality("3d");
  const containerRef = useRef<HTMLDivElement>(null);
  const labelElsRef = useRef<Record<string, HTMLDivElement | HTMLButtonElement | null>>({});

  const wants3DPane = (viewMode === "3d" || viewMode === "split") && !isFallbackActive;
  const isSplitMode = viewMode === "split" && !isFallbackActive;

  const liveRefs = useRef({
    beamMode,
    continuousRunning,
    energyMeV,
    showScintillation,
    onSelectPart,
    onContinuousStats,
  });
  useEffect(() => {
    liveRefs.current = {
      beamMode,
      continuousRunning,
      energyMeV,
      showScintillation,
      onSelectPart,
      onContinuousStats,
    };
  }, [beamMode, continuousRunning, energyMeV, showScintillation, onSelectPart, onContinuousStats]);

  const anchorsRef = useRef<PinAnchors>({
    R: new THREE.Vector3(-6.6, 1.35, 0),
    D: new THREE.Vector3(0, 1.85, 0),
    S: polarAngleToWorld(54, DETECTOR_RADIUS_UNITS, 1.05),
    M: polarAngleToWorld(0, 11.5, 0.9),
    pos1: polarAngleToWorld(-9, DETECTOR_RADIUS_UNITS, 2.05),
    pos2: polarAngleToWorld(140, DETECTOR_RADIUS_UNITS + 0.3, 1.35),
    hitFlash: null,
    trajectory: null,
    angle: null,
  });

  const sceneRef = useRef<RutherfordWebGLHandle | null>(null);
  const syncSceneRef = useRef<(() => void) | null>(null);
  const prevCamSigRef = useRef("");

  useEffect(() => {
    sceneRef.current?.continuousBeam.reset(202621 + resetBeamSignal * 31);
  }, [resetBeamSignal]);

  const effectiveCutaway = cutawayShell || cameraMode === "cutaway";

  useEffect(() => {
    const isExploded = cameraMode === "exploded";
    anchorsRef.current.M = polarAngleToWorld(
      observerAngleDeg,
      11.55,
      0.85 + (isExploded ? EXPLODED_OFFSETS["rotating-microscope"][1] : 0),
    );
    anchorsRef.current.R = new THREE.Vector3(
      -6.6 + (isExploded ? EXPLODED_OFFSETS["alpha-source"][0] : 0),
      1.35 + (isExploded ? EXPLODED_OFFSETS["alpha-source"][1] : 0),
      0,
    );
    anchorsRef.current.D = new THREE.Vector3(
      0,
      1.85 + (isExploded ? EXPLODED_OFFSETS["gold-foil"][1] : 0),
      0,
    );
    anchorsRef.current.S = polarAngleToWorld(
      54,
      DETECTOR_RADIUS_UNITS,
      1.05 + (isExploded ? EXPLODED_OFFSETS["scintillation-screen"][1] : 0),
    );

    const syncNow = () => {
      if (!sceneRef.current) return;
      syncRutherfordWebGLState(sceneRef.current, anchorsRef.current, prevCamSigRef, {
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
      });
    };
    syncSceneRef.current = syncNow;
    syncNow();
  }, [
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
  ]);

  useEffect(() => {
    if (!isWebGLActive || !isHostVisible || !wants3DPane) return;
    const container = containerRef.current;
    if (!container) return;

    const mounted = mountRutherfordWebGL(
      container,
      anchorsRef,
      labelElsRef,
      liveRefs,
      (handle) => {
        sceneRef.current = handle;
        prevCamSigRef.current = "";
        syncSceneRef.current?.();
      },
      onWebglRuntimeError,
    );
    if (!mounted) return;

    return () => {
      mounted.cleanup();
      sceneRef.current = null;
    };
  }, [isWebGLActive, isHostVisible, wants3DPane, isSplitMode, retryNonce, onWebglRuntimeError]);

  const schematicNode = (
    <RutherfordFallbackDiagram
      cameraMode={cameraMode}
      cutawayShell={effectiveCutaway}
      beamMode={beamMode}
      activeCorePartId={activeCorePartId}
      observerAngleDeg={observerAngleDeg}
      observerSummary={observerSummary}
      show3DPins={show3DPins}
      showScintillation={showScintillation}
      showBeam={showBeam}
      hasReachedScreen={hasReachedScreen}
      isHitInsideMicroscopeWindow={isHitInsideMicroscopeWindow}
      scatteringAngleDeg={run ? run.scatteringAngleDeg : null}
      detectorAngleDeg={run ? run.detectorAngleDeg : null}
      impactFm={impactFm}
      energyMeV={energyMeV}
      closestApproachFm={run ? run.closestApproachFm : null}
      histogram={histogram}
      visibleTrailSamples={visibleTrailSamples}
      eyepieceFlashSpots={eyepieceFlashSpots}
      flashBeat={flashBeat}
      showFallbackNotice={isFallbackActive}
      onSelectPart={(id) => onSelectPart(selectedPartId === id ? null : id)}
      onRetryWebGL={onRetryWebGL}
    />
  );

  const webglPaneNode = (
    <div
      style={{
        position: "relative",
        minHeight: "490px",
        background: "#080f1e",
        borderRadius: isSplitMode ? "10px" : "0",
        border: isSplitMode ? "1px solid #1e293b" : "none",
        overflow: "hidden",
      }}
    >
      <div
        ref={containerRef}
        data-testid="v3-webgl-canvas-rutherford"
        style={{ width: "100%", height: "490px", display: "block", touchAction: "none" }}
        data-rutherford-canvas
      />

      {cameraMode === "instrument" && (
        <RutherfordEyepieceOverlay
          observerAngleDeg={observerAngleDeg}
          observerSummary={observerSummary}
          showScintillation={showScintillation}
          showBeam={showBeam}
          beamMode={beamMode}
          continuousRunning={continuousRunning}
          hasReachedScreen={hasReachedScreen}
          isHitInsideMicroscopeWindow={isHitInsideMicroscopeWindow}
          impactFm={impactFm}
          scatteringAngleDeg={run ? run.scatteringAngleDeg : null}
          detectorAngleDeg={run ? run.detectorAngleDeg : null}
          eyepiecePaused={eyepiecePaused}
          onSelectAngle={onObserverAngleChange}
        />
      )}

      <RutherfordProjectedPins
        labelElsRef={labelElsRef}
        show3DPins={show3DPins}
        showBeam={showBeam}
        showScintillation={showScintillation}
        beamMode={beamMode}
        cameraMode={cameraMode}
        activeCorePartId={activeCorePartId}
        selectedPartId={selectedPartId}
        observerAngleDeg={observerAngleDeg}
        hasReachedScreen={hasReachedScreen}
        scatteringAngleDeg={run ? run.scatteringAngleDeg : null}
        onSelectPart={onSelectPart}
      />

      <RutherfordStageToolbarAndFooter
        cameraMode={cameraMode}
        cutawayShell={cutawayShell}
        effectiveCutaway={effectiveCutaway}
        isFallbackActive={false}
        observerSummary={observerSummary}
        onCameraModeChange={onCameraModeChange}
        onCutawayShellChange={onCutawayShellChange}
      />
    </div>
  );

  return (
    <div style={{ display: "grid", gap: "10px", minWidth: 0 }}>
      <DualModalityModeBar
        apparatusId="rutherford"
        viewMode={viewMode}
        onViewModeChange={setViewMode}
        webglAvailable={isWebGLActive}
        onRetryWebGL={onRetryWebGL}
      />

      <div
        data-testid="rutherford-simulation-frame"
        data-apparatus-v3="rutherford"
        data-view-modality={viewMode}
        style={{
          position: "relative",
          borderRadius: "12px",
          overflow: "hidden",
          border: "1px solid #334155",
          background: "#080f1e",
        }}
      >
        {viewMode === "2d" || isFallbackActive ? (
          <Schematic2DPaneWrapper
            apparatusId="rutherford"
            title="Thí nghiệm tán xạ hạt α Rutherford (Hình 21.2 SGK & Quỹ đạo Coulomb)"
          >
            {schematicNode}
          </Schematic2DPaneWrapper>
        ) : isSplitMode ? (
          <div
            data-testid="v3-split-grid-rutherford"
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 470px), 1fr))",
              gap: "10px",
              padding: "10px",
              background: "#060c18",
              alignItems: "stretch",
            }}
          >
            {webglPaneNode}
            <Schematic2DPaneWrapper
              apparatusId="rutherford"
              title="Sơ đồ Nguyên lí 2D & Phân bố góc N(θ)"
              compact
            >
              {schematicNode}
            </Schematic2DPaneWrapper>
          </div>
        ) : (
          webglPaneNode
        )}
      </div>
    </div>
  );
}
