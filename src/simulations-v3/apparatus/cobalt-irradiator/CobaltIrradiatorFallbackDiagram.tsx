"use client";

import {
  IRRADIATION_PRODUCT_SPECS,
  type CobaltIrradiatorData,
} from "../../physics/cobalt-irradiator-engine";

export interface CobaltIrradiatorFallbackDiagramProps {
  readonly data: CobaltIrradiatorData;
  readonly selectedPartId: string | null;
  readonly onSelectPart: (partId: string | null) => void;
}

export function CobaltIrradiatorFallbackDiagram({
  data,
  selectedPartId,
  onSelectPart,
}: CobaltIrradiatorFallbackDiagramProps) {
  const hoistFrac = data.sourceHoistPct / 100;
  // Source rack center Y: 318 (bottom of pool) -> 158 (center of chamber)
  const rackCenterY = 318 - hoistFrac * 160;
  const cartonX = 95 + data.conveyorPhase * 655;
  const productSpec = IRRADIATION_PRODUCT_SPECS[data.productId];
  const strokeFor = (id: string, fallback: string) =>
    selectedPartId === id ? "#38bdf8" : fallback;

  return (
    <svg
      viewBox="0 0 860 405"
      style={{
        width: "100%",
        height: "auto",
        display: "block",
        background: "#07111f",
        borderRadius: "8px",
        border: "1px solid #1e293b",
      }}
      role="img"
      aria-label="Sơ đồ kỹ thuật mặt cắt buồng chiếu xạ công nghiệp Cobalt-60, bể nước Cherenkov và cổng kiểm chứng GM 0 Bq dư"
    >
      {/* Biological Concrete Labyrinth Shield (1.8 m walls & roof) */}
      <g onClick={() => onSelectPart("concrete-labyrinth")} style={{ cursor: "pointer" }}>
        <rect
          x="130"
          y="28"
          width="580"
          height="24"
          fill="#475569"
          stroke={strokeFor("concrete-labyrinth", "#64748b")}
          strokeWidth="2"
        />
        {/* Left & Right Chicane Labyrinth Baffles */}
        <rect x="130" y="52" width="36" height="190" fill="#475569" />
        <rect x="232" y="92" width="32" height="150" fill="#64748b" />
        <rect x="576" y="92" width="32" height="150" fill="#64748b" />
        <rect x="674" y="52" width="36" height="190" fill="#475569" />
        {/* Floor Decks around Deep Storage Pool */}
        <rect x="30" y="242" width="318" height="24" fill="#475569" />
        <rect x="492" y="242" width="338" height="24" fill="#475569" />
        <text x="420" y="44" textAnchor="middle" fill="#f8fafc" fontSize="11" fontWeight="700">
          TƯỜNG BÊ TÔNG SINH HỌC DÀY 1,8 m &amp; VÁCH MÊ CUNG CHẮN TIA TÁN XẠ
        </text>
      </g>

      {/* Deep Deionized Water Pool & Blue Cherenkov Glow */}
      <g onClick={() => onSelectPart("deionized-pool")} style={{ cursor: "pointer" }}>
        <rect
          x="348"
          y="242"
          width="144"
          height="142"
          fill="rgba(2, 132, 199, 0.36)"
          stroke={strokeFor("deionized-pool", "#38bdf8")}
          strokeWidth="2.5"
        />
        <circle
          cx="420"
          cy={Math.max(268, rackCenterY)}
          r="46"
          fill="rgba(56, 189, 248, 0.34)"
        />
        <text x="420" y="376" textAnchor="middle" fill="#bae6fd" fontSize="10" fontWeight="600">
          Bể nước khử ion sâu 5,5 m (Ánh sáng xanh Cherenkov)
        </text>
      </g>

      {/* Cable Hoist & Co-60 Pencil Source Rack */}
      <g onClick={() => onSelectPart("cable-hoist")} style={{ cursor: "pointer" }}>
        <rect x="392" y="8" width="56" height="20" rx="4" fill="#1d4ed8" stroke="#60a5fa" />
        <line x1="406" y1="28" x2="406" y2={rackCenterY - 24} stroke="#cbd5e1" strokeWidth="2" />
        <line x1="434" y1="28" x2="434" y2={rackCenterY - 24} stroke="#cbd5e1" strokeWidth="2" />
      </g>

      <g onClick={() => onSelectPart("co60-source-rack")} style={{ cursor: "pointer" }}>
        {hoistFrac > 0.22 && (
          <circle
            cx="420"
            cy={rackCenterY}
            r="92"
            fill="rgba(56, 189, 248, 0.14)"
            stroke="#38bdf8"
            strokeDasharray="5 4"
          />
        )}
        <rect
          x="382"
          y={rackCenterY - 24}
          width="76"
          height="48"
          rx="4"
          fill="#0f172a"
          stroke={strokeFor("co60-source-rack", "#7dd3fc")}
          strokeWidth="2.2"
        />
        {[392, 404, 416, 428, 440, 450].map((px) => (
          <line
            key={px}
            x1={px}
            y1={rackCenterY - 19}
            x2={px}
            y2={rackCenterY + 19}
            stroke="#38bdf8"
            strokeWidth="3"
          />
        ))}
        <text x="420" y={rackCenterY - 30} textAnchor="middle" fill="#7dd3fc" fontSize="10" fontWeight="700">
          ⁶⁰Co ({data.sourceHoistPct.toFixed(0)}%)
        </text>
      </g>

      {/* Safety Interlock Door (Left Access) */}
      <g onClick={() => onSelectPart("interlock-door")} style={{ cursor: "pointer" }}>
        <rect
          x={data.interlockClosed ? 104 : 62}
          y="138"
          width="18"
          height="104"
          rx="3"
          fill={data.interlockClosed ? "#eab308" : "#ef4444"}
          stroke={strokeFor("interlock-door", "#fef08a")}
          strokeWidth="2"
        />
        <text
          x="84"
          y="128"
          textAnchor="middle"
          fill={data.interlockClosed ? "#4ade80" : "#fca5a5"}
          fontSize="10"
          fontWeight="700"
        >
          {data.interlockClosed ? "Cửa Interlock: ĐÓNG" : "Cửa MỞ: NGẮT NGUỒN"}
        </text>
      </g>

      {/* Overhead Monorail Conveyor & Carton with Radiochromic Dosimeter */}
      <g onClick={() => onSelectPart("monorail-conveyor")} style={{ cursor: "pointer" }}>
        <line x1="65" y1="74" x2="785" y2="74" stroke="#94a3b8" strokeWidth="4" />
        <line x1={cartonX} y1="74" x2={cartonX} y2="112" stroke="#cbd5e1" strokeWidth="2.5" />
        <rect
          x={cartonX - 28}
          y="112"
          width="56"
          height="44"
          rx="5"
          fill="#b45309"
          stroke={strokeFor("monorail-conveyor", "#fbbf24")}
          strokeWidth="2"
        />
        {/* Radiochromic Dosimeter Sticker changing Yellow -> Orange -> Red */}
        <rect
          x={cartonX - 11}
          y="125"
          width="22"
          height="14"
          rx="2"
          fill={data.dosimeterHex}
          stroke="#ffffff"
          strokeWidth="1"
        />
        <text x={cartonX} y="170" textAnchor="middle" fill="#fde68a" fontSize="10" fontWeight="700">
          {data.absorbedDoseKgy.toFixed(2)} / {productSpec.targetDoseKgy} kGy
        </text>
      </g>

      {/* Exit Portal GM Contamination Monitor (0 Bq residual) */}
      <g onClick={() => onSelectPart("gm-exit-portal")} style={{ cursor: "pointer" }}>
        <rect
          x="742"
          y="64"
          width="54"
          height="178"
          rx="6"
          fill="rgba(20, 83, 45, 0.28)"
          stroke={strokeFor("gm-exit-portal", "#22c55e")}
          strokeWidth="2.5"
        />
        <text x="769" y="206" textAnchor="middle" fill="#4ade80" fontSize="11" fontWeight="800">
          GM PORTAL
        </text>
        <text x="769" y="222" textAnchor="middle" fill="#bbf7d0" fontSize="10.5" fontWeight="700">
          {data.residualActivityBq} Bq dư
        </text>
      </g>

      {/* Bottom Technical Summary Bar */}
      <text x="430" y="294" textAnchor="start" fill="#94a3b8" fontSize="10.5">
        {/* Positioned cleanly to the right of pool */}
      </text>
      <g transform="translate(508, 280)">
        <rect x="0" y="0" width="322" height="102" rx="8" fill="#0f172a" stroke="#1e293b" />
        <text x="14" y="24" fill="#38bdf8" fontSize="11.5" fontWeight="700">
          Đối tượng: {productSpec.nameVi}
        </text>
        <text x="14" y="46" fill="#e2e8f0" fontSize="11">
          Suất liều trên mặt bể: {data.poolSurfaceDoseUsvH.toFixed(2)} µSv/h
        </text>
        <text x="14" y="66" fill="#e2e8f0" fontSize="11">
          Hành lang ngoài bê tông: {data.exteriorCorridorDoseUsvH.toFixed(2)} µSv/h (An toàn)
        </text>
        <text x="14" y="86" fill="#4ade80" fontSize="11" fontWeight="700">
          Kiểm chứng tia γ (1,17 &amp; 1,33 MeV): 0 Bq phóng xạ cảm ứng!
        </text>
      </g>
    </svg>
  );
}
