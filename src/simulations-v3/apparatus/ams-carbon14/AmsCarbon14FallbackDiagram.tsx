"use client";

/**
 * AmsCarbon14FallbackDiagram & AmsDeltaEEPovOverlay — Complete 2D AMS block beamline
 * (`viewBox="0 0 980 540"`, zero text overlap) annotating ¹⁴N⁻ instability rejection +
 * central +MV electron stripping destroying ¹²CH₂ / ¹³CH molecular isobars, paired with
 * the ¹⁴C / ¹²C decay dating curve from organism death to present!
 */

import { useMemo } from "react";
import {
  CARBON14_HALF_LIFE_YEARS,
  computeFractionModernFromAge,
  type AmsMeasurementEvaluation,
} from "../../physics/ams-carbon14-engine";

export interface AmsCarbon14FallbackDiagramProps {
  readonly evaluation: AmsMeasurementEvaluation;
  readonly cutaway: boolean;
  readonly selectedPartId: string | null;
  readonly onSelectPart: (partId: string | null) => void;
}

/**
 * Live POV window: Multi-anode `ΔE – E` gas ionization detector PID locus for single `¹⁴C³⁺` counting.
 */
export function AmsDeltaEEPovOverlay({
  evaluation,
}: {
  readonly evaluation: AmsMeasurementEvaluation;
}) {
  const dotCount = Math.max(4, Math.min(26, Math.round(26 * evaluation.fractionModern)));

  return (
    <div style={{ display: "grid", gap: "5px" }}>
      <svg
        viewBox="0 0 280 144"
        role="img"
        aria-label="Phổ nhận diện hạt đa anode ΔE theo E_dư đếm từng hạt nhân C-14"
        style={{ width: "100%", height: "auto", display: "block", background: "#050d1a", borderRadius: "6px" }}
      >
        {/* Plot frame */}
        <rect x="34" y="14" width="232" height="96" rx="4" fill="#081426" stroke="#1e3a5f" />
        <text x="150" y="27" textAnchor="middle" fill="#67e8f9" fontSize="8.8" fontWeight="700">
          PHỔ NHẬN DIỆN Z: ΔE (ANODE 1–2) THEO E_dư
        </text>

        {/* Axes labels */}
        <text x="14" y="64" textAnchor="middle" fill="#94a3b8" fontSize="8.5" transform="rotate(-90 14 64)">
          ΔE (dE/dx)
        </text>
        <text x="150" y="122" textAnchor="middle" fill="#94a3b8" fontSize="8.5">
          Năng lượng dừng E_dư ({evaluation.exitEnergyMeV.toFixed(1)} MeV)
        </text>

        {/* Suppressed trace background locus */}
        <ellipse cx="106" cy="82" rx="18" ry="8" fill="none" stroke="#475569" strokeDasharray="3 2" />
        <text x="106" y="99" textAnchor="middle" fill="#64748b" fontSize="7.8">
          Nhiễu nền đã lọc
        </text>

        {/* Gated ¹⁴C³⁺ (Z = 6) ROI ellipse */}
        <ellipse
          cx="192"
          cy="56"
          rx="32"
          ry="16"
          fill="rgba(251, 113, 133, 0.14)"
          stroke="#fb7185"
          strokeWidth="1.6"
        />
        {Array.from({ length: dotCount }).map((_, i) => {
          const ang = i * 2.39996;
          const r = ((i % 5) + 1) * 3.8;
          return (
            <circle
              key={i}
              cx={192 + Math.cos(ang) * r * 1.4}
              cy={56 + Math.sin(ang) * r * 0.7}
              r="2.3"
              fill="#fb7185"
            />
          );
        })}
        <text x="192" y="37" textAnchor="middle" fill="#fda4af" fontSize="8.8" fontWeight="800">
          Cổng ¹⁴C³⁺ (Z = 6)
        </text>

        <text x="140" y="137" textAnchor="middle" fill="#fde047" fontSize="9" fontFamily="monospace" fontWeight="700">
          ≈ {evaluation.expectedC14IonRatePerSec.toFixed(1)} hạt ¹⁴C/s · t ≈ {Math.round(evaluation.fittedAgeYears).toLocaleString("en-US")} năm
        </text>
      </svg>
    </div>
  );
}

