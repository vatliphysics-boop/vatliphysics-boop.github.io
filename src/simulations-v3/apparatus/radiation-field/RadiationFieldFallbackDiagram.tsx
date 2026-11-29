"use client";

/**
 * RadiationFieldFallbackDiagram — Synchronized 2D technical cross-section SVG diagram
 * for the Radiation Field Deflection & Cloud Chamber Apparatus (< 300 lines).
 */

import {
  computeRadiationFieldTrajectory,
  getRadiationSpeciesMeta,
  sampleDispersionBeamParticle,
  type AbsorberMaterial,
  type FieldPolarity,
  type FieldRegionMode,
  type RadiationSpecies,
} from "../../physics/radiation-field-engine";
import { ABSORBER_LABELS, type BeamSelectionMode } from "./parts";

export interface RadiationFieldFallbackDiagramProps {
  readonly beamSelection: BeamSelectionMode;
  readonly fieldMode: FieldRegionMode;
  readonly polarity: FieldPolarity;
  readonly absorber: AbsorberMaterial;
  readonly cutaway: boolean;
  readonly showCondensation: boolean;
  readonly showExplanatoryModel: boolean;
  readonly selectedPartId: string | null;
  readonly onSelectPart: (partId: string | null) => void;
}

export function RadiationFieldFallbackDiagram({
  beamSelection,
  fieldMode,
  polarity,
  absorber,
  cutaway,
  showCondensation,
  showExplanatoryModel,
  selectedPartId,
  onSelectPart,
}: RadiationFieldFallbackDiagramProps) {
  const activeSpecies: readonly RadiationSpecies[] =
    beamSelection === "all"
      ? (["alpha", "beta_minus", "beta_plus", "gamma"] as const)
      : [beamSelection];

  const trajectories = activeSpecies.map((sp) =>
    computeRadiationFieldTrajectory(sp, fieldMode, polarity, absorber),
  );

  const toSvgX = (wx: number) => 112 + ((wx + 4.6) / 9.7) * 518;
  const toSvgY = (wy: number) => 156 - (wy / 2.45) * 106;
  const isSel = (id: string) => selectedPartId === id;

  return (
    <div data-testid="radiation-field-webgl-fallback" style={{ color: "#f8fafc" }}>
      <div
        role="status"
        style={{
          padding: "8px 12px",
          marginBottom: "10px",
          borderRadius: "8px",
          background: "rgba(30, 41, 59, 0.95)",
          border: "1px solid #f59e0b",
          color: "#fef3c7",
          fontSize: "12.5px",
        }}
      >
        <strong>Bản vẽ mặt cắt kỹ thuật 2D đồng bộ:</strong> Quan sát buồng chì chuẩn trực, cầu dao đảo cực DPDT, vùng trường E / B, dải tán sắc vận tốc tia β, cổng trượt vật chắn và màn huỳnh quang cong ZnS.
      </div>

      <svg
        viewBox="0 0 690 315"
        role="img"
        aria-label="Sơ đồ mặt cắt vùng điện trường và từ trường khảo sát tia alpha, beta trừ, beta cộng và gamma"
        style={{ width: "100%", height: "auto", display: "block", background: "#070e1b", borderRadius: "8px" }}
      >
        {/* 1. Lead Collimator Pig */}
        <g
          onClick={() => onSelectPart(isSel("lead-collimator-pig") ? null : "lead-collimator-pig")}
          style={{ cursor: "pointer" }}
        >
          <rect
            x="22"
            y="114"
            width="86"
            height="84"
            rx="8"
            fill={cutaway ? "#334155" : "#475569"}
            stroke={isSel("lead-collimator-pig") ? "#38bdf8" : "#94a3b8"}
            strokeWidth={isSel("lead-collimator-pig") ? "3" : "1.8"}
          />
          {cutaway && (
            <>
              <rect x="38" y="146" width="22" height="20" rx="4" fill="#f97316" />
              <rect x="60" y="152" width="48" height="8" fill="#fef08a" />
            </>
          )}
          <text x="65" y="106" textAnchor="middle" fill="#fde047" fontSize="10.5" fontWeight="700">
            1 · Buồng chì ☢
          </text>
        </g>

        {/* 4. Mechanical DPDT Polarity-Reversal Switch */}
        <g
          onClick={() =>
            onSelectPart(isSel("polarity-reversal-switch") ? null : "polarity-reversal-switch")
          }
          style={{ cursor: "pointer" }}
        >
          <rect
            x="20"
            y="244"
            width="96"
            height="48"
            rx="6"
            fill="#0f172a"
            stroke={isSel("polarity-reversal-switch") ? "#38bdf8" : "#d97706"}
            strokeWidth="2"
          />
          <line
            x1="68"
            y1="276"
            x2={polarity === "normal" ? "46" : "90"}
            y2="254"
            stroke="#fbbf24"
            strokeWidth="4"
            strokeLinecap="round"
          />
          <text x="68" y="287" textAnchor="middle" fill="#fde68a" fontSize="9.5" fontWeight="700">
            Cầu dao: {polarity === "normal" ? "Thuận" : "Đảo cực"}
          </text>
        </g>

        {/* 2 & 3. Electric Plates or Magnetic Poles */}
        {fieldMode === "electric" && (
          <g
            onClick={() => onSelectPart(isSel("hv-capacitor-plates") ? null : "hv-capacitor-plates")}
            style={{ cursor: "pointer" }}
          >
            <rect
              x="148"
              y="26"
              width="342"
              height="16"
              rx="3"
              fill={polarity === "normal" ? "#dc2626" : "#2563eb"}
              stroke={isSel("hv-capacitor-plates") ? "#38bdf8" : "none"}
              strokeWidth="2.5"
            />
            <text x="319" y="20" textAnchor="middle" fill="#f8fafc" fontSize="11.5" fontWeight="700">
              {polarity === "normal" ? "Bản tụ trên (+U)" : "Bản tụ trên (−U)"}
            </text>
            <rect
              x="148"
              y="270"
              width="342"
              height="16"
              rx="3"
              fill={polarity === "normal" ? "#2563eb" : "#dc2626"}
              stroke={isSel("hv-capacitor-plates") ? "#38bdf8" : "none"}
              strokeWidth="2.5"
            />
            <text x="319" y="302" textAnchor="middle" fill="#f8fafc" fontSize="11.5" fontWeight="700">
              {polarity === "normal" ? "Bản tụ dưới (−U)" : "Bản tụ dưới (+U)"}
            </text>
          </g>
        )}

        {fieldMode === "magnetic" && (
          <g
            onClick={() => onSelectPart(isSel("electromagnet-poles") ? null : "electromagnet-poles")}
            style={{ cursor: "pointer" }}
          >
            <rect
              x="152"
              y="32"
              width="334"
              height="248"
              rx="14"
              fill="rgba(30, 58, 138, 0.2)"
              stroke={isSel("electromagnet-poles") ? "#38bdf8" : "#d97706"}
              strokeWidth="2.4"
              strokeDasharray="7 4"
            />
            <text x="319" y="52" textAnchor="middle" fill="#7dd3fc" fontSize="11.5" fontWeight="700">
              Nam châm điện N–S: {polarity === "normal" ? "B ⊗ hướng vào trong" : "B ⊙ hướng ra ngoài"}
            </text>
          </g>
        )}

        {/* 5. Sliding Absorber Gate */}
        <g
          onClick={() => onSelectPart(isSel("sliding-absorber-gate") ? null : "sliding-absorber-gate")}
          style={{ cursor: "pointer" }}
        >
          <rect x="546" y="34" width="26" height="244" fill="rgba(148, 163, 184, 0.08)" stroke="#475569" strokeDasharray="3 3" />
          {absorber !== "none" && (
            <rect
              x="549"
              y="38"
              width={absorber === "paper" ? 6 : absorber === "aluminum" ? 13 : 22}
              height="236"
              fill={absorber === "paper" ? "#f8fafc" : absorber === "aluminum" ? "#94a3b8" : "#334155"}
              stroke={isSel("sliding-absorber-gate") ? "#38bdf8" : "#cbd5e1"}
              strokeWidth="1.5"
            />
          )}
          <text x="558" y="26" textAnchor="middle" fill="#cbd5e1" fontSize="10" fontWeight="700">
            {ABSORBER_LABELS[absorber]}
          </text>
        </g>

        {/* 6. Curved Phosphor Screen */}
        <g
          onClick={() => onSelectPart(isSel("curved-phosphor-screen") ? null : "curved-phosphor-screen")}
          style={{ cursor: "pointer" }}
        >
          <path
            d="M 608 42 Q 642 156 608 270"
            fill="none"
            stroke={isSel("curved-phosphor-screen") ? "#38bdf8" : "#10b981"}
            strokeWidth="7"
            strokeLinecap="round"
          />
          <text x="646" y="158" textAnchor="middle" fill="#6ee7b7" fontSize="10" fontWeight="700">
            Màn ZnS
          </text>
        </g>

        {/* Continuous Dispersion Fan & Condensation Droplets */}
        {trajectories.map((traj) => {
          const meta = getRadiationSpeciesMeta(traj.species);
          const polyPts = traj.explanatoryPoints
            .map((pt) => `${toSvgX(pt.x).toFixed(1)},${toSvgY(pt.y).toFixed(1)}`)
            .join(" ");
          const endPt = traj.explanatoryPoints[traj.explanatoryPoints.length - 1];

          // Velocity dispersion fan rays for β⁻ and β⁺
          const fanEnergies =
            traj.species === "beta_minus" || traj.species === "beta_plus"
              ? [0.76, 1.34]
              : [];

          return (
            <g key={traj.species}>
              {fanEnergies.map((ef) => {
                const fanPts: string[] = [];
                for (let step = 0; step <= 24; step++) {
                  const s = sampleDispersionBeamParticle({
                    species: traj.species,
                    fieldMode,
                    polarity,
                    absorber,
                    progress: step / 24,
                    energyFactor: ef,
                  });
                  fanPts.push(`${toSvgX(s.x).toFixed(1)},${toSvgY(s.y).toFixed(1)}`);
                }
                return (
                  <polyline
                    key={ef}
                    points={fanPts.join(" ")}
                    fill="none"
                    stroke={meta.colorHex}
                    strokeOpacity="0.4"
                    strokeWidth="1.4"
                    strokeDasharray="3 2"
                  />
                );
              })}

              {showCondensation &&
                traj.condensationDroplets.map((d, idx) => (
                  <circle
                    key={idx}
                    cx={toSvgX(d.x)}
                    cy={toSvgY(d.y)}
                    r={d.radius * 24}
                    fill={traj.species === "gamma" ? "#bbf7d0" : "#e2e8f0"}
                    fillOpacity={traj.species === "alpha" ? 0.78 : 0.55}
                  />
                ))}

              {showExplanatoryModel && (
                <>
                  <polyline
                    points={polyPts}
                    fill="none"
                    stroke={meta.colorHex}
                    strokeWidth={traj.species === "alpha" ? 3.6 : 2.4}
                  />
                  {endPt && (
                    <text
                      x={Math.min(668, toSvgX(endPt.x) + 10)}
                      y={toSvgY(endPt.y) + 4}
                      fill={meta.colorHex}
                      fontSize="12"
                      fontWeight="700"
                    >
                      {meta.symbol}
                    </text>
                  )}
                </>
              )}
            </g>
          );
        })}
      </svg>
    </div>
  );
}
