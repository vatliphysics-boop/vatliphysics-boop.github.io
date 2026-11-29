"use client";

/**
 * GeigerStageHeaderAndPov — Modular instrumentation toolbar and Townsend avalanche longitudinal POV overlay
 * for the Dual-Modality Geiger–Müller V3 apparatus.
 */

import {
  GEIGER_CAMERA_PRESETS,
  type GeigerCameraMode,
  type GeigerMeasurementStatus,
} from "./parts";

export function GeigerTownsendPovOverlay({
  isPulseFlashing,
  displayedPulses,
  status,
}: {
  readonly isPulseFlashing: boolean;
  readonly displayedPulses: number;
  readonly status: GeigerMeasurementStatus;
}) {
  return (
    <div style={{ display: "grid", gap: "6px" }}>
      <svg
        viewBox="0 0 280 148"
        role="img"
        aria-label="Mặt cắt dọc thác lũ điện tử Townsend lao vào dây Anode vonfram trong ống GM"
        style={{ width: "100%", height: "auto", display: "block", background: "#050c18", borderRadius: "6px" }}
      >
        <rect x="26" y="18" width="228" height="8" rx="3" fill="#475569" />
        <rect x="26" y="102" width="228" height="8" rx="3" fill="#475569" />
        <text x="140" y="13" textAnchor="middle" fill="#94a3b8" fontSize="9.5" fontWeight="700">
          Vỏ trụ Cathode (−) · V = 0 V
        </text>

        <line x1="20" y1="22" x2="20" y2="106" stroke="#d4a44c" strokeWidth="2.2" strokeDasharray="3 3" />
        <line x1="27" y1="24" x2="27" y2="104" stroke="#f59e0b" strokeWidth="4" />

        {[64, 114, 164, 214].map((x) => (
          <g key={x} opacity="0.34">
            <line x1={x} y1="64" x2={x} y2="28" stroke="#38bdf8" strokeWidth="1" strokeDasharray="2 2" />
            <line x1={x} y1="64" x2={x} y2="100" stroke="#38bdf8" strokeWidth="1" strokeDasharray="2 2" />
          </g>
        ))}

        <line x1="34" y1="64" x2="256" y2="64" stroke="#f97316" strokeWidth="3.2" />
        <circle cx="34" cy="64" r="4" fill="#fb923c" />
        <text x="252" y="56" textAnchor="end" fill="#fdba74" fontSize="9" fontWeight="700">
          Dây Vonfram Anode (+600 V)
        </text>

        <line
          x1="4"
          y1="42"
          x2="96"
          y2="46"
          stroke="#fde047"
          strokeWidth={isPulseFlashing ? "2.6" : "1.5"}
          strokeDasharray="4 3"
          opacity={isPulseFlashing ? 1 : 0.55}
        />

        <g opacity={isPulseFlashing ? 1 : 0.42}>
          <polygon points="88,44 128,64 156,64" fill="rgba(34, 211, 238, 0.28)" />
          <polygon points="118,84 158,64 186,64" fill="rgba(74, 222, 128, 0.26)" />
          {[
            [88, 44, 124, 63],
            [96, 48, 138, 63],
            [104, 52, 150, 63],
            [118, 84, 156, 65],
            [128, 79, 170, 65],
          ].map(([x1, y1, x2, y2], idx) => (
            <line key={idx} x1={x1} y1={y1} x2={x2} y2={y2} stroke="#22d3ee" strokeWidth="1.6" />
          ))}
          <circle cx="92" cy="36" r="4.5" fill="#fb7185" />
          <text x="92" y="38.5" textAnchor="middle" fill="#fff" fontSize="6.5" fontWeight="800">
            +
          </text>
          <circle cx="124" cy="92" r="4.5" fill="#fb7185" />
          <text x="124" y="94.5" textAnchor="middle" fill="#fff" fontSize="6.5" fontWeight="800">
            +
          </text>
        </g>

        <text
          x="140"
          y="126"
          textAnchor="middle"
          fill={isPulseFlashing ? "#4ade80" : "#bae6fd"}
          fontSize="9.5"
          fontWeight="700"
        >
          {isPulseFlashing
            ? "⚡ THÁC LŨ TOWNSEND → XUNG −ΔU TRÊN R!"
            : status === "measuring"
              ? "Đang trực chờ hạt bức xạ gây ion hóa sơ cấp..."
              : `Đã ghi nhận: ${displayedPulses} xung trong cửa sổ`}
        </text>
        <text x="140" y="140" textAnchor="middle" fill="#94a3b8" fontSize="8.8">
          e⁻ tăng tốc mạnh sát dây Anode · Ion Ar⁺ trôi về Cathode
        </text>
      </svg>
    </div>
  );
}

