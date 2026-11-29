"use client";

import type {
  Ba137mScalerStateData,
  HalfActivityAnalysis,
  LnRegressionResult,
} from "../../physics/ba137m-scaler-engine";

export interface Ba137mDiagramPlotsColumnProps {
  readonly data: Ba137mScalerStateData;
  readonly halfAnalysis: HalfActivityAnalysis | null;
  readonly lnReg: LnRegressionResult | null;
}

export function Ba137mDiagramPlotsColumn({
  data,
  halfAnalysis,
  lnReg,
}: Ba137mDiagramPlotsColumnProps) {
  const px0 = 524;
  const pw = 420;
  const maxT = 360;
  const xOfT = (t: number) => px0 + (Math.min(maxT, Math.max(0, t)) / maxT) * pw;

  // Plot 1: H(t) exponential decay (y = 92..250)
  const hy0 = 92;
  const hh = 158;
  const maxH = Math.max(
    168,
    ...data.rows.map((r) => r.displayedActivityBq + r.sigmaActivityBq + 8),
  );
  const yOfH = (val: number) => hy0 + hh - (Math.min(maxH, Math.max(0, val)) / maxH) * hh;
  const halfH = data.rows.length > 0 ? data.rows[0].displayedActivityBq / 2 : 75.5;
  const halfY = yOfH(halfH);
  const hPolyline = data.rows
    .map((r) => `${xOfT(r.t).toFixed(1)},${yOfH(r.displayedActivityBq).toFixed(1)}`)
    .join(" ");

  // Plot 2: Linearized ln H(t) regression (y = 346..504)
  const ly0 = 346;
  const lh = 158;
  const minLn = 1.6;
  const maxLn = Math.max(5.35, ...data.rows.map((r) => r.lnDisplayedH + 0.25));
  const yOfLn = (val: number) =>
    ly0 + lh - ((Math.min(maxLn, Math.max(minLn, val)) - minLn) / (maxLn - minLn)) * lh;

  return (
    <g>
      {/* Top Plot: Exponential H(t) with H0/2 = 75.5 Bq -> T ≈ 39.5 s drop-line */}
      <rect x="474" y="54" width="490" height="240" rx="10" fill="#091322" stroke="#1e293b" />
      <text x="488" y="76" fill="#38bdf8" fontSize="11.5" fontWeight="700">
        ĐỒ THỊ MŨ H(t) = H₀·2^(−t/T) &amp; ĐƯỜNG GIÓNG H₀/2 = {halfH.toFixed(1)} Bq
      </text>
      {halfAnalysis && (
        <text x="950" y="76" textAnchor="end" fill="#4ade80" fontSize="11" fontFamily="monospace" fontWeight="700">
          T ≈ {halfAnalysis.linearHalfLifeSec.toFixed(1)} s [{halfAnalysis.bracketFromSec}–{halfAnalysis.bracketToSec} s]
        </text>
      )}

      <rect x={px0} y={hy0} width={pw} height={hh} rx="4" fill="#050b16" stroke="#334155" />
      {[0, 60, 120, 180, 240, 300, 360].map((tickT) => (
        <g key={tickT}>
          <line x1={xOfT(tickT)} y1={hy0} x2={xOfT(tickT)} y2={hy0 + hh} stroke="#1e293b" />
          <text x={xOfT(tickT)} y="266" textAnchor="middle" fill="#94a3b8" fontSize="9.5" fontFamily="monospace">
            {tickT}s
          </text>
        </g>
      ))}
      {[0, 50, 100, 150].map((tickH) => (
        <g key={tickH}>
          <line x1={px0} y1={yOfH(tickH)} x2={px0 + pw} y2={yOfH(tickH)} stroke="#1e293b" />
          <text x={px0 - 6} y={yOfH(tickH) + 3} textAnchor="end" fill="#94a3b8" fontSize="9" fontFamily="monospace">
            {tickH}
          </text>
        </g>
      ))}

      <line x1={px0} y1={halfY} x2={px0 + pw} y2={halfY} stroke="#fbbf24" strokeWidth="1.4" strokeDasharray="5 3" />
      <text x={px0 + pw - 6} y={halfY - 5} textAnchor="end" fill="#fbbf24" fontSize="9.5" fontWeight="700">
        H₀/2 = {halfH.toFixed(1)} Bq
      </text>

      {halfAnalysis && (
        <g>
          <rect
            x={xOfT(halfAnalysis.bracketFromSec)}
            y={hy0}
            width={xOfT(halfAnalysis.bracketToSec) - xOfT(halfAnalysis.bracketFromSec)}
            height={hh}
            fill="rgba(74, 222, 128, 0.1)"
          />
          <line
            x1={xOfT(halfAnalysis.linearHalfLifeSec)}
            y1={halfY}
            x2={xOfT(halfAnalysis.linearHalfLifeSec)}
            y2={hy0 + hh}
            stroke="#4ade80"
            strokeWidth="1.8"
            strokeDasharray="4 2"
          />
          <circle cx={xOfT(halfAnalysis.linearHalfLifeSec)} cy={halfY} r="4.2" fill="#fbbf24" stroke="#0f172a" />
          <text
            x={xOfT(halfAnalysis.linearHalfLifeSec) + 7}
            y={hy0 + hh - 8}
            fill="#86efac"
            fontSize="10"
            fontFamily="monospace"
            fontWeight="700"
          >
            T ≈ {halfAnalysis.linearHalfLifeSec.toFixed(1)} s
          </text>
        </g>
      )}

      {data.rows.length > 1 && (
        <polyline fill="none" stroke="#38bdf8" strokeWidth="2.2" points={hPolyline} />
      )}
      {data.rows.map((r) => {
        const cx = xOfT(r.t);
        const cy = yOfH(r.displayedActivityBq);
        const yTop = yOfH(r.displayedActivityBq + r.sigmaActivityBq);
        const yBot = yOfH(Math.max(0, r.displayedActivityBq - r.sigmaActivityBq));
        return (
          <g key={r.t}>
            <line x1={cx} y1={yTop} x2={cx} y2={yBot} stroke="#93c5fd" strokeWidth="1.4" />
            <line x1={cx - 3} y1={yTop} x2={cx + 3} y2={yTop} stroke="#93c5fd" strokeWidth="1.2" />
            <line x1={cx - 3} y1={yBot} x2={cx + 3} y2={yBot} stroke="#93c5fd" strokeWidth="1.2" />
            <circle cx={cx} cy={cy} r="3.8" fill="#38bdf8" stroke="#0f172a" strokeWidth="1.2" />
          </g>
        );
      })}
      <text x="734" y="284" textAnchor="middle" fill="#cbd5e1" fontSize="9.5">
        Trục hoành: t (s) · Trục tung: Độ phóng xạ H(t) ± σ_H (Bq)
      </text>

      {/* Bottom Plot: Linearized ln H(t) Regression with Error Bars */}
      <rect x="474" y="306" width="490" height="242" rx="10" fill="#091322" stroke="#1e293b" />
      <text x="488" y="328" fill="#4ade80" fontSize="11.5" fontWeight="700">
        HỒI QUY TUYẾN TÍNH ln H(t) = ln H₀ − λ·t (KÈM SAI SỐ ±σ_H/H)
      </text>
      {lnReg && (
        <text x="950" y="328" textAnchor="end" fill="#fde047" fontSize="10.5" fontFamily="monospace" fontWeight="700">
          −λ = {lnReg.slopePerSec.toFixed(4)} s⁻¹ · R² = {lnReg.rSquared.toFixed(3)}
        </text>
      )}

      <rect x={px0} y={ly0} width={pw} height={lh} rx="4" fill="#050b16" stroke="#334155" />
      {[0, 90, 180, 270, 360].map((tickT) => (
        <g key={tickT}>
          <line x1={xOfT(tickT)} y1={ly0} x2={xOfT(tickT)} y2={ly0 + lh} stroke="#1e293b" />
          <text x={xOfT(tickT)} y="520" textAnchor="middle" fill="#94a3b8" fontSize="9.5" fontFamily="monospace">
            {tickT}s
          </text>
        </g>
      ))}
      {[2, 3, 4, 5].map((tickLn) => (
        <g key={tickLn}>
          <line x1={px0} y1={yOfLn(tickLn)} x2={px0 + pw} y2={yOfLn(tickLn)} stroke="#1e293b" />
          <text x={px0 - 6} y={yOfLn(tickLn) + 3} textAnchor="end" fill="#94a3b8" fontSize="9" fontFamily="monospace">
            {tickLn}.0
          </text>
        </g>
      ))}

      {lnReg && (
        <line
          x1={xOfT(0)}
          y1={yOfLn(lnReg.interceptLnH)}
          x2={xOfT(360)}
          y2={yOfLn(lnReg.interceptLnH + lnReg.slopePerSec * 360)}
          stroke="#fbbf24"
          strokeWidth="1.8"
          strokeDasharray="6 3"
        />
      )}

      {data.rows.map((r) => {
        const cx = xOfT(r.t);
        const cy = yOfLn(r.lnDisplayedH);
        const sigmaLn = r.sigmaActivityBq / Math.max(0.5, r.displayedActivityBq);
        const yTop = yOfLn(r.lnDisplayedH + sigmaLn);
        const yBot = yOfLn(r.lnDisplayedH - sigmaLn);
        return (
          <g key={r.t}>
            <line x1={cx} y1={yTop} x2={cx} y2={yBot} stroke="#86efac" strokeWidth="1.5" />
            <line x1={cx - 3.5} y1={yTop} x2={cx + 3.5} y2={yTop} stroke="#86efac" strokeWidth="1.2" />
            <line x1={cx - 3.5} y1={yBot} x2={cx + 3.5} y2={yBot} stroke="#86efac" strokeWidth="1.2" />
            <circle cx={cx} cy={cy} r="3.8" fill="#4ade80" stroke="#052e16" strokeWidth="1.2" />
          </g>
        );
      })}

      <text x="734" y="538" textAnchor="middle" fill="#cbd5e1" fontSize="9.5">
        {lnReg
          ? `Từ độ dốc k = −λ ⇒ T_hồi_quy = ln 2 / λ ≈ ${lnReg.fittedHalfLifeSec.toFixed(1)} s`
          : "Thu thập ≥ 2 mốc thời gian để khớp đường thẳng hồi quy bình phương tối thiểu ln H(t)"}
      </text>
    </g>
  );
}
