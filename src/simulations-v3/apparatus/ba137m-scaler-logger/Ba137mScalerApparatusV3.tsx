"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useSyncLabProgress } from "@/lib/use-persisted-lab-state";
import { DigitalMeterStrip } from "../../core/readouts";
import { clampSimulationDt } from "../../core/types";
import { ApparatusViewportV3, type BuiltV3Scene } from "../../core/webgl-stage";
import {
  analyzeHalfActivityFromRows,
  computeLnActivityRegression,
  createBa137mScalerEngine,
  SCALER_TIMESTAMPS_SEC,
  type Ba137mScalerAction,
  type ScalerSampleMode,
} from "../../physics/ba137m-scaler-engine";
import { Ba137mScalerFallbackDiagram } from "./Ba137mScalerFallbackDiagram";
import { Ba137mScalerPovOverlay } from "./Ba137mScalerPovOverlay";
import { buildBa137mScalerSceneRig, type Ba137mScalerRigHandle } from "./geometry";
import {
  BA137M_SCALER_CAMERA_PRESETS,
  BA137M_SCALER_COMPONENTS,
  type Ba137mScalerCameraMode,
} from "./parts";
import { ScalerDecayPlots } from "./ScalerDecayPlots";

export interface Ba137mScalerApparatusV3Props {
  readonly onProgress?: (done: boolean) => void;
}

