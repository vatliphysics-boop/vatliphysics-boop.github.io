"use client";

/**
 * RadiationFieldApparatusV3 — Buồng sương & Vùng điện – từ trường 3D khảo sát α, β⁻, β⁺, γ (< 360 lines).
 */

import { useCallback, useEffect, useMemo, useRef, type CSSProperties } from "react";
import { usePersistedLabState, useSyncLabProgress } from "@/lib/use-persisted-lab-state";
import { ApparatusViewportV3 } from "../../core/webgl-stage";
import {
  computeRadiationFieldTrajectory,
  getFieldVectors,
  getRadiationSpeciesMeta,
  RADIATION_SPECIES_LIST,
  type AbsorberMaterial,
  type RadiationSpecies,
} from "../../physics/radiation-field-engine";
import {
  ABSORBER_LABELS,
  B23_RADIATION_FIELD_STORAGE_KEY,
  INITIAL_RADIATION_FIELD_STATE,
  parseRadiationFieldState,
  RADIATION_FIELD_CAMERA_PRESETS,
  RADIATION_FIELD_COMPONENTS,
  RADIATION_FIELD_CORRECT_QUIZ_INDEX,
  RADIATION_FIELD_QUIZ_OPTIONS,
} from "./parts";
import { createRadiationFieldSceneRig, type RadiationFieldSceneRig } from "./geometry";
import {
  RadiationFieldFallbackDiagram,
  RadiationFieldZnSPovOverlay,
} from "./RadiationFieldFallbackDiagram";

export { B23_RADIATION_FIELD_STORAGE_KEY, type BeamSelectionMode } from "./parts";

export interface RadiationFieldApparatusV3Props {
  readonly onProgress?: (done: boolean) => void;
}

const CELL: CSSProperties = { padding: "8px 10px", border: "1px solid #cbd5e1" };
const PILL_BTN = (active: boolean): CSSProperties => ({
  padding: "6px 12px",
  minHeight: "36px",
  fontSize: "13px",
  fontWeight: 700,
  borderRadius: "6px",
  border: active ? "2px solid #0f62fe" : "1px solid #94a3b8",
  background: active ? "#edf5ff" : "#ffffff",
  color: active ? "#002d9c" : "#0f172a",
  cursor: "pointer",
});

