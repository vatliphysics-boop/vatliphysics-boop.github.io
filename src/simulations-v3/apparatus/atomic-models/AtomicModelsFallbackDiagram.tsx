"use client";

import {
  THOMSON_MAX_DEFLECTION_DEG,
  type AtomicModelId,
  type ElectronSamplePoint,
} from "../../physics/atomic-models-engine";

export interface AtomicModelsFallbackDiagramProps {
  readonly activeModel: AtomicModelId;
  readonly compareSideBySide: boolean;
  readonly showPositiveCharge: boolean;
  readonly samples: readonly ElectronSamplePoint[];
  readonly highlightLatest: boolean;
  readonly selectedPartId: string | null;
  readonly onSelectPart: (partId: string | null) => void;
}

const PX_PER_A0 = 44;

export function AtomicModelsFallbackDiagram({
  activeModel,
  compareSideBySide,
  showPositiveCharge,
  samples,
  highlightLatest,
  selectedPartId,
  onSelectPart,
}: AtomicModelsFallbackDiagramProps) {
  const isCloud = activeModel === "cloud" && !compareSideBySide;
  const latest = highlightLatest && samples.length > 0 ? samples[samples.length - 1] : null;

  if (isCloud) {
    return (
      <svg
        viewBox="-180 -155 360 310"
        style={{ width: "100%", maxHeight: "400px", display: "block", margin: "0 auto" }}
        role="img"
        aria-label={`Bản vẽ mặt cắt z = 0 đám mây electron Hydrogen 1s (${samples.length} mẫu đo)`}
      >
        <rect x="-176" y="-150" width="352" height="300" rx="10" fill="#071120" stroke="#1e293b" />
        <line x1="-150" y1="0" x2="150" y2="0" stroke="#1e293b" />
        <line x1="0" y1="-130" x2="0" y2="130" stroke="#1e293b" />
        <circle cx="0" cy="0" r={PX_PER_A0} fill="none" stroke="#38bdf8" strokeOpacity="0.45" strokeDasharray="4 4" />
        <circle cx="0" cy="0" r={PX_PER_A0 * 2} fill="none" stroke="#334155" strokeDasharray="2 5" />
        <text x={-PX_PER_A0 - 4} y="-5" textAnchor="end" fill="#93c5fd" fontSize="10" fontWeight="700">
          1a₀
        </text>

        <text x="0" y="-132" textAnchor="middle" fill="#bae6fd" fontSize="12" fontWeight="700">
          Lát cắt qua hạt nhân (z = 0) · Đám mây Hydrogen 1s ({samples.length} mẫu)
        </text>

        {samples.map((pt) => (
          <circle
            key={pt.id}
            cx={pt.xA0 * PX_PER_A0}
            cy={-pt.yA0 * PX_PER_A0}
            r={samples.length > 250 ? 1.9 : 2.4}
            fill="#38bdf8"
            fillOpacity={0.85}
          />
        ))}

        {latest && (
          <circle
            cx={latest.xA0 * PX_PER_A0}
            cy={-latest.yA0 * PX_PER_A0}
            r="6.5"
            fill="none"
            stroke="#fde047"
            strokeWidth="1.8"
          />
        )}

        <circle
          cx="0"
          cy="0"
          r={showPositiveCharge ? "5.2" : "3.6"}
          fill="#ff4d4f"
          stroke="#ffffff"
          strokeWidth="1"
          onClick={() => onSelectPart("quantum-cloud-chamber")}
          style={{ cursor: "pointer" }}
        />
        <text x="0" y="138" textAnchor="middle" fill="#fde047" fontSize="10.5" fontWeight="600">
          Mật độ chấm ∝ |ψ₁ₛ|² = (1/πa₀³)·e⁻²ʳ/ᵃ⁰ · Hạt nhân +1e ở tâm phóng đại ~10⁴ lần
        </text>
      </svg>
    );
  }

  return (
    <svg
      viewBox="0 0 680 340"
      style={{ width: "100%", height: "auto", display: "block" }}
      role="img"
      aria-label="Bản vẽ mặt cắt bàn đối chứng hai buồng tán xạ hạt alpha: Buồng A Thomson (góc lệch nhỏ hơn 0,1 độ) và Buồng B Rutherford (có hạt lệch góc lớn và phản xạ trên 90 độ)"
    >
      <rect x="6" y="6" width="668" height="328" rx="10" fill="#071120" stroke="#1e293b" />

      {/* BUỒNG A: THOMSON (TRÊN) */}
      <g
        onClick={() => onSelectPart(selectedPartId === "chamber-thomson" ? null : "chamber-thomson")}
        style={{ cursor: "pointer" }}
        opacity={!compareSideBySide && activeModel === "rutherford" ? 0.55 : 1}
      >
        <rect
          x="22"
          y="18"
          width="636"
          height="142"
          rx="8"
          fill="#0b182c"
          stroke={selectedPartId === "chamber-thomson" ? "#38bdf8" : "#1e293b"}
          strokeWidth="1.5"
        />
        <text x="36" y="38" fill="#fca5a5" fontSize="12" fontWeight="700">
          Buồng A · Mô hình Thomson (1904 · Điện tích dương trải đều khắp nguyên tử ~10⁻¹⁰ m)
        </text>
        <text x="642" y="38" textAnchor="end" fill="#7dd3fc" fontSize="11.5" fontWeight="700">
          θ_max ≈ {THOMSON_MAX_DEFLECTION_DEG.toFixed(3)}° (&lt; 0,1°)
        </text>

        {/* Súng chì α A */}
        <rect x="42" y="74" width="68" height="32" rx="4" fill="#475569" stroke="#94a3b8" />
        <text x="76" y="94" textAnchor="middle" fill="#f8fafc" fontSize="10" fontWeight="700">
          Nguồn α
        </text>

        {/* Chùm tia α song song đi thẳng xuyên qua khối cầu dương */}
        {[-20, -10, 0, 10, 20].map((dy) => (
          <line
            key={dy}
            x1="110"
            y1={90 + dy}
            x2="556"
            y2={90 + dy + (dy * 0.02)}
            stroke="#38bdf8"
            strokeWidth="2"
            strokeOpacity="0.88"
          />
        ))}

        {/* Khối cầu dương phân bố đều Thomson */}
        <circle
          cx="340"
          cy="90"
          r="46"
          fill={showPositiveCharge ? "rgba(248, 113, 113, 0.28)" : "rgba(148, 163, 184, 0.08)"}
          stroke={showPositiveCharge ? "#f87171" : "#64748b"}
          strokeWidth="2"
        />
        {showPositiveCharge &&
          [
            [-18, -16],
            [18, -16],
            [0, 0],
            [-16, 18],
            [18, 18],
          ].map(([dx, dy], idx) => (
            <text key={idx} x={340 + dx} y={94 + dy} textAnchor="middle" fill="#fecaca" fontSize="12" fontWeight="700">
              +
            </text>
          ))}

        {/* Màn ZnS Buồng A */}
        <path d="M 548 48 A 62 62 0 0 1 548 132" fill="none" stroke="#4ade80" strokeWidth="4" />
        <circle cx="560" cy="90" r="7" fill="#86efac" />
        <text x="574" y="94" fill="#86efac" fontSize="10.5" fontWeight="700">
          100% tụ tại 0°
        </text>
      </g>

      {/* BUỒNG B: RUTHERFORD (DƯỚI) */}
      <g
        onClick={() => onSelectPart(selectedPartId === "chamber-rutherford" ? null : "chamber-rutherford")}
        style={{ cursor: "pointer" }}
        opacity={!compareSideBySide && activeModel === "thomson" ? 0.55 : 1}
      >
        <rect
          x="22"
          y="176"
          width="636"
          height="146"
          rx="8"
          fill="#0b182c"
          stroke={selectedPartId === "chamber-rutherford" ? "#38bdf8" : "#1e293b"}
          strokeWidth="1.5"
        />
        <text x="36" y="196" fill="#fde047" fontSize="12" fontWeight="700">
          Buồng B · Mô hình hạt nhân Rutherford (1911 · Điện tích dương tập trung ở hạt nhân ~10⁻¹⁵ m)
        </text>
        <text x="642" y="196" textAnchor="end" fill="#fda4af" fontSize="11.5" fontWeight="700">
          &gt;99% thẳng · Có tia lệch rộng &amp; dội ngược &gt;90°
        </text>

        <rect x="42" y="234" width="68" height="32" rx="4" fill="#475569" stroke="#94a3b8" />
        <text x="76" y="254" textAnchor="middle" fill="#f8fafc" fontSize="10" fontWeight="700">
          Nguồn α
        </text>

        {/* Đa số tia đi thẳng qua khoảng trống nguyên tử */}
        {[-26, -16, 16, 26].map((dy) => (
          <line key={dy} x1="110" y1={250 + dy} x2="556" y2={250 + dy} stroke="#7dd3fc" strokeWidth="1.9" />
        ))}
        {/* Tia lệch góc rộng Coulomb */}
        <path d="M 110 244 Q 334 244 495 198" fill="none" stroke="#fbbf24" strokeWidth="2.3" />
        {/* Tia va chạm trực diện bật ngược > 90° */}
        <path d="M 110 251 Q 332 251 215 304" fill="none" stroke="#fb7185" strokeWidth="2.5" />

        {/* Vòng quỹ đạo cổ điển & Hạt nhân cực nhỏ ở tâm */}
        <ellipse cx="340" cy="250" rx="46" ry="28" fill="none" stroke="#38bdf8" strokeOpacity="0.45" strokeDasharray="5 3" />
        {showPositiveCharge && <circle cx="340" cy="250" r="14" fill="rgba(255, 77, 79, 0.28)" />}
        <circle cx="340" cy="250" r="5" fill="#ff4d4f" stroke="#ffffff" strokeWidth="1.2" />

        {/* Màn ZnS Buồng B (bao quanh cả góc ngược) */}
        <path d="M 205 298 A 145 58 0 1 0 205 202" fill="none" stroke="#4ade80" strokeWidth="3.5" strokeOpacity="0.7" />
        <circle cx="560" cy="250" r="6" fill="#86efac" />
        <circle cx="495" cy="198" r="4.5" fill="#fde047" />
        <circle cx="215" cy="304" r="5" fill="#fb7185" />
        <text x="225" y="313" fill="#fda4af" fontSize="10.5" fontWeight="700">
          Phản xạ &gt; 90°!
        </text>
      </g>
    </svg>
  );
}
