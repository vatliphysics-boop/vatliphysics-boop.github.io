"use client";

import type { ElectroscopeStateData } from "../../physics/electroscope-engine";

export interface ElectroscopePovOverlayProps {
  readonly data: ElectroscopeStateData;
}

export function ElectroscopePovOverlay({ data }: ElectroscopePovOverlayProps) {
  const phi = data.leafAngleDeg;
  const phiRad = (phi * Math.PI) / 180;
  const cx = 86;
  const hingeY = 26;
  const arcR = 114;

  const tipX = cx + 4 + Math.sin(phiRad) * 102;
  const tipY = hingeY + Math.cos(phiRad) * 102;
  const midX = cx + 3 + Math.sin(phiRad * 0.62) * 52;
  const midY = hingeY + Math.cos(phiRad * 0.62) * 52;

  const rate = data.diagnostics.dischargeRateDegPerSec;
  const isIonizing = data.shutterOpen && data.diagnostics.reachesKnob && phi > 0.2;

  return (
    <div style={{ display: "grid", gap: "6px" }}>
      <svg
        viewBox="0 0 236 162"
        style={{
          width: "100%",
          height: "auto",
          display: "block",
          background: "#050b16",
          borderRadius: "8px",
          border: "1px solid #1e293b",
        }}
        role="img"
        aria-label="Thị kính phóng đại đọc vạch góc lá vàng φ(t)"
      >
        <defs>
          <clipPath id="electroscope-reticle-clip">
            <circle cx="118" cy="81" r="76" />
          </clipPath>
        </defs>

        <g clipPath="url(#electroscope-reticle-clip)">
          <rect x="40" y="4" width="156" height="154" fill="#091526" />

          {/* Reticle optical crosshair */}
          <line x1={cx} y1="6" x2={cx} y2="156" stroke="rgba(56,189,248,0.22)" strokeDasharray="3 3" />
          <line x1="42" y1={hingeY + arcR} x2="194" y2={hingeY + arcR} stroke="rgba(56,189,248,0.18)" strokeDasharray="3 3" />

          {/* White-graduated protractor scale arc (0°..45°) */}
          <path
            d={`M ${cx} ${hingeY + arcR} A ${arcR} ${arcR} 0 0 0 ${cx + Math.sin((48 * Math.PI) / 180) * arcR} ${hingeY + Math.cos((48 * Math.PI) / 180) * arcR}`}
            fill="none"
            stroke="#e2e8f0"
            strokeWidth="2"
          />

          {[0, 5, 10, 15, 20, 25, 30, 35, 40, 45].map((deg) => {
            const rad = (deg * Math.PI) / 180;
            const isMajor = deg % 15 === 0 || deg === 10 || deg === 20 || deg === 40;
            const rIn = arcR - (deg % 10 === 0 || deg === 45 ? 10 : 5.5);
            const x1 = cx + Math.sin(rad) * rIn;
            const y1 = hingeY + Math.cos(rad) * rIn;
            const x2 = cx + Math.sin(rad) * arcR;
            const y2 = hingeY + Math.cos(rad) * arcR;
            const lx = cx + Math.sin(rad) * (arcR + 13);
            const ly = hingeY + Math.cos(rad) * (arcR + 13);
            return (
              <g key={deg}>
                <line
                  x1={x1}
                  y1={y1}
                  x2={x2}
                  y2={y2}
                  stroke={deg % 15 === 0 ? "#38bdf8" : "#f8fafc"}
                  strokeWidth={isMajor ? "1.6" : "1"}
                />
                {(deg % 15 === 0 || deg === 10 || deg === 20 || deg === 40) && (
                  <text
                    x={lx}
                    y={ly + 3}
                    textAnchor="middle"
                    fill="#cbd5e1"
                    fontSize="8.5"
                    fontFamily="monospace"
                    fontWeight="700"
                  >
                    {deg}°
                  </text>
                )}
              </g>
            );
          })}

          {/* Fixed vertical brass stem */}
          <rect x={cx - 4} y="8" width="5" height="128" rx="1.5" fill="#d4a44c" />

          {/* Vernier sightline ray through current φ(t) */}
          <line
            x1={cx + 2}
            y1={hingeY}
            x2={cx + Math.sin(phiRad) * (arcR + 4)}
            y2={hingeY + Math.cos(phiRad) * (arcR + 4)}
            stroke="#fbbf24"
            strokeWidth="1"
            strokeDasharray="3 2"
          />

          {/* Naturally curved 24K gold leaf */}
          <path
            d={`M ${cx + 2} ${hingeY} Q ${midX} ${midY} ${tipX} ${tipY}`}
            fill="none"
            stroke="#fde047"
            strokeWidth="3.4"
            strokeLinecap="round"
          />
          <circle cx={cx + 2} cy={hingeY} r="3.2" fill="#f8fafc" />
        </g>

        {/* Brass eyepiece bezel ring */}
        <circle cx="118" cy="81" r="76" fill="none" stroke="#d4a44c" strokeWidth="3" />
        <circle cx="118" cy="81" r="73" fill="none" stroke="#38bdf8" strokeWidth="0.8" strokeOpacity="0.55" />
      </svg>

      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          fontSize: "11px",
          fontFamily: "monospace",
          background: "#0b172a",
          border: "1px solid #1e293b",
          borderRadius: "6px",
          padding: "4px 8px",
        }}
      >
        <span style={{ color: "#fde047", fontWeight: 700 }}>φ = {phi.toFixed(1)}° ± 0,5°</span>
        <span style={{ color: isIonizing ? "#fb7185" : "#38bdf8", fontWeight: 700 }}>
          dφ/dt = −{rate.toFixed(2)} °/s
        </span>
      </div>
    </div>
  );
}
