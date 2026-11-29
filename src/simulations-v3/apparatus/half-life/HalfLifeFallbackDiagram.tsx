"use client";

/**
 * HalfLifeFallbackDiagram & HalfLifeSyncChartCard — Synchronized 2D technical cutaway schematic
 * and N(t) / H(t) (Bq) exponential chart (< 290 lines).
 */

import { useMemo } from "react";
import {
  evaluateHalfLifeAtTime,
  type HalfLifeEnsemble,
  type HalfLifeSnapshot,
} from "../../physics/half-life-engine";
import type { HalfLifeChartMode } from "./parts";

export interface HalfLifeFallbackDiagramProps {
  readonly ensemble: HalfLifeEnsemble;
  readonly timeSec: number;
  readonly trackedIndex: number;
  readonly cutaway: boolean;
  readonly selectedPartId: string | null;
  readonly onSelectPart: (partId: string | null) => void;
  readonly onSelectNucleus: (index: number) => void;
}

export function HalfLifeFallbackDiagram({
  ensemble,
  timeSec,
  trackedIndex,
  cutaway,
  selectedPartId,
  onSelectPart,
  onSelectNucleus,
}: HalfLifeFallbackDiagramProps) {
  const snap = evaluateHalfLifeAtTime(ensemble, timeSec);
  const safeTracked = Math.min(ensemble.particles.length - 1, Math.max(0, trackedIndex));
  const isSel = (id: string) => selectedPartId === id;

  const maxDots = Math.min(ensemble.particles.length, 144);
  const cols = Math.ceil(Math.sqrt(maxDots * 1.35));
  const rows = Math.ceil(maxDots / cols);

  return (
    <div data-testid="half-life-webgl-fallback" style={{ color: "#f8fafc" }}>
      <div
        role="status"
        style={{ padding: "6px 10px", marginBottom: "8px", borderRadius: "6px", background: "rgba(30, 41, 59, 0.95)", border: "1px solid #f59e0b", color: "#fef3c7", fontSize: "12px" }}
      >
        <strong>Bản vẽ mặt cắt buồng chì &amp; hệ đo bán rã 2D:</strong> Đồng bộ trực tiếp với đồng hồ <code>t = {timeSec.toFixed(1)} s</code> và chu kì <code>T = {ensemble.halfLifeSec} s</code>.
      </div>

      <svg
        viewBox="0 0 660 280"
        role="img"
        aria-label={`Hệ đo bán rã tại t = ${timeSec.toFixed(1)} giây: còn ${snap.remainingSimCount} trên ${ensemble.initialCount} hạt nhân mẹ, hoạt độ ${snap.simActivityBq.toFixed(2)} Bq`}
        style={{ width: "100%", height: "auto", display: "block", background: "#081120", borderRadius: "8px" }}
      >
        <rect x="16" y="254" width="628" height="14" rx="3" fill="#1e293b" />

        <g onClick={() => onSelectPart(isSel("lead-castle") ? null : "lead-castle")} style={{ cursor: "pointer" }}>
          <rect x="44" y="42" width="236" height="212" rx="10" fill={cutaway ? "#1e293b" : "#475569"} stroke={isSel("lead-castle") ? "#38bdf8" : "#94a3b8"} strokeWidth={isSel("lead-castle") ? "3" : "2"} />
          <rect x="44" y="42" width="26" height="212" fill="#475569" />
          <rect x="254" y="42" width="26" height="212" fill="#475569" />
          <text x="162" y="32" textAnchor="middle" fill="#cbd5e1" fontSize="11" fontWeight="700">
            Buồng chì che chắn ({cutaway ? "Mặt cắt mở" : "Đóng kín"})
          </text>
        </g>

        <g onClick={() => onSelectPart(isSel("end-window-gm") ? null : "end-window-gm")} style={{ cursor: "pointer" }}>
          <rect x="126" y="48" width="72" height="72" rx="6" fill="#0f172a" stroke={isSel("end-window-gm") ? "#38bdf8" : "#60a5fa"} strokeWidth="2" />
          <line x1="130" y1="118" x2="194" y2="118" stroke="#f59e0b" strokeWidth="4" />
          {cutaway && <line x1="162" y1="54" x2="162" y2="114" stroke="#ef4444" strokeWidth="2.5" />}
          <text x="162" y="84" textAnchor="middle" fill="#bae6fd" fontSize="9.8" fontWeight="700">Ống GM</text>
        </g>

        <g onClick={() => onSelectPart(isSel("sample-crystal") ? null : "sample-crystal")} style={{ cursor: "pointer" }}>
          <rect x="80" y="234" width="164" height="12" rx="3" fill="#d4a44c" stroke={isSel("sample-crystal") ? "#38bdf8" : "none"} strokeWidth="2" />
          {ensemble.particles.slice(0, maxDots).map((p, idx) => {
            const c = idx % cols;
            const r = Math.floor(idx / cols);
            const cx = 88 + (c / Math.max(1, cols - 1)) * 148;
            const cy = 138 + (r / Math.max(1, rows - 1)) * 88;
            const undecayed = p.decayTimeSec > timeSec;
            return (
              <g
                key={p.index}
                onClick={(ev) => {
                  ev.stopPropagation();
                  onSelectNucleus(p.index);
                }}
              >
                {p.index === safeTracked && <circle cx={cx} cy={cy} r="7.5" fill="none" stroke="#22d3ee" strokeWidth="2" />}
                <circle cx={cx} cy={cy} r="4.2" fill={undecayed ? "#f97316" : "#475569"} />
              </g>
            );
          })}
        </g>

        <g onClick={() => onSelectPart(isSel("bnc-signal-link") ? null : "bnc-signal-link")} style={{ cursor: "pointer" }}>
          <path d="M 162 46 C 162 12, 315 16, 356 146" fill="none" stroke={isSel("bnc-signal-link") ? "#38bdf8" : "#94a3b8"} strokeWidth="5" />
          <text x="275" y="24" textAnchor="middle" fill="#94a3b8" fontSize="10" fontWeight="700">Cáp đồng trục BNC</text>
        </g>

        <g onClick={() => onSelectPart(isSel("digital-scaler") ? null : "digital-scaler")} style={{ cursor: "pointer" }}>
          <rect x="336" y="134" width="292" height="118" rx="8" fill="#0f172a" stroke={isSel("digital-scaler") ? "#38bdf8" : "#334155"} strokeWidth="2" />
          <text x="352" y="156" fill="#94a3b8" fontSize="11" fontWeight="700">DIGITAL SCALER &amp; HOẠT ĐỘ KẾ H(t)</text>
          <text x="352" y="190" fill="#34d399" fontSize="24" fontFamily="monospace" fontWeight="700">H(t) = {snap.simActivityBq.toFixed(2)} Bq</text>
          <text x="352" y="220" fill="#fdba74" fontSize="16" fontFamily="monospace" fontWeight="700">N_mẫu = {snap.remainingSimCount} / {ensemble.initialCount} hạt</text>
          <text x="352" y="241" fill="#7dd3fc" fontSize="11.5">Kì vọng: N(t) = {snap.expectedCount.toFixed(1)} · H(t) = {snap.expectedActivityBq.toFixed(2)} Bq</text>
        </g>

        <g onClick={() => onSelectPart(isSel("nt-ht-recorder") ? null : "nt-ht-recorder")} style={{ cursor: "pointer" }}>
          <rect x="356" y="34" width="272" height="88" rx="8" fill="#04120e" stroke={isSel("nt-ht-recorder") ? "#38bdf8" : "#10b981"} strokeWidth="2" />
          <text x="370" y="53" fill="#6ee7b7" fontSize="10.5" fontWeight="700">BĂNG GHI MŨ 2^(−t/T) · t = {timeSec.toFixed(1)} s</text>
          <path d="M 372 64 Q 445 104 612 112" fill="none" stroke="#4ade80" strokeWidth="2.4" />
        </g>
      </svg>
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
  const chartW = 540, chartH = 236, padL = 62, padR = 20, padT = 22, padB = 38;
  const maxY = chartMode === "N" ? ensemble.initialCount : ensemble.initialActivityBq;
  const toX = (t: number) => padL + ((chartW - padL - padR) * t) / Math.max(0.1, totalDurationSec);
  const toY = (val: number) => padT + (chartH - padT - padB) * (1 - Math.min(1, Math.max(0, val / Math.max(1e-6, maxY))));

  const expectedCurvePoints = useMemo(() => {
    const pts: string[] = [];
    for (let i = 0; i <= 60; i++) {
      const t = (totalDurationSec * i) / 60;
      const snap = evaluateHalfLifeAtTime(ensemble, t);
      pts.push(`${toX(t).toFixed(1)},${toY(chartMode === "N" ? snap.expectedCount : snap.expectedActivityBq).toFixed(1)}`);
    }
    return pts.join(" ");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ensemble, totalDurationSec, chartMode, maxY]);

  const simStepPoints = useMemo(() => {
    const pts: string[] = [];
    for (let i = 0; i <= 64; i++) {
      const t = (timeSec * i) / 64;
      const snap = evaluateHalfLifeAtTime(ensemble, t);
      pts.push(`${toX(t).toFixed(1)},${toY(chartMode === "N" ? snap.remainingSimCount : snap.simActivityBq).toFixed(1)}`);
    }
    return pts.join(" ");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ensemble, timeSec, chartMode, maxY, totalDurationSec]);

  const currentYVal = chartMode === "N" ? currentSnapshot.remainingSimCount : currentSnapshot.simActivityBq;

  return (
    <div style={{ padding: "12px 14px", borderRadius: "10px", background: "#081120", color: "#f8fafc", border: "1px solid #1e293b", minWidth: 0 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "8px", marginBottom: "8px" }}>
        <strong style={{ fontSize: "13px", color: "#e0f2fe" }}>Đồ thị đồng bộ tại t = {timeSec.toFixed(1)} s (T = {halfLifeSec} s):</strong>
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
          const labelVal = chartMode === "N" ? (frac * ensemble.initialCount).toFixed(frac === 1 || frac === 0 ? 0 : 1) : (frac * ensemble.initialActivityBq).toFixed(2);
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
