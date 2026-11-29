"use client";

import type { Ba137mScalerStateData } from "../../physics/ba137m-scaler-engine";

export interface Ba137mScalerFallbackDiagramProps {
  readonly data: Ba137mScalerStateData;
  readonly cutaway: boolean;
  readonly selectedPartId: string | null;
  readonly onSelectPart: (partId: string | null) => void;
}

export function Ba137mScalerFallbackDiagram({
  data,
  cutaway,
  selectedPartId,
  onSelectPart,
}: Ba137mScalerFallbackDiagramProps) {
  const strokeFor = (id: string, fallback: string) =>
    selectedPartId === id ? "#38bdf8" : fallback;

  return (
    <svg
      viewBox="0 0 680 370"
      style={{
        width: "100%",
        height: "auto",
        display: "block",
        background: "#07101d",
        borderRadius: "8px",
        border: "1px solid #1e293b",
      }}
      role="img"
      aria-label="Sơ đồ mặt cắt trạm thực hành bộ sinh đồng vị Ba-137m, tháp chì GM và máy đếm xung Scaler-Timer"
    >
      {/* Bench surface */}
      <rect x="20" y="332" width="640" height="16" rx="4" fill="#1e293b" stroke="#475569" />

      {/* Cosmic background rays descending onto lead castle */}
      {[195, 255, 310, 365].map((rx, idx) => (
        <g key={rx}>
          <line
            x1={rx - 14}
            y1="16"
            x2={rx}
            y2={idx === 2 ? 195 : 88}
            stroke="#fbbf24"
            strokeWidth="1.3"
            strokeDasharray="4 3"
          />
          <text x="278" y="28" textAnchor="middle" fill="#fbbf24" fontSize="9.5">
            Phông tia vũ trụ tự nhiên (bị tháp chì cản ~88%)
          </text>
        </g>
      ))}

      {/* 1. Isotope Generator Cow (Cs-137 -> Ba-137m) */}
      <g style={{ cursor: "pointer" }} onClick={() => onSelectPart("isotope_cow_eluter")}>
        <rect
          x="52"
          y="152"
          width="94"
          height="108"
          rx="8"
          fill="#475569"
          stroke={strokeFor("isotope_cow_eluter", "#94a3b8")}
          strokeWidth="2"
        />
        <rect x="52" y="194" width="94" height="18" fill="#eab308" />
        <text x="99" y="207" textAnchor="middle" fill="#0f172a" fontSize="9.5" fontWeight="700">
          ¹³⁷Cs → ¹³⁷ᵐBa
        </text>
        {/* Eluent syringe on top */}
        <rect
          x="84"
          y="88"
          width="30"
          height="62"
          rx="4"
          fill="rgba(224,242,254,0.22)"
          stroke="#7dd3fc"
        />
        <line x1="99" y1="62" x2="99" y2="112" stroke="#cbd5e1" strokeWidth="5" />
        <line x1="84" y1="62" x2="114" y2="62" stroke="#cbd5e1" strokeWidth="4" />
        {/* Stand legs */}
        <line x1="64" y1="260" x2="64" y2="332" stroke="#94a3b8" strokeWidth="5" />
        <line x1="134" y1="260" x2="134" y2="332" stroke="#94a3b8" strokeWidth="5" />
        <text x="99" y="324" textAnchor="middle" fill="#94a3b8" fontSize="9.5">
          Bò rửa giải đồng vị
        </text>
      </g>

      {/* 2. Thick Lead Shield Castle */}
      <g style={{ cursor: "pointer" }} onClick={() => onSelectPart("lead_shield_castle")}>
        <rect
          x="208"
          y="88"
          width="154"
          height="244"
          rx="8"
          fill={cutaway ? "rgba(51,65,85,0.34)" : "rgba(71,85,105,0.86)"}
          stroke={strokeFor("lead_shield_castle", "#94a3b8")}
          strokeWidth="3"
        />
        {/* Left & right thick lead walls */}
        <rect x="208" y="88" width="32" height="244" fill="#475569" stroke="#64748b" />
        <rect x="330" y="88" width="32" height="244" fill="#475569" stroke="#64748b" />
        <text x="285" y="78" textAnchor="middle" fill="#cbd5e1" fontSize="10" fontWeight="600">
          Tháp chì giảm phông (Pb 3,5 cm)
        </text>
      </g>

      {/* 3. End-Window GM Detector inside Castle */}
      <g style={{ cursor: "pointer" }} onClick={() => onSelectPart("gm_end_window_tube")}>
        <rect
          x="257"
          y="112"
          width="56"
          height="108"
          rx="5"
          fill="#cbd5e1"
          stroke={strokeFor("gm_end_window_tube", "#38bdf8")}
          strokeWidth="2"
        />
        <rect x="259" y="216" width="52" height="6" fill="#d97706" />
        <text x="285" y="162" textAnchor="middle" fill="#0f172a" fontSize="10" fontWeight="700">
          Ống GM
        </text>
        <text x="285" y="176" textAnchor="middle" fill="#1e293b" fontSize="8.5">
          Cửa sổ mica
        </text>
      </g>

      {/* 4. Sample Planchet Dish & Upward Gamma/IC Electrons */}
      <g style={{ cursor: "pointer" }} onClick={() => onSelectPart("sample_planchet")}>
        <rect x="246" y="292" width="78" height="7" rx="2" fill="#334155" />
        <ellipse
          cx="285"
          cy="286"
          rx="28"
          ry="7"
          fill="#38bdf8"
          stroke={strokeFor("sample_planchet", "#e2e8f0")}
          strokeWidth="2"
        />
        {data.samplePlaced &&
          [-14, 0, 14].map((dx) => (
            <line
              key={dx}
              x1={285 + dx}
              y1="276"
              x2={285 + dx * 0.7}
              y2="225"
              stroke="#4ade80"
              strokeWidth="2"
              strokeDasharray="4 3"
            />
          ))}
        <text x="285" y="316" textAnchor="middle" fill="#7dd3fc" fontSize="9.5">
          Chén mẫu ({data.currentNetBq.toFixed(0)} Bq)
        </text>
      </g>

      {/* 5. Coaxial BNC Cable */}
      <g style={{ cursor: "pointer" }} onClick={() => onSelectPart("bnc_coax_link")}>
        <path
          d="M 285 88 C 285 42, 430 42, 456 178"
          fill="none"
          stroke={strokeFor("bnc_coax_link", "#64748b")}
          strokeWidth="4.5"
        />
        <text x="382" y="54" textAnchor="middle" fill="#94a3b8" fontSize="9.5">
          Cáp đồng trục BNC (HV 450 V)
        </text>
      </g>

      {/* 6. Digital Scaler-Timer & Data Logger */}
      <g style={{ cursor: "pointer" }} onClick={() => onSelectPart("scaler_timer_unit")}>
        <rect
          x="442"
          y="162"
          width="202"
          height="170"
          rx="10"
          fill="#0f172a"
          stroke={strokeFor("scaler_timer_unit", "#475569")}
          strokeWidth="2.5"
        />
        <rect x="458" y="182" width="170" height="84" rx="6" fill="#052e16" stroke="#10b981" />
        <text x="468" y="202" fill="#86efac" fontSize="10" fontWeight="700">
          SCALER-TIMER · CỬA ĐẾM {data.gateSec.toFixed(0)}s
        </text>
        <text
          x="468"
          y="232"
          fill="#4ade80"
          fontSize="20"
          fontFamily="monospace"
          fontWeight="700"
        >
          H = {data.currentNetBq.toFixed(1)} Bq
        </text>
        <text x="468" y="254" fill="#a7f3d0" fontSize="10.5" fontFamily="monospace">
          t = {data.sampleElapsedSec.toFixed(0)} s · Phông = {data.backgroundBq.toFixed(1)} Bq
        </text>
        <circle
          cx="618"
          cy="298"
          r="7"
          fill={data.pulseFlashSec > 0 ? "#4ade80" : "#14532d"}
          stroke="#86efac"
        />
        <text x="530" y="302" fill="#cbd5e1" fontSize="10">
          Đã ghi {data.rows.length}/8 mốc Bảng 25.1
        </text>
      </g>
    </svg>
  );
}
