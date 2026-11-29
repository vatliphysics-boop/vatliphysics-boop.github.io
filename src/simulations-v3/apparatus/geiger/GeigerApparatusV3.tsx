"use client";

/**
 * GeigerApparatusV3 — Bộ đếm Geiger–Müller 3D tương tác (Hình 23.2 SGK Vật lí 12 KNTT, trang 105)
 * Clean modularized orchestrator (< 340 lines) with damped camera & explicit Mặt cắt ống GM toggle.
 */

import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { detectWebGLSupportV3 } from "../../core/webgl-stage";
import {
  countGeigerPulsesAtTime,
  GEIGER_GATE_DURATION_SEC,
  generateGeigerMeasurementWindow,
  getRecentPulseProgress,
} from "../../physics/geiger-engine";
import {
  GEIGER_CAMERA_PRESETS,
  GEIGER_SIGNAL_PATH_PARTS,
  getGeigerComponent,
  getGeigerRawSnapshot,
  INITIAL_GEIGER_V3_STATE,
  parseGeigerV3State,
  subscribeGeigerStorage,
  writeGeigerV3State,
} from "./parts";
import { useGeigerWebGLStage } from "./useGeigerWebGLStage";
import { GeigerFallbackDiagram } from "./GeigerFallbackDiagram";
import { GeigerReadoutAndTables, GeigerSignalPathBar } from "./GeigerReadoutAndTables";

export { writeGeigerV3State } from "./parts";

const EMPTY_RAW = () => "";
const NOOP_SUBSCRIBE = () => () => {};
const SERVER_WEBGL_SNAPSHOT = () => false;

export interface GeigerApparatusV3Props {
  /** Gọi khi học sinh đã đo và lưu được tối thiểu 2 lượt đo Geiger độc lập */
  readonly onProgress?: (done: boolean) => void;
}

