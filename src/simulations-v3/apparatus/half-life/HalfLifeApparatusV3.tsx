"use client";

/**
 * HalfLifeApparatusV3 — Hệ Buồng Chì, Đầu Dò GM & Băng Ghi N(t)/H(t) (Bq) 3D (< 360 lines).
 */

import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { usePersistedLabState, useSyncLabProgress } from "@/lib/use-persisted-lab-state";
import { ApparatusViewportV3 } from "../../core/webgl-stage";
import { createHalfLifeEnsemble, evaluateHalfLifeAtTime } from "../../physics/half-life-engine";
import {
  B23_HALF_LIFE_V3_STORAGE_KEY,
  HALF_LIFE_CAMERA_PRESETS,
  HALF_LIFE_COMPONENTS,
  HALF_LIFE_CORRECT_QUIZ_INDEX,
  HALF_LIFE_LATTICE_OPTIONS,
  HALF_LIFE_QUIZ_OPTIONS,
  INITIAL_HALF_LIFE_V3_STATE,
  parseHalfLifeV3State,
} from "./parts";
import { createHalfLifeSceneRig, type HalfLifeSceneRig } from "./geometry";
import {
  HalfLifeFallbackDiagram,
  HalfLifeScalerPovOverlay,
  HalfLifeSyncChartCard,
} from "./HalfLifeFallbackDiagram";

export { B23_HALF_LIFE_V3_STORAGE_KEY, type HalfLifeChartMode } from "./parts";

export interface HalfLifeApparatusV3Props {
  readonly onProgress?: (done: boolean) => void;
}

const CELL: CSSProperties = { padding: "7px 10px", border: "1px solid #cbd5e1" };
const CTRL_BTN: CSSProperties = { padding: "9px 15px", minHeight: "40px", fontSize: "13.5px", fontWeight: 700, borderRadius: "8px" };

