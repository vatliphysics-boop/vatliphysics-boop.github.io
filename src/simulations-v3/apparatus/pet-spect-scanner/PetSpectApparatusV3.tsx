"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { usePersistedLabState, useSyncLabProgress } from "../../../lib/use-persisted-lab-state";
import { DigitalMeterStrip } from "../../core/readouts";
import { clampParameter, createSeededRng } from "../../core/types";
import { ApparatusViewportV3 } from "../../core/webgl-stage";
import {
  computeIsotopeRemainingActivityMbq,
  createInitialPetSpectData,
  MEDICAL_ISOTOPE_SPECS,
  RECON_GRID_DIM,
  stepPetSpectData,
  type MedicalIsotopeId,
  type NuclearMedicineMode,
  type PetSpectData,
} from "../../physics/pet-spect-engine";
import { buildPetSpectScene } from "./geometry";
import {
  PET_SPECT_CAMERA_PRESETS,
  PET_SPECT_COMPONENTS,
  type PetSpectCameraMode,
} from "./parts";
import { PetDiagnosticPovOverlay, sliceCellBg } from "./PetDiagnosticPovOverlay";
import { PetSpectFallbackDiagram } from "./PetSpectFallbackDiagram";

export interface PetSpectApparatusV3Props {
  readonly onProgress?: (done: boolean) => void;
}

interface PersistedPetUiState {
  readonly activeCamera: PetSpectCameraMode;
  readonly cutaway: boolean;
  readonly exploded: boolean;
  readonly petAcquired: boolean;
  readonly spectInspected: boolean;
  readonly therapyInspected: boolean;
}

function parsePersistedPetUi(raw: unknown, fallback: PersistedPetUiState): PersistedPetUiState {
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
    petAcquired: Boolean(r.petAcquired),
    spectInspected: Boolean(r.spectInspected),
    therapyInspected: Boolean(r.therapyInspected),
  };
}

