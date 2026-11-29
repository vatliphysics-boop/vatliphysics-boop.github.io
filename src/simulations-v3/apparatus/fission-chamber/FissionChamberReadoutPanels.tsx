"use client";

import { DigitalMeterStrip, OscilloscopeReadout } from "../../core/readouts";
import {
  CONTROL_ROD_INSERTION_SPEC,
  PARAFFIN_MODERATOR_SPEC,
  computeMultiplicationFactorK,
  verifyU235FissionConservation,
  type HahnFrischChamberResponse,
} from "../../physics/fission-chamber-engine";

export function HahnFrischChamberPanel({
  chamberResponse,
  onParaffinChange,
}: {
  readonly chamberResponse: HahnFrischChamberResponse;
  readonly onParaffinChange: (cm: number) => void;
}) {
  const cons = verifyU235FissionConservation();
  const meanEnergyLabel =
    chamberResponse.meanNeutronEnergyEv >= 1000
      ? `${(chamberResponse.meanNeutronEnergyEv / 1e6).toFixed(2)} MeV`
      : `${chamberResponse.meanNeutronEnergyEv.toFixed(3)} eV`;

  return (
    <div
      style={{
        display: "grid",
        gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 330px), 1fr))",
        gap: "12px",
      }}
    >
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
          1. Trượt cơ khí khối sáp Paraffin làm chậm neutron (0–12 cm):
        </div>

        <div style={{ display: "flex", flexWrap: "wrap", gap: "6px" }}>
          <button
            type="button"
            data-testid="paraffin-out-btn"
            onClick={() => onParaffinChange(0)}
            style={{
              padding: "5px 10px",
              borderRadius: "6px",
              fontSize: "12px",
              fontWeight: 700,
              cursor: "pointer",
              border: chamberResponse.paraffinThicknessCm === 0 ? "1.5px solid #f59e0b" : "1px solid #334155",
              background: chamberResponse.paraffinThicknessCm === 0 ? "#78350f" : "#1e293b",
              color: "#f8fafc",
            }}
          >
            Rút Paraffin (0 cm · n nhanh 2 MeV)
          </button>
          <button
            type="button"
            data-testid="paraffin-in-btn"
            onClick={() => onParaffinChange(10)}
            style={{
              padding: "5px 10px",
              borderRadius: "6px",
              fontSize: "12px",
              fontWeight: 700,
              cursor: "pointer",
              border: chamberResponse.paraffinThicknessCm >= 8 ? "1.5px solid #38bdf8" : "1px solid #334155",
              background: chamberResponse.paraffinThicknessCm >= 8 ? "#0284c7" : "#1e293b",
              color: "#f8fafc",
            }}
          >
            Đưa Paraffin vào (10 cm · n nhiệt 0,025 eV)
          </button>
        </div>

        <label style={{ fontSize: "12.5px", color: "#cbd5e1" }}>
          Bề dày sáp Paraffin trên ray trượt:{" "}
          <strong>{chamberResponse.paraffinThicknessCm.toFixed(1)} cm</strong>
          <input
            type="range"
            data-testid="paraffin-thickness-slider"
            min={PARAFFIN_MODERATOR_SPEC.min}
            max={PARAFFIN_MODERATOR_SPEC.max}
            step={PARAFFIN_MODERATOR_SPEC.step}
            value={chamberResponse.paraffinThicknessCm}
            onChange={(e) => onParaffinChange(Number(e.target.value))}
            style={{ width: "100%", marginTop: "4px" }}
          />
        </label>

        <DigitalMeterStrip
          items={[
            {
              label: "Động năng TB neutron",
              value: meanEnergyLabel,
              tone: chamberResponse.paraffinThicknessCm >= 4 ? "accent" : "warn",
            },
            {
              label: "Tiết diện phân hạch σ_f",
              value: chamberResponse.effectiveCrossSectionBarn.toFixed(1),
              unit: "barn",
              tone: chamberResponse.effectiveCrossSectionBarn > 300 ? "ok" : "default",
            },
            {
              label: "Tốc độ xung phân hạch",
              value: chamberResponse.fissionRateCps.toFixed(2),
              unit: "xung/s",
              tone: chamberResponse.fissionRateCps > 5 ? "ok" : "warn",
            },
            {
              label: "Xung mảnh / nền α",
              value: "~102 / 5",
              unit: "mV",
            },
          ]}
        />

        {/* Microscopic Liquid-Drop Nuclear Fission Inset */}
        <div
          style={{
            background: "#060d18",
            border: "1px solid #1e293b",
            borderRadius: "8px",
            padding: "8px 10px",
          }}
        >
          <div style={{ fontSize: "11.5px", fontWeight: 700, color: "#fbbf24", marginBottom: "4px" }}>
            Cơ chế giọt chất lỏng vi mô: ²³⁵₉₂U + ¹₀n → {cons.compoundNucleus.symbol} →{" "}
            {cons.products.fragmentLight.symbol} + {cons.products.fragmentHeavy.symbol} + 3¹₀n
          </div>
          <svg
            viewBox="0 0 420 74"
            role="img"
            aria-label="Mô hình giọt chất lỏng phân hạch Uranium-235"
            style={{ width: "100%", height: "auto", display: "block" }}
          >
            <circle cx={22} cy={38} r={4.5} fill="#38bdf8" />
            <line x1={29} y1={38} x2={52} y2={38} stroke="#38bdf8" strokeWidth={2} />
            <circle cx={78} cy={38} r={20} fill="#0284c7" stroke="#7dd3fc" strokeWidth={1.5} />
            <text x={78} y={42} textAnchor="middle" fill="#ffffff" fontSize="10" fontWeight="700">
              ²³⁵U
            </text>

            <text x={115} y={42} fill="#94a3b8" fontSize="13">→</text>
            {/* Necking Dumbbell ²³⁶U* */}
            <path
              d="M142,38 C142,20 168,20 180,31 C188,36 196,36 204,31 C216,20 242,20 242,38 C242,56 216,56 204,45 C196,40 188,40 180,45 C168,56 142,56 142,38 Z"
              fill="#d97706"
              stroke="#fde68a"
              strokeWidth={1.4}
            />
            <text x={192} y={68} textAnchor="middle" fill="#fde68a" fontSize="9.5">
              ²³⁶₉₂U* kích thích
            </text>

            <text x={258} y={42} fill="#94a3b8" fontSize="13">→</text>
            <circle cx={302} cy={24} r={13} fill="#fb7185" />
            <text x={302} y={28} textAnchor="middle" fill="#0f172a" fontSize="9.5" fontWeight="700">
              ⁹⁵Y
            </text>
            <circle cx={312} cy={54} r={16} fill="#4ade80" />
            <text x={312} y={58} textAnchor="middle" fill="#052e16" fontSize="9.5" fontWeight="700">
              ¹³⁸I
            </text>
            {[18, 38, 58].map((ny, i) => (
              <g key={ny}>
                <line x1={334} y1={38} x2={382} y2={ny} stroke="#facc15" strokeWidth={1.6} strokeDasharray="3 2" />
                <circle cx={388} cy={ny} r={4} fill="#facc15" />
                {i === 1 && (
                  <text x={398} y={41} fill="#fde047" fontSize="9.5" fontWeight="700">
                    3n
                  </text>
                )}
              </g>
            ))}
          </svg>
        </div>
      </div>

      <OscilloscopeReadout
        title="Dao động ký số Hahn–Frisch (Ngõ ra Tiền khuếch đại BNC)"
        samples={chamberResponse.oscilloscopeSamples}
        maxMv={120}
        thresholdMv={25}
        vertScaleLabel="20 mV/ô"
        timebaseLabel="5,0 µs/ô"
        peakLabel={
          chamberResponse.paraffinThicknessCm < 0.5
            ? "Chưa có Paraffin (0 cm): Neutron nhanh ~2 MeV có σ_f ≈ 1,3 b rất nhỏ → hầu như chỉ thấy gợn hạt α nền (~5 mV) dưới ngưỡng lọc 25 mV."
            : `Đã đưa Paraffin (${chamberResponse.paraffinThicknessCm.toFixed(1)} cm): Neutron chậm lại thành neutron nhiệt (σ_f ≈ ${chamberResponse.effectiveCrossSectionBarn.toFixed(0)} b) → xuất hiện các xung nhọn ~102 mV của mảnh phân hạch (~168 MeV), cao gấp ~20 lần nền α!`
        }
      />
    </div>
  );
}

