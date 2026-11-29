"use client";

/**
 * GeigerFallbackDiagram — Dual-Modality 2D SGK GM circuit schematic (`viewBox="0 0 980 540"`, zero text overlap):
 * 400–900 V HV supply, cylindrical cathode, central tungsten anode, primary ionization,
 * Townsend electron avalanche, voltage drop pulse across resistor R, coupling capacitor C,
 * and dead-time τ_dead waveform.
 */

import type { ReactNode } from "react";
import type { GeigerCameraMode, GeigerMeasurementStatus } from "./parts";

export interface GeigerFallbackDiagramProps {
  readonly cameraMode: GeigerCameraMode;
  readonly selectedPartId: string | null;
  readonly displayedPulses: number;
  readonly elapsedSec: number;
  readonly durationSec: number;
  readonly status: GeigerMeasurementStatus;
  readonly isPulseFlashing: boolean;
  readonly pulseTimestampsSec?: readonly number[];
  readonly showPins: boolean;
  readonly cutaway?: boolean;
  readonly isFallbackBannerVisible?: boolean;
  readonly onSelectPart: (partId: string) => void;
  readonly onRetryWebGL?: () => void;
}

function PartHotspot({
  partId,
  label,
  selected,
  onSelect,
  children,
}: {
  readonly partId: string;
  readonly label: string;
  readonly selected: boolean;
  readonly onSelect: (id: string) => void;
  readonly children: ReactNode;
}) {
  return (
    <g
      role="button"
      tabIndex={0}
      data-fallback-part={partId}
      data-fallback-selected={selected ? "true" : "false"}
      aria-label={label}
      onClick={() => onSelect(partId)}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onSelect(partId);
        }
      }}
      style={{ cursor: "pointer" }}
    >
      {children}
    </g>
  );
}

