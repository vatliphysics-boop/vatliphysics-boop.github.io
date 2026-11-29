"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ApparatusViewportV3 } from "../../core/webgl-stage";
import {
  buildHydrogen1s3DCloud,
  summarizeElectronSamples,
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

  const sampleStats = useMemo(() => summarizeElectronSamples(samples), [samples]);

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

  const renderPovOverlay = useCallback(() => {
    if (isCloudMode) {
      return (
        <div style={{ display: "grid", gap: "6px", fontSize: "11px", color: "#e2e8f0" }}>
          <svg viewBox="0 0 236 108" style={{ width: "100%", height: "auto", display: "block" }}>
            <rect x="2" y="2" width="232" height="104" rx="6" fill="#04101e" stroke="#1e293b" />
            <text x="12" y="18" fill="#7dd3fc" fontSize="9.8" fontWeight="700">
              Phân bố xác suất bán kính P(r) = (4r²/a₀³)·e⁻²ʳ/ᵃ⁰
            </text>
            <line x1="26" y1="84" x2="222" y2="84" stroke="#334155" />
            <line x1="26" y1="26" x2="26" y2="84" stroke="#334155" />
            <path
              d="M 26 84 Q 58 22 84 34 T 156 72 T 220 83"
              fill="rgba(56, 189, 248, 0.22)"
              stroke="#38bdf8"
              strokeWidth="2"
            />
            <line x1="84" y1="26" x2="84" y2="84" stroke="#fde047" strokeWidth="1.1" strokeDasharray="3 2" />
            <text x="84" y="97" textAnchor="middle" fill="#fde047" fontSize="9.5" fontWeight="700">
              1a₀ (đỉnh)
            </text>
            <text x="148" y="97" textAnchor="middle" fill="#94a3b8" fontSize="9">
              2a₀
            </text>
          </svg>
          <div style={{ display: "flex", justifyContent: "space-between", color: "#bae6fd" }}>
            <span>Tổng mẫu: <strong>{sampleStats.total}</strong></span>
            <span>Trong 1a₀: <strong>{sampleStats.innerPercent}%</strong></span>
          </div>
        </div>
      );
    }

    return (
      <div style={{ display: "grid", gap: "6px", fontSize: "11px", color: "#e2e8f0" }}>
        <svg viewBox="0 0 236 112" style={{ width: "100%", height: "auto", display: "block" }}>
          {/* Left Eyepiece: Thomson */}
          <circle cx="58" cy="52" r="42" fill="#041910" stroke="#7dd3fc" strokeWidth="2" />
          <line x1="18" y1="52" x2="98" y2="52" stroke="#14532d" strokeWidth="0.9" />
          <line x1="58" y1="12" x2="58" y2="92" stroke="#14532d" strokeWidth="0.9" />
          {/* Tight cluster strictly at 0 deg (< 0.1 deg) */}
          <circle cx="58" cy="52" r="9" fill="#4ade80" fillOpacity="0.35" />
          <circle cx="58" cy="52" r="4.2" fill="#dcfce7" />
          <circle cx="56" cy="50.5" r="2.2" fill="#86efac" />
          <circle cx="60" cy="53.2" r="2.2" fill="#86efac" />
          <text x="58" y="106" textAnchor="middle" fill="#7dd3fc" fontSize="9.8" fontWeight="700">
            A · Thomson (&lt;0,1°)
          </text>

          {/* Right Eyepiece: Rutherford */}
          <circle cx="178" cy="52" r="42" fill="#041910" stroke="#fb7185" strokeWidth="2" />
          <line x1="138" y1="52" x2="218" y2="52" stroke="#14532d" strokeWidth="0.9" />
          <line x1="178" y1="12" x2="178" y2="92" stroke="#14532d" strokeWidth="0.9" />
          <circle cx="178" cy="52" r="24" fill="none" stroke="#14532d" strokeWidth="0.8" strokeDasharray="3 3" />
          {/* Forward 0 deg + Wide Coulomb + >90 deg backscatter flashes */}
          <circle cx="178" cy="52" r="7.5" fill="#4ade80" fillOpacity="0.38" />
          <circle cx="178" cy="52" r="3.6" fill="#dcfce7" />
          <circle cx="196" cy="36" r="3.2" fill="#fde047" />
          <circle cx="158" cy="68" r="2.8" fill="#fde047" />
          <circle cx="146" cy="34" r="4.2" fill="#fb7185" stroke="#fecdd3" strokeWidth="0.9" />
          <text x="178" y="106" textAnchor="middle" fill="#fda4af" fontSize="9.8" fontWeight="700">
            B · Rutherford (có &gt;90°)
          </text>
        </svg>
        <div style={{ color: "#bbf7d0", lineHeight: 1.35 }}>
          Buồng A tụ 100% ở tâm 0°; Buồng B lóe thêm tia góc rộng và tia dội ngược &gt; 90°!
        </div>
      </div>
    );
  }, [isCloudMode, sampleStats.innerPercent, sampleStats.total]);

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
        povTitle="Thị kính đối chứng vết lóe Thomson vs Rutherford"
        renderPovOverlay={renderPovOverlay}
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
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: "8px",
            fontSize: "12px",
            color: "#475569",
          }}
        >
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
