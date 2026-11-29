"use client";

import type { TokamakEquilibriumResult } from "../../physics/tokamak-engine";

export interface TokamakFallbackDiagramProps {
  readonly selectedPartId: string | null;
  readonly onSelectPart: (partId: string | null) => void;
  readonly eq: TokamakEquilibriumResult;
}

export function TokamakFallbackDiagram({
  selectedPartId,
  onSelectPart,
  eq,
}: TokamakFallbackDiagramProps) {
  const strokeFor = (id: string, base: string) => (selectedPartId === id ? "#38bdf8" : base);
  const plasmaRx = Math.round(62 * eq.pinchRadiusNorm);
  const plasmaRy = Math.round(86 * eq.pinchRadiusNorm);

  return (
    <svg
      viewBox="0 0 760 360"
      role="img"
      aria-label="Sơ đồ mặt cắt hình xuyến Toroidal và tiết diện chữ D Poloidal của buồng Tokamak"
      style={{ width: "100%", height: "auto", display: "block", background: "#07101e", borderRadius: "8px" }}
    >
      {/* LEFT: Toroidal Top-Down Cross Section */}
      <text x={200} y={32} textAnchor="middle" fill="#7dd3fc" fontSize="12" fontWeight="700">
        Mặt cắt ngang Toroidal (16 cuộn dây TF &amp; tiêm NBI)
      </text>

      {/* Vacuum Vessel Ring */}
      <g onClick={() => onSelectPart("vacuum-vessel-diverter")} style={{ cursor: "pointer" }}>
        <circle
          cx={200}
          cy={186}
          r={126}
          fill="#0b1324"
          stroke={strokeFor("vacuum-vessel-diverter", "#94a3b8")}
          strokeWidth={3}
        />
      </g>

      {/* Helical Confined Plasma Ring */}
      <g onClick={() => onSelectPart("helical-plasma")} style={{ cursor: "pointer" }}>
        <circle
          cx={200}
          cy={186}
          r={88}
          fill="none"
          stroke={eq.qGain >= 1 ? "#facc15" : "#38bdf8"}
          strokeWidth={Math.round(38 * eq.pinchRadiusNorm)}
          strokeOpacity={0.42}
        />
        <circle
          cx={200}
          cy={186}
          r={88}
          fill="none"
          stroke="#38bdf8"
          strokeWidth={1.8}
          strokeDasharray="6 4"
        />
      </g>

      {/* Central Solenoid */}
      <g onClick={() => onSelectPart("central-solenoid")} style={{ cursor: "pointer" }}>
        <circle
          cx={200}
          cy={186}
          r={36}
          fill="#1e293b"
          stroke={strokeFor("central-solenoid", "#d97706")}
          strokeWidth={3}
        />
        <text x={200} y={190} textAnchor="middle" fill="#fde68a" fontSize="10" fontWeight="700">
          CS
        </text>
      </g>

      {/* 16 Radial TF Coil Spokes */}
      <g onClick={() => onSelectPart("tf-pf-coils")} style={{ cursor: "pointer" }}>
        {Array.from({ length: 16 }, (_, i) => {
          const ang = (i / 16) * Math.PI * 2;
          const x1 = 200 + Math.cos(ang) * 40;
          const y1 = 186 + Math.sin(ang) * 40;
          const x2 = 200 + Math.cos(ang) * 134;
          const y2 = 186 + Math.sin(ang) * 134;
          return (
            <line
              key={i}
              x1={x1}
              y1={y1}
              x2={x2}
              y2={y2}
              stroke={strokeFor("tf-pf-coils", "#1d4ed8")}
              strokeWidth={3.2}
            />
          );
        })}
      </g>

      {/* Tangential NBI Injector */}
      <g onClick={() => onSelectPart("nbi-rf-heating")} style={{ cursor: "pointer" }}>
        <rect
          x={22}
          y={114}
          width={64}
          height={28}
          rx={4}
          fill="#334155"
          stroke={strokeFor("nbi-rf-heating", "#38bdf8")}
          strokeWidth={2}
        />
        <line x1={86} y1={128} x2={166} y2={142} stroke="#38bdf8" strokeWidth={3} strokeDasharray="4 2" />
        <text x={54} y={132} textAnchor="middle" fill="#e0f2fe" fontSize="9.5" fontWeight="700">
          NBI {eq.heatingPowerMW} MW
        </text>
      </g>

      {/* RIGHT: Poloidal D-Shaped Cross Section */}
      <text x={562} y={32} textAnchor="middle" fill="#4ade80" fontSize="12" fontWeight="700">
        Mặt cắt đứng Poloidal (Thắt từ B = {eq.magneticFieldT.toFixed(1)} T &amp; Tấm chăn Li)
      </text>

      {/* Outer D-shaped TF Coil */}
      <g onClick={() => onSelectPart("tf-pf-coils")} style={{ cursor: "pointer" }}>
        <rect
          x={448}
          y={58}
          width={228}
          height={252}
          rx={68}
          fill="none"
          stroke={strokeFor("tf-pf-coils", "#1d4ed8")}
          strokeWidth={7}
        />
      </g>

      {/* Lithium Breeding Blanket */}
      <g onClick={() => onSelectPart("lithium-blanket")} style={{ cursor: "pointer" }}>
        <ellipse
          cx={562}
          cy={178}
          rx={92}
          ry={112}
          fill="rgba(217, 119, 6, 0.2)"
          stroke={strokeFor("lithium-blanket", "#f59e0b")}
          strokeWidth={8}
        />
        <text x={662} y={92} fill="#fde68a" fontSize="10" fontWeight="700">
          Chăn Lithium
        </text>
      </g>

      {/* Pinched Plasma Core */}
      <g onClick={() => onSelectPart("helical-plasma")} style={{ cursor: "pointer" }}>
        <ellipse
          cx={562}
          cy={174}
          rx={plasmaRx}
          ry={plasmaRy}
          fill={eq.qGain >= 1 ? "rgba(250, 204, 21, 0.34)" : "rgba(56, 189, 248, 0.28)"}
          stroke={eq.qGain >= 1 ? "#fde047" : "#38bdf8"}
          strokeWidth={2.5}
        />
        <text x={562} y={172} textAnchor="middle" fill="#f8fafc" fontSize="11" fontWeight="700">
          {eq.temperatureMK.toFixed(0)} triệu K
        </text>
        <text x={562} y={188} textAnchor="middle" fill="#bbf7d0" fontSize="10.5" fontWeight="700">
          Q = {eq.qGain.toFixed(2)}
        </text>

        {/* Ballistic 14.1 MeV fusion neutrons escaping into Lithium blanket */}
        {eq.fusionPowerMW >= 5 &&
          [-0.7, -0.2, 0.35, 0.85].map((ang, idx) => (
            <line
              key={idx}
              x1={562 + Math.cos(ang) * 28}
              y1={174 + Math.sin(ang) * 32}
              x2={562 + Math.cos(ang) * 92}
              y2={174 + Math.sin(ang) * 104}
              stroke="#fef08a"
              strokeWidth={2}
              strokeDasharray="3 2"
            />
          ))}
      </g>

      {/* Tungsten Diverter at bottom */}
      <g onClick={() => onSelectPart("vacuum-vessel-diverter")} style={{ cursor: "pointer" }}>
        <path
          d="M524,274 L544,296 L580,296 L600,274"
          fill="#1e293b"
          stroke="#94a3b8"
          strokeWidth={3}
        />
        <text x={562} y={328} textAnchor="middle" fill="#94a3b8" fontSize="10.5">
          Máng Diverter Tungsten thu gom tro ⁴₂He
        </text>
      </g>
    </svg>
  );
}