export function GeigerFallbackDiagram({
  cameraMode,
  selectedPartId,
  displayedPulses,
  elapsedSec,
  durationSec,
  status,
  isPulseFlashing,
  pulseTimestampsSec = [],
  showPins,
  cutaway = true,
  isFallbackBannerVisible = false,
  onSelectPart,
  onRetryWebGL,
}: GeigerFallbackDiagramProps) {
  const isSelected = (id: string) => selectedPartId === id;
  const formattedDigits = String(Math.max(0, Math.round(displayedPulses))).padStart(4, "0");
  const ratio = Math.min(1, Math.max(0, elapsedSec / Math.max(0.1, durationSec)));
  const visibleTimestamps = pulseTimestampsSec.filter((ts) => ts <= elapsedSec + 1e-6);

  return (
    <div
      data-testid="geiger-webgl-fallback"
      data-fallback-view={cameraMode}
      style={{ width: "100%", background: "#070e1b", borderRadius: "8px", display: "grid", gap: "8px", boxSizing: "border-box" }}
    >
      {isFallbackBannerVisible && onRetryWebGL && (
        <div
          role="status"
          data-testid="geiger-webgl-fallback-notice"
          style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "8px", padding: "8px 12px", borderRadius: "8px", background: "rgba(30, 41, 59, 0.94)", border: "1px solid #f59e0b", color: "#fef3c7", fontSize: "12.5px" }}
        >
          <span>
            <strong>Sơ đồ mạch nguyên lí Geiger–Müller (Hình 23.2 SGK):</strong> Chạm từng linh kiện để tra cứu và thực hiện{" "}
            <strong>Đặt lại → Bấm đo 5 giây → Lưu lượt → Đo lại</strong>.
          </span>
          <button
            type="button"
            data-retry-geiger-webgl-btn
            onClick={onRetryWebGL}
            style={{ padding: "5px 10px", fontSize: "12px", fontWeight: 700, borderRadius: "6px", border: "1px solid #fbbf24", background: "#78350f", color: "#fef3c7", cursor: "pointer" }}
          >
            Thử bật lại 3D
          </button>
        </div>
      )}

      <svg
        viewBox="0 0 980 540"
        role="img"
        aria-label="Sơ đồ mạch nguyên lí ống đếm Geiger–Müller 400–900 V, thác lũ điện tử Townsend, điện trở tải R, tụ ghép C và giản đồ thời gian chết"
        style={{ width: "100%", height: "auto", display: "block", background: "#070e1b", borderRadius: "8px" }}
      >
        <defs>
          <marker id="gm-arrow-yellow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
            <path d="M 0 1 L 10 5 L 0 9 z" fill="#fde047" />
          </marker>
          <marker id="gm-arrow-cyan" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
            <path d="M 0 1 L 10 5 L 0 9 z" fill="#22d3ee" />
          </marker>
        </defs>

        <rect x="16" y="12" width="948" height="36" rx="7" fill="#0f172a" stroke="#1e293b" />
        <text x="30" y="35" fill="#e0f2fe" fontSize="11.5" fontWeight="800">
          SƠ ĐỒ ỐNG ĐẾM GEIGER–MÜLLER (400–900 V) &amp; THÁC LŨ TOWNSEND (HÌNH 23.2 SGK)
        </text>
        <text x="950" y="35" textAnchor="end" fill="#fde047" fontSize="11.2" fontFamily="monospace" fontWeight="700">
          Cổng {elapsedSec.toFixed(1)}/{durationSec.toFixed(1)}s · {formattedDigits} xung
        </text>

        {/* LEFT PANEL: GM TUBE + HV CIRCUIT */}
        <rect x="16" y="56" width="606" height="302" rx="10" fill="#0b1528" stroke="#1e3a5f" />

        <PartHotspot partId="sample-holder" label="Giá giữ mẫu & Nguồn phóng xạ (1)" selected={isSelected("sample-holder")} onSelect={onSelectPart}>
          <rect x="28" y="116" width="92" height="76" rx="8" fill="#78350f" stroke={isSelected("sample-holder") ? "#22d3ee" : "#facc15"} strokeWidth={isSelected("sample-holder") ? "3" : "2"} />
          <rect x="64" y="192" width="20" height="58" fill="#475569" />
          <rect x="44" y="250" width="60" height="12" rx="3" fill="#64748b" />
          <circle cx="110" cy="154" r="10" fill="#ef4444" stroke="#fef08a" strokeWidth="1.6" />
          <text x="74" y="146" textAnchor="middle" fill="#fef3c7" fontSize="10.5" fontWeight="700">Nguồn ☢</text>
          <text x="74" y="164" textAnchor="middle" fill="#fde68a" fontSize="10">α / β / γ</text>
          {showPins && <text x="74" y="104" textAnchor="middle" fill="#fde047" fontSize="11" fontWeight="700">(1) Giá giữ mẫu</text>}
        </PartHotspot>

        <line x1="122" y1="154" x2="226" y2="132" stroke="#fde047" strokeWidth="2.4" strokeDasharray="6 4" markerEnd="url(#gm-arrow-yellow)" />

        <PartHotspot partId="gm-tube" label="Ống đếm Geiger–Müller (2)" selected={isSelected("gm-tube")} onSelect={onSelectPart}>
          {showPins && (
            <text x="332" y="77" textAnchor="middle" fill="#7dd3fc" fontSize="11.5" fontWeight="800">
              (2) Ống đếm Geiger–Müller · Khí trơ Ar + hơi Halogen (~0,1 atm)
            </text>
          )}
          <rect x="176" y="90" width="312" height="128" rx="14" fill={cutaway ? (isPulseFlashing ? "#0c4a6e" : "#0f1e36") : "#334155"} stroke={isSelected("gm-tube") ? "#22d3ee" : "#38bdf8"} strokeWidth={isSelected("gm-tube") ? "3.2" : "2.2"} />
          <line x1="168" y1="96" x2="168" y2="212" stroke="#d4a44c" strokeWidth="3" strokeDasharray="4 4" />
          <line x1="177" y1="96" x2="177" y2="212" stroke="#f59e0b" strokeWidth="5.5" />
          <text x="174" y="234" textAnchor="middle" fill="#fbbf24" fontSize="10" fontWeight="700">Cửa sổ mica mỏng</text>
          <rect x="184" y="90" width="296" height="8" rx="3" fill="#64748b" />
          <rect x="184" y="210" width="296" height="8" rx="3" fill="#64748b" />
          <text x="276" y="111" fill="#cbd5e1" fontSize="10.5" fontWeight="700">Vỏ trụ kim loại Cathode (−)</text>

          {cutaway && (
            <>
              <line x1="194" y1="154" x2="498" y2="154" stroke="#f97316" strokeWidth="3.4" />
              <circle cx="194" cy="154" r="4.5" fill="#fb923c" />
              <text x="412" y="144" textAnchor="middle" fill="#fdba74" fontSize="10.5" fontWeight="700">Dây trục Vonfram Anode (+)</text>
              <circle cx="232" cy="132" r="5" fill="#fde047" />
              <text x="242" y="126" fill="#fef08a" fontSize="9.8" fontWeight="700">Ion hóa sơ cấp (Ar⁺, e⁻)</text>
              <polygon points="232,132 308,154 348,154" fill={isPulseFlashing ? "rgba(74, 222, 128, 0.38)" : "rgba(34, 211, 238, 0.22)"} />
              <line x1="232" y1="132" x2="298" y2="152" stroke="#22d3ee" strokeWidth="1.8" markerEnd="url(#gm-arrow-cyan)" />
              <line x1="256" y1="138" x2="322" y2="152" stroke="#22d3ee" strokeWidth="1.8" markerEnd="url(#gm-arrow-cyan)" />
              <line x1="274" y1="176" x2="338" y2="156" stroke="#22d3ee" strokeWidth="1.8" markerEnd="url(#gm-arrow-cyan)" />
              <text x="336" y="198" textAnchor="middle" fill="#67e8f9" fontSize="10.2" fontWeight="700">Thác lũ điện tử Townsend (10⁸–10¹⁰ e⁻)</text>
            </>
          )}
        </PartHotspot>

        {/* HV SUPPLY (400-900 V), RESISTOR R & COUPLING CAPACITOR C */}
        <polyline points="290,218 290,318 318,318" fill="none" stroke="#94a3b8" strokeWidth="2.2" />
        <line x1="290" y1="318" x2="290" y2="334" stroke="#94a3b8" strokeWidth="2" />
        <line x1="276" y1="334" x2="304" y2="334" stroke="#94a3b8" strokeWidth="2" />
        <line x1="281" y1="340" x2="299" y2="340" stroke="#94a3b8" strokeWidth="2" />
        <line x1="286" y1="346" x2="294" y2="346" stroke="#94a3b8" strokeWidth="2" />

        <rect x="318" y="292" width="136" height="48" rx="6" fill="#1e293b" stroke="#fbbf24" strokeWidth="1.8" />
        <text x="386" y="313" textAnchor="middle" fill="#fde047" fontSize="11" fontWeight="800">Nguồn cao áp DC</text>
        <text x="386" y="330" textAnchor="middle" fill="#fef3c7" fontSize="11" fontFamily="monospace" fontWeight="700">−  400 – 900 V  +</text>

        <line x1="454" y1="318" x2="504" y2="318" stroke="#f97316" strokeWidth="2.2" />
        <line x1="504" y1="318" x2="504" y2="282" stroke="#f97316" strokeWidth="2.2" />
        <rect x="493" y="226" width="22" height="56" rx="2" fill="#0f172a" stroke="#fb923c" strokeWidth="2.2" />
        <text x="484" y="252" textAnchor="end" fill="#fdba74" fontSize="11" fontWeight="800">Điện trở tải R</text>
        <text x="484" y="267" textAnchor="end" fill="#94a3b8" fontSize="10">(1–10 MΩ · sụt áp −I·R)</text>
        <line x1="504" y1="226" x2="504" y2="154" stroke="#f97316" strokeWidth="2.2" />
        <circle cx="504" cy="154" r="4" fill="#fbbf24" />

        <line x1="498" y1="154" x2="538" y2="154" stroke="#38bdf8" strokeWidth="2.4" />
        <line x1="538" y1="134" x2="538" y2="174" stroke="#22d3ee" strokeWidth="3.4" />
        <line x1="547" y1="134" x2="547" y2="174" stroke="#22d3ee" strokeWidth="3.4" />
        <line x1="547" y1="154" x2="572" y2="154" stroke="#38bdf8" strokeWidth="2.4" />
        <text x="543" y="124" textAnchor="middle" fill="#67e8f9" fontSize="11" fontWeight="800">Tụ ghép C</text>
        <text x="543" y="191" textAnchor="middle" fill="#94a3b8" fontSize="9.5">Chặn DC, truyền −ΔU</text>

        <PartHotspot partId="signal-connectors" label="Đầu nối đồng trục BNC" selected={isSelected("signal-connectors")} onSelect={onSelectPart}>
          <rect x="572" y="138" width="42" height="32" rx="5" fill="#e2e8f0" stroke={isSelected("signal-connectors") ? "#22d3ee" : "#fbbf24"} strokeWidth="2.2" />
          <text x="593" y="158" textAnchor="middle" fill="#0f172a" fontSize="9.5" fontWeight="800">BNC</text>
          <rect x="634" y="240" width="38" height="28" rx="5" fill="#e2e8f0" stroke={isSelected("signal-connectors") ? "#22d3ee" : "#fbbf24"} strokeWidth="2.2" />
          <text x="653" y="258" textAnchor="middle" fill="#0f172a" fontSize="9" fontWeight="800">IN</text>
        </PartHotspot>

        <PartHotspot partId="signal-cable" label="Dây cáp tín hiệu đồng trục" selected={isSelected("signal-cable")} onSelect={onSelectPart}>
          <path d="M 614 154 C 638 154, 608 254, 634 254" fill="none" stroke={isSelected("signal-cable") ? "#22d3ee" : isPulseFlashing ? "#4ade80" : "#94a3b8"} strokeWidth="6.5" strokeLinecap="round" />
        </PartHotspot>

        {/* RIGHT PANEL: GATE TIMER & SCALER COUNTER */}
        <rect x="634" y="56" width="330" height="302" rx="10" fill="#0b1528" stroke="#1e3a5f" />

        <PartHotspot partId="timer-unit" label="Bộ định thời cửa sổ đo 5,0 giây" selected={isSelected("timer-unit")} onSelect={onSelectPart}>
          <rect x="650" y="68" width="298" height="92" rx="8" fill="#0f172a" stroke={isSelected("timer-unit") ? "#22d3ee" : "#f59e0b"} strokeWidth={isSelected("timer-unit") ? "3" : "2"} />
          <text x="664" y="89" fill="#fde68a" fontSize="11" fontWeight="800">(6) BỘ ĐỊNH THỜI CỔNG ĐẾM (GATE 5,0 s)</text>
          <text x="799" y="124" textAnchor="middle" fill="#38bdf8" fontSize="24" fontFamily="monospace" fontWeight="800">
            {elapsedSec.toFixed(1)} s / {durationSec.toFixed(1)} s
          </text>
          <rect x="664" y="138" width="270" height="10" rx="4" fill="#1e293b" />
          <rect x="664" y="138" width={270 * ratio} height="10" rx="4" fill={status === "completed" ? "#22c55e" : "#f59e0b"} />
        </PartHotspot>

        <PartHotspot partId="counter-display" label="Bộ đếm xung Scaler & Loa báo xung" selected={isSelected("counter-display")} onSelect={onSelectPart}>
          <rect x="672" y="174" width="276" height="170" rx="9" fill="#7f1d1d" stroke={isSelected("counter-display") ? "#22d3ee" : "#fca5a5"} strokeWidth={isSelected("counter-display") ? "3" : "2"} />
          <text x="686" y="196" fill="#fecdd3" fontSize="11" fontWeight="800">(3–5) KHUẾCH ĐẠI &amp; BỘ ĐẾM XUNG SỐ</text>
          <rect x="686" y="206" width="182" height="104" rx="6" fill="#040b14" stroke="#38bdf8" strokeWidth="1.8" />
          <text data-testid="geiger-device-screen-value" x="764" y="268" textAnchor="middle" fill={isPulseFlashing ? "#86efac" : "#fb7185"} fontSize="42" fontFamily="monospace" fontWeight="800">
            {formattedDigits}
          </text>
          <text x="858" y="298" textAnchor="end" fill="#fde047" fontSize="12" fontWeight="700">xung</text>
          <rect x="878" y="206" width="56" height="74" rx="5" fill="#e2e8f0" stroke="#475569" />
          {[-18, -6, 6, 18].map((dy) => (
            <line key={dy} x1="888" y1={243 + dy} x2="924" y2={243 + dy} stroke="#0f172a" strokeWidth="3" />
          ))}
          <circle cx="906" cy="298" r="9" fill={isPulseFlashing ? "#4ade80" : "#14532d"} stroke="#cbd5e1" strokeWidth="1.5" />
          <text x="810" y="332" textAnchor="middle" fill="#fde68a" fontSize="10.5" fontWeight="700">
            Mỗi thác lũ vượt ngưỡng → Loa “tách” &amp; nhảy +1
          </text>
        </PartHotspot>

        {/* BOTTOM PANEL: DEAD-TIME τ_dead WAVEFORM & 5s PULSE TRAIN */}
        <rect x="16" y="368" width="606" height="160" rx="10" fill="#0b1528" stroke="#1e3a5f" />
        <text x="30" y="390" fill="#bae6fd" fontSize="11.5" fontWeight="800">
          GIẢN ĐỒ XUNG SỤT ÁP ANODE −ΔU &amp; THỜI GIAN CHẾT τ_dead (~100–200 µs)
        </text>
        <line x1="78" y1="418" x2="604" y2="418" stroke="#64748b" strokeWidth="1.4" />
        <text x="72" y="422" textAnchor="end" fill="#fde047" fontSize="10" fontWeight="700">U_HV</text>
        <line x1="78" y1="454" x2="604" y2="454" stroke="#f59e0b" strokeWidth="1.3" strokeDasharray="5 4" />
        <text x="72" y="458" textAnchor="end" fill="#fbbf24" fontSize="9.5" fontWeight="700">U_ngưỡng</text>
        <path
          d="M 78 418 L 130 418 L 136 502 C 178 498, 224 474, 286 454 C 344 434, 398 420, 452 418 L 502 418 L 508 498 C 542 492, 574 456, 604 434"
          fill="none"
          stroke={isPulseFlashing ? "#4ade80" : "#22d3ee"}
          strokeWidth="2.8"
        />
        <line x1="130" y1="412" x2="130" y2="512" stroke="#fb7185" strokeWidth="1.2" strokeDasharray="3 3" />
        <line x1="286" y1="412" x2="286" y2="512" stroke="#fb7185" strokeWidth="1.2" strokeDasharray="3 3" />
        <line x1="134" y1="480" x2="282" y2="480" stroke="#fb7185" strokeWidth="2" />
        <text x="208" y="474" textAnchor="middle" fill="#fda4af" fontSize="10" fontWeight="800">Thời gian chết τ_dead</text>
        <text x="208" y="518" textAnchor="middle" fill="#94a3b8" fontSize="9.5">Vỏ Ar⁺ làm yếu E → không đếm hạt mới</text>
        <line x1="452" y1="412" x2="452" y2="512" stroke="#34d399" strokeWidth="1.2" strokeDasharray="3 3" />
        <line x1="290" y1="436" x2="448" y2="436" stroke="#34d399" strokeWidth="1.8" />
        <text x="369" y="430" textAnchor="middle" fill="#6ee7b7" fontSize="10" fontWeight="700">τ_hồi phục (nạp lại qua R·C)</text>
        <text x="536" y="518" textAnchor="middle" fill="#bae6fd" fontSize="9.5">Xung kế tiếp hợp lệ</text>

        <rect x="634" y="368" width="330" height="160" rx="10" fill="#0b1528" stroke="#1e3a5f" />
        <text x="648" y="390" fill="#fde68a" fontSize="11.5" fontWeight="800">XUNG NGẪU NHIÊN TRONG CỬA SỔ 5,0 s</text>
        <line x1="656" y1="484" x2="942" y2="484" stroke="#64748b" strokeWidth="1.6" />
        {[0, 1, 2, 3, 4, 5].map((sec) => {
          const sx = 656 + (sec / 5) * 286;
          return (
            <g key={sec}>
              <line x1={sx} y1="484" x2={sx} y2="491" stroke="#94a3b8" strokeWidth="1.4" />
              <text x={sx} y="505" textAnchor="middle" fill="#cbd5e1" fontSize="9.5">{sec}s</text>
            </g>
          );
        })}
        <line x1={656 + ratio * 286} y1="412" x2={656 + ratio * 286} y2="484" stroke="#f59e0b" strokeWidth="1.6" strokeDasharray="3 3" />
        {visibleTimestamps.map((ts, idx) => {
          const px = 656 + Math.min(1, ts / Math.max(0.1, durationSec)) * 286;
          return (
            <g key={idx}>
              <line x1={px} y1="484" x2={px} y2="420" stroke="#4ade80" strokeWidth="3" />
              <circle cx={px} cy="420" r="3.8" fill="#86efac" />
            </g>
          );
        })}
        <text x="799" y="521" textAnchor="middle" fill="#94a3b8" fontSize="9.5">
          Khoảng cách giữa các xung tuân theo phân bố mũ Poisson
        </text>
      </svg>
    </div>
  );
}
