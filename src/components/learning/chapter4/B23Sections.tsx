"use client";

import { useState } from "react";
import { Nuclide } from "@/components/learning/Nuclide";
import { GeigerApparatusV3 } from "@/simulations-v3/apparatus/geiger/GeigerApparatusV3";
import { RadiationFieldApparatusV3 } from "@/simulations-v3/apparatus/radiation-field/RadiationFieldApparatusV3";
import { HalfLifeApparatusV3 } from "@/simulations-v3/apparatus/half-life/HalfLifeApparatusV3";
import { ShieldingBenchApparatusV3 } from "@/simulations-v3/apparatus/shielding-bench/ShieldingBenchApparatusV3";
import { AmsCarbon14ApparatusV3 } from "@/simulations-v3/apparatus/ams-carbon14/AmsCarbon14ApparatusV3";
import styles from "../NuclearLabManual.module.css";
import {
  LockedPredictionReviewBanner,
  PreClassPredictionCard,
  createNotebookPatcher,
  type Chapter4SectionModuleProps,
  type PredictionOptionItem,
} from "./shared-section-ui";
import { useB23TeacherConfig, type B23StageKey } from "./b23/b23-teacher-config";
import { B23StageNavigatorAndPersonalizer } from "./b23/B23StageNavigatorAndPersonalizer";
import { B23DualVideoPlayer, type B23VideoAnswerRecord } from "./b23/B23DualVideoPlayer";
import {
  B23AlphaBetaDecayWidget,
  B23CheckpointAndQuiz6Widget,
  B23Period1MultiRunLab,
  type MultiRunTrialRecord,
} from "./b23/B23PreClassAndPeriod1Widgets";
import {
  B23CardSortingWidget,
  B23QuantExercisesWidget,
  B23SafetyScenariosWidget,
} from "./b23/B23Period2Widgets";
import {
  B23BranchingQuizWidget,
  B23InfographicSection,
  B23ReflectionAndExportWidget,
  type BranchStepTrail,
} from "./b23/B23AfterClassWidgets";

export const B23_PREDICTION_CHOICES: readonly PredictionOptionItem[] = [
  {
    id: "periodic_equal",
    label:
      "Nguồn phóng xạ cố định nên nếu máy tốt thì mỗi khoảng 5 giây bắt buộc phải đếm được số xung bằng hệt nhau.",
  },
  {
    id: "random_spontaneous",
    label:
      "Phân rã phóng xạ có bản chất tự phát và ngẫu nhiên nên số xung ghi nhận trong từng khoảng 5 giây dao động ngẫu nhiên (kể cả có khoảng 0 xung).",
  },
  {
    id: "depleted_at_zero",
    label:
      "Khoảng 15 – 20 s ghi 0 xung chứng tỏ mẫu phóng xạ đã phân rã hết sạch ở giây thứ 15.",
  },
] as const;

