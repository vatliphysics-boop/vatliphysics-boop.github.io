"use client";

import { DigitalMeterStrip, McaSpectrumReadout } from "../../core/readouts";
import {
  BINDING_ENERGY_CURVE_POINTS,
  GAMMA_ACQUISITION_TIME_SPEC,
  GAMMA_NEUTRON_FLUX_SPEC,
  PENNING_MAGNETIC_FIELD_SPEC,
  PENNING_TARGET_NUCLIDES,
  type DeuteronGammaSpectrumResult,
  type GammaDetectorType,
  type PenningMeasurementResult,
  type PenningNuclideId,
} from "../../physics/penning-gamma-engine";
import type { PenningGammaPersistedState } from "./parts";

export function PenningTrapReadoutPanel({
  state,
  penningResult,
  onSelectNuclide,
  onMagneticFieldChange,
}: {
  readonly state: PenningGammaPersistedState;
  readonly penningResult: PenningMeasurementResult;
  readonly onSelectNuclide: (id: PenningNuclideId) => void;
  readonly onMagneticFieldChange: (bTesla: number) => void;
}) {
  const chartW = 540;
  const chartH = 200;
  const padL = 42;
  const padR = 18;
  const padT = 18;
  const padB = 30;
  const plotW = chartW - padL - padR;
  const plotH = chartH - padT - padB;
  const xForA = (a: number) => padL + (Math.min(245, Math.max(0, a)) / 245) * plotW;
  const yForElkr = (elkr: number) => padT + plotH - (Math.min(9.5, Math.max(0, elkr)) / 9.5) * plotH;

  const curvePath = BINDING_ENERGY_CURVE_POINTS.map(
    (pt, idx) => `${idx === 0 ? "M" : "L"}${xForA(pt.a).toFixed(1)},${yForElkr(pt.bindingPerNucleonMeV).toFixed(1)}`,
  ).join(" ");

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
          1. Chọn ion hạt nhân trần ᴬᶻX nạp vào Bẫy Penning:
        </div>
        <div style={{ display: "flex", flexWrap: "wrap", gap: "6px" }}>
          {PENNING_TARGET_NUCLIDES.map((nuc) => {
            const active = nuc.id === state.selectedNuclideId;
            const measured = state.measuredNuclides.includes(nuc.id);
            return (
              <button
                key={nuc.id}
                type="button"
                data-testid={`penning-nuclide-${nuc.id}`}
                onClick={() => onSelectNuclide(nuc.id)}
                style={{
                  padding: "5px 9px",
                  borderRadius: "6px",
                  fontSize: "12px",
                  fontWeight: active ? 700 : 600,
                  cursor: "pointer",
                  border: active ? "1.5px solid #38bdf8" : "1px solid #334155",
                  background: active ? "#0284c7" : "#1e293b",
                  color: "#f8fafc",
                }}
              >
                {nuc.symbol} {measured ? "✓" : ""}
              </button>
            );
          })}
        </div>

        <label style={{ fontSize: "12.5px", color: "#cbd5e1" }}>
          Cảm ứng từ solenoid siêu dẫn B: <strong>{state.magneticFieldT.toFixed(1)} T</strong> (5,0–9,0 T)
          <input
            type="range"
            min={PENNING_MAGNETIC_FIELD_SPEC.min}
            max={PENNING_MAGNETIC_FIELD_SPEC.max}
            step={PENNING_MAGNETIC_FIELD_SPEC.step}
            value={state.magneticFieldT}
            onChange={(e) => onMagneticFieldChange(Number(e.target.value))}
            style={{ width: "100%", marginTop: "4px" }}
          />
        </label>

        <DigitalMeterStrip
          items={[
            {
              label: "Tần số Cyclotron f_c",
              value: penningResult.measuredCyclotronFreqMHz.toFixed(5),
              unit: "MHz",
              tone: "accent",
            },
            {
              label: "Khối lượng m_X (±10⁻⁸ u)",
              value: penningResult.measuredMassU.toFixed(6),
              unit: "u",
            },
            {
              label: "Tổng Z·m_p + N·m_n",
              value: penningResult.freeNucleonMassU.toFixed(5),
              unit: "u",
            },
            {
              label: "Độ hụt khối Δm",
              value: penningResult.massDefectU.toFixed(6),
              unit: "u",
              tone: "warn",
            },
            {
              label: "Năng lượng liên kết E_lk",
              value: penningResult.bindingEnergyMeV.toFixed(2),
              unit: "MeV",
            },
            {
              label: "NL liên kết riêng E_lkr",
              value: penningResult.bindingEnergyPerNucleonMeV.toFixed(3),
              unit: "MeV/nucl",
              tone: "ok",
            },
          ]}
        />

        <div
          style={{
            fontSize: "12px",
            color: "#cbd5e1",
            background: "#0f172a",
            borderLeft: "3px solid #38bdf8",
            padding: "8px 10px",
            borderRadius: "6px",
            lineHeight: 1.5,
          }}
        >
          <strong>Nhận xét thực nghiệm ({penningResult.nuclide.nameVi}):</strong>{" "}
          {penningResult.nuclide.stabilityNoteVi}
        </div>
      </div>

      <div
        style={{
          background: "#0b1220",
          border: "1px solid #1e293b",
          borderRadius: "10px",
          padding: "12px",
          display: "grid",
          gap: "8px",
        }}
      >
        <div style={{ fontSize: "13px", fontWeight: 700, color: "#4ade80" }}>
          2. Đồ thị Năng lượng liên kết riêng E_lkr = E_lk / A theo số khối A:
        </div>
        <svg
          viewBox={`0 0 ${chartW} ${chartH}`}
          role="img"
          aria-label="Đường cong năng lượng liên kết riêng theo số khối A"
          style={{ width: "100%", height: "auto", background: "#060d18", borderRadius: "8px" }}
        >
          {[2, 4, 6, 8].map((val) => (
            <g key={val}>
              <line x1={padL} y1={yForElkr(val)} x2={padL + plotW} y2={yForElkr(val)} stroke="#1e293b" />
              <text x={padL - 6} y={yForElkr(val) + 3} textAnchor="end" fill="#94a3b8" fontSize="9.5">
                {val}
              </text>
            </g>
          ))}
          <rect
            x={xForA(50)}
            y={padT}
            width={xForA(72) - xForA(50)}
            height={plotH}
            fill="rgba(34, 197, 94, 0.09)"
          />
          <path d={curvePath} fill="none" stroke="#38bdf8" strokeWidth={2} />

          {BINDING_ENERGY_CURVE_POINTS.map((pt) => {
            const cx = xForA(pt.a);
            const cy = yForElkr(pt.bindingPerNucleonMeV);
            const isSelected = pt.nuclideId === state.selectedNuclideId;
            const isMeasured = pt.nuclideId && state.measuredNuclides.includes(pt.nuclideId);
            return (
              <g
                key={pt.symbol}
                onClick={() => pt.nuclideId && onSelectNuclide(pt.nuclideId)}
                style={{ cursor: pt.nuclideId ? "pointer" : "default" }}
              >
                <circle
                  cx={cx}
                  cy={cy}
                  r={isSelected ? 6 : isMeasured ? 4.4 : 2.8}
                  fill={isSelected ? "#facc15" : isMeasured ? "#4ade80" : "#64748b"}
                  stroke={isSelected ? "#ffffff" : "none"}
                  strokeWidth={1.5}
                />
                {(isSelected || pt.symbol === "²H" || pt.symbol === "⁴He" || pt.symbol === "⁵⁶Fe" || pt.symbol === "²³⁵U") && (
                  <text
                    x={cx + (pt.a > 200 ? -6 : 5)}
                    y={cy - 7}
                    textAnchor={pt.a > 200 ? "end" : "start"}
                    fill={isSelected ? "#fde047" : "#cbd5e1"}
                    fontSize="10"
                    fontWeight="700"
                  >
                    {pt.symbol} ({pt.bindingPerNucleonMeV.toFixed(2)})
                  </text>
                )}
              </g>
            );
          })}

          <line x1={padL} y1={padT + plotH} x2={padL + plotW} y2={padT + plotH} stroke="#475569" />
          <line x1={padL} y1={padT} x2={padL} y2={padT + plotH} stroke="#475569" />
          <text x={padL + plotW / 2} y={chartH - 6} textAnchor="middle" fill="#94a3b8" fontSize="10">
            Số khối A (Bấm điểm ²H, ⁴He, ¹²C, ¹⁶O, ⁵⁶Fe, ⁶²Ni, ²³⁵U, ²³⁸U để nạp bẫy)
          </text>
        </svg>
        <div style={{ fontSize: "11.5px", color: "#94a3b8", lineHeight: 1.45 }}>
          Đỉnh bền vững cực đại nằm quanh <strong>⁵⁶Fe (~8,79 MeV/nucleon)</strong> và <strong>⁶²Ni (~8,794 MeV/nucleon)</strong>: hạt nhân nhẹ tăng A (nhiệt hạch) và hạt nhân rất nặng giảm A (phân hạch ²³⁵U ~7,59 MeV/nucleon) đều tiến về vùng bền hơn nên tỏa năng lượng lớn.
        </div>
      </div>
    </div>
  );
}

