"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { usePersistedLabState, useSyncLabProgress } from "../../../lib/use-persisted-lab-state";
import { DigitalMeterStrip } from "../../core/readouts";
import { clampParameter } from "../../core/types";
import { ApparatusViewportV3 } from "../../core/webgl-stage";
import {
  createInitialPwrPlantData,
  PWR_PARAM_SPECS,
  stepPwrPlantData,
  type PwrFocusMode,
  type PwrPlantData,
} from "../../physics/pwr-plant-engine";
import { buildPwrPlantScene } from "./geometry";
import {
  PWR_CAMERA_PRESETS,
  PWR_PLANT_COMPONENTS,
  type PwrCameraMode,
} from "./parts";
import { PwrPlantFallbackDiagram } from "./PwrPlantFallbackDiagram";
import { PwrScadaPovOverlay } from "./PwrScadaPovOverlay";

export interface PwrPlantApparatusV3Props {
  readonly initialFocus?: PwrFocusMode;
  readonly onProgress?: (done: boolean) => void;
}

interface PersistedPwrUiState {
  readonly activeCamera: PwrCameraMode;
  readonly cutaway: boolean;
  readonly exploded: boolean;
  readonly rodMoved: boolean;
  readonly scramTested: boolean;
  readonly loadTested: boolean;
}

function parsePersistedPwrUi(raw: unknown, fallback: PersistedPwrUiState): PersistedPwrUiState {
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
    rodMoved: Boolean(r.rodMoved),
    scramTested: Boolean(r.scramTested),
    loadTested: Boolean(r.loadTested),
  };
}

