"use client";

import { useMemo } from "react";
import { clampParameter } from "../../core/types";
import {
  PET_BORE_RADIUS_M,
  RECON_GRID_DIM,
  type PetSpectData,
} from "../../physics/pet-spect-engine";

export function sliceCellBg(norm: number): string {
  const u = Math.max(0, Math.min(1, norm));
  if (u < 0.2) return "#082f49";
  if (u < 0.55) return "#0284c7";
  if (u < 0.8) return "#f59e0b";
  return "#ef4444";
}

export function PetDiagnosticPovOverlay({
  data,
  maxGrid,
}: {
  readonly data: PetSpectData;
  readonly maxGrid: number;
}) {
  const sinogramTrace = useMemo(() => {
    const pts: string[] = [];
    for (let k = 0; k <= 36; k++) {
      const theta = (k / 36) * Math.PI;
      const nx = -Math.sin(theta);
      const ny = Math.cos(theta);
      const sNorm = (0.068 * nx + 0.048 * ny) / (PET_BORE_RADIUS_M * 0.55);
      const px = 8 + (k / 36) * 96;
      const py = 46 - sNorm * 32;
      pts.push(`${px.toFixed(1)},${py.toFixed(1)}`);
    }
    return pts.join(" ");
  }, []);

  return (
    <div style={{ display: "grid", gap: "6px", fontSize: "10.5px", color: "#e2e8f0" }}>
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "1fr auto",
          gap: "7px",
          alignItems: "center",
        }}
      >
        <div
          style={{
            background: "#06101e",
            border: "1px solid #1e293b",
            borderRadius: "6px",
            padding: "4px",
          }}
        >
          <div style={{ fontSize: "9.5px", fontWeight: 700, color: "#67e8f9", marginBottom: "2px" }}>
            Sinogram (r, θ)
          </div>
          <svg viewBox="0 0 112 92" style={{ width: "100%", height: "auto", display: "block" }}>
            <line x1="8" y1="46" x2="104" y2="46" stroke="#1e293b" strokeDasharray="2 2" />
            <polyline
              points={sinogramTrace}
              fill="none"
              stroke="rgba(56, 189, 248, 0.55)"
              strokeWidth="2.2"
            />
            {data.mode === "spect_collimator" && (
              <line
                x1={8 + ((data.gantryAngleDeg % 180) / 180) * 96}
                y1="8"
                x2={8 + ((data.gantryAngleDeg % 180) / 180) * 96}
                y2="84"
                stroke="#facc15"
                strokeWidth="1.4"
              />
            )}
            {data.recentLors.slice(0, 12).map((lor, idx) => {
              const dx = lor.hitB[0] - lor.hitA[0];
              const dy = lor.hitB[1] - lor.hitA[1];
              const len = Math.max(1e-6, Math.hypot(dx, dy));
              let theta = Math.atan2(dy, dx);
              let s = (-dy * lor.hitA[0] + dx * lor.hitA[1]) / len;
              if (theta < 0) {
                theta += Math.PI;
                s = -s;
              }
              const px = 8 + (theta / Math.PI) * 96;
              const py = clampParameter(46 - (s / (PET_BORE_RADIUS_M * 0.55)) * 32, 8, 84);
              return (
                <circle
                  key={idx}
                  cx={px}
                  cy={py}
                  r={idx === 0 ? 2.8 : 1.9}
                  fill={idx === 0 ? "#fde047" : "#38bdf8"}
                />
              );
            })}
            <text x="8" y="89" fill="#64748b" fontSize="8">
              0°
            </text>
            <text x="104" y="89" textAnchor="end" fill="#64748b" fontSize="8">
              180°
            </text>
          </svg>
        </div>

        <div
          style={{
            background: "#06101e",
            border: "1px solid #1e293b",
            borderRadius: "6px",
            padding: "4px",
          }}
        >
          <div
            style={{
              fontSize: "9.5px",
              fontWeight: 700,
              color: "#fbbf24",
              marginBottom: "2px",
              textAlign: "center",
            }}
          >
            Cắt lớp Axial
          </div>
          <div
            style={{
              display: "grid",
              gridTemplateColumns: `repeat(${RECON_GRID_DIM}, 1fr)`,
              gap: "1px",
              background: "#020617",
              padding: "2px",
              borderRadius: "4px",
            }}
          >
            {Array.from({ length: RECON_GRID_DIM * RECON_GRID_DIM }, (_, idx) => {
              const gx = idx % RECON_GRID_DIM;
              const gy = RECON_GRID_DIM - 1 - Math.floor(idx / RECON_GRID_DIM);
              const val = data.reconGrid[gy * RECON_GRID_DIM + gx] ?? 0;
              return (
                <div
                  key={idx}
                  style={{ width: "6.5px", height: "6.5px", background: sliceCellBg(val / maxGrid) }}
                />
              );
            })}
          </div>
        </div>
      </div>

      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          padding: "4px 7px",
          borderRadius: "5px",
          background: "#0f172a",
          border: "1px solid #1e293b",
          fontFamily: "monospace",
        }}
      >
        <span style={{ color: "#7dd3fc" }}>
          {data.mode === "pet_coincidence"
            ? `LOR: ${data.coincidenceCount} (Δt=${data.lastDeltaTimeNs.toFixed(2)}ns)`
            : data.mode === "spect_collimator"
              ? `Pb: ${data.spectAcceptedCount}/${data.spectRejectedObliqueCount}`
              : `U: ${data.tumorDoseGy.toFixed(1)}Gy`}
        </span>
        <strong style={{ color: "#4ade80" }}>SNR {data.contrastSnr.toFixed(1)}</strong>
      </div>
    </div>
  );
}