export function FuelLatticeMultiplicationPanel({
  controlRodInsertionPct,
  onControlRodChange,
  liveNeutronCount,
  liveGeneration,
}: {
  readonly controlRodInsertionPct: number;
  readonly onControlRodChange: (pct: number) => void;
  readonly liveNeutronCount: number;
  readonly liveGeneration: number;
}) {
  const kInfo = computeMultiplicationFactorK(controlRodInsertionPct);
  const tone =
    kInfo.regime === "critical" ? "ok" : kInfo.regime === "supercritical" ? "warn" : "accent";

  return (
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
        Điều khiển Hệ số nhân neutron k trên bó 5×5 thanh nhiên liệu ²³⁵U ngâm nước làm chậm:
      </div>

      <div style={{ display: "flex", flexWrap: "wrap", gap: "8px" }}>
        {[
          { pct: 85, label: "Dưới tới hạn (k ≈ 0,72 < 1)" },
          { pct: 50, label: "Tới hạn ổn định (k = 1,00)" },
          { pct: 20, label: "Trên tới hạn (k ≈ 1,24 > 1)" },
        ].map((preset) => (
          <button
            key={preset.pct}
            type="button"
            data-testid={`lattice-preset-${preset.pct}`}
            onClick={() => onControlRodChange(preset.pct)}
            style={{
              padding: "6px 11px",
              borderRadius: "6px",
              fontSize: "12px",
              fontWeight: 700,
              cursor: "pointer",
              border:
                Math.abs(controlRodInsertionPct - preset.pct) <= 3
                  ? "1.5px solid #38bdf8"
                  : "1px solid #334155",
              background:
                Math.abs(controlRodInsertionPct - preset.pct) <= 3 ? "#0369a1" : "#1e293b",
              color: "#f8fafc",
            }}
          >
            {preset.label}
          </button>
        ))}
      </div>

      <label style={{ fontSize: "12.5px", color: "#cbd5e1" }}>
        Độ hạ thanh hấp thụ neutron Boron/Cadmium: <strong>{controlRodInsertionPct}%</strong>
        <input
          type="range"
          data-testid="control-rod-slider"
          min={CONTROL_ROD_INSERTION_SPEC.min}
          max={CONTROL_ROD_INSERTION_SPEC.max}
          step={CONTROL_ROD_INSERTION_SPEC.step}
          value={controlRodInsertionPct}
          onChange={(e) => onControlRodChange(Number(e.target.value))}
          style={{ width: "100%", marginTop: "4px" }}
        />
      </label>

      <DigitalMeterStrip
        items={[
          {
            label: "Hệ số nhân neutron k",
            value: kInfo.kEffective.toFixed(2),
            tone,
          },
          {
            label: "Số neutron tức thời (3D)",
            value: String(liveNeutronCount),
            unit: "hạt",
            tone,
          },
          {
            label: "Thế hệ dây chuyền",
            value: `#${liveGeneration}`,
          },
          {
            label: "Chế độ lò phản ứng",
            value:
              kInfo.regime === "critical"
                ? "Ổn định (k = 1)"
                : kInfo.regime === "subcritical"
                  ? "Tắt dần (k < 1)"
                  : "Tăng vọt (k > 1)",
            tone,
          },
        ]}
      />

      <div
        style={{
          fontSize: "12px",
          color: "#cbd5e1",
          background: "#0f172a",
          borderLeft: "3px solid #22c55e",
          padding: "8px 10px",
          borderRadius: "6px",
          lineHeight: 1.5,
        }}
      >
        <strong>{kInfo.regimeLabelVi}:</strong> Trong nhà máy điện hạt nhân (SGK tr. 101), hệ thanh điều khiển chứa Boron hoặc Cadmium hấp thụ neutron dư để giữ <strong>k = 1</strong> giúp công suất nhiệt tỏa ra không đổi và an toàn.
      </div>
    </div>
  );
}
