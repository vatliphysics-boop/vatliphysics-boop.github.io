"use client";

/**
 * ShieldingBenchApparatusV3 — Bàn Quang – Hạt Nhân Khảo Sát Che Chắn & Khoảng Cách An Toàn Bức Xạ 3D (< 360 lines).
 */

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { usePersistedLabState, useSyncLabProgress } from "@/lib/use-persisted-lab-state";
import { DigitalMeterStrip } from "../../core/readouts";
import { ApparatusViewportV3 } from "../../core/webgl-stage";
import {
  evaluateShieldingBench,
  getShieldingSourceMeta,
  SHIELDING_DISTANCE_CM_SPEC,
  SHIELDING_EXPOSURE_MIN_SPEC,
  SHIELDING_SOURCES,
  SHIELDING_THICKNESS_MM_SPECS,
  type ShieldingAbsorberType,
} from "../../physics/shielding-bench-engine";
import {
  B23_SHIELDING_BENCH_STORAGE_KEY,
  INITIAL_SHIELDING_BENCH_STATE,
  parseShieldingBenchState,
  SHIELDING_ABSORBER_LABELS,
  SHIELDING_BENCH_CAMERA_PRESETS,
  SHIELDING_BENCH_COMPONENTS,
  SHIELDING_SAFETY_CORRECT_QUIZ_INDEX,
  SHIELDING_SAFETY_QUIZ_OPTIONS,
} from "./parts";
import { createShieldingBenchSceneRig, type ShieldingBenchSceneRig } from "./geometry";
import {
  SgkRadiationWarningSignsRow,
  ShieldingBenchFallbackDiagram,
  ShieldingSurveyMeterPovOverlay,
} from "./ShieldingBenchFallbackDiagram";

export { B23_SHIELDING_BENCH_STORAGE_KEY } from "./parts";

export interface ShieldingBenchApparatusV3Props {
  readonly onProgress?: (done: boolean) => void;
}