export function AmsCarbon14FallbackDiagram({
  evaluation,
  cutaway,
  selectedPartId,
  onSelectPart,
}: AmsCarbon14FallbackDiagramProps) {
  const isSel = (id: string) => selectedPartId === id;

  // Bottom Dating Curve mapping: age 0..28650 yr (5 half-lives) -> x in [366..944], R/R0 0..1 -> y in [492..338]
  const maxAge = CARBON14_HALF_LIFE_YEARS * 5;
  const mapAgeX = (yr: number) => 366 + (Math.min(maxAge, Math.max(0, yr)) / maxAge) * 578;
  const mapRatioY = (fm: number) => 338 + (1 - Math.min(1, Math.max(0, fm))) * 154;

  const datingCurvePts = useMemo(() => {
    const pts: string[] = [];
    for (let i = 0; i <= 60; i++) {
      const yr = (maxAge * i) / 60;
      pts.push(`${mapAgeX(yr).toFixed(1)},${mapRatioY(computeFractionModernFromAge(yr)).toFixed(1)}`);
    }
    return pts.join(" ");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [maxAge]);

  return (
    <div data-testid="ams-carbon14-webgl-fallback" style={{ color: "#f8fafc" }}>
      <svg
        viewBox="0 0 980 540"
        role="img"
        aria-label={`Sơ đồ khối phổ kế gia tốc AMS định tuổi C-14: loại bỏ N-14 âm, bóc electron phá phân tử đồng khối 12CH2 và 13CH, kèm đường cong suy giảm tỉ số C-14 trên C-12`}
        style={{ width: "100%", height: "auto", display: "block", background: "#070f1d", borderRadius: "8px" }}
      >
        {/* Top Header */}
        <rect x="16" y="12" width="948" height="34" rx="7" fill="#0f172a" stroke="#1e293b" />
        <text x="28" y="34" fill="#e0f2fe" fontSize="11.4" fontWeight="800">
          TUYẾN KHỐI PHỔ KẾ GIA TỐC AMS &amp; ĐỊNH TUỔI ¹⁴C / ¹²C (T = 5 730 NĂM)
        </text>
        <text x="952" y="34" textAnchor="end" fill="#fde047" fontSize="11" fontFamily="monospace" fontWeight="700">
          R/R₀={(evaluation.fractionModern * 100).toFixed(2)}% · t≈{Math.round(evaluation.fittedAgeYears).toLocaleString("en-US")} năm
        </text>

        {/* ==================== TOP BAND: COMPLETE AMS BLOCK BEAMLINE (x: 16..964, y: 54..286) ==================== */}
        <rect x="16" y="54" width="948" height="232" rx="10" fill="#0b1528" stroke="#1e3a5f" />

        {/* 1. Graphite Sample Wheel + Cs+ Sputter Source + Injection Magnet */}
        <g
          onClick={() => onSelectPart(isSel("sample-wheel-source") ? null : "sample-wheel-source")}
          style={{ cursor: "pointer" }}
        >
          <rect
            x="28"
            y="88"
            width="168"
            height="122"
            rx="10"
            fill="#13223b"
            stroke={isSel("sample-wheel-source") ? "#22d3ee" : "#d4a44c"}
            strokeWidth="2.2"
          />
          <circle cx="68" cy="149" r="24" fill="#92400e" stroke="#fde047" strokeWidth="1.8" />
          <line x1="112" y1="96" x2="78" y2="136" stroke="#f59e0b" strokeWidth="3" strokeDasharray="4 2" />
          <text x="122" y="108" fill="#fde047" fontSize="9.8" fontWeight="800">
            Súng Cs⁺
          </text>
          {/* Low-energy injection magnet block */}
          <rect x="132" y="128" width="50" height="42" rx="6" fill="#0c4a6e" stroke="#38bdf8" strokeWidth="1.5" />
          <text x="157" y="152" textAnchor="middle" fill="#e0f2fe" fontSize="9.2" fontWeight="700">
            Nam châm
          </text>
          <line x1="92" y1="149" x2="196" y2="149" stroke="#93c5fd" strokeWidth="3" />
          <text x="112" y="77" textAnchor="middle" fill="#fde047" fontSize="10.8" fontWeight="800">
            1 · Mâm mẫu &amp; Nguồn C⁻
          </text>

          {/* Isobar rejection #1 callout: ¹⁴N⁻ instability */}
          <rect x="28" y="220" width="188" height="54" rx="6" fill="rgba(20, 83, 45, 0.35)" stroke="#22c55e" strokeWidth="1.3" />
          <text x="122" y="239" textAnchor="middle" fill="#86efac" fontSize="10" fontWeight="800">
            ✓ Chốt lọc 1: Loại bỏ ¹⁴N
          </text>
          <text x="122" y="256" textAnchor="middle" fill="#dcfce7" fontSize="9.5">
            Ion âm ¹⁴N⁻ không bền → tự hủy!
          </text>
        </g>

        {/* Negative beam C- & mass-14 molecular hydrides entering Tandem */}
        <line x1="196" y1="149" x2="236" y2="149" stroke="#93c5fd" strokeWidth="3.2" />
        <text x="216" y="139" textAnchor="middle" fill="#93c5fd" fontSize="9.5" fontWeight="700">
          C⁻
        </text>

        {/* 2. Tandem Electrostatic Accelerator (+3 MV) */}
        <g
          onClick={() => onSelectPart(isSel("tandem-accelerator") ? null : "tandem-accelerator")}
          style={{ cursor: "pointer" }}
        >
          <rect
            x="236"
            y="88"
            width="320"
            height="122"
            rx="28"
            fill={cutaway ? "#0c192e" : "#1e3a8a"}
            stroke={isSel("tandem-accelerator") ? "#22d3ee" : "#38bdf8"}
            strokeWidth="2.4"
          />
          {/* Equipotential grading rings */}
          {[268, 294, 320, 472, 498, 524].map((gx) => (
            <line key={gx} x1={gx} y1="98" x2={gx} y2="200" stroke="#d4a44c" strokeWidth="2.2" strokeOpacity="0.65" />
          ))}
          <text x="396" y="77" textAnchor="middle" fill="#7dd3fc" fontSize="10.8" fontWeight="800">
            2 · Bình gia tốc đôi Tandem (+{evaluation.terminalVoltageMv.toFixed(1)} MV → E = {evaluation.exitEnergyMeV.toFixed(1)} MeV)
          </text>
        </g>

        {/* 3. Central Gas Stripper Canal & Molecular Isobar Destruction */}
        <g
          onClick={() => onSelectPart(isSel("stripper-canal") ? null : "stripper-canal")}
          style={{ cursor: "pointer" }}
        >
          <rect
            x="358"
            y="102"
            width="76"
            height="94"
            rx="8"
            fill="rgba(8, 145, 178, 0.32)"
            stroke={isSel("stripper-canal") ? "#fde047" : "#22d3ee"}
            strokeWidth="2"
          />
          <line x1="238" y1="149" x2="396" y2="149" stroke="#93c5fd" strokeWidth="3.2" />
          <line x1="396" y1="149" x2="594" y2="149" stroke="#38bdf8" strokeWidth="3.4" />
          {/* Coulomb explosion breakup rays for ¹²CH₂ and ¹³CH */}
          <line x1="396" y1="149" x2="428" y2="112" stroke="#fb923c" strokeWidth="2" strokeDasharray="3 2" />
          <line x1="396" y1="149" x2="428" y2="186" stroke="#fb923c" strokeWidth="2" strokeDasharray="3 2" />
          <text x="396" y="122" textAnchor="middle" fill="#fef08a" fontSize="9.8" fontWeight="800">
            +{evaluation.terminalVoltageMv.toFixed(1)} MV
          </text>
          <text x="396" y="174" textAnchor="middle" fill="#67e8f9" fontSize="9.5" fontWeight="700">
            C⁻ → C³⁺ + 4e⁻
          </text>

          {/* Isobar rejection #2 callout: Molecular dissociation */}
          <rect x="236" y="220" width="320" height="54" rx="6" fill="rgba(12, 74, 110, 0.42)" stroke="#22d3ee" strokeWidth="1.3" />
          <text x="396" y="239" textAnchor="middle" fill="#67e8f9" fontSize="10" fontWeight="800">
            ✓ Chốt lọc 2: Kênh khí Argon bóc electron trung tâm
          </text>
          <text x="396" y="256" textAnchor="middle" fill="#e0f2fe" fontSize="9.5">
            Nổ Coulomb phá hủy 100% phân tử đồng khối ¹²CH₂ &amp; ¹³CH!
          </text>
        </g>

        {/* 4. High-Energy Analyzing Dipole Magnet */}
        <g
          onClick={() => onSelectPart(isSel("analyzing-magnet") ? null : "analyzing-magnet")}
          style={{ cursor: "pointer" }}
        >
          <rect
            x="594"
            y="92"
            width="116"
            height="114"
            rx="16"
            fill="rgba(185, 28, 28, 0.34)"
            stroke={isSel("analyzing-magnet") ? "#22d3ee" : "#f97316"}
            strokeWidth="2.4"
          />
          <text x="652" y="77" textAnchor="middle" fill="#fdba74" fontSize="10.8" fontWeight="800">
            4 · Nam châm (r ∝ √A)
          </text>
          <text x="652" y="194" textAnchor="middle" fill="#fed7aa" fontSize="9.5">
            Tách theo khối A
          </text>
        </g>

        {/* Separated Isotope Beams: ¹²C³⁺ (tightest), ¹³C³⁺ (middle), ¹⁴C³⁺ (outermost into ΔE-E detector) */}
        <path d="M 622 149 Q 686 154 756 236" fill="none" stroke="#38bdf8" strokeWidth="3.8" />
        <path d="M 622 149 Q 692 149 778 194" fill="none" stroke="#34d399" strokeWidth="2.6" />
        <path d="M 622 149 Q 698 136 778 112" fill="none" stroke="#fb7185" strokeWidth="2.8" strokeDasharray="6 4" />

        {/* 5. Off-Axis ¹²C³⁺ & ¹³C³⁺ Faraday Cups */}
        <g
          onClick={() => onSelectPart(isSel("faraday-cups") ? null : "faraday-cups")}
          style={{ cursor: "pointer" }}
        >
          <rect x="752" y="224" width="68" height="26" rx="5" fill="#0284c7" stroke={isSel("faraday-cups") ? "#fde047" : "#bae6fd"} strokeWidth="1.6" />
          <text x="786" y="241" textAnchor="middle" fill="#ffffff" fontSize="9.5" fontWeight="800">
            ¹²C³⁺ ({evaluation.c12FaradayCurrentMicroAmp.toFixed(0)}µA)
          </text>

          <rect x="776" y="182" width="68" height="26" rx="5" fill="#059669" stroke={isSel("faraday-cups") ? "#fde047" : "#a7f3d0"} strokeWidth="1.6" />
          <text x="810" y="199" textAnchor="middle" fill="#ffffff" fontSize="9.5" fontWeight="800">
            ¹³C³⁺ ({evaluation.c13FaradayCurrentNanoAmp.toFixed(0)}nA)
          </text>

          <text x="862" y="268" textAnchor="middle" fill="#6ee7b7" fontSize="10" fontWeight="800">
            5 · Cặp cốc Faraday đo dòng bền
          </text>
        </g>

        {/* 6. Multi-Anode ΔE-E Gas Ionization Detector */}
        <g
          onClick={() =>
            onSelectPart(isSel("gas-ionization-detector") ? null : "gas-ionization-detector")
          }
          style={{ cursor: "pointer" }}
        >
          <rect
            x="778"
            y="76"
            width="172"
            height="82"
            rx="9"
            fill="#091322"
            stroke={isSel("gas-ionization-detector") ? "#22d3ee" : "#fb7185"}
            strokeWidth="2.4"
          />
          {/* Multi-anode plates inside detector */}
          {[798, 824, 850, 876].map((ax) => (
            <line key={ax} x1={ax} y1="88" x2={ax} y2="102" stroke="#fbbf24" strokeWidth="3" />
          ))}
          <text x="864" y="122" textAnchor="middle" fill="#fda4af" fontSize="10.2" fontWeight="800">
            6 · Buồng đa anode ΔE–E (¹⁴C)
          </text>
          <text x="864" y="143" textAnchor="middle" fill="#fde047" fontSize="12" fontFamily="monospace" fontWeight="800">
            t ≈ {Math.round(evaluation.fittedAgeYears).toLocaleString("en-US")} năm
          </text>
        </g>

        {/* ==================== BOTTOM BAND: ¹⁴C / ¹²C DECAY DATING CURVE (x: 16..964, y: 296..528) ==================== */}
        <rect x="16" y="296" width="948" height="232" rx="10" fill="#0b1528" stroke="#1e3a5f" />

        {/* Left Pedagogical Explanation Box */}
        <rect x="28" y="310" width="282" height="204" rx="8" fill="#091222" stroke="#1e293b" />
        <text x="40" y="332" fill="#fde047" fontSize="11.2" fontWeight="800">
          CHU TRÌNH ĐỒNG HỒ PHÓNG XẠ ¹⁴C
        </text>
        <text x="40" y="356" fill="#e2e8f0" fontSize="10.2">
          • Khi còn sống (t = 0): Sinh vật trao đổi
        </text>
        <text x="40" y="373" fill="#e2e8f0" fontSize="10.2">
          CO₂ với khí quyển ⇒ tỉ số không đổi:
        </text>
        <text x="40" y="392" fill="#38bdf8" fontSize="10.8" fontFamily="monospace" fontWeight="700">
          R₀ = (¹⁴C / ¹²C)₀ = 1,20 × 10⁻¹²
        </text>
        <text x="40" y="416" fill="#e2e8f0" fontSize="10.2">
          • Khi ngừng trao đổi chất: ¹²C bền giữ
        </text>
        <text x="40" y="433" fill="#e2e8f0" fontSize="10.2">
          nguyên, còn ¹⁴C phân rã β⁻ (T = 5 730 năm).
        </text>
        <rect x="40" y="448" width="258" height="52" rx="6" fill="#0f1e36" stroke="#38bdf8" strokeWidth="1.2" />
        <text x="169" y="468" textAnchor="middle" fill="#7dd3fc" fontSize="10.5" fontWeight="800">
          Công thức định tuổi khảo cổ:
        </text>
        <text x="169" y="489" textAnchor="middle" fill="#fde047" fontSize="12" fontFamily="monospace" fontWeight="800">
          t = −5 730 · log₂(R / R₀)
        </text>

        {/* Right Decay Curve from Organism Death (t = 0) to Present */}
        <text x="655" y="322" textAnchor="middle" fill="#bae6fd" fontSize="11.5" fontWeight="800">
          ĐỒ THỊ SUY GIẢM TỈ SỐ R(t)/R₀ = (¹⁴C/¹²C) / R₀ TỪ LÚC SINH VẬT CHẾT ĐẾN HIỆN TẠI
        </text>

        {[1, 0.5, 0.25, 0.125, 0].map((fm) => (
          <g key={fm}>
            <line
              x1="366"
              y1={mapRatioY(fm)}
              x2="944"
              y2={mapRatioY(fm)}
              stroke="#1e293b"
              strokeDasharray={fm === 0 || fm === 1 ? undefined : "3 3"}
            />
            <text x="360" y={mapRatioY(fm) + 3.5} textAnchor="end" fill="#94a3b8" fontSize="9.5">
              {(fm * 100).toFixed(fm === 0.125 ? 1 : 0)}%
            </text>
          </g>
        ))}

        {[0, 1, 2, 3, 4, 5].map((k) => {
          const yr = k * CARBON14_HALF_LIFE_YEARS;
          const x = mapAgeX(yr);
          return (
            <g key={k}>
              <line x1={x} y1="338" x2={x} y2="492" stroke="#1e293b" />
              <text x={x} y="509" textAnchor="middle" fill="#cbd5e1" fontSize="9.2">
                {k === 0 ? "0 (Khi chết)" : `${yr.toLocaleString("en-US")} (${k}T)`}
              </text>
            </g>
          );
        })}

        <path d="M 366 334 V 492 H 944" fill="none" stroke="#64748b" strokeWidth="1.5" />
        <polyline points={datingCurvePts} fill="none" stroke="#38bdf8" strokeWidth="2.8" />

        {/* Organism Death Anchor (t = 0, R/R0 = 100%) */}
        <circle cx={mapAgeX(0)} cy={mapRatioY(1)} r="4.5" fill="#4ade80" />

        {/* Present-Day Sample Crosshairs */}
        <line
          x1="366"
          y1={mapRatioY(evaluation.fractionModern)}
          x2={mapAgeX(evaluation.fittedAgeYears)}
          y2={mapRatioY(evaluation.fractionModern)}
          stroke="#fb7185"
          strokeWidth="1.5"
          strokeDasharray="4 3"
        />
        <line
          x1={mapAgeX(evaluation.fittedAgeYears)}
          y1={mapRatioY(evaluation.fractionModern)}
          x2={mapAgeX(evaluation.fittedAgeYears)}
          y2="492"
          stroke="#fb7185"
          strokeWidth="1.5"
          strokeDasharray="4 3"
        />
        <circle
          cx={mapAgeX(evaluation.fittedAgeYears)}
          cy={mapRatioY(evaluation.fractionModern)}
          r="5.5"
          fill="#fb7185"
          stroke="#ffffff"
          strokeWidth="1.5"
        />
        <text
          x={Math.min(865, Math.max(430, mapAgeX(evaluation.fittedAgeYears) + 10))}
          y={Math.max(352, mapRatioY(evaluation.fractionModern) - 8)}
          fill="#fda4af"
          fontSize="10.2"
          fontWeight="800"
        >
          Mẫu hiện tại ({Math.round(evaluation.fittedAgeYears).toLocaleString("en-US")} năm)
        </text>
      </svg>
    </div>
  );
}
