"use client";

/**
 * AmsCarbon14ApparatusV3 — Hệ Khối Phổ Kế Gia Tốc AMS Định Tuổi ¹⁴C Khảo Cổ 3D (`b23_carbon14`, < 360 lines).
 */

import { useCallback, useEffect, useMemo, useRef } from "react";
import { usePersistedLabState, useSyncLabProgress } from "@/lib/use-persisted-lab-state";
import { DigitalMeterStrip } from "../../core/readouts";
import { ApparatusViewportV3 } from "../../core/webgl-stage";
import {
  AMS_FRACTION_MODERN_SPEC,
  AMS_SAMPLE_PRESETS,
  AMS_TERMINAL_VOLTAGE_MV_SPEC,
  CARBON14_HALF_LIFE_YEARS,
  computeFractionModernFromAge,
  evaluateAmsCarbon14,
  getAmsSamplePreset,
  QUANT_DATING_EXACT_YEARS,
  QUANT_DATING_TARGET_RATIO,
  verifyQuantitativeDatingAnswer,
} from "../../physics/ams-carbon14-engine";
import {
  AMS_CARBON14_CAMERA_PRESETS,
  AMS_CARBON14_COMPONENTS,
  B23_AMS_CARBON14_STORAGE_KEY,
  INITIAL_AMS_CARBON14_STATE,
  parseAmsCarbon14State,
} from "./parts";
import { createAmsCarbon14SceneRig, type AmsCarbon14SceneRig } from "./geometry";
import {
  AmsCarbon14FallbackDiagram,
  AmsDeltaEEPovOverlay,
} from "./AmsCarbon14FallbackDiagram";

export { B23_AMS_CARBON14_STORAGE_KEY } from "./parts";

export interface AmsCarbon14ApparatusV3Props {
  readonly onProgress?: (done: boolean) => void;
}

