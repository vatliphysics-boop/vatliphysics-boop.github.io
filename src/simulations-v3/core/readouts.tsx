"use client";

import type { McaChannelBin } from "./types";

export interface OscilloscopePulseSample {
  readonly xNorm: number; // [0, 1]
  readonly mv: number;
}

export function OscilloscopeReadout({
  title = "Dao động ký số (DSO · Ngõ vào BNC 50 Ω)",
  samples,
  maxMv = 120,
  thresholdMv = 20,
  timebaseLabel = "2,0 µs/ô",
  vertScaleLabel = "20 mV/ô",
  peakLabel,
}: {
  readonly title?: string;
  readonly samples: readonly OscilloscopePulseSample[];
  readonly maxMv?: number;
  readonly thresholdMv?: number;
  readonly timebaseLabel?: string;
  readonly vertScaleLabel?: string;
  readonly peakLabel?: string;
}) {
  const w = 440;
  const h = 156;
  const padX = 28;
  const padY = 18;
  const plotW = w - padX * 2;
  const plotH = h - padY * 2;
  const baseLineY = padY + plotH * 0.86;
  const scaleY = (plotH * 0.78) / Math.max(1, maxMv);

  const pathD = samples
    .map((pt, idx) => {
      const px = padX + Math.max(0, Math.min(1, pt.xNorm)) * plotW;
      const py = Math.max(padY + 2, Math.min(padY + plotH - 2, baseLineY - pt.mv * scaleY));
      return `${idx === 0 ? "M" : "L"}${px.toFixed(1)},${py.toFixed(1)}`;
    })
    .join(" ");

  const threshY = Math.max(padY, baseLineY - thresholdMv * scaleY);

  return (
    <div
      style={{
        background: "#050d14",
        border: "1px solid #1e293b",
        borderRadius: "10px",
        padding: "10px 12px",
        color: "#e2e8f0",
      }}
    >
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          fontSize: "12px",
          marginBottom: "6px",
          gap: "8px",
          flexWrap: "wrap",
        }}
      >
        <strong style={{ color: "#4ade80" }}>{title}</strong>
        <span style={{ color: "#94a3b8", fontFamily: "monospace" }}>
          {vertScaleLabel} · {timebaseLabel}
        </span>
      </div>

      <svg
        viewBox={`0 0 ${w} ${h}`}
        style={{ width: "100%", height: "auto", display: "block", background: "#03120e", borderRadius: "6px" }}
        role="img"
        aria-label={title}
      >
        {/* Graticule Grid */}
        {[0, 0.2, 0.4, 0.6, 0.8, 1].map((g) => (
          <line
            key={`gx-${g}`}
            x1={padX + g * plotW}
            y1={padY}
            x2={padX + g * plotW}
            y2={padY + plotH}
            stroke="#064e3b"
            strokeWidth="0.9"
          />
        ))}
        {[0, 0.25, 0.5, 0.75, 1].map((g) => (
          <line
            key={`gy-${g}`}
            x1={padX}
            y1={padY + g * plotH}
            x2={padX + plotW}
            y2={padY + g * plotH}
            stroke="#064e3b"
            strokeWidth="0.9"
          />
        ))}

        {/* Trigger Discrimination Line */}
        <line
          x1={padX}
          y1={threshY}
          x2={padX + plotW}
          y2={threshY}
          stroke="#f59e0b"
          strokeWidth="1"
          strokeDasharray="4 3"
        />
        <text x={padX + 4} y={Math.max(12, threshY - 4)} fill="#fbbf24" fontSize="9.5">
          Ngưỡng lọc {thresholdMv} mV
        </text>

        {/* Phosphor Signal Trace */}
        {pathD && (
          <path
            d={pathD}
            fill="none"
            stroke="#4ade80"
            strokeWidth="2.1"
            strokeLinejoin="round"
          />
        )}
      </svg>

      {peakLabel && (
        <div style={{ fontSize: "11.5px", color: "#86efac", marginTop: "6px" }}>
          {peakLabel}
        </div>
      )}
    </div>
  );
}

