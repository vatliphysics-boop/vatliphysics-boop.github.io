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
  const rodOffsetPx = (data.rodInsertionPct / 100) * 68;
  const pressBar = (data.pressurizerMpa * 10).toFixed(0);
  const steamBar = (data.loop2SteamMpa * 10).toFixed(0);
  const effPct =
    data.nuclearPowerMw > 10
      ? ((data.electricalOutputMw / data.nuclearPowerMw) * 100).toFixed(1)
      : "0.0";

  const strokeFor = (id: string, fallback: string) =>
    selectedPartId === id ? "#38bdf8" : fallback;

  return (
    <svg
      viewBox="0 0 980 560"
      style={{
        width: "100%",
        height: "auto",
        display: "block",
        background: "#07111f",
        borderRadius: "8px",
        border: "1px solid #1e293b",
      }}
      role="img"
      aria-label="Sơ đồ nhiệt động lực học SGK 3 vòng tuần hoàn nhà máy điện hạt nhân lò nước áp lực PWR và chuỗi biến đổi năng lượng"
    >
      {/* Top Header & Color-Coded Thermodynamic Legend */}
      <rect x="18" y="12" width="944" height="40" rx="8" fill="#0f172a" stroke="#1e293b" />
      <text x="32" y="36" fill="#f8fafc" fontSize="12.5" fontWeight="800">
        SƠ ĐỒ NGUYÊN LÍ 3 VÒNG TUẦN HOÀN LÒ NƯỚC ÁP LỰC PWR (SGK VẬT LÍ 12)
      </text>
      <g transform="translate(532, 22)" fontSize="10.5" fontWeight="600">
        <rect x="0" y="2" width="10" height="10" rx="2" fill="#ea580c" />
        <text x="15" y="11" fill="#fdba74">
          Lỏng ~320 °C / 155 bar
        </text>
        <rect x="156" y="2" width="10" height="10" rx="2" fill="#fde047" />
        <text x="171" y="11" fill="#fef08a">
          Hơi bão hòa ~68 bar
        </text>
        <rect x="302" y="2" width="10" height="10" rx="2" fill="#14b8a6" />
        <text x="317" y="11" fill="#99f6e4">
          Nước ngưng V3
        </text>
      </g>

      {/* ==================== LOOP 1: PRIMARY CONTAINMENT ==================== */}
      <g onClick={() => onSelectPart("containment-dome")} style={{ cursor: "pointer" }}>
        <path
          d="M 24 434 L 24 156 A 190 92 0 0 1 404 156 L 404 434 Z"
          fill={cutaway ? "rgba(15, 23, 42, 0.88)" : "rgba(51, 65, 85, 0.62)"}
          stroke={strokeFor("containment-dome", "#64748b")}
          strokeWidth="3.5"
        />
        <text x="214" y="92" textAnchor="middle" fill="#e2e8f0" fontSize="11.5" fontWeight="800">
          VÒNG 1 — NHÀ GIAM HÃM BÊ TÔNG DỰ ỨNG LỰC KÍN KHÍ
        </text>
        <text x="214" y="109" textAnchor="middle" fill="#93c5fd" fontSize="10" fontWeight="600">
          Áp suất {pressBar} bar ({data.pressurizerMpa.toFixed(1)} MPa) · T_sôi ={" "}
          {data.saturationTempC.toFixed(0)} °C · Nước lỏng không sôi
        </text>
      </g>

      {/* Loop 1 Subcooled Hot Leg (325°C) & Cold Leg (290°C) */}
      <path
        d="M 148 234 L 304 234 L 304 334"
        fill="none"
        stroke="#ea580c"
        strokeWidth="8"
        strokeLinejoin="round"
      />
      <text x="224" y="252" textAnchor="middle" fill="#fdba74" fontSize="10" fontWeight="700">
        Nhánh nóng {data.loop1HotLegC.toFixed(0)} °C
      </text>
      <path
        d="M 350 334 L 350 350 L 148 350"
        fill="none"
        stroke="#0284c7"
        strokeWidth="8"
        strokeLinejoin="round"
      />

      {/* Pressurizer (~155 bar, Heaters & Spray) */}
      <g onClick={() => onSelectPart("pressurizer")} style={{ cursor: "pointer" }}>
        <line x1="224" y1="234" x2="224" y2="208" stroke="#f59e0b" strokeWidth="5" />
        <rect
          x="202"
          y="138"
          width="44"
          height="72"
          rx="16"
          fill="#0f172a"
          stroke={strokeFor("pressurizer", "#f59e0b")}
          strokeWidth="2.4"
        />
        <rect x="206" y="172" width="36" height="34" rx="8" fill="#0284c7" opacity="0.72" />
        <line x1="214" y1="202" x2="214" y2="184" stroke="#f97316" strokeWidth="2.5" />
        <line x1="224" y1="202" x2="224" y2="184" stroke="#f97316" strokeWidth="2.5" />
        <line x1="234" y1="202" x2="234" y2="184" stroke="#f97316" strokeWidth="2.5" />
        <text x="224" y="130" textAnchor="middle" fill="#fcd34d" fontSize="10" fontWeight="700">
          Điều áp {pressBar} bar
        </text>
      </g>

      {/* Reactor Pressure Vessel (RPV) & Soft-Blue Cherenkov UO2 Core */}
      <g onClick={() => onSelectPart("rpv-core")} style={{ cursor: "pointer" }}>
        <rect
          x="56"
          y="184"
          width="94"
          height="192"
          rx="34"
          fill="#0b1528"
          stroke={strokeFor("rpv-core", "#cbd5e1")}
          strokeWidth="3.5"
        />
        <rect
          x="68"
          y="256"
          width="70"
          height="92"
          rx="10"
          fill="rgba(56, 189, 248, 0.26)"
        />
        {[76, 93, 110, 127].map((fx) => (
          <rect
            key={fx}
            x={fx}
            y="262"
            width="8"
            height="80"
            rx="2"
            fill={data.scramActive ? "#fb923c" : "#f97316"}
            opacity={0.48 + Math.min(0.52, data.neutronFluxNorm * 0.48)}
          />
        ))}
        <text x="103" y="395" textAnchor="middle" fill="#fdba74" fontSize="10.5" fontWeight="700">
          Lõi UO₂ ({data.coreTempC.toFixed(0)} °C)
        </text>
        <text x="103" y="411" textAnchor="middle" fill="#7dd3fc" fontSize="9.5">
          Phát sáng Cherenkov
        </text>
      </g>

      {/* Overhead CRDM & Control Rod Cluster */}
      <g onClick={() => onSelectPart("crdm-rods")} style={{ cursor: "pointer" }}>
        <rect
          x="74"
          y={170 + rodOffsetPx}
          width="58"
          height="6"
          rx="2"
          fill="#eab308"
        />
        {[80, 96, 112, 126].map((rx) => (
          <rect
            key={rx}
            x={rx}
            y={176 + rodOffsetPx}
            width="4.5"
            height="76"
            fill={strokeFor("crdm-rods", "#22d3ee")}
          />
        ))}
        <text x="103" y="156" textAnchor="middle" fill="#67e8f9" fontSize="10" fontWeight="700">
          CRDM B₄C: {data.rodInsertionPct.toFixed(0)}%
        </text>
      </g>

      {/* Main Coolant Pump (MCP) */}
      <g onClick={() => onSelectPart("coolant-pump")} style={{ cursor: "pointer" }}>
        <circle
          cx="224"
          cy="350"
          r="19"
          fill="#0f172a"
          stroke={strokeFor("coolant-pump", "#38bdf8")}
          strokeWidth="2.8"
        />
        <text x="224" y="354" textAnchor="middle" fill="#f8fafc" fontSize="9.5" fontWeight="800">
          MCP
        </text>
        <text x="224" y="386" textAnchor="middle" fill="#93c5fd" fontSize="10" fontWeight="600">
          Nhánh lạnh {data.loop1ColdLegC.toFixed(0)} °C
        </text>
        <text x="224" y="401" textAnchor="middle" fill="#64748b" fontSize="9.5">
          Bơm V1: {data.coolantPumpPct}%
        </text>
      </g>

      {/* Cutaway U-Tube Steam Generator (Loop 1 / Loop 2 Barrier) */}
      <g onClick={() => onSelectPart("steam-generator")} style={{ cursor: "pointer" }}>
        <rect
          x="284"
          y="142"
          width="88"
          height="220"
          rx="32"
          fill="rgba(14, 116, 144, 0.25)"
          stroke={strokeFor("steam-generator", "#94a3b8")}
          strokeWidth="3"
        />
        <path
          d="M 304 334 L 304 222 A 23 23 0 0 1 350 222 L 350 334"
          fill="none"
          stroke="#fb923c"
          strokeWidth="5"
        />
        <text x="328" y="168" textAnchor="middle" fill="#f8fafc" fontSize="10" fontWeight="700">
          Bình sinh hơi
        </text>
        <text x="328" y="183" textAnchor="middle" fill="#fde047" fontSize="9.5" fontWeight="600">
          Ống chữ U cách ly
        </text>
      </g>

      {/* ==================== LOOP 2: SECONDARY TURBINE-GENERATOR ==================== */}
      <rect
        x="418"
        y="64"
        width="312"
        height="370"
        rx="10"
        fill="rgba(15, 23, 42, 0.55)"
        stroke="#1e293b"
        strokeDasharray="5 4"
      />
      <text x="574" y="86" textAnchor="middle" fill="#fef08a" fontSize="11.5" fontWeight="800">
        VÒNG 2 — HƠI BÃO HÒA &amp; TUA-BIN (0 Bq PHÓNG XẠ)
      </text>
      <text x="574" y="103" textAnchor="middle" fill="#cbd5e1" fontSize="10">
        Hơi sạch {steamBar} bar · {data.loop2SteamTempC.toFixed(0)} °C → Quay trục đồng bộ
      </text>

      {/* Main Steam Line & Feedwater Return */}
      <path
        d="M 328 142 L 328 122 L 516 122 L 516 168"
        fill="none"
        stroke="#fde047"
        strokeWidth="6"
        strokeLinejoin="round"
      />
      <line x1="516" y1="238" x2="516" y2="282" stroke="#bae6fd" strokeWidth="5" />
      <path d="M 464 318 L 372 318" fill="none" stroke="#38bdf8" strokeWidth="5" />

      {/* Multi-Stage Steam Turbine */}
      <g onClick={() => onSelectPart("steam-turbine")} style={{ cursor: "pointer" }}>
        <polygon
          points="460,174 572,150 572,242 460,218"
          fill="#1e293b"
          stroke={strokeFor("steam-turbine", "#facc15")}
          strokeWidth="2.8"
        />
        <line x1="572" y1="196" x2="606" y2="196" stroke="#cbd5e1" strokeWidth="6" />
        <text x="518" y="193" textAnchor="middle" fill="#fef08a" fontSize="10.5" fontWeight="800">
          Tua-bin đa tầng
        </text>
        <text x="518" y="209" textAnchor="middle" fill="#e2e8f0" fontSize="10" fontWeight="600">
          {data.turbineRpm} vòng/phút
        </text>
      </g>

      {/* 3-Phase AC Generator & Step-up Transformer */}
      <g onClick={() => onSelectPart("ac-generator")} style={{ cursor: "pointer" }}>
        <rect
          x="604"
          y="160"
          width="112"
          height="74"
          rx="10"
          fill="#1e3a8a"
          stroke={strokeFor("ac-generator", "#4ade80")}
          strokeWidth="2.6"
        />
        <text x="660" y="185" textAnchor="middle" fill="#ffffff" fontSize="10.5" fontWeight="800">
          Máy phát 3 pha
        </text>
        <text x="660" y="202" textAnchor="middle" fill="#86efac" fontSize="11" fontWeight="800">
          {data.electricalOutputMw.toFixed(0)} MWₑ
        </text>
        <text x="660" y="219" textAnchor="middle" fill="#bae6fd" fontSize="9.5">
          Biến áp nâng áp 50 Hz
        </text>
      </g>

      {/* Surface Condenser Box */}
      <g onClick={() => onSelectPart("condenser-cooling")} style={{ cursor: "pointer" }}>
        <rect
          x="464"
          y="282"
          width="108"
          height="66"
          rx="8"
          fill="#0f766e"
          stroke={strokeFor("condenser-cooling", "#2dd4bf")}
          strokeWidth="2.4"
        />
        <text x="518" y="311" textAnchor="middle" fill="#ccfbf1" fontSize="10.5" fontWeight="700">
          Bình ngưng tụ
        </text>
        <text x="518" y="328" textAnchor="middle" fill="#99f6e4" fontSize="9.5">
          Hơi kiệt → Nước cấp V2
        </text>
      </g>

      {/* SCADA Status Card inside Loop 2 Footer */}
      <g onClick={() => onSelectPart("scada-console")} style={{ cursor: "pointer" }}>
        <rect
          x="432"
          y="366"
          width="284"
          height="56"
          rx="8"
          fill="#091326"
          stroke={data.scramActive ? "#ef4444" : strokeFor("scada-console", "#34d399")}
          strokeWidth="2"
        />
        <text x="574" y="388" textAnchor="middle" fill="#f8fafc" fontSize="10.5" fontWeight="700">
          SCADA · k_eff = {data.kEff.toFixed(3)} ({data.reactivityPcm >= 0 ? "+" : ""}
          {data.reactivityPcm} pcm)
        </text>
        <text
          x="574"
          y="407"
          textAnchor="middle"
          fill={data.scramActive ? "#fca5a5" : "#86efac"}
          fontSize="10"
          fontWeight="600"
        >
          {data.scramActive
            ? `SCRAM KHẨN CẤP (${data.scramDropDurationSec.toFixed(2)} s) · Bơm tải nhiệt phân rã`
            : `An toàn dưới sôi: ΔT_sôi = +${data.subcoolingMarginC.toFixed(1)} °C · 0 Bq rò rỉ`}
        </text>
      </g>

      {/* ==================== LOOP 3: COOLING TOWER ==================== */}
      <g onClick={() => onSelectPart("condenser-cooling")} style={{ cursor: "pointer" }}>
        <rect
          x="740"
          y="64"
          width="222"
          height="370"
          rx="10"
          fill="rgba(15, 23, 42, 0.55)"
          stroke="#1e293b"
          strokeDasharray="5 4"
        />
        <text x="851" y="86" textAnchor="middle" fill="#5eead4" fontSize="11.5" fontWeight="800">
          VÒNG 3 — THÁP GIẢI NHIỆT
        </text>
        <text x="851" y="103" textAnchor="middle" fill="#cbd5e1" fontSize="10">
          Thải nhiệt {data.rejectedHeatMw.toFixed(0)} MW_th · 0 Bq
        </text>

        {/* Rising Clean Water Vapor Mist */}
        <ellipse cx="852" cy="152" rx="34" ry="12" fill="rgba(226, 232, 240, 0.28)" />
        <ellipse cx="866" cy="134" rx="44" ry="14" fill="rgba(226, 232, 240, 0.18)" />

        {/* Loop 3 Warm & Cool Pipes */}
        <line x1="572" y1="298" x2="812" y2="298" stroke="#14b8a6" strokeWidth="5" />
        <line x1="812" y1="332" x2="572" y2="332" stroke="#0ea5e9" strokeWidth="5" />
        <text x="774" y="290" textAnchor="middle" fill="#5eead4" fontSize="9.5" fontWeight="700">
          {data.loop3OutletC.toFixed(1)} °C
        </text>
        <text x="774" y="348" textAnchor="middle" fill="#7dd3fc" fontSize="9.5" fontWeight="700">
          {data.loop3InletC.toFixed(1)} °C
        </text>

        {/* Hyperbolic Cooling Tower Silhouette */}
        <path
          d="M 800 374 Q 826 266 814 174 L 890 174 Q 878 266 904 374 Z"
          fill="#334155"
          stroke={strokeFor("condenser-cooling", "#94a3b8")}
          strokeWidth="2.5"
        />
        <text x="852" y="396" textAnchor="middle" fill="#e2e8f0" fontSize="10.5" fontWeight="700">
          Tháp Hyperbol đối lưu
        </text>
        <text x="852" y="413" textAnchor="middle" fill="#94a3b8" fontSize="9.5">
          Bốc hơi nước sạch làm mát
        </text>
      </g>

      {/* ==================== EXPLICIT 4-STAGE ENERGY CONVERSION BAR ==================== */}
      <rect x="18" y="446" width="944" height="102" rx="10" fill="#0b1528" stroke="#1e293b" />
      <text x="34" y="468" fill="#38bdf8" fontSize="11.5" fontWeight="800">
        CHUỖI CHUYỂN HÓA NĂNG LƯỢNG TRONG NHÀ MÁY ĐIỆN HẠT NHÂN (HẠT NHÂN → NHIỆT NĂNG → CƠ NĂNG → ĐIỆN NĂNG):
      </text>

      {/* Stage 1: Nuclear Energy */}
      <rect x="30" y="478" width="208" height="58" rx="8" fill="#172554" stroke="#38bdf8" strokeWidth="1.6" />
      <text x="134" y="500" textAnchor="middle" fill="#7dd3fc" fontSize="11" fontWeight="800">
        1. NĂNG LƯỢNG HẠT NHÂN
      </text>
      <text x="134" y="519" textAnchor="middle" fill="#f8fafc" fontSize="10.5" fontWeight="600">
        Phân hạch ²³⁵U: {data.nuclearPowerMw.toFixed(0)} MW_th
      </text>

      <text x="251" y="512" textAnchor="middle" fill="#38bdf8" fontSize="16" fontWeight="800">
        →
      </text>

      {/* Stage 2: Thermal Energy */}
      <rect x="264" y="478" width="222" height="58" rx="8" fill="#431407" stroke="#f97316" strokeWidth="1.6" />
      <text x="375" y="500" textAnchor="middle" fill="#fdba74" fontSize="11" fontWeight="800">
        2. NHIỆT NĂNG (V1 → V2)
      </text>
      <text x="375" y="519" textAnchor="middle" fill="#f8fafc" fontSize="10.5" fontWeight="600">
        Nước {pressBar} bar → Hơi: {data.thermalTransferMw.toFixed(0)} MW_th
      </text>

      <text x="499" y="512" textAnchor="middle" fill="#facc15" fontSize="16" fontWeight="800">
        →
      </text>

      {/* Stage 3: Mechanical Energy */}
      <rect x="512" y="478" width="206" height="58" rx="8" fill="#422006" stroke="#facc15" strokeWidth="1.6" />
      <text x="615" y="500" textAnchor="middle" fill="#fef08a" fontSize="11" fontWeight="800">
        3. CƠ NĂNG QUAY TRỤC
      </text>
      <text x="615" y="519" textAnchor="middle" fill="#f8fafc" fontSize="10.5" fontWeight="600">
        Tua-bin hơi: {data.mechanicalShaftMw.toFixed(0)} MW
      </text>

      <text x="731" y="512" textAnchor="middle" fill="#4ade80" fontSize="16" fontWeight="800">
        →
      </text>

      {/* Stage 4: Electrical Energy */}
      <rect x="744" y="478" width="204" height="58" rx="8" fill="#052e16" stroke="#22c55e" strokeWidth="1.6" />
      <text x="846" y="500" textAnchor="middle" fill="#86efac" fontSize="11" fontWeight="800">
        4. ĐIỆN NĂNG XOAY CHIỀU
      </text>
      <text x="846" y="519" textAnchor="middle" fill="#f8fafc" fontSize="10.5" fontWeight="700">
        {data.electricalOutputMw.toFixed(0)} MWₑ (Hiệu suất {effPct}%)
      </text>
    </svg>
  );
}
