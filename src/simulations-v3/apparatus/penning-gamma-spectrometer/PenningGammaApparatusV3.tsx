"use client";

import { useCallback, useEffect, useMemo, useRef } from "react";
import { usePersistedLabState, useSyncLabProgress } from "@/lib/use-persisted-lab-state";
import { ApparatusViewportV3 } from "../../core/webgl-stage";
import {
  PENNING_MEV_PER_U,
  PENNING_MN_U,
  PENNING_MP_U,
  measurePenningIon,
  simulateDeuteronCaptureGammaSpectrum,
  type PenningNuclideId,
} from "../../physics/penning-gamma-engine";
import { buildPenningGammaScene, type PenningGammaSceneHandles } from "./geometry";
import { PenningGammaFallbackDiagram } from "./PenningGammaFallbackDiagram";
import {
  NeutronCaptureGammaReadoutPanel,
  PenningTrapReadoutPanel,
} from "./PenningGammaReadoutPanels";
import {
  INITIAL_PENNING_GAMMA_STATE,
  PENNING_GAMMA_CAMERA_PRESETS,
  PENNING_GAMMA_COMPONENTS,
  PENNING_GAMMA_STORAGE_KEY,
  parsePenningGammaState,
} from "./parts";

export interface PenningGammaApparatusV3Props {
  readonly onProgress?: (done: boolean) => void;
}

