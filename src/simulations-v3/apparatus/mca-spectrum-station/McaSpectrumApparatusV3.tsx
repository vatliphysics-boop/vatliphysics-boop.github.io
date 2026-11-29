"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useSyncLabProgress } from "@/lib/use-persisted-lab-state";
import { DigitalMeterStrip, McaSpectrumReadout } from "../../core/readouts";
import { clampSimulationDt } from "../../core/types";
import { ApparatusViewportV3, type BuiltV3Scene } from "../../core/webgl-stage";
import {
  createMcaSpectrumEngine,
  MCA_KEV_PER_CHANNEL,
  MCA_REACTION_CASES,
  type McaReactionCaseId,
  type McaSpectrumAction,
} from "../../physics/mca-spectrum-engine";
import { buildMcaSpectrumSceneRig, type McaSpectrumRigHandle } from "./geometry";
import { McaConservationPanel } from "./McaConservationPanel";
import { McaSpectrumFallbackDiagram } from "./McaSpectrumFallbackDiagram";
import { McaSpectrumPovOverlay } from "./McaSpectrumPovOverlay";
import {
  MCA_SPECTRUM_CAMERA_PRESETS,
  MCA_SPECTRUM_COMPONENTS,
  type McaSpectrumCameraMode,
} from "./parts";

export interface McaSpectrumApparatusV3Props {
  readonly onProgress?: (done: boolean) => void;
}

