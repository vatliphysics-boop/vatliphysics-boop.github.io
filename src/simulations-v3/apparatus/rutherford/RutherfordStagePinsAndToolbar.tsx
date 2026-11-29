"use client";

import type { MutableRefObject } from "react";
import { useState } from "react";
import { CAMERA_PRESETS, type CameraMode } from "../../core/CameraPresets";
import type { ObserverPositionSummary } from "./parts";

const PRIMARY_CAMERA_MODES: readonly CameraMode[] = [
  "orbit",
  "cutaway",
  "instrument",
  "top",
  "exploded",
];

export function RutherfordProjectedPins({
  labelElsRef,
  show3DPins,
  showBeam,
  showScintillation,
  beamMode,
  cameraMode,
  activeCorePartId,
  selectedPartId,
  observerAngleDeg,
  hasReachedScreen,
  scatteringAngleDeg,
  onSelectPart,
}: {
  readonly labelElsRef: MutableRefObject<Record<string, HTMLDivElement | HTMLButtonElement | null>>;
  readonly show3DPins: boolean;
  readonly showBeam: boolean;
  readonly showScintillation: boolean;
  readonly beamMode: "single" | "continuous";
  readonly cameraMode: CameraMode;
  readonly activeCorePartId: string | null;
  readonly selectedPartId: string | null;
  readonly observerAngleDeg: number;
  readonly hasReachedScreen: boolean;
  readonly scatteringAngleDeg: number | null;
  readonly onSelectPart: (partId: string | null) => void;
}) {
  return (
    <div
      aria-hidden={!show3DPins && !showBeam}
      style={{ position: "absolute", inset: 0, pointerEvents: "none", overflow: "hidden" }}
    >
      {(
        [
          { key: "R", partId: "alpha-source", text: "R · Nguồn hạt α", accent: "#fbbf24" },
          { key: "D", partId: "gold-foil", text: "D · Lá vàng", accent: "#fde047" },
          { key: "S", partId: "scintillation-screen", text: "S · Màn huỳnh quang", accent: "#4ade80" },
          { key: "M", partId: "rotating-microscope", text: `M · Kính (${observerAngleDeg}°)`, accent: "#38bdf8" },
        ] as const
      ).map((pin) => {
        const selected = activeCorePartId === pin.partId;
        return (
          <button
            key={pin.key}
            ref={(el) => {
              labelElsRef.current[pin.key] = el;
            }}
            type="button"
            data-3d-pin={pin.key}
            onClick={() => onSelectPart(selectedPartId === pin.partId ? null : pin.partId)}
            style={{
              position: "absolute",
              left: 0,
              top: 0,
              display: show3DPins && cameraMode !== "instrument" ? "inline-flex" : "none",
              alignItems: "center",
              gap: "4px",
              padding: "3px 8px",
              borderRadius: "999px",
              border: selected ? "2px solid #22d3ee" : `1px solid ${pin.accent}`,
              background: selected ? "rgba(8, 47, 73, 0.94)" : "rgba(15, 23, 42, 0.86)",
              color: "#f8fafc",
              fontSize: "11.5px",
              fontWeight: 700,
              whiteSpace: "nowrap",
              cursor: "pointer",
              opacity: 0,
            }}
          >
            <span style={{ width: "7px", height: "7px", borderRadius: "50%", background: pin.accent }} />
            {pin.text}
          </button>
        );
      })}

      <div
        ref={(el) => {
          labelElsRef.current.pos1 = el;
        }}
        data-3d-pos-marker="1"
        style={{
          position: "absolute",
          left: 0,
          top: 0,
          display: show3DPins && cameraMode !== "instrument" ? "block" : "none",
          padding: "2px 7px",
          borderRadius: "4px",
          background: "rgba(20, 83, 45, 0.92)",
          border: "1px solid #4ade80",
          color: "#bbf7d0",
          fontSize: "11px",
          fontWeight: 700,
          whiteSpace: "nowrap",
          opacity: 0,
        }}
      >
        Vị trí (1) · 0° (gần hướng tới)
      </div>

      <div
        ref={(el) => {
          labelElsRef.current.pos2 = el;
        }}
        data-3d-pos-marker="2"
        style={{
          position: "absolute",
          left: 0,
          top: 0,
          display: show3DPins && cameraMode !== "instrument" ? "block" : "none",
          padding: "2px 7px",
          borderRadius: "4px",
          background: "rgba(136, 19, 55, 0.92)",
          border: "1px solid #fb7185",
          color: "#fecdd3",
          fontSize: "11px",
          fontWeight: 700,
          whiteSpace: "nowrap",
          opacity: 0,
        }}
      >
        Vị trí (2) · &gt; 90° (góc lớn)
      </div>

      <div
        ref={(el) => {
          labelElsRef.current.hitFlash = el;
        }}
        data-scintillation-flash-label={beamMode === "single" && showScintillation && hasReachedScreen ? "visible" : "hidden"}
        style={{
          position: "absolute",
          left: 0,
          top: 0,
          display: beamMode === "single" && showScintillation && hasReachedScreen ? "block" : "none",
          padding: "3px 8px",
          borderRadius: "4px",
          background: "rgba(5, 46, 22, 0.92)",
          border: "1.5px solid #4ade80",
          color: "#86efac",
          fontSize: "11.5px",
          fontWeight: 700,
          whiteSpace: "nowrap",
          opacity: 0,
        }}
      >
        ✦ Đốm lóe trên màn S
      </div>

      <div
        ref={(el) => {
          labelElsRef.current.trajectory = el;
        }}
        data-explanatory-label="trajectory"
        style={{
          position: "absolute",
          left: 0,
          top: 0,
          display: beamMode === "single" && showBeam ? "block" : "none",
          padding: "3px 8px",
          borderRadius: "4px",
          background: "rgba(12, 74, 110, 0.94)",
          border: "1px solid #38bdf8",
          color: "#e0f2fe",
          fontSize: "11.5px",
          fontWeight: 700,
          whiteSpace: "nowrap",
          opacity: 0,
        }}
      >
        Mô hình giải thích: Đường đi hạt α
      </div>

      <div
        ref={(el) => {
          labelElsRef.current.angle = el;
        }}
        data-explanatory-label="angle"
        style={{
          position: "absolute",
          left: 0,
          top: 0,
          display: beamMode === "single" && showBeam && scatteringAngleDeg !== null ? "block" : "none",
          padding: "3px 8px",
          borderRadius: "4px",
          background: "rgba(120, 53, 15, 0.94)",
          border: "1px solid #fbbf24",
          color: "#fef08a",
          fontSize: "11.5px",
          fontWeight: 700,
          whiteSpace: "nowrap",
          opacity: 0,
        }}
      >
        {scatteringAngleDeg !== null
          ? `Mô hình giải thích: Góc lệch θ = ${scatteringAngleDeg.toFixed(1)}°`
          : "Mô hình giải thích: Góc lệch θ"}
      </div>
    </div>
  );
}

