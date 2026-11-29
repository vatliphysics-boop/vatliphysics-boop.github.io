"use client";

import { useCallback, useEffect, useMemo, useRef } from "react";
import { usePersistedLabState, useSyncLabProgress } from "@/lib/use-persisted-lab-state";
import { ApparatusViewportV3 } from "../../core/webgl-stage";
import {
  TOKAMAK_PLASMA_ION_COUNT,
  computeTokamakEquilibrium,
} from "../../physics/tokamak-engine";
import { buildTokamakScene, type TokamakSceneHandles } from "./geometry";
import {
  INITIAL_TOKAMAK_STATE,
  TOKAMAK_CAMERA_PRESETS,
  TOKAMAK_COMPONENTS,
  TOKAMAK_STORAGE_KEY,
  parseTokamakState,
} from "./parts";
import { TokamakControlPanel } from "./TokamakControlPanel";
import { TokamakFallbackDiagram } from "./TokamakFallbackDiagram";

export interface TokamakApparatusV3Props {
  readonly onProgress?: (done: boolean) => void;
}

export function TokamakApparatusV3({ onProgress }: TokamakApparatusV3Props) {
  const [state, setState] = usePersistedLabState(
    TOKAMAK_STORAGE_KEY,
    INITIAL_TOKAMAK_STATE,
    parseTokamakState,
  );

  const sceneHandlesRef = useRef<TokamakSceneHandles | null>(null);

  const eq = useMemo(
    () =>
      computeTokamakEquilibrium({
        channel: state.channel,
        magneticFieldT: state.magneticFieldT,
        heatingPowerMW: state.heatingPowerMW,
        density20: state.density20,
      }),
    [state.channel, state.magneticFieldT, state.heatingPowerMW, state.density20],
  );

  const isCompleted = (state.achievedBreakeven || eq.qGain >= 1.0) && state.comparedChannels;
  useSyncLabProgress(isCompleted, onProgress);

  useEffect(() => {
    sceneHandlesRef.current?.updateLiveParams({
      channel: state.channel,
      magneticFieldT: state.magneticFieldT,
      heatingPowerMW: state.heatingPowerMW,
      density20: state.density20,
    });
  }, [state.channel, state.magneticFieldT, state.heatingPowerMW, state.density20]);

  const buildScene = useCallback(() => {
    const built = buildTokamakScene();
    built.updateLiveParams({
      channel: state.channel,
      magneticFieldT: state.magneticFieldT,
      heatingPowerMW: state.heatingPowerMW,
      density20: state.density20,
    });
    sceneHandlesRef.current = built;
    return built;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div
      data-testid="tokamak-apparatus-v3"
      style={{ display: "grid", gap: "12px", color: "#f8fafc" }}
    >
      <ApparatusViewportV3
        apparatusId="tokamak-v3"
        title="Buồng Giam Giữ Từ Trường Hình Xuyến Tokamak 3D (Mặt Cắt 270° JET / ITER)"
        subtitle={`Giam giữ xoắn ốc ${TOKAMAK_PLASMA_ION_COUNT.toLocaleString("vi-VN")} ion D⁺/T⁺ dọc đường sức B_tor + B_pol ở 100–150 triệu độ K`}
        cameraPresets={TOKAMAK_CAMERA_PRESETS}
        activeCamera={state.cameraMode}
        onCameraChange={(mode) => setState((prev) => ({ ...prev, cameraMode: mode }))}
        cutaway={state.cutaway}
        onCutawayChange={(cut) => setState((prev) => ({ ...prev, cutaway: cut }))}
        components={TOKAMAK_COMPONENTS}
        selectedPartId={state.selectedPartId}
        onSelectPart={(pid) => setState((prev) => ({ ...prev, selectedPartId: pid }))}
        buildScene={buildScene}
        statusBadges={
          <>
            <span
              style={{
                background: "rgba(15, 23, 42, 0.9)",
                border: "1px solid #38bdf8",
                borderRadius: "6px",
                padding: "3px 8px",
                fontSize: "11.5px",
                color: "#e0f2fe",
              }}
            >
              B = <strong>{eq.magneticFieldT.toFixed(1)} T</strong> · T ={" "}
              <strong>{eq.temperatureMK.toFixed(0)} triệu K</strong>
            </span>
            <span
              style={{
                background: "rgba(15, 23, 42, 0.9)",
                border: eq.qGain >= 1 ? "1px solid #22c55e" : "1px solid #f59e0b",
                borderRadius: "6px",
                padding: "3px 8px",
                fontSize: "11.5px",
                color: eq.qGain >= 1 ? "#bbf7d0" : "#fef3c7",
              }}
            >
              P_fus = <strong>{eq.fusionPowerMW.toFixed(1)} MW</strong> ·{" "}
              <strong>Q = {eq.qGain.toFixed(2)}</strong>
            </span>
          </>
        }
        fallbackDiagram={
          <TokamakFallbackDiagram
            selectedPartId={state.selectedPartId}
            onSelectPart={(pid) => setState((prev) => ({ ...prev, selectedPartId: pid }))}
            eq={eq}
          />
        }
      />

      <TokamakControlPanel
        eq={eq}
        onChannelChange={(ch) =>
          setState((prev) => ({
            ...prev,
            channel: ch,
            comparedChannels: prev.comparedChannels || ch !== prev.channel,
          }))
        }
        onMagneticFieldChange={(b) =>
          setState((prev) => {
            const nextEq = computeTokamakEquilibrium({
              channel: prev.channel,
              magneticFieldT: b,
              heatingPowerMW: prev.heatingPowerMW,
              density20: prev.density20,
            });
            return {
              ...prev,
              magneticFieldT: b,
              achievedBreakeven: prev.achievedBreakeven || nextEq.qGain >= 1,
            };
          })
        }
        onHeatingPowerChange={(mw) =>
          setState((prev) => {
            const nextEq = computeTokamakEquilibrium({
              channel: prev.channel,
              magneticFieldT: prev.magneticFieldT,
              heatingPowerMW: mw,
              density20: prev.density20,
            });
            return {
              ...prev,
              heatingPowerMW: mw,
              achievedBreakeven: prev.achievedBreakeven || nextEq.qGain >= 1,
            };
          })
        }
        onDensityChange={(n20) =>
          setState((prev) => ({
            ...prev,
            density20: n20,
          }))
        }
        onApplyPreset={(b, mw, n20) =>
          setState((prev) => ({
            ...prev,
            magneticFieldT: b,
            heatingPowerMW: mw,
            density20: n20,
            achievedBreakeven: prev.achievedBreakeven || b >= 4.0,
          }))
        }
      />
    </div>
  );
}
