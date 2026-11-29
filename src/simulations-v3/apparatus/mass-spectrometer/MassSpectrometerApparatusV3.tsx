"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { usePersistedLabState, useSyncLabProgress } from "@/lib/use-persisted-lab-state";
import { DigitalMeterStrip } from "../../core/readouts";
import { clampParameter } from "../../core/types";
import { ApparatusViewportV3 } from "../../core/webgl-stage";
import {
  getMassSpecElement,
  MASS_SPEC_ELEMENTS,
  MASS_SPEC_LIMITS,
  simulateMassSpectrometer,
  type MassSpecElementSymbol,
} from "../../physics/mass-spectrometer-engine";
import { buildMassSpectrometerScene, type MassSpecLiveSceneConfig } from "./geometry";
import { MassSpectrometerFallbackDiagram } from "./MassSpectrometerFallbackDiagram";
import { MassSpectrometerReadoutPanels } from "./MassSpectrometerReadoutPanels";
import {
  MASS_SPEC_CAMERA_PRESETS,
  MASS_SPECTROMETER_COMPONENTS,
  type MassSpecCameraMode,
} from "./parts";

const POV_PEAK_HEX = ["#38bdf8", "#4ade80", "#fbbf24", "#fb7185"] as const;

interface PersistedMassSpecState {
  readonly symbol: MassSpecElementSymbol;
  readonly acceleratingVoltageKV: number;
  readonly electricFieldKVPerM: number;
  readonly wienMagneticT: number;
  readonly analyzingMagneticT: number;
  readonly includeTrace: boolean;
  readonly selectedA: number | null;
  readonly seed: number;
  readonly exploredSymbols: readonly MassSpecElementSymbol[];
}

const DEFAULT_NE = getMassSpecElement("Ne");
const INITIAL_STATE: PersistedMassSpecState = {
  symbol: "Ne",
  acceleratingVoltageKV: DEFAULT_NE.recommendedPreset.acceleratingVoltageKV,
  electricFieldKVPerM: DEFAULT_NE.recommendedPreset.electricFieldKVPerM,
  wienMagneticT: DEFAULT_NE.recommendedPreset.wienMagneticT,
  analyzingMagneticT: DEFAULT_NE.recommendedPreset.analyzingMagneticT,
  includeTrace: false,
  selectedA: 20,
  seed: 202621,
  exploredSymbols: ["Ne"],
};

const VALID_SYMBOLS = new Set<MassSpecElementSymbol>(["H", "C", "O", "Ne", "Si", "Fe", "Au", "U"]);

function parseMassSpecState(raw: unknown, fallback: PersistedMassSpecState): PersistedMassSpecState {
  if (!raw || typeof raw !== "object") return fallback;
  const r = raw as Record<string, unknown>;
  const sym =
    typeof r.symbol === "string" && VALID_SYMBOLS.has(r.symbol as MassSpecElementSymbol)
      ? (r.symbol as MassSpecElementSymbol)
      : fallback.symbol;
  const explored = Array.isArray(r.exploredSymbols)
    ? (r.exploredSymbols.filter(
        (x): x is MassSpecElementSymbol =>
          typeof x === "string" && VALID_SYMBOLS.has(x as MassSpecElementSymbol),
      ) as MassSpecElementSymbol[])
    : fallback.exploredSymbols;

  return {
    symbol: sym,
    acceleratingVoltageKV: clampParameter(
      Number(r.acceleratingVoltageKV ?? fallback.acceleratingVoltageKV),
      MASS_SPEC_LIMITS.acceleratingVoltageKV.min,
      MASS_SPEC_LIMITS.acceleratingVoltageKV.max,
    ),
    electricFieldKVPerM: clampParameter(
      Number(r.electricFieldKVPerM ?? fallback.electricFieldKVPerM),
      MASS_SPEC_LIMITS.electricFieldKVPerM.min,
      MASS_SPEC_LIMITS.electricFieldKVPerM.max,
    ),
    wienMagneticT: clampParameter(
      Number(r.wienMagneticT ?? fallback.wienMagneticT),
      MASS_SPEC_LIMITS.wienMagneticT.min,
      MASS_SPEC_LIMITS.wienMagneticT.max,
    ),
    analyzingMagneticT: clampParameter(
      Number(r.analyzingMagneticT ?? fallback.analyzingMagneticT),
      MASS_SPEC_LIMITS.analyzingMagneticT.min,
      MASS_SPEC_LIMITS.analyzingMagneticT.max,
    ),
    includeTrace: Boolean(r.includeTrace),
    selectedA: typeof r.selectedA === "number" && Number.isFinite(r.selectedA) ? r.selectedA : null,
    seed: typeof r.seed === "number" && Number.isFinite(r.seed) ? Math.floor(r.seed) : fallback.seed,
    exploredSymbols: explored.length > 0 ? explored : [sym],
  };
}

