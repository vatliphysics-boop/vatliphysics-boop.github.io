"use client";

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
  readonly canUseWebGL: boolean;
  readonly onResetCamera: () => void;
}

export function BlackettStageToolbar({
  cameraMode,
  onCameraModeChange,
  cutaway,
  onCutawayChange,
  canUseWebGL,
  onResetCamera,
}: BlackettStageToolbarProps) {
  return (
    <div
      style={{
        position: "absolute",
        top: "10px",
        left: "10px",
        right: "10px",
        zIndex: 5,
        display: "flex",
        flexWrap: "wrap",
        gap: "6px",
      }}
    >
      {BLACKETT_CAMERA_PRESETS.map((preset) => {
        const active = cameraMode === preset.mode;
        return (
          <button
            key={preset.mode}
            type="button"
            data-blackett-camera-preset={preset.mode}
            aria-pressed={active}
            onClick={() => onCameraModeChange(preset.mode)}
            style={{
              padding: "6px 11px",
              minHeight: "34px",
              fontSize: "12.5px",
              fontWeight: 700,
              borderRadius: "7px",
              border: active ? "1.5px solid #38bdf8" : "1px solid rgba(148,163,184,0.45)",
              background: active ? "rgba(3, 105, 161, 0.92)" : "rgba(15, 23, 42, 0.84)",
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
        aria-pressed={cutaway}
        onClick={() => onCutawayChange(!cutaway)}
        style={{
          padding: "6px 11px",
          minHeight: "34px",
          fontSize: "12.5px",
          fontWeight: 700,
          borderRadius: "7px",
          border: cutaway ? "1.5px solid #f59e0b" : "1px solid rgba(148,163,184,0.45)",
          background: cutaway ? "rgba(120, 53, 15, 0.92)" : "rgba(15, 23, 42, 0.84)",
          color: cutaway ? "#fef3c7" : "#e2e8f0",
          cursor: "pointer",
        }}
      >
        {cutaway ? "Mặt cắt vỏ buồng: BẬT" : "Mặt cắt vỏ buồng"}
      </button>

      {canUseWebGL && (
        <button
          type="button"
          data-blackett-reset-camera-btn
          onClick={onResetCamera}
          style={{
            padding: "6px 10px",
            minHeight: "34px",
            fontSize: "12px",
            fontWeight: 600,
            borderRadius: "7px",
            border: "1px solid rgba(148,163,184,0.4)",
            background: "rgba(15, 23, 42, 0.78)",
            color: "#cbd5e1",
            cursor: "pointer",
          }}
        >
          Đặt lại góc nhìn
        </button>
      )}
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
                fontSize: "11.5px",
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
              fontSize: "11.5px",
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
