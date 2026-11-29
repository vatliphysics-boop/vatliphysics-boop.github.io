"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { usePersistedLabState, useSyncLabProgress } from "../../../lib/use-persisted-lab-state";
import { DigitalMeterStrip } from "../../core/readouts";
import { clampParameter, createSeededRng } from "../../core/types";
import { ApparatusViewportV3 } from "../../core/webgl-stage";
import {
  computeDosimeterHexColor,
  computeWaterPoolShieldingDoseUsvH,
  createInitialCobaltIrradiatorData,
  IRRADIATION_PRODUCT_SPECS,
  stepCobaltIrradiatorData,
  type CobaltIrradiatorData,
  type IrradiationProductId,
} from "../../physics/cobalt-irradiator-engine";
import { CobaltIrradiatorFallbackDiagram } from "./CobaltIrradiatorFallbackDiagram";
import { CobaltPoolPovOverlay } from "./CobaltPoolPovOverlay";
import { buildCobaltIrradiatorScene } from "./geometry";
import {
  COBALT_CAMERA_PRESETS,
  COBALT_IRRADIATOR_COMPONENTS,
  type CobaltCameraMode,
} from "./parts";

export interface CobaltIrradiatorApparatusV3Props {
  readonly onProgress?: (done: boolean) => void;
}

interface PersistedCobaltUiState {
  readonly activeCamera: CobaltCameraMode;
  readonly cutaway: boolean;
  readonly exploded: boolean;
  readonly doseAchieved: boolean;
  readonly interlockVerified: boolean;
}

function parsePersistedCobaltUi(
  raw: unknown,
  fallback: PersistedCobaltUiState,
): PersistedCobaltUiState {
  if (!raw || typeof raw !== "object") return fallback;
  const r = raw as Record<string, unknown>;
  const cam =
    r.activeCamera === "overview" ||
    r.activeCamera === "cutaway" ||
    r.activeCamera === "exploded" ||
    r.activeCamera === "instrument"
      ? r.activeCamera
      : fallback.activeCamera;
  return {
    activeCamera: cam,
    cutaway: typeof r.cutaway === "boolean" ? r.cutaway : fallback.cutaway,
    exploded: typeof r.exploded === "boolean" ? r.exploded : fallback.exploded,
    doseAchieved: Boolean(r.doseAchieved),
    interlockVerified: Boolean(r.interlockVerified),
  };
}

