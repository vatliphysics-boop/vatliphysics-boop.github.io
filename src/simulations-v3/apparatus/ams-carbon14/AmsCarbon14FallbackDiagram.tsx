"use client";

/**
 * AmsCarbon14FallbackDiagram — Synchronized 2D technical top-view beamline SVG diagram
 * for the Accelerator Mass Spectrometer (AMS) ¹⁴C Dating Apparatus (< 250 lines).
 */

import type { AmsMeasurementEvaluation } from "../../physics/ams-carbon14-engine";

export interface AmsCarbon14FallbackDiagramProps {
  readonly evaluation: AmsMeasurementEvaluation;
  readonly cutaway: boolean;
  readonly selectedPartId: string | null;
  readonly onSelectPart: (partId: string | null) => void;
}

export function AmsCarbon14FallbackDiagram({
  evaluation,
  cutaway,
  selectedPartId,
  onSelectPart,
}: AmsCarbon14FallbackDiagramProps) {
  const isSel = (id: string) => selectedPartId === id;

  return (
    <div data-testid="ams-carbon14-webgl-fallback" style={{ color: "#f8fafc" }}>
      <svg
        viewBox="0 0 710 275"
        role="img"
        aria-label={`Sơ đồ khối phổ kế gia tốc AMS định tuổi C-14: tỉ số H/H₀ = ${(evaluation.fractionModern * 100).toFixed(1)}%, tuổi khớp t = ${Math.round(evaluation.fittedAgeYears)} năm`}
        style={{ width: "100%", height: "auto", display: "block", background: "#070f1d", borderRadius: "8px" }}
      >
        {/* 1. Sample Wheel & Cs+ Sputter Ion Source */}
        <g
          onClick={() => onSelectPart(isSel("sample-wheel-source") ? null : "sample-wheel-source")}
          style={{ cursor: "pointer" }}
        >
          <rect
            x="18"
            y="88"
            width="86"
            height="92"
            rx="10"
            fill="#1e293b"
            stroke={isSel("sample-wheel-source") ? "#38bdf8" : "#d4a44c"}
            strokeWidth="2.2"
          />
          <circle cx="52" cy="134" r="22" fill="#b45309" stroke="#fde047" strokeWidth="1.6" />
          <line x1="88" y1="68" x2="60" y2="122" stroke="#f59e0b" strokeWidth="3" strokeDasharray="4 2" />
          <text x="61" y="78" textAnchor="middle" fill="#fde047" fontSize="10" fontWeight="700">
            1 · Mâm mẫu &amp; Cs⁺
          </text>
          <text x="61" y="196" textAnchor="middle" fill="#93c5fd" fontSize="9.5">
            Chùm C⁻ (loại ¹⁴N)
          </text>
        </g>

        {/* Negative C- beam into Tandem */}
        <line x1="104" y1="134" x2="152" y2="134" stroke="#93c5fd" strokeWidth="3" />

        {/* 2. Tandem Electrostatic Accelerator (+3 MV) */}
        <g
          onClick={() => onSelectPart(isSel("tandem-accelerator") ? null : "tandem-accelerator")}
          style={{ cursor: "pointer" }}
        >
          <rect
            x="152"
            y="84"
            width="212"
            height="100"
            rx="26"
            fill={cutaway ? "#0f172a" : "#1d4ed8"}
            stroke={isSel("tandem-accelerator") ? "#38bdf8" : "#60a5fa"}
            strokeWidth="2.4"
          />
          <text x="258" y="74" textAnchor="middle" fill="#93c5fd" fontSize="10.5" fontWeight="700">
            2 · Gia tốc tĩnh điện đôi Tandem (+{evaluation.terminalVoltageMv.toFixed(1)} MV → {evaluation.exitEnergyMeV.toFixed(1)} MeV)
          </text>
        </g>

        {/* 3. Central Stripper Canal inside Tandem */}
        <g
          onClick={() => onSelectPart(isSel("stripper-canal") ? null : "stripper-canal")}
          style={{ cursor: "pointer" }}
        >
          <rect
            x="236"
            y="96"
            width="44"
            height="76"
            rx="6"
            fill="rgba(8, 145, 178, 0.35)"
            stroke={isSel("stripper-canal") ? "#fde047" : "#22d3ee"}
            strokeWidth="2"
          />
          <line x1="154" y1="134" x2="258" y2="134" stroke="#93c5fd" strokeWidth="3" />
          <line x1="258" y1="134" x2="364" y2="134" stroke="#38bdf8" strokeWidth="3.2" />
          {/* Molecular ¹³CH / ¹²CH₂ Coulomb explosion arrows */}
          <line x1="258" y1="134" x2="276" y2="106" stroke="#fb923c" strokeWidth="1.8" strokeDasharray="3 2" />
          <line x1="258" y1="134" x2="276" y2="162" stroke="#fb923c" strokeWidth="1.8" strokeDasharray="3 2" />
          <text x="258" y="202" textAnchor="middle" fill="#67e8f9" fontSize="9.5" fontWeight="700">
            3 · Bóc e⁻ (C⁻→C³⁺) &amp; Phá ¹³CH/¹²CH₂
          </text>
        </g>

        {/* 4. Analyzing Dipole Magnet */}
        <g
          onClick={() => onSelectPart(isSel("analyzing-magnet") ? null : "analyzing-magnet")}
          style={{ cursor: "pointer" }}
        >
          <rect
            x="392"
            y="84"
            width="102"
            height="104"
            rx="16"
            fill="rgba(185, 28, 28, 0.35)"
            stroke={isSel("analyzing-magnet") ? "#38bdf8" : "#ef4444"}
            strokeWidth="2.4"
          />
          <line x1="364" y1="134" x2="412" y2="134" stroke="#38bdf8" strokeWidth="3.2" />
          <text x="443" y="74" textAnchor="middle" fill="#fca5a5" fontSize="10.5" fontWeight="700">
            4 · Nam châm lưỡng cực (r ∝ √A)
          </text>
        </g>

        {/* Separated Isotope Trajectories: ¹²C³⁺ (inner sharp), ¹³C³⁺ (middle), ¹⁴C³⁺ (outer into detector) */}
        <path d="M 412 134 Q 468 136 532 214" fill="none" stroke="#38bdf8" strokeWidth="3.6" />
        <path d="M 412 134 Q 474 134 552 174" fill="none" stroke="#34d399" strokeWidth="2.6" />
        <path
          d="M 412 134 Q 492 132 598 112"
          fill="none"
          stroke="#fb7185"
          strokeWidth="2.6"
          strokeDasharray="6 4"
        />

        {/* 5. Off-axis Faraday Cups for ¹²C³⁺ and ¹³C³⁺ */}
        <g
          onClick={() => onSelectPart(isSel("faraday-cups") ? null : "faraday-cups")}
          style={{ cursor: "pointer" }}
        >
          <rect x="526" y="206" width="44" height="24" rx="4" fill="#0284c7" stroke={isSel("faraday-cups") ? "#fde047" : "#bae6fd"} strokeWidth="1.8" />
          <text x="548" y="222" textAnchor="middle" fill="#ffffff" fontSize="9.5" fontWeight="700">
            ¹²C³⁺
          </text>
          <rect x="548" y="164" width="44" height="24" rx="4" fill="#059669" stroke={isSel("faraday-cups") ? "#fde047" : "#a7f3d0"} strokeWidth="1.8" />
          <text x="570" y="180" textAnchor="middle" fill="#ffffff" fontSize="9.5" fontWeight="700">
            ¹³C³⁺
          </text>
          <text x="562" y="246" textAnchor="middle" fill="#7dd3fc" fontSize="9.5" fontWeight="700">
            5 · Cốc Faraday ({evaluation.c12FaradayCurrentMicroAmp} µA)
          </text>
        </g>

        {/* 6. Gas Ionization Detector & Workstation Readout */}
        <g
          onClick={() =>
            onSelectPart(isSel("gas-ionization-detector") ? null : "gas-ionization-detector")
          }
          style={{ cursor: "pointer" }}
        >
          <rect
            x="598"
            y="84"
            width="96"
            height="58"
            rx="8"
            fill="#0f172a"
            stroke={isSel("gas-ionization-detector") ? "#38bdf8" : "#fb7185"}
            strokeWidth="2.4"
          />
          <text x="646" y="106" textAnchor="middle" fill="#fda4af" fontSize="10.5" fontWeight="700">
            6 · Đầu dò ¹⁴C³⁺
          </text>
          <text x="646" y="126" textAnchor="middle" fill="#fde047" fontSize="12" fontFamily="monospace" fontWeight="700">
            t ≈ {Math.round(evaluation.fittedAgeYears)} năm
          </text>
        </g>
      </svg>
    </div>
  );
}
