"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useSyncLabProgress } from "@/lib/use-persisted-lab-state";
import { DigitalMeterStrip } from "../../core/readouts";
import { clampSimulationDt } from "../../core/types";
import { ApparatusViewportV3, type BuiltV3Scene } from "../../core/webgl-stage";
import {
  ALPHA_NOMINAL_RANGE_CM,
  createElectroscopeEngine,
  ELECTROSCOPE_ABSORBERS,
  ELECTROSCOPE_DISTANCE_SPEC,
  ELECTROSCOPE_SOURCES,
  type AbsorberSheetId,
  type ElectroscopeAction,
  type ElectroscopeSourceId,
  type KnobPolarity,
} from "../../physics/electroscope-engine";
import {
  ElectroscopeFallbackDiagram,
  type PhiSamplePoint,
} from "./ElectroscopeFallbackDiagram";
import { ElectroscopePovOverlay } from "./ElectroscopePovOverlay";
import { buildElectroscopeSceneRig, type ElectroscopeRigHandle } from "./geometry";
import {
  ELECTROSCOPE_CAMERA_PRESETS,
  ELECTROSCOPE_COMPONENTS,
  type ElectroscopeCameraMode,
} from "./parts";

export interface ElectroscopeApparatusV3Props {
  readonly onProgress?: (done: boolean) => void;
}