export function PetSpectApparatusV3({ onProgress }: PetSpectApparatusV3Props) {
  const [persisted, setPersisted, resetPersisted] = usePersistedLabState<PersistedPetUiState>(
    "b24-pet-spect-v3",
    {
      activeCamera: "cutaway",
      cutaway: true,
      exploded: false,
      petAcquired: false,
      spectInspected: false,
      therapyInspected: false,
    },
    parsePersistedPetUi,
  );

  const [selectedPartId, setSelectedPartId] = useState<string | null>(null);
  const [running, setRunning] = useState(true);
  const [data, setData] = useState<PetSpectData>(createInitialPetSpectData);
  const liveDataRef = useRef<PetSpectData>(data);
  const rngRef = useRef(createSeededRng(20261224));

  const done =
    persisted.petAcquired && (persisted.spectInspected || persisted.therapyInspected);
  useSyncLabProgress(done, onProgress);

  const applyDataUpdate = useCallback((updater: (prev: PetSpectData) => PetSpectData) => {
    const next = updater(liveDataRef.current);
    liveDataRef.current = next;
    setData(next);
  }, []);

  useEffect(() => {
    if (!running) return;
    let lastMs = performance.now();
    const timer = window.setInterval(() => {
      const now = performance.now();
      const dt = Math.min(0.033, Math.max(0.008, (now - lastMs) / 1000));
      lastMs = now;
      const next = stepPetSpectData(liveDataRef.current, dt, rngRef.current);
      liveDataRef.current = next;
      setData(next);
      if (next.coincidenceCount >= 25 && !persisted.petAcquired) {
        setPersisted((p) => (p.petAcquired ? p : { ...p, petAcquired: true }));
      }
    }, 66);
    return () => window.clearInterval(timer);
  }, [running, persisted.petAcquired, setPersisted]);

  const buildScene = useCallback(
    (scene: THREE.Scene) => buildPetSpectScene(scene, () => liveDataRef.current),
    [],
  );

  const handleModeSwitch = (mode: NuclearMedicineMode) => {
    const iso: MedicalIsotopeId =
      mode === "pet_coincidence" ? "F18" : mode === "spect_collimator" ? "Tc99m" : "I131";
    applyDataUpdate((prev) => ({
      ...prev,
      mode,
      isotopeId: iso,
      remainingActivityMbq: Number(
        computeIsotopeRemainingActivityMbq(prev.injectedActivityMbq, prev.elapsedMinutes, iso).toFixed(1),
      ),
      reconGrid: new Array<number>(RECON_GRID_DIM * RECON_GRID_DIM).fill(0),
      contrastSnr: 0,
    }));
    setPersisted((p) => ({
      ...p,
      spectInspected: p.spectInspected || mode === "spect_collimator",
      therapyInspected: p.therapyInspected || mode === "targeted_therapy",
    }));
  };

  const handleTherapyIsotope = (iso: "I131" | "Ra223") => {
    applyDataUpdate((prev) => ({
      ...prev,
      isotopeId: iso,
      remainingActivityMbq: Number(
        computeIsotopeRemainingActivityMbq(prev.injectedActivityMbq, prev.elapsedMinutes, iso).toFixed(1),
      ),
    }));
    setPersisted((p) => ({ ...p, therapyInspected: true }));
  };

  const handleReset = () => {
    rngRef.current = createSeededRng(20261224);
    const fresh = createInitialPetSpectData();
    liveDataRef.current = fresh;
    setData(fresh);
    resetPersisted();
  };

  const isoSpec = MEDICAL_ISOTOPE_SPECS[data.isotopeId];
  const maxGrid = Math.max(1, ...data.reconGrid);

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
      <ApparatusViewportV3
        apparatusId="b24-pet-spect"
        title="Hệ Thống Chụp Cắt Lớp PET-CT (28 Khối LYSO+SiPM) & Gamma Camera SPECT 3D"
        subtitle="Khảo sát hủy cặp β⁺ phát 2 photon 511 keV ngược chiều 180°, ống chuẩn trực chì tổ ong SPECT ⁹⁹ᵐTc và xạ trị đích ¹³¹I / ²²³Ra"
        cameraPresets={PET_SPECT_CAMERA_PRESETS}
        activeCamera={persisted.activeCamera}
        onCameraChange={(mode) => setPersisted((p) => ({ ...p, activeCamera: mode }))}
        cutaway={persisted.cutaway}
        onCutawayChange={(cut) => setPersisted((p) => ({ ...p, cutaway: cut }))}
        exploded={persisted.exploded}
        onExplodedChange={(exp) => setPersisted((p) => ({ ...p, exploded: exp }))}
        components={PET_SPECT_COMPONENTS}
        selectedPartId={selectedPartId}
        onSelectPart={setSelectedPartId}
        buildScene={buildScene}
        povTitle="Trạm Bác sĩ Chẩn đoán: Sinogram & Cắt lớp Axial"
        renderPovOverlay={() => <PetDiagnosticPovOverlay data={data} maxGrid={maxGrid} />}
        fallbackDiagram={
          <PetSpectFallbackDiagram
            data={data}
            selectedPartId={selectedPartId}
            onSelectPart={setSelectedPartId}
          />
        }
        statusBadges={
          <>
            <span
              style={{
                background: "rgba(15, 23, 42, 0.9)",
                border: "1px solid #38bdf8",
                padding: "4px 9px",
                borderRadius: "999px",
                fontSize: "11.5px",
                fontWeight: 700,
                color: "#f8fafc",
              }}
            >
              {isoSpec.tracerNameVi} · T₁/₂ = {isoSpec.halfLifeDisplayVi}
            </span>
            <span
              style={{
                background: "rgba(15, 23, 42, 0.9)",
                border: "1px solid #facc15",
                padding: "4px 9px",
                borderRadius: "999px",
                fontSize: "11.5px",
                color: "#fef08a",
              }}
            >
              {data.mode === "pet_coincidence" &&
                `Trùng phùng 511 keV (180°): ${data.coincidenceCount} LOR · Δt = ${data.lastDeltaTimeNs.toFixed(2)} ns (< 5 ns)`}
              {data.mode === "spect_collimator" &&
                `Góc quay SPECT: ${data.gantryAngleDeg.toFixed(0)}° · Qua chuẩn trực: ${data.spectAcceptedCount} / Chặn: ${data.spectRejectedObliqueCount}`}
              {data.mode === "targeted_therapy" &&
                `Quãng chạy mô: ${isoSpec.tissueRangeMm} mm · Liều khối u: ${data.tumorDoseGy.toFixed(1)} Gy`}
            </span>
          </>
        }
      />

      <DigitalMeterStrip
        items={[
          {
            label: "Hoạt độ còn lại A(t)",
            value: data.remainingActivityMbq.toFixed(1),
            unit: "MBq",
            tone: "accent",
          },
          {
            label: "Năng lượng bức xạ chính",
            value: `${isoSpec.primaryEnergyKeV}`,
            unit: "keV",
            tone: "default",
          },
          {
            label:
              data.mode === "pet_coincidence"
                ? "Đường trùng phùng LOR"
                : data.mode === "spect_collimator"
                  ? "Xung γ qua ống chì"
                  : "Liều hấp thụ khối u",
            value:
              data.mode === "pet_coincidence"
                ? `${data.coincidenceCount}`
                : data.mode === "spect_collimator"
                  ? `${data.spectAcceptedCount}`
                  : data.tumorDoseGy.toFixed(2),
            unit: data.mode === "targeted_therapy" ? "Gy" : "sự kiện",
            tone: "ok",
          },
          {
            label:
              data.mode === "targeted_therapy"
                ? "Liều mô lành lân cận"
                : "Độ tương phản tái tạo SNR",
            value:
              data.mode === "targeted_therapy"
                ? data.healthyTissueDoseGy.toFixed(3)
                : data.contrastSnr.toFixed(1),
            unit: data.mode === "targeted_therapy" ? "Gy" : "dB-eq",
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
          gridTemplateColumns: "1fr auto",
          gap: "16px",
          alignItems: "start",
        }}
      >
        <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
          <div style={{ display: "flex", flexWrap: "wrap", gap: "8px" }}>
            {(
              [
                ["pet_coincidence", "Chế độ 1: PET Trùng phùng ¹⁸F (511 keV, 180°)"],
                ["spect_collimator", "Chế độ 2: SPECT Chuẩn trực chì ⁹⁹ᵐTc (140 keV)"],
                ["targeted_therapy", "Chế độ 3: Xạ trị đích khu trú (¹³¹I β⁻ / ²²³Ra α)"],
              ] as const
            ).map(([m, label]) => {
              const active = data.mode === m;
              return (
                <button
                  key={m}
                  type="button"
                  data-testid={`pet-mode-${m}`}
                  onClick={() => handleModeSwitch(m)}
                  style={{
                    padding: "7px 11px",
                    borderRadius: "8px",
                    fontSize: "12px",
                    fontWeight: active ? 700 : 500,
                    cursor: "pointer",
                    border: active ? "1px solid #38bdf8" : "1px solid #334155",
                    background: active ? "#0284c7" : "#1e293b",
                    color: "#f8fafc",
                  }}
                >
                  {label}
                </button>
              );
            })}
          </div>

          {data.mode === "targeted_therapy" && (
            <div style={{ display: "flex", gap: "8px", flexWrap: "wrap", alignItems: "center" }}>
              <span style={{ fontSize: "12px", color: "#94a3b8" }}>Chọn dược chất xạ trị:</span>
              {(["I131", "Ra223"] as const).map((iso) => (
                <button
                  key={iso}
                  type="button"
                  onClick={() => handleTherapyIsotope(iso)}
                  style={{
                    padding: "5px 10px",
                    borderRadius: "6px",
                    fontSize: "12px",
                    cursor: "pointer",
                    border: data.isotopeId === iso ? "1px solid #4ade80" : "1px solid #334155",
                    background: data.isotopeId === iso ? "#14532d" : "#1e293b",
                    color: "#f8fafc",
                  }}
                >
                  {MEDICAL_ISOTOPE_SPECS[iso].tracerNameVi} ({MEDICAL_ISOTOPE_SPECS[iso].tissueRangeMm} mm)
                </button>
              ))}
            </div>
          )}

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
              gap: "12px",
            }}
          >
            <label style={{ fontSize: "12px" }}>
              <div style={{ display: "flex", justifyContent: "space-between" }}>
                <span>Vị trí bàn trượt bệnh nhân</span>
                <strong style={{ color: "#38bdf8" }}>{data.couchOffsetMm} mm</strong>
              </div>
              <input
                type="range"
                min={-240}
                max={240}
                step={10}
                value={data.couchOffsetMm}
                onChange={(e) => {
                  const v = clampParameter(Number(e.target.value), -240, 240);
                  applyDataUpdate((prev) => ({ ...prev, couchOffsetMm: v }));
                }}
                style={{ width: "100%", marginTop: "4px" }}
              />
              <div style={{ fontSize: "11px", color: "#94a3b8" }}>0 mm: Tổn thương nằm đúng tâm vòng LYSO</div>
            </label>

            <label style={{ fontSize: "12px" }}>
              <div style={{ display: "flex", justifyContent: "space-between" }}>
                <span>Thời gian sau tiêm dược chất</span>
                <strong style={{ color: "#fbbf24" }}>{data.elapsedMinutes} phút</strong>
              </div>
              <input
                type="range"
                min={0}
                max={660}
                step={10}
                value={data.elapsedMinutes}
                onChange={(e) => {
                  const mins = clampParameter(Number(e.target.value), 0, 660);
                  applyDataUpdate((prev) => ({
                    ...prev,
                    elapsedMinutes: mins,
                    remainingActivityMbq: Number(
                      computeIsotopeRemainingActivityMbq(
                        prev.injectedActivityMbq,
                        mins,
                        prev.isotopeId,
                      ).toFixed(1),
                    ),
                  }));
                }}
                style={{ width: "100%", marginTop: "4px" }}
              />
              <div style={{ fontSize: "11px", color: "#94a3b8" }}>
                Liều tiêm A₀ = {data.injectedActivityMbq} MBq · Đào thải nhanh sau chẩn đoán
              </div>
            </label>
          </div>

          <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
            <button
              type="button"
              onClick={() => setRunning((r) => !r)}
              style={{
                padding: "6px 11px",
                borderRadius: "6px",
                fontSize: "12px",
                cursor: "pointer",
                border: "1px solid #334155",
                background: "#1e293b",
                color: "#e2e8f0",
              }}
            >
              {running ? "Tạm dừng thu nhận" : "Tiếp tục thu nhận"}
            </button>
            <button
              type="button"
              onClick={() =>
                applyDataUpdate((prev) => ({
                  ...prev,
                  coincidenceCount: 0,
                  spectAcceptedCount: 0,
                  spectRejectedObliqueCount: 0,
                  tumorDoseGy: 0,
                  healthyTissueDoseGy: 0,
                  recentLors: [],
                  recentSpectRays: [],
                  reconGrid: new Array<number>(RECON_GRID_DIM * RECON_GRID_DIM).fill(0),
                  contrastSnr: 0,
                }))
              }
              style={{
                padding: "6px 11px",
                borderRadius: "6px",
                fontSize: "12px",
                cursor: "pointer",
                border: "1px solid #334155",
                background: "#1e293b",
                color: "#cbd5e1",
              }}
            >
              Xóa ảnh thu lại
            </button>
            <button
              type="button"
              onClick={handleReset}
              style={{
                padding: "6px 11px",
                borderRadius: "6px",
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
            background: "#07111f",
            border: "1px solid #1e293b",
            borderRadius: "10px",
            padding: "10px",
            width: "168px",
          }}
        >
          <div
            style={{
              fontSize: "11px",
              fontWeight: 700,
              color: "#38bdf8",
              marginBottom: "6px",
              textAlign: "center",
            }}
          >
            Lát cắt Axial Trạm bác sĩ
          </div>
          <div
            style={{
              display: "grid",
              gridTemplateColumns: `repeat(${RECON_GRID_DIM}, 1fr)`,
              gap: "1px",
              background: "#020617",
              padding: "2px",
              borderRadius: "4px",
            }}
          >
            {Array.from({ length: RECON_GRID_DIM * RECON_GRID_DIM }, (_, idx) => {
              const gx = idx % RECON_GRID_DIM;
              const gy = RECON_GRID_DIM - 1 - Math.floor(idx / RECON_GRID_DIM);
              const val = data.reconGrid[gy * RECON_GRID_DIM + gx] ?? 0;
              return (
                <div
                  key={idx}
                  style={{ width: "11px", height: "11px", background: sliceCellBg(val / maxGrid) }}
                />
              );
            })}
          </div>
          <div
            style={{
              fontSize: "10.5px",
              color: done ? "#4ade80" : "#fbbf24",
              marginTop: "6px",
              textAlign: "center",
            }}
          >
            {done ? "Đã đối chiếu chẩn đoán & xạ trị" : "Hãy thử thêm chế độ SPECT / Xạ trị"}
          </div>
        </div>
      </div>
    </div>
  );
}

export default PetSpectApparatusV3;
