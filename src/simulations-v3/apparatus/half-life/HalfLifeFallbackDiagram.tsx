"use client";

/**
 * HalfLifeFallbackDiagram — Side-by-side 2D pedagogical schematic (`viewBox="0 0 980 540"`, zero text overlap):
 * - Cutaway Lead Castle & GM apparatus hotspots
 * - (a) Discrete bar chart at `0, T, 2T, 3T, 4T`
 * - (b) Exponential decay curve `N(t) = N₀·2^(−t/T)`
 * - (c) Semi-logarithmic straight line `ln N(t) = ln N₀ − λ·t` with live cursor!
 */

import { useMemo } from "react";
import {
  evaluateHalfLifeAtTime,
  type HalfLifeEnsemble,
} from "../../physics/half-life-engine";

export { HalfLifeScalerPovOverlay, HalfLifeSyncChartCard } from "./HalfLifeScalerPovAndChart";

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

  const maxDots = Math.min(ensemble.particles.length, 100);
  const cols = 10;
  const rows = Math.ceil(maxDots / cols);

  const totalT = ensemble.halfLifeSec * 4;
  const expX = (t: number) => 548 + (Math.min(totalT, Math.max(0, t)) / Math.max(0.1, totalT)) * 168;
  const expY = (n: number) => 120 + (1 - Math.min(1, Math.max(0, n / ensemble.initialCount))) * 312;

  const lnMax = Math.log(ensemble.initialCount);
  const lnMin = lnMax - 4 * Math.LN2;
  const logX = (t: number) => 788 + (Math.min(totalT, Math.max(0, t)) / Math.max(0.1, totalT)) * 162;
  const logY = (lnVal: number) => {
    const norm = (lnVal - lnMin) / Math.max(1e-6, lnMax - lnMin);
    return 120 + (1 - Math.min(1.04, Math.max(-0.04, norm))) * 312;
  };

  const expTheoryPts = useMemo(() => {
    const pts: string[] = [];
    for (let i = 0; i <= 48; i++) {
      const t = (totalT * i) / 48;
      pts.push(`${expX(t).toFixed(1)},${expY(ensemble.initialCount * Math.pow(2, -t / ensemble.halfLifeSec)).toFixed(1)}`);
    }
    return pts.join(" ");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ensemble.initialCount, ensemble.halfLifeSec, totalT]);

  const { expSimPts, logSimPts } = useMemo(() => {
    const ePts: string[] = [];
    const lPts: string[] = [];
    const steps = 48;
    for (let i = 0; i <= steps; i++) {
      const t = (timeSec * i) / steps;
      const s = evaluateHalfLifeAtTime(ensemble, t);
      ePts.push(`${expX(t).toFixed(1)},${expY(s.remainingSimCount).toFixed(1)}`);
      const safeCount = Math.max(ensemble.initialCount / 18, s.remainingSimCount);
      lPts.push(`${logX(t).toFixed(1)},${logY(Math.log(safeCount)).toFixed(1)}`);
    }
    return { expSimPts: ePts.join(" "), logSimPts: lPts.join(" ") };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ensemble, timeSec, totalT]);

  const currentSafeLn = Math.log(Math.max(ensemble.initialCount / 18, snap.remainingSimCount));

  return (
    <div data-testid="half-life-webgl-fallback" style={{ color: "#f8fafc" }}>
      <svg
        viewBox="0 0 980 540"
        role="img"
        aria-label={`Sơ đồ định luật phóng xạ tại t = ${timeSec.toFixed(1)} giây: (a) cột mốc 0 đến 4T, (b) hàm mũ N(t), (c) đường thẳng bán lôgarit ln N(t)`}
        style={{ width: "100%", height: "auto", display: "block", background: "#070f1e", borderRadius: "8px" }}
      >
        <rect x="16" y="12" width="948" height="36" rx="7" fill="#0f172a" stroke="#1e293b" />
        <text x="28" y="35" fill="#e0f2fe" fontSize="11.4" fontWeight="800">
          ĐỊNH LUẬT PHÂN RÃ PHÓNG XẠ: CỘT k·T, HÀM MŨ N(t) &amp; BÁN LÔGARIT ln N(t)
        </text>
        <text x="952" y="35" textAnchor="end" fill="#fde047" fontSize="11" fontFamily="monospace" fontWeight="700">
          t={timeSec.toFixed(1)}s ({snap.elapsedHalfLives.toFixed(2)}T) · H={snap.simActivityBq.toFixed(2)} Bq
        </text>

        {/* LEFT COLUMN: LEAD CASTLE, GM & SCALER HOTSPOTS */}
        <rect x="16" y="56" width="250" height="470" rx="10" fill="#0b1528" stroke="#1e3a5f" />
        <text x="141" y="78" textAnchor="middle" fill="#bae6fd" fontSize="11.5" fontWeight="800">HỆ THÁP CHÌ &amp; SCALER</text>

        <g onClick={() => onSelectPart(isSel("lead-castle") ? null : "lead-castle")} style={{ cursor: "pointer" }}>
          <rect x="32" y="92" width="218" height="226" rx="8" fill={cutaway ? "#132038" : "#475569"} stroke={isSel("lead-castle") ? "#22d3ee" : "#94a3b8"} strokeWidth="2" />
          <rect x="32" y="92" width="20" height="226" fill="#475569" />
          <rect x="230" y="92" width="20" height="226" fill="#475569" />
        </g>

        <g onClick={() => onSelectPart(isSel("end-window-gm") ? null : "end-window-gm")} style={{ cursor: "pointer" }}>
          <rect x="104" y="98" width="74" height="64" rx="6" fill="#0f172a" stroke={isSel("end-window-gm") ? "#22d3ee" : "#38bdf8"} strokeWidth="2" />
          <line x1="108" y1="160" x2="174" y2="160" stroke="#f59e0b" strokeWidth="4" />
          {cutaway && <line x1="141" y1="104" x2="141" y2="156" stroke="#f97316" strokeWidth="2.5" />}
          <text x="141" y="132" textAnchor="middle" fill="#bae6fd" fontSize="10" fontWeight="700">Ống GM</text>
        </g>

        <g onClick={() => onSelectPart(isSel("sample-crystal") ? null : "sample-crystal")} style={{ cursor: "pointer" }}>
          <rect x="64" y="298" width="154" height="10" rx="3" fill="#d4a44c" />
          {ensemble.particles.slice(0, maxDots).map((p, idx) => {
            const c = idx % cols;
            const r = Math.floor(idx / cols);
            const cx = 72 + (c / (cols - 1)) * 138;
            const cy = 180 + (r / Math.max(1, rows - 1)) * 106;
            const undecayed = p.decayTimeSec > timeSec;
            return (
              <g
                key={p.index}
                onClick={(ev) => {
                  ev.stopPropagation();
                  onSelectNucleus(p.index);
                }}
              >
                {p.index === safeTracked && <circle cx={cx} cy={cy} r="6.5" fill="none" stroke="#22d3ee" strokeWidth="1.8" />}
                <circle cx={cx} cy={cy} r="3.6" fill={undecayed ? "#f97316" : "#475569"} />
              </g>
            );
          })}
        </g>

        <g onClick={() => onSelectPart(isSel("bnc-signal-link") ? null : "bnc-signal-link")} style={{ cursor: "pointer" }}>
          <path d="M 141 96 C 141 82, 256 82, 256 350 L 246 350" fill="none" stroke={isSel("bnc-signal-link") ? "#22d3ee" : "#64748b"} strokeWidth="3.5" />
        </g>

        <g onClick={() => onSelectPart(isSel("digital-scaler") ? null : "digital-scaler")} style={{ cursor: "pointer" }}>
          <rect x="30" y="330" width="222" height="96" rx="8" fill="#091322" stroke={isSel("digital-scaler") ? "#22d3ee" : "#38bdf8"} strokeWidth="1.8" />
          <text x="42" y="350" fill="#94a3b8" fontSize="10" fontWeight="700">SCALER N(t) &amp; H(t)</text>
          <text x="42" y="378" fill="#34d399" fontSize="19" fontFamily="monospace" fontWeight="800">H = {snap.simActivityBq.toFixed(2)} Bq</text>
          <text x="42" y="402" fill="#fdba74" fontSize="13.5" fontFamily="monospace" fontWeight="700">N = {snap.remainingSimCount}/{ensemble.initialCount} hạt</text>
          <text x="42" y="418" fill="#7dd3fc" fontSize="10">ΔN đã phân rã: {snap.decayedSimCount} hạt</text>
        </g>

        <g onClick={() => onSelectPart(isSel("nt-ht-recorder") ? null : "nt-ht-recorder")} style={{ cursor: "pointer" }}>
          <rect x="30" y="436" width="222" height="76" rx="8" fill="#04130e" stroke={isSel("nt-ht-recorder") ? "#22d3ee" : "#10b981"} strokeWidth="1.8" />
          <text x="42" y="456" fill="#6ee7b7" fontSize="10" fontWeight="800">BĂNG GHI MŨ · T = {ensemble.halfLifeSec} s</text>
          <text x="42" y="476" fill="#e2e8f0" fontSize="10.5">λ = ln 2 / T = {ensemble.lambdaPerSec.toFixed(3)} s⁻¹</text>
          <text x="42" y="496" fill="#fde047" fontSize="10.5">H₀ = λN₀ = {ensemble.initialActivityBq.toFixed(2)} Bq</text>
        </g>

        {/* PANEL (a): DISCRETE BAR CHART AT 0, T, 2T, 3T, 4T */}
        <rect x="278" y="56" width="218" height="470" rx="10" fill="#0b1528" stroke="#1e3a5f" />
        <text x="387" y="78" textAnchor="middle" fill="#fde047" fontSize="11.5" fontWeight="800">(a) BIỂU ĐỒ CỘT TẠI k·T</text>
        <text x="387" y="95" textAnchor="middle" fill="#94a3b8" fontSize="10">Tỉ phần hạt mẹ N (cam) &amp; con ΔN (xám)</text>

        <line x1="298" y1="432" x2="482" y2="432" stroke="#64748b" strokeWidth="1.5" />
        {[0, 1, 2, 3, 4].map((k) => {
          const frac = Math.pow(2, -k);
          const bx = 306 + k * 35;
          const bw = 24;
          const fullH = 296;
          const remH = fullH * frac;
          const decH = fullH - remH;
          const reached = timeSec + 1e-6 >= k * ensemble.halfLifeSec;
          const fracLabel = k === 0 ? "N₀" : `N₀/${Math.pow(2, k)}`;
          const pctLabel = k === 0 ? "100%" : k === 1 ? "50%" : k === 2 ? "25%" : k === 3 ? "12,5%" : "6,3%";
          return (
            <g key={k} opacity={reached ? 1 : 0.62}>
              {decH > 1 && <rect x={bx} y={432 - fullH} width={bw} height={decH} rx="2" fill="#1e293b" stroke="#475569" strokeDasharray="2 2" />}
              <rect x={bx} y={432 - remH} width={bw} height={remH} rx="2" fill="#f97316" stroke={reached ? "#fde047" : "none"} strokeWidth="1.2" />
              <text x={bx + bw / 2} y={432 - remH - 6} textAnchor="middle" fill="#fdba74" fontSize="9" fontWeight="800">{fracLabel}</text>
              <text x={bx + bw / 2} y="450" textAnchor="middle" fill="#f8fafc" fontSize="10" fontWeight="700">{k === 0 ? "0" : k === 1 ? "T" : `${k}T`}</text>
              <text x={bx + bw / 2} y="466" textAnchor="middle" fill="#94a3b8" fontSize="8.8">{pctLabel}</text>
            </g>
          );
        })}
        <text x="387" y="496" textAnchor="middle" fill="#cbd5e1" fontSize="10.2" fontWeight="700">Sau k chu kì: N = N₀ / 2ᵏ</text>
        <text x="387" y="513" textAnchor="middle" fill="#94a3b8" fontSize="9.5">Số hạt đã phân rã: ΔN = N₀(1 − 2⁻ᵏ)</text>

        {/* PANEL (b): EXPONENTIAL DECAY CURVE N(t) = N₀·2^(−t/T) */}
        <rect x="508" y="56" width="222" height="470" rx="10" fill="#0b1528" stroke="#1e3a5f" />
        <text x="619" y="78" textAnchor="middle" fill="#38bdf8" fontSize="11.5" fontWeight="800">(b) ĐƯỜNG CONG MŨ N(t)</text>
        <text x="619" y="95" textAnchor="middle" fill="#94a3b8" fontSize="10">N(t) = N₀ · 2^(−t/T) = N₀ · e^(−λt)</text>

        {[1, 0.5, 0.25, 0.125, 0].map((f) => {
          const y = expY(f * ensemble.initialCount);
          const lbl = f === 1 ? "N₀" : f === 0.5 ? "N₀/2" : f === 0.25 ? "N₀/4" : f === 0.125 ? "N₀/8" : "0";
          return (
            <g key={f}>
              <line x1="548" y1={y} x2="716" y2={y} stroke="#1e293b" strokeDasharray={f === 0 ? undefined : "3 3"} />
              <text x="543" y={y + 3.5} textAnchor="end" fill="#94a3b8" fontSize="9.2">{lbl}</text>
            </g>
          );
        })}
        {[0, 1, 2, 3, 4].map((k) => {
          const x = expX(k * ensemble.halfLifeSec);
          const y = expY(ensemble.initialCount * Math.pow(2, -k));
          return (
            <g key={k}>
              {k > 0 && <line x1={x} y1={y} x2={x} y2="432" stroke="#f59e0b" strokeOpacity="0.45" strokeDasharray="3 3" />}
              <text x={x} y="450" textAnchor="middle" fill="#fde68a" fontSize="9.8" fontWeight="700">{k === 0 ? "0" : k === 1 ? "T" : `${k}T`}</text>
            </g>
          );
        })}
        <path d="M 548 116 V 432 H 716" fill="none" stroke="#64748b" strokeWidth="1.4" />
        <polyline points={expTheoryPts} fill="none" stroke="#38bdf8" strokeWidth="2.2" strokeDasharray="5 3" />
        <polyline points={expSimPts} fill="none" stroke="#4ade80" strokeWidth="2.5" />
        <line x1={expX(timeSec)} y1="120" x2={expX(timeSec)} y2="432" stroke="#fde047" strokeWidth="1.4" />
        <circle cx={expX(timeSec)} cy={expY(snap.remainingSimCount)} r="4.8" fill="#4ade80" stroke="#ffffff" strokeWidth="1.3" />
        <text x="619" y="496" textAnchor="middle" fill="#bae6fd" fontSize="10.2" fontWeight="700">
          N_mẫu(t) = {snap.remainingSimCount} · Lý thuyết {snap.expectedCount.toFixed(1)}
        </text>
        <text x="619" y="513" textAnchor="middle" fill="#94a3b8" fontSize="9.5">Đường đứt: Lý thuyết · Đường liền: Mẫu 3D</text>

        {/* PANEL (c): SEMI-LOG STRAIGHT LINE ln N(t) = ln N₀ - λt */}
        <rect x="742" y="56" width="222" height="470" rx="10" fill="#0b1528" stroke="#1e3a5f" />
        <text x="853" y="78" textAnchor="middle" fill="#4ade80" fontSize="11.5" fontWeight="800">(c) ĐỒ THỊ BÁN LÔGARIT ln N</text>
        <text x="853" y="95" textAnchor="middle" fill="#94a3b8" fontSize="10">ln N(t) = ln N₀ − λ · t (đường thẳng)</text>

        {[0, 1, 2, 3, 4].map((k) => {
          const val = lnMax - k * Math.LN2;
          const y = logY(val);
          const x = logX(k * ensemble.halfLifeSec);
          return (
            <g key={k}>
              <line x1="788" y1={y} x2="950" y2={y} stroke="#1e293b" strokeDasharray={k === 4 ? undefined : "3 3"} />
              <text x="783" y={y + 3.5} textAnchor="end" fill="#94a3b8" fontSize="9.2" fontFamily="monospace">{val.toFixed(1)}</text>
              <text x={x} y="450" textAnchor="middle" fill="#fde68a" fontSize="9.8" fontWeight="700">{k === 0 ? "0" : k === 1 ? "T" : `${k}T`}</text>
            </g>
          );
        })}
        <path d="M 788 116 V 432 H 950" fill="none" stroke="#64748b" strokeWidth="1.4" />
        <line x1={logX(0)} y1={logY(lnMax)} x2={logX(totalT)} y2={logY(lnMin)} stroke="#38bdf8" strokeWidth="2.2" strokeDasharray="5 3" />
        <polyline points={logSimPts} fill="none" stroke="#4ade80" strokeWidth="2.4" />
        <polyline points={`${logX(ensemble.halfLifeSec)},${logY(lnMax - Math.LN2)} ${logX(2 * ensemble.halfLifeSec)},${logY(lnMax - Math.LN2)} ${logX(2 * ensemble.halfLifeSec)},${logY(lnMax - 2 * Math.LN2)}`} fill="none" stroke="#fbbf24" strokeWidth="1.3" />
        <text x={logX(2.15 * ensemble.halfLifeSec)} y={logY(lnMax - 1.35 * Math.LN2)} fill="#fde047" fontSize="9.2" fontWeight="700">−λ</text>
        <line x1={logX(timeSec)} y1="120" x2={logX(timeSec)} y2="432" stroke="#fde047" strokeWidth="1.4" />
        <circle cx={logX(timeSec)} cy={logY(currentSafeLn)} r="4.8" fill="#fb7185" stroke="#ffffff" strokeWidth="1.3" />
        <text x="853" y="496" textAnchor="middle" fill="#6ee7b7" fontSize="10.2" fontWeight="700">
          Hệ số góc = −λ = −{ensemble.lambdaPerSec.toFixed(3)} s⁻¹
        </text>
        <text x="853" y="513" textAnchor="middle" fill="#94a3b8" fontSize="9.5">
          ln N(t) hiện tại ≈ {Math.log(Math.max(1, snap.expectedCount)).toFixed(2)}
        </text>
      </svg>
    </div>
  );
}
