"use client";

import type {
  FissionStationMode,
  HahnFrischChamberResponse,
} from "../../physics/fission-chamber-engine";

export interface FissionChamberFallbackDiagramProps {
  readonly stationMode: FissionStationMode;
  readonly cutaway: boolean;
  readonly selectedPartId: string | null;
  readonly onSelectPart: (partId: string | null) => void;
  readonly chamberResponse: HahnFrischChamberResponse;
  readonly controlRodInsertionPct: number;
  readonly kEffective: number;
}

export function FissionChamberFallbackDiagram({
  cutaway,
  selectedPartId,
  onSelectPart,
  chamberResponse,
  controlRodInsertionPct,
  kEffective,
}: FissionChamberFallbackDiagramProps) {
  const strokeFor = (id: string, base: string) => (selectedPartId === id ? "#38bdf8" : base);
  const paraffinEngaged = chamberResponse.paraffinThicknessCm >= 0.5;
  const rodOffsetY = (controlRodInsertionPct / 100) * 86;

  return (
    <svg
      viewBox="0 0 760 360"
      role="img"
      aria-label="Sơ đồ mặt cắt kỹ thuật Buồng phân hạch Hahn–Frisch và Bó thanh nhiên liệu 5×5"
      style={{ width: "100%", height: "auto", display: "block", background: "#07101e", borderRadius: "8px" }}
    >
      <rect x={22} y={310} width={716} height={20} rx={4} fill="#1e293b" stroke="#475569" />

      {/* STATION 1: Hahn–Frisch Ionization Chamber */}
      <text x={210} y={54} textAnchor="middle" fill="#7dd3fc" fontSize="12" fontWeight="700">
        Trạm 1 · Buồng Ion Hóa Phân Hạch Hahn–Frisch (1939)
      </text>

      {/* Am-Be Source */}
      <g onClick={() => onSelectPart("am-be-source")} style={{ cursor: "pointer" }}>
        <rect
          x={38}
          y={116}
          width={82}
          height={54}
          rx={6}
          fill="#475569"
          stroke={strokeFor("am-be-source", "#facc15")}
          strokeWidth={2}
        />
        <text x={79} y={142} textAnchor="middle" fill="#fef08a" fontSize="10.5" fontWeight="700">
          Am–Be
        </text>
        <text x={79} y={157} textAnchor="middle" fill="#e2e8f0" fontSize="9.5">
          n nhanh 2 MeV
        </text>
      </g>

      {/* Sliding Paraffin Moderator Block */}
      <g onClick={() => onSelectPart("paraffin-moderator")} style={{ cursor: "pointer" }}>
        <line x1={155} y1={96} x2={155} y2={232} stroke="#64748b" strokeWidth={2} strokeDasharray="3 3" />
        <rect
          x={140}
          y={paraffinEngaged ? 104 : 188}
          width={Math.max(18, chamberResponse.paraffinThicknessCm * 3.8)}
          height={76}
          rx={5}
          fill="rgba(254, 243, 199, 0.88)"
          stroke={strokeFor("paraffin-moderator", "#f59e0b")}
          strokeWidth={2.2}
        />
        <text x={162} y={88} textAnchor="middle" fill="#fde68a" fontSize="10" fontWeight="700">
          Paraffin: {chamberResponse.paraffinThicknessCm.toFixed(1)} cm
        </text>
      </g>

      {/* Neutron beam line */}
      <line
        x1={120}
        y1={143}
        x2={236}
        y2={143}
        stroke={paraffinEngaged ? "#38bdf8" : "#f59e0b"}
        strokeWidth={2.8}
        strokeDasharray="4 3"
      />

      {/* Parallel-Plate Ionization Chamber */}
      <g onClick={() => onSelectPart("ionization-chamber")} style={{ cursor: "pointer" }}>
        <rect
          x={238}
          y={98}
          width={122}
          height={90}
          rx={10}
          fill={cutaway ? "rgba(30, 41, 59, 0.45)" : "#334155"}
          stroke={strokeFor("ionization-chamber", "#cbd5e1")}
          strokeWidth={2.2}
        />
        <line x1={266} y1={110} x2={266} y2={176} stroke="#f59e0b" strokeWidth={5} />
        <line x1={328} y1={110} x2={328} y2={176} stroke="#38bdf8" strokeWidth={4} />
        {paraffinEngaged && (
          <>
            <line x1={270} y1={143} x2={316} y2={122} stroke="#fb7185" strokeWidth={3.5} />
            <line x1={270} y1={143} x2={314} y2={165} stroke="#4ade80" strokeWidth={3.5} />
          </>
        )}
        <text x={299} y={204} textAnchor="middle" fill="#cbd5e1" fontSize="10">
          Bản cực phủ ²³⁵U₃O₈
        </text>
      </g>

      {/* Preamp -> DSO */}
      <g onClick={() => onSelectPart("preamp-oscilloscope")} style={{ cursor: "pointer" }}>
        <path d="M299,188 L299,242 L205,242" fill="none" stroke="#4ade80" strokeWidth={2.2} />
        <rect
          x={74}
          y={242}
          width={254}
          height={54}
          rx={6}
          fill="#05130f"
          stroke={strokeFor("preamp-oscilloscope", "#22c55e")}
          strokeWidth={2}
        />
        <text x={201} y={262} textAnchor="middle" fill="#4ade80" fontSize="10.5" fontWeight="700">
          DAO ĐỘNG KÝ (DSO) · σ_f = {chamberResponse.effectiveCrossSectionBarn.toFixed(1)} barn
        </text>
        <text x={201} y={282} textAnchor="middle" fill="#fde047" fontSize="11" fontFamily="monospace">
          {paraffinEngaged ? "Xung phân hạch ~102 mV (>> α ~5 mV)" : "Chưa làm chậm: chỉ thấy gợn α ~5 mV"}
        </text>
      </g>

      {/* STATION 2: 5×5 Fuel Rod Lattice */}
      <text x={576} y={54} textAnchor="middle" fill="#4ade80" fontSize="12" fontWeight="700">
        Trạm 2 · Bó Nhiên Liệu 5×5 ²³⁵U &amp; Hệ Số Nhân k = {kEffective.toFixed(2)}
      </text>

      <g onClick={() => onSelectPart("fuel-rod-lattice")} style={{ cursor: "pointer" }}>
        <rect
          x={448}
          y={114}
          width={256}
          height={180}
          rx={10}
          fill="rgba(2, 132, 199, 0.18)"
          stroke={strokeFor("fuel-rod-lattice", "#38bdf8")}
          strokeWidth={2.2}
        />
        {[0, 1, 2, 3, 4].map((idx) => (
          <rect
            key={idx}
            x={478 + idx * 44}
            y={136}
            width={14}
            height={142}
            rx={3}
            fill="#d4a44c"
            stroke="#fef08a"
            strokeWidth={0.8}
          />
        ))}
      </g>

      {/* Control Rod Absorber Spider */}
      <g onClick={() => onSelectPart("control-rod-spider")} style={{ cursor: "pointer" }}>
        <rect
          x={470}
          y={72 + rodOffsetY * 0.45}
          width={212}
          height={12}
          rx={3}
          fill="#0f172a"
          stroke={strokeFor("control-rod-spider", "#f59e0b")}
          strokeWidth={1.8}
        />
        {[0, 1, 2, 3].map((idx) => (
          <rect
            key={idx}
            x={501 + idx * 44}
            y={84 + rodOffsetY * 0.45}
            width={9}
            height={98}
            fill="#1e293b"
            stroke="#94a3b8"
            strokeWidth={0.9}
          />
        ))}
        <text x={576} y={346} textAnchor="middle" fill="#cbd5e1" fontSize="10.5">
          Hạ thanh điều khiển Boron: {controlRodInsertionPct}%
        </text>
      </g>
    </svg>
  );
}