export function Ba137mScalerApparatusV3({ onProgress }: Ba137mScalerApparatusV3Props) {
  const [initialEngine] = useState(() => createBa137mScalerEngine(20260252));
  const engineRef = useRef(initialEngine);
  const simStateRef = useRef(initialEngine.initialState);
  const rigRef = useRef<Ba137mScalerRigHandle | null>(null);

  const [uiState, setUiState] = useState(() => initialEngine.initialState);
  const [activeCamera, setActiveCamera] = useState<Ba137mScalerCameraMode>("overview");
  const [cutaway, setCutaway] = useState(false);
  const [exploded, setExploded] = useState(false);
  const [selectedPartId, setSelectedPartId] = useState<string | null>(null);

  const dispatch = useCallback((action: Ba137mScalerAction) => {
    const next = engineRef.current.dispatch(simStateRef.current, action);
    simStateRef.current = next;
    rigRef.current?.updateFromState(next.data, next.clock);
    setUiState(next);
  }, []);

  useEffect(() => {
    let rafId = 0;
    let lastMs = performance.now();
    let uiAccum = 0;

    const tick = (nowMs: number) => {
      const dt = clampSimulationDt((nowMs - lastMs) / 1000);
      lastMs = nowMs;
      simStateRef.current = engineRef.current.step(simStateRef.current, dt);
      uiAccum += dt;
      if (uiAccum >= 0.075) {
        uiAccum = 0;
        setUiState(simStateRef.current);
      }
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, []);

  const buildScene = useCallback((): BuiltV3Scene => {
    const rig = buildBa137mScalerSceneRig();
    rigRef.current = rig;
    rig.updateFromState(simStateRef.current.data, simStateRef.current.clock);
    return {
      root: rig.root,
      onFrame: (_dt, elapsedSec) => {
        rig.updateFromState(simStateRef.current.data, elapsedSec);
      },
      setCutaway: (enabled) => rig.setCutaway(enabled),
      setExploded: (amount) => rig.setExploded(amount),
      setSelectedPart: (partId) => rig.setSelectedPart(partId),
      disposeExtra: () => {
        rigRef.current = null;
      },
    };
  }, []);

  const data = uiState.data;
  const plotSeries = useMemo(
    () => data.rows.map((r) => ({ t: r.t, h: r.displayedActivityBq })),
    [data.rows],
  );
  const halfAnalysis = useMemo(() => analyzeHalfActivityFromRows(plotSeries), [plotSeries]);
  const lnRegression = useMemo(() => computeLnActivityRegression(plotSeries), [plotSeries]);

  const completed = data.rows.length >= 3 && halfAnalysis !== null;
  useSyncLabProgress(completed, onProgress);

  const nextTimestamp =
    data.nextStepIndex < SCALER_TIMESTAMPS_SEC.length
      ? SCALER_TIMESTAMPS_SEC[data.nextStepIndex]
      : null;

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
      <ApparatusViewportV3
        apparatusId="b25-ba137m-scaler"
        title="Trạm Thực Hành Bộ Sinh Đồng Vị ¹³⁷ᵐBa, Máy Đếm Xung Scaler-Timer & Xử Lí Bảng 25.1"
        subtitle="Đo phông bức xạ nền, rửa giải đồng vị vào tháp chì GM, thu nhận H(t) và xác định chu kì bán rã T từ H₀/2 & ln H(t)"
        cameraPresets={BA137M_SCALER_CAMERA_PRESETS}
        activeCamera={activeCamera}
        onCameraChange={setActiveCamera}
        cutaway={cutaway}
        onCutawayChange={setCutaway}
        exploded={exploded}
        onExplodedChange={setExploded}
        components={BA137M_SCALER_COMPONENTS}
        selectedPartId={selectedPartId}
        onSelectPart={setSelectedPartId}
        buildScene={buildScene}
        povTitle="Mặt máy đếm xung LED 7 thanh Scaler-Timer"
        renderPovOverlay={() => <Ba137mScalerPovOverlay data={data} />}
        minHeightPx={420}
        statusBadges={
          <>
            <span
              style={{
                background: "rgba(15, 23, 42, 0.9)",
                border: "1px solid #4ade80",
                borderRadius: "999px",
                padding: "3px 10px",
                fontSize: "11.5px",
                color: "#dcfce7",
                fontWeight: 600,
              }}
            >
              H(t) thực = {data.currentNetBq.toFixed(1)} Bq · t = {data.sampleElapsedSec.toFixed(0)} s
            </span>
            <span
              style={{
                background: "rgba(15, 23, 42, 0.9)",
                border: "1px solid #38bdf8",
                borderRadius: "999px",
                padding: "3px 10px",
                fontSize: "11.5px",
                color: "#e0f2fe",
              }}
            >
              Phông nền: {data.backgroundBq.toFixed(1)} Bq ({data.backgroundCounts} ±{" "}
              {Math.sqrt(data.backgroundCounts).toFixed(1)} xung/{data.gateSec}s) ·{" "}
              {data.subtractBackground ? "ĐÃ TRỪ PHÔNG" : "CHƯA TRỪ PHÔNG"}
            </span>
          </>
        }
        fallbackDiagram={
          <Ba137mScalerFallbackDiagram
            data={data}
            cutaway={cutaway}
            selectedPartId={selectedPartId}
            onSelectPart={setSelectedPartId}
          />
        }
      />

      <DigitalMeterStrip
        items={[
          {
            label: "Hoạt độ tức thời H(t)",
            value: data.currentNetBq.toFixed(1),
            unit: "Bq",
            tone: "ok",
          },
          {
            label: "Nửa hoạt độ đầu H₀/2",
            value: halfAnalysis ? halfAnalysis.halfActivityBq.toFixed(1) : "75.5",
            unit: "Bq",
            tone: "warn",
          },
          {
            label: "Ước lượng chu kì T (H₀/2)",
            value: halfAnalysis ? halfAnalysis.linearHalfLifeSec.toFixed(1) : "—",
            unit: "s",
            tone: "accent",
          },
          {
            label: "Số mốc đã ghi",
            value: `${data.rows.length}/${SCALER_TIMESTAMPS_SEC.length}`,
            unit: "mốc",
            tone: data.rows.length === SCALER_TIMESTAMPS_SEC.length ? "ok" : "default",
          },
        ]}
      />

      {/* Experiment Control Bar */}
      <div
        style={{
          background: "#0f172a",
          border: "1px solid #1e293b",
          borderRadius: "12px",
          padding: "12px 14px",
          display: "flex",
          flexDirection: "column",
          gap: "10px",
        }}
      >
        <div style={{ display: "flex", flexWrap: "wrap", gap: "8px", alignItems: "center" }}>
          <span style={{ fontSize: "12px", color: "#94a3b8", fontWeight: 600 }}>Chế độ mẫu đo:</span>
          {(
            [
              ["sgk_25_1", "Mẫu chuẩn Bảng 25.1 SGK (H₀ = 151 Bq, T ≈ 39,5 s)"],
              ["ba137m_lab", "Mẫu thực hành ¹³⁷ᵐBa rửa giải (T = 153 s, thống kê Poisson)"],
            ] as readonly [ScalerSampleMode, string][]
          ).map(([mId, label]) => {
            const active = data.mode === mId;
            return (
              <button
                key={mId}
                type="button"
                data-testid={`scaler-mode-${mId}`}
                onClick={() => dispatch({ type: "set_mode", mode: mId })}
                style={{
                  padding: "6px 11px",
                  borderRadius: "8px",
                  fontSize: "12px",
                  fontWeight: active ? 700 : 500,
                  cursor: "pointer",
                  border: active ? "1px solid #38bdf8" : "1px solid #334155",
                  background: active ? "#0284c7" : "#1e293b",
                  color: "#f8fafc",
                }}
              >
                {label}
              </button>
            );
          })}
        </div>

        <div style={{ display: "flex", flexWrap: "wrap", gap: "8px", alignItems: "center" }}>
          <button
            type="button"
            onClick={() => dispatch({ type: "measure_background" })}
            style={{
              padding: "6px 11px",
              borderRadius: "7px",
              fontSize: "12px",
              cursor: "pointer",
              border: "1px solid #475569",
              background: "#1e293b",
              color: "#e2e8f0",
            }}
          >
            1. Đo lại phông nền tự nhiên
          </button>

          <button
            type="button"
            onClick={() => dispatch({ type: "elute_and_place_sample" })}
            style={{
              padding: "6px 11px",
              borderRadius: "7px",
              fontSize: "12px",
              cursor: "pointer",
              border: "1px solid #eab308",
              background: "#713f12",
              color: "#fef9c3",
              fontWeight: 600,
            }}
          >
            💧 2. Rửa giải mẫu mới (t = 0 s)
          </button>

          <button
            type="button"
            data-testid="scaler-step-next"
            disabled={nextTimestamp === null}
            onClick={() => dispatch({ type: "step_next_timestamp" })}
            style={{
              padding: "6px 12px",
              borderRadius: "7px",
              fontSize: "12px",
              fontWeight: 700,
              cursor: nextTimestamp === null ? "not-allowed" : "pointer",
              border: "1px solid #22c55e",
              background: nextTimestamp === null ? "#1e293b" : "#14532d",
              color: nextTimestamp === null ? "#64748b" : "#dcfce7",
            }}
          >
            {nextTimestamp !== null
              ? `+ Đo mốc t = ${nextTimestamp} s`
              : "Đã thu đủ 8 mốc thời gian"}
          </button>

          <button
            type="button"
            data-testid="scaler-acquire-all"
            onClick={() => dispatch({ type: "acquire_all_timestamps" })}
            style={{
              padding: "6px 11px",
              borderRadius: "7px",
              fontSize: "12px",
              fontWeight: 600,
              cursor: "pointer",
              border: "1px solid #38bdf8",
              background: "#0c4a6e",
              color: "#e0f2fe",
            }}
          >
            ⚡ Thu thập đủ 8 mốc Bảng 25.1
          </button>

          <button
            type="button"
            onClick={() => dispatch({ type: "toggle_live_clock" })}
            style={{
              padding: "6px 11px",
              borderRadius: "7px",
              fontSize: "12px",
              cursor: "pointer",
              border: "1px solid #10b981",
              background: data.liveClockRunning ? "#065f46" : "#1e293b",
              color: "#d1fae5",
            }}
          >
            {data.liveClockRunning ? "⏸ Dừng quét tự động" : "▶ Quét thời gian thực (12×)"}
          </button>

          <button
            type="button"
            data-testid="scaler-toggle-bg-sub"
            aria-pressed={data.subtractBackground}
            onClick={() => dispatch({ type: "toggle_subtract_background" })}
            style={{
              padding: "6px 11px",
              borderRadius: "7px",
              fontSize: "12px",
              cursor: "pointer",
              border: data.subtractBackground ? "1px solid #4ade80" : "1px solid #f59e0b",
              background: data.subtractBackground ? "#052e16" : "#78350f",
              color: "#f8fafc",
            }}
          >
            {data.subtractBackground ? "Trừ phông nền: BẬT" : "Trừ phông nền: TẮT"}
          </button>
        </div>
      </div>

      {/* Dual H(t) and ln H(t) Interactive Data Logger Plots */}
      <ScalerDecayPlots
        rows={data.rows}
        halfAnalysis={halfAnalysis}
        lnRegression={lnRegression}
        isSgkMode={data.mode === "sgk_25_1" && data.subtractBackground}
      />

      {/* Measurement Data Logger Table (8 timestamps + Poisson +/-sqrt(N)) */}
      <div
        style={{
          background: "#0f172a",
          border: "1px solid #1e293b",
          borderRadius: "10px",
          padding: "10px 14px",
          overflowX: "auto",
        }}
      >
        <div style={{ fontSize: "12.5px", fontWeight: 700, color: "#38bdf8", marginBottom: "6px" }}>
          Bảng số liệu thực hành (Cửa đếm Δt = {data.gateSec} s · Sai số thống kê đếm xung ±√N)
        </div>
        <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "12px", color: "#e2e8f0" }}>
          <thead>
            <tr style={{ borderBottom: "1px solid #334155", textAlign: "left", color: "#94a3b8" }}>
              <th style={{ padding: "5px 8px" }}>t (s)</th>
              <th style={{ padding: "5px 8px" }}>Xung thô N ± √N</th>
              <th style={{ padding: "5px 8px" }}>H_ròng (Bq)</th>
              <th style={{ padding: "5px 8px" }}>H hiển thị ± σ_H (Bq)</th>
              <th style={{ padding: "5px 8px" }}>ln H(t)</th>
            </tr>
          </thead>
          <tbody>
            {data.rows.map((r) => {
              const inBracket =
                halfAnalysis !== null &&
                (r.t === halfAnalysis.bracketFromSec || r.t === halfAnalysis.bracketToSec);
              return (
                <tr
                  key={r.t}
                  style={{
                    borderBottom: "1px solid #1e293b",
                    background: inBracket ? "rgba(56, 189, 248, 0.08)" : "transparent",
                  }}
                >
                  <td style={{ padding: "5px 8px", fontWeight: 700 }}>{r.t}</td>
                  <td style={{ padding: "5px 8px", fontFamily: "monospace" }}>
                    {r.grossCounts} ± {r.poissonSigmaCounts.toFixed(1)}
                  </td>
                  <td style={{ padding: "5px 8px", color: "#4ade80", fontWeight: 700 }}>
                    {r.netActivityBq}
                  </td>
                  <td style={{ padding: "5px 8px", fontFamily: "monospace" }}>
                    {r.displayedActivityBq} ± {r.sigmaActivityBq.toFixed(2)}
                  </td>
                  <td style={{ padding: "5px 8px", fontFamily: "monospace", color: "#fde047" }}>
                    {r.lnDisplayedH.toFixed(3)}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default Ba137mScalerApparatusV3;
