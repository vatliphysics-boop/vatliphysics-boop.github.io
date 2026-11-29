"use client";

/**
 * ShieldingBenchFallbackDiagram & SgkRadiationWarningSignsRow
 * Renders both SGK radiation warning signs (Standard Yellow Trefoil + ISO 21482 Red Supplemental)
 * and the synchronized 2D technical cross-section SVG for `b23_safety` (< 320 lines).
 */

import {
  ALPHA_AIR_BRAGG_CUTOFF_CM,
  getShieldingSourceMeta,
  type ShieldingSafetyEvaluation,
} from "../../physics/shielding-bench-engine";
import { SHIELDING_ABSORBER_LABELS } from "./parts";

export function SgkRadiationWarningSignsRow() {
  return (
    <div
      data-testid="sgk-radiation-warning-signs"
      style={{
        display: "grid",
        gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 275px), 1fr))",
        gap: "12px",
      }}
    >
      {/* Biển 1: Biển cảnh báo phóng xạ chuẩn nền vàng 3 cánh quạt */}
      <div
        style={{
          display: "flex",
          gap: "12px",
          alignItems: "center",
          padding: "10px 12px",
          borderRadius: "10px",
          background: "#fffbeb",
          border: "1.5px solid #f59e0b",
        }}
      >
        <svg
          width="64"
          height="58"
          viewBox="0 0 100 90"
          role="img"
          aria-label="Biển cảnh báo khu vực có bức xạ ion hóa hình tam giác vàng ba cánh quạt đen"
          style={{ flexShrink: 0 }}
        >
          <polygon
            points="50,6 94,84 6,84"
            fill="#facc15"
            stroke="#0f172a"
            strokeWidth="5"
            strokeLinejoin="round"
          />
          <circle cx="50" cy="57" r="5" fill="#0f172a" />
          <path d="M50,57 L36,35 A24,24 0 0,1 64,35 Z" fill="#0f172a" />
          <path d="M50,57 L74,58 A24,24 0 0,1 60,78 Z" fill="#0f172a" />
          <path d="M50,57 L40,78 A24,24 0 0,1 26,58 Z" fill="#0f172a" />
          <circle cx="50" cy="57" r="8" fill="none" stroke="#facc15" strokeWidth="2.6" />
        </svg>
        <div style={{ fontSize: "12.5px", lineHeight: 1.45, color: "#78350f" }}>
          <strong style={{ display: "block", color: "#92400e", fontSize: "13px" }}>
            Biển cảnh báo bức xạ ion hóa (Nền vàng – 3 cánh quạt)
          </strong>
          Cảnh báo khu vực, phòng thí nghiệm hoặc bình chứa có nguồn phóng xạ; tuân thủ quy định kiểm soát liều và khoảng cách.
        </div>
      </div>

      {/* Biển 2: Biển cảnh báo bổ sung nguồn phóng xạ nguy hiểm ISO 21482 (Nền đỏ) */}
      <div
        style={{
          display: "flex",
          gap: "12px",
          alignItems: "center",
          padding: "10px 12px",
          borderRadius: "10px",
          background: "#fef2f2",
          border: "1.5px solid #ef4444",
        }}
      >
        <svg
          width="64"
          height="58"
          viewBox="0 0 100 90"
          role="img"
          aria-label="Biển cảnh báo bổ sung nguồn phóng xạ nguy hiểm ISO 21482 nền đỏ có biểu tượng bức xạ, đầu lâu xương chéo và người chạy ra xa"
          style={{ flexShrink: 0 }}
        >
          <polygon
            points="50,6 94,84 6,84"
            fill="#dc2626"
            stroke="#0f172a"
            strokeWidth="5"
            strokeLinejoin="round"
          />
          <line x1="22" y1="54" x2="78" y2="54" stroke="#0f172a" strokeWidth="2.5" />
          {/* Top radiating trefoil */}
          <circle cx="50" cy="34" r="3.5" fill="#0f172a" />
          <path d="M50,34 L42,22 A14,14 0 0,1 58,22 Z" fill="#0f172a" />
          <path d="M50,34 L63,35 A14,14 0 0,1 55,46 Z" fill="#0f172a" />
          <path d="M50,34 L45,46 A14,14 0 0,1 37,35 Z" fill="#0f172a" />
          <line x1="41" y1="47" x2="34" y2="52" stroke="#0f172a" strokeWidth="2" />
          <line x1="59" y1="47" x2="66" y2="52" stroke="#0f172a" strokeWidth="2" />
          {/* Bottom-left skull & crossbones */}
          <circle cx="33" cy="66" r="6" fill="#0f172a" />
          <circle cx="31" cy="65" r="1.4" fill="#dc2626" />
          <circle cx="35" cy="65" r="1.4" fill="#dc2626" />
          <line x1="24" y1="74" x2="42" y2="80" stroke="#0f172a" strokeWidth="2.4" />
          <line x1="42" y1="74" x2="24" y2="80" stroke="#0f172a" strokeWidth="2.4" />
          {/* Bottom-right person running away + arrow */}
          <circle cx="62" cy="61" r="3.2" fill="#0f172a" />
          <path
            d="M57,67 L63,66 L67,72 M61,66 L58,74 L53,79 M61,72 L66,79"
            stroke="#0f172a"
            strokeWidth="2.4"
            fill="none"
            strokeLinecap="round"
          />
          <path d="M70,76 L82,76 M78,72 L83,76 L78,80" stroke="#0f172a" strokeWidth="2.5" fill="none" />
        </svg>
        <div style={{ fontSize: "12.5px", lineHeight: 1.45, color: "#7f1d1d" }}>
          <strong style={{ display: "block", color: "#991b1b", fontSize: "13px" }}>
            Biển bổ sung nguồn nguy hiểm (ISO 21482 – Nền đỏ)
          </strong>
          Cảnh báo trực tiếp trên vỏ nguồn hoạt độ rất cao: <strong>Nguy hiểm chết người — Tuyệt đối không tháo mở, rời xa ngay lập tức!</strong>
        </div>
      </div>
    </div>
  );
}

