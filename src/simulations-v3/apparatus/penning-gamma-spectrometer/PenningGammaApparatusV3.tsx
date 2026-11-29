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
  type DeuteronGammaSpectrumResult,
  type PenningMeasurementResult,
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

function PenningCyclotronGammaPov({
  penningResult,
  gammaSpectrum,
}: {
  readonly penningResult: PenningMeasurementResult;
  readonly gammaSpectrum: DeuteronGammaSpectrumResult;
}) {
  const roiBins = gammaSpectrum.bins.slice(92, 124);
  const maxCounts = Math.max(10, ...roiBins.map((b) => b.counts));
  const gammaPath = roiBins
    .map((b, idx) => {
      const x = 14 + (idx / Math.max(1, roiBins.length - 1)) * 208;
      const y = 132 - (b.counts / maxCounts) * 44;
      return `${idx === 0 ? "M" : "L"}${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(" ");

  return (
    <svg
      viewBox="0 0 236 146"
      role="img"
      aria-label="Cửa sổ đo cộng hưởng Cyclotron và phổ đỉnh gamma 2,224 MeV"
      style={{ width: "100%", height: "auto", display: "block", background: "#050b16", borderRadius: "6px" }}
    >
      {/* Upper Half: Cyclotron Resonance Peak */}
      <rect x={6} y={6} width={224} height={64} rx={5} fill="#091526" stroke="#1e3a5f" />
      <text x={12} y={19} fill="#67e8f9" fontSize="8.5" fontWeight="700">
        FT-ICR · {penningResult.nuclide.ionLabel} ({penningResult.magneticFieldT.toFixed(1)} T)
      </text>
      <text x={224} y={19} textAnchor="end" fill="#4ade80" fontSize="8.5" fontFamily="monospace" fontWeight="700">
        {penningResult.measuredCyclotronFreqMHz.toFixed(3)} MHz
      </text>
      <path
        d="M 14 60 L 82 60 Q 108 59 114 48 L 118 24 L 122 48 Q 128 59 154 60 L 222 60"
        fill="none"
        stroke="#38bdf8"
        strokeWidth={1.8}
      />
      <text x={118} y={67} textAnchor="middle" fill="#cbd5e1" fontSize="8" fontFamily="monospace">
        ω_c = qB/m → Δm = {penningResult.massDefectU.toFixed(5)} u
      </text>

      {/* Lower Half: 2.224 MeV HPGe Gamma Photopeak */}
      <rect x={6} y={76} width={224} height={64} rx={5} fill="#081612" stroke="#14532d" />
      <text x={12} y={89} fill="#fde047" fontSize="8.5" fontWeight="700">
        HPGe · ¹H(n,γ)²H
      </text>
      <text x={224} y={89} textAnchor="end" fill="#fbbf24" fontSize="8.5" fontFamily="monospace" fontWeight="700">
        E_γ={gammaSpectrum.photopeakEnergyMeV.toFixed(3)} MeV
      </text>
      <path d={gammaPath} fill="none" stroke="#4ade80" strokeWidth={1.6} />
      <text x={118} y={138} textAnchor="middle" fill="#94a3b8" fontSize="8" fontFamily="monospace">
        Bờ Compton 1,995 MeV · Đỉnh 2,2246 MeV
      </text>
    </svg>
  );
}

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

  const selectNuclide = useCallback(
    (id: PenningNuclideId) => {
      setState((prev) => ({
        ...prev,
        stationMode: "penning_trap",
        selectedNuclideId: id,
        measuredNuclides: prev.measuredNuclides.includes(id)
          ? prev.measuredNuclides
          : [...prev.measuredNuclides, id],
      }));
    },
    [setState],
  );

  const renderPovOverlay = useCallback(
    () => <PenningCyclotronGammaPov penningResult={penningResult} gammaSpectrum={gammaSpectrum} />,
    [penningResult, gammaSpectrum],
  );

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

      {/* 3D WebGL Viewport + Synchronized 2D Pedagogical Schematic */}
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
        povTitle="Cộng hưởng Cyclotron ω_c & Đỉnh γ 2,224 MeV"
        renderPovOverlay={renderPovOverlay}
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
              f_c = <strong>{penningResult.measuredCyclotronFreqMHz.toFixed(5)} MHz</strong> · W_lk/A ={" "}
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
            onSelectNuclide={selectNuclide}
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