export function McaSpectrumReadout({
  title = "Phổ kế biên độ đa kênh (MCA)",
  bins,
  cursorChannel,
  onCursorChange,
  energyUnit = "keV",
  highlightAnnotation,
}: {
  readonly title?: string;
  readonly bins: readonly McaChannelBin[];
  readonly cursorChannel?: number;
  readonly onCursorChange?: (channel: number) => void;
  readonly energyUnit?: "keV" | "MeV";
  readonly highlightAnnotation?: string;
}) {
  const w = 460;
  const h = 168;
  const padL = 36;
  const padR = 14;
  const padT = 16;
  const padB = 26;
  const plotW = w - padL - padR;
  const plotH = h - padT - padB;

  const maxCounts = Math.max(10, ...bins.map((b) => b.counts));
  const selectedBin =
    bins.find((b) => b.channel === cursorChannel) ??
    bins.reduce((best, b) => (b.counts > best.counts ? b : best), bins[0] ?? { channel: 0, energyKeV: 0, counts: 0 });

  const polyPoints = bins
    .map((b, i) => {
      const x = padL + (i / Math.max(1, bins.length - 1)) * plotW;
      const y = padT + plotH - (b.counts / maxCounts) * plotH;
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(" ");

  const cursorIdx = Math.max(
    0,
    bins.findIndex((b) => b.channel === selectedBin.channel),
  );
  const cursorX = padL + (cursorIdx / Math.max(1, bins.length - 1)) * plotW;
  const dispEnergy =
    energyUnit === "MeV"
      ? `${(selectedBin.energyKeV / 1000).toFixed(3)} MeV`
      : `${selectedBin.energyKeV.toFixed(1)} keV`;

  return (
    <div
      style={{
        background: "#09111f",
        border: "1px solid #1e293b",
        borderRadius: "10px",
        padding: "10px 12px",
        color: "#e2e8f0",
      }}
    >
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          fontSize: "12px",
          marginBottom: "6px",
          gap: "8px",
          flexWrap: "wrap",
        }}
      >
        <strong style={{ color: "#38bdf8" }}>{title}</strong>
        <span style={{ fontFamily: "monospace", color: "#fde047" }}>
          Kênh #{selectedBin.channel} · E = {dispEnergy} · {selectedBin.counts} xung
        </span>
      </div>

      <svg
        viewBox={`0 0 ${w} ${h}`}
        style={{ width: "100%", height: "auto", display: "block", background: "#050b16", borderRadius: "6px" }}
        role="img"
        aria-label={title}
      >
        <line x1={padL} y1={padT + plotH} x2={padL + plotW} y2={padT + plotH} stroke="#334155" />
        <line x1={padL} y1={padT} x2={padL} y2={padT + plotH} stroke="#334155" />

        {bins.length > 1 && (
          <>
            <polygon
              points={`${padL},${padT + plotH} ${polyPoints} ${padL + plotW},${padT + plotH}`}
              fill="rgba(56, 189, 248, 0.22)"
            />
            <polyline fill="none" stroke="#38bdf8" strokeWidth="1.9" points={polyPoints} />
          </>
        )}

        <line
          x1={cursorX}
          y1={padT}
          x2={cursorX}
          y2={padT + plotH}
          stroke="#facc15"
          strokeWidth="1.3"
          strokeDasharray="3 2"
        />

        <text x={padL} y={h - 6} fill="#94a3b8" fontSize="9.5">
          0 {energyUnit}
        </text>
        {bins.length > 0 && (
          <text x={padL + plotW} y={h - 6} textAnchor="end" fill="#94a3b8" fontSize="9.5">
            {energyUnit === "MeV"
              ? `${(bins[bins.length - 1].energyKeV / 1000).toFixed(2)} MeV`
              : `${bins[bins.length - 1].energyKeV.toFixed(0)} keV`}
          </text>
        )}
      </svg>

      {onCursorChange && bins.length > 1 && (
        <label style={{ display: "block", marginTop: "6px", fontSize: "11.5px", color: "#cbd5e1" }}>
          Con trỏ đọc kênh phổ (ROI):
          <input
            type="range"
            min={bins[0].channel}
            max={bins[bins.length - 1].channel}
            value={selectedBin.channel}
            onChange={(e) => onCursorChange(Number(e.target.value))}
            style={{ width: "100%", marginTop: "3px" }}
          />
        </label>
      )}

      {highlightAnnotation && (
        <div style={{ fontSize: "11.5px", color: "#93c5fd", marginTop: "5px" }}>
          {highlightAnnotation}
        </div>
      )}
    </div>
  );
}

export function DigitalMeterStrip({
  items,
}: {
  readonly items: readonly {
    readonly label: string;
    readonly value: string;
    readonly unit?: string;
    readonly tone?: "default" | "accent" | "warn" | "ok";
  }[];
}) {
  const toneColors = {
    default: "#f8fafc",
    accent: "#38bdf8",
    warn: "#fbbf24",
    ok: "#4ade80",
  } as const;

  return (
    <div
      style={{
        display: "grid",
        gridTemplateColumns: "repeat(auto-fit, minmax(135px, 1fr))",
        gap: "8px",
      }}
    >
      {items.map((it) => (
        <div
          key={it.label}
          style={{
            background: "#0f172a",
            border: "1px solid #1e293b",
            borderRadius: "8px",
            padding: "8px 10px",
          }}
        >
          <div style={{ fontSize: "11px", color: "#94a3b8", fontWeight: 600 }}>{it.label}</div>
          <div
            style={{
              fontSize: "16px",
              fontWeight: 700,
              fontVariantNumeric: "tabular-nums",
              color: toneColors[it.tone ?? "default"],
              marginTop: "2px",
            }}
          >
            {it.value}
            {it.unit ? (
              <span style={{ fontSize: "12px", fontWeight: 500, color: "#94a3b8", marginLeft: "4px" }}>
                {it.unit}
              </span>
            ) : null}
          </div>
        </div>
      ))}
    </div>
  );
}
