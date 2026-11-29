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
  const [geigerDoneLocal, setGeigerDoneLocal] = useState(
    Boolean(notebook.preClassWork?.b23GeigerTwoRunsDone),
  );
  const [afterCheckedLocal, setAfterCheckedLocal] = useState(false);

  const hasPrediction = Boolean(
    (notebook.initialPredictionChoice ?? notebook.preClassPredictionChoice ?? "").trim() &&
      (notebook.initialPredictionReason ?? notebook.preClassPredictionReason ?? "").trim(),
  );

  if (section.kind === "b23_cloud_geiger") {
    const selfChoice = notebook.preClassWork?.selfCheckChoice ?? "";
    const checkPreReady = (predOk: boolean, geigerOk: boolean, sc: string) => {
      if (predOk && geigerOk && sc === "random_not_predictable_single") {
        onMarkSectionComplete(section.id, true);
      }
    };

    return (
      <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
        <PreClassPredictionCard
          heading="Bước 1 (Trước giờ học · NX6) · Dự đoán về chuỗi số xung ống đếm Geiger–Müller (Hình 23.2 & Bảng 23.1)"
          prompt="Nếu giữ nguyên mẫu phóng xạ trước ống đếm Geiger–Müller và đo liên tiếp các khoảng dài đúng 5 giây, số xung mỗi khoảng có bằng nhau không?"
          choices={B23_PREDICTION_CHOICES}
          notebook={notebook}
          onSavePrediction={onSavePreClassPrediction}
          onAfterLockCheck={() => checkPreReady(true, geigerDoneLocal, selfChoice)}
        />

        <GeigerApparatusV3
          onProgress={(done) => {
            if (done) {
              setGeigerDoneLocal(true);
              patchNotebook((cur) => ({
                ...cur,
                preClassWork: { ...(cur.preClassWork ?? {}), b23GeigerTwoRunsDone: true },
              }));
              checkPreReady(hasPrediction, true, selfChoice);
            }
          }}
        />

        <section style={{ border: "1px solid #d0d7de", background: "#ffffff", padding: "14px 16px" }}>
          <fieldset style={{ border: "none", padding: 0, margin: 0 }}>
            <legend style={{ fontSize: "14px", fontWeight: 700, marginBottom: "8px" }}>
              Bước 3 · Tự kiểm tra: Vì sao trên Bảng 23.1 SGK khoảng 15 – 20 s ghi nhận 0 xung còn khoảng 20 – 25 s ngay sau đó lại đếm được 3 xung?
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
                style={{ display: "flex", gap: "8px", marginBottom: "6px", fontSize: "13.5px", cursor: "pointer" }}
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
                    checkPreReady(hasPrediction, geigerDoneLocal, id);
                  }}
                />
                <span>{label}</span>
              </label>
            ))}
          </fieldset>
        </section>
      </div>
    );
  }

  if (section.kind === "b23_radiation_types") {
    return (
      <RadiationFieldApparatusV3
        onProgress={(done) => onMarkSectionComplete(section.id, done)}
      />
    );
  }

  if (section.kind === "b23_half_life") {
    return (
      <div>
        <LockedPredictionReviewBanner
          choices={B23_PREDICTION_CHOICES}
          notebook={notebook}
          onJumpToPreClass={() => onJumpToSection("b23-cloud-geiger")}
        />
        <HalfLifeApparatusV3
          onProgress={(done) => onMarkSectionComplete(section.id, done)}
        />
      </div>
    );
  }

  if (section.kind === "b23_safety") {
    return (
      <ShieldingBenchApparatusV3
        onProgress={(done) => onMarkSectionComplete(section.id, done)}
      />
    );
  }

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

    return (
      <div style={{ display: "flex", flexDirection: "column", gap: "18px" }}>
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
          }}
        >
          <LockedPredictionReviewBanner
            choices={B23_PREDICTION_CHOICES}
            notebook={notebook}
            onJumpToPreClass={() => onJumpToSection("b23-cloud-geiger")}
          />

          <p style={{ margin: "0 0 12px", fontSize: "14px", lineHeight: 1.55 }}>
            <strong>Bài toán vận dụng:</strong> Mẫu tượng gỗ cổ có hoạt độ <Nuclide sym="C" a={14} z={6} /> là{" "}
            <code>H = 42 Bq</code>, còn mẫu gỗ tươi cùng loại và <strong>cùng khối lượng carbon</strong> có{" "}
            <code>H₀ = 168 Bq</code> (chu kì bán rã <code>T = 5 730 năm</code>).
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
                style={{ display: "flex", gap: "8px", marginBottom: "6px", fontSize: "13.5px", cursor: "pointer" }}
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
                style={{ display: "flex", gap: "8px", marginBottom: "6px", fontSize: "13.5px", cursor: "pointer" }}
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
              const nowStr = new Date().toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" });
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
      </div>
    );
  }

  return null;
}
