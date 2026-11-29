"use client";

import type { Ba137mScalerStateData } from "../../physics/ba137m-scaler-engine";

export interface Ba137mScalerPovOverlayProps {
  readonly data: Ba137mScalerStateData;
}

export function Ba137mScalerPovOverlay({ data }: Ba137mScalerPovOverlayProps) {
  const latestRow = data.rows[data.rows.length - 1];
  const grossCounts = latestRow
    ? latestRow.grossCounts
    : Math.round((data.currentNetBq + data.backgroundBq) * data.gateSec);
  const bgCounts = data.backgroundCounts;
  const netCounts = Math.max(0, grossCounts - bgCounts);
  const formattedSevenSeg = String(
    data.subtractBackground ? netCounts : grossCounts,
  ).padStart(6, "0");

  return (
    <div style={{ display: "grid", gap: "6px" }}>
      {/* Ruby-filtered 7-Segment Red LED Counter Window */}
      <div
        style={{
          background: "#1c0408",
          border: "1.5px solid #7f1d1d",
          borderRadius: "8px",
          padding: "8px 10px",
          boxShadow: "inset 0 2px 10px rgba(0, 0, 0, 0.85)",
        }}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            fontSize: "9.5px",
            color: "#fca5a5",
            fontWeight: 700,
            marginBottom: "3px",
          }}
        >
          <span>{data.subtractBackground ? "NET COUNTS (N_thực)" : "GROSS COUNTS (N_đo)"}</span>
          <span style={{ display: "inline-flex", alignItems: "center", gap: "5px" }}>
            <span
              style={{
                width: "8px",
                height: "8px",
                borderRadius: "999px",
                background: data.pulseFlashSec > 0 ? "#4ade80" : "#14532d",
                border: "1px solid #86efac",
                display: "inline-block",
              }}
            />
            GM PULSE
          </span>
        </div>

        <div
          style={{
            fontFamily: "monospace",
            fontSize: "25px",
            fontWeight: 900,
            letterSpacing: "4px",
            color: "#ff4d4d",
            textShadow: "0 0 10px rgba(239, 68, 68, 0.72)",
            textAlign: "right",
            lineHeight: 1.15,
          }}
        >
          {formattedSevenSeg}
        </div>
      </div>

      {/* Secondary Gate / HV / Metrology Readout Strip */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "1fr 1fr",
          gap: "5px",
          fontSize: "10.5px",
          fontFamily: "monospace",
        }}
      >
        <div
          style={{
            background: "#0b172a",
            border: "1px solid #1e293b",
            borderRadius: "6px",
            padding: "4px 7px",
            color: "#7dd3fc",
          }}
        >
          GATE: {data.gateSec.toFixed(1)} s · HV 450V
        </div>
        <div
          style={{
            background: "#0b172a",
            border: "1px solid #1e293b",
            borderRadius: "6px",
            padding: "4px 7px",
            color: "#fde047",
            textAlign: "right",
          }}
        >
          N_bg = {bgCounts} xung
        </div>
      </div>

      <div
        style={{
          background: "#052e16",
          border: "1px solid #15803d",
          borderRadius: "6px",
          padding: "4px 8px",
          display: "flex",
          justifyContent: "space-between",
          fontSize: "11px",
          fontFamily: "monospace",
          color: "#dcfce7",
          fontWeight: 700,
        }}
      >
        <span>t = {data.sampleElapsedSec.toFixed(0)} s</span>
        <span>H(t) = {data.currentNetBq.toFixed(1)} Bq</span>
      </div>
    </div>
  );
}