export function NeutronCaptureGammaReadoutPanel({
  state,
  gammaSpectrum,
  deuteronPenning,
  onDetectorChange,
  onFluxChange,
  onAcquisitionChange,
  onCursorChange,
}: {
  readonly state: PenningGammaPersistedState;
  readonly gammaSpectrum: DeuteronGammaSpectrumResult;
  readonly deuteronPenning: PenningMeasurementResult;
  readonly onDetectorChange: (det: GammaDetectorType) => void;
  readonly onFluxChange: (flux: number) => void;
  readonly onAcquisitionChange: (sec: number) => void;
  readonly onCursorChange: (ch: number) => void;
}) {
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
        <div style={{ fontSize: "13px", fontWeight: 700, color: "#fbbf24" }}>
          Thông số Trạm bắt neutron nhiệt ¹₁H + ¹₀n → ²₁H + γ (Chadwick &amp; Goldhaber):
        </div>

        <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
          {(["HPGe", "NaI(Tl)"] as const).map((det) => (
            <button
              key={det}
              type="button"
              onClick={() => onDetectorChange(det)}
              style={{
                padding: "5px 10px",
                borderRadius: "6px",
                fontSize: "12px",
                fontWeight: 700,
                cursor: "pointer",
                border: state.detectorType === det ? "1.5px solid #38bdf8" : "1px solid #334155",
                background: state.detectorType === det ? "#0284c7" : "#1e293b",
                color: "#f8fafc",
              }}
            >
              Đầu dò {det === "HPGe" ? "Bán dẫn siêu tinh khiết HPGe" : "Nhấp nháy NaI(Tl) + PMT"}
            </button>
          ))}
        </div>

        <label style={{ fontSize: "12px", color: "#cbd5e1" }}>
          Thông lượng chùm neutron nhiệt: <strong>{state.neutronFluxScale.toFixed(1)} ×10⁶ n/(cm²·s)</strong>
          <input
            type="range"
            min={GAMMA_NEUTRON_FLUX_SPEC.min}
            max={GAMMA_NEUTRON_FLUX_SPEC.max}
            step={GAMMA_NEUTRON_FLUX_SPEC.step}
            value={state.neutronFluxScale}
            onChange={(e) => onFluxChange(Number(e.target.value))}
            style={{ width: "100%", marginTop: "3px" }}
          />
        </label>

        <label style={{ fontSize: "12px", color: "#cbd5e1" }}>
          Thời gian thu phổ MCA: <strong>{state.acquisitionSec} s</strong>
          <input
            type="range"
            min={GAMMA_ACQUISITION_TIME_SPEC.min}
            max={GAMMA_ACQUISITION_TIME_SPEC.max}
            step={GAMMA_ACQUISITION_TIME_SPEC.step}
            value={state.acquisitionSec}
            onChange={(e) => onAcquisitionChange(Number(e.target.value))}
            style={{ width: "100%", marginTop: "3px" }}
          />
        </label>

        <DigitalMeterStrip
          items={[
            {
              label: "Đỉnh quang điện E_γ",
              value: gammaSpectrum.photopeakEnergyMeV.toFixed(4),
              unit: "MeV",
              tone: "warn",
            },
            {
              label: "Độ hụt khối Δm_D = E_γ/931,5",
              value: gammaSpectrum.deducedMassDefectU.toFixed(6),
              unit: "u",
              tone: "ok",
            },
            {
              label: "Bờ tán xạ Compton",
              value: (gammaSpectrum.comptonEdgeKeV / 1000).toFixed(3),
              unit: "MeV",
            },
            {
              label: "Đối chiếu Δm_D (Bẫy Penning)",
              value: deuteronPenning.massDefectU.toFixed(6),
              unit: "u",
              tone: "accent",
            },
          ]}
        />
      </div>

      <McaSpectrumReadout
        title={`Phổ kế đa kênh MCA (${state.detectorType}) · Phản ứng ¹₁H(n, γ)²₁H`}
        bins={gammaSpectrum.bins}
        cursorChannel={state.mcaCursorChannel}
        onCursorChange={onCursorChange}
        energyUnit="MeV"
        highlightAnnotation={`Đỉnh quang điện sắc nét tại E_γ = ${gammaSpectrum.photopeakEnergyMeV.toFixed(4)} MeV (kênh #${gammaSpectrum.photopeakChannel}) → E_lk(²₁H) ≈ 2,2246 MeV, khớp trực tiếp với Δm_D = ${deuteronPenning.massDefectU.toFixed(6)} u đo bằng Bẫy Penning!`}
      />
    </div>
  );
}
