"use client";

import type { MassSpectrometerSimulationResult } from "../../physics/mass-spectrometer-engine";
import { radiusMetersToWorldUnits } from "./geometry";

const PEAK_COLORS = ["#38bdf8", "#4ade80", "#fbbf24", "#fb7185"] as const;

export interface MassSpectrometerFallbackDiagramProps {
  readonly simResult: MassSpectrometerSimulationResult;
  readonly highlightedA: number | null;
  readonly selectedPartId: string | null;
  readonly onSelectPart: (partId: string | null) => void;
  readonly onSelectIsotopeA: (a: number) => void;
}

export function MassSpectrometerFallbackDiagram({
  simResult,
  highlightedA,
  selectedPartId,
  onSelectPart,
  onSelectIsotopeA,
}: MassSpectrometerFallbackDiagramProps) {
  const slitX = 285;
  const beamY = 82;

  return (
    <svg
      viewBox="0 0 680 350"
      style={{ width: "100%", height: "auto", display: "block" }}
      role="img"
      aria-label={`Bản vẽ mặt cắt kỹ thuật Khối phổ kế Bainbridge – Aston đang phân tích nguyên tố ${simResult.element.nameVi}`}
    >
      <rect x="6" y="6" width="668" height="338" rx="10" fill="#071120" stroke="#1e293b" />

      {/* 1. Nguồn ion & Khe tăng tốc S1 */}
      <g
        onClick={() => onSelectPart(selectedPartId === "ion-source" ? null : "ion-source")}
        style={{ cursor: "pointer" }}
      >
        <rect
          x="22"
          y="54"
          width="88"
          height="56"
          rx="6"
          fill="#1e293b"
          stroke={selectedPartId === "ion-source" ? "#38bdf8" : "#94a3b8"}
          strokeWidth="1.8"
        />
        <circle cx="60" cy="82" r="14" fill="rgba(56, 189, 248, 0.28)" />
        <text x="66" y="44" textAnchor="middle" fill="#bae6fd" fontSize="11" fontWeight="700">
          Nguồn ion ({simResult.element.symbol}⁺)
        </text>
        <text x="66" y="124" textAnchor="middle" fill="#94a3b8" fontSize="10">
          U_acc = {simResult.acceleratingVoltageKV.toFixed(1)} kV
        </text>
      </g>

      {/* 2. Bộ lọc vận tốc Wien (E ⊥ B0) */}
      <g
        onClick={() => onSelectPart(selectedPartId === "wien-filter" ? null : "wien-filter")}
        style={{ cursor: "pointer" }}
      >
        <rect
          x="124"
          y="46"
          width="142"
          height="72"
          rx="6"
          fill="rgba(15, 23, 42, 0.85)"
          stroke={selectedPartId === "wien-filter" ? "#38bdf8" : "#475569"}
          strokeWidth="1.5"
        />
        {/* Hai bản tụ điện phẳng +E / -E */}
        <rect x="134" y="54" width="122" height="6" rx="2" fill="#f59e0b" />
        <rect x="134" y="104" width="122" height="6" rx="2" fill="#38bdf8" />
        <text x="195" y="38" textAnchor="middle" fill="#fde047" fontSize="11" fontWeight="700">
          Bộ lọc Wien (v = E/B₀)
        </text>
        <text x="195" y="132" textAnchor="middle" fill="#cbd5e1" fontSize="9.8">
          v = {(simResult.selectedVelocityMPerS / 1e5).toFixed(2)}·10⁵ m/s
        </text>
      </g>

      {/* Tia ion lệch tốc độ bị chặn tại hàm khe S2 */}
      <path d="M 110 82 Q 205 80 278 63" fill="none" stroke="#94a3b8" strokeWidth="1.4" strokeDasharray="3 2" />
      <path d="M 110 82 Q 205 84 278 101" fill="none" stroke="#94a3b8" strokeWidth="1.4" strokeDasharray="3 2" />
      {/* Chùm đơn tốc v = E/B0 đi thẳng qua khe S2 */}
      <line x1="94" y1={beamY} x2={slitX} y2={beamY} stroke="#38bdf8" strokeWidth="2.6" />

      {/* 3. Khe chuẩn trực chọn vận tốc S2 */}
      <g
        onClick={() => onSelectPart(selectedPartId === "collimator-slit-s2" ? null : "collimator-slit-s2")}
        style={{ cursor: "pointer" }}
      >
        <rect x={slitX - 5} y="44" width="10" height="31" fill="#d4a44c" />
        <rect x={slitX - 5} y="89" width="10" height="31" fill="#d4a44c" />
        <text x={slitX} y="36" textAnchor="middle" fill="#fef08a" fontSize="10.5" fontWeight="700">
          S₂
        </text>
      </g>

      {/* 4. Buồng từ trường đều phân tích B */}
      <g
        onClick={() => onSelectPart(selectedPartId === "analyzing-magnet" ? null : "analyzing-magnet")}
        style={{ cursor: "pointer" }}
      >
        <rect
          x={slitX}
          y="28"
          width="368"
          height="300"
          rx="10"
          fill="#0a192f"
          stroke={selectedPartId === "analyzing-magnet" ? "#38bdf8" : "#1d4ed8"}
          strokeWidth="1.8"
        />
        <text x="548" y="50" textAnchor="middle" fill="#93c5fd" fontSize="12" fontWeight="700">
          Từ trường đều B = {simResult.analyzingMagneticT.toFixed(2)} T
        </text>
        <text x="548" y="66" textAnchor="middle" fill="#64748b" fontSize="10">
          R = m·v / (q·B) ∝ A
        </text>

        {/* Kí hiệu đường sức từ vuông góc mặt phẳng */}
        {[340, 415, 490, 565].map((gx) =>
          [110, 175, 240, 295].map((gy) => (
            <text key={`${gx}-${gy}`} x={gx} y={gy} fill="#1e3a8a" fontSize="12" textAnchor="middle">
              ×
            </text>
          )),
        )}
      </g>

      {/* 5. Dải cốc thu Faraday dọc trục x = slitX */}
      <g
        onClick={() => onSelectPart(selectedPartId === "faraday-detector" ? null : "faraday-detector")}
        style={{ cursor: "pointer" }}
      >
        <rect
          x={slitX - 18}
          y="132"
          width="16"
          height="190"
          rx="3"
          fill="#334155"
          stroke={selectedPartId === "faraday-detector" ? "#38bdf8" : "#94a3b8"}
        />
        <text x={slitX - 26} y="232" textAnchor="end" fill="#86efac" fontSize="11" fontWeight="700">
          Dải cốc Faraday
        </text>
        <text x={slitX - 26} y="247" textAnchor="end" fill="#94a3b8" fontSize="9.8">
          (D = 2R)
        </text>
      </g>

      {/* 6. Các cung tròn bán nguyệt 180° tách đồng vị theo số khối A */}
      {simResult.peaks.map((pk, idx) => {
        const rPx = Math.max(28, Math.min(118, radiusMetersToWorldUnits(pk.radiusM) * 70));
        const endY = beamY + 2 * rPx;
        const color = PEAK_COLORS[idx % PEAK_COLORS.length];
        const isHi = highlightedA === null || highlightedA === pk.isotope.a;

        return (
          <g
            key={pk.isotope.a}
            onClick={() => onSelectIsotopeA(pk.isotope.a)}
            style={{ cursor: "pointer" }}
            opacity={isHi ? 1 : 0.35}
          >
            <path
              d={`M ${slitX} ${beamY} A ${rPx} ${rPx} 0 0 1 ${slitX} ${endY.toFixed(1)}`}
              fill="none"
              stroke={color}
              strokeWidth={pk.expectedIntensityPct > 50 ? "3" : "2.1"}
            />
            <circle cx={slitX - 2} cy={endY} r="5" fill={color} />
            <text x={slitX + rPx + 8} y={beamY + rPx + 4} fill={color} fontSize="11" fontWeight="700">
              {pk.isotope.label} (R = {(pk.radiusM * 100).toFixed(1)} cm)
            </text>
          </g>
        );
      })}
    </svg>
  );
}