export function PwrPlantApparatusV3({
  initialFocus = "energy_chain",
  onProgress,
}: PwrPlantApparatusV3Props) {
  const defaultCamera: PwrCameraMode = initialFocus === "reactor_control" ? "cutaway" : "overview";
  const [persisted, setPersisted, resetPersisted] = usePersistedLabState<PersistedPwrUiState>(
    `b24-pwr-plant-v3-${initialFocus}`,
    {
      activeCamera: defaultCamera,
      cutaway: true,
      exploded: false,
      rodMoved: false,
      scramTested: false,
      loadTested: false,
    },
    parsePersistedPwrUi,
  );

  const [selectedPartId, setSelectedPartId] = useState<string | null>(null);
  const [running, setRunning] = useState(true);
  const [data, setData] = useState<PwrPlantData>(createInitialPwrPlantData);
  const liveDataRef = useRef<PwrPlantData>(data);

  const done =
    initialFocus === "reactor_control"
      ? persisted.rodMoved && persisted.scramTested
      : persisted.loadTested && (persisted.rodMoved || persisted.scramTested);
  useSyncLabProgress(done, onProgress);

  const applyDataUpdate = useCallback((updater: (prev: PwrPlantData) => PwrPlantData) => {
    const next = updater(liveDataRef.current);
    liveDataRef.current = next;
    setData(next);
  }, []);

  useEffect(() => {
    if (!running) return;
    let lastMs = performance.now();
    const timer = window.setInterval(() => {
      const now = performance.now();
      const elapsed = (now - lastMs) / 1000;
      lastMs = now;
      let cur = liveDataRef.current;
      let rem = Math.min(elapsed, 0.12);
      while (rem > 0.001) {
        const step = Math.min(rem, 0.033);
        cur = stepPwrPlantData(cur, step);
        rem -= step;
      }
      liveDataRef.current = cur;
      setData(cur);
    }, 66);
    return () => window.clearInterval(timer);
  }, [running]);

  const buildScene = useCallback(
    (scene: THREE.Scene) => buildPwrPlantScene(scene, () => liveDataRef.current),
    [],
  );

  const handleRodSlider = (val: number) => {
    const clamped = clampParameter(val, 0, 100);
    applyDataUpdate((prev) => ({
      ...prev,
      autoRegulate: false,
      scramActive: false,
      commandedRodPct: clamped,
    }));
    setPersisted((p) => ({ ...p, rodMoved: true }));
  };

  const handlePumpSlider = (val: number) => {
    const clamped = clampParameter(val, 50, 120);
    applyDataUpdate((prev) => ({ ...prev, coolantPumpPct: clamped }));
    setPersisted((p) => ({ ...p, loadTested: true }));
  };

  const handleGridDemand = (val: number) => {
    const clamped = clampParameter(val, 300, 1100);
    applyDataUpdate((prev) => ({ ...prev, gridDemandMw: clamped }));
    setPersisted((p) => ({ ...p, loadTested: true }));
  };

  const handleScram = () => {
    applyDataUpdate((prev) => ({
      ...prev,
      scramActive: true,
      autoRegulate: false,
      commandedRodPct: 100,
      scramDropDurationSec: 0,
    }));
    setPersisted((p) => ({ ...p, scramTested: true }));
  };

  const handleResetScram = () => {
    applyDataUpdate((prev) => ({
      ...prev,
      scramActive: false,
      commandedRodPct: 50,
      autoRegulate: true,
      scramDropDurationSec: 0,
    }));
  };

  const handleFullReset = () => {
    const fresh = createInitialPwrPlantData();
    liveDataRef.current = fresh;
    setData(fresh);
    resetPersisted();
  };

  const netEfficiencyPct =
    data.nuclearPowerMw > 10 ? ((data.electricalOutputMw / data.nuclearPowerMw) * 100).toFixed(1) : "0.0";
  const pressBar = (data.pressurizerMpa * 10).toFixed(0);

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
      <ApparatusViewportV3
        apparatusId="b24-pwr-plant"
        title="Tổ Hợp Nhà Máy Điện Hạt Nhân Lò Nước Áp Lực PWR 3D & Phòng Điều Khiển SCADA"
        subtitle={
          initialFocus === "reactor_control"
            ? "Trọng tâm: Điều khiển hệ số nhân k_eff bằng thanh B₄C/Cd, phản hồi nhiệt âm & dừng lò khẩn cấp SCRAM"
            : "Trọng tâm: Chuỗi biến đổi năng lượng Hạt nhân → Nhiệt năng → Cơ năng → Điện năng qua 3 vòng tuần hoàn cách ly"
        }
        cameraPresets={PWR_CAMERA_PRESETS}
        activeCamera={persisted.activeCamera}
        onCameraChange={(mode) => setPersisted((p) => ({ ...p, activeCamera: mode }))}
        cutaway={persisted.cutaway}
        onCutawayChange={(cut) => setPersisted((p) => ({ ...p, cutaway: cut }))}
        exploded={persisted.exploded}
        onExplodedChange={(exp) => setPersisted((p) => ({ ...p, exploded: exp }))}
        components={PWR_PLANT_COMPONENTS}
        selectedPartId={selectedPartId}
        onSelectPart={setSelectedPartId}
        buildScene={buildScene}
        povTitle="Màn hình SCADA Điều vận Lò PWR"
        renderPovOverlay={() => (
          <PwrScadaPovOverlay data={data} netEfficiencyPct={netEfficiencyPct} />
        )}
        fallbackDiagram={
          <PwrPlantFallbackDiagram
            data={data}
            cutaway={persisted.cutaway}
            selectedPartId={selectedPartId}
            onSelectPart={setSelectedPartId}
          />
        }
        statusBadges={
          <>
            <span
              style={{
                background: data.scramActive ? "rgba(185, 28, 28, 0.92)" : "rgba(15, 23, 42, 0.88)",
                border: `1px solid ${data.scramActive ? "#f87171" : "#38bdf8"}`,
                padding: "4px 9px",
                borderRadius: "999px",
                fontSize: "11.5px",
                fontWeight: 700,
                color: "#f8fafc",
              }}
            >
              {data.scramActive
                ? `SCRAM KHẨN CẤP · Rơi thanh ${data.rodInsertionPct.toFixed(0)}% (${data.scramDropDurationSec.toFixed(2)} s)`
                : `k_eff = ${data.kEff.toFixed(3)} (${data.reactivityPcm >= 0 ? "+" : ""}${data.reactivityPcm} pcm)`}
            </span>
            <span
              style={{
                background: "rgba(15, 23, 42, 0.88)",
                border: "1px solid #f59e0b",
                padding: "4px 9px",
                borderRadius: "999px",
                fontSize: "11.5px",
                color: "#fde68a",
              }}
            >
              Vòng 1: {pressBar} bar · {data.loop1ColdLegC.toFixed(0)}→{data.loop1HotLegC.toFixed(0)} °C (Lỏng +{data.subcoolingMarginC.toFixed(0)} °C)
            </span>
            <span
              style={{
                background: "rgba(15, 23, 42, 0.88)",
                border: "1px solid #22c55e",
                padding: "4px 9px",
                borderRadius: "999px",
                fontSize: "11.5px",
                color: "#86efac",
              }}
            >
              Phát lưới: {data.electricalOutputMw.toFixed(0)} MWₑ (η = {netEfficiencyPct}%)
            </span>
          </>
        }
      />

      <DigitalMeterStrip
        items={[
          {
            label: "Hệ số nhân k_eff",
            value: data.kEff.toFixed(3),
            tone: data.scramActive ? "warn" : Math.abs(data.kEff - 1) < 0.008 ? "ok" : "accent",
          },
          {
            label: "Thông lượng neutron Φ",
            value: (data.neutronFluxNorm * 3.2).toFixed(2),
            unit: "×10¹³ n/cm²·s",
            tone: "accent",
          },
          {
            label: "Nhiệt độ T_hot / T_cold",
            value: `${data.loop1HotLegC.toFixed(0)} / ${data.loop1ColdLegC.toFixed(0)}`,
            unit: "°C",
            tone: data.coreTempC > 322 ? "warn" : "default",
          },
          {
            label: "Áp suất Vòng 1 (T_sôi 345°C)",
            value: `${pressBar} (${data.pressurizerMpa.toFixed(1)})`,
            unit: "bar (MPa)",
            tone: "ok",
          },
          {
            label: "Công suất nhiệt → điện",
            value: `${data.nuclearPowerMw.toFixed(0)} → ${data.electricalOutputMw.toFixed(0)}`,
            unit: "MW",
            tone: "ok",
          },
          {
            label: "Cách ly phóng xạ V2 / V3",
            value: `${data.loopIsolation.loop2RadioactiveBqPerMl} / ${data.loopIsolation.loop3RadioactiveBqPerMl}`,
            unit: "Bq/mL",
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
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))",
          gap: "14px",
        }}
      >
        <label style={{ display: "block", fontSize: "12.5px" }}>
          <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "4px" }}>
            <span>{PWR_PARAM_SPECS.rodInsertionPct.label}</span>
            <strong style={{ color: "#38bdf8" }}>
              {data.rodInsertionPct.toFixed(0)}% (Đặt: {data.commandedRodPct.toFixed(0)}%)
            </strong>
          </div>
          <input
            type="range"
            min={PWR_PARAM_SPECS.rodInsertionPct.min}
            max={PWR_PARAM_SPECS.rodInsertionPct.max}
            step={PWR_PARAM_SPECS.rodInsertionPct.step}
            value={Math.round(data.commandedRodPct)}
            disabled={data.scramActive}
            onChange={(e) => handleRodSlider(Number(e.target.value))}
            style={{ width: "100%" }}
          />
          <div style={{ fontSize: "11px", color: "#94a3b8" }}>
            0%: rút hết thanh (k &gt; 1) · ~50%: tới hạn (k = 1) · 100%: dập lò (k &lt; 0,9)
          </div>
        </label>

        <label style={{ display: "block", fontSize: "12.5px" }}>
          <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "4px" }}>
            <span>{PWR_PARAM_SPECS.coolantPumpPct.label}</span>
            <strong style={{ color: "#4ade80" }}>{data.coolantPumpPct}%</strong>
          </div>
          <input
            type="range"
            min={PWR_PARAM_SPECS.coolantPumpPct.min}
            max={PWR_PARAM_SPECS.coolantPumpPct.max}
            step={PWR_PARAM_SPECS.coolantPumpPct.step}
            value={data.coolantPumpPct}
            onChange={(e) => handlePumpSlider(Number(e.target.value))}
            style={{ width: "100%" }}
          />
          <div style={{ fontSize: "11px", color: "#94a3b8" }}>
            Duy trì tuần hoàn tải nhiệt phân rã ({(data.decayHeatFrac * 100).toFixed(1)}% Q_định_mức)
          </div>
        </label>

        <label style={{ display: "block", fontSize: "12.5px" }}>
          <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "4px" }}>
            <span>{PWR_PARAM_SPECS.gridDemandMw.label}</span>
            <strong style={{ color: "#fbbf24" }}>{data.gridDemandMw} MWₑ</strong>
          </div>
          <input
            type="range"
            min={PWR_PARAM_SPECS.gridDemandMw.min}
            max={PWR_PARAM_SPECS.gridDemandMw.max}
            step={PWR_PARAM_SPECS.gridDemandMw.step}
            value={data.gridDemandMw}
            onChange={(e) => handleGridDemand(Number(e.target.value))}
            style={{ width: "100%" }}
          />
          <div style={{ fontSize: "11px", color: "#94a3b8" }}>
            Tua-bin {data.turbineRpm} vòng/phút · Nhiệt thải Vòng 3: {data.rejectedHeatMw.toFixed(0)} MW_th
          </div>
        </label>

        <div style={{ display: "flex", flexWrap: "wrap", gap: "8px", alignItems: "center" }}>
          <button
            type="button"
            data-testid="pwr-auto-regulate-btn"
            disabled={data.scramActive}
            onClick={() => {
              applyDataUpdate((prev) => ({ ...prev, autoRegulate: !prev.autoRegulate }));
              setPersisted((p) => ({ ...p, rodMoved: true }));
            }}
            style={{
              padding: "7px 11px",
              borderRadius: "8px",
              fontSize: "12px",
              fontWeight: 700,
              cursor: data.scramActive ? "not-allowed" : "pointer",
              border: data.autoRegulate ? "1px solid #22c55e" : "1px solid #475569",
              background: data.autoRegulate ? "#14532d" : "#1e293b",
              color: "#f8fafc",
            }}
          >
            Tự động giữ k = 1: {data.autoRegulate ? "BẬT" : "TẮT"}
          </button>

          {!data.scramActive ? (
            <button
              type="button"
              data-testid="pwr-scram-btn"
              onClick={handleScram}
              style={{
                padding: "7px 13px",
                borderRadius: "8px",
                fontSize: "12px",
                fontWeight: 800,
                cursor: "pointer",
                border: "1px solid #fca5a5",
                background: "#dc2626",
                color: "#ffffff",
              }}
            >
              SCRAM (Dừng lò khẩn cấp)
            </button>
          ) : (
            <button
              type="button"
              data-testid="pwr-reset-scram-btn"
              onClick={handleResetScram}
              style={{
                padding: "7px 12px",
                borderRadius: "8px",
                fontSize: "12px",
                fontWeight: 700,
                cursor: "pointer",
                border: "1px solid #fbbf24",
                background: "#92400e",
                color: "#fef3c7",
              }}
            >
              Khôi phục sau SCRAM
            </button>
          )}

          <button
            type="button"
            onClick={() => setRunning((r) => !r)}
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
            {running ? "Tạm dừng" : "Tiếp tục"}
          </button>

          <button
            type="button"
            onClick={handleFullReset}
            style={{
              padding: "7px 10px",
              borderRadius: "8px",
              fontSize: "12px",
              cursor: "pointer",
              border: "1px solid #334155",
              background: "#0f172a",
              color: "#94a3b8",
            }}
          >
            Đặt lại
          </button>
        </div>
      </div>

      <div
        style={{
          background: "#0b1324",
          border: "1px solid #1e293b",
          borderRadius: "10px",
          padding: "10px 14px",
          fontSize: "12px",
          color: "#cbd5e1",
          display: "flex",
          flexWrap: "wrap",
          justifyContent: "space-between",
          gap: "8px",
        }}
      >
        <span>
          <strong style={{ color: "#38bdf8" }}>Chuỗi năng lượng:</strong> Hạt nhân UO₂ ({data.nuclearPowerMw.toFixed(0)} MW_th) → Nhiệt năng sinh hơi ({data.thermalTransferMw.toFixed(0)} MW_th) → Cơ năng tua-bin ({data.mechanicalShaftMw.toFixed(0)} MW) → Điện năng 3 pha ({data.electricalOutputMw.toFixed(0)} MWₑ).
        </span>
        <span style={{ color: done ? "#4ade80" : "#fbbf24", fontWeight: 600 }}>
          {done
            ? "Đã hoàn thành khảo sát vận hành & an toàn lò PWR"
            : "Nhiệm vụ: Điều chỉnh thanh B₄C / phụ tải và thử nút dừng lò khẩn cấp SCRAM"}
        </span>
      </div>
    </div>
  );
}

export default PwrPlantApparatusV3;
