"use client";

/**
 * GeigerFallbackDiagram — Sơ đồ dự phòng tương tác cho bộ đếm Geiger–Müller (Hình 23.2 SGK) (< 300 dòng).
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
  readonly showPins: boolean;
  readonly cutaway?: boolean;
  readonly onSelectPart: (partId: string) => void;
  readonly onRetryWebGL: () => void;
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
  showPins,
  cutaway = true,
  onSelectPart,
  onRetryWebGL,
}: GeigerFallbackDiagramProps) {
  const isSelected = (id: string) => selectedPartId === id;
  const formattedDigits = String(Math.max(0, Math.round(displayedPulses))).padStart(4, "0");
  const ratio = Math.min(1, Math.max(0, elapsedSec / Math.max(0.1, durationSec)));

  return (
    <div
      data-testid="geiger-webgl-fallback"
      style={{
        position: "relative",
        width: "100%",
        minHeight: "460px",
        padding: "52px 12px 46px",
        background: "radial-gradient(circle at 50% 45%, #111e36 0%, #070d19 100%)",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        gap: "10px",
        boxSizing: "border-box",
      }}
    >
      <div
        role="status"
        data-testid="geiger-webgl-fallback-notice"
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: "8px",
          padding: "8px 12px",
          borderRadius: "8px",
          background: "rgba(30, 41, 59, 0.94)",
          border: "1px solid #f59e0b",
          color: "#fef3c7",
          fontSize: "12.5px",
          lineHeight: 1.45,
          zIndex: 2,
        }}
      >
        <span>
          <strong>Sơ đồ bộ đếm Geiger–Müller dự phòng (Hình 23.2):</strong> Chạm chọn từng bộ phận, bật/tắt <strong>Mặt cắt ống GM</strong> và thực hiện <strong>Đặt lại → Đo 5 giây → Lưu lượt → Đo lại</strong>.
        </span>
        <button
          type="button"
          data-retry-geiger-webgl-btn
          onClick={onRetryWebGL}
          style={{
            padding: "5px 10px",
            minHeight: "32px",
            fontSize: "12px",
            fontWeight: 600,
            borderRadius: "6px",
            border: "1px solid #fbbf24",
            background: "rgba(120, 53, 15, 0.7)",
            color: "#fef3c7",
            cursor: "pointer",
          }}
        >
          Thử bật lại 3D
        </button>
      </div>

      {cameraMode === "display" ? (
        <div data-fallback-view="display" style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center" }}>
          <svg viewBox="0 0 640 300" role="img" aria-label="Góc đọc màn hình bộ đếm Geiger–Müller" style={{ width: "100%", maxWidth: "680px", height: "auto", display: "block" }}>
            <PartHotspot partId="timer-unit" label="Bộ định thời 5,0 giây" selected={isSelected("timer-unit")} onSelect={onSelectPart}>
              <rect x="150" y="12" width="340" height="82" rx="8" fill="#0f172a" stroke={isSelected("timer-unit") ? "#22d3ee" : "#f59e0b"} strokeWidth={isSelected("timer-unit") ? "3.5" : "2"} />
              <text x="168" y="34" fill="#fde68a" fontSize="12" fontWeight="700">6 · BỘ ĐỊNH THỜI CỬA SỔ ĐO</text>
              <text x="320" y="64" textAnchor="middle" fill="#38bdf8" fontSize="26" fontFamily="monospace" fontWeight="700">{elapsedSec.toFixed(1)} s / {durationSec.toFixed(1)} s</text>
              <rect x="168" y="74" width="304" height="10" rx="4" fill="#1e293b" />
              <rect x="168" y="74" width={304 * ratio} height="10" rx="4" fill={status === "completed" ? "#22c55e" : "#f59e0b"} />
            </PartHotspot>
            <PartHotspot partId="counter-display" label="Bộ đếm xung có màn hình" selected={isSelected("counter-display")} onSelect={onSelectPart}>
              <rect x="96" y="102" width="468" height="182" rx="10" fill="#7f1d1d" stroke={isSelected("counter-display") ? "#22d3ee" : "#fca5a5"} strokeWidth={isSelected("counter-display") ? "3.5" : "2"} />
              <rect x="114" y="118" width="292" height="148" rx="6" fill="#040b14" stroke="#38bdf8" strokeWidth="2" />
              <text x="130" y="142" fill="#94a3b8" fontSize="12" fontWeight="700">5 · MÀN HÌNH SỐ XUNG GHI NHẬN</text>
              <text data-testid="geiger-device-screen-value" x="246" y="214" textAnchor="middle" fill={isPulseFlashing ? "#86efac" : "#fb7185"} fontSize="64" fontFamily="monospace" fontWeight="700">{formattedDigits}</text>
              <text x="388" y="220" textAnchor="end" fill="#fde047" fontSize="16" fontWeight="700">xung</text>
              <rect x="424" y="122" width="120" height="106" rx="6" fill="#e2e8f0" stroke="#475569" strokeWidth="1.5" />
              <circle cx="484" cy="252" r="10" fill={isPulseFlashing ? "#4ade80" : "#14532d"} stroke="#cbd5e1" strokeWidth="1.5" />
            </PartHotspot>
            <PartHotspot partId="signal-connectors" label="Đầu nối BNC" selected={isSelected("signal-connectors")} onSelect={onSelectPart}>
              <rect x="24" y="208" width="76" height="44" rx="6" fill="#1e293b" stroke={isSelected("signal-connectors") ? "#22d3ee" : "#fbbf24"} strokeWidth="2" />
              <text x="60" y="234" textAnchor="middle" fill="#fef08a" fontSize="10.5" fontWeight="700">BNC IN</text>
            </PartHotspot>
          </svg>
        </div>
      ) : cameraMode === "probe" ? (
        <div data-fallback-view="probe" style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center" }}>
          <svg viewBox="0 0 660 290" role="img" aria-label="Góc cận đầu dò Geiger–Müller" style={{ width: "100%", maxWidth: "700px", height: "auto", display: "block" }}>
            <rect x="24" y="246" width="540" height="20" rx="4" fill="#334155" />
            <PartHotspot partId="sample-holder" label="Giá giữ mẫu" selected={isSelected("sample-holder")} onSelect={onSelectPart}>
              <rect x="78" y="138" width="22" height="108" fill="#64748b" />
              <rect x="62" y="92" width="58" height="56" rx="6" fill="#b45309" stroke={isSelected("sample-holder") ? "#22d3ee" : "#fde047"} strokeWidth="2.5" />
              <circle cx="116" cy="120" r="10" fill="#ef4444" stroke="#fef08a" strokeWidth="1.5" />
              <text x="92" y="82" textAnchor="middle" fill="#fef08a" fontSize="11.5" fontWeight="700">1 · Giá giữ mẫu ☢</text>
            </PartHotspot>
            <line x1="128" y1="120" x2="196" y2="120" stroke="#facc15" strokeWidth="2.5" strokeDasharray="5 4" />
            <PartHotspot partId="gm-tube" label="Ống đếm Geiger–Müller" selected={isSelected("gm-tube")} onSelect={onSelectPart}>
              <rect x="196" y="68" width="274" height="104" rx="14" fill={cutaway ? (isPulseFlashing ? "#0c4a6e" : "#1e293b") : "#334155"} stroke={isSelected("gm-tube") ? "#22d3ee" : "#38bdf8"} strokeWidth="2.8" />
              <line x1="198" y1="76" x2="198" y2="164" stroke="#f59e0b" strokeWidth="6" />
              {cutaway && <line x1="212" y1="120" x2="466" y2="120" stroke="#ef4444" strokeWidth="3.2" />}
              <rect x="318" y="172" width="24" height="74" fill="#64748b" />
              <text x="333" y="56" textAnchor="middle" fill="#bae6fd" fontSize="12" fontWeight="700">2 · Ống đếm GM ({cutaway ? "Mặt cắt mở" : "Vỏ kín"})</text>
            </PartHotspot>
            <PartHotspot partId="signal-connectors" label="Đầu nối BNC" selected={isSelected("signal-connectors")} onSelect={onSelectPart}>
              <rect x="470" y="102" width="62" height="36" rx="5" fill="#e2e8f0" stroke={isSelected("signal-connectors") ? "#22d3ee" : "#fbbf24"} strokeWidth="2.5" />
            </PartHotspot>
            <PartHotspot partId="signal-cable" label="Dây cáp tín hiệu" selected={isSelected("signal-cable")} onSelect={onSelectPart}>
              <path d="M 532 120 C 584 120, 592 178, 642 184" fill="none" stroke={isSelected("signal-cable") ? "#22d3ee" : "#94a3b8"} strokeWidth="9" strokeLinecap="round" />
            </PartHotspot>
            <text data-testid="geiger-device-screen-value" x="552" y="260" textAnchor="middle" fill="#fb7185" fontSize="22" fontFamily="monospace" fontWeight="700">{formattedDigits} xung</text>
          </svg>
        </div>
      ) : (
        <div data-fallback-view="overview" style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center" }}>
          <svg viewBox="0 0 700 310" role="img" aria-label="Sơ đồ toàn cảnh bộ đếm Geiger–Müller" style={{ width: "100%", maxWidth: "740px", height: "auto", display: "block" }}>
            <rect x="14" y="266" width="672" height="18" rx="4" fill="#1e293b" />
            <rect x="30" y="250" width="290" height="16" rx="3" fill="#475569" />
            <PartHotspot partId="sample-holder" label="Giá giữ mẫu" selected={isSelected("sample-holder")} onSelect={onSelectPart}>
              <rect x="64" y="168" width="16" height="82" fill="#64748b" />
              <rect x="48" y="128" width="46" height="44" rx="5" fill="#b45309" stroke={isSelected("sample-holder") ? "#22d3ee" : "#fde047"} strokeWidth="2.2" />
              <circle cx="94" cy="150" r="8" fill="#ef4444" stroke="#fef08a" strokeWidth="1.4" />
              {showPins && <text x="76" y="109" textAnchor="middle" fill="#fef08a" fontSize="10.8" fontWeight="700">1 · Giá giữ mẫu</text>}
            </PartHotspot>
            <line x1="104" y1="150" x2="142" y2="150" stroke="#facc15" strokeWidth="2.2" strokeDasharray="4 3" />
            <PartHotspot partId="gm-tube" label="Ống đếm Geiger–Müller" selected={isSelected("gm-tube")} onSelect={onSelectPart}>
              <rect x="196" y="176" width="18" height="74" fill="#64748b" />
              <rect x="144" y="124" width="124" height="52" rx="9" fill={cutaway ? (isPulseFlashing ? "#0c4a6e" : "#1e293b") : "#334155"} stroke={isSelected("gm-tube") ? "#22d3ee" : "#38bdf8"} strokeWidth="2.4" />
              <line x1="146" y1="129" x2="146" y2="171" stroke="#f59e0b" strokeWidth="4.5" />
              {cutaway && <line x1="156" y1="150" x2="262" y2="150" stroke="#ef4444" strokeWidth="2.2" />}
              {showPins && <text x="206" y="107" textAnchor="middle" fill="#bae6fd" fontSize="10.8" fontWeight="700">2 · Ống đếm GM</text>}
            </PartHotspot>
            <PartHotspot partId="signal-cable" label="Dây cáp tín hiệu" selected={isSelected("signal-cable")} onSelect={onSelectPart}>
              <path d="M 294 150 C 330 150, 332 226, 392 226" fill="none" stroke={isSelected("signal-cable") ? "#22d3ee" : "#94a3b8"} strokeWidth="8" strokeLinecap="round" />
              {showPins && <text x="344" y="247" textAnchor="middle" fill="#e2e8f0" fontSize="10.5" fontWeight="700">4 · Dây tín hiệu</text>}
            </PartHotspot>
            <PartHotspot partId="signal-connectors" label="Đầu nối BNC" selected={isSelected("signal-connectors")} onSelect={onSelectPart}>
              <rect x="268" y="139" width="28" height="22" rx="4" fill="#e2e8f0" stroke="#fbbf24" strokeWidth="2" />
              <rect x="388" y="214" width="28" height="22" rx="4" fill="#e2e8f0" stroke="#fbbf24" strokeWidth="2" />
            </PartHotspot>
            <PartHotspot partId="timer-unit" label="Bộ định thời" selected={isSelected("timer-unit")} onSelect={onSelectPart}>
              <rect x="438" y="46" width="212" height="62" rx="7" fill="#0f172a" stroke={isSelected("timer-unit") ? "#22d3ee" : "#f59e0b"} strokeWidth="2.2" />
              <text x="544" y="84" textAnchor="middle" fill="#38bdf8" fontSize="19" fontFamily="monospace" fontWeight="700">{elapsedSec.toFixed(1)}s / {durationSec.toFixed(1)}s</text>
              <rect x="450" y="96" width={188 * ratio} height="6" rx="3" fill={status === "completed" ? "#22c55e" : "#f59e0b"} />
            </PartHotspot>
            <PartHotspot partId="counter-display" label="Bộ đếm xung" selected={isSelected("counter-display")} onSelect={onSelectPart}>
              <rect x="414" y="118" width="258" height="148" rx="9" fill="#7f1d1d" stroke={isSelected("counter-display") ? "#22d3ee" : "#fca5a5"} strokeWidth="2.2" />
              <rect x="428" y="134" width="158" height="92" rx="5" fill="#040b14" stroke="#38bdf8" strokeWidth="1.6" />
              <text data-testid="geiger-device-screen-value" x="504" y="196" textAnchor="middle" fill={isPulseFlashing ? "#86efac" : "#fb7185"} fontSize="36" fontFamily="monospace" fontWeight="700">{formattedDigits}</text>
              <circle cx="627" cy="224" r="8" fill={isPulseFlashing ? "#4ade80" : "#14532d"} stroke="#cbd5e1" strokeWidth="1.4" />
            </PartHotspot>
          </svg>
        </div>
      )}
    </div>
  );
}
