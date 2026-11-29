"use client";

import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { AtomicModelsApparatusV3 } from "@/simulations-v3/apparatus/atomic-models/AtomicModelsApparatusV3";
import {
  ATOMIC_MODELS_STORAGE_KEY,
  INITIAL_ATOMIC_MODELS_STATE,
  MAX_ELECTRON_SAMPLES,
  appendHydrogen1sSamples,
  evaluateAtomicModelsEvidence,
  isAtomicModelsInquiryComplete,
  summarizeElectronSamples,
  type AtomicModelId,
  type AtomicModelsInquiryState,
} from "@/simulations-v3/physics/atomic-models-engine";
import { Nuclide } from "./Nuclide";
import styles from "./AtomicModelsComparisonSim.module.css";

const MODEL_LABELS: Record<AtomicModelId, string> = {
  thomson: "Thomson",
  rutherford: "Rutherford",
  cloud: "Đám mây electron",
};

const EMPTY_RAW = () => "";

function subscribeAtomicStorage(listener: () => void) {
  window.addEventListener("storage", listener);
  window.addEventListener("b21-atomic-models-changed", listener);
  return () => {
    window.removeEventListener("storage", listener);
    window.removeEventListener("b21-atomic-models-changed", listener);
  };
}

function parseStoredState(raw: string): AtomicModelsInquiryState {
  if (!raw) return INITIAL_ATOMIC_MODELS_STATE;
  try {
    const p = JSON.parse(raw) as Partial<AtomicModelsInquiryState>;
    const validModel = (v: unknown): v is AtomicModelId =>
      v === "thomson" || v === "rutherford" || v === "cloud";
    return {
      activeModel: validModel(p.activeModel) ? p.activeModel : "thomson",
      compareSideBySide: Boolean(p.compareSideBySide),
      showPositiveCharge: typeof p.showPositiveCharge === "boolean" ? p.showPositiveCharge : true,
      hasExploredStage: Boolean(p.hasExploredStage),
      sampleCount:
        typeof p.sampleCount === "number" && Number.isFinite(p.sampleCount)
          ? Math.max(0, Math.min(MAX_ELECTRON_SAMPLES, Math.floor(p.sampleCount)))
          : 0,
      sampleSessionSeed:
        typeof p.sampleSessionSeed === "number" && Number.isFinite(p.sampleSessionSeed)
          ? p.sampleSessionSeed
          : INITIAL_ATOMIC_MODELS_STATE.sampleSessionSeed,
      selectedEvidenceModel: validModel(p.selectedEvidenceModel) ? p.selectedEvidenceModel : undefined,
      explanationText: typeof p.explanationText === "string" ? p.explanationText.slice(0, 2000) : "",
      submittedEvidence: Boolean(p.submittedEvidence),
    };
  } catch {
    return INITIAL_ATOMIC_MODELS_STATE;
  }
}

function writeStoredState(next: AtomicModelsInquiryState) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(ATOMIC_MODELS_STORAGE_KEY, JSON.stringify(next));
    window.dispatchEvent(new Event("b21-atomic-models-changed"));
  } catch {
    // Ignore storage quota errors
  }
}

export interface AtomicModelsComparisonSimProps {
  readonly onProgress?: (done: boolean) => void;
  readonly onOpenRutherfordV3?: () => void;
}