export interface ShieldingBenchFallbackDiagramProps {
  readonly evaluation: ShieldingSafetyEvaluation;
  readonly cutaway: boolean;
  readonly selectedPartId: string | null;
  readonly onSelectPart: (partId: string | null) => void;
}

export function ShieldingBenchFallbackDiagram({
  evaluation,
  cutaway,
  selectedPartId,
  onSelectPart,
}: ShieldingBenchFallbackDiagramProps) {
  const meta = getShieldingSourceMeta(evaluation.sourceId);
  const isSel = (id: string) => selectedPartId === id;
  const gmX = 152 + ((evaluation.distanceCm - 5) / 95) * 336;
  const alphaStopX = 152 + ((ALPHA_AIR_BRAGG_CUTOFF_CM - 5) / 95) * 336;
  const blockedByFilter =
    evaluation.absorber !== "none" && evaluation.absorberTransmissionFactor < 0.01;
  const beamEndX = blockedByFilter
    ? 124
    : evaluation.sourceId === "am241_alpha"
      ? Math.min(gmX, alphaStopX)
      : gmX;

  return (
    <div data-testid="shielding-bench-webgl-fallback" style={{ color: "#f8fafc" }}>
      <svg
        viewBox="0 0 690 270"
        role="img"
        aria-label={`Bàn quang hạt nhân 2D: nguồn ${meta.nuclide}, khoảng cách d = ${evaluation.distanceCm} cm, suất liều ${evaluation.totalDoseRateUsvPerH.toFixed(2)} µSv/h`}
        style={{ width: "100%", height: "auto", display: "block", background: "#08101f", borderRadius: "8px" }}
      >
        {/* Graduated rail 5 cm -> 100 cm */}
        <g
          onClick={() => onSelectPart(isSel("optical-nuclear-rail") ? null : "optical-nuclear-rail")}
          style={{ cursor: "pointer" }}
        >
          <rect
            x="40"
            y="214"
            width="474"
            height="18"
            rx="3"
            fill="#64748b"
            stroke={isSel("optical-nuclear-rail") ? "#38bdf8" : "none"}
            strokeWidth="2.5"
          />
          {[5, 20, 40, 60, 80, 100].map((d) => {
            const tx = 152 + ((d - 5) / 95) * 336;
            return (
              <g key={d}>
                <line x1={tx} y1="214" x2={tx} y2="224" stroke="#0f172a" strokeWidth="1.5" />
                <text x={tx} y="246" textAnchor="middle" fill="#cbd5e1" fontSize="9.5">
                  {d}cm
                </text>
              </g>
            );
          })}
        </g>

        {/* Source holder */}
        <g
          onClick={() => onSelectPart(isSel("sealed-source-holder") ? null : "sealed-source-holder")}
          style={{ cursor: "pointer" }}
        >
          <rect
            x="30"
            y="112"
            width="68"
            height="62"
            rx="7"
            fill={cutaway ? "#334155" : "#475569"}
            stroke={isSel("sealed-source-holder") ? "#38bdf8" : "#facc15"}
            strokeWidth="2"
          />
          {cutaway && <circle cx="64" cy="143" r="11" fill={meta.colorHex} />}
          <text x="64" y="102" textAnchor="middle" fill="#fde047" fontSize="10.5" fontWeight="700">
            {meta.nuclide} ({meta.raySymbol})
          </text>
        </g>

        {/* Filter Tray + Micrometer */}
        <g
          onClick={() => onSelectPart(isSel("micrometer-filter-tray") ? null : "micrometer-filter-tray")}
          style={{ cursor: "pointer" }}
        >
          <rect x="116" y="88" width="24" height="126" fill="rgba(148,163,184,0.12)" stroke="#475569" strokeDasharray="3 3" />
          {evaluation.absorber !== "none" && (
            <rect
              x="118"
              y="94"
              width={evaluation.absorber === "paper" ? 5 : evaluation.absorber === "aluminum" ? 11 : 20}
              height="100"
              fill={
                evaluation.absorber === "paper"
                  ? "#f8fafc"
                  : evaluation.absorber === "aluminum"
                    ? "#cbd5e1"
                    : "#334155"
              }
              stroke={isSel("micrometer-filter-tray") ? "#38bdf8" : "#94a3b8"}
            />
          )}
          <text x="128" y="78" textAnchor="middle" fill="#bae6fd" fontSize="9.5" fontWeight="700">
            {SHIELDING_ABSORBER_LABELS[evaluation.absorber]}
          </text>
        </g>

        {/* Conical radiation fan */}
        <polygon
          points={`98,143 ${beamEndX},${143 - (beamEndX - 98) * 0.14} ${beamEndX},${143 + (beamEndX - 98) * 0.14}`}
          fill={meta.colorHex}
          fillOpacity={Math.max(0.12, evaluation.absorberTransmissionFactor * 0.42)}
        />
        <line
          x1="98"
          y1="143"
          x2={beamEndX}
          y2="143"
          stroke={meta.colorHex}
          strokeWidth="2.6"
          strokeDasharray="6 4"
        />

        {/* Sliding GM Carriage */}
        <g
          onClick={() => onSelectPart(isSel("gm-carriage-probe") ? null : "gm-carriage-probe")}
          style={{ cursor: "pointer" }}
        >
          <rect x={gmX} y="122" width="76" height="42" rx="7" fill="#1e293b" stroke={isSel("gm-carriage-probe") ? "#38bdf8" : "#60a5fa"} strokeWidth="2" />
          <line x1={gmX + 2} y1="126" x2={gmX + 2} y2="160" stroke="#f59e0b" strokeWidth="4" />
          <rect x={gmX + 28} y="164" width="14" height="50" fill="#475569" />
          <text x={gmX + 38} y="114" textAnchor="middle" fill="#7dd3fc" fontSize="10" fontWeight="700">
            Ống GM (d = {evaluation.distanceCm} cm)
          </text>
        </g>

        {/* Survey Meter */}
        <g
          onClick={() => onSelectPart(isSel("survey-meter-unit") ? null : "survey-meter-unit")}
          style={{ cursor: "pointer" }}
        >
          <rect
            x="526"
            y="62"
            width="148"
            height="168"
            rx="8"
            fill="#0f172a"
            stroke={isSel("survey-meter-unit") ? "#38bdf8" : "#334155"}
            strokeWidth="2"
          />
          <text x="538" y="86" fill="#94a3b8" fontSize="10" fontWeight="700">
            MÁY ĐO SUẤT LIỀU
          </text>
          <text x="538" y="118" fill="#38bdf8" fontSize="18" fontFamily="monospace" fontWeight="700">
            {evaluation.totalDoseRateUsvPerH.toFixed(2)} µSv/h
          </text>
          <text x="538" y="148" fill="#fde047" fontSize="13.5" fontFamily="monospace" fontWeight="700">
            {Math.round(evaluation.meanCpm)} CPM
          </text>
          <text x="538" y="178" fill="#6ee7b7" fontSize="12.5" fontFamily="monospace" fontWeight="700">
            D = {evaluation.accumulatedDoseUsv.toFixed(2)} µSv
          </text>
          <text x="538" y="206" fill="#cbd5e1" fontSize="10.5">
            Δt = {evaluation.exposureMinutes} phút
          </text>
        </g>
      </svg>
    </div>
  );
}
