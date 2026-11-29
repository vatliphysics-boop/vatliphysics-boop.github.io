"use client";

import type {
  PenningMeasurementResult,
  PenningStationMode,
} from "../../physics/penning-gamma-engine";

export interface PenningGammaFallbackDiagramProps {
  readonly stationMode: PenningStationMode;
  readonly cutaway: boolean;
  readonly selectedPartId: string | null;
  readonly onSelectPart: (partId: string | null) => void;
  readonly penningResult: PenningMeasurementResult;
}

export function PenningGammaFallbackDiagram({
  stationMode,
  cutaway,
  selectedPartId,
  onSelectPart,
  penningResult,
}: PenningGammaFallbackDiagramProps) {
  const strokeFor = (id: string, base: string) => (selectedPartId === id ? "#38bdf8" : base);

  return (
    <svg
      viewBox="0 0 760 360"
      role="img"
      aria-label="Sơ đồ mặt cắt kỹ thuật Bẫy Penning siêu dẫn và Phổ kế Gamma bắt neutron"
      style={{ width: "100%", height: "auto", display: "block", background: "#07101e", borderRadius: "8px" }}
    >
      {/* Optical Bench Base */}
      <rect x={24} y={308} width={712} height={22} rx={4} fill="#1e293b" stroke="#475569" />
      <text x={380} y={346} textAnchor="middle" fill="#94a3b8" fontSize="11">
        Bản vẽ mặt cắt kỹ thuật đồng bộ · Bấm vào từng khối thiết bị để tra cứu nguyên lí thực nghiệm
      </text>

      {/* STATION 1: Penning Trap Mass Spectrometer */}
      <g
        onClick={() => onSelectPart("superconducting-solenoid")}
        style={{ cursor: "pointer" }}
      >
        <rect
          x={44}
          y={76}
          width={290}
          height={152}
          rx={14}
          fill={cutaway ? "rgba(29, 78, 216, 0.24)" : "#1e3a8a"}
          stroke={strokeFor("superconducting-solenoid", stationMode === "penning_trap" ? "#38bdf8" : "#475569")}
          strokeWidth={2.4}
        />
        <rect x={68} y={102} width={242} height={100} rx={8} fill="#0b1324" stroke="#94a3b8" strokeDasharray={cutaway ? "5 3" : undefined} />
        <text x={189} y={66} textAnchor="middle" fill="#7dd3fc" fontSize="12" fontWeight="700">
          Trạm 1 · Bẫy Penning Siêu Dẫn (B = {penningResult.magneticFieldT.toFixed(1)} T)
        </text>
      </g>

      {/* Hyperbolic Quadrupole Electrodes + Circulating Ion Orbit */}
      <g
        onClick={() => onSelectPart("hyperbolic-electrodes")}
        style={{ cursor: "pointer" }}
      >
        <path d="M126,118 Q152,152 126,186" fill="none" stroke={strokeFor("hyperbolic-electrodes", "#f59e0b")} strokeWidth={4} />
        <path d="M252,118 Q226,152 252,186" fill="none" stroke={strokeFor("hyperbolic-electrodes", "#f59e0b")} strokeWidth={4} />
        <ellipse
          cx={189}
          cy={152}
          rx={32}
          ry={32}
          fill="rgba(56, 189, 248, 0.1)"
          stroke="#38bdf8"
          strokeWidth={2}
          strokeDasharray="4 3"
        />
        <circle cx={221} cy={152} r={5.5} fill="#facc15" />
        <text x={189} y={156} textAnchor="middle" fill="#f8fafc" fontSize="11.5" fontWeight="700">
          {penningResult.nuclide.ionLabel}
        </text>
      </g>

      {/* BNC Pickup -> Digital Cyclotron Frequency Counter */}
      <g
        onClick={() => onSelectPart("cyclotron-counter")}
        style={{ cursor: "pointer" }}
      >
        <path d="M189,186 L189,246" stroke="#38bdf8" strokeWidth={2.5} />
        <rect
          x={84}
          y={246}
          width={210}
          height={52}
          rx={6}
          fill="#0f172a"
          stroke={strokeFor("cyclotron-counter", "#0284c7")}
          strokeWidth={2}
        />
        <text x={189} y={266} textAnchor="middle" fill="#38bdf8" fontSize="10.5" fontWeight="700">
          MÁY ĐẾM TẦN SỐ CYCLOTRON (BNC)
        </text>
        <text x={189} y={285} textAnchor="middle" fill="#4ade80" fontSize="12" fontFamily="monospace" fontWeight="700">
          f_c = {penningResult.measuredCyclotronFreqMHz.toFixed(5)} MHz
        </text>
      </g>

      {/* STATION 2: Chadwick & Goldhaber ¹₁H(n, γ)²₁H */}
      <text x={548} y={66} textAnchor="middle" fill="#fbbf24" fontSize="12" fontWeight="700">
        Trạm 2 · Bắt Neutron Nhiệt ¹₁H(n, γ)²₁H (E_γ = 2,2246 MeV)
      </text>

      <g
        onClick={() => onSelectPart("thermal-neutron-collimator")}
        style={{ cursor: "pointer" }}
      >
        <rect
          x={386}
          y={128}
          width={86}
          height={48}
          rx={6}
          fill="#475569"
          stroke={strokeFor("thermal-neutron-collimator", "#cbd5e1")}
          strokeWidth={2}
        />
        <text x={429} y={156} textAnchor="middle" fill="#f8fafc" fontSize="10.5" fontWeight="700">
          Chùm n nhiệt
        </text>
        <line x1={472} y1={152} x2={516} y2={152} stroke="#7dd3fc" strokeWidth={2.5} strokeDasharray="4 3" />
      </g>

      <g
        onClick={() => onSelectPart("hydrogen-target")}
        style={{ cursor: "pointer" }}
      >
        <rect
          x={518}
          y={114}
          width={56}
          height={76}
          rx={8}
          fill="rgba(254, 243, 199, 0.85)"
          stroke={strokeFor("hydrogen-target", "#f59e0b")}
          strokeWidth={2.2}
        />
        <text x={546} y={148} textAnchor="middle" fill="#0f172a" fontSize="10.5" fontWeight="700">
          Bia ¹₁H
        </text>
        <text x={546} y={164} textAnchor="middle" fill="#78350f" fontSize="9.5">
          Paraffin
        </text>
        <line x1={574} y1={152} x2={616} y2={152} stroke="#fbbf24" strokeWidth={2.8} strokeDasharray="3 2" />
      </g>

      <g
        onClick={() => onSelectPart("shielded-gamma-detector")}
        style={{ cursor: "pointer" }}
      >
        <rect
          x={618}
          y={114}
          width={106}
          height={76}
          rx={8}
          fill={cutaway ? "rgba(71, 85, 105, 0.38)" : "#334155"}
          stroke={strokeFor("shielded-gamma-detector", "#94a3b8")}
          strokeWidth={2.2}
        />
        <rect x={628} y={130} width={42} height={44} rx={4} fill="#0284c7" />
        <rect x={672} y={136} width={42} height={32} rx={4} fill="#d97706" />
        <text x={671} y={106} textAnchor="middle" fill="#cbd5e1" fontSize="10">
          NaI(Tl)/HPGe + PMT
        </text>

        <path d="M671,190 L671,246" stroke="#4ade80" strokeWidth={2.4} />
        <rect x={488} y={246} width={226} height={52} rx={6} fill="#0f172a" stroke="#22c55e" strokeWidth={1.8} />
        <text x={601} y={266} textAnchor="middle" fill="#4ade80" fontSize="10.5" fontWeight="700">
          PHỔ KẾ ĐA KÊNH MCA (BNC)
        </text>
        <text x={601} y={285} textAnchor="middle" fill="#fde047" fontSize="11.5" fontFamily="monospace" fontWeight="700">
          Đỉnh E_γ = 2,2246 MeV → Δm_D = 0,002388 u
        </text>
      </g>
    </svg>
  );
}
