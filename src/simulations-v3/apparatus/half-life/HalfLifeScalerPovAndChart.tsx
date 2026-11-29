"use client";

/**
 * HalfLifeScalerPovAndChart — Modular live Scaler-Timer POV overlay and synchronized N(t)/H(t) chart card
 * for the Half-Life V3 apparatus.
 */

import { useMemo } from "react";
import {
  evaluateHalfLifeAtTime,
  type HalfLifeEnsemble,
  type HalfLifeSnapshot,
} from "../../physics/half-life-engine";
import type { HalfLifeChartMode } from "./parts";

export function HalfLifeScalerPovOverlay({
  ensemble,
  snapshot,
}: {
  readonly ensemble: HalfLifeEnsemble;
  readonly snapshot: HalfLifeSnapshot;
}) {
  return (
    <div
      style={{
        display: "grid",
        gap: "5px",
        fontFamily: "ui-monospace, SFMono-Regular, Menlo, monospace",
        fontSize: "11.5px",
      }}
    >
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "1fr 1fr",
          gap: "6px",
          padding: "6px 8px",
          background: "#040b16",
          border: "1px solid #1e3a5f",
          borderRadius: "6px",
        }}
      >
        <div>
          <div style={{ fontSize: "9.5px", color: "#94a3b8" }}>THỜI GIAN ĐO t</div>
          <div style={{ fontSize: "15px", fontWeight: 800, color: "#fde047" }}>
            {snapshot.timeSec.toFixed(1)} s
          </div>
          <div style={{ fontSize: "9.5px", color: "#7dd3fc" }}>
            = {snapshot.elapsedHalfLives.toFixed(2)} T (T={snapshot.halfLifeSec}s)
          </div>
        </div>
        <div>
          <div style={{ fontSize: "9.5px", color: "#94a3b8" }}>HOẠT ĐỘ H(t)</div>
          <div style={{ fontSize: "15px", fontWeight: 800, color: "#34d399" }}>
            {snapshot.simActivityBq.toFixed(2)} Bq
          </div>
          <div style={{ fontSize: "9.5px", color: "#6ee7b7" }}>
            Lý thuyết: {snapshot.expectedActivityBq.toFixed(2)} Bq
          </div>
        </div>
      </div>

      <div
        style={{
          padding: "5px 8px",
          background: "#040b16",
          border: "1px solid #1e293b",
          borderRadius: "6px",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
        }}
      >
        <span style={{ color: "#fdba74", fontWeight: 700 }}>
          N(t): {snapshot.remainingSimCount}/{ensemble.initialCount}
        </span>
        <span style={{ color: "#94a3b8", fontSize: "10.5px" }}>
          ΔN phân rã: {snapshot.decayedSimCount}
        </span>
      </div>
    </div>
  );
}