export function GeigerApparatusV3({ onProgress }: GeigerApparatusV3Props) {
  const rootRef = useRef<HTMLDivElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const pinElsRef = useRef<Record<string, HTMLButtonElement | null>>({});

  const storedRaw = useSyncExternalStore(subscribeGeigerStorage, getGeigerRawSnapshot, EMPTY_RAW);
  const persisted = useMemo(
    () => (storedRaw ? parseGeigerV3State(storedRaw) : INITIAL_GEIGER_V3_STATE),
    [storedRaw],
  );

  const {
    cameraMode,
    selectedPartId,
    trialSeed,
    status: persistedStatus,
    durationSec,
    completedPulses,
    currentWindowSaved,
    savedRuns,
  } = persisted;

  const [measuringRun, setMeasuringRun] = useState<{
    active: boolean;
    seed: number;
    duration: number;
    elapsedSec: number;
  } | null>(null);

  const [cutaway, setCutaway] = useState(true);
  const [showPins, setShowPins] = useState(true);
  const [webglRuntimeError, setWebglRuntimeError] = useState(false);
  const [retryNonce, setRetryNonce] = useState(0);
  const [isHostVisible, setIsHostVisible] = useState(true);

  const browserSupportsWebGL = useSyncExternalStore(
    NOOP_SUBSCRIBE,
    detectWebGLSupportV3,
    SERVER_WEBGL_SNAPSHOT,
  );
  const isWebGLActive = browserSupportsWebGL && !webglRuntimeError;
  const isFallbackActive = !isWebGLActive;

  const activeSeed = measuringRun?.active ? measuringRun.seed : trialSeed;
  const activeDuration = measuringRun?.active ? measuringRun.duration : durationSec;

  const measurementWindow = useMemo(
    () => generateGeigerMeasurementWindow(activeSeed, activeDuration),
    [activeSeed, activeDuration],
  );

  const effectiveStatus = measuringRun?.active ? "measuring" : persistedStatus;
  const effectiveElapsedSec = measuringRun?.active
    ? measuringRun.elapsedSec
    : effectiveStatus === "completed"
      ? durationSec
      : 0;

  const displayedPulses = measuringRun?.active
    ? countGeigerPulsesAtTime(measurementWindow, measuringRun.elapsedSec)
    : effectiveStatus === "completed" && completedPulses !== null
      ? completedPulses
      : 0;

  const pulseProgress = measuringRun?.active
    ? getRecentPulseProgress(measurementWindow, measuringRun.elapsedSec)
    : null;

  const hasTwoSavedRuns = savedRuns.length >= 2;
  const hadReportedRef = useRef(hasTwoSavedRuns);
  useEffect(() => {
    if (hasTwoSavedRuns || hadReportedRef.current) {
      onProgress?.(hasTwoSavedRuns);
    }
    hadReportedRef.current = hasTwoSavedRuns;
  }, [hasTwoSavedRuns, onProgress]);

  useEffect(() => {
    const el = rootRef.current;
    if (!el || typeof MutationObserver === "undefined") return;
    const check = () => setIsHostVisible(el.closest("[hidden]") === null);
    check();
    const obs = new MutationObserver(check);
    let node: HTMLElement | null = el.parentElement;
    while (node) {
      obs.observe(node, { attributes: true, attributeFilter: ["hidden"] });
      node = node.parentElement;
    }
    return () => obs.disconnect();
  }, []);

  useEffect(() => {
    if (!measuringRun?.active) return;
    const runSeed = measuringRun.seed;
    const gateSec = measuringRun.duration;
    const win = generateGeigerMeasurementWindow(runSeed, gateSec);
    const startMs = performance.now();
    let rafId = 0;

    function tick(now: number) {
      const elapsed = Math.min(gateSec, Math.max(0, (now - startMs) / 1000));
      if (elapsed >= gateSec) {
        setMeasuringRun(null);
        writeGeigerV3State((prev) => ({
          ...prev,
          trialSeed: runSeed,
          durationSec: gateSec,
          status: "completed",
          completedPulses: win.totalPulses,
          currentWindowSaved: false,
        }));
        return;
      }
      setMeasuringRun((prev) => (prev && prev.active ? { ...prev, elapsedSec: elapsed } : prev));
      rafId = requestAnimationFrame(tick);
    }

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [measuringRun?.active, measuringRun?.seed, measuringRun?.duration]);

  const handleWebGLError = useCallback(() => setWebglRuntimeError(true), []);

  const { resetCameraGlide } = useGeigerWebGLStage({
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
    onWebGLError: handleWebGLError,
  });

  const handleSelectPart = useCallback((partId: string) => {
    writeGeigerV3State((prev) => ({
      ...prev,
      selectedPartId: prev.selectedPartId === partId ? null : partId,
    }));
  }, []);

  const selectedComponent = selectedPartId ? getGeigerComponent(selectedPartId) : undefined;
  const formattedReadout = String(Math.max(0, Math.round(displayedPulses))).padStart(4, "0");

  return (
    <div
      ref={rootRef}
      data-testid="geiger-apparatus-v3"
      style={{
        display: "grid",
        gap: "16px",
        padding: "16px",
        background: "var(--bg-surface, #ffffff)",
        borderRadius: "12px",
        border: "1px solid var(--border-light, #cbd5e1)",
        minWidth: 0,
        maxWidth: "100%",
      }}
    >
      <GeigerSignalPathBar
        selectedPartId={selectedPartId}
        selectedComponent={selectedComponent}
        showPins={showPins}
        onTogglePins={setShowPins}
        onSelectPart={handleSelectPart}
        onClearPart={() => writeGeigerV3State((prev) => ({ ...prev, selectedPartId: null }))}
      />

      <div
        data-geiger-stage
        data-geiger-render-mode={
          isFallbackActive ? "fallback-no-webgl" : isHostVisible ? "webgl-active" : "webgl-released"
        }
        style={{
          position: "relative",
          width: "100%",
          minHeight: "460px",
          borderRadius: "12px",
          overflow: "hidden",
          background: "#09111f",
          border: "1px solid #1e293b",
        }}
      >
        {isFallbackActive ? (
          <GeigerFallbackDiagram
            cameraMode={cameraMode}
            selectedPartId={selectedPartId}
            displayedPulses={displayedPulses}
            elapsedSec={effectiveElapsedSec}
            durationSec={activeDuration}
            status={effectiveStatus}
            isPulseFlashing={pulseProgress !== null}
            showPins={showPins}
            cutaway={cutaway}
            onSelectPart={handleSelectPart}
            onRetryWebGL={() => {
              setWebglRuntimeError(!detectWebGLSupportV3());
              setRetryNonce((n) => n + 1);
            }}
          />
        ) : (
          <>
            <div
              ref={containerRef}
              data-geiger-canvas
              style={{ width: "100%", height: "460px", cursor: "grab", touchAction: "none" }}
            />
            <div aria-hidden={!showPins} style={{ position: "absolute", inset: 0, pointerEvents: "none", overflow: "hidden" }}>
              {GEIGER_SIGNAL_PATH_PARTS.map((pin) => {
                const active = selectedPartId === pin.partId;
                return (
                  <button
                    key={pin.partId}
                    ref={(el) => {
                      pinElsRef.current[pin.partId] = el;
                    }}
                    type="button"
                    data-geiger-3d-pin={pin.partId}
                    onClick={() => handleSelectPart(pin.partId)}
                    style={{
                      position: "absolute",
                      left: 0,
                      top: 0,
                      display: showPins ? "inline-flex" : "none",
                      alignItems: "center",
                      padding: "3px 8px",
                      borderRadius: "999px",
                      border: active ? "2px solid #22d3ee" : "1px solid #38bdf8",
                      background: active ? "rgba(8, 47, 73, 0.94)" : "rgba(15, 23, 42, 0.86)",
                      color: "#f8fafc",
                      fontSize: "11px",
                      fontWeight: 700,
                      whiteSpace: "nowrap",
                      cursor: "pointer",
                      opacity: 0,
                    }}
                  >
                    {pin.shortBadge}
                  </button>
                );
              })}
            </div>
          </>
        )}

        <div style={{ position: "absolute", top: "10px", left: "10px", right: "10px", display: "flex", gap: "6px", flexWrap: "wrap", alignItems: "center", zIndex: 3 }}>
          {GEIGER_CAMERA_PRESETS.map((preset) => {
            const active = cameraMode === preset.mode;
            return (
              <button
                key={preset.mode}
                type="button"
                data-geiger-camera-preset={preset.mode}
                onClick={() => writeGeigerV3State((prev) => ({ ...prev, cameraMode: preset.mode }))}
                title={preset.description}
                style={{
                  padding: "6px 12px",
                  minHeight: "34px",
                  fontSize: "12.5px",
                  fontWeight: 700,
                  borderRadius: "6px",
                  border: active ? "1.5px solid #22d3ee" : "1px solid rgba(255,255,255,0.28)",
                  background: active ? "rgba(8, 145, 178, 0.44)" : "rgba(10, 15, 28, 0.84)",
                  color: active ? "#a5f3fc" : "#f1f5f9",
                  cursor: "pointer",
                }}
              >
                {preset.nameVi}
              </button>
            );
          })}

          <button
            type="button"
            data-testid="v3-cutaway-geiger"
            data-geiger-cutaway-btn
            aria-pressed={cutaway}
            onClick={() => setCutaway((v) => !v)}
            style={{
              padding: "6px 12px",
              minHeight: "34px",
              fontSize: "12.5px",
              fontWeight: 700,
              borderRadius: "6px",
              border: cutaway ? "1.5px solid #f59e0b" : "1px solid rgba(255,255,255,0.28)",
              background: cutaway ? "rgba(120, 53, 15, 0.88)" : "rgba(15, 23, 42, 0.84)",
              color: cutaway ? "#fef3c7" : "#cbd5e1",
              cursor: "pointer",
            }}
          >
            {cutaway ? "Mặt cắt ống GM: BẬT" : "Mặt cắt ống GM: TẮT"}
          </button>

          <button
            type="button"
            data-geiger-reset-camera-btn
            onClick={() => {
              writeGeigerV3State((prev) => ({ ...prev, cameraMode: "overview" }));
              resetCameraGlide();
            }}
            style={{
              padding: "6px 10px",
              minHeight: "34px",
              fontSize: "12px",
              borderRadius: "6px",
              border: "1px solid rgba(255,255,255,0.26)",
              background: "rgba(15, 23, 42, 0.8)",
              color: "#cbd5e1",
              cursor: "pointer",
            }}
          >
            Đặt lại góc nhìn
          </button>
        </div>

        <div style={{ position: "absolute", bottom: "10px", left: "10px", right: "10px", display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "8px", pointerEvents: "none", zIndex: 3 }}>
          <span style={{ padding: "5px 10px", borderRadius: "6px", background: "rgba(10, 15, 28, 0.86)", border: "1px solid rgba(56, 189, 248, 0.45)", color: "#e2e8f0", fontSize: "12px", fontVariantNumeric: "tabular-nums" }}>
            Màn hình thiết bị: <strong style={{ color: "#fda4af" }}>{formattedReadout} xung</strong> · Cổng đo:{" "}
            <strong style={{ color: "#fde68a" }}>{effectiveElapsedSec.toFixed(1)} / {activeDuration.toFixed(1)} s</strong>
          </span>
          <span style={{ padding: "5px 10px", borderRadius: "6px", background: "rgba(10, 15, 28, 0.82)", color: "#cbd5e1", fontSize: "11.5px" }}>
            {isFallbackActive ? "Sơ đồ dự phòng đồng bộ trực tiếp" : "Kéo để xoay 360° · Cuộn để zoom · Chạm bộ phận để đọc chức năng"}
          </span>
        </div>
      </div>

      <GeigerReadoutAndTables
        displayedPulses={displayedPulses}
        formattedReadout={formattedReadout}
        effectiveElapsedSec={effectiveElapsedSec}
        activeDuration={activeDuration}
        effectiveStatus={effectiveStatus}
        isPulseFlashing={pulseProgress !== null}
        currentWindowSaved={currentWindowSaved}
        savedRuns={savedRuns}
        hasTwoSavedRuns={hasTwoSavedRuns}
        onResetCounter={() => {
          setMeasuringRun(null);
          writeGeigerV3State((prev) => ({
            ...prev,
            trialSeed: prev.status === "completed" ? prev.trialSeed + 1 : prev.trialSeed,
            status: "idle",
            completedPulses: null,
            currentWindowSaved: false,
          }));
        }}
        onStartMeasure5s={() => {
          if (measuringRun?.active) return;
          const nextSeed = persistedStatus === "completed" ? trialSeed + 1 : trialSeed;
          writeGeigerV3State((prev) => ({
            ...prev,
            trialSeed: nextSeed,
            status: "measuring",
            durationSec: GEIGER_GATE_DURATION_SEC,
            completedPulses: null,
            currentWindowSaved: false,
          }));
          setMeasuringRun({ active: true, seed: nextSeed, duration: GEIGER_GATE_DURATION_SEC, elapsedSec: 0 });
        }}
        onSaveCurrentRun={() => {
          if (effectiveStatus !== "completed" || completedPulses === null || currentWindowSaved) return;
          writeGeigerV3State((prev) => {
            if (prev.status !== "completed" || prev.completedPulses === null || prev.currentWindowSaved) return prev;
            const nextId = prev.savedRuns.reduce((maxId, item) => Math.max(maxId, item.id), 0) + 1;
            return {
              ...prev,
              currentWindowSaved: true,
              savedRuns: [
                ...prev.savedRuns,
                {
                  id: nextId,
                  runNumber: prev.savedRuns.length + 1,
                  durationSec: prev.durationSec,
                  pulses: prev.completedPulses,
                  trialSeed: prev.trialSeed,
                },
              ],
            };
          });
        }}
        onRemeasureNewWindow={() => {
          const nextSeed = activeSeed + 1;
          writeGeigerV3State((prev) => ({
            ...prev,
            trialSeed: nextSeed,
            status: "measuring",
            durationSec: GEIGER_GATE_DURATION_SEC,
            completedPulses: null,
            currentWindowSaved: false,
          }));
          setMeasuringRun({ active: true, seed: nextSeed, duration: GEIGER_GATE_DURATION_SEC, elapsedSec: 0 });
        }}
        onClearSavedRuns={() => writeGeigerV3State((prev) => ({ ...prev, savedRuns: [], currentWindowSaved: false }))}
      />
    </div>
  );
}

export default GeigerApparatusV3;