export function B23Sections({
  lessonCode,
  section,
  notebook,
  onSavePreClassPrediction,
  onPatchNotebook,
  onMarkSectionComplete,
  onJumpToSection,
}: Chapter4SectionModuleProps) {
  const patchNotebook = createNotebookPatcher(lessonCode, onPatchNotebook);
  const { config, updateConfig, applyPreset } = useB23TeacherConfig();
  const [geigerDoneLocal, setGeigerDoneLocal] = useState(
    Boolean(notebook.preClassWork?.b23GeigerTwoRunsDone),
  );
  const [afterCheckedLocal, setAfterCheckedLocal] = useState(false);

  const hasPrediction = Boolean(
    (notebook.initialPredictionChoice ?? notebook.preClassPredictionChoice ?? "").trim() &&
      (notebook.initialPredictionReason ?? notebook.preClassPredictionReason ?? "").trim(),
  );

  const stepKey: B23StageKey =
    section.kind === "b23_cloud_geiger"
      ? "before"
      : section.kind === "b23_half_life"
      ? "period1"
      : section.kind === "b23_radiation_types"
      ? "period2a"
      : section.kind === "b23_safety"
      ? "period2b"
      : "after";

  const navigatorBar = (
    <B23StageNavigatorAndPersonalizer
      activeSectionId={section.id}
      completedSectionIds={notebook.completedSectionIds}
      onJumpToSection={onJumpToSection}
      config={config}
      onUpdateConfig={updateConfig}
      onApplyPreset={applyPreset}
      stepKey={stepKey}
    />
  );

  const preData = notebook.preClassWork ?? {};
  const videoAnswers =
    (preData.b23VideoAnswers as Readonly<Record<string, B23VideoAnswerRecord>> | undefined) ?? {};

  /* ==========================================================================
     GIAI ĐOẠN 1 · TRƯỚC GIỜ HỌC (25–30 phút)
     ========================================================================== */
  if (section.kind === "b23_cloud_geiger") {
    const selfChoice = preData.selfCheckChoice ?? "";
    const firstQuizScore =
      typeof preData.b23Quiz6FirstScore === "number" ? preData.b23Quiz6FirstScore : undefined;

    const checkPreReady = (predOk: boolean, simOrVideoOk: boolean, quizOrSelfOk: boolean) => {
      if ((!config.prePrediction || predOk) && simOrVideoOk && quizOrSelfOk) {
        onMarkSectionComplete(section.id, true);
      }
    };

    return (
      <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
        {navigatorBar}

        {/* Trình phát 2 lựa chọn Video có câu hỏi nhúng — đặt ngay đầu Giai đoạn 1 đúng thứ tự Bảng 3 */}
        <B23DualVideoPlayer
          teacherVideoChoice={config.videoChoice}
          answers={videoAnswers}
          onRecordAnswer={(qId, ok, note) => {
            const prev = videoAnswers[qId];
            const nextRec: B23VideoAnswerRecord = {
              tries: (prev?.tries ?? 0) + 1,
              firstOk: prev ? prev.firstOk : ok,
              done: Boolean(prev?.done || ok),
              note: note ?? prev?.note,
            };
            const nextAll = { ...videoAnswers, [qId]: nextRec };
            patchNotebook((cur) => ({
              ...cur,
              preClassWork: { ...(cur.preClassWork ?? {}), b23VideoAnswers: nextAll },
            }));
            const all4 = ["vq1", "vq2", "vq3", "vq4"].every((k) => nextAll[k]?.done);
            if (all4) {
              checkPreReady(hasPrediction, true, firstQuizScore !== undefined || !config.preQuiz6);
            }
          }}
        />

        {config.prePrediction && (
          <PreClassPredictionCard
            heading="Bước A (Trước giờ học · Phiếu dự đoán NX6) · Dự đoán về tính tự phát & ngẫu nhiên"
            prompt="Nếu giữ nguyên mẫu phóng xạ trước ống đếm Geiger–Müller và đo liên tiếp các khoảng dài đúng 5 giây, số xung mỗi khoảng có bằng nhau không?"
            choices={B23_PREDICTION_CHOICES}
            notebook={notebook}
            onSavePrediction={onSavePreClassPrediction}
            onAfterLockCheck={() =>
              checkPreReady(true, geigerDoneLocal, firstQuizScore !== undefined || selfChoice !== "")
            }
          />
        )}

        {/* Mô phỏng Alpha Decay / Beta Decay 2D với câu hỏi dự đoán */}
        {config.preAlphaBeta && (
          <B23AlphaBetaDecayWidget
            onCompleteOne={() => {
              patchNotebook((cur) => ({
                ...cur,
                preClassWork: { ...(cur.preClassWork ?? {}), b23AlphaBetaDone: true },
              }));
            }}
          />
        )}

        {/* Trạm 3D PBR + 2D Sơ đồ Ống đếm Geiger–Müller sẵn có trong Web */}
        {config.preGeiger3D && (
          <div>
            <GeigerApparatusV3
              onProgress={(done) => {
                if (done) {
                  setGeigerDoneLocal(true);
                  patchNotebook((cur) => ({
                    ...cur,
                    preClassWork: { ...(cur.preClassWork ?? {}), b23GeigerTwoRunsDone: true },
                  }));
                  checkPreReady(
                    hasPrediction,
                    true,
                    selfChoice === "random_not_predictable_single" || firstQuizScore !== undefined,
                  );
                }
              }}
            />

            <section
              style={{
                border: "1px solid #d0d7de",
                background: "#ffffff",
                padding: "14px 16px",
                marginTop: "12px",
                borderRadius: "8px",
              }}
            >
              <fieldset style={{ border: "none", padding: 0, margin: 0 }}>
                <legend style={{ fontSize: "14px", fontWeight: 700, marginBottom: "8px" }}>
                  Câu hỏi kiểm tra nhanh Bảng 23.1 SGK: Vì sao khoảng 15 – 20 s ghi nhận 0 xung còn khoảng 20 – 25 s ngay sau đó lại đếm được 3 xung?
                </legend>
                {[
                  [
                    "random_not_predictable_single",
                    "Không thể biết trước thời điểm phân rã của từng hạt nhân riêng lẻ, nên trong cửa sổ ngắn 5 giây số xung thăng giáng ngẫu nhiên (1, 3, 2, 0, 3, 1).",
                  ],
                  [
                    "broken_detector",
                    "Ống đếm Geiger–Müller bị mất điện tạm thời ở giây thứ 15.",
                  ],
                ].map(([id, label]) => (
                  <label
                    key={id}
                    style={{
                      display: "flex",
                      gap: "8px",
                      marginBottom: "6px",
                      fontSize: "13.5px",
                      cursor: "pointer",
                    }}
                  >
                    <input
                      type="radio"
                      name="b23-pre-selfcheck"
                      checked={selfChoice === id}
                      onChange={() => {
                        patchNotebook((cur) => ({
                          ...cur,
                          preClassWork: { ...(cur.preClassWork ?? {}), selfCheckChoice: id },
                        }));
                        checkPreReady(
                          hasPrediction,
                          geigerDoneLocal,
                          id === "random_not_predictable_single",
                        );
                      }}
                    />
                    <span>{label}</span>
                  </label>
                ))}
              </fieldset>
            </section>
          </div>
        )}

        {/* Checkpoint & Quiz 6 câu */}
        <B23CheckpointAndQuiz6Widget
          showCheckpoint={config.preCheckpoint}
          showQuiz6={config.preQuiz6}
          checkpointText={String(preData.b23CheckpointUnderstood ?? "")}
          checkpointQuestion={String(preData.b23CheckpointQuestion ?? "")}
          firstQuizScore={firstQuizScore}
          onSaveCheckpoint={(understood, questionForTeacher) => {
            patchNotebook((cur) => ({
              ...cur,
              preClassWork: {
                ...(cur.preClassWork ?? {}),
                b23CheckpointUnderstood: understood,
                b23CheckpointQuestion: questionForTeacher,
                bringToClassQuestion: questionForTeacher,
              },
            }));
          }}
          onSaveQuizScore={(score, isFirst) => {
            patchNotebook((cur) => ({
              ...cur,
              preClassWork: {
                ...(cur.preClassWork ?? {}),
                b23Quiz6LastScore: score,
                ...(isFirst ? { b23Quiz6FirstScore: score } : {}),
              },
            }));
            checkPreReady(hasPrediction, true, true);
          }}
        />
      </div>
    );
  }

  /* ==========================================================================
     GIAI ĐOẠN 2 · TRÊN LỚP – TIẾT 1 (45 phút)
     ========================================================================== */
  if (section.kind === "b23_half_life") {
    const savedTrials = Array.isArray(preData.b23Period1Trials)
      ? (preData.b23Period1Trials as readonly MultiRunTrialRecord[])
      : [];
    const savedExplain = String(preData.b23Period1Explain ?? "");

    return (
      <div>
        {navigatorBar}
        <LockedPredictionReviewBanner
          choices={B23_PREDICTION_CHOICES}
          notebook={notebook}
          onJumpToPreClass={() => onJumpToSection("b23-cloud-geiger")}
        />
        {config.p1HalfLife3D && (
          <HalfLifeApparatusV3 onProgress={(done) => onMarkSectionComplete(section.id, done)} />
        )}
        {config.p1MultiRunLab && (
          <B23Period1MultiRunLab
            savedTrials={savedTrials}
            groupExplanation={savedExplain}
            onSaveTrialsAndExplanation={(trials, explanation) => {
              patchNotebook((cur) => ({
                ...cur,
                preClassWork: {
                  ...(cur.preClassWork ?? {}),
                  b23Period1Trials: trials,
                  b23Period1Explain: explanation,
                },
              }));
              if (trials.length >= 3 && explanation.length >= 8) {
                onMarkSectionComplete(section.id, true);
              }
            }}
          />
        )}
      </div>
    );
  }

  /* ==========================================================================
     GIAI ĐOẠN 3A · TRÊN LỚP – TIẾT 2 (PHẦN 1: H = λN, TÁCH TIA 3D/2D & CARD SORTING)
     ========================================================================== */
  if (section.kind === "b23_radiation_types") {
    const solvedMap =
      preData.b23SolvedExercises && typeof preData.b23SolvedExercises === "object"
        ? (preData.b23SolvedExercises as Readonly<Record<string, boolean>>)
        : {};

    return (
      <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
        {navigatorBar}

        {config.p2QuantExercises && (
          <B23QuantExercisesWidget
            selectedIds={config.selectedExerciseIds}
            solvedMap={solvedMap}
            onMarkSolved={(exId, hintsUsed) => {
              const nextMap = { ...solvedMap, [exId]: true };
              patchNotebook((cur) => ({
                ...cur,
                preClassWork: {
                  ...(cur.preClassWork ?? {}),
                  b23SolvedExercises: nextMap,
                  [`b23Hints_${exId}`]: hintsUsed,
                },
              }));
            }}
          />
        )}

        {config.p2RadiationField3D && (
          <RadiationFieldApparatusV3
            onProgress={(done) => onMarkSectionComplete(section.id, done)}
          />
        )}

        {config.p2CardSorting && (
          <B23CardSortingWidget
            onPerfectSort={(rightCount) => {
              patchNotebook((cur) => ({
                ...cur,
                preClassWork: { ...(cur.preClassWork ?? {}), b23CardSortScore: rightCount },
              }));
              if (rightCount === 14 && !config.p2RadiationField3D) {
                onMarkSectionComplete(section.id, true);
              }
            }}
          />
        )}
      </div>
    );
  }

  /* ==========================================================================
     GIAI ĐOẠN 3B · TRÊN LỚP – TIẾT 2 (PHẦN 2: BÀN CHE CHẮN 3D/2D, BIỂN BÁO & AN TOÀN)
     ========================================================================== */
  if (section.kind === "b23_safety") {
    return (
      <div>
        {navigatorBar}
        {config.p2Shielding3D && (
          <ShieldingBenchApparatusV3
            onProgress={(done) => onMarkSectionComplete(section.id, done)}
          />
        )}
        {config.p2SafetyScenarios && (
          <B23SafetyScenariosWidget
            selectedIds={config.selectedScenarioIds}
            onCompleteScenarios={(correctCount) => {
              patchNotebook((cur) => ({
                ...cur,
                preClassWork: { ...(cur.preClassWork ?? {}), b23SafetyScore: correctCount },
              }));
              if (correctCount >= config.selectedScenarioIds.length && !config.p2Shielding3D) {
                onMarkSectionComplete(section.id, true);
              }
            }}
          />
        )}
      </div>
    );
  }

  /* ==========================================================================
     GIAI ĐOẠN 4 · SAU GIỜ HỌC (15–20 phút)
     ========================================================================== */
  if (section.kind === "b23_carbon14") {
    const afterWork = notebook.afterClassWork ?? {};
    const ageInput = afterWork.b23C14AgeYears ?? "";
    const assumptionChoice = afterWork.b23C14AssumptionChoice ?? "";
    const safetyChoice = afterWork.b23SafetyActionChoice ?? "";
    const reflectionNote = afterWork.b23ReflectionNote ?? "";
    const afterChecked = Boolean(afterWork.b23AfterChecked) || afterCheckedLocal;

    const normalizedAgeStr = ageInput.trim().replace(/\s+/g, "").replace(/\./g, "").replace(",", ".");
    const parsedAge = Number(normalizedAgeStr);
    const ageOk = normalizedAgeStr !== "" && Number.isFinite(parsedAge) && Math.abs(parsedAge - 11460) <= 60;
    const assumptionOk = assumptionChoice === "equal_carbon_mass";
    const safetyOk = safetyChoice === "evacuate_and_report";
    const reflectionOk = reflectionNote.trim().length >= 8;
    const allOk = ageOk && assumptionOk && safetyOk && reflectionOk;

    const savedTrail = Array.isArray(preData.b23BranchTrail)
      ? (preData.b23BranchTrail as readonly BranchStepTrail[])
      : undefined;

    const initialPredObj = B23_PREDICTION_CHOICES.find(
      (c) => c.id === (notebook.initialPredictionChoice ?? notebook.preClassPredictionChoice),
    );

    return (
      <div style={{ display: "flex", flexDirection: "column", gap: "18px" }}>
        {navigatorBar}

        {/* 1. Quiz phân nhánh định tuyến học liệu bù */}
        {config.afterBranchingQuiz && (
          <B23BranchingQuizWidget
            savedTrail={savedTrail}
            onFinishBranchQuiz={(mainCorrect, trail) => {
              patchNotebook((cur) => ({
                ...cur,
                preClassWork: {
                  ...(cur.preClassWork ?? {}),
                  b23BranchMainScore: mainCorrect,
                  b23BranchTrail: trail,
                },
              }));
              if (!config.afterAmsCarbon14_3D) {
                onMarkSectionComplete(section.id, true);
              }
            }}
          />
        )}

        {/* 2. Infographic trực quan 3D/2D của Web + Tờ tóm tắt 1 trang */}
        <B23InfographicSection
          showWeb3DReels={config.afterWebInfographic3D}
          showSummaryPoster={config.afterSummaryPoster}
        />

        {/* 3. Mở rộng ứng dụng định tuổi ¹⁴C trên hệ AMS 3D PBR + 2D Sơ đồ */}
        {config.afterAmsCarbon14_3D && (
          <>
            <AmsCarbon14ApparatusV3
              onProgress={(done) => {
                patchNotebook((cur) => ({
                  ...cur,
                  afterClassWork: { ...cur.afterClassWork, b23C14LabDone: done },
                }));
                if (done) {
                  onMarkSectionComplete(section.id, true);
                }
              }}
            />

            <div
              data-testid="b23-pha3-transfer-task"
              style={{
                border: "1px solid #d0d7de",
                borderTop: "4px solid #0f62fe",
                padding: "16px",
                background: "#ffffff",
                borderRadius: "8px",
              }}
            >
              <LockedPredictionReviewBanner
                choices={B23_PREDICTION_CHOICES}
                notebook={notebook}
                onJumpToPreClass={() => onJumpToSection("b23-cloud-geiger")}
              />

              <p style={{ margin: "0 0 12px", fontSize: "14px", lineHeight: 1.55 }}>
                <strong>Bài toán mở rộng ứng dụng ¹⁴C:</strong> Mẫu tượng gỗ cổ có hoạt độ{" "}
                <Nuclide sym="C" a={14} z={6} /> là <code>H = 42 Bq</code>, còn mẫu gỗ tươi cùng loại và{" "}
                <strong>cùng khối lượng carbon</strong> có <code>H₀ = 168 Bq</code> (chu kì bán rã{" "}
                <code>T = 5 730 năm</code>).
              </p>

              <label style={{ display: "block", fontSize: "13.5px", fontWeight: 700, marginBottom: "12px" }}>
                1. Niên đại gần đúng của mẫu tượng gỗ cổ (năm):
                <input
                  type="text"
                  inputMode="numeric"
                  data-b23-age-input
                  value={ageInput}
                  onChange={(e) => {
                    setAfterCheckedLocal(false);
                    patchNotebook((cur) => ({
                      ...cur,
                      afterClassWork: {
                        ...cur.afterClassWork,
                        b23C14AgeYears: e.target.value,
                        b23AfterChecked: false,
                      },
                    }));
                  }}
                  placeholder="Ví dụ: 11460"
                  style={{
                    display: "block",
                    width: "240px",
                    marginTop: "5px",
                    minHeight: "38px",
                    padding: "6px 10px",
                    border: "1px solid #8d8d8d",
                  }}
                />
              </label>

              <fieldset style={{ border: "none", padding: 0, margin: "0 0 12px" }}>
                <legend style={{ fontSize: "13.5px", fontWeight: 700, marginBottom: "6px" }}>
                  2. Vì sao khi lập tỉ số <code>H / H₀ = 2^(−t/T)</code> phải đối chiếu với mẫu sinh vật đang sống có cùng khối lượng carbon?
                </legend>
                {[
                  [
                    "equal_carbon_mass",
                    "Vì H₀ = λN₀ tỉ lệ thuận với tổng số hạt nhân ¹⁴₆C ban đầu (khối lượng carbon trong mẫu).",
                  ],
                  [
                    "change_half_life",
                    "Vì khối lượng mẫu nhỏ hơn làm rút ngắn chu kì bán rã T = 5 730 năm.",
                  ],
                ].map(([val, label]) => (
                  <label
                    key={val}
                    style={{
                      display: "flex",
                      gap: "8px",
                      marginBottom: "6px",
                      fontSize: "13.5px",
                      cursor: "pointer",
                    }}
                  >
                    <input
                      type="radio"
                      name="b23-c14-assumption"
                      checked={assumptionChoice === val}
                      onChange={() => {
                        setAfterCheckedLocal(false);
                        patchNotebook((cur) => ({
                          ...cur,
                          afterClassWork: {
                            ...cur.afterClassWork,
                            b23C14AssumptionChoice: val,
                            b23AfterChecked: false,
                          },
                        }));
                      }}
                    />
                    <span>{label}</span>
                  </label>
                ))}
              </fieldset>

              <fieldset style={{ border: "none", padding: 0, margin: "0 0 12px" }}>
                <legend style={{ fontSize: "13.5px", fontWeight: 700, marginBottom: "6px" }}>
                  3. Khi gặp bình kim loại lạ gắn biển tam giác nền đỏ ISO 21482 (Hình 23.8b), cách xử trí nào đúng nguyên tắc an toàn?
                </legend>
                {[
                  [
                    "evacuate_and_report",
                    "Rời xa ngay lập tức (tăng d giảm liều theo 1/d²), đứng sau vách chắn dày, tuyệt đối không cạy mở và báo ngay cơ quan chức năng.",
                  ],
                  [
                    "open_to_check",
                    "Mở nắp kiểm tra loại tia phóng xạ bên trong rồi dùng giấy bọc lại.",
                  ],
                ].map(([val, label]) => (
                  <label
                    key={val}
                    style={{
                      display: "flex",
                      gap: "8px",
                      marginBottom: "6px",
                      fontSize: "13.5px",
                      cursor: "pointer",
                    }}
                  >
                    <input
                      type="radio"
                      name="b23-safety-transfer"
                      checked={safetyChoice === val}
                      onChange={() => {
                        setAfterCheckedLocal(false);
                        patchNotebook((cur) => ({
                          ...cur,
                          afterClassWork: {
                            ...cur.afterClassWork,
                            b23SafetyActionChoice: val,
                            b23AfterChecked: false,
                          },
                        }));
                      }}
                    />
                    <span>{label}</span>
                  </label>
                ))}
              </fieldset>

              <label style={{ display: "block", fontSize: "13.5px", fontWeight: 700, marginBottom: "10px" }}>
                4. Nhận xét đối chiếu dự đoán Pha 1 (liên hệ tính ngẫu nhiên vi mô và quy luật thống kê quần thể):
                <textarea
                  rows={2}
                  value={reflectionNote}
                  onChange={(e) => {
                    setAfterCheckedLocal(false);
                    patchNotebook((cur) => ({
                      ...cur,
                      afterClassWork: {
                        ...cur.afterClassWork,
                        b23ReflectionNote: e.target.value,
                        b23AfterChecked: false,
                      },
                    }));
                  }}
                  placeholder="Ghi ngắn gọn mối liên hệ giữa phân rã ngẫu nhiên của từng hạt và hàm mũ 2^(−t/T) của mẫu lớn…"
                  style={{
                    display: "block",
                    width: "100%",
                    marginTop: "5px",
                    padding: "8px 10px",
                    border: "1px solid #8d8d8d",
                    fontSize: "13.5px",
                    fontFamily: "inherit",
                  }}
                />
              </label>

              <button
                type="button"
                className={`${styles.cdsBtn} ${styles.cdsBtnPrimary} ${styles.cdsBtnSmall}`}
                onClick={() => {
                  const nowStr = new Date().toLocaleTimeString("vi-VN", {
                    hour: "2-digit",
                    minute: "2-digit",
                  });
                  setAfterCheckedLocal(true);
                  patchNotebook((cur) => ({
                    ...cur,
                    afterClassWork: {
                      ...cur.afterClassWork,
                      b23AfterChecked: true,
                      b23SubmittedAt: nowStr,
                    },
                  }));
                  onMarkSectionComplete(section.id, allOk, { allowUnmark: true });
                }}
              >
                Nộp bài vận dụng B23 &amp; lưu kết quả
              </button>

              {afterChecked && (
                <p
                  role="status"
                  style={{
                    margin: "10px 0 0",
                    fontSize: "13.5px",
                    fontWeight: 600,
                    color: allOk ? "#198038" : "#b42332",
                  }}
                >
                  {allOk
                    ? "✓ Chính xác! H/H₀ = 42/168 = 1/4 = 2⁻² ⇒ t = 2T = 11 460 năm. Kết quả đã lưu bền vững."
                    : "Kiểm tra lại: H/H₀ = 42/168 = 1/4 ⇒ t = 2 × 5 730 = 11 460 năm; chọn đúng giả thiết khối lượng carbon, ứng phó biển đỏ ISO 21482 và điền nhận xét (≥ 8 kí tự)."}
                </p>
              )}
            </div>
          </>
        )}

        {/* 4. Phản tư cá nhân & Xuất tệp minh chứng 4 giai đoạn */}
        {config.afterReflectionExport && (
          <B23ReflectionAndExportWidget
            notebook={notebook}
            initialPredictionLabel={initialPredObj?.label ?? ""}
            onSaveReflection={(evidenceChanged, errorFixed) => {
              patchNotebook((cur) => ({
                ...cur,
                preClassWork: {
                  ...(cur.preClassWork ?? {}),
                  b23FinalReflectionEvidence: evidenceChanged,
                  b23FinalErrorFixed: errorFixed,
                },
                afterClassWork: {
                  ...cur.afterClassWork,
                  b23ReflectionNote: evidenceChanged || cur.afterClassWork?.b23ReflectionNote,
                },
              }));
              if (evidenceChanged.length >= 8) {
                onMarkSectionComplete(section.id, true);
              }
            }}
          />
        )}
      </div>
    );
  }

  return null;
}
