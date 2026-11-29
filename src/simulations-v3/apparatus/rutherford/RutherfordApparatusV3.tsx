"use client";

/**
 * RutherfordApparatusV3 — Thiết bị 3D & Bàn khảo sát thí nghiệm tán xạ hạt alpha (SGK Hình 21.2, tr. 91–92)
 * Tích hợp cả chế độ Tia đơn khảo sát chậm (b, E -> θ) và Chùm tia thực nghiệm liên tục (THREE.InstancedMesh).
 */

import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import {
  getRutherfordV3RawSnapshot,
  RutherfordInquiryTask,
  subscribeRutherfordV3Storage,
  writeRutherfordV3State,
  type InquiryRun,
  type LockedPhase1PredictionInfo,
} from "@/components/learning/RutherfordInquiryTask";
import type { HistogramBin } from "../../core/types";
import {
  createRutherfordRun,
  generateRutherfordDistribution,
  rutherfordTrail,
  type RutherfordSettings,
} from "../../physics/rutherford-engine";
import type { ContinuousBeamStats } from "./geometry";
import { evaluateRutherfordInquiry } from "./inquiry";
import {
  describeObserverPosition,
  INITIAL_RUTHERFORD_V3_STATE,
  parseRutherfordV3State,
  probeWebGLSupport,
  RUTHERFORD_COMPONENTS,
} from "./parts";
import {
  RutherfordBeamControls,
  RutherfordParameterAndReadoutSection,
} from "./RutherfordControlsAndReadouts";
import { RutherfordObserverPanel } from "./RutherfordObserverPanel";
import { RutherfordPartsInspector } from "./RutherfordPartsInspector";
import { RutherfordSceneStage } from "./RutherfordSceneStage";

const EMPTY_RAW = () => "";
const WEBGL_REPROBE_EVENT = "rutherford-v3-webgl-reprobe";
let cachedWebGLProbed: boolean | null = null;

function subscribeWebGLProbe(listener: () => void) {
  if (typeof window === "undefined") return () => {};
  window.addEventListener(WEBGL_REPROBE_EVENT, listener);
  return () => window.removeEventListener(WEBGL_REPROBE_EVENT, listener);
}

function getClientWebGLSnapshot(): "supported" | "unsupported" {
  if (cachedWebGLProbed === null) cachedWebGLProbed = probeWebGLSupport();
  return cachedWebGLProbed ? "supported" : "unsupported";
}

const getServerWebGLSnapshot = (): "ssr" => "ssr";

const EYEPIECE_FLASH_SPOTS: readonly [number, number, number][] = [
  [0, 0, 4.2], [-14, -8, 3.4], [16, 10, 3.6], [-8, 18, 3.0],
  [12, -16, 3.2], [-24, 6, 2.8], [22, -4, 2.9], [4, 26, 2.7],
  [-18, -24, 2.6], [28, 18, 2.5], [-30, -10, 2.6], [8, -30, 2.5],
  [-6, -12, 3.3], [19, 24, 2.4], [-26, 24, 2.4], [34, -14, 2.3],
];

export interface RutherfordApparatusV3Props {
  readonly onProgress?: (done: boolean) => void;
  readonly lockedPhase1Prediction?: LockedPhase1PredictionInfo | null;
  readonly onOpenPhase1?: () => void;
}

