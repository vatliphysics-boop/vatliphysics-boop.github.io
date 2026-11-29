"use client";

import type { CobaltIrradiatorData } from "../../physics/cobalt-irradiator-engine";

export function CobaltPoolPovOverlay({
  data,
  targetDoseKgy,
}: {
  readonly data: CobaltIrradiatorData;
  readonly targetDoseKgy: number;
}) {
  const dosePct = Math.min(100, Math.round(data.dosimeterRatio * 100));
  const rackSvgY = 56 - (data.sourceHoistPct / 100) * 42;

  return (
    <div style={{ display: "grid", gap: "6px", fontSize: "10.5px", color: "#e2e8f0" }}>
      <div
        style={{
          background: "#041428",
          border: "1px solid #0284c7",
          borderRadius: "6px",
          padding: "5px 6px",
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "3px" }}>
          <span style={{ color: "#7dd3fc", fontWeight: 700 }}>CCTV Bể 6m Cherenkov</span>
          <span style={{ fontFamily: "monospace", color: "#e0f2fe" }}>
            H₂O: {data.waterCoverDepthM.toFixed(1)} m
          </span>
        </div>
        <svg viewBox="0 0 210 68" style={{ width: "100%", height: "auto", display: "block" }}>
          <rect x="0" y="0" width="210" height="22" fill="#081224" />
          <rect x="0" y="22" width="210" height="46" fill="rgba(2, 132, 199, 0.36)" />
          <line x1="0" y1="22" x2="210" y2="22" stroke="#38bdf8" strokeDasharray="4 2" />
          <circle
            cx="105"
            cy={Math.max(30, rackSvgY)}
            r={16 + data.cherenkovGlowNorm * 10}
            fill={`rgba(56, 189, 248, ${(0.2 + data.cherenkovGlowNorm * 0.42).toFixed(2)})`}
          />
          <rect
            x="77"
            y={rackSvgY - 7}
            width="56"
            height="14"
            rx="2"
            fill="#0f172a"
            stroke="#7dd3fc"
            strokeWidth="1.5"
          />
          <text x="8" y="15" fill="#93c5fd" fontSize="8.5" fontWeight="700">
            Mặt bể: {data.poolSurfaceDoseUsvH.toFixed(2)} µSv/h
          </text>
          <text x="202" y="15" textAnchor="end" fill="#fde047" fontSize="8.5" fontWeight="700">
            Tời: {data.sourceHoistPct.toFixed(0)}%
          </text>
        </svg>
      </div>

      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: "8px",
          background: "#0f172a",
          border: "1px solid #1e293b",
          borderRadius: "6px",
          padding: "5px 7px",
        }}
      >
        <div
          style={{
            width: "26px",
            height: "26px",
            borderRadius: "4px",
            background: data.dosimeterHex,
            border: "1.5px solid #ffffff",
            flexShrink: 0,
          }}
        />
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ display: "flex", justifyContent: "space-between", fontWeight: 700 }}>
            <span>Nhãn kGy ({dosePct}%)</span>
            <span style={{ fontFamily: "monospace", color: "#fde68a" }}>
              {data.absorbedDoseKgy.toFixed(2)}/{targetDoseKgy}
            </span>
          </div>
          <div style={{ fontSize: "9.5px", color: "#4ade80", fontWeight: 700, marginTop: "2px" }}>
            Cổng GM: {data.residualActivityBq} Bq dư ({data.gmPortalBackgroundCps} cps nền)
          </div>
        </div>
      </div>
    </div>
  );
}