export function ElectroscopeApparatusV3({ onProgress }: ElectroscopeApparatusV3Props) {
  const [initialEngine] = useState(() => createElectroscopeEngine(20260251));
  const engineRef = useRef(initialEngine);
  const simStateRef = useRef(initialEngine.initialState);
  const rigRef = useRef<ElectroscopeRigHandle | null>(null);

  const [uiState, setUiState] = useState(() => initialEngine.initialState);
  const [phiHistory, setPhiHistory] = useState<readonly PhiSamplePoint[]>(() => [
    { t: 0, phi: initialEngine.initialState.data.leafAngleDeg },
  ]);
  const [activeCamera, setActiveCamera] = useState<ElectroscopeCameraMode>("overview");
  const [cutaway, setCutaway] = useState(false);
  const [exploded, setExploded] = useState(false);
  const [selectedPartId, setSelectedPartId] = useState<string | null>(null);
  const [testedCutoff, setTestedCutoff] = useState(false);

  const dispatch = useCallback((action: ElectroscopeAction) => {
    const next = engineRef.current.dispatch(simStateRef.current, action);
    simStateRef.current = next;
    rigRef.current?.updateFromState(next.data, next.clock);
    setUiState(next);

    if (action.type === "reset_all") {
      setPhiHistory([{ t: 0, phi: next.data.leafAngleDeg }]);
    } else if (action.type === "charge_knob") {
      setPhiHistory((prev) => [
        ...prev.slice(-79),
        { t: Number(next.clock.toFixed(2)), phi: next.data.leafAngleDeg },
      ]);
    }

    const d = next.data;
    if (d.shutterOpen && (d.diagnostics.blockedByAbsorber || d.diagnostics.outOfAirRange)) {
      setTestedCutoff(true);
    }
  }, []);

  // Unified real-time 60 FPS physics loop (keeps 3D WebGL, POV scope, and 2D SVG in lockstep)
  useEffect(() => {
    let rafId = 0;
    let lastMs = performance.now();
    let uiAccumSec = 0;
    let histAccumSec = 0;

    const tick = (nowMs: number) => {
      const dt = clampSimulationDt((nowMs - lastMs) / 1000);
      lastMs = nowMs;
      const next = engineRef.current.step(simStateRef.current, dt);
      simStateRef.current = next;
      uiAccumSec += dt;
      histAccumSec += dt;

      if (uiAccumSec >= 0.065) {
        uiAccumSec = 0;
        setUiState(next);
      }
      if (histAccumSec >= 0.25) {
        histAccumSec = 0;
        setPhiHistory((prev) => [
          ...prev.slice(-79),
          { t: Number(next.clock.toFixed(2)), phi: next.data.leafAngleDeg },
        ]);
      }
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, []);

  const buildScene = useCallback((): BuiltV3Scene => {
    const rig = buildElectroscopeSceneRig();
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
      getDynamicAnchors: () => rig.getDynamicAnchors(),
      disposeExtra: () => {
        rigRef.current = null;
      },
    };
  }, []);

  const data = uiState.data;
  const diag = data.diagnostics;
  const labCompleted =
    (data.leafAngleDeg < 34 && testedCutoff) || data.trialLogs.length >= 2;
  useSyncLabProgress(labCompleted, onProgress);

  const statusText = !data.shutterOpen
    ? "Cửa nguồn ĐÓNG · Lá vàng giữ điện tích ổn định (rò tự nhiên < 0,02°/s)"
    : diag.blockedByAbsorber
      ? `Chắn đứng bởi ${ELECTROSCOPE_ABSORBERS[data.absorber].label} · Ngừng ion hóa quanh núm đồng!`
      : diag.outOfAirRange
        ? `Ngoài tầm bay tia α (d = ${data.distanceCm.toFixed(1)} cm > 5,5 cm) · Ion không tới được núm đồng!`
        : `Đang ion hóa không khí · Dòng trung hòa I = ${diag.ionizationCurrentPa.toFixed(1)} pA`;

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
      <ApparatusViewportV3
        apparatusId="b25-electroscope"
        title="Tĩnh Điện Kế Lá Vàng Khảo Sát Tác Dụng Ion Hóa Của Tia Phóng Xạ (SGK Hình 25.1)"
        subtitle="Nạp điện tích cho quả cầu đồng, mở cửa nguồn α / β⁻ / γ, dịch chuyển khoảng cách d và gài giấy mỏng 0,1 mm hoặc nhôm 3 mm"
        cameraPresets={ELECTROSCOPE_CAMERA_PRESETS}
        activeCamera={activeCamera}
        onCameraChange={setActiveCamera}
        cutaway={cutaway}
        onCutawayChange={setCutaway}
        exploded={exploded}
        onExplodedChange={setExploded}
        components={ELECTROSCOPE_COMPONENTS}
        selectedPartId={selectedPartId}
        onSelectPart={setSelectedPartId}
        buildScene={buildScene}
        povTitle="Thị kính đọc vạch góc lá vàng φ(t) (±0,5°)"
        renderPovOverlay={() => <ElectroscopePovOverlay data={data} />}
        minHeightPx={420}
        statusBadges={
          <>
            <span
              style={{
                background: "rgba(15, 23, 42, 0.9)",
                border: "1px solid #38bdf8",
                borderRadius: "999px",
                padding: "3px 10px",
                fontSize: "11.5px",
                color: "#e0f2fe",
                fontWeight: 600,
              }}
            >
              Góc xòe φ = {data.leafAngleDeg.toFixed(1)}° · Q ={" "}
              {data.polarity === "negative" ? "−" : "+"}
              {data.chargeNc.toFixed(2)} nC
            </span>
            <span
              style={{
                background: "rgba(15, 23, 42, 0.9)",
                border: `1px solid ${diag.reachesKnob ? "#fbbf24" : "#334155"}`,
                borderRadius: "999px",
                padding: "3px 10px",
                fontSize: "11.5px",
                color: diag.reachesKnob ? "#fde68a" : "#cbd5e1",
              }}
            >
              {statusText}
            </span>
          </>
        }
        fallbackDiagram={
          <ElectroscopeFallbackDiagram
            data={data}
            cutaway={cutaway}
            selectedPartId={selectedPartId}
            onSelectPart={setSelectedPartId}
            phiHistory={phiHistory}
          />
        }
      />

      <DigitalMeterStrip
        items={[
          {
            label: "Góc xòe lá vàng φ",
            value: data.leafAngleDeg.toFixed(1),
            unit: "độ (°)",
            tone: data.leafAngleDeg > 25 ? "ok" : data.leafAngleDeg > 5 ? "warn" : "default",
          },
          {
            label: "Tốc độ xẹp dφ/dt",
            value: diag.dischargeRateDegPerSec.toFixed(3),
            unit: "°/s",
            tone: diag.reachesKnob ? "warn" : "accent",
          },
          {
            label: "Dòng ion hóa thu được",
            value: diag.ionizationCurrentPa.toFixed(1),
            unit: "pA",
            tone: diag.reachesKnob ? "accent" : "default",
          },
          {
            label: "Khoảng cách nguồn d",
            value: data.distanceCm.toFixed(1),
            unit: "cm",
            tone: data.source === "po210_alpha" && data.distanceCm > 5.5 ? "warn" : "default",
          },
          {
            label: "Đồng hồ bấm giây",
            value: data.stopwatchSec.toFixed(1),
            unit: "s",
            tone: data.stopwatchRunning ? "ok" : "default",
          },
        ]}
      />

      {/* Instrument Control Console */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))",
          gap: "12px",
          background: "#0f172a",
          border: "1px solid #1e293b",
          borderRadius: "12px",
          padding: "14px",
          color: "#f8fafc",
        }}
      >
        {/* Column 1: Charging, Shutter & Stopwatch */}
        <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
          <div style={{ fontSize: "12.5px", fontWeight: 700, color: "#38bdf8" }}>
            1. Nạp điện tích &amp; Điều khiển cửa nguồn
          </div>

          <div style={{ display: "flex", flexWrap: "wrap", gap: "8px" }}>
            <button
              type="button"
              data-testid="electroscope-charge-btn"
              onClick={() => dispatch({ type: "charge_knob" })}
              style={{
                padding: "7px 12px",
                borderRadius: "8px",
                border: "1px solid #eab308",
                background: "#713f12",
                color: "#fef9c3",
                fontWeight: 700,
                fontSize: "12.5px",
                cursor: "pointer",
              }}
            >
              ⚡ Nạp điện tích ban đầu (φ = 42°)
            </button>

            <button
              type="button"
              data-testid="electroscope-shutter-btn"
              onClick={() => dispatch({ type: "set_shutter", open: !data.shutterOpen })}
              style={{
                padding: "7px 12px",
                borderRadius: "8px",
                border: data.shutterOpen ? "1px solid #22c55e" : "1px solid #f59e0b",
                background: data.shutterOpen ? "#14532d" : "#1e293b",
                color: "#f8fafc",
                fontWeight: 700,
                fontSize: "12.5px",
                cursor: "pointer",
              }}
            >
              {data.shutterOpen ? "🔓 Cửa nguồn: ĐANG MỞ" : "🔒 Mở cửa trập nguồn phóng xạ"}
            </button>
          </div>

          <div style={{ display: "flex", gap: "6px", alignItems: "center", flexWrap: "wrap" }}>
            <span style={{ fontSize: "12px", color: "#94a3b8" }}>Dấu điện tích núm đồng:</span>
            {(["negative", "positive"] as KnobPolarity[]).map((pol) => (
              <button
                key={pol}
                type="button"
                onClick={() => dispatch({ type: "set_polarity", polarity: pol })}
                style={{
                  padding: "4px 10px",
                  borderRadius: "6px",
                  fontSize: "11.5px",
                  cursor: "pointer",
                  border: data.polarity === pol ? "1px solid #38bdf8" : "1px solid #334155",
                  background: data.polarity === pol ? "#0369a1" : "#1e293b",
                  color: "#f8fafc",
                }}
              >
                {pol === "negative" ? "−Q (Thanh Êbônit)" : "+Q (Thanh thủy tinh)"}
              </button>
            ))}
          </div>

          <div style={{ display: "flex", flexWrap: "wrap", gap: "6px", paddingTop: "4px" }}>
            <button
              type="button"
              onClick={() => dispatch({ type: "toggle_stopwatch" })}
              style={{
                padding: "5px 10px",
                borderRadius: "6px",
                fontSize: "12px",
                cursor: "pointer",
                border: "1px solid #10b981",
                background: data.stopwatchRunning ? "#065f46" : "#1e293b",
                color: "#d1fae5",
                fontWeight: 600,
              }}
            >
              {data.stopwatchRunning ? "⏸ Dừng bấm giây" : "⏱ Bấm giây"}
            </button>
            <button
              type="button"
              onClick={() => dispatch({ type: "reset_stopwatch" })}
              style={{
                padding: "5px 10px",
                borderRadius: "6px",
                fontSize: "12px",
                cursor: "pointer",
                border: "1px solid #475569",
                background: "#1e293b",
                color: "#cbd5e1",
              }}
            >
              Đặt lại 0,0 s
            </button>
            <button
              type="button"
              onClick={() => dispatch({ type: "record_trial" })}
              style={{
                padding: "5px 10px",
                borderRadius: "6px",
                fontSize: "12px",
                cursor: "pointer",
                border: "1px solid #38bdf8",
                background: "#0c4a6e",
                color: "#e0f2fe",
                fontWeight: 600,
              }}
            >
              + Ghi vào nhật ký đo
            </button>
          </div>
        </div>

        {/* Column 2: Source, Distance d & Absorber Slot */}
        <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
          <div style={{ fontSize: "12.5px", fontWeight: 700, color: "#38bdf8" }}>
            2. Nguồn phóng xạ, Khoảng cách d &amp; Khe tấm chắn
          </div>

          <div style={{ display: "flex", flexWrap: "wrap", gap: "6px" }}>
            {(Object.keys(ELECTROSCOPE_SOURCES) as ElectroscopeSourceId[]).map((srcId) => {
              const meta = ELECTROSCOPE_SOURCES[srcId];
              const active = data.source === srcId;
              return (
                <button
                  key={srcId}
                  type="button"
                  data-testid={`electroscope-src-${srcId}`}
                  onClick={() => dispatch({ type: "set_source", source: srcId })}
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
                  {meta.symbol} ({srcId === "po210_alpha" ? "α" : srcId === "sr90_beta" ? "β⁻" : "γ"})
                </button>
              );
            })}
          </div>

          <label style={{ fontSize: "12px", color: "#cbd5e1" }}>
            Khoảng cách nguồn – núm đồng <strong>d = {data.distanceCm.toFixed(1)} cm</strong>{" "}
            <span style={{ color: "#94a3b8" }}>
              (Tầm bay α chuẩn ≈ {ALPHA_NOMINAL_RANGE_CM.toFixed(1)} cm)
            </span>
            <input
              type="range"
              data-testid="electroscope-distance-slider"
              min={ELECTROSCOPE_DISTANCE_SPEC.min}
              max={ELECTROSCOPE_DISTANCE_SPEC.max}
              step={ELECTROSCOPE_DISTANCE_SPEC.step}
              value={data.distanceCm}
              onChange={(e) =>
                dispatch({ type: "set_distance_cm", distanceCm: Number(e.target.value) })
              }
              style={{ width: "100%", marginTop: "4px" }}
            />
          </label>

          <div style={{ display: "flex", flexWrap: "wrap", gap: "6px", alignItems: "center" }}>
            <span style={{ fontSize: "12px", color: "#94a3b8" }}>Khe tấm chắn:</span>
            {(Object.keys(ELECTROSCOPE_ABSORBERS) as AbsorberSheetId[]).map((absId) => {
              const active = data.absorber === absId;
              return (
                <button
                  key={absId}
                  type="button"
                  data-testid={`electroscope-abs-${absId}`}
                  onClick={() => dispatch({ type: "set_absorber", absorber: absId })}
                  style={{
                    padding: "5px 9px",
                    borderRadius: "6px",
                    fontSize: "11.5px",
                    fontWeight: active ? 700 : 500,
                    cursor: "pointer",
                    border: active ? "1px solid #fbbf24" : "1px solid #334155",
                    background: active ? "#78350f" : "#1e293b",
                    color: active ? "#fef3c7" : "#e2e8f0",
                  }}
                >
                  {ELECTROSCOPE_ABSORBERS[absId].label}
                </button>
              );
            })}
          </div>

          <div style={{ fontSize: "11.5px", color: "#94a3b8", lineHeight: 1.45 }}>
            {ELECTROSCOPE_SOURCES[data.source].specificIonizationLabel} ·{" "}
            {ELECTROSCOPE_SOURCES[data.source].rangeAirLabel}.
          </div>
        </div>
      </div>

      {/* Recorded Trial Comparison Table */}
      {data.trialLogs.length > 0 && (
        <div
          style={{
            background: "#0f172a",
            border: "1px solid #1e293b",
            borderRadius: "10px",
            padding: "10px 14px",
            overflowX: "auto",
          }}
        >
          <div style={{ fontSize: "12px", fontWeight: 700, color: "#38bdf8", marginBottom: "6px" }}>
            Nhật ký đối chiếu tốc độ phóng điện tĩnh điện kế
          </div>
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "12px", color: "#e2e8f0" }}>
            <thead>
              <tr style={{ borderBottom: "1px solid #334155", textAlign: "left", color: "#94a3b8" }}>
                <th style={{ padding: "4px 8px" }}>#</th>
                <th style={{ padding: "4px 8px" }}>Nguồn</th>
                <th style={{ padding: "4px 8px" }}>d (cm)</th>
                <th style={{ padding: "4px 8px" }}>Tấm chắn</th>
                <th style={{ padding: "4px 8px" }}>Góc φ (°)</th>
                <th style={{ padding: "4px 8px" }}>dφ/dt (°/s)</th>
                <th style={{ padding: "4px 8px" }}>t bấm giây (s)</th>
              </tr>
            </thead>
            <tbody>
              {data.trialLogs.map((row) => (
                <tr key={row.id} style={{ borderBottom: "1px solid #1e293b" }}>
                  <td style={{ padding: "4px 8px" }}>{row.id}</td>
                  <td style={{ padding: "4px 8px" }}>{ELECTROSCOPE_SOURCES[row.source].symbol}</td>
                  <td style={{ padding: "4px 8px" }}>{row.distanceCm.toFixed(1)}</td>
                  <td style={{ padding: "4px 8px" }}>{ELECTROSCOPE_ABSORBERS[row.absorber].label}</td>
                  <td style={{ padding: "4px 8px" }}>{row.leafAngleDeg.toFixed(1)}°</td>
                  <td style={{ padding: "4px 8px", color: "#fbbf24" }}>
                    {row.dischargeRateDegPerSec.toFixed(3)}
                  </td>
                  <td style={{ padding: "4px 8px" }}>{row.stopwatchSec.toFixed(1)} s</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

export default ElectroscopeApparatusV3;
