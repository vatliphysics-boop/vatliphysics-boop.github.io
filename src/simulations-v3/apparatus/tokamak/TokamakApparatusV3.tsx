"use client";

import { useCallback, useEffect, useMemo, useRef } from "react";
import { usePersistedLabState, useSyncLabProgress } from "@/lib/use-persisted-lab-state";
import { ApparatusViewportV3 } from "../../core/webgl-stage";
import {
  TOKAMAK_PLASMA_ION_COUNT,
  computeTokamakEquilibrium,
  type TokamakEquilibriumResult,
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

function TokamakEndoscopePovOverlay({ eq }: { readonly eq: TokamakEquilibriumResult }) {
  const rx = Math.round(52 * eq.pinchRadiusNorm);
  const ry = Math.round(44 * eq.pinchRadiusNorm);
  const burning = eq.qGain >= 1.0;

  return (
    <svg
      viewBox="0 0 236 146"
      role="img"
      aria-label="Camera nội soi lòng buồng hình xuyến Torus và máng Divertor Tungsten"
      style={{
        width: "100%",
        height: "auto",
        display: "block",
        background: "#040812",
        borderRadius: "6px",
        border: eq.wallDetached ? "1px solid #1e3a5f" : "1px solid #fb7185",
      }}
    >
      {/* Curved Beryllium-Tiled Torus Interior Perspective */}
      <ellipse cx={118} cy={70} rx={96} ry={54} fill="#091120" stroke="#475569" strokeWidth={2} />
      {[36, 54, 72, 90, 108].map((ryGrid) => (
        <ellipse
          key={ryGrid}
          cx={118}
          cy={70}
          rx={Math.round(ryGrid * 1.65)}
          ry={ryGrid}
          fill="none"
          stroke="rgba(148, 163, 184, 0.14)"
          strokeDasharray="4 4"
        />
      ))}

      {/* Central Solenoid Inner Column Wall on Left */}
      <path d="M 38 24 Q 58 70 38 116" fill="none" stroke="#94a3b8" strokeWidth={3.2} />

      {/* Multi-Shell Volumetric Pinched Plasma Column */}
      <ellipse
        cx={132}
        cy={66}
        rx={rx + 12}
        ry={ry + 8}
        fill={burning ? "rgba(250, 204, 21, 0.14)" : "rgba(56, 189, 248, 0.14)"}
      />
      <ellipse
        cx={132}
        cy={66}
        rx={rx}
        ry={ry}
        fill={burning ? "rgba(253, 224, 71, 0.34)" : "rgba(34, 211, 238, 0.28)"}
        stroke={burning ? "#fde047" : "#38bdf8"}
        strokeWidth={1.8}
      />

      {/* Helical Twist Ribbons */}
      <path
        d="M 88 58 Q 132 38 176 64"
        fill="none"
        stroke={burning ? "#fef08a" : "#67e8f9"}
        strokeWidth={1.4}
        strokeDasharray="4 2"
      />
      <path
        d="M 88 74 Q 132 94 176 68"
        fill="none"
        stroke={burning ? "#fef08a" : "#67e8f9"}
        strokeWidth={1.4}
        strokeDasharray="4 2"
      />

      {/* Bottom W-Divertor Cassette & Strike-Point Legs */}
      <line x1={122} y1={66 + ry} x2={106} y2={118} stroke="#fb7185" strokeWidth={1.8} strokeDasharray="3 2" />
      <line x1={142} y1={66 + ry} x2={158} y2={118} stroke="#fb7185" strokeWidth={1.8} strokeDasharray="3 2" />
      <path d="M 96 114 L 112 124 L 152 124 L 168 114" fill="#1e293b" stroke="#f59e0b" strokeWidth={2.2} />

      <text x={10} y={16} fill="#67e8f9" fontSize="8" fontFamily="monospace" fontWeight="700">
        IR-CAM · T={eq.temperatureMK.toFixed(0)}MK
      </text>
      <text x={226} y={16} textAnchor="end" fill={burning ? "#4ade80" : "#fde047"} fontSize="8" fontFamily="monospace" fontWeight="700">
        Q={eq.qGain.toFixed(2)}
      </text>
      <text x={10} y={139} fill={eq.wallDetached ? "#86efac" : "#fda4af"} fontSize="8" fontWeight="700">
        {eq.wallDetached ? "✓ Tách vách Be" : "⚠ Chạm vách!"}
      </text>
      <text x={226} y={139} textAnchor="end" fill="#cbd5e1" fontSize="8" fontFamily="monospace">
        Divertor W
      </text>
    </svg>
  );
}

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

  const renderPovOverlay = useCallback(
    () => <TokamakEndoscopePovOverlay eq={eq} />,
    [eq],
  );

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
        povTitle="Camera nội soi lòng buồng Torus & Divertor"
        renderPovOverlay={renderPovOverlay}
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
