"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ApparatusViewportV3 } from "../../core/webgl-stage";
import {
  buildHydrogen1s3DCloud,
  THOMSON_MAX_DEFLECTION_DEG,
  type AtomicModelId,
  type ElectronSamplePoint,
} from "../../physics/atomic-models-engine";
import { AtomicModelsFallbackDiagram } from "./AtomicModelsFallbackDiagram";
import {
  buildAtomicModelsScene,
  type AtomicModelsSceneLiveConfig,
} from "./geometry";
import {
  ATOMIC_CAMERA_PRESETS,
  ATOMIC_MODELS_COMPONENTS,
  type AtomicCameraMode,
} from "./parts";

export interface AtomicModelsApparatusV3Props {
  readonly activeModel: AtomicModelId;
  readonly compareSideBySide: boolean;
  readonly showPositiveCharge: boolean;
  readonly samples: readonly ElectronSamplePoint[];
  readonly sampleSessionSeed: number;
  readonly highlightLatest: boolean;
  readonly onInteracted?: () => void;
}

export function AtomicModelsApparatusV3({
  activeModel,
  compareSideBySide,
  showPositiveCharge,
  samples,
  sampleSessionSeed,
  highlightLatest,
  onInteracted,
}: AtomicModelsApparatusV3Props) {
  const modeKey = `${activeModel}:${compareSideBySide}`;
  const [manualCam, setManualCam] = useState<{ mode: AtomicCameraMode; key: string } | null>(null);
  const [cutaway, setCutaway] = useState(false);
  const [selectedPartId, setSelectedPartId] = useState<string | null>(null);
  const [beamRunning, setBeamRunning] = useState(true);

  const cloud3DPoints = useMemo(
    () => buildHydrogen1s3DCloud(samples.length, sampleSessionSeed),
    [samples.length, sampleSessionSeed],
  );

  const derivedCamera: AtomicCameraMode = useMemo(() => {
    if (activeModel === "cloud" && !compareSideBySide) return "cloud_3d";
    if (compareSideBySide) return "twin_overview";
    if (activeModel === "thomson") return "twin_overview";
    return "rutherford_focus";
  }, [activeModel, compareSideBySide]);

  const activeCamera =
    manualCam && manualCam.key === modeKey ? manualCam.mode : derivedCamera;

  const liveConfigRef = useRef<AtomicModelsSceneLiveConfig>({
    activeModel,
    compareSideBySide,
    showPositiveCharge,
    beamRunning,
    highlightLatest,
    cloud3DPoints,
  });

  useEffect(() => {
    liveConfigRef.current = {
      activeModel,
      compareSideBySide,
      showPositiveCharge,
      beamRunning,
      highlightLatest,
      cloud3DPoints,
    };
  }, [activeModel, compareSideBySide, showPositiveCharge, beamRunning, highlightLatest, cloud3DPoints]);

  const buildScene = useCallback(() => buildAtomicModelsScene(liveConfigRef), []);

  const isCloudMode = activeModel === "cloud" && !compareSideBySide;

  return (
    <div style={{ display: "grid", gap: "8px" }}>
      <ApparatusViewportV3
        apparatusId="b21-atomic-models"
        title="Bàn Thí Nghiệm Đối Chứng Hai Buồng Tán Xạ α & Đám Mây Lượng Tử 3D"
        subtitle="Buồng A (Thomson: cầu dương phân bố đều, θ < 0,1°) · Buồng B (Rutherford: hạt nhân tập trung, tán xạ Coulomb & >90°) · Chế độ 3 (Hydrogen 1s)"
        cameraPresets={ATOMIC_CAMERA_PRESETS}
        activeCamera={activeCamera}
        onCameraChange={(cam) => {
          setManualCam({ mode: cam, key: modeKey });
          onInteracted?.();
        }}
        cutaway={cutaway}
        onCutawayChange={(next) => {
          setCutaway(next);
          onInteracted?.();
        }}
        components={ATOMIC_MODELS_COMPONENTS}
        selectedPartId={selectedPartId}
        onSelectPart={(id) => {
          setSelectedPartId(id);
          onInteracted?.();
        }}
        buildScene={buildScene}
        minHeightPx={420}
        statusBadges={
          isCloudMode ? (
            <span
              style={{
                background: "rgba(15, 23, 42, 0.88)",
                border: "1px solid #38bdf8",
                color: "#bae6fd",
                padding: "4px 9px",
                borderRadius: "6px",
                fontSize: "11.5px",
                fontWeight: 700,
              }}
            >
              Chế độ 3 · Đám mây 3D Hydrogen 1s: {samples.length} phép đo vị trí
            </span>
          ) : (
            <>
              <span
                style={{
                  background: "rgba(15, 23, 42, 0.9)",
                  border: "1px solid #38bdf8",
                  color: "#7dd3fc",
                  padding: "4px 9px",
                  borderRadius: "6px",
                  fontSize: "11.5px",
                  fontWeight: 700,
                }}
              >
                Buồng A (Thomson): θ_max ≈ {THOMSON_MAX_DEFLECTION_DEG.toFixed(2)}° (&lt; 0,1°)
              </span>
              <span
                style={{
                  background: "rgba(15, 23, 42, 0.9)",
                  border: "1px solid #fb7185",
                  color: "#fecdd3",
                  padding: "4px 9px",
                  borderRadius: "6px",
                  fontSize: "11.5px",
                  fontWeight: 700,
                }}
              >
                Buồng B (Rutherford): &gt;99% đi thẳng · Có phản xạ &gt;90°
              </span>
            </>
          )
        }
        fallbackDiagram={
          <AtomicModelsFallbackDiagram
            activeModel={activeModel}
            compareSideBySide={compareSideBySide}
            showPositiveCharge={showPositiveCharge}
            samples={samples}
            highlightLatest={highlightLatest}
            selectedPartId={selectedPartId}
            onSelectPart={(id) => {
              setSelectedPartId(id);
              onInteracted?.();
            }}
          />
        }
      />

      {!isCloudMode && (
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "8px", fontSize: "12px", color: "#475569" }}>
          <span>
            Đang bắn đồng thời <strong>340 hạt α liên tục</strong> qua 2 buồng chân không song song để đối chứng góc lệch thực tế.
          </span>
          <button
            type="button"
            onClick={() => {
              setBeamRunning((r) => !r);
              onInteracted?.();
            }}
            style={{
              padding: "4px 10px",
              borderRadius: "6px",
              border: "1px solid #64748b",
              background: beamRunning ? "#0f172a" : "#0284c7",
              color: "#f8fafc",
              fontSize: "12px",
              fontWeight: 600,
              cursor: "pointer",
            }}
          >
            {beamRunning ? "Tạm dừng chùm hạt α" : "Tiếp tục bắn chùm hạt α"}
          </button>
        </div>
      )}
    </div>
  );
}