export function CobaltIrradiatorApparatusV3({
  onProgress,
}: CobaltIrradiatorApparatusV3Props) {
  const [persisted, setPersisted, resetPersisted] =
    usePersistedLabState<PersistedCobaltUiState>(
      "b24-cobalt-irradiator-v3",
      {
        activeCamera: "overview",
        cutaway: true,
        exploded: false,
        doseAchieved: false,
        interlockVerified: false,
      },
      parsePersistedCobaltUi,
    );

  const [selectedPartId, setSelectedPartId] = useState<string | null>(null);
  const [data, setData] = useState<CobaltIrradiatorData>(createInitialCobaltIrradiatorData);
  const liveDataRef = useRef<CobaltIrradiatorData>(data);
  const rngRef = useRef(createSeededRng(2026060));

  const done = persisted.doseAchieved && persisted.interlockVerified;
  useSyncLabProgress(done, onProgress);

  const applyDataUpdate = useCallback(
    (updater: (prev: CobaltIrradiatorData) => CobaltIrradiatorData) => {
      const next = updater(liveDataRef.current);
      liveDataRef.current = next;
      setData(next);
    },
    [],
  );

  useEffect(() => {
    let lastMs = performance.now();
    const timer = window.setInterval(() => {
      const now = performance.now();
      const dt = Math.min(0.033, Math.max(0.008, (now - lastMs) / 1000));
      lastMs = now;
      const next = stepCobaltIrradiatorData(liveDataRef.current, dt, rngRef.current);
      liveDataRef.current = next;
      setData(next);
      if (next.dosimeterRatio >= 0.85 && !persisted.doseAchieved) {
        setPersisted((p) => (p.doseAchieved ? p : { ...p, doseAchieved: true }));
      }
    }, 66);
    return () => window.clearInterval(timer);
  }, [persisted.doseAchieved, setPersisted]);

  const buildScene = useCallback(
    (scene: THREE.Scene) => buildCobaltIrradiatorScene(scene, () => liveDataRef.current),
    [],
  );

  const handleProductSelect = (productId: IrradiationProductId) => {
    const targetDoseKgy = IRRADIATION_PRODUCT_SPECS[productId].targetDoseKgy;
    applyDataUpdate((prev) => ({
      ...prev,
      productId,
      targetDoseKgy,
      absorbedDoseKgy: 0,
      dosimeterRatio: 0,
      dosimeterHex: computeDosimeterHexColor(0, targetDoseKgy),
      conveyorPhase: 0.14,
    }));
  };

  const handleToggleInterlock = () => {
    applyDataUpdate((prev) => {
      const nextClosed = !prev.interlockClosed;
      const tripped = !nextClosed && (prev.hoistCommandUp || prev.sourceHoistPct > 0);
      return {
        ...prev,
        interlockClosed: nextClosed,
        hoistCommandUp: nextClosed ? prev.hoistCommandUp : false,
        interlockAlarmLatched: tripped ? true : nextClosed ? false : prev.interlockAlarmLatched,
      };
    });
    setPersisted((p) => ({ ...p, interlockVerified: true }));
  };

  const handleToggleHoist = () => {
    applyDataUpdate((prev) => {
      if (!prev.interlockClosed) {
        return {
          ...prev,
          hoistCommandUp: false,
          interlockAlarmLatched: true,
        };
      }
      return {
        ...prev,
        hoistCommandUp: !prev.hoistCommandUp,
        interlockAlarmLatched: false,
      };
    });
  };

  const handleReset = () => {
    rngRef.current = createSeededRng(2026060);
    const fresh = createInitialCobaltIrradiatorData();
    liveDataRef.current = fresh;
    setData(fresh);
    resetPersisted();
  };

  const productSpec = IRRADIATION_PRODUCT_SPECS[data.productId];

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
      <ApparatusViewportV3
        apparatusId="b24-cobalt-irradiator"
        title="Buồng Chiếu Xạ Công Nghiệp ⁶⁰Co Khử Trùng Y Tế & Bảo Quản Nông Sản 3D"
        subtitle="Mê cung bê tông 1,8 m, bể nước 6 m Cherenkov, liên động an toàn Interlock, nhãn liều kế kGy và cổng GM 0 Bq dư"
        cameraPresets={COBALT_CAMERA_PRESETS}
        activeCamera={persisted.activeCamera}
        onCameraChange={(mode) => setPersisted((p) => ({ ...p, activeCamera: mode }))}
        cutaway={persisted.cutaway}
        onCutawayChange={(cut) => setPersisted((p) => ({ ...p, cutaway: cut }))}
        exploded={persisted.exploded}
        onExplodedChange={(exp) => setPersisted((p) => ({ ...p, exploded: exp }))}
        components={COBALT_IRRADIATOR_COMPONENTS}
        selectedPartId={selectedPartId}
        onSelectPart={setSelectedPartId}
        buildScene={buildScene}
        povTitle="Camera Bể nguồn Cherenkov & Nhãn Dosimeter kGy"
        renderPovOverlay={() => (
          <CobaltPoolPovOverlay data={data} targetDoseKgy={productSpec.targetDoseKgy} />
        )}
        fallbackDiagram={
          <CobaltIrradiatorFallbackDiagram
            data={data}
            selectedPartId={selectedPartId}
            onSelectPart={setSelectedPartId}
            onSelectProduct={handleProductSelect}
          />
        }
        statusBadges={
          <>
            <span
              style={{
                background: data.interlockClosed
                  ? "rgba(20, 83, 45, 0.92)"
                  : "rgba(185, 28, 28, 0.94)",
                border: `1px solid ${data.interlockClosed ? "#4ade80" : "#fca5a5"}`,
                padding: "4px 9px",
                borderRadius: "999px",
                fontSize: "11.5px",
                fontWeight: 700,
                color: "#f8fafc",
              }}
            >
              {data.interlockClosed
                ? `Interlock: KHÓA AN TOÀN · Nguồn ⁶⁰Co nâng ${data.sourceHoistPct.toFixed(0)}%`
                : `CẢNH BÁO CỬA MỞ: Nhả khẩn cấp nguồn xuống bể (${data.sourceHoistPct.toFixed(0)}%)`}
            </span>
            <span
              style={{
                background: "rgba(15, 23, 42, 0.9)",
                border: "1px solid #38bdf8",
                padding: "4px 9px",
                borderRadius: "999px",
                fontSize: "11.5px",
                color: "#e0f2fe",
                display: "inline-flex",
                alignItems: "center",
                gap: "6px",
              }}
            >
              <span
                style={{
                  width: "11px",
                  height: "11px",
                  borderRadius: "2px",
                  background: data.dosimeterHex,
                  border: "1px solid #ffffff",
                  display: "inline-block",
                }}
              />
              Nhãn liều kế: {data.absorbedDoseKgy.toFixed(2)} / {productSpec.targetDoseKgy} kGy
            </span>
            <span
              style={{
                background: "rgba(15, 23, 42, 0.9)",
                border: "1px solid #22c55e",
                padding: "4px 9px",
                borderRadius: "999px",
                fontSize: "11.5px",
                color: "#86efac",
                fontWeight: 700,
              }}
            >
              Cổng ra GM: {data.residualActivityBq} Bq dư (Nền tự nhiên {data.gmPortalBackgroundCps} cps)
            </span>
          </>
        }
      />

      <DigitalMeterStrip
        items={[
          {
            label: "Liều hấp thụ kiện hàng",
            value: data.absorbedDoseKgy.toFixed(2),
            unit: `/ ${productSpec.targetDoseKgy} kGy`,
            tone: data.dosimeterRatio >= 0.9 ? "ok" : "accent",
          },
          {
            label: "Suất liều mặt bể nước",
            value: data.poolSurfaceDoseUsvH.toFixed(2),
            unit: "µSv/h",
            tone: "ok",
          },
          {
            label: "Suất liều hành lang ngoài",
            value: data.exteriorCorridorDoseUsvH.toFixed(2),
            unit: "µSv/h",
            tone: "ok",
          },
          {
            label: "Hoạt độ phóng xạ dư SP",
            value: `${data.residualActivityBq}`,
            unit: "Bq (Không nhiễm xạ)",
            tone: "ok",
          },
        ]}
      />

      <div
        style={{
          background: "#0f172a",
          border: "1px solid #1e293b",
          borderRadius: "12px",
          padding: "14px",
          color: "#f8fafc",
          display: "flex",
          flexDirection: "column",
          gap: "12px",
        }}
      >
        <div style={{ display: "flex", flexWrap: "wrap", gap: "8px", alignItems: "center" }}>
          <span style={{ fontSize: "12px", color: "#94a3b8", fontWeight: 600 }}>
            Quy trình chiếu xạ tiêu chuẩn:
          </span>
          {(["sprout_seed", "dragon_fruit", "surgical_kit"] as const).map((pid) => {
            const spec = IRRADIATION_PRODUCT_SPECS[pid];
            const active = data.productId === pid;
            return (
              <button
                key={pid}
                type="button"
                data-testid={`cobalt-preset-${pid}`}
                onClick={() => handleProductSelect(pid)}
                style={{
                  padding: "6px 11px",
                  borderRadius: "8px",
                  fontSize: "12px",
                  fontWeight: active ? 700 : 500,
                  cursor: "pointer",
                  border: active ? "1px solid #38bdf8" : "1px solid #334155",
                  background: active ? "#0284c7" : "#1e293b",
                  color: "#f8fafc",
                }}
              >
                {spec.nameVi} ({spec.doseRangeLabelVi})
              </button>
            );
          })}
        </div>

        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
            gap: "12px",
            alignItems: "center",
          }}
        >
          <label style={{ fontSize: "12px" }}>
            <div style={{ display: "flex", justifyContent: "space-between" }}>
              <span>Hoạt độ khung nguồn ⁶⁰Co</span>
              <strong style={{ color: "#38bdf8" }}>{data.sourceActivityKci} kCi</strong>
            </div>
            <input
              type="range"
              min={200}
              max={1500}
              step={50}
              value={data.sourceActivityKci}
              onChange={(e) => {
                const act = clampParameter(Number(e.target.value), 200, 1500);
                applyDataUpdate((prev) => ({
                  ...prev,
                  sourceActivityKci: act,
                  poolSurfaceDoseUsvH: computeWaterPoolShieldingDoseUsvH(act, prev.waterCoverDepthM),
                }));
              }}
              style={{ width: "100%", marginTop: "4px" }}
            />
            <div style={{ fontSize: "11px", color: "#94a3b8" }}>
              Phát 2 tia γ 1,17 &amp; 1,33 MeV · T₁/₂ = 5,27 năm
            </div>
          </label>

          <label style={{ fontSize: "12px" }}>
            <div style={{ display: "flex", justifyContent: "space-between" }}>
              <span>Tốc độ băng tải treo Monorail</span>
              <strong style={{ color: "#fbbf24" }}>{data.conveyorSpeedPct}%</strong>
            </div>
            <input
              type="range"
              min={40}
              max={150}
              step={10}
              value={data.conveyorSpeedPct}
              onChange={(e) => {
                const spd = clampParameter(Number(e.target.value), 40, 150);
                applyDataUpdate((prev) => ({ ...prev, conveyorSpeedPct: spd }));
              }}
              style={{ width: "100%", marginTop: "4px" }}
            />
            <div style={{ fontSize: "11px", color: "#94a3b8" }}>
              Giảm tốc độ băng tải giúp tăng thời gian lưu và liều hấp thụ kGy
            </div>
          </label>

          <div style={{ display: "flex", flexWrap: "wrap", gap: "8px" }}>
            <button
              type="button"
              data-testid="cobalt-hoist-btn"
              onClick={handleToggleHoist}
              style={{
                padding: "7px 12px",
                borderRadius: "8px",
                fontSize: "12px",
                fontWeight: 700,
                cursor: "pointer",
                border: data.hoistCommandUp ? "1px solid #f59e0b" : "1px solid #22c55e",
                background: data.hoistCommandUp ? "#92400e" : "#15803d",
                color: "#ffffff",
              }}
            >
              {data.hoistCommandUp ? "Hạ nguồn ⁶⁰Co xuống bể" : "Nâng khung nguồn ⁶⁰Co"}
            </button>

            <button
              type="button"
              data-testid="cobalt-interlock-btn"
              onClick={handleToggleInterlock}
              style={{
                padding: "7px 12px",
                borderRadius: "8px",
                fontSize: "12px",
                fontWeight: 700,
                cursor: "pointer",
                border: data.interlockClosed ? "1px solid #ef4444" : "1px solid #4ade80",
                background: data.interlockClosed ? "#7f1d1d" : "#14532d",
                color: "#f8fafc",
              }}
            >
              {data.interlockClosed
                ? "Mở cửa Interlock (Thử ngắt an toàn)"
                : "Đóng khóa cửa Interlock"}
            </button>

            <button
              type="button"
              onClick={handleReset}
              style={{
                padding: "7px 10px",
                borderRadius: "8px",
                fontSize: "12px",
                cursor: "pointer",
                border: "1px solid #334155",
                background: "#1e293b",
                color: "#cbd5e1",
              }}
            >
              Đặt lại
            </button>
          </div>
        </div>

        <div
          style={{
            fontSize: "12px",
            color: "#cbd5e1",
            borderTop: "1px solid #1e293b",
            paddingTop: "8px",
            display: "flex",
            justifyContent: "space-between",
            flexWrap: "wrap",
            gap: "8px",
          }}
        >
          <span>
            <strong style={{ color: "#38bdf8" }}>Mục tiêu sinh học:</strong> {productSpec.biologicalGoalVi}. Vì E_γ ≤ 1,33 MeV nhỏ hơn nhiều ngưỡng phản ứng quang hạt nhân, sản phẩm{" "}
            <strong style={{ color: "#4ade80" }}>hoàn toàn không nhiễm phóng xạ (0 Bq dư)</strong>.
          </span>
          <span style={{ color: done ? "#4ade80" : "#fbbf24", fontWeight: 600 }}>
            {done
              ? "Đã kiểm chứng liều kGy, khóa liên động & 0 Bq dư"
              : "Nhiệm vụ: Nâng nguồn chiếu đủ liều đổi màu Đỏ và thử mở cửa Interlock"}
          </span>
        </div>
      </div>
    </div>
  );
}

export default CobaltIrradiatorApparatusV3;
