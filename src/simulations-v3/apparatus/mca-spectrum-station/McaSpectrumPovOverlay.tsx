"use client";

import {
  energyMeVToChannel,
  MCA_CHANNEL_COUNT,
  MCA_KEV_PER_CHANNEL,
  MCA_REACTION_CASES,
  type McaSpectrumStateData,
} from "../../physics/mca-spectrum-engine";

export interface McaSpectrumPovOverlayProps {
  readonly data: McaSpectrumStateData;
}

export function McaSpectrumPovOverlay({ data }: McaSpectrumPovOverlayProps) {
  const reaction = MCA_REACTION_CASES[data.caseId];
  const w = 236;
  const h = 128;
  const padL = 22;
  const padR = 8;
  const padT = 16;
  const padB = 22;
  const pw = w - padL - padR;
  const ph = h - padT - padB;

  let maxCount = 6;
  for (const b of data.bins) {
    if (b.counts > maxCount) maxCount = b.counts;
  }

  const xOfCh = (ch: number) => padL + (ch / (MCA_CHANNEL_COUNT - 1)) * pw;
  const yOfCnt = (c: number) => padT + ph - (c / maxCount) * ph;

  // Build crisp SVG polyline across 100 decimated groups for smooth 60 FPS scope display
  const step = 3;
  const pts: string[] = [];
  for (let i = 0; i < data.bins.length; i += step) {
    let peakInGroup = 0;
    for (let k = i; k < Math.min(data.bins.length, i + step); k++) {
      if (data.bins[k].counts > peakInGroup) peakInGroup = data.bins[k].counts;
    }
    pts.push(`${xOfCh(i).toFixed(1)},${yOfCnt(peakInGroup).toFixed(1)}`);
  }

  const cursorX = xOfCh(data.cursorChannel);
  const cursorEnergyMeV = (data.cursorChannel * MCA_KEV_PER_CHANNEL) / 1000;
  const cursorCounts = data.bins[data.cursorChannel]?.counts ?? 0;

  const chPrimary = energyMeVToChannel(reaction.primaryPeakMeV);
  const chSecondary = energyMeVToChannel(reaction.secondaryPeakMeV);

  return (
    <div style={{ display: "grid", gap: "6px" }}>
      <svg
        viewBox={`0 0 ${w} ${h}`}
        style={{
          width: "100%",
          height: "auto",
          display: "block",
          background: "#041222",
          borderRadius: "8px",
          border: "1px solid #0284c7",
        }}
        role="img"
        aria-label="Màn hình phổ kế đa kênh MCA thời gian thực"
      >
        {/* Scope grid */}
        {[0, 1, 2, 3, 4, 5, 6].map((mev) => {
          const gx = xOfCh(energyMeVToChannel(mev));
          return (
            <g key={mev}>
              <line x1={gx} y1={padT} x2={gx} y2={padT + ph} stroke="#0c2d48" />
              <text x={gx} y={h - 6} textAnchor="middle" fill="#7dd3fc" fontSize="8" fontFamily="monospace">
                {mev}
              </text>
            </g>
          );
        })}
        <line x1={padL} y1={padT + ph} x2={padL + pw} y2={padT + ph} stroke="#38bdf8" />

        {/* Theoretical peak guide ticks */}
        <line
          x1={xOfCh(chPrimary)}
          y1={padT}
          x2={xOfCh(chPrimary)}
          y2={padT + ph}
          stroke="rgba(251,191,36,0.38)"
          strokeDasharray="3 2"
        />
        <text
          x={Math.min(w - 24, xOfCh(chPrimary) + 3)}
          y="12"
          textAnchor="start"
          fill="#fde047"
          fontSize="8"
          fontWeight="700"
        >
          {reaction.id === "co60_beta_gamma" ? "E_γ2" : "K_α"}
        </text>

        <line
          x1={xOfCh(chSecondary)}
          y1={padT}
          x2={xOfCh(chSecondary)}
          y2={padT + ph}
          stroke="rgba(74,222,128,0.38)"
          strokeDasharray="3 2"
        />
        <text
          x={Math.max(26, xOfCh(chSecondary) - 3)}
          y="12"
          textAnchor="end"
          fill="#86efac"
          fontSize="8"
          fontWeight="700"
        >
          {reaction.id === "co60_beta_gamma" ? "E_γ1" : "K_lùi"}
        </text>

        {/* Live MCA spectrum trace */}
        <polyline fill="none" stroke="#38bdf8" strokeWidth="1.7" points={pts.join(" ")} />

        {/* Active ROI Cursor */}
        <line x1={cursorX} y1={padT} x2={cursorX} y2={padT + ph} stroke="#fbbf24" strokeWidth="1.4" />
      </svg>

      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          fontSize: "10.5px",
          fontFamily: "monospace",
          background: "#082038",
          border: "1px solid #1e293b",
          borderRadius: "6px",
          padding: "4px 7px",
          color: "#e0f2fe",
        }}
      >
        <span style={{ color: "#fde047", fontWeight: 700 }}>
          #{data.cursorChannel}: {cursorEnergyMeV.toFixed(2)} MeV
        </span>
        <span style={{ color: "#4ade80", fontWeight: 700 }}>
          N={cursorCounts} · ∑={data.totalEvents}
        </span>
      </div>
    </div>
  );
}