export function GeigerStageHeaderBar({
  cameraMode,
  cutaway,
  exploded,
  showPovPip,
  show3DExtras,
  onSelectCamera,
  onToggleCutaway,
  onToggleExploded,
  onTogglePovPip,
  onResetCamera,
}: {
  readonly cameraMode: GeigerCameraMode;
  readonly cutaway: boolean;
  readonly exploded: boolean;
  readonly showPovPip: boolean;
  readonly show3DExtras: boolean;
  readonly onSelectCamera: (mode: GeigerCameraMode) => void;
  readonly onToggleCutaway: () => void;
  readonly onToggleExploded: () => void;
  readonly onTogglePovPip: () => void;
  readonly onResetCamera: () => void;
}) {
  return (
    <div
      style={{
        display: "flex",
        flexWrap: "wrap",
        alignItems: "center",
        justifyContent: "space-between",
        gap: "8px",
        padding: "10px 14px",
        background: "#0f172a",
        borderBottom: "1px solid #1e293b",
      }}
    >
      <div>
        <div style={{ fontSize: "14px", fontWeight: 700, color: "#f8fafc" }}>
          Bộ Đếm Xung Phóng Xạ Geiger–Müller (Hình 23.2 SGK)
        </div>
        <div style={{ fontSize: "12px", color: "#94a3b8", marginTop: "2px" }}>
          Nguồn ☢ → Cửa sổ mica → Thác lũ Townsend trên Anode (400–900 V) → Mạch R–C → Bộ đếm Scaler 5,0 s
        </div>
      </div>

      <div style={{ display: "flex", gap: "6px", flexWrap: "wrap", alignItems: "center" }}>
        {GEIGER_CAMERA_PRESETS.map((preset) => {
          const active = cameraMode === preset.mode;
          return (
            <button
              key={preset.mode}
              type="button"
              data-testid={`v3-cam-geiger-${preset.mode}`}
              data-geiger-camera-preset={preset.mode}
              onClick={() => onSelectCamera(preset.mode)}
              title={preset.description}
              style={{
                padding: "5px 10px",
                fontSize: "12px",
                fontWeight: active ? 700 : 500,
                borderRadius: "6px",
                border: active ? "1.5px solid #38bdf8" : "1px solid #334155",
                background: active ? "#0284c7" : "#1e293b",
                color: "#f8fafc",
                cursor: "pointer",
              }}
            >
              {preset.nameVi}
            </button>
          );
        })}

        <button
          type="button"
          data-testid="v3-cutaway-geiger"
          data-geiger-cutaway-btn
          aria-pressed={cutaway}
          onClick={onToggleCutaway}
          style={{
            padding: "5px 10px",
            fontSize: "12px",
            fontWeight: 600,
            borderRadius: "6px",
            border: cutaway ? "1px solid #f59e0b" : "1px solid #334155",
            background: cutaway ? "#78350f" : "#1e293b",
            color: cutaway ? "#fef3c7" : "#cbd5e1",
            cursor: "pointer",
          }}
        >
          {cutaway ? "Mặt cắt ống GM: BẬT" : "Mặt cắt ống GM: TẮT"}
        </button>

        {show3DExtras && (
          <>
            <button
              type="button"
              data-testid="v3-exploded-geiger"
              aria-pressed={exploded}
              onClick={onToggleExploded}
              style={{
                padding: "5px 10px",
                fontSize: "12px",
                fontWeight: 600,
                borderRadius: "6px",
                border: exploded ? "1px solid #22d3ee" : "1px solid #334155",
                background: exploded ? "#0e7490" : "#1e293b",
                color: exploded ? "#ecfeff" : "#cbd5e1",
                cursor: "pointer",
              }}
            >
              {exploded ? "Tách rời linh kiện: BẬT" : "Tách rời linh kiện"}
            </button>

            <button
              type="button"
              data-testid="v3-pov-toggle-geiger"
              aria-pressed={showPovPip}
              onClick={onTogglePovPip}
              style={{
                padding: "5px 10px",
                fontSize: "12px",
                fontWeight: 600,
                borderRadius: "6px",
                border: showPovPip ? "1px solid #4ade80" : "1px solid #334155",
                background: showPovPip ? "#14532d" : "#1e293b",
                color: showPovPip ? "#dcfce7" : "#cbd5e1",
                cursor: "pointer",
              }}
            >
              {showPovPip ? "Cửa sổ Đầu dò: BẬT" : "Cửa sổ Đầu dò"}
            </button>

            <button
              type="button"
              data-geiger-reset-camera-btn
              onClick={onResetCamera}
              style={{
                padding: "5px 10px",
                fontSize: "12px",
                borderRadius: "6px",
                border: "1px solid #334155",
                background: "#1e293b",
                color: "#cbd5e1",
                cursor: "pointer",
              }}
            >
              Đặt lại góc nhìn
            </button>
          </>
        )}
      </div>
    </div>
  );
}
