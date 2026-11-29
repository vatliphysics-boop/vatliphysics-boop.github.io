"use client";

import type {
  HalfActivityAnalysis,
  LnRegressionResult,
  ScalerMeasurementRow,
} from "../../physics/ba137m-scaler-engine";

export interface ScalerDecayPlotsProps {
  readonly rows: readonly ScalerMeasurementRow[];
  readonly halfAnalysis: HalfActivityAnalysis | null;
  readonly lnRegression: LnRegressionResult | null;
  readonly isSgkMode: boolean;
}

export function ScalerDecayPlots({
  rows,
  halfAnalysis,
  lnRegression,
  isSgkMode,
}: ScalerDecayPlotsProps) {
  const w = 430;
  const h = 215;
  const padL = 44;
  const padR = 16;
  const padT = 20;
  const padB = 32;
  const plotW = w - padL - padR;
  const plotH = h - padT - padB;

  const maxT = 360;
  const maxH = Math.max(165, ...(rows.map((r) => r.displayedActivityBq + r.sigmaActivityBq)));
  const xOfT = (t: number) => padL + (Math.min(maxT, Math.max(0, t)) / maxT) * plotW;
  const yOfH = (val: number) => padT + plotH - (Math.max(0, val) / maxH) * plotH;

  const hPoly = rows
    .map((r) => `${xOfT(r.t).toFixed(1)},${yOfH(r.displayedActivityBq).toFixed(1)}`)
    .join(" ");

  const halfH = rows.length > 0 ? rows[0].displayedActivityBq / 2 : 75.5;
  const halfY = yOfH(halfH);

  // Linearized ln H(t) plot bounds
  const minLn = 1.6;
  const maxLn = Math.max(5.3, ...(rows.map((r) => r.lnDisplayedH + 0.2)));
  const yOfLn = (val: number) =>
    padT + plotH - ((Math.max(minLn, Math.min(maxLn, val)) - minLn) / (maxLn - minLn)) * plotH;

  return (
    <div
      style={{
        display: "grid",
        gridTemplateColumns: "repeat(auto-fit, minmax(310px, 1fr))",
        gap: "12px",
      }}
    >
      {/* Left Plot: H(t) vs t with H0/2 tie-line & 30-60 s bracket */}
      <div
        style={{
          background: "#09111f",
          border: "1px solid #1e293b",
          borderRadius: "10px",
          padding: "10px 12px",
        }}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            fontSize: "12px",
            marginBottom: "6px",
            gap: "6px",
            flexWrap: "wrap",
          }}
        >
          <strong style={{ color: "#38bdf8" }}>
            Đồ thị phân rã H(t) theo t · Gióng ngang H₀/2 = {halfH.toFixed(1)} Bq
          </strong>
          {halfAnalysis && (
            <span style={{ color: "#4ade80", fontFamily: "monospace", fontWeight: 700 }}>
              T ≈ {halfAnalysis.linearHalfLifeSec.toFixed(1)} s [{halfAnalysis.bracketFromSec}–
              {halfAnalysis.bracketToSec} s]
            </span>
          )}
        </div>

        <svg
          viewBox={`0 0 ${w} ${h}`}
          style={{ width: "100%", height: "auto", display: "block", background: "#050b16", borderRadius: "6px" }}
          role="img"
          aria-label="Đồ thị độ phóng xạ H(t) theo thời gian t"
        >
          {/* Grid */}
          {[0, 60, 120, 180, 240, 300, 360].map((tickT) => (
            <g key={tickT}>
              <line
                x1={xOfT(tickT)}
                y1={padT}
                x2={xOfT(tickT)}
                y2={padT + plotH}
                stroke="#1e293b"
              />
              <text
                x={xOfT(tickT)}
                y={h - 8}
                textAnchor="middle"
                fill="#94a3b8"
                fontSize="9.5"
              >
                {tickT}s
              </text>
            </g>
          ))}

          <line x1={padL} y1={padT + plotH} x2={padL + plotW} y2={padT + plotH} stroke="#475569" />
          <line x1={padL} y1={padT} x2={padL} y2={padT + plotH} stroke="#475569" />

          {/* Horizontal tie-line H0 / 2 */}
          <line
            x1={padL}
            y1={halfY}
            x2={padL + plotW}
            y2={halfY}
            stroke="#fbbf24"
            strokeWidth="1.3"
            strokeDasharray="5 3"
          />
          <text x={padL + plotW - 4} y={halfY - 5} textAnchor="end" fill="#fbbf24" fontSize="9.5">
            H₀/2 = {halfH.toFixed(1)} Bq
          </text>

          {/* Highlighted [30s, 60s] or dynamic bracket */}
          {halfAnalysis && (
            <g>
              <rect
                x={xOfT(halfAnalysis.bracketFromSec)}
                y={padT}
                width={xOfT(halfAnalysis.bracketToSec) - xOfT(halfAnalysis.bracketFromSec)}
                height={plotH}
                fill="rgba(74, 222, 128, 0.08)"
              />
              <line
                x1={xOfT(halfAnalysis.linearHalfLifeSec)}
                y1={halfY}
                x2={xOfT(halfAnalysis.linearHalfLifeSec)}
                y2={padT + plotH}
                stroke="#4ade80"
                strokeWidth="1.5"
                strokeDasharray="3 2"
              />
            </g>
          )}

          {/* Curve & Poisson +/-sqrt(N)/dt error bars */}
          {rows.length > 1 && (
            <polyline fill="none" stroke="#38bdf8" strokeWidth="2" points={hPoly} />
          )}
          {rows.map((r) => {
            const cx = xOfT(r.t);
            const cy = yOfH(r.displayedActivityBq);
            const yTop = yOfH(r.displayedActivityBq + r.sigmaActivityBq);
            const yBot = yOfH(Math.max(0, r.displayedActivityBq - r.sigmaActivityBq));
            return (
              <g key={r.t}>
                <line x1={cx} y1={yTop} x2={cx} y2={yBot} stroke="#93c5fd" strokeWidth="1.2" />
                <circle cx={cx} cy={cy} r="3.6" fill="#38bdf8" stroke="#0f172a" />
              </g>
            );
          })}
        </svg>

        <div style={{ fontSize: "11.5px", color: "#94a3b8", marginTop: "6px" }}>
          {halfAnalysis
            ? isSgkMode
              ? `Khoảng kẹp Bảng 25.1: 30 s (85 Bq) → 60 s (55 Bq) ⇒ T ≈ ${halfAnalysis.linearHalfLifeSec.toFixed(1)} s (đạt chuẩn 38–46 s SGK).`
              : `Gióng ngang H₀/2 = ${halfAnalysis.halfActivityBq.toFixed(1)} Bq ⇒ T ≈ ${halfAnalysis.linearHalfLifeSec.toFixed(1)} s.`
            : "Bấm «Đo mốc tiếp theo» hoặc «Thu thập đủ 8 mốc» để xác định khoảng kẹp H₀/2."}
        </div>
      </div>

      {/* Right Plot: Linearized ln H(t) vs t */}
      <div
        style={{
          background: "#09111f",
          border: "1px solid #1e293b",
          borderRadius: "10px",
          padding: "10px 12px",
        }}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            fontSize: "12px",
            marginBottom: "6px",
            gap: "6px",
            flexWrap: "wrap",
          }}
        >
          <strong style={{ color: "#4ade80" }}>
            Tuyến tính hóa ln H(t) = ln H₀ − λ·t
          </strong>
          {lnRegression && (
            <span style={{ color: "#fde047", fontFamily: "monospace" }}>
              −λ = {lnRegression.slopePerSec.toFixed(4)} s⁻¹ · R² = {lnRegression.rSquared.toFixed(3)}
            </span>
          )}
        </div>

        <svg
          viewBox={`0 0 ${w} ${h}`}
          style={{ width: "100%", height: "auto", display: "block", background: "#050b16", borderRadius: "6px" }}
          role="img"
          aria-label="Đồ thị tuyến tính hóa ln H(t) theo thời gian t"
        >
          {[0, 120, 240, 360].map((tickT) => (
            <g key={tickT}>
              <line
                x1={xOfT(tickT)}
                y1={padT}
                x2={xOfT(tickT)}
                y2={padT + plotH}
                stroke="#1e293b"
              />
              <text
                x={xOfT(tickT)}
                y={h - 8}
                textAnchor="middle"
                fill="#94a3b8"
                fontSize="9.5"
              >
                {tickT}s
              </text>
            </g>
          ))}
          <line x1={padL} y1={padT + plotH} x2={padL + plotW} y2={padT + plotH} stroke="#475569" />
          <line x1={padL} y1={padT} x2={padL} y2={padT + plotH} stroke="#475569" />

          {lnRegression && (
            <line
              x1={xOfT(0)}
              y1={yOfLn(lnRegression.interceptLnH)}
              x2={xOfT(360)}
              y2={yOfLn(lnRegression.interceptLnH + lnRegression.slopePerSec * 360)}
              stroke="#fbbf24"
              strokeWidth="1.6"
              strokeDasharray="5 3"
            />
          )}

          {rows.map((r) => (
            <circle
              key={r.t}
              cx={xOfT(r.t)}
              cy={yOfLn(r.lnDisplayedH)}
              r="3.8"
              fill="#4ade80"
              stroke="#052e16"
            />
          ))}
        </svg>

        <div style={{ fontSize: "11.5px", color: "#94a3b8", marginTop: "6px" }}>
          {lnRegression
            ? `Hệ số góc k = −λ = ${lnRegression.slopePerSec.toFixed(4)} s⁻¹ ⇒ T_hồi_quy = ln 2 / λ ≈ ${lnRegression.fittedHalfLifeSec.toFixed(1)} s.`
            : "Cần ít nhất 2 mốc thời gian để khớp đường thẳng hồi quy tuyến tính ln H(t)."}
        </div>
      </div>
    </div>
  );
}