export function RutherfordApparatusV3({
  onProgress,
  lockedPhase1Prediction,
  onOpenPhase1,
}: RutherfordApparatusV3Props) {
  const rootRef = useRef<HTMLDivElement>(null);

  const storedRaw = useSyncExternalStore(
    subscribeRutherfordV3Storage,
    getRutherfordV3RawSnapshot,
    EMPTY_RAW,
  );
  const persisted = useMemo(() => parseRutherfordV3State(storedRaw), [storedRaw]);
  const {
    cameraMode,
    selectedPartId,
    showScintillation,
    showBeam,
    observerAngleDeg,
    countPos1 = null,
    countPos2 = null,
    countTrialSeed = 1,
  } = persisted;

  const settings = useMemo<RutherfordSettings>(
    () => ({ impactFm: persisted.impactFm, energyMeV: persisted.energyMeV }),
    [persisted.impactFm, persisted.energyMeV],
  );

  const [beamMode, setBeamMode] = useState<"single" | "continuous">("single");
  const [continuousRunning, setContinuousRunning] = useState(true);
  const [continuousStats, setContinuousStats] = useState<ContinuousBeamStats>({
    totalHits: 0,
    pos1Hits: 0,
    wideHits: 0,
    pos2Hits: 0,
  });
  const [resetBeamSignal, setResetBeamSignal] = useState(0);
  const [cutawayShell, setCutawayShell] = useState(cameraMode === "cutaway");

  const [isRunning, setIsRunning] = useState(false);
  const [elapsedZs, setElapsedZs] = useState<number | "completed">("completed");
  const elapsedZsRef = useRef<number | "completed">("completed");
  useEffect(() => {
    elapsedZsRef.current = elapsedZs;
  }, [elapsedZs]);

  const [show3DPins, setShow3DPins] = useState(true);
  const [eyepiecePaused, setEyepiecePaused] = useState(false);
  const [flashBeat, setFlashBeat] = useState(0);
  const [histogram] = useState<HistogramBin[]>(() => generateRutherfordDistribution(1000, 10, 42));

  useEffect(() => {
    if (!showScintillation || eyepiecePaused) return;
    if (
      typeof window !== "undefined" &&
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      return;
    }
    const id = window.setInterval(() => setFlashBeat((b) => (b + 1) % 24), 680);
    return () => window.clearInterval(id);
  }, [showScintillation, eyepiecePaused]);

  const run = useMemo(() => {
    try {
      return createRutherfordRun(settings);
    } catch {
      return null;
    }
  }, [settings]);

  const effectiveElapsedZs = useMemo(() => {
    if (!run) return 0;
    return elapsedZs === "completed" ? run.durationZs : Math.min(elapsedZs, run.durationZs);
  }, [elapsedZs, run]);

  const hasReachedScreen = Boolean(
    run && (elapsedZs === "completed" || effectiveElapsedZs >= run.durationZs * 0.96),
  );

  const trail = useMemo(() => (run ? rutherfordTrail(run, run.durationZs, 96) : null), [run]);
  const visibleTrailSamples = useMemo(() => {
    if (!trail || !run) return [];
    const ratio =
      elapsedZs === "completed"
        ? 1
        : run.durationZs > 0
          ? Math.min(1, effectiveElapsedZs / run.durationZs)
          : 1;
    return trail.slice(0, Math.max(2, Math.floor(ratio * trail.length)));
  }, [trail, run, elapsedZs, effectiveElapsedZs]);

  const selectedComponent = useMemo(
    () => (selectedPartId ? RUTHERFORD_COMPONENTS.find((c) => c.id === selectedPartId) ?? null : null),
    [selectedPartId],
  );

  const activeCorePartId = useMemo(() => {
    if (!selectedPartId) return null;
    if (selectedPartId === "source-housing" || selectedPartId === "collimator") return "alpha-source";
    if (selectedPartId === "foil-holder") return "gold-foil";
    if (selectedPartId === "chamber-window") return "vacuum-chamber";
    if (selectedPartId === "angular-scale") return "rotating-microscope";
    return selectedPartId;
  }, [selectedPartId]);

  const observerSummary = useMemo(() => describeObserverPosition(observerAngleDeg), [observerAngleDeg]);
  const currentInquiryRun = useMemo<InquiryRun | null>(
    () => (run ? { b: settings.impactFm, e: settings.energyMeV, theta: run.scatteringAngleDeg } : null),
    [run, settings],
  );

  const inquiryEvaluation = useMemo(
    () =>
      evaluateRutherfordInquiry({
        prediction: persisted.prediction,
        run1: persisted.run1,
        run2: persisted.run2,
        lastCapturedSlot: persisted.lastCapturedSlot,
        conclusion: persisted.conclusion,
        explanationSubmitted: persisted.explanationSubmitted,
      }),
    [
      persisted.prediction,
      persisted.run1,
      persisted.run2,
      persisted.lastCapturedSlot,
      persisted.conclusion,
      persisted.explanationSubmitted,
    ],
  );

  const hadCompleteRef = useRef(inquiryEvaluation.isComplete);
  useEffect(() => {
    if (inquiryEvaluation.isComplete || hadCompleteRef.current) {
      onProgress?.(inquiryEvaluation.isComplete);
    }
    hadCompleteRef.current = inquiryEvaluation.isComplete;
  }, [inquiryEvaluation.isComplete, onProgress]);

  const webglSupportSnapshot = useSyncExternalStore(
    subscribeWebGLProbe,
    getClientWebGLSnapshot,
    getServerWebGLSnapshot,
  );
  const [webglRuntimeError, setWebglRuntimeError] = useState(false);
  const [retryNonce, setRetryNonce] = useState(0);
  const [isHostVisible, setIsHostVisible] = useState(true);

  const isWebGLActive = webglSupportSnapshot === "supported" && !webglRuntimeError;
  const isFallbackActive = webglSupportSnapshot === "unsupported" || webglRuntimeError;

  useEffect(() => {
    const root = rootRef.current;
    if (!root || typeof MutationObserver === "undefined") return;
    const checkVisibility = () => {
      const el = rootRef.current;
      if (!el) return;
      setIsHostVisible(el.closest("[hidden]") === null);
    };
    const rafId = requestAnimationFrame(checkVisibility);
    const observer = new MutationObserver(checkVisibility);
    let ancestor: HTMLElement | null = root.parentElement;
    while (ancestor) {
      observer.observe(ancestor, { attributes: true, attributeFilter: ["hidden", "style", "class"] });
      ancestor = ancestor.parentElement;
    }
    return () => {
      cancelAnimationFrame(rafId);
      observer.disconnect();
    };
  }, []);

  useEffect(() => {
    if (!isRunning || !run) return;
    const startTime = performance.now();
    const rawStart = elapsedZsRef.current;
    const startZs = rawStart === "completed" || rawStart >= run.durationZs ? 0 : rawStart;
    const totalMs = 950 * Math.max(0.05, 1 - startZs / run.durationZs);
    let frameId = 0;

    const tick = (now: number) => {
      const progress = Math.min(1, Math.max(0, (now - startTime) / totalMs));
      if (progress >= 1) {
        setElapsedZs("completed");
        setIsRunning(false);
        return;
      }
      setElapsedZs(startZs + progress * (run.durationZs - startZs));
      frameId = requestAnimationFrame(tick);
    };
    frameId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frameId);
  }, [isRunning, run]);

  const handleRunPause = useCallback(() => {
    if (!run) return;
    if (isRunning) {
      setIsRunning(false);
      return;
    }
    if (elapsedZs === "completed" || effectiveElapsedZs >= run.durationZs) {
      elapsedZsRef.current = 0;
      setElapsedZs(0);
    }
    setIsRunning(true);
  }, [run, isRunning, elapsedZs, effectiveElapsedZs]);

  const handleReset = useCallback(() => {
    setElapsedZs("completed");
    setIsRunning(false);
    setBeamMode("single");
    setContinuousRunning(true);
    setCutawayShell(false);
    setContinuousStats({ totalHits: 0, pos1Hits: 0, wideHits: 0, pos2Hits: 0 });
    setResetBeamSignal((s) => s + 1);
    writeRutherfordV3State((prev) => ({
      ...prev,
      impactFm: INITIAL_RUTHERFORD_V3_STATE.impactFm,
      energyMeV: INITIAL_RUTHERFORD_V3_STATE.energyMeV,
      cameraMode: INITIAL_RUTHERFORD_V3_STATE.cameraMode,
      selectedPartId: null,
      showScintillation: true,
      showBeam: true,
      observerAngleDeg: 0,
    }));
  }, []);

  const handleRuntimeErr = useCallback(() => setWebglRuntimeError(true), []);

  const isHitInsideMicroscopeWindow = Boolean(
    run && hasReachedScreen && Math.abs(Math.abs(run.detectorAngleDeg) - observerAngleDeg) <= 12,
  );

  const renderModeAttr = isFallbackActive
    ? "fallback-2d"
    : isWebGLActive
      ? isHostVisible
        ? "webgl-active"
        : "webgl-released"
      : "initializing";

  return (
    <div
      ref={rootRef}
      data-rutherford-render-mode={renderModeAttr}
      style={{ display: "grid", gap: "16px", minWidth: 0 }}
    >
      <RutherfordPartsInspector
        activeCorePartId={activeCorePartId}
        selectedComponent={selectedComponent}
        show3DPins={show3DPins}
        onToggleShow3DPins={setShow3DPins}
        onSelectPart={(partId) => writeRutherfordV3State((prev) => ({ ...prev, selectedPartId: partId }))}
      />

      <RutherfordSceneStage
        isWebGLActive={isWebGLActive}
        isFallbackActive={isFallbackActive}
        isHostVisible={isHostVisible}
        retryNonce={retryNonce}
        cameraMode={cameraMode}
        cutawayShell={cutawayShell}
        beamMode={beamMode}
        continuousRunning={continuousRunning}
        resetBeamSignal={resetBeamSignal}
        energyMeV={settings.energyMeV}
        impactFm={settings.impactFm}
        histogram={histogram}
        selectedPartId={selectedPartId}
        activeCorePartId={activeCorePartId}
        observerAngleDeg={observerAngleDeg}
        observerSummary={observerSummary}
        show3DPins={show3DPins}
        showScintillation={showScintillation}
        showBeam={showBeam}
        hasReachedScreen={hasReachedScreen}
        isHitInsideMicroscopeWindow={isHitInsideMicroscopeWindow}
        run={run}
        visibleTrailSamples={visibleTrailSamples}
        eyepieceFlashSpots={EYEPIECE_FLASH_SPOTS}
        flashBeat={flashBeat}
        eyepiecePaused={eyepiecePaused}
        onSelectPart={(partId) => writeRutherfordV3State((prev) => ({ ...prev, selectedPartId: partId }))}
        onCameraModeChange={(mode) => writeRutherfordV3State((prev) => ({ ...prev, cameraMode: mode }))}
        onCutawayShellChange={setCutawayShell}
        onObserverAngleChange={(deg) => writeRutherfordV3State((prev) => ({ ...prev, observerAngleDeg: deg }))}
        onContinuousStats={setContinuousStats}
        onWebglRuntimeError={handleRuntimeErr}
        onRetryWebGL={() => {
          cachedWebGLProbed = probeWebGLSupport();
          setWebglRuntimeError(false);
          setRetryNonce((n) => n + 1);
          if (typeof window !== "undefined") window.dispatchEvent(new Event(WEBGL_REPROBE_EVENT));
        }}
      />

      <RutherfordBeamControls
        beamMode={beamMode}
        isRunning={isRunning}
        continuousRunning={continuousRunning}
        continuousStats={continuousStats}
        elapsedZs={elapsedZs}
        effectiveElapsedZs={effectiveElapsedZs}
        hasReachedScreen={hasReachedScreen}
        run={run}
        showScintillation={showScintillation}
        showBeam={showBeam}
        onBeamModeChange={(mode) => {
          setBeamMode(mode);
          if (mode === "continuous") setContinuousRunning(true);
        }}
        onRunPause={handleRunPause}
        onToggleContinuousRunning={() => setContinuousRunning((v) => !v)}
        onReset={handleReset}
        onToggleScintillation={(checked) => writeRutherfordV3State((prev) => ({ ...prev, showScintillation: checked }))}
        onToggleBeam={(checked) => writeRutherfordV3State((prev) => ({ ...prev, showBeam: checked }))}
      />

      <RutherfordObserverPanel
        observerAngleDeg={observerAngleDeg}
        observerSummary={observerSummary}
        cameraMode={cameraMode}
        showBeam={showBeam}
        showScintillation={showScintillation}
        hasReachedScreen={hasReachedScreen}
        isHitInsideMicroscopeWindow={isHitInsideMicroscopeWindow}
        run={run}
        eyepieceFlashSpots={EYEPIECE_FLASH_SPOTS}
        flashBeat={flashBeat}
        eyepiecePaused={eyepiecePaused}
        countPos1={countPos1}
        countPos2={countPos2}
        countTrialSeed={countTrialSeed}
        onObserverAngleChange={(deg) => writeRutherfordV3State((prev) => ({ ...prev, observerAngleDeg: deg }))}
        onToggleInstrumentCamera={() =>
          writeRutherfordV3State((prev) => ({
            ...prev,
            cameraMode: prev.cameraMode === "instrument" ? "orbit" : "instrument",
          }))
        }
        onToggleEyepiecePaused={() => setEyepiecePaused((p) => !p)}
        onUpdateEqualTimeCounts={(patch) => writeRutherfordV3State((prev) => ({ ...prev, ...patch }))}
      />

      <RutherfordParameterAndReadoutSection
        settings={settings}
        run={run}
        histogram={histogram}
        onImpactChange={(b) => {
          setBeamMode("single");
          setElapsedZs(0);
          setIsRunning(false);
          writeRutherfordV3State((prev) => ({ ...prev, impactFm: b }));
        }}
        onEnergyChange={(e) => {
          setElapsedZs(0);
          setIsRunning(false);
          writeRutherfordV3State((prev) => ({ ...prev, energyMeV: e }));
        }}
      />

      <RutherfordInquiryTask
        current={currentInquiryRun}
        hasObservedCurrentRun={hasReachedScreen || beamMode === "continuous"}
        lockedPhase1Prediction={lockedPhase1Prediction}
        onOpenPhase1={onOpenPhase1}
        onSyncEnergyToAnchor={(anchorE) => {
          setBeamMode("single");
          setElapsedZs(0);
          setIsRunning(false);
          writeRutherfordV3State((prev) => ({ ...prev, energyMeV: anchorE }));
        }}
        onCompleteChange={(done) => onProgress?.(done)}
      />
    </div>
  );
}

export default RutherfordApparatusV3;