export function PenningGammaApparatusV3({ onProgress }: PenningGammaApparatusV3Props) {
  const [state, setState] = usePersistedLabState(
    PENNING_GAMMA_STORAGE_KEY,
    INITIAL_PENNING_GAMMA_STATE,
    parsePenningGammaState,
  );

  const sceneHandlesRef = useRef<PenningGammaSceneHandles | null>(null);

  const penningResult = useMemo(
    () =>
      measurePenningIon({
        nuclideId: state.selectedNuclideId,
        magneticFieldT: state.magneticFieldT,
      }),
    [state.selectedNuclideId, state.magneticFieldT],
  );

  const gammaSpectrum = useMemo(
    () =>
      simulateDeuteronCaptureGammaSpectrum({
        detectorType: state.detectorType,
        neutronFluxScale: state.neutronFluxScale,
        acquisitionSec: state.acquisitionSec,
      }),
    [state.detectorType, state.neutronFluxScale, state.acquisitionSec],
  );

  const deuteronPenning = useMemo(
    () => measurePenningIon({ nuclideId: "H2", magneticFieldT: state.magneticFieldT }),
    [state.magneticFieldT],
  );

  const isCompleted = state.measuredNuclides.length >= 3 && state.gammaMeasured;
  useSyncLabProgress(isCompleted, onProgress);

  useEffect(() => {
    sceneHandlesRef.current?.updateLiveParams({
      stationMode: state.stationMode,
      nuclideId: state.selectedNuclideId,
      magneticFieldT: state.magneticFieldT,
      neutronFluxScale: state.neutronFluxScale,
    });
  }, [
    state.stationMode,
    state.selectedNuclideId,
    state.magneticFieldT,
    state.neutronFluxScale,
  ]);

  const buildScene = useCallback(() => {
    const built = buildPenningGammaScene();
    built.updateLiveParams({
      stationMode: state.stationMode,
      nuclideId: state.selectedNuclideId,
      magneticFieldT: state.magneticFieldT,
      neutronFluxScale: state.neutronFluxScale,
    });
    sceneHandlesRef.current = built;
    return built;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const selectNuclide = (id: PenningNuclideId) => {
    setState((prev) => ({
      ...prev,
      stationMode: "penning_trap",
      selectedNuclideId: id,
      measuredNuclides: prev.measuredNuclides.includes(id)
        ? prev.measuredNuclides
        : [...prev.measuredNuclides, id],
    }));
  };

  return (
    <div
      data-testid="penning-gamma-apparatus-v3"
      style={{ display: "grid", gap: "12px", color: "#f8fafc" }}
    >
      {/* Dual-Mode Experimental Station Switcher */}
      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          gap: "8px",
          padding: "10px 12px",
          background: "#0f172a",
          border: "1px solid #1e293b",
          borderRadius: "10px",
          alignItems: "center",
          justifyContent: "space-between",
        }}
      >
        <div style={{ display: "flex", flexWrap: "wrap", gap: "8px" }}>
          <button
            type="button"
            data-testid="penning-mode-trap"
            onClick={() =>
              setState((prev) => ({
                ...prev,
                stationMode: "penning_trap",
                cameraMode: "penning_trap",
                cutaway: true,
              }))
            }
            style={{
              padding: "7px 12px",
              borderRadius: "8px",
              fontSize: "12.5px",
              fontWeight: 700,
              cursor: "pointer",
              border:
                state.stationMode === "penning_trap"
                  ? "1.5px solid #38bdf8"
                  : "1px solid #334155",
              background: state.stationMode === "penning_trap" ? "#0369a1" : "#1e293b",
              color: "#f8fafc",
            }}
          >
            Chế độ 1 · Khối phổ Bẫy Penning (f_c = qB / 2πm)
          </button>

          <button
            type="button"
            data-testid="penning-mode-gamma"
            onClick={() =>
              setState((prev) => ({
                ...prev,
                stationMode: "neutron_capture_gamma",
                cameraMode: "gamma_station",
                cutaway: true,
                gammaMeasured: true,
              }))
            }
            style={{
              padding: "7px 12px",
              borderRadius: "8px",
              fontSize: "12.5px",
              fontWeight: 700,
              cursor: "pointer",
              border:
                state.stationMode === "neutron_capture_gamma"
                  ? "1.5px solid #f59e0b"
                  : "1px solid #334155",
              background:
                state.stationMode === "neutron_capture_gamma" ? "#92400e" : "#1e293b",
              color: "#f8fafc",
            }}
          >
            Chế độ 2 · Phổ kế Gamma bắt neutron ¹₁H(n, γ)²₁H
          </button>
        </div>

        <span style={{ fontSize: "11.5px", color: "#94a3b8" }}>
          Hằng số SGK: m_p = {PENNING_MP_U} u · m_n = {PENNING_MN_U} u · 1 u·c² = {PENNING_MEV_PER_U} MeV
        </span>
      </div>

      {/* 3D WebGL Viewport + Synchronized 2D Fallback */}
      <ApparatusViewportV3
        apparatusId="penning-gamma-v3"
        title="Hệ Đo Độ Hụt Khối Bẫy Penning & Phổ Kế Gamma Bắt Neutron"
        subtitle="Đo thực nghiệm khối lượng hạt nhân trần độ chính xác 10⁻⁸ u & đỉnh quang điện 2,2246 MeV của Deuteron"
        cameraPresets={PENNING_GAMMA_CAMERA_PRESETS}
        activeCamera={state.cameraMode}
        onCameraChange={(mode) => setState((prev) => ({ ...prev, cameraMode: mode }))}
        cutaway={state.cutaway}
        onCutawayChange={(cut) => setState((prev) => ({ ...prev, cutaway: cut }))}
        components={PENNING_GAMMA_COMPONENTS}
        selectedPartId={state.selectedPartId}
        onSelectPart={(pid) => setState((prev) => ({ ...prev, selectedPartId: pid }))}
        buildScene={buildScene}
        statusBadges={
          <>
            <span
              style={{
                background: "rgba(15, 23, 42, 0.88)",
                border: "1px solid #38bdf8",
                borderRadius: "6px",
                padding: "3px 8px",
                fontSize: "11.5px",
                color: "#e0f2fe",
              }}
            >
              Ion bẫy: <strong>{penningResult.nuclide.ionLabel}</strong> · B ={" "}
              <strong>{penningResult.magneticFieldT.toFixed(1)} T</strong>
            </span>
            <span
              style={{
                background: "rgba(15, 23, 42, 0.88)",
                border: "1px solid #22c55e",
                borderRadius: "6px",
                padding: "3px 8px",
                fontSize: "11.5px",
                color: "#bbf7d0",
              }}
            >
              f_c = <strong>{penningResult.measuredCyclotronFreqMHz.toFixed(5)} MHz</strong> · E_lkr ={" "}
              <strong>{penningResult.bindingEnergyPerNucleonMeV.toFixed(3)} MeV/nucl</strong>
            </span>
          </>
        }
        fallbackDiagram={
          <PenningGammaFallbackDiagram
            stationMode={state.stationMode}
            cutaway={state.cutaway}
            selectedPartId={state.selectedPartId}
            onSelectPart={(pid) => setState((prev) => ({ ...prev, selectedPartId: pid }))}
            penningResult={penningResult}
          />
        }
      />

      {state.stationMode === "penning_trap" ? (
        <PenningTrapReadoutPanel
          state={state}
          penningResult={penningResult}
          onSelectNuclide={selectNuclide}
          onMagneticFieldChange={(b) => setState((prev) => ({ ...prev, magneticFieldT: b }))}
        />
      ) : (
        <NeutronCaptureGammaReadoutPanel
          state={state}
          gammaSpectrum={gammaSpectrum}
          deuteronPenning={deuteronPenning}
          onDetectorChange={(det) =>
            setState((prev) => ({ ...prev, detectorType: det, gammaMeasured: true }))
          }
          onFluxChange={(flux) =>
            setState((prev) => ({ ...prev, neutronFluxScale: flux, gammaMeasured: true }))
          }
          onAcquisitionChange={(sec) =>
            setState((prev) => ({ ...prev, acquisitionSec: sec, gammaMeasured: true }))
          }
          onCursorChange={(ch) =>
            setState((prev) => ({ ...prev, mcaCursorChannel: ch, gammaMeasured: true }))
          }
        />
      )}
    </div>
  );
}
