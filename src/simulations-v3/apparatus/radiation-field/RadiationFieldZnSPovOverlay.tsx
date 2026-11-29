"use client";

/**
 * RadiationFieldZnSPovOverlay — Live POV window showing the millimeter-graduated ZnS phosphor screen
 * (`-50 mm ... 0 ... +50 mm`) with scintillation spots and β velocity dispersion fans.
 */

import {
  computeInitialForceSignY,
  getRadiationSpeciesMeta,
  getTransmissionFactor,
  type AbsorberMaterial,
  type FieldPolarity,
  type FieldRegionMode,
  type RadiationSpecies,
} from "../../physics/radiation-field-engine";
import type { BeamSelectionMode } from "./parts";

export function RadiationFieldZnSPovOverlay({
  beamSelection,
  fieldMode,
  polarity,
  absorber,
}: {
  readonly beamSelection: BeamSelectionMode;
  readonly fieldMode: FieldRegionMode;
  readonly polarity: FieldPolarity;
  readonly absorber: AbsorberMaterial;
}) {
  const activeSpecies: readonly RadiationSpecies[] =
    beamSelection === "all"
      ? (["alpha", "beta_minus", "beta_plus", "gamma"] as const)
      : [beamSelection];

  const mapMmToX = (mm: number) => 140 + (mm / 55) * 118;

  return (
    <svg
      viewBox="0 0 280 146"
      role="img"
      aria-label="Màn huỳnh quang ZnS khắc vạch milimét từ -50 mm đến +50 mm"
      style={{ width: "100%", height: "auto", display: "block", background: "#04130e", borderRadius: "6px" }}
    >
      <rect x="8" y="10" width="264" height="92" rx="6" fill="#052e16" stroke="#10b981" strokeWidth="1.5" />
      <text x="140" y="25" textAnchor="middle" fill="#6ee7b7" fontSize="9.2" fontWeight="700">
        DẢI MÀN ZnS(Ag) · ĐỘ LỆCH y (mm) TRÊN TRỤC ĐỨNG
      </text>

      {[-50, -40, -30, -20, -10, 0, 10, 20, 30, 40, 50].map((mm) => {
        const x = mapMmToX(mm);
        const major = mm % 20 === 0 || mm === 0;
        return (
          <g key={mm}>
            <line
              x1={x}
              y1={major ? 78 : 84}
              x2={x}
              y2="96"
              stroke={mm === 0 ? "#fde047" : "#a7f3d0"}
              strokeWidth={mm === 0 ? "1.8" : "1"}
            />
            {(mm % 20 === 0 || mm === 0 || Math.abs(mm) === 50) && (
              <text x={x} y="114" textAnchor="middle" fill={mm === 0 ? "#fde047" : "#cbd5e1"} fontSize="8.5" fontFamily="monospace">
                {mm > 0 ? `+${mm}` : mm}
              </text>
            )}
          </g>
        );
      })}

      {activeSpecies.map((sp) => {
        const trans = getTransmissionFactor(sp, absorber);
        if (trans <= 0 || (sp === "alpha" && fieldMode === "none")) return null;
        const sign = computeInitialForceSignY(sp, fieldMode, polarity);
        const meta = getRadiationSpeciesMeta(sp);
        const op = trans < 1 ? 0.45 : 0.92;

        if (sp === "gamma" || sign === 0) {
          return (
            <g key={sp} opacity={op}>
              <circle cx={mapMmToX(0)} cy="54" r="6" fill={meta.colorHex} />
              <text x={mapMmToX(0)} y="42" textAnchor="middle" fill={meta.colorHex} fontSize="9.5" fontWeight="800">
                {meta.symbol}
              </text>
            </g>
          );
        }
        if (sp === "alpha") {
          const mm = sign * 12;
          return (
            <g key={sp} opacity={op}>
              <circle cx={mapMmToX(mm)} cy="54" r="6.5" fill="#fb923c" />
              <text x={mapMmToX(mm)} y="41" textAnchor="middle" fill="#fdba74" fontSize="9.5" fontWeight="800">
                α ({mm > 0 ? "+12" : "−12"})
              </text>
            </g>
          );
        }
        const mmCenter = sign * 36;
        const x1 = mapMmToX(sign > 0 ? 25 : -47);
        const x2 = mapMmToX(sign > 0 ? 47 : -25);
        return (
          <g key={sp} opacity={op}>
            <rect x={Math.min(x1, x2)} y="46" width={Math.abs(x2 - x1)} height="16" rx="6" fill={meta.colorHex} fillOpacity="0.72" />
            <text x={mapMmToX(mmCenter)} y="41" textAnchor="middle" fill={meta.colorHex} fontSize="9.5" fontWeight="800">
              {meta.symbol}
            </text>
          </g>
        );
      })}

      <text x="140" y="135" textAnchor="middle" fill="#94a3b8" fontSize="8.8">
        Trái (−mm): lệch xuống −Y · Phải (+mm): lệch lên +Y · Tâm 0 mm: γ
      </text>
    </svg>
  );
}