export function HalfLifeApparatusV3({ onProgress }: HalfLifeApparatusV3Props) {
  const rigRef = useRef<HalfLifeSceneRig | null>(null);
  const [state, setState] = usePersistedLabState(
    B23_HALF_LIFE_V3_STORAGE_KEY,
    INITIAL_HALF_LIFE_V3_STATE,
    parseHalfLifeV3State,
  );

  const {
    cameraMode,
    cutaway,
    selectedPartId,
    initialCount,
    halfLifeSec,
    seed,
    chartMode,
    trackedIndex,
    savedTimeSec,
    hasObservedDecay,
    hasChangedParam,
    quizChoice,
    quizSubmitted,
  } = state;

  const totalDurationSec = halfLifeSec * 4;
  const [liveTimeSec, setLiveTimeSec] = useState<number | null>(null);
  const [isRunning, setIsRunning] = useState(false);
  const timeSec = Math.min(totalDurationSec, liveTimeSec ?? savedTimeSec);
  const timeSecRef = useRef(timeSec);

  useEffect(() => {
    timeSecRef.current = timeSec;
  }, [timeSec]);

  const ensemble = useMemo(
    () => createHalfLifeEnsemble(initialCount, halfLifeSec, seed),
    [initialCount, halfLifeSec, seed],
  );
  const currentSnapshot = useMemo(() => evaluateHalfLifeAtTime(ensemble, timeSec), [ensemble, timeSec]);

  const milestones = useMemo(
    () => [0, 1, 2, 3, 4].map((k) => ({ k, label: k === 0 ? "0" : k === 1 ? "T" : `${k}T`, snap: evaluateHalfLifeAtTime(ensemble, k * halfLifeSec) })),
    [ensemble, halfLifeSec],
  );

  const safeTrackedIdx = Math.min(ensemble.particles.length - 1, Math.max(0, trackedIndex));
  const trackedParticle = ensemble.particles[safeTrackedIdx];
  const trackedHasDecayed = trackedParticle ? trackedParticle.decayTimeSec <= timeSec : false;

  const isQuizCorrect = quizSubmitted && quizChoice === HALF_LIFE_CORRECT_QUIZ_INDEX;
  const isComplete = (hasObservedDecay || timeSec >= 1) && isQuizCorrect;
  useSyncLabProgress(isComplete, onProgress);

  useEffect(() => {
    if (!isRunning) return;
    const startWall = performance.now();
    const startSim = timeSecRef.current >= totalDurationSec ? 0 : timeSecRef.current;
    let rafId = 0;

    function tick(now: number) {
      const nextT = Math.min(totalDurationSec, startSim + (now - startWall) / 1000);
      setLiveTimeSec(nextT);
      if (nextT >= totalDurationSec) {
        setIsRunning(false);
        setState((prev) => ({ ...prev, savedTimeSec: totalDurationSec, hasObservedDecay: true }));
        return;
      }
      rafId = requestAnimationFrame(tick);
    }

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [isRunning, totalDurationSec, setState]);

  const syncPayload = useMemo(
    () => ({ ensemble, timeSec, trackedIndex: safeTrackedIdx, chartMode }),
    [ensemble, timeSec, safeTrackedIdx, chartMode],
  );

  useEffect(() => {
    rigRef.current?.syncState(syncPayload);
  }, [syncPayload]);

  const buildScene = useCallback(() => {
    const rig = createHalfLifeSceneRig(syncPayload);
    rigRef.current = rig;
    return rig.built;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div
      data-testid="half-life-apparatus-v3"
      style={{ display: "grid", gap: "16px", padding: "16px", background: "#ffffff", borderRadius: "12px", border: "1px solid #cbd5e1", minWidth: 0, maxWidth: "100%" }}
    >
      <div style={{ display: "grid", gap: "12px", padding: "14px", background: "#0f172a", color: "#f8fafc", borderRadius: "10px", border: "1px solid #334155" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "10px" }}>
          <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
            <button
              type="button"
              data-halflife-start-btn
              onClick={() => {
                if (timeSec >= totalDurationSec) {
                  setLiveTimeSec(0);
                  timeSecRef.current = 0;
                }
                setIsRunning(true);
              }}
              disabled={isRunning}
              style={{ ...CTRL_BTN, border: "none", background: isRunning ? "#475569" : "#2563eb", color: "#ffffff", cursor: isRunning ? "not-allowed" : "pointer" }}
            >
              {timeSec > 0 && timeSec < totalDurationSec ? "Tiếp tục" : "Bắt đầu"}
            </button>

            <button
              type="button"
              data-halflife-pause-btn
              onClick={() => {
                setIsRunning(false);
                setState((prev) => ({
                  ...prev,
                  savedTimeSec: Number(timeSecRef.current.toFixed(2)),
                  hasObservedDecay: prev.hasObservedDecay || timeSecRef.current >= 0.8,
                }));
              }}
              disabled={!isRunning}
              style={{ ...CTRL_BTN, border: "1px solid #f59e0b", background: isRunning ? "#d97706" : "#1e293b", color: "#ffffff", cursor: isRunning ? "pointer" : "not-allowed", opacity: isRunning ? 1 : 0.6 }}
            >
              Tạm dừng
            </button>

            <button
              type="button"
              data-halflife-reset-btn
              onClick={() => {
                setIsRunning(false);
                setLiveTimeSec(0);
                timeSecRef.current = 0;
                setState((prev) => ({ ...prev, savedTimeSec: 0 }));
              }}
              style={{ ...CTRL_BTN, border: "1px solid #94a3b8", background: "#1e293b", color: "#f8fafc", cursor: "pointer" }}
            >
              Đặt lại (t = 0)
            </button>

            <button
              type="button"
              data-halflife-reseed-btn
              onClick={() => {
                setIsRunning(false);
                setLiveTimeSec(0);
                timeSecRef.current = 0;
                setState((prev) => ({ ...prev, seed: prev.seed + 1, savedTimeSec: 0, hasChangedParam: true }));
              }}
              style={{ ...CTRL_BTN, fontSize: "13px", fontWeight: 600, border: "1px solid #38bdf8", background: "rgba(14, 165, 233, 0.16)", color: "#bae6fd", cursor: "pointer" }}
            >
              Đổi lượt mẫu ngẫu nhiên (#{seed})
            </button>
          </div>

          <div
            data-testid="half-life-shared-clock"
            data-time-sec={timeSec.toFixed(2)}
            data-half-life-sec={halfLifeSec}
            style={{ padding: "6px 12px", borderRadius: "8px", background: "#020617", border: "1.5px solid #38bdf8", fontSize: "13.5px", fontWeight: 700, fontVariantNumeric: "tabular-nums" }}
          >
            Thời gian chung: <span style={{ color: "#fde047" }}>t = {timeSec.toFixed(1)} s</span> ({(timeSec / halfLifeSec).toFixed(2)} T) · Chu kì <span style={{ color: "#38bdf8" }}>T = {halfLifeSec} s</span>
          </div>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 210px), 1fr))", gap: "12px", alignItems: "end" }}>
          <label style={{ display: "grid", gap: "4px", fontSize: "12.5px" }}>
            <span>Chu kì bán rã <strong>T = {halfLifeSec} s</strong> (λ = {ensemble.lambdaPerSec.toFixed(3)} s⁻¹):</span>
            <input
              type="range"
              data-halflife-slider-t
              min={4}
              max={20}
              step={2}
              value={halfLifeSec}
              onChange={(e) => {
                const nextT = Number(e.target.value);
                setIsRunning(false);
                setLiveTimeSec(0);
                timeSecRef.current = 0;
                setState((prev) => ({ ...prev, halfLifeSec: nextT, savedTimeSec: 0, hasChangedParam: true }));
              }}
            />
          </label>

          <div style={{ display: "grid", gap: "4px", fontSize: "12.5px" }}>
            <span>Số hạt nhân mẹ trong tinh thể N₀:</span>
            <div style={{ display: "flex", gap: "6px" }}>
              {HALF_LIFE_LATTICE_OPTIONS.map((cnt) => (
                <button
                  key={cnt}
                  type="button"
                  data-halflife-n0-btn={cnt}
                  onClick={() => {
                    setIsRunning(false);
                    setLiveTimeSec(0);
                    timeSecRef.current = 0;
                    setState((prev) => ({ ...prev, initialCount: cnt, trackedIndex: Math.min(prev.trackedIndex, cnt - 1), savedTimeSec: 0, hasChangedParam: true }));
                  }}
                  style={{ flex: 1, padding: "6px 6px", minHeight: "34px", fontSize: "12px", fontWeight: 700, borderRadius: "6px", border: initialCount === cnt ? "1.5px solid #38bdf8" : "1px solid #475569", background: initialCount === cnt ? "rgba(56, 189, 248, 0.25)" : "#1e293b", color: "#f8fafc", cursor: "pointer" }}
                >
                  {cnt}
                </button>
              ))}
            </div>
          </div>

          <label style={{ display: "grid", gap: "4px", fontSize: "12.5px" }}>
            <span>Dóng thời điểm t trên toàn hệ (0 → 4T = {totalDurationSec} s):</span>
            <input
              type="range"
              data-halflife-scrub-t
              min={0}
              max={totalDurationSec}
              step={0.2}
              value={timeSec}
              onChange={(e) => {
                const nextT = Number(e.target.value);
                setIsRunning(false);
                setLiveTimeSec(nextT);
                timeSecRef.current = nextT;
                setState((prev) => ({ ...prev, savedTimeSec: nextT, hasObservedDecay: prev.hasObservedDecay || nextT >= 0.8 }));
              }}
            />
          </label>
        </div>
      </div>

      <div data-halflife-stage>
        <ApparatusViewportV3
          apparatusId="half-life"
          title="Hệ Buồng Chì, Đầu Dò GM & Băng Ghi Bán Rã N(t) / H(t) 3D"
          subtitle="Tinh thể mẫu mạng 3D trong buồng chì phân tầng → Ống GM cửa sổ đáy → Cáp BNC → Scaler & Đồ thị H(t) (Bq)"
          cameraPresets={HALF_LIFE_CAMERA_PRESETS}
          activeCamera={cameraMode}
          onCameraChange={(mode) => setState((prev) => ({ ...prev, cameraMode: mode }))}
          cutaway={cutaway}
          onCutawayChange={(next) => setState((prev) => ({ ...prev, cutaway: next }))}
          components={HALF_LIFE_COMPONENTS}
          selectedPartId={selectedPartId}
          onSelectPart={(id) => setState((prev) => ({ ...prev, selectedPartId: id }))}
          buildScene={buildScene}
          minHeightPx={390}
          povTitle="Đồng hồ Scaler N(t) & H(t) thời gian thực"
          renderPovOverlay={() => (
            <HalfLifeScalerPovOverlay ensemble={ensemble} snapshot={currentSnapshot} />
          )}
          statusBadges={
            <>
              <span style={{ padding: "4px 9px", borderRadius: "6px", background: "rgba(15, 23, 42, 0.9)", border: "1px solid #fb923c", color: "#fdba74", fontSize: "12px", fontWeight: 700 }}>
                ● Hạt mẹ còn lại: {currentSnapshot.remainingSimCount}/{ensemble.initialCount}
              </span>
              <span style={{ padding: "4px 9px", borderRadius: "6px", background: "rgba(15, 23, 42, 0.9)", border: "1px solid #34d399", color: "#6ee7b7", fontSize: "12px", fontWeight: 700 }}>
                Hoạt độ H(t) = {currentSnapshot.simActivityBq.toFixed(2)} Bq
              </span>
            </>
          }
          fallbackDiagram={
            <HalfLifeFallbackDiagram
              ensemble={ensemble}
              timeSec={timeSec}
              trackedIndex={safeTrackedIdx}
              cutaway={cutaway}
              selectedPartId={selectedPartId}
              onSelectPart={(id) => setState((prev) => ({ ...prev, selectedPartId: id }))}
              onSelectNucleus={(idx) => setState((prev) => ({ ...prev, trackedIndex: idx }))}
            />
          }
        />
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 300px), 1fr))", gap: "16px", alignItems: "stretch" }}>
        <div
          data-testid="single-nucleus-randomness-card"
          style={{ padding: "14px", borderRadius: "10px", background: "#eff6ff", border: "1px solid #93c5fd", borderLeft: "4px solid #0284c7", fontSize: "13px", lineHeight: 1.55, display: "flex", flexDirection: "column", justifyContent: "space-between", gap: "8px" }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
            <strong style={{ color: "#0c4a6e" }}>Theo dõi hạt nhân riêng lẻ #{safeTrackedIdx + 1} (vòng tròn xanh trên mạng 3D):</strong>
            <button
              type="button"
              onClick={() => setState((prev) => ({ ...prev, trackedIndex: (safeTrackedIdx + 17) % ensemble.initialCount }))}
              style={{ padding: "4px 10px", minHeight: "30px", fontSize: "12px", fontWeight: 700, borderRadius: "6px", border: "1px solid #0284c7", background: "#ffffff", color: "#0369a1", cursor: "pointer" }}
            >
              Chọn hạt khác
            </button>
          </div>
          <div style={{ color: "#1e293b" }}>
            • Trạng thái tại <strong>t = {timeSec.toFixed(1)} s</strong>:{" "}
            {trackedHasDecayed ? (
              <strong style={{ color: "#b45309" }}>Đã phân rã ngẫu nhiên ở t = {trackedParticle.decayTimeSec.toFixed(2)} s</strong>
            ) : (
              <strong style={{ color: "#15803d" }}>Chưa phân rã (không thể đoán trước thời điểm phân rã khi chưa xảy ra!)</strong>
            )}
          </div>
          <div style={{ fontSize: "12.5px", color: "#475569" }}>
            <strong>Đối lập vi mô – vĩ mô:</strong> Một hạt riêng lẻ phân rã hoàn toàn ngẫu nhiên, nhưng cả tinh thể hàng trăm hạt giảm tuân theo quy luật hàm mũ <code>N(t) = N₀·2^(−t/T)</code> và <code>H(t) = λN(t)</code>.
          </div>
        </div>

        <HalfLifeSyncChartCard
          ensemble={ensemble}
          timeSec={timeSec}
          halfLifeSec={halfLifeSec}
          chartMode={chartMode}
          currentSnapshot={currentSnapshot}
          onChartModeChange={(m) => setState((prev) => ({ ...prev, chartMode: m }))}
        />
      </div>

      <div style={{ overflowX: "auto" }}>
        <table data-testid="half-life-sync-table" style={{ width: "100%", borderCollapse: "collapse", fontSize: "13px", background: "#ffffff", fontVariantNumeric: "tabular-nums" }}>
          <thead>
            <tr style={{ background: "#f1f5f9", textAlign: "left" }}>
              <th style={CELL}>Mốc thời gian</th>
              <th style={CELL}>t (giây)</th>
              <th style={CELL}>N_mẫu 3D (hạt)</th>
              <th style={CELL}>N(t) lý thuyết (hạt)</th>
              <th style={CELL}>Hoạt độ H(t) = λN(t) (Bq)</th>
            </tr>
          </thead>
          <tbody>
            <tr data-testid="half-life-live-row" style={{ background: "#fef9c3", fontWeight: 700 }}>
              <td style={CELL}>▶ Đang xem ({currentSnapshot.elapsedHalfLives.toFixed(2)} T)</td>
              <td style={CELL}>{timeSec.toFixed(1)} s</td>
              <td style={{ ...CELL, color: "#c2410c" }}>{currentSnapshot.remainingSimCount}</td>
              <td style={CELL}>{currentSnapshot.expectedCount.toFixed(1)}</td>
              <td style={{ ...CELL, color: "#0369a1" }}>{currentSnapshot.expectedActivityBq.toFixed(2)} Bq</td>
            </tr>
            {milestones.map((m) => {
              const reached = timeSec + 1e-6 >= m.snap.timeSec;
              return (
                <tr key={m.k} style={{ background: reached ? "#f0fdf4" : "#ffffff" }}>
                  <td style={{ ...CELL, fontWeight: 600 }}>Mốc {m.label} {reached ? "✓" : ""}</td>
                  <td style={CELL}>{m.snap.timeSec.toFixed(1)} s</td>
                  <td style={CELL}>{m.snap.remainingSimCount}</td>
                  <td style={CELL}>{m.snap.expectedCount.toFixed(1)}</td>
                  <td style={CELL}>{m.snap.expectedActivityBq.toFixed(2)} Bq</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <div style={{ padding: "14px", borderRadius: "10px", background: "#f8fafc", border: "1px solid #cbd5e1" }}>
        <div style={{ fontWeight: 700, fontSize: "14px", marginBottom: "8px", color: "#0f172a" }}>
          Kiểm tra hiểu biết về tính ngẫu nhiên vi mô, chu kì bán rã T và hoạt độ H (Bq):
        </div>
        <div style={{ display: "grid", gap: "8px", marginBottom: "10px" }}>
          {HALF_LIFE_QUIZ_OPTIONS.map((opt, idx) => (
            <label
              key={idx}
              style={{ display: "flex", gap: "8px", alignItems: "flex-start", padding: "8px 12px", borderRadius: "6px", border: quizChoice === idx ? "2px solid #0f62fe" : "1px solid #cbd5e1", background: quizChoice === idx ? "#edf5ff" : "#ffffff", cursor: "pointer", fontSize: "13.5px" }}
            >
              <input type="radio" name="b23-halflife-v3-quiz" checked={quizChoice === idx} onChange={() => setState((prev) => ({ ...prev, quizChoice: idx, quizSubmitted: false }))} style={{ marginTop: "3px" }} />
              <span>{opt}</span>
            </label>
          ))}
        </div>
        <button
          type="button"
          data-submit-halflife-quiz
          disabled={quizChoice === null}
          onClick={() => setState((prev) => ({ ...prev, quizSubmitted: true }))}
          style={{ padding: "8px 16px", minHeight: "38px", fontSize: "13.5px", fontWeight: 700, borderRadius: "7px", border: "none", background: quizChoice !== null ? "#1d4ed8" : "#94a3b8", color: "#ffffff", cursor: quizChoice !== null ? "pointer" : "not-allowed" }}
        >
          Kiểm tra câu trả lời
        </button>

        {quizSubmitted && (
          <div role="status" style={{ marginTop: "10px", padding: "10px 12px", borderRadius: "6px", background: isQuizCorrect ? "#ecfdf5" : "#fef2f2", borderLeft: isQuizCorrect ? "4px solid #16a34a" : "4px solid #dc2626", fontSize: "13px", lineHeight: 1.55 }}>
            {isQuizCorrect
              ? "✓ Chính xác! Từng hạt nhân phân rã ngẫu nhiên không biết trước, còn cả quần thể lớn giảm theo hàm mũ N(t) = N₀·2^(−t/T) và hoạt độ H(t) = λN(t) = H₀·2^(−t/T) (đơn vị Bq)."
              : "Chưa chính xác. Hãy bấm Bắt đầu và dừng ở mốc t = 2T để quan sát: sau mỗi chu kì T mẫu giảm đi một nửa số hạt hiện có, nên sau 2T mẫu còn 1/4 chứ không về 0."}
          </div>
        )}

        <div style={{ marginTop: "10px", fontSize: "12.5px", color: "#475569" }}>
          Tiến độ hoàn thành mục: Vận hành đồng hồ bán rã (≥ 1 s) {hasObservedDecay || timeSec >= 1 ? "✓" : "○"} · Trả lời đúng câu hỏi {isQuizCorrect ? "✓" : "○"}
          {hasChangedParam ? " · Đã thử thay đổi tham số ✓" : ""}
          {isComplete && <strong style={{ color: "#15803d" }}> — ✓ Đã hoàn thành!</strong>}
        </div>
      </div>
    </div>
  );
}

export default HalfLifeApparatusV3;