export function AmsCarbon14ApparatusV3({ onProgress }: AmsCarbon14ApparatusV3Props) {
  const rigRef = useRef<AmsCarbon14SceneRig | null>(null);
  const [state, setState] = usePersistedLabState(
    B23_AMS_CARBON14_STORAGE_KEY,
    INITIAL_AMS_CARBON14_STATE,
    parseAmsCarbon14State,
  );

  const {
    cameraMode,
    cutaway,
    selectedPartId,
    sampleId,
    customFractionModern,
    terminalVoltageMv,
    testedPresetsCount,
    answerInput,
    answerSubmitted,
  } = state;

  const evaluation = useMemo(
    () => evaluateAmsCarbon14({ sampleId, customFractionModern, terminalVoltageMv, stripperActive: true }),
    [sampleId, customFractionModern, terminalVoltageMv],
  );

  const samplePreset = getAmsSamplePreset(sampleId);
  const parsedAnswerNum = Number(answerInput.replace(",", ".").trim());
  const quantCheck = verifyQuantitativeDatingAnswer(parsedAnswerNum);
  const isAnswerCorrect = answerSubmitted && quantCheck.correct;
  const isComplete = testedPresetsCount >= 2 && isAnswerCorrect;
  useSyncLabProgress(isComplete, onProgress);

  const syncPayload = useMemo(
    () => ({ sampleId, customFractionModern, terminalVoltageMv }),
    [sampleId, customFractionModern, terminalVoltageMv],
  );

  useEffect(() => {
    rigRef.current?.syncState(syncPayload);
  }, [syncPayload]);

  const buildScene = useCallback(() => {
    const rig = createAmsCarbon14SceneRig(syncPayload);
    rigRef.current = rig;
    return rig.built;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const maxPlotAge = 30000, cW = 540, cH = 195, pL = 54, pR = 20, pT = 18, pB = 34;
  const mapX = (yr: number) => pL + ((cW - pL - pR) * Math.min(maxPlotAge, Math.max(0, yr))) / maxPlotAge;
  const mapY = (fm: number) => pT + (cH - pT - pB) * (1 - Math.min(1, Math.max(0, fm)));

  const decayPoly = useMemo(() => {
    const pts: string[] = [];
    for (let i = 0; i <= 60; i++) {
      const yr = (maxPlotAge * i) / 60;
      pts.push(`${mapX(yr).toFixed(1)},${mapY(computeFractionModernFromAge(yr)).toFixed(1)}`);
    }
    return pts.join(" ");
  }, []);

  return (
    <div
      data-testid="ams-carbon14-apparatus-v3"
      style={{ display: "grid", gap: "16px", padding: "16px", background: "#ffffff", borderRadius: "12px", border: "1px solid #cbd5e1", minWidth: 0, maxWidth: "100%" }}
    >
      <div style={{ display: "grid", gap: "12px", padding: "14px", background: "#0f172a", color: "#f8fafc", borderRadius: "10px", border: "1px solid #334155" }}>
        <div>
          <div style={{ fontSize: "13px", fontWeight: 700, color: "#fde047", marginBottom: "8px" }}>
            1. Xoay mâm mẫu khảo cổ nạp vào nguồn phún xạ Cs⁺ (T₁/₂ = 5 730 năm):
          </div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: "8px" }}>
            {AMS_SAMPLE_PRESETS.map((preset) => {
              const active = sampleId === preset.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  data-ams-sample-btn={preset.id}
                  onClick={() =>
                    setState((prev) => ({
                      ...prev,
                      sampleId: preset.id,
                      testedPresetsCount: prev.sampleId !== preset.id ? prev.testedPresetsCount + 1 : prev.testedPresetsCount,
                    }))
                  }
                  style={{ padding: "7px 12px", minHeight: "36px", fontSize: "12.5px", fontWeight: 700, borderRadius: "7px", border: active ? "2px solid #38bdf8" : "1px solid #475569", background: active ? "rgba(14, 165, 233, 0.25)" : "#1e293b", color: "#f8fafc", cursor: "pointer" }}
                >
                  {preset.nameVi}
                </button>
              );
            })}
          </div>
          <div style={{ fontSize: "12px", color: "#bae6fd", marginTop: "6px" }}>
            • <strong>Mô tả mẫu:</strong> {samplePreset.contextVi}
          </div>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 240px), 1fr))", gap: "12px", alignItems: "end" }}>
          <label style={{ display: "grid", gap: "4px", fontSize: "12.5px" }}>
            <span>Tỉ số mẫu khảo cổ tùy chỉnh <strong>H/H₀ = N/N₀ = {(evaluation.fractionModern * 100).toFixed(2)}%</strong>:</span>
            <input
              type="range"
              data-testid="ams-custom-ratio-slider"
              min={AMS_FRACTION_MODERN_SPEC.min}
              max={AMS_FRACTION_MODERN_SPEC.max}
              step={AMS_FRACTION_MODERN_SPEC.step}
              value={sampleId === "custom" ? customFractionModern : evaluation.fractionModern}
              onChange={(e) =>
                setState((prev) => ({
                  ...prev,
                  sampleId: "custom",
                  customFractionModern: Number(e.target.value),
                  testedPresetsCount: Math.max(2, prev.testedPresetsCount),
                }))
              }
            />
          </label>

          <label style={{ display: "grid", gap: "4px", fontSize: "12.5px" }}>
            <span>
              Cao áp cực trung tâm Tandem <strong>+{evaluation.terminalVoltageMv.toFixed(1)} MV</strong> → Động năng <strong style={{ color: "#34d399" }}>E(C³⁺) = {evaluation.exitEnergyMeV.toFixed(1)} MeV</strong>:
            </span>
            <input
              type="range"
              data-testid="ams-terminal-voltage-slider"
              min={AMS_TERMINAL_VOLTAGE_MV_SPEC.min}
              max={AMS_TERMINAL_VOLTAGE_MV_SPEC.max}
              step={AMS_TERMINAL_VOLTAGE_MV_SPEC.step}
              value={evaluation.terminalVoltageMv}
              onChange={(e) => setState((prev) => ({ ...prev, terminalVoltageMv: Number(e.target.value) }))}
            />
          </label>
        </div>
      </div>

      <DigitalMeterStrip
        items={[
          { label: "Tỉ số đồng vị ¹⁴C / ¹²C", value: `${(evaluation.c14ToC12Ratio * 1e12).toFixed(3)}×10⁻¹²`, tone: "accent" },
          { label: "Tỉ số còn lại N/N₀ = H/H₀", value: `${(evaluation.fractionModern * 100).toFixed(2)}%`, tone: "ok" },
          { label: "Dòng cốc Faraday ¹²C³⁺", value: evaluation.c12FaradayCurrentMicroAmp.toFixed(1), unit: "µA", tone: "default" },
          { label: "Tuổi khảo cổ khớp t", value: Math.round(evaluation.fittedAgeYears).toLocaleString("en-US"), unit: "năm", tone: "warn" },
        ]}
      />

      <ApparatusViewportV3
        apparatusId="ams-carbon14"
        title="Hệ Khối Phổ Kế Gia Tốc AMS Định Tuổi ¹⁴C Khảo Cổ 3D"
        subtitle="Mâm mẫu & Cs⁺ → Gia tốc đôi Tandem +3 MV (Bóc e⁻ C⁻→C³⁺ & Phá ¹³CH/¹²CH₂) → Nam châm tách ¹²C/¹³C/¹⁴C → Đầu dò ¹⁴C³⁺"
        cameraPresets={AMS_CARBON14_CAMERA_PRESETS}
        activeCamera={cameraMode}
        onCameraChange={(mode) => setState((prev) => ({ ...prev, cameraMode: mode }))}
        cutaway={cutaway}
        onCutawayChange={(next) => setState((prev) => ({ ...prev, cutaway: next }))}
        components={AMS_CARBON14_COMPONENTS}
        selectedPartId={selectedPartId}
        onSelectPart={(id) => setState((prev) => ({ ...prev, selectedPartId: id }))}
        buildScene={buildScene}
        minHeightPx={400}
        povTitle="Buồng đếm ion hóa đa anode ΔE – E (¹⁴C)"
        renderPovOverlay={() => <AmsDeltaEEPovOverlay evaluation={evaluation} />}
        statusBadges={
          <>
            <span style={{ padding: "4px 10px", borderRadius: "6px", background: "rgba(15, 23, 42, 0.9)", border: "1px solid #38bdf8", color: "#e0f2fe", fontSize: "12px", fontWeight: 700 }}>
              t = −5 730 · log₂({evaluation.fractionModern.toFixed(4)}) ≈ {Math.round(evaluation.fittedAgeYears).toLocaleString("en-US")} năm
            </span>
            <span style={{ padding: "4px 10px", borderRadius: "6px", background: "rgba(6, 78, 59, 0.9)", border: "1px solid #34d399", color: "#a7f3d0", fontSize: "11.5px", fontWeight: 700 }}>
              Phân tử nhiễu ¹³CH / ¹²CH₂: ĐÃ PHÁ SẠCH TẠI KÊNH BÓC e⁻
            </span>
          </>
        }
        fallbackDiagram={
          <AmsCarbon14FallbackDiagram
            evaluation={evaluation}
            cutaway={cutaway}
            selectedPartId={selectedPartId}
            onSelectPart={(id) => setState((prev) => ({ ...prev, selectedPartId: id }))}
          />
        }
      />

      <div style={{ padding: "12px 14px", borderRadius: "10px", background: "#081120", color: "#f8fafc", border: "1px solid #1e293b" }}>
        <div style={{ display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: "8px", marginBottom: "6px", fontSize: "12.5px" }}>
          <strong style={{ color: "#38bdf8" }}>Đường chuẩn định tuổi Cacbon-14: N(t)/N₀ = H(t)/H₀ = 2^(−t / 5 730 năm)</strong>
          <span style={{ color: "#fde047", fontFamily: "monospace" }}>Số chu kì đã qua: t / T₁/₂ = {evaluation.elapsedHalfLives.toFixed(2)} chu kì</span>
        </div>
        <svg data-testid="ams-calibration-curve" viewBox={`0 0 ${cW} ${cH}`} role="img" aria-label="Đồ thị khớp tuổi phóng xạ C-14 theo tỉ số H trên H0" style={{ width: "100%", height: "auto", display: "block" }}>
          {[1, 0.5, 0.25, 0.125, 0].map((fm) => (
            <g key={fm}>
              <line x1={pL} y1={mapY(fm)} x2={cW - pR} y2={mapY(fm)} stroke="#1e293b" strokeDasharray={fm === 0 || fm === 1 ? undefined : "3 3"} />
              <text x={pL - 6} y={mapY(fm) + 4} textAnchor="end" fill="#94a3b8" fontSize="10">{(fm * 100).toFixed(1)}%</text>
            </g>
          ))}
          {[0, 1, 2, 3, 4, 5].map((k) => {
            const yr = k * CARBON14_HALF_LIFE_YEARS;
            return (
              <g key={k}>
                <line x1={mapX(yr)} y1={pT} x2={mapX(yr)} y2={cH - pB} stroke="#1e293b" />
                <text x={mapX(yr)} y={cH - 12} textAnchor="middle" fill="#cbd5e1" fontSize="10">{yr.toLocaleString("en-US")} năm</text>
              </g>
            );
          })}
          <path d={`M ${pL} ${pT} V ${cH - pB} H ${cW - pR}`} fill="none" stroke="#64748b" strokeWidth="1.4" />
          <polyline points={decayPoly} fill="none" stroke="#38bdf8" strokeWidth="2.4" />
          <line x1={pL} y1={mapY(evaluation.fractionModern)} x2={mapX(evaluation.fittedAgeYears)} y2={mapY(evaluation.fractionModern)} stroke="#fb7185" strokeDasharray="4 3" />
          <line x1={mapX(evaluation.fittedAgeYears)} y1={mapY(evaluation.fractionModern)} x2={mapX(evaluation.fittedAgeYears)} y2={cH - pB} stroke="#fb7185" strokeDasharray="4 3" />
          <circle cx={mapX(evaluation.fittedAgeYears)} cy={mapY(evaluation.fractionModern)} r="5.5" fill="#fb7185" stroke="#ffffff" strokeWidth="1.5" />
        </svg>
      </div>

      <div style={{ padding: "14px", borderRadius: "10px", background: "#f8fafc", border: "1px solid #cbd5e1" }}>
        <div style={{ fontWeight: 700, fontSize: "14px", color: "#0f172a", marginBottom: "6px" }}>Bài toán định lượng khảo cổ ¹⁴C:</div>
        <p style={{ margin: "0 0 10px", fontSize: "13.5px", lineHeight: 1.55, color: "#1e293b" }}>
          Một mẫu cọc gỗ cổ khai quật tại di chỉ khảo cổ có tỉ số đồng vị <code>(¹⁴C / ¹²C)</code> bằng <strong>{(QUANT_DATING_TARGET_RATIO * 100).toFixed(0)}%</strong> (tức <code>H / H₀ = N / N₀ = 0,350</code>) so với mẫu gỗ tươi đối chứng. Biết chu kì bán rã của <code>¹⁴C</code> là <strong>T₁/₂ = 5 730 năm</strong>. Em hãy dùng thanh trượt tùy chỉnh trên máy AMS (hoặc công thức <code>t = −5 730 · log₂(0,350)</code>) để tìm tuổi mẫu cọc gỗ (đơn vị: năm):
        </p>

        <div style={{ display: "flex", flexWrap: "wrap", gap: "8px", alignItems: "center" }}>
          <input
            type="number"
            data-testid="ams-quant-age-input"
            placeholder="Nhập số năm (vd: 8680)"
            value={answerInput}
            onChange={(e) => setState((prev) => ({ ...prev, answerInput: e.target.value, answerSubmitted: false }))}
            style={{ padding: "8px 12px", minHeight: "38px", width: "210px", fontSize: "14px", borderRadius: "7px", border: "1px solid #94a3b8" }}
          />
          <button
            type="button"
            data-testid="submit-ams-quant-btn"
            disabled={answerInput.trim().length === 0}
            onClick={() => setState((prev) => ({ ...prev, answerSubmitted: true }))}
            style={{ padding: "8px 16px", minHeight: "38px", fontSize: "13.5px", fontWeight: 700, borderRadius: "7px", border: "none", background: answerInput.trim().length > 0 ? "#1d4ed8" : "#94a3b8", color: "#ffffff", cursor: answerInput.trim().length > 0 ? "pointer" : "not-allowed" }}
          >
            Kiểm tra kết quả định tuổi
          </button>
          <button
            type="button"
            onClick={() => setState((prev) => ({ ...prev, sampleId: "custom", customFractionModern: QUANT_DATING_TARGET_RATIO, testedPresetsCount: Math.max(2, prev.testedPresetsCount) }))}
            style={{ padding: "8px 12px", minHeight: "38px", fontSize: "12.5px", fontWeight: 600, borderRadius: "7px", border: "1px solid #0284c7", background: "#f0f9ff", color: "#0369a1", cursor: "pointer" }}
          >
            Nạp mẫu H/H₀ = 0,350 vào máy AMS
          </button>
        </div>

        {answerSubmitted && (
          <div role="status" style={{ marginTop: "10px", padding: "10px 12px", borderRadius: "6px", background: isAnswerCorrect ? "#ecfdf5" : "#fef2f2", borderLeft: isAnswerCorrect ? "4px solid #16a34a" : "4px solid #dc2626", fontSize: "13px", lineHeight: 1.55 }}>
            {isAnswerCorrect
              ? `✓ Chính xác! t = −5 730 · log₂(0,350) = −5 730 · ln(0,350)/ln(2) ≈ ${Math.round(QUANT_DATING_EXACT_YEARS).toLocaleString("en-US")} năm (sai số đáp án của em chỉ ${Math.round(quantCheck.errorYears)} năm).`
              : `Chưa khớp (kết quả chuẩn là t = −5 730 · log₂(0,350) ≈ ${Math.round(QUANT_DATING_EXACT_YEARS)} năm, cho phép ±120 năm). Em có thể bấm “Nạp mẫu H/H₀ = 0,350 vào máy AMS” để đối chiếu trực tiếp trên trạm đo!`}
          </div>
        )}

        <div style={{ marginTop: "10px", fontSize: "12.5px", color: "#475569" }}>
          Tiến độ hoàn thành mục: Khảo sát ≥ 2 mẫu trên mâm xoay {testedPresetsCount >= 2 ? "✓" : "○"} · Giải đúng bài toán định tuổi ¹⁴C {isAnswerCorrect ? "✓" : "○"}
          {isComplete && <strong style={{ color: "#15803d" }}> — ✓ Đã hoàn thành!</strong>}
        </div>
      </div>
    </div>
  );
}

export default AmsCarbon14ApparatusV3;
