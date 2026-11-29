"use client";

import type { PwrPlantData } from "../../physics/pwr-plant-engine";

export interface PwrPlantFallbackDiagramProps {
  readonly data: PwrPlantData;
  readonly cutaway: boolean;
  readonly selectedPartId: string | null;
  readonly onSelectPart: (partId: string | null) => void;
}

export function PwrPlantFallbackDiagram({
  data,
  cutaway,
  selectedPartId,
  onSelectPart,
}: PwrPlantFallbackDiagramProps) {
  const rodOffsetPx = (data.rodInsertionPct / 100) * 66;
  const strokeFor = (id: string, fallback: string) =>
    selectedPartId === id ? "#38bdf8" : fallback;

  return (
    <svg
      viewBox="0 0 880 410"
      style={{
        width: "100%",
        height: "auto",
        display: "block",
        background: "#07111f",
        borderRadius: "8px",
        border: "1px solid #1e293b",
      }}
      role="img"
      aria-label="Sơ đồ kỹ thuật mặt cắt 3 vòng tuần hoàn nhà máy điện hạt nhân lò nước áp lực PWR"
    >
      {/* Containment Dome (Loop 1 Sealed Boundary) */}
      <g
        onClick={() => onSelectPart("containment-dome")}
        style={{ cursor: "pointer" }}
      >
        <path
          d="M 38 365 L 38 145 A 185 115 0 0 1 408 145 L 408 365 Z"
          fill={cutaway ? "rgba(15, 23, 42, 0.86)" : "rgba(51, 65, 85, 0.65)"}
          stroke={strokeFor("containment-dome", "#64748b")}
          strokeWidth="4"
        />
        <text x="223" y="48" textAnchor="middle" fill="#cbd5e1" fontSize="12" fontWeight="700">
          NHÀ LÒ GIAM HÃM BÊ TÔNG KÍN KHÍ (VÒNG 1 CÓ PHÓNG XẠ)
        </text>
      </g>

      {/* Loop 1 Hot Leg & U-Tubes & Cold Leg */}
      <path
        d="M 158 195 L 298 195 L 298 282 C 298 158, 346 158, 346 282 L 346 312 L 158 312 Z"
        fill="none"
        stroke="#ea580c"
        strokeWidth="8"
        strokeLinejoin="round"
      />
      <path
        d="M 346 292 L 346 314 L 158 314"
        fill="none"
        stroke="#0284c7"
        strokeWidth="8"
      />

      {/* Pressurizer (~15.5 MPa) */}
      <g onClick={() => onSelectPart("pressurizer")} style={{ cursor: "pointer" }}>
        <line x1="232" y1="195" x2="232" y2="165" stroke="#f59e0b" strokeWidth="5" />
        <rect
          x="212"
          y="96"
          width="40"
          height="70"
          rx="16"
          fill="#1e293b"
          stroke={strokeFor("pressurizer", "#f59e0b")}
          strokeWidth="2.5"
        />
        <rect x="215" y="128" width="34" height="35" rx="8" fill="#ea580c" opacity="0.8" />
        <text x="232" y="88" textAnchor="middle" fill="#fcd34d" fontSize="10" fontWeight="600">
          Điều áp {data.pressurizerMpa.toFixed(1)} MPa
        </text>
      </g>

      {/* Reactor Pressure Vessel (RPV) & UO2 Core */}
      <g onClick={() => onSelectPart("rpv-core")} style={{ cursor: "pointer" }}>
        <rect
          x="86"
          y="152"
          width="92"
          height="182"
          rx="34"
          fill="#0f172a"
          stroke={strokeFor("rpv-core", "#cbd5e1")}
          strokeWidth="3.5"
        />
        {[106, 122, 138, 154].map((fx) => (
          <rect
            key={fx}
            x={fx}
            y="222"
            width="9"
            height="76"
            rx="2"
            fill={data.scramActive ? "#fb923c" : "#f97316"}
            opacity={0.45 + Math.min(0.55, data.neutronFluxNorm * 0.5)}
          />
        ))}
        <text x="132" y="352" textAnchor="middle" fill="#fdba74" fontSize="10.5" fontWeight="700">
          Lõi UO₂ ({data.coreTempC.toFixed(0)} °C)
        </text>
      </g>

      {/* Control Rod Cluster (B4C / Cd) */}
      <g onClick={() => onSelectPart("crdm-rods")} style={{ cursor: "pointer" }}>
        <rect
          x="104"
          y={144 + rodOffsetPx}
          width="56"
          height="7"
          fill="#eab308"
        />
        {[110, 126, 142, 156].map((rx) => (
          <rect
            key={rx}
            x={rx}
            y={151 + rodOffsetPx}
            width="5"
            height="72"
            fill={strokeFor("crdm-rods", "#38bdf8")}
          />
        ))}
        <text x="132" y="135" textAnchor="middle" fill="#7dd3fc" fontSize="10" fontWeight="600">
          Thanh B₄C: {data.rodInsertionPct.toFixed(0)}%
        </text>
      </g>

      {/* Main Coolant Pump */}
      <g onClick={() => onSelectPart("coolant-pump")} style={{ cursor: "pointer" }}>
        <circle
          cx="232"
          cy="314"
          r="19"
          fill="#0f172a"
          stroke={strokeFor("coolant-pump", "#38bdf8")}
          strokeWidth="2.8"
        />
        <text x="232" y="318" textAnchor="middle" fill="#e2e8f0" fontSize="9.5" fontWeight="700">
          MCP
        </text>
        <text x="232" y="348" textAnchor="middle" fill="#93c5fd" fontSize="9.5">
          Bơm {data.coolantPumpPct}%
        </text>
      </g>

      {/* U-Tube Steam Generator */}
      <g onClick={() => onSelectPart("steam-generator")} style={{ cursor: "pointer" }}>
        <rect
          x="280"
          y="104"
          width="86"
          height="216"
          rx="32"
          fill="rgba(14, 116, 144, 0.24)"
          stroke={strokeFor("steam-generator", "#94a3b8")}
          strokeWidth="3"
        />
        <path
          d="M 298 286 L 298 182 A 24 24 0 0 1 346 182 L 346 286"
          fill="none"
          stroke="#fb923c"
          strokeWidth="5"
        />
        <text x="323" y="128" textAnchor="middle" fill="#e0f2fe" fontSize="10" fontWeight="700">
          Hơi sạch V2
        </text>
        <text x="323" y="142" textAnchor="middle" fill="#7dd3fc" fontSize="9.5">
          {data.loop2SteamMpa.toFixed(1)} MPa · 0 Bq
        </text>
      </g>

      {/* Loop 2 Steam & Condensate Lines */}
      <path
        d="M 323 104 L 323 76 L 525 76 L 525 148"
        fill="none"
        stroke="#e2e8f0"
        strokeWidth="6"
      />
      <path
        d="M 525 298 L 366 298"
        fill="none"
        stroke="#38bdf8"
        strokeWidth="5"
      />

      {/* Multi-Stage Steam Turbine */}
      <g onClick={() => onSelectPart("steam-turbine")} style={{ cursor: "pointer" }}>
        <polygon
          points="478,158 575,134 575,222 478,198"
          fill="#1e293b"
          stroke={strokeFor("steam-turbine", "#eab308")}
          strokeWidth="2.8"
        />
        <line x1="575" y1="178" x2="626" y2="178" stroke="#cbd5e1" strokeWidth="6" />
        <text x="528" y="182" textAnchor="middle" fill="#fef08a" fontSize="10.5" fontWeight="700">
          Tua-bin {data.turbineRpm} v/p
        </text>
      </g>

      {/* 3-Phase AC Generator & Grid Transformer */}
      <g onClick={() => onSelectPart("ac-generator")} style={{ cursor: "pointer" }}>
        <rect
          x="624"
          y="146"
          width="86"
          height="64"
          rx="10"
          fill="#1d4ed8"
          stroke={strokeFor("ac-generator", "#60a5fa")}
          strokeWidth="2.8"
        />
        <text x="667" y="175" textAnchor="middle" fill="#ffffff" fontSize="11" fontWeight="700">
          Máy phát 3~
        </text>
        <text x="667" y="192" textAnchor="middle" fill="#bae6fd" fontSize="10.5" fontWeight="700">
          {data.electricalOutputMw.toFixed(0)} MWₑ
        </text>
      </g>

      {/* Condenser & Hyperbolic Cooling Tower (Loop 3) */}
      <g onClick={() => onSelectPart("condenser-cooling")} style={{ cursor: "pointer" }}>
        <rect
          x="484"
          y="238"
          width="90"
          height="68"
          rx="8"
          fill="#0f766e"
          stroke={strokeFor("condenser-cooling", "#2dd4bf")}
          strokeWidth="2.5"
        />
        <text x="529" y="269" textAnchor="middle" fill="#ccfbf1" fontSize="10" fontWeight="700">
          Bình ngưng tụ
        </text>
        <text x="529" y="284" textAnchor="middle" fill="#99f6e4" fontSize="9.5">
          0 Bq phóng xạ
        </text>

        <path
          d="M 574 256 L 752 256 M 752 288 L 574 288"
          stroke="#14b8a6"
          strokeWidth="4.5"
        />
        <path
          d="M 744 358 Q 768 250 756 168 L 826 168 Q 814 250 838 358 Z"
          fill="#334155"
          stroke={strokeFor("condenser-cooling", "#94a3b8")}
          strokeWidth="2.5"
        />
        <text x="791" y="376" textAnchor="middle" fill="#94a3b8" fontSize="10" fontWeight="600">
          Tháp Vòng 3 ({data.loop3OutletC.toFixed(1)} °C)
        </text>
      </g>

      {/* SCADA Status Strip */}
      <g onClick={() => onSelectPart("scada-console")} style={{ cursor: "pointer" }}>
        <rect
          x="456"
          y="330"
          width="265"
          height="52"
          rx="8"
          fill="#0f172a"
          stroke={data.scramActive ? "#ef4444" : strokeFor("scada-console", "#22c55e")}
          strokeWidth="2"
        />
        <text x="588" y="351" textAnchor="middle" fill="#f8fafc" fontSize="11" fontWeight="700">
          SCADA · k_eff = {data.kEff.toFixed(3)} · Q_th = {data.nuclearPowerMw.toFixed(0)} MW_th
        </text>
        <text
          x="588"
          y="370"
          textAnchor="middle"
          fill={data.scramActive ? "#fca5a5" : "#86efac"}
          fontSize="10"
        >
          {data.scramActive
            ? `SCRAM KHẨN CẤP (${data.scramDropDurationSec.toFixed(2)} s) · Bơm tải nhiệt phân rã`
            : `Vòng 1 lỏng dưới sôi (ΔT_sôi = +${data.subcoolingMarginC.toFixed(1)} °C)`}
        </text>
      </g>
    </svg>
  );
}