export function HalfLifeSyncChartCard({
  ensemble,
  timeSec,
  halfLifeSec,
  chartMode,
  currentSnapshot,
  onChartModeChange,
}: {
  readonly ensemble: HalfLifeEnsemble;
  readonly timeSec: number;
  readonly halfLifeSec: number;
  readonly chartMode: HalfLifeChartMode;
  readonly currentSnapshot: HalfLifeSnapshot;
  readonly onChartModeChange: (mode: HalfLifeChartMode) => void;
}) {
  const totalDurationSec = halfLifeSec * 4;
  const chartW = 540,
    chartH = 236,
    padL = 62,
    padR = 20,
    padT = 22,
    padB = 38;
  const maxY = chartMode === "N" ? ensemble.initialCount : ensemble.initialActivityBq;
  const toX = (t: number) => padL + ((chartW - padL - padR) * t) / Math.max(0.1, totalDurationSec);
  const toY = (val: number) =>
    padT + (chartH - padT - padB) * (1 - Math.min(1, Math.max(0, val / Math.max(1e-6, maxY))));

  const expectedCurvePoints = useMemo(() => {
    const pts: string[] = [];
    for (let i = 0; i <= 60; i++) {
      const t = (totalDurationSec * i) / 60;
      const snap = evaluateHalfLifeAtTime(ensemble, t);
      pts.push(
        `${toX(t).toFixed(1)},${toY(chartMode === "N" ? snap.expectedCount : snap.expectedActivityBq).toFixed(1)}`,
      );
    }
    return pts.join(" ");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ensemble, totalDurationSec, chartMode, maxY]);

  const simStepPoints = useMemo(() => {
    const pts: string[] = [];
    for (let i = 0; i <= 64; i++) {
      const t = (timeSec * i) / 64;
      const snap = evaluateHalfLifeAtTime(ensemble, t);
      pts.push(
        `${toX(t).toFixed(1)},${toY(chartMode === "N" ? snap.remainingSimCount : snap.simActivityBq).toFixed(1)}`,
      );
    }
    return pts.join(" ");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ensemble, timeSec, chartMode, maxY, totalDurationSec]);

  const currentYVal =
    chartMode === "N" ? currentSnapshot.remainingSimCount : currentSnapshot.simActivityBq;

  return (
    <div style={{ padding: "12px 14px", borderRadius: "10px", background: "#081120", color: "#f8fafc", border: "1px solid #1e293b", minWidth: 0 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "8px", marginBottom: "8px" }}>
        <strong style={{ fontSize: "13px", color: "#e0f2fe" }}>
          Đồ thị đồng bộ tại t = {timeSec.toFixed(1)} s (T = {halfLifeSec} s):
        </strong>
        <div style={{ display: "flex", gap: "6px" }}>
          {(["H", "N"] as const).map((m) => (
            <button
              key={m}
              type="button"
              data-chart-mode-btn={m}
              onClick={() => onChartModeChange(m)}
              style={{ padding: "4px 10px", minHeight: "30px", fontSize: "12px", fontWeight: 700, borderRadius: "6px", border: chartMode === m ? "1.5px solid #38bdf8" : "1px solid #475569", background: chartMode === m ? "rgba(56, 189, 248, 0.22)" : "#1e293b", color: "#f8fafc", cursor: "pointer" }}
            >
              {m === "H" ? "Hoạt độ H(t) (Bq)" : "Số hạt N(t)"}
            </button>
          ))}
        </div>
      </div>

      <svg
        data-testid="half-life-sync-chart"
        viewBox={`0 0 ${chartW} ${chartH}`}
        role="img"
        aria-label={`Đồ thị ${chartMode === "N" ? "N(t)" : "H(t) (Bq)"} đồng bộ tại t = ${timeSec.toFixed(1)} giây`}
        style={{ width: "100%", height: "auto", display: "block" }}
      >
        {[1, 0.5, 0.25, 0.125, 0].map((frac) => {
          const yPos = toY(frac * maxY);
          const labelVal =
            chartMode === "N"
              ? (frac * ensemble.initialCount).toFixed(frac === 1 || frac === 0 ? 0 : 1)
              : (frac * ensemble.initialActivityBq).toFixed(2);
          return (
            <g key={frac}>
              <line x1={padL} y1={yPos} x2={chartW - padR} y2={yPos} stroke="#1e293b" strokeDasharray={frac === 0 || frac === 1 ? undefined : "3 3"} />
              <text x={padL - 6} y={yPos + 4} textAnchor="end" fill="#94a3b8" fontSize="10.5">{labelVal}</text>
            </g>
          );
        })}
        {[1, 2, 3, 4].map((k) => {
          const tMark = k * halfLifeSec;
          const xMark = toX(tMark);
          const yMark = toY(maxY * Math.pow(2, -k));
          return (
            <g key={k}>
              <line x1={xMark} y1={yMark} x2={xMark} y2={chartH - padB} stroke="#f59e0b" strokeDasharray="4 3" strokeOpacity="0.7" />
              <circle cx={xMark} cy={yMark} r="3.5" fill="#fbbf24" />
              <text x={xMark} y={chartH - padB + 15} textAnchor="middle" fill="#fde68a" fontSize="10.5" fontWeight="700">
                {k === 1 ? "T" : `${k}T`} ({tMark}s)
              </text>
            </g>
          );
        })}
        <path d={`M ${padL} ${padT - 4} V ${chartH - padB} H ${chartW - padR}`} fill="none" stroke="#64748b" strokeWidth="1.5" />
        <polyline points={expectedCurvePoints} fill="none" stroke="#38bdf8" strokeWidth="2.3" strokeDasharray="6 4" />
        <polyline points={simStepPoints} fill="none" stroke="#4ade80" strokeWidth="2.6" />
        <line x1={toX(timeSec)} y1={padT} x2={toX(timeSec)} y2={chartH - padB} stroke="#fde047" strokeWidth="1.6" />
        <circle cx={toX(timeSec)} cy={toY(currentYVal)} r="4.8" fill="#4ade80" stroke="#ffffff" strokeWidth="1.3" />
      </svg>
    </div>
  );
}