export interface MassSpectrometerApparatusV3Props {
  readonly mode?: "isotopes" | "size_table" | "full";
  readonly onProgress?: (done: boolean) => void;
}

export function MassSpectrometerApparatusV3({
  mode = "full",
  onProgress,
}: MassSpectrometerApparatusV3Props) {
  const storageKey = `b21-mass-spectrometer-v3-${mode}`;
  const [state, setState, resetState] = usePersistedLabState(
    storageKey,
    INITIAL_STATE,
    parseMassSpecState,
  );

  const [activeCamera, setActiveCamera] = useState<MassSpecCameraMode>("cutaway");
  const [cutaway, setCutaway] = useState(true);
  const [selectedPartId, setSelectedPartId] = useState<string | null>(null);
  const [beamRunning, setBeamRunning] = useState(true);

  const simResult = useMemo(
    () =>
      simulateMassSpectrometer({
        symbol: state.symbol,
        acceleratingVoltageKV: state.acceleratingVoltageKV,
        electricFieldKVPerM: state.electricFieldKVPerM,
        wienMagneticT: state.wienMagneticT,
        analyzingMagneticT: state.analyzingMagneticT,
        includeTraceIsotopes: state.includeTrace,
        seed: state.seed,
      }),
    [state],
  );

  const selectedPeak = useMemo(
    () =>
      simResult.peaks.find((p) => p.isotope.a === state.selectedA) ??
      simResult.peaks[0],
    [simResult.peaks, state.selectedA],
  );

  const isDone = state.exploredSymbols.length >= 2;
  useSyncLabProgress(isDone, onProgress);

  const handleLoadElement = useCallback(
    (sym: MassSpecElementSymbol) => {
      const profile = getMassSpecElement(sym);
      setState((prev) => ({
        ...prev,
        symbol: sym,
        ...profile.recommendedPreset,
        selectedA: profile.representativeA,
        exploredSymbols: prev.exploredSymbols.includes(sym)
          ? prev.exploredSymbols
          : [...prev.exploredSymbols, sym],
      }));
    },
    [setState],
  );

  const liveConfigRef = useRef<MassSpecLiveSceneConfig>({
    simResult,
    beamRunning,
    highlightedA: selectedPeak ? selectedPeak.isotope.a : null,
  });
  useEffect(() => {
    liveConfigRef.current = {
      simResult,
      beamRunning,
      highlightedA: selectedPeak ? selectedPeak.isotope.a : null,
    };
  }, [simResult, beamRunning, selectedPeak]);

  const buildScene = useCallback(() => buildMassSpectrometerScene(liveConfigRef), []);

  const renderPovOverlay = useCallback(() => {
    const peaks = simResult.peaks;
    const firstPk = peaks[0];
    const lastPk = peaks[peaks.length - 1];
    const minPos = firstPk ? firstPk.collectorPositionCm : 10;
    const maxPos = lastPk ? lastPk.collectorPositionCm : 20;
    const span = Math.max(0.4, maxPos - minPos);
    const deltaXCm = peaks.length >= 2 && firstPk && lastPk ? lastPk.collectorPositionCm - firstPk.collectorPositionCm : 0;

    const mapPlateX = (posCm: number) => {
      if (peaks.length <= 1) return 118;
      return 34 + ((posCm - minPos) / span) * 168;
    };

    const xFirst = firstPk ? mapPlateX(firstPk.collectorPositionCm) : 44;
    const xLast = lastPk ? mapPlateX(lastPk.collectorPositionCm) : 192;

    return (
      <div style={{ display: "grid", gap: "6px", fontSize: "11px", color: "#e2e8f0" }}>
        <svg viewBox="0 0 236 116" style={{ width: "100%", height: "auto", display: "block" }}>
          <rect x="2" y="2" width="232" height="112" rx="6" fill="#030914" stroke="#1e293b" />
          {/* Millimeter scale ticks along photographic plate */}
          <line x1="16" y1="84" x2="220" y2="84" stroke="#475569" strokeWidth="1" />
          {Array.from({ length: 21 }, (_, i) => {
            const tx = 18 + i * 10;
            const major = i % 5 === 0;
            return (
              <line
                key={i}
                x1={tx}
                y1="84"
                x2={tx}
                y2={major ? "91" : "88"}
                stroke="#64748b"
                strokeWidth={major ? "1.1" : "0.8"}
              />
            );
          })}

          {/* Caliper Δx = 2·Δm·v/(q·B) */}
          {peaks.length >= 2 && (
            <g>
              <line x1={xFirst} y1="22" x2={xLast} y2="22" stroke="#fde047" strokeWidth="1.4" />
              <line x1={xFirst} y1="17" x2={xFirst} y2="27" stroke="#fde047" strokeWidth="1.4" />
              <line x1={xLast} y1="17" x2={xLast} y2="27" stroke="#fde047" strokeWidth="1.4" />
              <text x={(xFirst + xLast) / 2} y="14" textAnchor="middle" fill="#fde047" fontSize="9.6" fontWeight="800">
                Δx = {deltaXCm.toFixed(2)} cm
              </text>
            </g>
          )}

          {/* High-contrast photographic mass-spectrum lines */}
          {peaks.map((pk, idx) => {
            const px = peaks.length === 3 && idx === 1
              ? (xFirst + xLast) / 2
              : peaks.length === 4
                ? 30 + idx * 58
                : mapPlateX(pk.collectorPositionCm);
            const col = POV_PEAK_HEX[idx % POV_PEAK_HEX.length];
            const lineW = pk.expectedIntensityPct > 50 ? 4.2 : pk.expectedIntensityPct > 3 ? 2.8 : 1.8;
            return (
              <g key={pk.isotope.a}>
                <line
                  x1={px}
                  y1="30"
                  x2={px}
                  y2="82"
                  stroke={col}
                  strokeWidth={lineW + 3}
                  strokeOpacity="0.24"
                  strokeLinecap="round"
                />
                <line
                  x1={px}
                  y1="31"
                  x2={px}
                  y2="82"
                  stroke={col}
                  strokeWidth={lineW}
                  strokeLinecap="round"
                />
                <text x={px} y="105" textAnchor="middle" fill={col} fontSize="9.5" fontWeight="800">
                  {pk.isotope.label}
                </text>
              </g>
            );
          })}
        </svg>
        <div style={{ color: "#bae6fd", lineHeight: 1.35 }}>
          {peaks.length >= 2 ? (
            <>
              Thước kẹp tách vạch: <strong>Δx = 2·Δm·v/(q·B) = {deltaXCm.toFixed(2)} cm</strong>
            </>
          ) : (
            <>
              Đơn đồng vị bền: <strong>D = 2R = {firstPk ? firstPk.collectorPositionCm.toFixed(2) : "—"} cm</strong>
            </>
          )}
        </div>
      </div>
    );
  }, [simResult.peaks]);

  const hasTraceOption = simResult.element.isotopes.some((i) => i.isTrace);

  return (
    <div data-testid="mass-spectrometer-v3" style={{ display: "grid", gap: "14px", minWidth: 0 }}>
      {/* Khay nạp 8 mẫu nguyên tố tự nhiên (H, C, O, Ne, Si, Fe, Au, U) */}
      <section
        aria-label="Chọn mẫu nguyên tố nạp vào buồng ion hóa"
        style={{
          background: "#0f172a",
          border: "1px solid #1e293b",
          borderRadius: "10px",
          padding: "10px 12px",
          display: "flex",
          flexWrap: "wrap",
          alignItems: "center",
          justifyContent: "space-between",
          gap: "8px",
        }}
      >
        <div style={{ display: "flex", flexWrap: "wrap", gap: "6px", alignItems: "center" }}>
          <span style={{ fontSize: "12.5px", fontWeight: 700, color: "#cbd5e1", marginRight: "4px" }}>
            Mẫu nguyên tố (Bảng 21.1 &amp; IUPAC):
          </span>
          {MASS_SPEC_ELEMENTS.map((el) => {
            const active = el.symbol === state.symbol;
            return (
              <button
                key={el.symbol}
                type="button"
                data-testid={`mass-spec-el-${el.symbol}`}
                aria-pressed={active}
                onClick={() => handleLoadElement(el.symbol)}
                style={{
                  padding: "5px 10px",
                  borderRadius: "6px",
                  fontSize: "12.5px",
                  fontWeight: 700,
                  cursor: "pointer",
                  border: active ? "1.5px solid #38bdf8" : "1px solid #334155",
                  background: active ? "#0284c7" : "#1e293b",
                  color: "#f8fafc",
                }}
              >
                {el.z}. {el.symbol}
              </button>
            );
          })}
        </div>

        <div style={{ display: "flex", gap: "6px", alignItems: "center", flexWrap: "wrap" }}>
          {hasTraceOption && (
            <label
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "5px",
                fontSize: "12px",
                color: "#fde047",
                cursor: "pointer",
              }}
            >
              <input
                type="checkbox"
                checked={state.includeTrace}
                onChange={(e) =>
                  setState((prev) => ({ ...prev, includeTrace: e.target.checked }))
                }
              />
              Hiện thêm vết phóng xạ ({state.symbol === "H" ? "³H" : "¹⁴C"})
            </label>
          )}
          <button
            type="button"
            onClick={() => setBeamRunning((r) => !r)}
            style={{
              padding: "5px 10px",
              borderRadius: "6px",
              fontSize: "12px",
              fontWeight: 600,
              border: "1px solid #475569",
              background: "#1e293b",
              color: "#e2e8f0",
              cursor: "pointer",
            }}
          >
            {beamRunning ? "Tạm dừng chùm ion" : "Phát tiếp chùm ion"}
          </button>
          <button
            type="button"
            onClick={() => setState((prev) => ({ ...prev, seed: prev.seed + 17 }))}
            style={{
              padding: "5px 10px",
              borderRadius: "6px",
              fontSize: "12px",
              fontWeight: 600,
              border: "1px solid #22c55e",
              background: "#052e16",
              color: "#86efac",
              cursor: "pointer",
            }}
          >
            Đo lặp xung Poisson
          </button>
        </div>
      </section>

      {/* Khung quan sát Học liệu kép 3D + 2D Khối phổ kế Bainbridge – Aston */}
      <ApparatusViewportV3
        apparatusId="b21-mass-spectrometer"
        title={`Khối Phổ Kế Bainbridge – Aston 3D · Đang phân tích ${simResult.element.nameVi} (${simResult.element.symbol}, Z = ${simResult.element.z})`}
        subtitle="Nguồn ion U_acc → Bộ lọc vận tốc Wien (v = E/B₀ qua khe S₂) → Từ trường đều B tách bán kính R = m·v/(q·B) ∝ A"
        cameraPresets={MASS_SPEC_CAMERA_PRESETS}
        activeCamera={activeCamera}
        onCameraChange={setActiveCamera}
        cutaway={cutaway}
        onCutawayChange={setCutaway}
        components={MASS_SPECTROMETER_COMPONENTS}
        selectedPartId={selectedPartId}
        onSelectPart={setSelectedPartId}
        buildScene={buildScene}
        povTitle="Bản kính ảnh & Dải cốc Faraday phổ khối"
        renderPovOverlay={renderPovOverlay}
        minHeightPx={420}
        statusBadges={
          <>
            <span
              style={{
                background: "rgba(15,23,42,0.9)",
                border: "1px solid #38bdf8",
                color: "#bae6fd",
                padding: "4px 9px",
                borderRadius: "6px",
                fontSize: "11.5px",
                fontWeight: 700,
              }}
            >
              v = E/B₀ = {(simResult.selectedVelocityMPerS / 1e5).toFixed(2)}·10⁵ m/s
            </span>
            <span
              style={{
                background: "rgba(15,23,42,0.9)",
                border: "1px solid #4ade80",
                color: "#86efac",
                padding: "4px 9px",
                borderRadius: "6px",
                fontSize: "11.5px",
                fontWeight: 700,
              }}
            >
              Teslameter B = {simResult.analyzingMagneticT.toFixed(2)} T · {simResult.peaks.length} vạch đồng vị
            </span>
          </>
        }
        fallbackDiagram={
          <MassSpectrometerFallbackDiagram
            simResult={simResult}
            highlightedA={selectedPeak ? selectedPeak.isotope.a : null}
            selectedPartId={selectedPartId}
            onSelectPart={setSelectedPartId}
            onSelectIsotopeA={(a) => setState((prev) => ({ ...prev, selectedA: a }))}
          />
        }
      />

      {/* Dải đồng hồ đo số Teslameter & Vận tốc Wien */}
      <DigitalMeterStrip
        items={[
          { label: "Điện áp tăng tốc U_acc", value: state.acceleratingVoltageKV.toFixed(1), unit: "kV" },
          {
            label: "Vận tốc lọc Wien v = E/B₀",
            value: (simResult.selectedVelocityMPerS / 1e5).toFixed(2),
            unit: "×10⁵ m/s",
            tone: "accent",
          },
          { label: "Teslameter từ trường B", value: state.analyzingMagneticT.toFixed(2), unit: "T", tone: "ok" },
          {
            label: selectedPeak ? `Bán kính R (${selectedPeak.isotope.label})` : "Bán kính R",
            value: selectedPeak ? (selectedPeak.radiusM * 100).toFixed(2) : "—",
            unit: "cm",
            tone: "warn",
          },
        ]}
      />

      {/* Bảng điều khiển thông số U_acc, E, B0, B */}
      <section
        aria-label="Điều chỉnh thông số điện trường và từ trường khối phổ kế"
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
          gap: "12px",
          padding: "12px 14px",
          background: "#0f172a",
          border: "1px solid #1e293b",
          borderRadius: "10px",
          color: "#e2e8f0",
          fontSize: "12.5px",
        }}
      >
        <label style={{ display: "grid", gap: "4px" }}>
          <span>
            Điện áp tăng tốc U_acc: <strong style={{ color: "#7dd3fc" }}>{state.acceleratingVoltageKV.toFixed(1)} kV</strong>
          </span>
          <input
            type="range"
            min={MASS_SPEC_LIMITS.acceleratingVoltageKV.min}
            max={MASS_SPEC_LIMITS.acceleratingVoltageKV.max}
            step={MASS_SPEC_LIMITS.acceleratingVoltageKV.step}
            value={state.acceleratingVoltageKV}
            onChange={(e) => setState((prev) => ({ ...prev, acceleratingVoltageKV: Number(e.target.value) }))}
          />
        </label>

        <label style={{ display: "grid", gap: "4px" }}>
          <span>
            Điện trường Wien E: <strong style={{ color: "#fde047" }}>{state.electricFieldKVPerM} kV/m</strong>
          </span>
          <input
            type="range"
            min={MASS_SPEC_LIMITS.electricFieldKVPerM.min}
            max={MASS_SPEC_LIMITS.electricFieldKVPerM.max}
            step={MASS_SPEC_LIMITS.electricFieldKVPerM.step}
            value={state.electricFieldKVPerM}
            onChange={(e) => setState((prev) => ({ ...prev, electricFieldKVPerM: Number(e.target.value) }))}
          />
        </label>

        <label style={{ display: "grid", gap: "4px" }}>
          <span>
            Từ trường Wien B₀: <strong style={{ color: "#fde047" }}>{state.wienMagneticT.toFixed(2)} T</strong>
          </span>
          <input
            type="range"
            min={MASS_SPEC_LIMITS.wienMagneticT.min}
            max={MASS_SPEC_LIMITS.wienMagneticT.max}
            step={MASS_SPEC_LIMITS.wienMagneticT.step}
            value={state.wienMagneticT}
            onChange={(e) => setState((prev) => ({ ...prev, wienMagneticT: Number(e.target.value) }))}
          />
        </label>

        <label style={{ display: "grid", gap: "4px" }}>
          <span>
            Từ trường phân tích B: <strong style={{ color: "#4ade80" }}>{state.analyzingMagneticT.toFixed(2)} T</strong>
          </span>
          <input
            type="range"
            min={MASS_SPEC_LIMITS.analyzingMagneticT.min}
            max={MASS_SPEC_LIMITS.analyzingMagneticT.max}
            step={MASS_SPEC_LIMITS.analyzingMagneticT.step}
            value={state.analyzingMagneticT}
            onChange={(e) => setState((prev) => ({ ...prev, analyzingMagneticT: Number(e.target.value) }))}
          />
        </label>

        <div
          style={{
            gridColumn: "1 / -1",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: "8px",
            fontSize: "12px",
            color: "#94a3b8",
          }}
        >
          <span>
            Đã khảo sát: <strong style={{ color: "#86efac" }}>{state.exploredSymbols.length}/8 nguyên tố</strong>{" "}
            {!isDone && "(Hãy nạp thử ít nhất 2 nguyên tố để đối chiếu phổ đồng vị & kích thước hạt nhân)"}
          </span>
          <button
            type="button"
            onClick={resetState}
            style={{
              padding: "4px 10px",
              borderRadius: "6px",
              border: "1px solid #475569",
              background: "transparent",
              color: "#cbd5e1",
              fontSize: "12px",
              cursor: "pointer",
            }}
          >
            Khôi phục mặc định (Ne)
          </button>
        </div>
      </section>

      {selectedPeak && (
        <MassSpectrometerReadoutPanels
          mode={mode}
          simResult={simResult}
          selectedPeak={selectedPeak}
          onSelectIsotopeA={(a) => setState((prev) => ({ ...prev, selectedA: a }))}
          onSelectElement={handleLoadElement}
        />
      )}
    </div>
  );
}

export default MassSpectrometerApparatusV3;
