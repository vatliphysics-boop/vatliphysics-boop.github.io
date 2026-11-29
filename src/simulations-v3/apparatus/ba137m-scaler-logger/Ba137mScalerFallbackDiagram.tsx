"use client";

import {
  analyzeHalfActivityFromRows,
  computeLnActivityRegression,
  SCALER_TIMESTAMPS_SEC,
  type Ba137mScalerStateData,
} from "../../physics/ba137m-scaler-engine";
import { Ba137mDiagramPlotsColumn } from "./Ba137mDiagramPlotsColumn";

export interface Ba137mScalerFallbackDiagramProps {
  readonly data: Ba137mScalerStateData;
  readonly cutaway: boolean;
  readonly selectedPartId: string | null;
  readonly onSelectPart: (partId: string | null) => void;
}

export function Ba137mScalerFallbackDiagram({
  data,
  cutaway,
  selectedPartId,
  onSelectPart,
}: Ba137mScalerFallbackDiagramProps) {
  const strokeFor = (id: string, fallback: string) =>
    selectedPartId === id ? "#38bdf8" : fallback;

  const series = data.rows.map((r) => ({ t: r.t, h: r.displayedActivityBq }));
  const halfAnalysis = analyzeHalfActivityFromRows(series);
  const lnReg = computeLnActivityRegression(series);

  const latestRow = data.rows[data.rows.length - 1];
  const latestGross = latestRow ? latestRow.grossCounts : 1530;
  const latestSigmaN = latestRow ? latestRow.poissonSigmaCounts : 39.1;
  const latestNet = Math.max(0, latestGross - data.backgroundCounts);
  const latestDispBq = latestRow ? latestRow.displayedActivityBq : data.currentNetBq;
  const sevenSegStr = String(
    data.subtractBackground ? latestNet : latestGross,
  ).padStart(5, "0");

  const rowByT = new Map(data.rows.map((r) => [r.t, r]));

  return (
    <svg
      viewBox="0 0 980 560"
      style={{
        width: "100%",
        height: "auto",
        display: "block",
        background: "#07101d",
        borderRadius: "8px",
        border: "1px solid #1e293b",
      }}
      role="img"
      aria-label="Sơ đồ bộ sinh đồng vị Ba-137m, máy đếm xung LED 7 thanh, khử phông Bảng 25.1 và đồ thị H(t), ln H(t)"
    >
      {/* Top Header Strip */}
      <rect x="16" y="10" width="948" height="36" rx="8" fill="#0f172a" stroke="#1e293b" />
      <text x="28" y="33" fill="#e2e8f0" fontSize="11.2" fontWeight="700">
        TRẠM ĐO ¹³⁷Cs/¹³⁷ᵐBa, KHỬ PHÔNG &amp; ĐỒ THỊ BẢNG 25.1 SGK
      </text>
      <text x="950" y="33" textAnchor="end" fill="#4ade80" fontSize="10.8" fontWeight="700">
        {data.mode === "sgk_25_1" ? "Chuẩn Bảng 25.1 SGK" : "Thực hành ¹³⁷ᵐBa (T = 153 s)"} ·{" "}
        {data.subtractBackground ? "N_thực = N_đo − N_bg" : "Chưa trừ phông N_bg"}
      </text>

      {/* ==================== LEFT TOP: 2D EXPERIMENTAL SETUP (y = 54..354) ==================== */}
      <rect x="16" y="54" width="446" height="300" rx="10" fill="#091322" stroke="#1e293b" />
      <rect x="28" y="318" width="422" height="12" rx="3" fill="#1e293b" stroke="#475569" />

      <text x="222" y="71" textAnchor="middle" fill="#fbbf24" fontSize="9.5" fontWeight="600">
        Tia vũ trụ &amp; phông môi trường (bị tháp chì cản ~88%)
      </text>
      {[170, 205, 240, 274].map((rx, idx) => (
        <line
          key={rx}
          x1={rx - 10}
          y1="77"
          x2={rx}
          y2={idx === 2 ? 196 : 108}
          stroke="#fbbf24"
          strokeWidth="1.3"
          strokeDasharray="4 3"
        />
      ))}

      {/* 1. Isotope Generator Cow (Cs-137 -> Ba-137m) */}
      <g style={{ cursor: "pointer" }} onClick={() => onSelectPart("isotope_cow_eluter")}>
        <rect x="60" y="108" width="26" height="50" rx="4" fill="rgba(224,242,254,0.2)" stroke="#7dd3fc" />
        <line x1="73" y1="86" x2="73" y2="128" stroke="#cbd5e1" strokeWidth="4" />
        <line x1="60" y1="86" x2="86" y2="86" stroke="#eab308" strokeWidth="3.5" />
        <rect
          x="36"
          y="160"
          width="74"
          height="92"
          rx="7"
          fill="#475569"
          stroke={strokeFor("isotope_cow_eluter", "#fbbf24")}
          strokeWidth="2"
        />
        <rect x="36" y="196" width="74" height="18" fill="#eab308" />
        <text x="73" y="208" textAnchor="middle" fill="#0f172a" fontSize="8.5" fontWeight="800">
          ¹³⁷Cs→¹³⁷ᵐBa
        </text>
        <line x1="46" y1="252" x2="46" y2="318" stroke="#94a3b8" strokeWidth="4" />
        <line x1="100" y1="252" x2="100" y2="318" stroke="#94a3b8" strokeWidth="4" />
        <circle cx="73" cy="274" r="4" fill="#38bdf8" />
        <ellipse cx="73" cy="312" rx="18" ry="5" fill="#cbd5e1" stroke="#64748b" />
        <text x="73" y="344" textAnchor="middle" fill="#fde047" fontSize="9.5" fontWeight="600">
          [G] Cột sinh đồng vị
        </text>
      </g>

      {/* 2. Interlocking 5-Ring Lead Shield Castle */}
      <g style={{ cursor: "pointer" }} onClick={() => onSelectPart("lead_shield_castle")}>
        <rect
          x="150"
          y="108"
          width="144"
          height="210"
          rx="7"
          fill={cutaway ? "rgba(51,65,85,0.32)" : "rgba(71,85,105,0.84)"}
          stroke={strokeFor("lead_shield_castle", "#94a3b8")}
          strokeWidth="2.5"
        />
        {[0, 1, 2, 3, 4].map((tier) => {
          const ty = 114 + tier * 40;
          return (
            <g key={tier}>
              <rect x="150" y={ty} width="26" height="38" fill="#475569" stroke="#1e293b" />
              <rect x="268" y={ty} width="26" height="38" fill="#475569" stroke="#1e293b" />
            </g>
          );
        })}
        <text x="222" y="101" textAnchor="middle" fill="#cbd5e1" fontSize="9.5" fontWeight="700">
          [Pb] Tháp chì 5 tầng
        </text>
      </g>

      {/* 3. End-Window GM Detector Tube */}
      <g style={{ cursor: "pointer" }} onClick={() => onSelectPart("gm_end_window_tube")}>
        <rect
          x="196"
          y="122"
          width="52"
          height="94"
          rx="5"
          fill="#cbd5e1"
          stroke={strokeFor("gm_end_window_tube", "#f59e0b")}
          strokeWidth="2"
        />
        <rect x="198" y="211" width="48" height="6" fill="#d97706" />
        <text x="222" y="164" textAnchor="middle" fill="#0f172a" fontSize="9.5" fontWeight="800">
          Ống GM
        </text>
        <text x="222" y="179" textAnchor="middle" fill="#1e293b" fontSize="8.5">
          Cửa mica
        </text>
      </g>

      {/* 4. 3-Shelf Sliding Rack & Aluminum Planchet */}
      <g style={{ cursor: "pointer" }} onClick={() => onSelectPart("sample_planchet")}>
        {[264, 282, 300].map((sy) => (
          <line key={sy} x1="180" y1={sy} x2="264" y2={sy} stroke="#64748b" strokeWidth="1.5" strokeDasharray="3 2" />
        ))}
        <rect x="182" y="279" width="80" height="5" rx="2" fill="#94a3b8" />
        <ellipse
          cx="222"
          cy="275"
          rx="24"
          ry="6"
          fill="#38bdf8"
          stroke={strokeFor("sample_planchet", "#f8fafc")}
          strokeWidth="1.8"
        />
        {data.samplePlaced &&
          [-12, 0, 12].map((dx) => (
            <line
              key={dx}
              x1={222 + dx}
              y1="266"
              x2={222 + dx * 0.65}
              y2="221"
              stroke="#4ade80"
              strokeWidth="2"
              strokeDasharray="4 3"
            />
          ))}
        <text x="222" y="344" textAnchor="middle" fill="#7dd3fc" fontSize="9.5" fontWeight="600">
          [P] Chén nhôm &amp; Khay 3 tầng
        </text>
      </g>

      {/* 5. Coaxial BNC HV/Signal Cable */}
      <g style={{ cursor: "pointer" }} onClick={() => onSelectPart("bnc_coax_link")}>
        <path
          d="M 222 108 C 222 80, 326 80, 336 154"
          fill="none"
          stroke={strokeFor("bnc_coax_link", "#22d3ee")}
          strokeWidth="3.5"
        />
        <text x="304" y="96" textAnchor="middle" fill="#67e8f9" fontSize="9" fontWeight="700">
          [HV] BNC 450V
        </text>
      </g>

      {/* 6. 7-Segment Red LED Scaler-Timer + Laptop Data Logger */}
      <g style={{ cursor: "pointer" }} onClick={() => onSelectPart("scaler_timer_unit")}>
        <rect
          x="316"
          y="154"
          width="132"
          height="86"
          rx="7"
          fill="#0f172a"
          stroke={strokeFor("scaler_timer_unit", "#4ade80")}
          strokeWidth="2"
        />
        <rect x="325" y="164" width="114" height="36" rx="4" fill="#1f0508" stroke="#991b1b" />
        <text x="432" y="189" textAnchor="end" fill="#ff4d4d" fontSize="16" fontFamily="monospace" fontWeight="900">
          {sevenSegStr}
        </text>
        <text x="330" y="217" fill="#cbd5e1" fontSize="8.5" fontFamily="monospace">
          GATE {data.gateSec}s · HV 450V
        </text>
        <circle
          cx="434"
          cy="226"
          r="4.5"
          fill={data.pulseFlashSec > 0 ? "#4ade80" : "#14532d"}
          stroke="#86efac"
        />

        <rect x="324" y="250" width="116" height="58" rx="5" fill="#082f49" stroke="#38bdf8" strokeWidth="1.5" />
        <text x="332" y="266" fill="#7dd3fc" fontSize="8.5" fontWeight="700">
          DATA LOGGER PC
        </text>
        <text x="332" y="284" fill="#4ade80" fontSize="11" fontFamily="monospace" fontWeight="700">
          H = {data.currentNetBq.toFixed(1)} Bq
        </text>
        <text x="332" y="300" fill="#bae6fd" fontSize="8.5" fontFamily="monospace">
          Đã lưu: {data.rows.length}/8 mốc
        </text>
        <rect x="316" y="308" width="132" height="8" rx="2" fill="#64748b" />
        <text x="382" y="344" textAnchor="middle" fill="#86efac" fontSize="9.5" fontWeight="600">
          [ST] Scaler LED &amp; Logger
        </text>
      </g>

      {/* ==================== LEFT BOTTOM: TABLE 25.1 METROLOGY (y = 364..548) ==================== */}
      <rect x="16" y="364" width="446" height="184" rx="10" fill="#091322" stroke="#1e293b" />
      <text x="28" y="384" fill="#38bdf8" fontSize="11" fontWeight="700">
        ĐO LƯỜNG SỐ ĐẾM THÔ, TRỪ PHÔNG NỀN &amp; BẢNG 25.1 SGK (Δt = {data.gateSec} s)
      </text>

      <rect x="28" y="394" width="124" height="44" rx="6" fill="#0f172a" stroke="#334155" />
      <text x="90" y="410" textAnchor="middle" fill="#94a3b8" fontSize="9">
        Số xung thô N_đo
      </text>
      <text x="90" y="429" textAnchor="middle" fill="#f8fafc" fontSize="11.5" fontFamily="monospace" fontWeight="700">
        {latestGross} ± {latestSigmaN.toFixed(0)}
      </text>

      <text x="160" y="421" textAnchor="middle" fill="#fbbf24" fontSize="14" fontWeight="800">
        −
      </text>

      <rect x="169" y="394" width="102" height="44" rx="6" fill="#0f172a" stroke="#334155" />
      <text x="220" y="410" textAnchor="middle" fill="#94a3b8" fontSize="9">
        Xung phông N_bg
      </text>
      <text x="220" y="429" textAnchor="middle" fill="#fde047" fontSize="11.5" fontFamily="monospace" fontWeight="700">
        {data.backgroundCounts} ({data.backgroundBq.toFixed(1)} Bq)
      </text>

      <text x="280" y="421" textAnchor="middle" fill="#4ade80" fontSize="14" fontWeight="800">
        =
      </text>

      <rect x="290" y="394" width="160" height="44" rx="6" fill="#052e16" stroke="#15803d" />
      <text x="370" y="410" textAnchor="middle" fill="#86efac" fontSize="9">
        N_thực = {latestNet} xung ⇒ H(t)
      </text>
      <text x="370" y="429" textAnchor="middle" fill="#4ade80" fontSize="12" fontFamily="monospace" fontWeight="800">
        H = {latestDispBq.toFixed(1)} Bq
      </text>

      <text x="28" y="456" fill="#cbd5e1" fontSize="9.5" fontWeight="600">
        Bảng 25.1 SGK — Độ phóng xạ H(t) tại 8 thời điểm chuẩn (khoảng kẹp H₀/2 = 75,5 Bq ở 30–60 s):
      </text>
      {SCALER_TIMESTAMPS_SEC.map((ts, idx) => {
        const bx = 28 + idx * 52;
        const rec = rowByT.get(ts);
        const inBracket =
          halfAnalysis !== null &&
          (ts === halfAnalysis.bracketFromSec || ts === halfAnalysis.bracketToSec);
        return (
          <g key={ts}>
            <rect
              x={bx}
              y="464"
              width="50"
              height="70"
              rx="5"
              fill={inBracket ? "rgba(16,185,129,0.16)" : "#0f172a"}
              stroke={inBracket ? "#4ade80" : rec ? "#38bdf8" : "#1e293b"}
            />
            <text x={bx + 25} y="482" textAnchor="middle" fill="#94a3b8" fontSize="9.5" fontFamily="monospace">
              {ts}s
            </text>
            <line x1={bx + 4} y1="489" x2={bx + 46} y2="489" stroke="#1e293b" />
            <text
              x={bx + 25}
              y="511"
              textAnchor="middle"
              fill={rec ? "#4ade80" : "#475569"}
              fontSize="11"
              fontFamily="monospace"
              fontWeight="700"
            >
              {rec ? rec.displayedActivityBq : "—"}
            </text>
            <text x={bx + 25} y="527" textAnchor="middle" fill="#64748b" fontSize="8">
              Bq
            </text>
          </g>
        );
      })}

      <Ba137mDiagramPlotsColumn data={data} halfAnalysis={halfAnalysis} lnReg={lnReg} />
    </svg>
  );
}
