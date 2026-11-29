"use client";

import { DigitalMeterStrip } from "../../core/readouts";
import {
  LAWSON_BREAKEVEN_KEV_S_M3,
  TOKAMAK_DENSITY_SPEC,
  TOKAMAK_HEATING_POWER_SPEC,
  TOKAMAK_MAGNETIC_FIELD_SPEC,
  TOKAMAK_REACTION_CHANNELS,
  type TokamakEquilibriumResult,
  type TokamakReactionChannel,
} from "../../physics/tokamak-engine";

export interface TokamakControlPanelProps {
  readonly eq: TokamakEquilibriumResult;
  readonly onChannelChange: (ch: TokamakReactionChannel) => void;
  readonly onMagneticFieldChange: (bTesla: number) => void;
  readonly onHeatingPowerChange: (mw: number) => void;
  readonly onDensityChange: (n20: number) => void;
  readonly onApplyPreset: (bTesla: number, mw: number, n20: number) => void;
}

export function TokamakControlPanel({
  eq,
  onChannelChange,
  onMagneticFieldChange,
  onHeatingPowerChange,
  onDensityChange,
  onApplyPreset,
}: TokamakControlPanelProps) {
  const channelSpec = TOKAMAK_REACTION_CHANNELS[eq.channel];
  const lawsonRatio = eq.lawsonTripleKeVSM3 / LAWSON_BREAKEVEN_KEV_S_M3;

  return (
    <div
      style={{
        display: "grid",
        gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 340px), 1fr))",
        gap: "12px",
      }}
    >
      {/* Left Card: Magnetic Confinement & Auxiliary Heating Controls */}
      <div
        style={{
          background: "#0b1220",
          border: "1px solid #1e293b",
          borderRadius: "10px",
          padding: "12px",
          display: "grid",
          gap: "10px",
        }}
      >
        <div style={{ fontSize: "13px", fontWeight: 700, color: "#7dd3fc" }}>
          1. Chọn kênh phản ứng nhiệt hạch &amp; Điều khiển giam giữ từ trường:
        </div>

        <div style={{ display: "flex", flexWrap: "wrap", gap: "6px" }}>
          {(["D_T", "D_D"] as const).map((ch) => {
            const active = eq.channel === ch;
            return (
              <button
                key={ch}
                type="button"
                data-testid={`tokamak-channel-${ch}`}
                onClick={() => onChannelChange(ch)}
                style={{
                  padding: "6px 10px",
                  borderRadius: "6px",
                  fontSize: "12px",
                  fontWeight: 700,
                  cursor: "pointer",
                  border: active ? "1.5px solid #38bdf8" : "1px solid #334155",
                  background: active ? "#0284c7" : "#1e293b",
                  color: "#f8fafc",
                }}
              >
                {ch === "D_T"
                  ? "Kênh D + T → ⁴₂He + n (17,6 MeV)"
                  : "Kênh D + D → ³₂He + n (~4,0 MeV SGK / 3,27 MeV CODATA)"}
              </button>
            );
          })}
        </div>

        <div style={{ display: "flex", flexWrap: "wrap", gap: "6px" }}>
          <button
            type="button"
            data-testid="tokamak-preset-low"
            onClick={() => onApplyPreset(1.2, 8, 0.7)}
            style={{
              padding: "4px 9px",
              borderRadius: "6px",
              fontSize: "11.5px",
              cursor: "pointer",
              border: "1px solid #334155",
              background: "#1e293b",
              color: "#cbd5e1",
            }}
          >
            B yếu &amp; nguội (1,2 T · 8 MW)
          </button>
          <button
            type="button"
            data-testid="tokamak-preset-breakeven"
            onClick={() => onApplyPreset(4.0, 32, 1.0)}
            style={{
              padding: "4px 9px",
              borderRadius: "6px",
              fontSize: "11.5px",
              cursor: "pointer",
              border: "1px solid #0284c7",
              background: "#0f172a",
              color: "#7dd3fc",
            }}
          >
            Vượt ngưỡng hòa vốn (Q &gt; 1)
          </button>
          <button
            type="button"
            data-testid="tokamak-preset-iter"
            onClick={() => onApplyPreset(5.3, 50, 1.0)}
            style={{
              padding: "4px 9px",
              borderRadius: "6px",
              fontSize: "11.5px",
              fontWeight: 700,
              cursor: "pointer",
              border: "1px solid #22c55e",
              background: "#14532d",
              color: "#dcfce7",
            }}
          >
            Chế độ chuẩn ITER (5,3 T · 50 MW → Q ≈ 10)
          </button>
        </div>

        <label style={{ fontSize: "12.5px", color: "#cbd5e1" }}>
          Cảm ứng từ giam giữ B (cuộn siêu dẫn chữ D):{" "}
          <strong>{eq.magneticFieldT.toFixed(1)} T</strong> (1,0–5,3 T)
          <input
            type="range"
            data-testid="tokamak-b-slider"
            min={TOKAMAK_MAGNETIC_FIELD_SPEC.min}
            max={TOKAMAK_MAGNETIC_FIELD_SPEC.max}
            step={TOKAMAK_MAGNETIC_FIELD_SPEC.step}
            value={eq.magneticFieldT}
            onChange={(e) => onMagneticFieldChange(Number(e.target.value))}
            style={{ width: "100%", marginTop: "3px" }}
          />
        </label>

        <label style={{ fontSize: "12.5px", color: "#cbd5e1" }}>
          Công suất đốt nóng NBI + sóng ICRH P_heat:{" "}
          <strong>{eq.heatingPowerMW} MW</strong> (5–60 MW)
          <input
            type="range"
            data-testid="tokamak-pheat-slider"
            min={TOKAMAK_HEATING_POWER_SPEC.min}
            max={TOKAMAK_HEATING_POWER_SPEC.max}
            step={TOKAMAK_HEATING_POWER_SPEC.step}
            value={eq.heatingPowerMW}
            onChange={(e) => onHeatingPowerChange(Number(e.target.value))}
            style={{ width: "100%", marginTop: "3px" }}
          />
        </label>

        <label style={{ fontSize: "12.5px", color: "#cbd5e1" }}>
          Mật độ hạt nhân nhiên liệu n:{" "}
          <strong>{eq.density20.toFixed(2)} ×10²⁰ m⁻³</strong>
          <input
            type="range"
            min={TOKAMAK_DENSITY_SPEC.min}
            max={TOKAMAK_DENSITY_SPEC.max}
            step={TOKAMAK_DENSITY_SPEC.step}
            value={eq.density20}
            onChange={(e) => onDensityChange(Number(e.target.value))}
            style={{ width: "100%", marginTop: "3px" }}
          />
        </label>
      </div>

      {/* Right Card: Lawson Criterion, Digital Power/Gain Meters, and Scientific Channel Note */}
      <div
        style={{
          background: "#0b1220",
          border: "1px solid #1e293b",
          borderRadius: "10px",
          padding: "12px",
          display: "grid",
          gap: "10px",
        }}
      >
        <div style={{ fontSize: "13px", fontWeight: 700, color: "#4ade80" }}>
          2. Thông số vận hành Plasma, Tiêu chuẩn Lawson &amp; Hệ số khuếch đại Q:
        </div>

        <DigitalMeterStrip
          items={[
            {
              label: "Nhiệt độ lõi plasma T",
              value: `${(eq.temperatureK / 1e7).toFixed(2)}×10⁷`,
              unit: "K",
              tone: eq.temperatureK >= 8e7 ? "ok" : "warn",
            },
            {
              label: "Thời gian giam giữ τ_E",
              value: eq.confinementTimeSec.toFixed(2),
              unit: "s",
              tone: "accent",
            },
            {
              label: "Tích Lawson n·τ_E·T",
              value: `${(eq.lawsonTripleKeVSM3 / 1e21).toFixed(2)}×10²¹`,
              unit: "m⁻³·s·keV",
              tone: lawsonRatio >= 1 ? "ok" : "warn",
            },
            {
              label: "Công suất nhiệt P_fus",
              value: eq.fusionPowerMW.toFixed(1),
              unit: "MW",
              tone: eq.fusionPowerMW >= eq.heatingPowerMW ? "ok" : "default",
            },
            {
              label: "Hệ số lợi năng lượng Q",
              value: eq.qGain.toFixed(2),
              unit: "P_fus/P_heat",
              tone: eq.qGain >= 1 ? "ok" : "warn",
            },
            {
              label: "Giam giữ cách vách",
              value: eq.wallDetached ? "ĐÃ TÁCH VÁCH" : "CHẠM VÁCH",
              tone: eq.wallDetached ? "ok" : "warn",
            },
          ]}
        />

        {/* Explicit Scientific Comparison Note: D-T (17.6 MeV) vs D-D (~4.0 MeV SGK / 3.27 MeV CODATA) */}
        <div
          data-testid="tokamak-channel-comparison-note"
          style={{
            fontSize: "12px",
            color: "#e2e8f0",
            background: "#0f172a",
            borderLeft: "3px solid #f59e0b",
            padding: "9px 11px",
            borderRadius: "6px",
            lineHeight: 1.55,
          }}
        >
          <strong style={{ color: "#fde68a", display: "block", marginBottom: "3px" }}>
            Đối chiếu chuẩn khoa học ({channelSpec.equationText}):
          </strong>
          <span>{channelSpec.scientificComparisonVi}</span>
          <div style={{ marginTop: "5px", color: "#93c5fd" }}>
            • <strong>D + T → ⁴₂He + n:</strong> Q = <strong>17,6 MeV</strong> (14,1 MeV truyền cho neutron thoát khỏi từ trường ra chăn Lithium).
            <br />• <strong>D + D → ³₂He + n:</strong> Q ≈ <strong>4,0 MeV</strong> (theo SGK Vật lí 12 KNTT tr. 102 làm tròn) / chính xác <strong>3,27 MeV</strong> (theo dữ liệu khối lượng hạt nhân CODATA / AME2020).
          </div>
        </div>
      </div>
    </div>
  );
}
