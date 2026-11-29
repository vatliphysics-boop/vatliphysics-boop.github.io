"use client";

import type { BlackettRunMode } from "../../physics/blackett-engine";
import {
  BLACKETT_CAMERA_PRESETS,
  BLACKETT_PART_GUIDES,
  type BlackettCameraMode,
  type BlackettPartId,
  type ProjectedPin,
} from "./parts";

export interface BlackettStageToolbarProps {
  readonly cameraMode: BlackettCameraMode;
  readonly onCameraModeChange: (mode: BlackettCameraMode) => void;
  readonly cutaway: boolean;
  readonly onCutawayChange: (cutaway: boolean) => void;
  readonly exploded: boolean;
  readonly onExplodedChange: (exploded: boolean) => void;
  readonly showPov: boolean;
  readonly onTogglePov: () => void;
  readonly canUseWebGL: boolean;
  readonly onResetCamera: () => void;
}

export function BlackettStageToolbar({
  cameraMode,
  onCameraModeChange,
  cutaway,
  onCutawayChange,
  exploded,
  onExplodedChange,
  showPov,
  onTogglePov,
  canUseWebGL,
  onResetCamera,
}: BlackettStageToolbarProps) {
  return (
    <div
      style={{
        display: "flex",
        flexWrap: "wrap",
        alignItems: "center",
        justifyContent: "space-between",
        gap: "8px",
        padding: "8px 12px",
        background: "#0f172a",
        borderBottom: "1px solid #1e293b",
      }}
    >
      <div style={{ display: "flex", flexWrap: "wrap", gap: "6px", alignItems: "center" }}>
        {BLACKETT_CAMERA_PRESETS.map((preset) => {
          const active = cameraMode === preset.mode;
          return (
            <button
              key={preset.mode}
              type="button"
              data-blackett-camera-preset={preset.mode}
              data-testid={`v3-cam-blackett-${preset.mode}`}
              aria-pressed={active}
              onClick={() => onCameraModeChange(preset.mode)}
              style={{
                padding: "5px 10px",
                minHeight: "32px",
                fontSize: "12px",
                fontWeight: active ? 700 : 600,
                borderRadius: "6px",
                border: active ? "1.5px solid #38bdf8" : "1px solid #334155",
                background: active ? "#0284c7" : "#1e293b",
                color: "#f8fafc",
                cursor: "pointer",
              }}
            >
              {preset.label}
            </button>
          );
        })}

        <button
          type="button"
          data-blackett-cutaway-btn
          data-testid="v3-cutaway-blackett"
          aria-pressed={cutaway}
          onClick={() => onCutawayChange(!cutaway)}
          style={{
            padding: "5px 10px",
            minHeight: "32px",
            fontSize: "12px",
            fontWeight: 600,
            borderRadius: "6px",
            border: cutaway ? "1.5px solid #f59e0b" : "1px solid #334155",
            background: cutaway ? "#78350f" : "#1e293b",
            color: cutaway ? "#fef3c7" : "#cbd5e1",
            cursor: "pointer",
          }}
        >
          {cutaway ? "Mặt cắt vỏ buồng: BẬT" : "Mặt cắt vỏ buồng"}
        </button>

        {canUseWebGL && (
          <>
            <button
              type="button"
              data-testid="v3-exploded-blackett"
              aria-pressed={exploded}
              onClick={() => onExplodedChange(!exploded)}
              style={{
                padding: "5px 10px",
                minHeight: "32px",
                fontSize: "12px",
                fontWeight: 600,
                borderRadius: "6px",
                border: exploded ? "1.5px solid #22d3ee" : "1px solid #334155",
                background: exploded ? "#0e7490" : "#1e293b",
                color: exploded ? "#ecfeff" : "#cbd5e1",
                cursor: "pointer",
              }}
            >
              {exploded ? "Tách rời linh kiện: BẬT" : "Tách rời linh kiện"}
            </button>

            <button
              type="button"
              data-testid="v3-pov-toggle-blackett"
              aria-pressed={showPov}
              onClick={onTogglePov}
              style={{
                padding: "5px 10px",
                minHeight: "32px",
                fontSize: "12px",
                fontWeight: 600,
                borderRadius: "6px",
                border: showPov ? "1.5px solid #4ade80" : "1px solid #334155",
                background: showPov ? "#14532d" : "#1e293b",
                color: showPov ? "#dcfce7" : "#cbd5e1",
                cursor: "pointer",
              }}
            >
              {showPov ? "Máy ảnh lập thể: BẬT" : "Máy ảnh lập thể"}
            </button>

            <button
              type="button"
              data-blackett-reset-camera-btn
              onClick={onResetCamera}
              style={{
                padding: "5px 9px",
                minHeight: "32px",
                fontSize: "12px",
                fontWeight: 600,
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

export function BlackettProjectedLabels({
  resolvedPins,
  selectedPartId,
  onSelectPart,
  identitiesUnlocked,
}: {
  readonly resolvedPins: readonly ProjectedPin[];
  readonly selectedPartId: BlackettPartId | null;
  readonly onSelectPart: (partId: BlackettPartId) => void;
  readonly identitiesUnlocked: boolean;
}) {
  return (
    <>
      {resolvedPins.map((pin) => {
        if (!pin.visible) return null;
        if (pin.id.startsWith("part:")) {
          const partId = pin.id.slice(5) as BlackettPartId;
          const guide = BLACKETT_PART_GUIDES.find((g) => g.partId === partId);
          if (!guide) return null;
          const isSel = selectedPartId === guide.partId;
          return (
            <button
              key={pin.id}
              type="button"
              data-blackett-3d-pin={guide.partId}
              onClick={() => onSelectPart(guide.partId)}
              style={{
                position: "absolute",
                left: `${pin.xPct}%`,
                top: `${pin.yPct}%`,
                transform: "translate(-50%, -50%)",
                zIndex: 4,
                padding: "3px 9px",
                borderRadius: "999px",
                fontSize: "11px",
                fontWeight: 700,
                border: isSel ? "2px solid #22d3ee" : "1px solid rgba(56,189,248,0.65)",
                background: isSel ? "rgba(8, 51, 68, 0.96)" : "rgba(15, 23, 42, 0.86)",
                color: "#f0f9ff",
                cursor: "pointer",
                whiteSpace: "nowrap",
              }}
            >
              {guide.buttonLabel}
            </button>
          );
        }

        const segId = pin.id.slice(4);
        let text = "";
        let color = "#f8fafc";
        let border = "#38bdf8";
        if (segId === "1") {
          text = "(1) Vệt α tới";
          color = "#bae6fd";
          border = "#38bdf8";
        } else if (segId === "2") {
          text = "(2) Đỉnh";
          color = "#fef08a";
          border = "#facc15";
        } else if (segId === "3") {
          text = identitiesUnlocked ? "(3) Proton ¹₁H" : "(3) Nhánh mảnh dài";
          color = "#fef9c3";
          border = "#eab308";
        } else {
          text = identitiesUnlocked ? "(4) Hạt nhân ¹⁷₈O" : "(4) Nhánh đậm ngắn";
          color = "#ffe4e6";
          border = "#fb7185";
        }

        return (
          <span
            key={pin.id}
            data-blackett-segment-badge={segId}
            style={{
              position: "absolute",
              left: `${pin.xPct}%`,
              top: `${pin.yPct}%`,
              transform: "translate(-50%, -50%)",
              zIndex: 3,
              pointerEvents: "none",
              padding: "2px 8px",
              borderRadius: "6px",
              fontSize: "11px",
              fontWeight: 700,
              background: "rgba(2, 6, 23, 0.9)",
              border: `1.5px solid ${border}`,
              color,
              whiteSpace: "nowrap",
            }}
          >
            {text}
          </span>
        );
      })}
    </>
  );
}

export function BlackettStereoPovOverlay({
  activeRun,
  progress,
  identitiesUnlocked,
}: {
  readonly activeRun: BlackettRunMode;
  readonly progress: number;
  readonly identitiesUnlocked: boolean;
}) {
  const clamped = Math.max(0, Math.min(1, progress));
  const u1 = Math.max(0, Math.min(1, (clamped - 0.02) / 0.34));
  const showVertex = clamped >= 0.38;
  const u3 = Math.max(0, Math.min(1, (clamped - 0.48) / 0.28));
  const u4 = Math.max(0, Math.min(1, (clamped - 0.76) / 0.22));
  const uStraight = Math.max(0, Math.min(1, clamped / 0.92));

  const vx = 104;
  const vy = 76;

  return (
    <div
      data-testid="v3-pov-scope-blackett"
      style={{
        position: "absolute",
        top: "10px",
        right: "10px",
        width: "248px",
        background: "rgba(7, 11, 20, 0.95)",
        border: "1.5px solid #22d3ee",
        borderRadius: "10px",
        padding: "8px 10px",
        zIndex: 6,
        boxShadow: "0 8px 24px rgba(0, 0, 0, 0.65)",
      }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: "6px",
          marginBottom: "6px",
          paddingBottom: "4px",
          borderBottom: "1px solid #1e293b",
        }}
      >
        <span style={{ fontSize: "11px", fontWeight: 800, color: "#67e8f9" }}>
          ◉ Máy ảnh lập thể đỉnh buồng
        </span>
        <span style={{ fontSize: "9.5px", color: "#94a3b8", fontFamily: "monospace" }}>
          1925·N₂
        </span>
      </div>

      <svg
        viewBox="0 0 228 148"
        role="img"
        aria-label="Ảnh chụp bản kính đen trắng tương phản cao từ máy ảnh lập thể đỉnh buồng Blackett"
        style={{
          width: "100%",
          height: "auto",
          display: "block",
          background: "#020409",
          borderRadius: "6px",
          border: "1px solid #1e293b",
        }}
      >
        <defs>
          <clipPath id="blackett-stereo-plate-clip">
            <circle cx={114} cy={74} r={66} />
          </clipPath>
        </defs>

        {/* Velvet-black chamber background */}
        <circle cx={114} cy={74} r={67} fill="#020307" stroke="#d97706" strokeWidth={1.6} />

        {/* Stereoscopic fiducial crosshairs */}
        <line x1={114} y1={10} x2={114} y2={18} stroke="#475569" strokeWidth={1} />
        <line x1={114} y1={130} x2={114} y2={138} stroke="#475569" strokeWidth={1} />
        <line x1={50} y1={74} x2={58} y2={74} stroke="#475569" strokeWidth={1} />
        <line x1={170} y1={74} x2={178} y2={74} stroke="#475569" strokeWidth={1} />

        <g clipPath="url(#blackett-stereo-plate-clip)">
          {activeRun === "straight" ? (
            [42, 58, 74, 90, 106].map((yLane, idx) => (
              <line
                key={yLane}
                x1={52}
                y1={yLane}
                x2={52 + 124 * uStraight}
                y2={yLane}
                stroke={idx === 2 ? "#ffffff" : "rgba(241, 245, 249, 0.52)"}
                strokeWidth={idx === 2 ? 2.8 : 1.5}
                strokeDasharray="1.5 2.2"
                strokeLinecap="round"
              />
            ))
          ) : (
            <>
              {[38, 52, 98, 112].map((yLane) => (
                <line
                  key={yLane}
                  x1={52}
                  y1={yLane}
                  x2={52 + 118 * Math.min(1, clamped / 0.36)}
                  y2={yLane}
                  stroke="rgba(226, 232, 240, 0.34)"
                  strokeWidth={1.3}
                  strokeDasharray="1.5 2.4"
                />
              ))}

              {/* High-contrast white incident α track (1) ending strictly at vertex */}
              {u1 > 0 && (
                <line
                  x1={52}
                  y1={vy}
                  x2={52 + (vx - 52) * u1}
                  y2={vy}
                  stroke="#ffffff"
                  strokeWidth={3.2}
                  strokeDasharray="1.8 1.5"
                  strokeLinecap="round"
                />
              )}

              {/* Collision vertex (2) */}
              {showVertex && (
                <circle cx={vx} cy={vy} r={3.6} fill="#ffffff" stroke="#bae6fd" strokeWidth={1} />
              )}

              {/* Thin long white proton track (3) */}
              {u3 > 0 && (
                <line
                  x1={vx}
                  y1={vy}
                  x2={vx + 68 * u3}
                  y2={vy - 41 * u3}
                  stroke="#f8fafc"
                  strokeWidth={1.5}
                  strokeDasharray="1.4 2.1"
                  strokeLinecap="round"
                />
              )}

              {/* Dense thick short white O-17 recoil track (4) */}
              {u4 > 0 && (
                <line
                  x1={vx}
                  y1={vy}
                  x2={vx + 19 * u4}
                  y2={vy + 40 * u4}
                  stroke="#ffffff"
                  strokeWidth={4.6}
                  strokeLinecap="round"
                />
              )}

              {u1 > 0.5 && (
                <text x={60} y={vy - 7} fill="#e2e8f0" fontSize="8.5" fontWeight="700">
                  (1)
                </text>
              )}
              {showVertex && (
                <text x={vx - 15} y={vy + 13} fill="#fde047" fontSize="8.5" fontWeight="700">
                  (2)
                </text>
              )}
              {u3 > 0.6 && (
                <text x={144} y={32} fill="#f8fafc" fontSize="8.5" fontWeight="700">
                  {identitiesUnlocked ? "(3) p" : "(3)"}
                </text>
              )}
              {u4 > 0.6 && (
                <text x={127} y={118} fill="#f8fafc" fontSize="8.5" fontWeight="700">
                  {identitiesUnlocked ? "(4) ¹⁷O" : "(4)"}
                </text>
              )}
            </>
          )}
        </g>

        <text x={8} y={142} fill="#94a3b8" fontSize="8">
          Nền nhung đen · Vết sương trắng
        </text>
        <text x={220} y={142} textAnchor="end" fill="#67e8f9" fontSize="8" fontFamily="monospace">
          {activeRun === "y_fork" ? "θp=31° θO=65°" : "Lượt 1: α"}
        </text>
      </svg>
    </div>
  );
}
