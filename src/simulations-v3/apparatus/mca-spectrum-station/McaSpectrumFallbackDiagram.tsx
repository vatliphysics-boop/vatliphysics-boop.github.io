"use client";

import {
  MCA_REACTION_CASES,
  type McaSpectrumStateData,
} from "../../physics/mca-spectrum-engine";

export interface McaSpectrumFallbackDiagramProps {
  readonly data: McaSpectrumStateData;
  readonly cutaway: boolean;
  readonly selectedPartId: string | null;
  readonly onSelectPart: (partId: string | null) => void;
}

export function McaSpectrumFallbackDiagram({
  data,
  cutaway,
  selectedPartId,
  onSelectPart,
}: McaSpectrumFallbackDiagramProps) {
  const reaction = MCA_REACTION_CASES[data.caseId];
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
      aria-label="Sơ đồ mặt cắt trạm phân tích phổ năng lượng hạt nhân đa kênh MCA"
    >
      {/* Bench */}
      <rect x="18" y="334" width="644" height="16" rx="4" fill="#1e293b" stroke="#475569" />

      {/* 1. LN2 Dewar + HPGe / Recoil Detector on Left */}
      <g style={{ cursor: "pointer" }} onClick={() => onSelectPart("hpge_recoil_arm")}>
        <rect
          x="32"
          y="186"
          width="74"
          height="148"
          rx="10"
          fill="#1d4ed8"
          stroke={strokeFor("hpge_recoil_arm", "#60a5fa")}
          strokeWidth="2"
        />
        <text x="69" y="256" textAnchor="middle" fill="#eff6ff" fontSize="10" fontWeight="700">
          Bình LN₂
        </text>
        <text x="69" y="272" textAnchor="middle" fill="#bfdbfe" fontSize="9">
          77 K
        </text>
        <rect x="106" y="168" width="64" height="24" fill="#94a3b8" />
        <rect
          x="170"
          y="152"
          width="42"
          height="56"
          rx="4"
          fill="#c26a2d"
          stroke={strokeFor("hpge_recoil_arm", "#fdba74")}
          strokeWidth="2"
        />
        <text x="191" y="177" textAnchor="middle" fill="#fff7ed" fontSize="8.5" fontWeight="700">
          HPGe /
        </text>
        <text x="191" y="190" textAnchor="middle" fill="#fff7ed" fontSize="8.5">
          PIPS lùi
        </text>
      </g>

      {/* 2. ConFlat Vacuum Spectroscopy Chamber */}
      <g style={{ cursor: "pointer" }} onClick={() => onSelectPart("vacuum_chamber")}>
        <circle
          cx="268"
          cy="180"
          r="98"
          fill={cutaway ? "rgba(15,23,42,0.52)" : "rgba(30,41,59,0.82)"}
          stroke={strokeFor("vacuum_chamber", "#cbd5e1")}
          strokeWidth="5"
        />
        <line x1="215" y1="272" x2="215" y2="334" stroke="#475569" strokeWidth="6" />
        <line x1="321" y1="272" x2="321" y2="334" stroke="#475569" strokeWidth="6" />
        <text x="268" y="68" textAnchor="middle" fill="#cbd5e1" fontSize="10" fontWeight="600">
          Buồng chân không cao (~10⁻⁵ mbar)
        </text>
      </g>

      {/* 3. Thin Reaction / Decay Foil & Back-to-Back Kinematics */}
      <g style={{ cursor: "pointer" }} onClick={() => onSelectPart("thin_reaction_foil")}>
        <line
          x1="268"
          y1="138"
          x2="268"
          y2="222"
          stroke={strokeFor("thin_reaction_foil", "#fde047")}
          strokeWidth="4"
        />
        <text x="268" y="126" textAnchor="middle" fill="#fef08a" fontSize="9.5" fontWeight="700">
          Lá nguồn mỏng
        </text>
        {/* Fast forward particle -> Silicon PIPS (+X) */}
        <line x1="274" y1="180" x2="318" y2="180" stroke="#fbbf24" strokeWidth="3" />
        <polygon points="322,180 313,175 313,185" fill="#fbbf24" />
        <text x="298" y="168" textAnchor="middle" fill="#fde047" fontSize="9">
          K₁ ({reaction.primaryPeakMeV.toFixed(2)} MeV)
        </text>
        {/* Opposite recoil daughter / gamma -> (-X) */}
        <line
          x1="262"
          y1="180"
          x2="218"
          y2="180"
          stroke={reaction.id === "co60_beta_gamma" ? "#4ade80" : "#fb7185"}
          strokeWidth="3"
          strokeDasharray={reaction.id === "co60_beta_gamma" ? "4 2" : undefined}
        />
        <polygon
          points="214,180 223,175 223,185"
          fill={reaction.id === "co60_beta_gamma" ? "#4ade80" : "#fb7185"}
        />
        <text x="238" y="202" textAnchor="middle" fill="#fda4af" fontSize="9">
          K₂ ({reaction.secondaryPeakMeV.toFixed(2)} MeV)
        </text>
      </g>

      {/* 4. Cooled Silicon PIPS Charged-Particle Detector (+X) */}
      <g style={{ cursor: "pointer" }} onClick={() => onSelectPart("silicon_pips_detector")}>
        <rect
          x="324"
          y="152"
          width="42"
          height="56"
          rx="4"
          fill="#cbd5e1"
          stroke={strokeFor("silicon_pips_detector", "#eab308")}
          strokeWidth="2.2"
        />
        <line x1="325" y1="154" x2="325" y2="206" stroke="#eab308" strokeWidth="4" />
        <text x="345" y="177" textAnchor="middle" fill="#0f172a" fontSize="9" fontWeight="700">
          Si PIPS
        </text>
        <text x="345" y="191" textAnchor="middle" fill="#1e293b" fontSize="8">
          Hạt tích điện
        </text>
      </g>

      {/* 5. Preamplifier / Shaping ADC & BNC Cables */}
      <g style={{ cursor: "pointer" }} onClick={() => onSelectPart("preamp_adc_chain")}>
        <path
          d="M 366 180 C 398 180, 396 278, 412 278"
          fill="none"
          stroke="#0284c7"
          strokeWidth="3.5"
        />
        <path
          d="M 190 208 C 190 308, 385 308, 412 292"
          fill="none"
          stroke="#10b981"
          strokeWidth="3"
        />
        <rect
          x="412"
          y="258"
          width="66"
          height="54"
          rx="6"
          fill="#1e293b"
          stroke={strokeFor("preamp_adc_chain", "#64748b")}
          strokeWidth="2"
        />
        <text x="445" y="282" textAnchor="middle" fill="#e2e8f0" fontSize="9.5" fontWeight="700">
          Preamp
        </text>
        <text x="445" y="296" textAnchor="middle" fill="#94a3b8" fontSize="9">
          + ADC
        </text>
      </g>

      {/* 6. Benchtop Multi-Channel Analyzer (MCA) */}
      <g style={{ cursor: "pointer" }} onClick={() => onSelectPart("mca_console")}>
        <rect
          x="492"
          y="144"
          width="164"
          height="188"
          rx="10"
          fill="#0f172a"
          stroke={strokeFor("mca_console", "#38bdf8")}
          strokeWidth="2.2"
        />
        <rect x="506" y="162" width="136" height="92" rx="6" fill="#082f49" stroke="#38bdf8" />
        <text x="514" y="180" fill="#7dd3fc" fontSize="9.5" fontWeight="700">
          PHỔ KẾ ĐA KÊNH MCA
        </text>
        <text x="514" y="200" fill="#fef08a" fontSize="10.5" fontWeight="700">
          {reaction.equationDisplay}
        </text>
        <text x="514" y="222" fill="#4ade80" fontSize="11" fontFamily="monospace">
          Q = {reaction.qMeV.toFixed(3)} MeV
        </text>
        <text x="514" y="242" fill="#e2e8f0" fontSize="10" fontFamily="monospace">
          Sự kiện: {data.totalEvents}
        </text>
        <text x="574" y="296" textAnchor="middle" fill="#94a3b8" fontSize="9.5">
          300 kênh · 20 keV/kênh
        </text>
      </g>
    </svg>
  );
}