export function AtomicModelsComparisonSim({
  onProgress,
  onOpenRutherfordV3,
}: AtomicModelsComparisonSimProps) {
  const storedRaw = useSyncExternalStore(
    subscribeAtomicStorage,
    () => {
      try {
        return window.localStorage.getItem(ATOMIC_MODELS_STORAGE_KEY) ?? "";
      } catch {
        return "";
      }
    },
    EMPTY_RAW,
  );

  const state = useMemo(() => parseStoredState(storedRaw), [storedRaw]);
  const [highlightLatest, setHighlightLatest] = useState(false);

  const samples = useMemo(
    () => appendHydrogen1sSamples([], state.sampleCount, state.sampleSessionSeed),
    [state.sampleCount, state.sampleSessionSeed],
  );
  const stats = useMemo(() => summarizeElectronSamples(samples), [samples]);
  const feedback = useMemo(() => evaluateAtomicModelsEvidence(state), [state]);
  const isComplete = useMemo(() => isAtomicModelsInquiryComplete(state), [state]);

  const hadCompleteRef = useRef(isComplete);
  useEffect(() => {
    if (isComplete || hadCompleteRef.current) {
      onProgress?.(isComplete);
    }
    hadCompleteRef.current = isComplete;
  }, [isComplete, onProgress]);

  const commitState = useCallback(
    (updater: (prev: AtomicModelsInquiryState) => AtomicModelsInquiryState) => {
      const current = parseStoredState(
        typeof window !== "undefined"
          ? window.localStorage.getItem(ATOMIC_MODELS_STORAGE_KEY) ?? ""
          : "",
      );
      const next = updater(current);
      writeStoredState(next);
      onProgress?.(isAtomicModelsInquiryComplete(next));
    },
    [onProgress],
  );

  const markExplored = useCallback(() => {
    commitState((prev) => (prev.hasExploredStage ? prev : { ...prev, hasExploredStage: true }));
  }, [commitState]);

  const isCloudFocus = state.activeModel === "cloud" && !state.compareSideBySide;

  return (
    <div className={styles.simRoot} data-testid="atomic-models-sim">
      <div className={styles.leadQuestionCard}>
        <p className={styles.leadQuestionText}>
          “Điện tích dương nằm ở đâu trong nguyên tử, và vì sao chùm hạt α chứng minh mô hình hạt nhân Rutherford thay cho Thomson?”
        </p>
        <span className={styles.atomSubjectBadge}>
          Đối chứng Buồng đôi 3D (Thomson vs Rutherford) &amp; Đám mây lượng tử (<Nuclide sym="H" a={1} z={1} /> · 1s)
        </span>
      </div>

      <section
        className={styles.workbenchPanel}
        aria-label="Mô phỏng 3D bàn tán xạ đối chứng ba mô hình nguyên tử"
      >
        <div className={styles.controlDeck}>
          <div className={styles.topControlRow}>
            <div
              className={styles.modelSegmented}
              role="group"
              aria-label="Chọn mô hình nguyên tử để khảo sát"
            >
              {(["thomson", "rutherford", "cloud"] as const).map((modelId) => {
                const isActive = !state.compareSideBySide && state.activeModel === modelId;
                const isPaired =
                  state.compareSideBySide && (modelId === "thomson" || modelId === "rutherford");
                return (
                  <button
                    key={modelId}
                    type="button"
                    className={`${styles.modelBtn} ${isActive || isPaired ? styles.modelBtnActive : ""}`}
                    aria-pressed={isActive || isPaired}
                    onClick={() => {
                      setHighlightLatest(false);
                      commitState((prev) => ({
                        ...prev,
                        activeModel: modelId,
                        compareSideBySide: modelId === "cloud" ? false : prev.compareSideBySide,
                        hasExploredStage: true,
                      }));
                    }}
                  >
                    {MODEL_LABELS[modelId]}
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              className={`${styles.actionBtn} ${styles.compareDesktopBtn} ${
                state.compareSideBySide ? styles.compareDesktopBtnActive : ""
              }`}
              aria-pressed={state.compareSideBySide}
              onClick={() => {
                setHighlightLatest(false);
                commitState((prev) => {
                  const nextCompare = !prev.compareSideBySide;
                  return {
                    ...prev,
                    compareSideBySide: nextCompare,
                    activeModel:
                      nextCompare && prev.activeModel === "cloud" ? "thomson" : prev.activeModel,
                    hasExploredStage: true,
                  };
                });
              }}
            >
              {state.compareSideBySide
                ? "Đang đặt Thomson – Rutherford cạnh nhau"
                : "Đặt Thomson – Rutherford cạnh nhau"}
            </button>
          </div>

          <div className={styles.actionToolbar}>
            <div className={styles.actionGroup}>
              <button
                type="button"
                className={`${styles.actionBtn} ${
                  state.showPositiveCharge ? styles.positiveToggleActive : ""
                }`}
                aria-pressed={state.showPositiveCharge}
                onClick={() =>
                  commitState((prev) => ({
                    ...prev,
                    showPositiveCharge: !prev.showPositiveCharge,
                    hasExploredStage: true,
                  }))
                }
              >
                <span aria-hidden="true">⊕</span>
                <span>
                  {state.showPositiveCharge
                    ? "Hiện điện tích dương: Đang bật"
                    : "Hiện điện tích dương: Đang tắt"}
                </span>
              </button>

              <button
                type="button"
                className={`${styles.actionBtn} ${isCloudFocus ? styles.primarySampleBtn : ""}`}
                disabled={state.sampleCount >= MAX_ELECTRON_SAMPLES}
                onClick={() => {
                  setHighlightLatest(true);
                  commitState((prev) => ({
                    ...prev,
                    activeModel: "cloud",
                    compareSideBySide: false,
                    hasExploredStage: true,
                    sampleCount: Math.min(MAX_ELECTRON_SAMPLES, prev.sampleCount + 1),
                  }));
                }}
              >
                Ghi nhận vị trí electron (+1 mẫu)
              </button>

              <button
                type="button"
                className={styles.actionBtn}
                disabled={state.sampleCount >= MAX_ELECTRON_SAMPLES}
                onClick={() => {
                  setHighlightLatest(false);
                  commitState((prev) => ({
                    ...prev,
                    activeModel: "cloud",
                    compareSideBySide: false,
                    hasExploredStage: true,
                    sampleCount: Math.min(MAX_ELECTRON_SAMPLES, prev.sampleCount + 100),
                  }));
                }}
              >
                Lấy thêm 100 mẫu
              </button>

              {isCloudFocus && (
                <button
                  type="button"
                  className={styles.actionBtn}
                  disabled={state.sampleCount === 0}
                  onClick={() => {
                    setHighlightLatest(false);
                    commitState((prev) => ({
                      ...prev,
                      sampleCount: 0,
                      sampleSessionSeed: prev.sampleSessionSeed + 1009,
                      hasExploredStage: true,
                    }));
                  }}
                >
                  Làm lại
                </button>
              )}
            </div>

            {isCloudFocus && (
              <div className={styles.sampleStatsPill} role="status" aria-live="polite">
                <span>Bộ đếm: {stats.total} mẫu</span>
                {stats.total > 0 && (
                  <span style={{ color: "#525252", fontWeight: 500 }}>
                    (trong 1a₀: {stats.innerCount} mẫu · {stats.innerPercent}%)
                  </span>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Sân khấu 3D Buồng tán xạ kép (Thomson < 0,1° vs Rutherford > 90°) & Đám mây 3D Hydrogen 1s */}
        <AtomicModelsApparatusV3
          activeModel={state.activeModel}
          compareSideBySide={state.compareSideBySide}
          showPositiveCharge={state.showPositiveCharge}
          samples={samples}
          sampleSessionSeed={state.sampleSessionSeed}
          highlightLatest={highlightLatest}
          onInteracted={markExplored}
        />

        <div className={styles.legendAndConventions}>
          <p className={styles.conventionNote}>
            <strong>Đối chứng vật lí trên bàn 3D:</strong> (1) <em>Buồng A (Thomson):</em> Điện tích dương trải đều khắp nguyên tử (~<code>10⁻¹⁰ m</code>) nên điện trường bên trong rất yếu, cả chùm α đi xuyên thẳng với góc lệch <code>&lt; 0,1°</code>. (2) <em>Buồng B (Rutherford):</em> Toàn bộ điện tích dương tập trung ở hạt nhân cực nhỏ (~<code>10⁻¹⁵ m</code>, phóng đại trên mô hình để quan sát): <code>&gt; 99%</code> tia đi thẳng nhưng các tia đi sát tâm bị đẩy Coulomb lệch góc rộng và bật ngược <code>&gt; 90°</code>. (3) <em>Đám mây 1s:</em> Mỗi điểm là 1 phép đo vị trí electron quanh hạt nhân theo phân bố <code>|ψ₁ₛ|² ∝ e⁻²ʳ/ᵃ⁰</code>.
          </p>
        </div>
      </section>

      {/* Liên hệ bằng chứng tán xạ hạt alpha của Rutherford */}
      <section className={styles.evidenceBridgeCard} aria-labelledby="b21-evidence-bridge-heading">
        <div className={styles.bridgeHeader}>
          <h4 id="b21-evidence-bridge-heading" className={styles.bridgeQuestion}>
            Liên hệ bằng chứng thí nghiệm: “Phần lớn hạt alpha đi gần như thẳng qua lá vàng, nhưng một số rất ít lệch góc lớn. Quan sát nào gợi ý điện tích dương tập trung trong một vùng nhỏ?”
          </h4>
          {onOpenRutherfordV3 && (
            <button type="button" className={styles.actionBtn} onClick={onOpenRutherfordV3}>
              Mở lại Rutherford V3 để xem thiết bị &amp; kết quả →
            </button>
          )}
        </div>

        <fieldset style={{ border: "none", margin: 0, padding: 0 }}>
          <legend style={{ fontSize: "13.5px", fontWeight: 700, marginBottom: "8px" }}>
            1. Chọn mô hình nguyên tử được chứng minh trực tiếp từ kết quả tán xạ trên lá vàng:
          </legend>
          <div className={styles.choiceList}>
            {(
              [
                ["thomson", "Mô hình Thomson (điện tích dương phân bố khắp thể tích nguyên tử)"],
                ["rutherford", "Mô hình hành tinh Rutherford (điện tích dương tập trung ở hạt nhân rất nhỏ tại tâm)"],
                ["cloud", "Mô hình đám mây electron (thay quỹ đạo bằng mật độ xác suất lượng tử)"],
              ] as const
            ).map(([id, label]) => {
              const selected = state.selectedEvidenceModel === id;
              return (
                <label
                  key={id}
                  className={`${styles.choiceOption} ${selected ? styles.choiceOptionSelected : ""}`}
                >
                  <input
                    type="radio"
                    name="b21-atomic-evidence-model"
                    value={id}
                    checked={selected}
                    onChange={() =>
                      commitState((prev) => ({
                        ...prev,
                        selectedEvidenceModel: id,
                        submittedEvidence: false,
                      }))
                    }
                    style={{ marginTop: "3px" }}
                  />
                  <span>{label}</span>
                </label>
              );
            })}
          </div>
        </fieldset>

        <div>
          <label
            htmlFor="b21-atomic-evidence-explanation"
            style={{ display: "block", fontSize: "13.5px", fontWeight: 700, marginBottom: "6px" }}
          >
            2. Viết một câu giải thích của em (quan sát nào trên màn gợi ý vùng điện tích dương rất nhỏ?):
          </label>
          <textarea
            id="b21-atomic-evidence-explanation"
            name="b21-atomic-evidence-explanation"
            autoComplete="off"
            rows={2}
            value={state.explanationText}
            onChange={(e) =>
              commitState((prev) => ({ ...prev, explanationText: e.target.value, submittedEvidence: false }))
            }
            placeholder="Ví dụ: Chỉ một số rất ít hạt alpha bị bật ngược hoặc lệch góc lớn chứng tỏ chúng gặp lực đẩy điện cực mạnh từ một hạt nhân rất nhỏ mang điện dương…"
            style={{
              width: "100%", padding: "10px 12px", fontSize: "14.5px", lineHeight: 1.5, fontFamily: "inherit",
              color: "#161616", backgroundColor: "#ffffff", border: "1px solid #8d8d8d", borderRadius: "2px", resize: "vertical",
            }}
          />
        </div>

        <div style={{ display: "flex", flexWrap: "wrap", gap: "10px", alignItems: "center" }}>
          <button
            type="button"
            className={`${styles.actionBtn} ${styles.primarySampleBtn}`}
            onClick={() => commitState((prev) => ({ ...prev, submittedEvidence: true }))}
          >
            Kiểm tra &amp; lưu lập luận
          </button>
          {!state.hasExploredStage && (
            <span style={{ fontSize: "13px", color: "#525252" }}>
              Hãy thử ít nhất một thao tác trên bàn mô phỏng 3D phía trên trước khi hoàn tất mục.
            </span>
          )}
        </div>

        {state.submittedEvidence && (
          <div
            role="status"
            aria-live="polite"
            className={`${styles.feedbackBox} ${
              feedback.status === "complete" ? styles.feedbackBoxSuccess
                : feedback.status === "needs_revision" ? styles.feedbackBoxError : styles.feedbackBoxWarn
            }`}
          >
            <strong style={{ display: "block", marginBottom: "4px" }}>{feedback.headline}</strong>
            <span>{feedback.detail}</span>
            {feedback.status === "complete" && !state.hasExploredStage && (
              <p style={{ margin: "6px 0 0", fontWeight: 600, color: "#8e6a00" }}>
                Em hãy bấm chuyển đổi mô hình hoặc xoay góc nhìn trên bàn 3D phía trên để ghi nhận hoàn thành mục học này.
              </p>
            )}
          </div>
        )}
      </section>

      <details style={{ border: "1px solid #d0d7de", backgroundColor: "#fafafa", padding: "12px 16px" }}>
        <summary style={{ cursor: "pointer", fontWeight: 700, fontSize: "14px", color: "#0f62fe" }}>
          Đọc thêm: Mô hình nguyên tử Bohr (1913) — Theo SGK Vật lí 12 tr. 92–93
        </summary>
        <div style={{ marginTop: "10px", fontSize: "14px", lineHeight: 1.6, color: "#161616" }}>
          <p style={{ margin: 0 }}>
            Theo điện động lực học cổ điển, electron chuyển động có gia tốc quanh hạt nhân như mô hình Rutherford sẽ bức xạ năng lượng liên tục và rơi vào hạt nhân. Năm 1913, <strong>Niels Bohr</strong> đưa ra hai tiên đề cho nguyên tử Hydrogen (<Nuclide sym="H" a={1} z={1} />): electron chỉ chuyển động trên các <em>quỹ đạo dừng</em> có bán kính xác định (<code>a₀ ≈ 0,53 × 10⁻¹⁰ m</code>) mà không bức xạ, nối liền bước chuyển sang cơ học lượng tử hiện đại.
          </p>
        </div>
      </details>
    </div>
  );
}