export function RadiationFieldApparatusV3({ onProgress }: RadiationFieldApparatusV3Props) {
  const rigRef = useRef<RadiationFieldSceneRig | null>(null);
  const [state, setState] = usePersistedLabState(
    B23_RADIATION_FIELD_STORAGE_KEY,
    INITIAL_RADIATION_FIELD_STATE,
    parseRadiationFieldState,
  );

  const {
    cameraMode,
    cutaway,
    selectedPartId,
    beamSelection,
    fieldMode,
    polarity,
    absorber,
    showCondensation,
    showExplanatoryModel,
    testedElectric,
    testedMagnetic,
    testedPolarityFlip,
    quizChoice,
    quizSubmitted,
  } = state;

  const activeSpeciesList: readonly RadiationSpecies[] = useMemo(
    () => (beamSelection === "all" ? (["alpha", "beta_minus", "beta_plus", "gamma"] as const) : [beamSelection]),
    [beamSelection],
  );

  const trajectories = useMemo(
    () => activeSpeciesList.map((sp) => computeRadiationFieldTrajectory(sp, fieldMode, polarity, absorber)),
    [activeSpeciesList, fieldMode, polarity, absorber],
  );

  const isQuizCorrect = quizSubmitted && quizChoice === RADIATION_FIELD_CORRECT_QUIZ_INDEX;
  const isComplete = testedElectric && testedMagnetic && testedPolarityFlip && isQuizCorrect;
  useSyncLabProgress(isComplete, onProgress);

  const syncPayload = useMemo(
    () => ({ beamSelection, fieldMode, polarity, absorber, showCondensation, showExplanatoryModel }),
    [beamSelection, fieldMode, polarity, absorber, showCondensation, showExplanatoryModel],
  );

  useEffect(() => {
    rigRef.current?.syncState(syncPayload);
  }, [syncPayload]);

  const buildScene = useCallback(() => {
    const rig = createRadiationFieldSceneRig(syncPayload);
    rigRef.current = rig;
    return rig.built;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const fieldVectors = getFieldVectors(fieldMode, polarity);

  return (
    <div
      data-testid="radiation-field-apparatus-v3"
      style={{ display: "grid", gap: "16px", padding: "16px", background: "#ffffff", borderRadius: "12px", border: "1px solid #cbd5e1", minWidth: 0, maxWidth: "100%" }}
    >
      <div style={{ display: "grid", gap: "12px", padding: "14px", background: "#f8fafc", border: "1px solid #cbd5e1", borderRadius: "10px" }}>
        <div style={{ display: "flex", flexWrap: "wrap", gap: "8px", alignItems: "center" }}>
          <strong style={{ fontSize: "13.5px", color: "#0f172a", marginRight: "4px" }}>1. Chọn vùng trường 3D:</strong>
          {(
            [
              { mode: "none", label: "Buồng sương tự do (Tắt trường)" },
              { mode: "electric", label: "⚡ Điện trường đều E (2 bản tụ ±U)" },
              { mode: "magnetic", label: "🧲 Từ trường đều B (Nam châm N–S)" },
            ] as const
          ).map((item) => (
            <button
              key={item.mode}
              type="button"
              data-field-mode-btn={item.mode}
              onClick={() =>
                setState((prev) => ({
                  ...prev,
                  fieldMode: item.mode,
                  testedElectric: prev.testedElectric || item.mode === "electric",
                  testedMagnetic: prev.testedMagnetic || item.mode === "magnetic",
                }))
              }
              style={PILL_BTN(fieldMode === item.mode)}
            >
              {item.label}
            </button>
          ))}

          {fieldMode !== "none" && (
            <button
              type="button"
              data-flip-polarity-btn
              onClick={() =>
                setState((prev) => ({
                  ...prev,
                  polarity: prev.polarity === "normal" ? "reversed" : "normal",
                  testedPolarityFlip: true,
                }))
              }
              style={{ padding: "7px 14px", minHeight: "38px", fontSize: "13px", fontWeight: 700, borderRadius: "7px", border: "1.5px solid #d97706", background: "#fffbeb", color: "#92400e", cursor: "pointer" }}
            >
              ⇄ Đảo cực cầu dao{" "}
              {fieldMode === "electric"
                ? polarity === "normal"
                  ? "(Trên + / Dưới −)"
                  : "(Trên − / Dưới +)"
                : polarity === "normal"
                  ? "(B ⊗ vào trong)"
                  : "(B ⊙ ra ngoài)"}
            </button>
          )}
        </div>

        <div style={{ display: "flex", flexWrap: "wrap", gap: "8px", alignItems: "center" }}>
          <strong style={{ fontSize: "13.5px", color: "#0f172a", marginRight: "4px" }}>2. Chùm tia khảo sát:</strong>
          <button type="button" data-beam-select-btn="all" onClick={() => setState((prev) => ({ ...prev, beamSelection: "all" }))} style={PILL_BTN(beamSelection === "all")}>
            Chùm hỗn hợp tách nhánh (α, β⁻, β⁺, γ)
          </button>
          {RADIATION_SPECIES_LIST.map((sp) => (
            <button key={sp.id} type="button" data-beam-select-btn={sp.id} onClick={() => setState((prev) => ({ ...prev, beamSelection: sp.id }))} style={PILL_BTN(beamSelection === sp.id)}>
              {sp.nameVi}
            </button>
          ))}
        </div>

        <div style={{ display: "flex", flexWrap: "wrap", gap: "8px", alignItems: "center" }}>
          <strong style={{ fontSize: "13.5px", color: "#0f172a", marginRight: "4px" }}>3. Cổng trượt vật chắn (Hình 23.4):</strong>
          {(Object.keys(ABSORBER_LABELS) as AbsorberMaterial[]).map((abs) => (
            <button
              key={abs}
              type="button"
              data-absorber-btn={abs}
              onClick={() => setState((prev) => ({ ...prev, absorber: abs }))}
              style={{ padding: "5px 10px", minHeight: "34px", fontSize: "12.5px", fontWeight: 600, borderRadius: "6px", border: absorber === abs ? "1.5px solid #0f62fe" : "1px solid #cbd5e1", background: absorber === abs ? "#e0f2fe" : "#ffffff", color: "#0f172a", cursor: "pointer" }}
            >
              {ABSORBER_LABELS[abs]}
            </button>
          ))}
        </div>
      </div>

      <div role="group" aria-label="Phân biệt vết ngưng tụ buồng sương và đường đi trong Mô hình giải thích" style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 250px), 1fr))", gap: "10px" }}>
        <label style={{ display: "flex", gap: "10px", alignItems: "flex-start", padding: "10px 12px", borderRadius: "8px", border: showCondensation ? "1.5px solid #16a34a" : "1px solid #cbd5e1", background: showCondensation ? "#f0fdf4" : "#ffffff", cursor: "pointer", fontSize: "13px", lineHeight: 1.45 }}>
          <input type="checkbox" data-toggle-condensation-layer checked={showCondensation} onChange={(e) => setState((prev) => ({ ...prev, showCondensation: e.target.checked }))} style={{ marginTop: "3px" }} />
          <span>
            <strong style={{ display: "block", color: "#14532d" }}>Lớp 1: Vết ngưng tụ quan sát được (Thực nghiệm buồng sương)</strong>
            <span style={{ fontSize: "12px", color: "#475569" }}>Giọt sương ngưng tụ quanh ion: vết α dày đậm, vết β mảnh dài kèm quạt tán sắc vận tốc; γ không tạo vệt trực tiếp.</span>
          </span>
        </label>

        <label style={{ display: "flex", gap: "10px", alignItems: "flex-start", padding: "10px 12px", borderRadius: "8px", border: showExplanatoryModel ? "1.5px solid #0284c7" : "1px solid #cbd5e1", background: showExplanatoryModel ? "#f0f9ff" : "#ffffff", cursor: "pointer", fontSize: "13px", lineHeight: 1.45 }}>
          <input type="checkbox" data-toggle-field-explanatory-layer checked={showExplanatoryModel} onChange={(e) => setState((prev) => ({ ...prev, showExplanatoryModel: e.target.checked }))} style={{ marginTop: "3px" }} />
          <span>
            <strong style={{ display: "block", color: "#0c4a6e" }}>Lớp 2: Đường đi trong “Mô hình giải thích”</strong>
            <span style={{ fontSize: "12px", color: "#475569" }}>Hiện quỹ đạo trung tâm lý tưởng của α, β⁻, β⁺, γ để đối chiếu dấu điện tích và tỉ số |q|/m.</span>
          </span>
        </label>
      </div>

      <div data-radiation-field-stage>
        <ApparatusViewportV3
          apparatusId="radiation-field"
          title="Buồng Sương & Hệ Tách Chùm Bức Xạ Điện – Từ Trường 3D"
          subtitle="Nguồn chuẩn trực chì → Tụ phẳng ±U / Nam châm điện N–S → Cổng chắn Giấy/Al/Pb → Màn huỳnh quang cong ZnS"
          cameraPresets={RADIATION_FIELD_CAMERA_PRESETS}
          activeCamera={cameraMode}
          onCameraChange={(mode) => setState((prev) => ({ ...prev, cameraMode: mode }))}
          cutaway={cutaway}
          onCutawayChange={(next) => setState((prev) => ({ ...prev, cutaway: next }))}
          components={RADIATION_FIELD_COMPONENTS}
          selectedPartId={selectedPartId}
          onSelectPart={(id) => setState((prev) => ({ ...prev, selectedPartId: id }))}
          buildScene={buildScene}
          minHeightPx={420}
          povTitle="Màn huỳnh quang ZnS khắc vạch mm"
          renderPovOverlay={() => (
            <RadiationFieldZnSPovOverlay
              beamSelection={beamSelection}
              fieldMode={fieldMode}
              polarity={polarity}
              absorber={absorber}
            />
          )}
          statusBadges={
            <>
              <span style={{ padding: "4px 10px", borderRadius: "6px", background: "rgba(15, 23, 42, 0.88)", border: "1px solid #38bdf8", color: "#e0f2fe", fontSize: "12px", fontWeight: 700 }}>
                {fieldMode === "none"
                  ? "Buồng sương tự do (E = 0, B = 0)"
                  : fieldMode === "electric"
                    ? `Điện trường E hướng ${fieldVectors.E.y < 0 ? "xuống (−Y)" : "lên (+Y)"}`
                    : `Từ trường B hướng ${fieldVectors.B.z < 0 ? "vào trong (⊗)" : "ra ngoài (⊙)"}`}
              </span>
              {showExplanatoryModel && (
                <span data-testid="field-explanatory-model-badge" style={{ padding: "4px 10px", borderRadius: "6px", background: "rgba(12, 74, 110, 0.92)", border: "1px solid #38bdf8", color: "#bae6fd", fontSize: "11.5px", fontWeight: 700 }}>
                  Chùm hạt liên tục + Quạt tán sắc vận tốc β
                </span>
              )}
            </>
          }
          fallbackDiagram={
            <RadiationFieldFallbackDiagram
              beamSelection={beamSelection}
              fieldMode={fieldMode}
              polarity={polarity}
              absorber={absorber}
              cutaway={cutaway}
              showCondensation={showCondensation}
              showExplanatoryModel={showExplanatoryModel}
              selectedPartId={selectedPartId}
              onSelectPart={(id) => setState((prev) => ({ ...prev, selectedPartId: id }))}
            />
          }
        />
      </div>

      <div style={{ overflowX: "auto" }}>
        <table data-testid="radiation-deflection-summary-table" style={{ width: "100%", borderCollapse: "collapse", fontSize: "13px", background: "#ffffff" }}>
          <thead>
            <tr style={{ background: "#f1f5f9", textAlign: "left" }}>
              <th style={CELL}>Tia phóng xạ</th>
              <th style={CELL}>Vết ngưng tụ quan sát được</th>
              <th style={CELL}>Đường đi trong Mô hình giải thích (trường hiện tại)</th>
              <th style={CELL}>Độ đâm xuyên (Hình 23.4)</th>
            </tr>
          </thead>
          <tbody>
            {trajectories.map((traj) => {
              const meta = getRadiationSpeciesMeta(traj.species);
              return (
                <tr key={traj.species} data-ray-row={traj.species}>
                  <td style={{ ...CELL, fontWeight: 700 }}>{meta.nameVi}</td>
                  <td style={CELL}>{meta.cloudTrackDescVi}</td>
                  <td style={{ ...CELL, fontWeight: 600, color: "#0f172a" }}>{traj.summaryVi}</td>
                  <td style={CELL}>{meta.penetrationVi}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <div style={{ padding: "14px", borderRadius: "10px", background: "#f8fafc", border: "1px solid #cbd5e1" }}>
        <div style={{ fontWeight: 700, fontSize: "14px", marginBottom: "8px", color: "#0f172a" }}>
          Kiểm tra kết luận từ vùng trường 3D: Nhận định nào dưới đây đúng về α, β⁻, β⁺ và γ?
        </div>
        <div style={{ display: "grid", gap: "8px", marginBottom: "10px" }}>
          {RADIATION_FIELD_QUIZ_OPTIONS.map((opt, idx) => (
            <label
              key={idx}
              style={{ display: "flex", gap: "8px", alignItems: "flex-start", padding: "8px 12px", borderRadius: "6px", border: quizChoice === idx ? "2px solid #0f62fe" : "1px solid #cbd5e1", background: quizChoice === idx ? "#edf5ff" : "#ffffff", cursor: "pointer", fontSize: "13.5px" }}
            >
              <input type="radio" name="b23-radiation-field-quiz" checked={quizChoice === idx} onChange={() => setState((prev) => ({ ...prev, quizChoice: idx, quizSubmitted: false }))} style={{ marginTop: "3px" }} />
              <span>{opt}</span>
            </label>
          ))}
        </div>
        <button
          type="button"
          data-submit-radiation-field-quiz
          disabled={quizChoice === null}
          onClick={() => setState((prev) => ({ ...prev, quizSubmitted: true }))}
          style={{ padding: "8px 16px", minHeight: "38px", fontSize: "13.5px", fontWeight: 700, borderRadius: "7px", border: "none", background: quizChoice !== null ? "#1d4ed8" : "#94a3b8", color: "#ffffff", cursor: quizChoice !== null ? "pointer" : "not-allowed" }}
        >
          Kiểm tra câu trả lời
        </button>

        {quizSubmitted && (
          <div role="status" style={{ marginTop: "10px", padding: "10px 12px", borderRadius: "6px", background: isQuizCorrect ? "#ecfdf5" : "#fef2f2", borderLeft: isQuizCorrect ? "4px solid #16a34a" : "4px solid #dc2626", fontSize: "13px", lineHeight: 1.55 }}>
            {isQuizCorrect
              ? "✓ Chính xác! Tia β⁻ (−e) và β⁺ (+e) lệch mạnh theo hai phía đối diện kèm dải tán sắc năng lượng liên tục; tia α (+2e) lệch cùng chiều với β⁺ nhưng ít cong hơn nhiều vì m_α ≈ 7 300 m_e; còn tia γ (q = 0) truyền thẳng."
              : "Chưa đúng. Hãy bật lần lượt Điện trường E, Từ trường B và gạt cầu dao Đảo cực trên mô hình để quan sát lại độ cong của α so với β⁺, chiều lệch ngược nhau của β⁻/β⁺ và đường đi thẳng của tia γ."}
          </div>
        )}

        <div style={{ marginTop: "10px", fontSize: "12.5px", color: "#475569" }}>
          Tiến độ hoàn thành mục: Thử Điện trường E {testedElectric ? "✓" : "○"} · Thử Từ trường B {testedMagnetic ? "✓" : "○"} · Thử Đảo cực {testedPolarityFlip ? "✓" : "○"} · Trả lời đúng câu hỏi {isQuizCorrect ? "✓" : "○"}
          {isComplete && <strong style={{ color: "#15803d" }}> — ✓ Đã hoàn thành!</strong>}
        </div>
      </div>
    </div>
  );
}

export default RadiationFieldApparatusV3;
