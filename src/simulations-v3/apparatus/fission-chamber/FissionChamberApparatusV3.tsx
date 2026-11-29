"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { usePersistedLabState, useSyncLabProgress } from "@/lib/use-persisted-lab-state";
import { ApparatusViewportV3 } from "../../core/webgl-stage";
import {
  computeHahnFrischChamberResponse,
  computeMultiplicationFactorK,
  type HahnFrischChamberResponse,
} from "../../physics/fission-chamber-engine";
import { FissionChamberFallbackDiagram } from "./FissionChamberFallbackDiagram";
import {
  FuelLatticeMultiplicationPanel,
  HahnFrischChamberPanel,
} from "./FissionChamberReadoutPanels";
import { buildFissionChamberScene, type FissionChamberSceneHandles } from "./geometry";
import {
  FISSION_CHAMBER_CAMERA_PRESETS,
  FISSION_CHAMBER_COMPONENTS,
  FISSION_CHAMBER_STORAGE_KEY,
  INITIAL_FISSION_CHAMBER_STATE,
  parseFissionChamberState,
} from "./parts";

function HahnFrischCrtPovOverlay({
  chamberResponse,
  kEffective,
}: {
  readonly chamberResponse: HahnFrischChamberResponse;
  readonly kEffective: number;
}) {
  const tracePath = chamberResponse.oscilloscopeSamples
    .map((s, idx) => {
      const x = 10 + s.xNorm * 216;
      const y = 118 - (Math.min(120, Math.max(0, s.mv)) / 120) * 86;
      return `${idx === 0 ? "M" : "L"}${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(" ");

  const threshY = 118 - (25 / 120) * 86;
  const moderated = chamberResponse.paraffinThicknessCm >= 0.5;

  return (
    <svg
      viewBox="0 0 236 144"
      role="img"
      aria-label="Màn hình CRT Dao động ký Hahn–Frisch hiển thị xung mảnh phân hạch so với gợn hạt alpha"
      style={{ width: "100%", height: "auto", display: "block", background: "#031109", borderRadius: "6px", border: "1px solid #14532d" }}
    >
      {/* Phosphor P31 Graticule */}
      {[34, 62, 90, 118].map((gy) => (
        <line key={gy} x1={10} y1={gy} x2={226} y2={gy} stroke="rgba(34, 197, 94, 0.16)" strokeWidth={0.8} />
      ))}
      {[53, 96, 140, 183].map((gx) => (
        <line key={gx} x1={gx} y1={24} x2={gx} y2={122} stroke="rgba(34, 197, 94, 0.16)" strokeWidth={0.8} />
      ))}

      <text x={10} y={16} fill="#86efac" fontSize="8.5" fontFamily="monospace" fontWeight="700">
        CH1: 20mV/div · 5µs
      </text>
      <text x={226} y={16} textAnchor="end" fill="#fde047" fontSize="8.5" fontFamily="monospace" fontWeight="700">
        σ_f={chamberResponse.effectiveCrossSectionBarn.toFixed(0)}b
      </text>

      {/* 25 mV Discriminator Threshold */}
      <line x1={10} y1={threshY} x2={226} y2={threshY} stroke="#f59e0b" strokeWidth={1} strokeDasharray="3 3" />
      <text x={224} y={threshY - 3} textAnchor="end" fill="#fbbf24" fontSize="7.5">
        Ngưỡng 25 mV
      </text>

      {/* Live CRT Trace */}
      <path d={tracePath} fill="none" stroke="#4ade80" strokeWidth={1.8} />

      <text x={10} y={136} fill={moderated ? "#4ade80" : "#fbbf24"} fontSize="8" fontFamily="monospace" fontWeight="700">
        {moderated ? "Đỉnh phân hạch ~102 mV" : "Chỉ gợn nền α ~5 mV"}
      </text>
      <text x={226} y={136} textAnchor="end" fill="#67e8f9" fontSize="8" fontFamily="monospace">
        k={kEffective.toFixed(2)}
      </text>
    </svg>
  );
}

export interface FissionChamberApparatusV3Props {
  readonly onProgress?: (done: boolean) => void;
}

export function FissionChamberApparatusV3({ onProgress }: FissionChamberApparatusV3Props) {
  const [state, setState] = usePersistedLabState(
    FISSION_CHAMBER_STORAGE_KEY,
    INITIAL_FISSION_CHAMBER_STATE,
    parseFissionChamberState,
  );

  const [sweepTick, setSweepTick] = useState(0);
  const [liveNeutronCount, setLiveNeutronCount] = useState(96);
  const [liveGeneration, setLiveGeneration] = useState(1);
  const sceneHandlesRef = useRef<FissionChamberSceneHandles | null>(null);

  useEffect(() => {
    const id = window.setInterval(() => {
      setSweepTick((n) => (n + 1) % 10000);
    }, 420);
    return () => window.clearInterval(id);
  }, []);

  const chamberResponse = useMemo(
    () =>
      computeHahnFrischChamberResponse({
        paraffinThicknessCm: state.paraffinThicknessCm,
        sweepIndex: sweepTick,
      }),
    [state.paraffinThicknessCm, sweepTick],
  );

  const kInfo = useMemo(
    () => computeMultiplicationFactorK(state.controlRodInsertionPct),
    [state.controlRodInsertionPct],
  );

  const isCompleted =
    state.observedModerationContrast && state.observedCriticalityRegimes.length >= 2;
  useSyncLabProgress(isCompleted, onProgress);

  const handleLatticeSample = useCallback((count: number, gen: number) => {
    setLiveNeutronCount(count);
    setLiveGeneration(gen);
  }, []);

  useEffect(() => {
    sceneHandlesRef.current?.updateLiveParams({
      stationMode: state.stationMode,
      paraffinThicknessCm: state.paraffinThicknessCm,
      controlRodInsertionPct: state.controlRodInsertionPct,
      onLatticeCountSample: handleLatticeSample,
    });
  }, [
    state.stationMode,
    state.paraffinThicknessCm,
    state.controlRodInsertionPct,
    handleLatticeSample,
  ]);

  const buildScene = useCallback(() => {
    const built = buildFissionChamberScene();
    built.updateLiveParams({
      stationMode: state.stationMode,
      paraffinThicknessCm: state.paraffinThicknessCm,
      controlRodInsertionPct: state.controlRodInsertionPct,
      onLatticeCountSample: handleLatticeSample,
    });
    sceneHandlesRef.current = built;
    return built;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const renderPovOverlay = useCallback(
    () => (
      <HahnFrischCrtPovOverlay
        chamberResponse={chamberResponse}
        kEffective={kInfo.kEffective}
      />
    ),
    [chamberResponse, kInfo.kEffective],
  );

  const updateParaffin = (cm: number) => {
    setState((prev) => ({
      ...prev,
      paraffinThicknessCm: cm,
      observedModerationContrast:
        prev.observedModerationContrast || Math.abs(cm - prev.paraffinThicknessCm) >= 2,
    }));
  };

  const updateControlRods = (pct: number) => {
    const nextRegime = computeMultiplicationFactorK(pct).regime;
    setState((prev) => ({
      ...prev,
      controlRodInsertionPct: pct,
      observedCriticalityRegimes: prev.observedCriticalityRegimes.includes(nextRegime)
        ? prev.observedCriticalityRegimes
        : [...prev.observedCriticalityRegimes, nextRegime],
    }));
  };

  return (
    <div
      data-testid="fission-chamber-apparatus-v3"
      style={{ display: "grid", gap: "12px", color: "#f8fafc" }}
    >
      {/* Dual-Mode Station Switcher */}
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
            data-testid="fission-mode-chamber"
            onClick={() =>
              setState((prev) => ({
                ...prev,
                stationMode: "hahn_frisch_chamber",
                cameraMode: "hahn_frisch",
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
                state.stationMode === "hahn_frisch_chamber"
                  ? "1.5px solid #38bdf8"
                  : "1px solid #334155",
              background:
                state.stationMode === "hahn_frisch_chamber" ? "#0369a1" : "#1e293b",
              color: "#f8fafc",
            }}
          >
            Chế độ 1 · Buồng Ion Hóa Phân Hạch Hahn–Frisch (Sáp Paraffin làm chậm)
          </button>

          <button
            type="button"
            data-testid="fission-mode-lattice"
            onClick={() =>
              setState((prev) => ({
                ...prev,
                stationMode: "fuel_lattice_k",
                cameraMode: "fuel_lattice",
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
                state.stationMode === "fuel_lattice_k"
                  ? "1.5px solid #22c55e"
                  : "1px solid #334155",
              background:
                state.stationMode === "fuel_lattice_k" ? "#15803d" : "#1e293b",
              color: "#f8fafc",
            }}
          >
            Chế độ 2 · Bó Nhiên Liệu 5×5 &amp; Hệ Số Nhân Dây Chuyền k
          </button>
        </div>

        <span style={{ fontSize: "11.5px", color: "#94a3b8" }}>
          Q_phân_hạch(²³⁵U) ≈ 200 MeV (động năng 2 mảnh ~168 MeV)
        </span>
      </div>

      {/* 3D WebGL Viewport + Synchronized 2D Pedagogical Schematic */}
      <ApparatusViewportV3
        apparatusId="fission-chamber-v3"
        title="Buồng Ion Hóa Phân Hạch Hahn–Frisch & Bó Nhiên Liệu Dây Chuyền"
        subtitle="Thực nghiệm làm chậm neutron bằng sáp Paraffin (σ_f: 1,3 b → 585 b) và điều khiển hệ số nhân k trên bó 5×5 thanh ²³⁵U"
        cameraPresets={FISSION_CHAMBER_CAMERA_PRESETS}
        activeCamera={state.cameraMode}
        onCameraChange={(mode) => setState((prev) => ({ ...prev, cameraMode: mode }))}
        cutaway={state.cutaway}
        onCutawayChange={(cut) => setState((prev) => ({ ...prev, cutaway: cut }))}
        components={FISSION_CHAMBER_COMPONENTS}
        selectedPartId={state.selectedPartId}
        onSelectPart={(pid) => setState((prev) => ({ ...prev, selectedPartId: pid }))}
        buildScene={buildScene}
        povTitle="Màn hình CRT Dao động ký Hahn–Frisch"
        renderPovOverlay={renderPovOverlay}
        statusBadges={
          <>
            <span
              style={{
                background: "rgba(15, 23, 42, 0.88)",
                border: "1px solid #f59e0b",
                borderRadius: "6px",
                padding: "3px 8px",
                fontSize: "11.5px",
                color: "#fef3c7",
              }}
            >
              Paraffin: <strong>{state.paraffinThicknessCm.toFixed(1)} cm</strong> · σ_f ={" "}
              <strong>{chamberResponse.effectiveCrossSectionBarn.toFixed(1)} b</strong>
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
              Bó 5×5: <strong>k = {kInfo.kEffective.toFixed(2)}</strong> ({liveNeutronCount} n)
            </span>
          </>
        }
        fallbackDiagram={
          <FissionChamberFallbackDiagram
            stationMode={state.stationMode}
            cutaway={state.cutaway}
            selectedPartId={state.selectedPartId}
            onSelectPart={(pid) => setState((prev) => ({ ...prev, selectedPartId: pid }))}
            chamberResponse={chamberResponse}
            controlRodInsertionPct={state.controlRodInsertionPct}
            kEffective={kInfo.kEffective}
          />
        }
      />

      {state.stationMode === "hahn_frisch_chamber" ? (
        <HahnFrischChamberPanel
          chamberResponse={chamberResponse}
          onParaffinChange={updateParaffin}
        />
      ) : (
        <FuelLatticeMultiplicationPanel
          controlRodInsertionPct={state.controlRodInsertionPct}
          onControlRodChange={updateControlRods}
          liveNeutronCount={liveNeutronCount}
          liveGeneration={liveGeneration}
        />
      )}
    </div>
  );
}