export function McaSpectrumApparatusV3({ onProgress }: McaSpectrumApparatusV3Props) {
  const [initialEngine] = useState(() => createMcaSpectrumEngine(20260253));
  const engineRef = useRef(initialEngine);
  const simStateRef = useRef(initialEngine.initialState);
  const rigRef = useRef<McaSpectrumRigHandle | null>(null);

  const [uiState, setUiState] = useState(() => initialEngine.initialState);
  const [activeCamera, setActiveCamera] = useState<McaSpectrumCameraMode>("overview");
  const [cutaway, setCutaway] = useState(false);
  const [exploded, setExploded] = useState(false);
  const [selectedPartId, setSelectedPartId] = useState<string | null>(null);
  const [inspectedCases, setInspectedCases] = useState<readonly McaReactionCaseId[]>([
    "po210_alpha",
  ]);
  const [movedCursor, setMovedCursor] = useState(false);

  const dispatch = useCallback((action: McaSpectrumAction) => {
    const next = engineRef.current.dispatch(simStateRef.current, action);
    simStateRef.current = next;
    rigRef.current?.updateFromState(next.data, next.clock);
    setUiState(next);

    if (action.type === "select_case") {
      setInspectedCases((prev) =>
        prev.includes(action.caseId) ? prev : [...prev, action.caseId],
      );
    }
    if (action.type === "set_cursor_channel" || action.type === "jump_to_peak") {
      setMovedCursor(true);
    }
  }, []);

  useEffect(() => {
    let rafId = 0;
    let lastMs = performance.now();
    let uiAccum = 0;

    const tick = (nowMs: number) => {
      const dt = clampSimulationDt((nowMs - lastMs) / 1000);
      lastMs = nowMs;
      simStateRef.current = engineRef.current.step(simStateRef.current, dt);
      uiAccum += dt;
      if (uiAccum >= 0.08) {
        uiAccum = 0;
        setUiState(simStateRef.current);
      }
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, []);

  const buildScene = useCallback((): BuiltV3Scene => {
    const rig = buildMcaSpectrumSceneRig();
    rigRef.current = rig;
    rig.updateFromState(simStateRef.current.data, simStateRef.current.clock);
    return {
      root: rig.root,
      onFrame: (_dt, elapsedSec) => {
        rig.updateFromState(simStateRef.current.data, elapsedSec);
      },
      setCutaway: (enabled) => rig.setCutaway(enabled),
      setExploded: (amount) => rig.setExploded(amount),
      setSelectedPart: (partId) => rig.setSelectedPart(partId),
      disposeExtra: () => {
        rigRef.current = null;
      },
    };
  }, []);

  const data = uiState.data;
  const reaction = MCA_REACTION_CASES[data.caseId];
  const cursorEnergyMeV = (data.cursorChannel * MCA_KEV_PER_CHANNEL) / 1000;

  const done = inspectedCases.length >= 2 || (movedCursor && data.totalEvents >= 300);
  useSyncLabProgress(done, onProgress);

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
      <ApparatusViewportV3
        apparatusId="b25-mca-spectrum"
        title="Trạm Phân Tích Phổ Năng Lượng Hạt Nhân Đa Kênh (MCA) & Động Học Phản Ứng"
        subtitle="Buồng chân không PIPS + HPGe thu nhận đồng thời hạt nhẹ và hạt nhân con giật lùi để kiểm chứng bảo toàn A, Z, động lượng & Q = Δm·931,5 MeV"
        cameraPresets={MCA_SPECTRUM_CAMERA_PRESETS}
        activeCamera={activeCamera}
        onCameraChange={setActiveCamera}
        cutaway={cutaway}
        onCutawayChange={setCutaway}
        exploded={exploded}
        onExplodedChange={setExploded}
        components={MCA_SPECTRUM_COMPONENTS}
        selectedPartId={selectedPartId}
        onSelectPart={setSelectedPartId}
        buildScene={buildScene}
        povTitle="Màn hình Phổ kế Đa kênh MCA (Đỉnh K_α & E_γ)"
        renderPovOverlay={() => <McaSpectrumPovOverlay data={data} />}
        minHeightPx={420}
        statusBadges={
          <>
            <span
              style={{
                background: "rgba(15, 23, 42, 0.9)",
                border: "1px solid #fbbf24",
                borderRadius: "999px",
                padding: "3px 10px",
                fontSize: "11.5px",
                color: "#fef08a",
                fontWeight: 700,
              }}
            >
              {reaction.equationDisplay} · Q = {reaction.qMeV.toFixed(3)} MeV
            </span>
            <span
              style={{
                background: "rgba(15, 23, 42, 0.9)",
                border: "1px solid #38bdf8",
                borderRadius: "999px",
                padding: "3px 10px",
                fontSize: "11.5px",
                color: "#e0f2fe",
              }}
            >
              Tổng sự kiện ADC: {data.totalEvents} · {data.acquiring ? "ĐANG THU PHỔ" : "TẠM DỪNG"}
            </span>
          </>
        }
        fallbackDiagram={
          <McaSpectrumFallbackDiagram
            data={data}
            cutaway={cutaway}
            selectedPartId={selectedPartId}
            onSelectPart={setSelectedPartId}
          />
        }
      />

      <DigitalMeterStrip
        items={[
          {
            label: "Năng lượng tỏa ra Q",
            value: reaction.qMeV.toFixed(3),
            unit: "MeV",
            tone: "warn",
          },
          {
            label: reaction.primaryLabel,
            value: reaction.primaryPeakMeV.toFixed(3),
            unit: "MeV",
            tone: "ok",
          },
          {
            label: reaction.secondaryLabel,
            value: reaction.secondaryPeakMeV.toFixed(3),
            unit: "MeV",
            tone: "accent",
          },
          {
            label: "Con trỏ ROI đang đọc",
            value: cursorEnergyMeV.toFixed(3),
            unit: "MeV",
            tone: "default",
          },
        ]}
      />

      {/* Curated Nuclear Reaction & Decay Case Selector + MCA Acquisition Controls */}
      <div
        style={{
          background: "#0f172a",
          border: "1px solid #1e293b",
          borderRadius: "12px",
          padding: "12px 14px",
          display: "flex",
          flexDirection: "column",
          gap: "10px",
        }}
      >
        <div style={{ fontSize: "12px", fontWeight: 700, color: "#38bdf8" }}>
          Chọn phép đo phản ứng / phân rã hạt nhân trong buồng chân không:
        </div>

        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))",
            gap: "8px",
          }}
        >
          {(Object.keys(MCA_REACTION_CASES) as McaReactionCaseId[]).map((caseId) => {
            const c = MCA_REACTION_CASES[caseId];
            const active = data.caseId === caseId;
            return (
              <button
                key={caseId}
                type="button"
                data-testid={`mca-case-${caseId}`}
                onClick={() => dispatch({ type: "select_case", caseId })}
                style={{
                  textAlign: "left",
                  padding: "8px 10px",
                  borderRadius: "8px",
                  cursor: "pointer",
                  border: active ? "1px solid #38bdf8" : "1px solid #334155",
                  background: active ? "#082f49" : "#1e293b",
                  color: "#f8fafc",
                }}
              >
                <div style={{ fontSize: "12px", fontWeight: 700, color: "#fef08a" }}>
                  {c.equationDisplay}
                </div>
                <div style={{ fontSize: "11px", color: "#cbd5e1", marginTop: "2px" }}>
                  {c.shortTitle}
                </div>
              </button>
            );
          })}
        </div>

        <div style={{ display: "flex", flexWrap: "wrap", gap: "8px", alignItems: "center" }}>
          <button
            type="button"
            data-testid="mca-jump-primary"
            onClick={() => dispatch({ type: "jump_to_peak", which: "primary" })}
            style={{
              padding: "6px 11px",
              borderRadius: "7px",
              fontSize: "12px",
              fontWeight: 600,
              cursor: "pointer",
              border: "1px solid #4ade80",
              background: "#14532d",
              color: "#dcfce7",
            }}
          >
            🎯 Đưa con trỏ tới đỉnh K₁ ({reaction.primaryPeakMeV.toFixed(3)} MeV)
          </button>

          <button
            type="button"
            data-testid="mca-jump-secondary"
            onClick={() => dispatch({ type: "jump_to_peak", which: "secondary" })}
            style={{
              padding: "6px 11px",
              borderRadius: "7px",
              fontSize: "12px",
              fontWeight: 600,
              cursor: "pointer",
              border: "1px solid #38bdf8",
              background: "#0c4a6e",
              color: "#e0f2fe",
            }}
          >
            🎯 Đưa con trỏ tới đỉnh K₂ ({reaction.secondaryPeakMeV.toFixed(3)} MeV)
          </button>

          <button
            type="button"
            data-testid="mca-burst-btn"
            onClick={() => dispatch({ type: "burst_events", count: 500 })}
            style={{
              padding: "6px 11px",
              borderRadius: "7px",
              fontSize: "12px",
              cursor: "pointer",
              border: "1px solid #eab308",
              background: "#713f12",
              color: "#fef9c3",
              fontWeight: 600,
            }}
          >
            ⚡ Tích lũy nhanh +500 sự kiện
          </button>

          <button
            type="button"
            onClick={() => dispatch({ type: "toggle_acquiring" })}
            style={{
              padding: "6px 11px",
              borderRadius: "7px",
              fontSize: "12px",
              cursor: "pointer",
              border: "1px solid #475569",
              background: "#1e293b",
              color: "#e2e8f0",
            }}
          >
            {data.acquiring ? "⏸ Tạm dừng thu phổ" : "▶ Tiếp tục thu phổ"}
          </button>

          <button
            type="button"
            onClick={() => dispatch({ type: "clear_spectrum" })}
            style={{
              padding: "6px 11px",
              borderRadius: "7px",
              fontSize: "12px",
              cursor: "pointer",
              border: "1px solid #475569",
              background: "#1e293b",
              color: "#cbd5e1",
            }}
          >
            Xóa phổ về 0
          </button>
        </div>
      </div>

      {/* Live Multi-Channel Analyzer Spectrum Readout */}
      <McaSpectrumReadout
        title={`Phổ năng lượng đa kênh MCA (PIPS + HPGe · 20 keV/kênh) — ${reaction.shortTitle}`}
        bins={data.bins}
        cursorChannel={data.cursorChannel}
        onCursorChange={(channel) => dispatch({ type: "set_cursor_channel", channel })}
        energyUnit="MeV"
        highlightAnnotation={`Đỉnh lý thuyết: ${reaction.peaks.map((p) => p.label).join("  |  ")}  ·  Tổng Q = ${reaction.qMeV.toFixed(3)} MeV`}
      />

      {/* Conservation of A, Z, Momentum & Q = deltaM * 931.5 MeV Verification Panel */}
      <McaConservationPanel
        reaction={reaction}
        cursorEnergyMeV={cursorEnergyMeV}
        cursorChannel={data.cursorChannel}
      />
    </div>
  );
}

export default McaSpectrumApparatusV3;