export function RutherfordStageToolbarAndFooter({
  cameraMode,
  cutawayShell,
  effectiveCutaway,
  isFallbackActive,
  observerSummary,
  onCameraModeChange,
  onCutawayShellChange,
}: {
  readonly cameraMode: CameraMode;
  readonly cutawayShell: boolean;
  readonly effectiveCutaway: boolean;
  readonly isFallbackActive: boolean;
  readonly observerSummary: ObserverPositionSummary;
  readonly onCameraModeChange: (mode: CameraMode) => void;
  readonly onCutawayShellChange: (cutaway: boolean) => void;
}) {
  const [showMoreCameras, setShowMoreCameras] = useState(false);
  const primaryPresets = CAMERA_PRESETS.filter((p) => PRIMARY_CAMERA_MODES.includes(p.mode));
  const secondaryPresets = CAMERA_PRESETS.filter((p) => !PRIMARY_CAMERA_MODES.includes(p.mode));

  return (
    <>
      <div
        style={{
          position: "absolute",
          top: "10px",
          left: "10px",
          right: "10px",
          display: "flex",
          gap: "6px",
          flexWrap: "wrap",
          alignItems: "center",
          zIndex: 3,
        }}
      >
        {primaryPresets.map((preset) => (
          <button
            key={preset.mode}
            type="button"
            data-camera-preset={preset.mode}
            onClick={() => {
              onCameraModeChange(preset.mode);
              if (preset.mode === "cutaway") onCutawayShellChange(true);
            }}
            title={preset.description}
            style={{
              padding: "6px 10px",
              fontSize: "12px",
              fontWeight: 600,
              borderRadius: "6px",
              border: cameraMode === preset.mode ? "1px solid #22d3ee" : "1px solid rgba(255,255,255,0.28)",
              background: cameraMode === preset.mode ? "rgba(8, 145, 178, 0.42)" : "rgba(10, 15, 28, 0.82)",
              color: cameraMode === preset.mode ? "#a5f3fc" : "#f1f5f9",
              cursor: "pointer",
              minHeight: "34px",
            }}
          >
            {preset.nameVi}
          </button>
        ))}

        <button
          type="button"
          data-testid="rutherford-cutaway-toggle"
          aria-pressed={effectiveCutaway}
          onClick={() => {
            if (cameraMode === "cutaway") {
              onCameraModeChange("orbit");
              onCutawayShellChange(false);
            } else {
              onCutawayShellChange(!cutawayShell);
            }
          }}
          style={{
            padding: "6px 10px",
            fontSize: "12px",
            fontWeight: 700,
            borderRadius: "6px",
            border: effectiveCutaway ? "1px solid #f59e0b" : "1px solid rgba(255,255,255,0.28)",
            background: effectiveCutaway ? "rgba(120, 53, 15, 0.88)" : "rgba(15, 23, 42, 0.82)",
            color: effectiveCutaway ? "#fef3c7" : "#e2e8f0",
            cursor: "pointer",
            minHeight: "34px",
          }}
        >
          {effectiveCutaway ? "Mặt cắt vỏ che: BẬT" : "Mặt cắt vỏ che: TẮT"}
        </button>

        <button
          type="button"
          data-testid="v3-exploded-rutherford"
          aria-pressed={cameraMode === "exploded"}
          onClick={() =>
            onCameraModeChange(cameraMode === "exploded" ? "orbit" : "exploded")
          }
          style={{
            padding: "6px 10px",
            fontSize: "12px",
            fontWeight: 700,
            borderRadius: "6px",
            border: cameraMode === "exploded" ? "1px solid #22d3ee" : "1px solid rgba(255,255,255,0.28)",
            background: cameraMode === "exploded" ? "rgba(14, 116, 144, 0.88)" : "rgba(15, 23, 42, 0.82)",
            color: cameraMode === "exploded" ? "#ecfeff" : "#e2e8f0",
            cursor: "pointer",
            minHeight: "34px",
          }}
        >
          {cameraMode === "exploded" ? "Tách rời linh kiện: BẬT" : "Tách rời linh kiện"}
        </button>

        <button
          type="button"
          onClick={() => setShowMoreCameras((v) => !v)}
          aria-expanded={showMoreCameras}
          style={{
            padding: "6px 10px",
            fontSize: "12px",
            borderRadius: "6px",
            border: "1px solid rgba(255,255,255,0.25)",
            background: "rgba(15, 23, 42, 0.78)",
            color: "#cbd5e1",
            cursor: "pointer",
            minHeight: "34px",
          }}
        >
          {showMoreCameras ? "Thu gọn góc phụ" : "+ Góc nhìn khác"}
        </button>

        {showMoreCameras &&
          secondaryPresets.map((preset) => (
            <button
              key={preset.mode}
              type="button"
              data-camera-preset={preset.mode}
              onClick={() => onCameraModeChange(preset.mode)}
              title={preset.description}
              style={{
                padding: "5px 9px",
                fontSize: "11.5px",
                borderRadius: "6px",
                border: cameraMode === preset.mode ? "1px solid #22d3ee" : "1px solid rgba(255,255,255,0.2)",
                background: cameraMode === preset.mode ? "rgba(8, 145, 178, 0.42)" : "rgba(10, 15, 28, 0.78)",
                color: cameraMode === preset.mode ? "#a5f3fc" : "#e2e8f0",
                cursor: "pointer",
                minHeight: "32px",
              }}
            >
              {preset.nameVi}
            </button>
          ))}
      </div>

      <div
        style={{
          position: "absolute",
          bottom: "10px",
          left: "10px",
          right: "10px",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: "8px",
          pointerEvents: "none",
          zIndex: 3,
        }}
      >
        <span
          style={{
            padding: "5px 10px",
            borderRadius: "6px",
            background: "rgba(10, 15, 28, 0.85)",
            border: "1px solid rgba(148, 163, 184, 0.3)",
            color: "#e2e8f0",
            fontSize: "12px",
          }}
        >
          Kính M đang đặt tại: <strong style={{ color: "#86efac" }}>{observerSummary.shortBadge}</strong>
        </span>
        <span
          style={{
            padding: "5px 10px",
            borderRadius: "6px",
            background: "rgba(10, 15, 28, 0.82)",
            color: "#cbd5e1",
            fontSize: "11.5px",
          }}
        >
          {isFallbackActive
            ? "Sơ đồ dự phòng tương tác · Chạm linh kiện R–D–S–M để làm nổi & đọc công dụng"
            : "Kéo để xoay 360° · Cuộn để zoom · Chạm linh kiện để đọc công dụng"}
        </span>
      </div>
    </>
  );
}