export function ShieldingBenchApparatusV3({ onProgress }: ShieldingBenchApparatusV3Props) {
  const rigRef = useRef<ShieldingBenchSceneRig | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const [audioMuted, setAudioMuted] = useState(true);

  const [state, setState] = usePersistedLabState(
    B23_SHIELDING_BENCH_STORAGE_KEY,
    INITIAL_SHIELDING_BENCH_STATE,
    parseShieldingBenchState,
  );

  const {
    cameraMode,
    cutaway,
    selectedPartId,
    sourceId,
    distanceCm,
    absorber,
    thicknessMm,
    exposureMinutes,
    testedDistance,
    testedShielding,
    testedTime,
    quizChoice,
    quizSubmitted,
  } = state;

  const evaluation = useMemo(
    () => evaluateShieldingBench({ sourceId, distanceCm, absorber, thicknessMm, exposureMinutes }),
    [sourceId, distanceCm, absorber, thicknessMm, exposureMinutes],
  );

  const sourceMeta = getShieldingSourceMeta(sourceId);
  const thickSpec = SHIELDING_THICKNESS_MM_SPECS[absorber];

  const isQuizCorrect = quizSubmitted && quizChoice === SHIELDING_SAFETY_CORRECT_QUIZ_INDEX;
  const exploredAtLeastTwoPrinciples = Number(testedDistance) + Number(testedShielding) + Number(testedTime) >= 2;
  const isComplete = exploredAtLeastTwoPrinciples && isQuizCorrect;
  useSyncLabProgress(isComplete, onProgress);

  const syncPayload = useMemo(
    () => ({ sourceId, distanceCm: evaluation.distanceCm, absorber, thicknessMm: evaluation.thicknessMm, exposureMinutes: evaluation.exposureMinutes }),
    [sourceId, evaluation.distanceCm, absorber, evaluation.thicknessMm, evaluation.exposureMinutes],
  );

  useEffect(() => {
    rigRef.current?.syncState(syncPayload);
  }, [syncPayload]);

  useEffect(() => {
    if (audioMuted || typeof window === "undefined") return;
    let cancelled = false;
    let timerId = 0;

    const scheduleNextTick = () => {
      if (cancelled) return;
      const ctx = audioCtxRef.current;
      if (ctx && ctx.state === "running") {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "square";
        osc.frequency.value = 1450;
        gain.gain.setValueAtTime(0.06, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.004);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start();
        osc.stop(ctx.currentTime + 0.005);
      }
      const clampedRate = Math.min(28, Math.max(0.4, evaluation.totalMeanCps));
      const u = Math.min(0.999, Math.max(0.001, Math.random()));
      timerId = window.setTimeout(scheduleNextTick, Math.max(35, (-Math.log(1 - u) / clampedRate) * 1000));
    };

    timerId = window.setTimeout(scheduleNextTick, 80);
    return () => {
      cancelled = true;
      window.clearTimeout(timerId);
    };
  }, [audioMuted, evaluation.totalMeanCps]);

  useEffect(() => {
    return () => {
      if (audioCtxRef.current) {
        void audioCtxRef.current.close().catch(() => {});
        audioCtxRef.current = null;
      }
    };
  }, []);

  const handleToggleAudio = () => {
    if (audioMuted) {
      if (typeof window !== "undefined" && !audioCtxRef.current) {
        const AudioCtor = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
        if (AudioCtor) audioCtxRef.current = new AudioCtor();
      }
      void audioCtxRef.current?.resume().catch(() => {});
      setAudioMuted(false);
    } else {
      setAudioMuted(true);
    }
  };

  const buildScene = useCallback(() => {
    const rig = createShieldingBenchSceneRig(syncPayload);
    rigRef.current = rig;
    return rig.built;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div
      data-testid="shielding-bench-apparatus-v3"
      style={{ display: "grid", gap: "16px", padding: "16px", background: "#ffffff", borderRadius: "12px", border: "1px solid #cbd5e1", minWidth: 0, maxWidth: "100%" }}
    >
      <SgkRadiationWarningSignsRow />

      <div style={{ display: "grid", gap: "12px", padding: "14px", background: "#0f172a", color: "#f8fafc", borderRadius: "10px", border: "1px solid #334155" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "8px" }}>
          <div style={{ display: "flex", flexWrap: "wrap", gap: "8px", alignItems: "center" }}>
            <strong style={{ fontSize: "13px", color: "#fde047" }}>Nguồn phóng xạ chuẩn:</strong>
            {SHIELDING_SOURCES.map((src) => {
              const active = sourceId === src.id;
              return (
                <button
                  key={src.id}
                  type="button"
                  data-shielding-source-btn={src.id}
                  onClick={() => setState((prev) => ({ ...prev, sourceId: src.id }))}
                  style={{ padding: "6px 12px", minHeight: "36px", fontSize: "12.5px", fontWeight: 700, borderRadius: "7px", border: active ? "2px solid #38bdf8" : "1px solid #475569", background: active ? "rgba(14, 165, 233, 0.25)" : "#1e293b", color: "#f8fafc", cursor: "pointer" }}
                >
                  {src.nuclide} ({src.raySymbol} · {src.energyLabel})
                </button>
              );
            })}
          </div>

          <button
            type="button"
            data-testid="shielding-geiger-audio-btn"
            aria-pressed={!audioMuted}
            onClick={handleToggleAudio}
            style={{ padding: "6px 12px", minHeight: "34px", fontSize: "12px", fontWeight: 700, borderRadius: "6px", border: audioMuted ? "1px solid #475569" : "1.5px solid #4ade80", background: audioMuted ? "#1e293b" : "rgba(22, 163, 74, 0.28)", color: audioMuted ? "#cbd5e1" : "#86efac", cursor: "pointer" }}
          >
            {audioMuted ? "🔇 Tiếng tách GM: TẮT (mặc định)" : "🔊 Tiếng tách GM: BẬT"}
          </button>
        </div>

        <div style={{ display: "flex", flexWrap: "wrap", gap: "8px", alignItems: "center" }}>
          <strong style={{ fontSize: "13px", color: "#7dd3fc" }}>Nguyên tắc 1 — Che chắn (Khay vi kế):</strong>
          {(Object.keys(SHIELDING_ABSORBER_LABELS) as ShieldingAbsorberType[]).map((abs) => {
            const active = absorber === abs;
            return (
              <button
                key={abs}
                type="button"
                data-shielding-absorber-btn={abs}
                onClick={() =>
                  setState((prev) => ({
                    ...prev,
                    absorber: abs,
                    thicknessMm: SHIELDING_THICKNESS_MM_SPECS[abs].defaultValue,
                    testedShielding: prev.testedShielding || abs !== "none",
                  }))
                }
                style={{ padding: "5px 11px", minHeight: "34px", fontSize: "12.5px", fontWeight: 600, borderRadius: "6px", border: active ? "1.5px solid #38bdf8" : "1px solid #475569", background: active ? "#0284c7" : "#1e293b", color: "#f8fafc", cursor: "pointer" }}
              >
                {SHIELDING_ABSORBER_LABELS[abs]}
              </button>
            );
          })}
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 210px), 1fr))", gap: "12px", alignItems: "end" }}>
          <label style={{ display: "grid", gap: "4px", fontSize: "12.5px" }}>
            <span><strong>Nguyên tắc 2 — Khoảng cách:</strong> d = <strong style={{ color: "#fde047" }}>{evaluation.distanceCm} cm</strong> (5–100 cm):</span>
            <input type="range" data-testid="shielding-distance-slider" min={SHIELDING_DISTANCE_CM_SPEC.min} max={SHIELDING_DISTANCE_CM_SPEC.max} step={SHIELDING_DISTANCE_CM_SPEC.step} value={evaluation.distanceCm} onChange={(e) => setState((prev) => ({ ...prev, distanceCm: Number(e.target.value), testedDistance: true }))} />
          </label>

          <label style={{ display: "grid", gap: "4px", fontSize: "12.5px" }}>
            <span>
              <strong>Vi kế bề dày vật chắn:</strong> x = <strong style={{ color: "#38bdf8" }}>{evaluation.thicknessMm.toFixed(2)} mm</strong>
              {evaluation.halfValueLayerMm ? ` (d₁/₂ ≈ ${evaluation.halfValueLayerMm.toFixed(1)} mm)` : " (chưa đặt tấm chắn)"}:
            </span>
            <input type="range" data-testid="shielding-thickness-slider" disabled={absorber === "none"} min={thickSpec.min} max={Math.max(thickSpec.min, thickSpec.max)} step={thickSpec.step || 0.1} value={evaluation.thicknessMm} onChange={(e) => setState((prev) => ({ ...prev, thicknessMm: Number(e.target.value), testedShielding: true }))} />
          </label>

          <label style={{ display: "grid", gap: "4px", fontSize: "12.5px" }}>
            <span><strong>Nguyên tắc 3 — Thời gian:</strong> Δt = <strong style={{ color: "#6ee7b7" }}>{evaluation.exposureMinutes} phút</strong>:</span>
            <input type="range" data-testid="shielding-exposure-slider" min={SHIELDING_EXPOSURE_MIN_SPEC.min} max={SHIELDING_EXPOSURE_MIN_SPEC.max} step={SHIELDING_EXPOSURE_MIN_SPEC.step} value={evaluation.exposureMinutes} onChange={(e) => setState((prev) => ({ ...prev, exposureMinutes: Number(e.target.value), testedTime: true }))} />
          </label>
        </div>
      </div>

      <DigitalMeterStrip
        items={[
          { label: "Suất liều tổng Ḑ", value: evaluation.totalDoseRateUsvPerH.toFixed(2), unit: "µSv/h", tone: evaluation.safetyLevel === "safe" ? "ok" : evaluation.safetyLevel === "caution" ? "warn" : "accent" },
          { label: "Tốc độ đếm ống GM", value: String(Math.round(evaluation.meanCpm)), unit: "CPM", tone: "default" },
          { label: "Truyền qua vật chắn e^(−μx)", value: `${(evaluation.absorberTransmissionFactor * 100).toFixed(1)}%`, tone: "accent" },
          { label: `Liều tích lũy D (${evaluation.exposureMinutes} phút)`, value: evaluation.accumulatedDoseUsv.toFixed(2), unit: "µSv", tone: evaluation.safetyLevel === "safe" ? "ok" : "warn" },
        ]}
      />

      <ApparatusViewportV3
        apparatusId="shielding-bench"
        title="Bàn Quang – Hạt Nhân Khảo Sát Che Chắn & Khoảng Cách An Toàn Bức Xạ 3D"
        subtitle="Thước nhôm 5–100 cm · Nguồn ²⁴¹Am / ⁹⁰Sr / ¹³⁷Cs · Khay vi kế Giấy/Al/Pb · Xe trượt GM & Máy đo suất liều µSv/h"
        cameraPresets={SHIELDING_BENCH_CAMERA_PRESETS}
        activeCamera={cameraMode}
        onCameraChange={(mode) => setState((prev) => ({ ...prev, cameraMode: mode }))}
        cutaway={cutaway}
        onCutawayChange={(next) => setState((prev) => ({ ...prev, cutaway: next }))}
        components={SHIELDING_BENCH_COMPONENTS}
        selectedPartId={selectedPartId}
        onSelectPart={(id) => setState((prev) => ({ ...prev, selectedPartId: id }))}
        buildScene={buildScene}
        minHeightPx={400}
        povTitle="Đồng hồ đo suất liều μSv/h & CPM"
        renderPovOverlay={() => <ShieldingSurveyMeterPovOverlay evaluation={evaluation} />}
        statusBadges={
          <span
            style={{
              padding: "4px 10px",
              borderRadius: "6px",
              background: "rgba(15, 23, 42, 0.92)",
              border: evaluation.safetyLevel === "safe" ? "1px solid #22c55e" : evaluation.safetyLevel === "caution" ? "1px solid #f59e0b" : "1px solid #ef4444",
              color: "#f8fafc",
              fontSize: "12px",
              fontWeight: 700,
            }}
          >
            {evaluation.statusVi}
          </span>
        }
        fallbackDiagram={
          <ShieldingBenchFallbackDiagram
            evaluation={evaluation}
            cutaway={cutaway}
            selectedPartId={selectedPartId}
            onSelectPart={(id) => setState((prev) => ({ ...prev, selectedPartId: id }))}
          />
        }
      />

      <div style={{ padding: "10px 14px", borderRadius: "8px", background: "#f0f9ff", borderLeft: "4px solid #0284c7", fontSize: "13px", color: "#0f172a" }}>
        <strong>Gợi ý thực nghiệm với {sourceMeta.nuclide} ({sourceMeta.raySymbol}):</strong> {sourceMeta.recommendedShieldVi}
      </div>

      <div style={{ padding: "14px", borderRadius: "10px", background: "#f8fafc", border: "1px solid #cbd5e1" }}>
        <div style={{ fontWeight: 700, fontSize: "14px", marginBottom: "8px", color: "#0f172a" }}>
          Kiểm tra vận dụng 3 nguyên tắc an toàn phóng xạ (Thời gian – Khoảng cách – Che chắn):
        </div>
        <div style={{ display: "grid", gap: "8px", marginBottom: "10px" }}>
          {SHIELDING_SAFETY_QUIZ_OPTIONS.map((opt, idx) => (
            <label
              key={idx}
              style={{ display: "flex", gap: "8px", alignItems: "flex-start", padding: "8px 12px", borderRadius: "6px", border: quizChoice === idx ? "2px solid #0f62fe" : "1px solid #cbd5e1", background: quizChoice === idx ? "#edf5ff" : "#ffffff", cursor: "pointer", fontSize: "13.5px" }}
            >
              <input type="radio" name="b23-shielding-safety-quiz" checked={quizChoice === idx} onChange={() => setState((prev) => ({ ...prev, quizChoice: idx, quizSubmitted: false }))} style={{ marginTop: "3px" }} />
              <span>{opt}</span>
            </label>
          ))}
        </div>
        <button
          type="button"
          data-testid="submit-shielding-safety-quiz"
          disabled={quizChoice === null}
          onClick={() => setState((prev) => ({ ...prev, quizSubmitted: true }))}
          style={{ padding: "8px 16px", minHeight: "38px", fontSize: "13.5px", fontWeight: 700, borderRadius: "7px", border: "none", background: quizChoice !== null ? "#1d4ed8" : "#94a3b8", color: "#ffffff", cursor: quizChoice !== null ? "pointer" : "not-allowed" }}
        >
          Kiểm tra câu trả lời
        </button>

        {quizSubmitted && (
          <div role="status" style={{ marginTop: "10px", padding: "10px 12px", borderRadius: "6px", background: isQuizCorrect ? "#ecfdf5" : "#fef2f2", borderLeft: isQuizCorrect ? "4px solid #16a34a" : "4px solid #dc2626", fontSize: "13px", lineHeight: 1.55 }}>
            {isQuizCorrect
              ? "✓ Chính xác! Với nguồn bức xạ điểm trong không khí, cường độ chùm tia γ tỉ lệ nghịch với bình phương khoảng cách (I ∝ 1/d²), nên tăng d gấp 3 lần làm suất liều nguồn giảm 9 lần."
              : "Chưa đúng. Hãy thử kéo thanh trượt khoảng cách d từ 15 cm lên 45 cm với nguồn ¹³⁷Cs trên bàn đo để kiểm chứng quy luật 1/d²."}
          </div>
        )}

        <div style={{ marginTop: "10px", fontSize: "12.5px", color: "#475569" }}>
          Tiến độ thực hành: Thử Khoảng cách d {testedDistance ? "✓" : "○"} · Thử Che chắn x {testedShielding ? "✓" : "○"} · Thử Thời gian Δt {testedTime ? "✓" : "○"} · Trả lời đúng câu hỏi {isQuizCorrect ? "✓" : "○"}
          {isComplete && <strong style={{ color: "#15803d" }}> — ✓ Đã hoàn thành!</strong>}
        </div>
      </div>
    </div>
  );
}

export default ShieldingBenchApparatusV3;
