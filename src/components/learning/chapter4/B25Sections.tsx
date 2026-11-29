"use client";

import { useState } from "react";
import { Nuclide } from "@/components/learning/Nuclide";
import { SGK_TABLE_25_1 } from "@/lib/sgk-b25-decay";
import { ElectroscopeApparatusV3 } from "@/simulations-v3/apparatus/electroscope-ionization/ElectroscopeApparatusV3";
import { Ba137mScalerApparatusV3 } from "@/simulations-v3/apparatus/ba137m-scaler-logger/Ba137mScalerApparatusV3";
import { McaSpectrumApparatusV3 } from "@/simulations-v3/apparatus/mca-spectrum-station/McaSpectrumApparatusV3";
import styles from "../NuclearLabManual.module.css";
import {
  LockedPredictionReviewBanner,
  PreClassPredictionCard,
  createNotebookPatcher,
  type Chapter4SectionModuleProps,
  type PredictionOptionItem,
} from "./shared-section-ui";

export const B25_PREDICTION_CHOICES: readonly PredictionOptionItem[] = [
  {
    id: "paper_stops_alpha_ionization",
    label:
      "Khi đặt nguồn α gần núm đồng, tia α ion hóa mạnh không khí làm lá vàng cụp nhanh; nhưng chèn 1 tờ giấy mỏng hoặc kéo nguồn ra xa quá tầm bay α (~5 cm) thì lá vàng dừng cụp ngay.",
  },
  {
    id: "alpha_penetrates_paper",
    label:
      "Tờ giấy mỏng không ảnh hưởng gì tới chùm hạt α nên hai lá vàng vẫn cụp sập nhanh như cũ.",
  },
  {
    id: "direct_charge_transfer",
    label:
      "Hạt α mang điện dương nhảy xuyên qua chân không vào thẳng lá vàng mà không liên quan đến phân tử không khí.",
  },
] as const;

export function B25Sections({
  lessonCode,
  section,
  notebook,
  onSavePreClassPrediction,
  onPatchNotebook,
  onMarkSectionComplete,
  onJumpToSection,
}: Chapter4SectionModuleProps) {
  const patchNotebook = createNotebookPatcher(lessonCode, onPatchNotebook);
  const [elecLabDone, setElecLabDone] = useState(
    Boolean(notebook.preClassWork?.b25ElectroscopeDone),
  );
  const [elecQuiz, setElecQuiz] = useState(
    String(notebook.preClassWork?.b25ElecQuiz ?? ""),
  );

  const savedAfter = (notebook.afterClassWork ?? {}) as Record<string, unknown>;
  const [i131Days, setI131Days] = useState(
    typeof savedAfter.b25I131Days === "string" ? savedAfter.b25I131Days : "",
  );
  const [fdgChoice, setFdgChoice] = useState(
    typeof savedAfter.b25FdgChoice === "string" ? savedAfter.b25FdgChoice : "",
  );
  const [reflection, setReflection] = useState(
    typeof savedAfter.b25Reflection === "string" ? savedAfter.b25Reflection : "",
  );
  const [submittedAfter, setSubmittedAfter] = useState(Boolean(savedAfter.b25Submitted));

  const hasPrediction = Boolean(
    (notebook.initialPredictionChoice ?? notebook.preClassPredictionChoice ?? "").trim() &&
      (notebook.initialPredictionReason ?? notebook.preClassPredictionReason ?? "").trim(),
  );

  if (section.kind === "b25_electroscope") {
    const checkPreDone = (predOk: boolean, labOk: boolean, quizVal: string) => {
      if (predOk && (labOk || quizVal === "stop_paper")) {
        onMarkSectionComplete(section.id, true);
      }
    };

    return (
      <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
        <PreClassPredictionCard
          heading="Bước 1 (Trước giờ học · NX6) · Dự đoán hiện tượng Tĩnh điện kế lá vàng (Hình 25.1 SGK tr. 119)"
          prompt="Tĩnh điện kế đã tích điện làm lá vàng xòe góc φ. Nếu mở màn chắn nguồn ²⁴¹Am (phát tia α) ở gần núm cực đồng rồi chèn 1 tờ giấy mỏng vào khe giữa (hoặc kéo nguồn ra xa > 5,5 cm), góc xòe lá vàng sẽ diễn biến ra sao?"
          choices={B25_PREDICTION_CHOICES}
          notebook={notebook}
          onSavePrediction={onSavePreClassPrediction}
          onAfterLockCheck={() => checkPreDone(true, elecLabDone, elecQuiz)}
        />

        <ElectroscopeApparatusV3
          onProgress={(done) => {
            if (done && !elecLabDone) {
              setElecLabDone(true);
              patchNotebook((cur) => ({
                ...cur,
                preClassWork: { ...(cur.preClassWork ?? {}), b25ElectroscopeDone: true },
              }));
              checkPreDone(hasPrediction, true, elecQuiz);
            }
          }}
        />

        <section
          style={{
            border: "1px solid #d0d7de",
            background: "#ffffff",
            padding: "14px 16px",
          }}
        >
          <p style={{ margin: "0 0 8px", fontSize: "14px", fontWeight: 700 }}>
            Bước 3 · Câu hỏi kiểm chứng thực nghiệm: Vì sao chỉ cần chèn 1 tờ giấy mỏng trước nguồn ²⁴¹Am (α), tốc độ cụp của lá vàng lại dừng hẳn?
          </p>
          {[
            [
              "stop_paper",
              "Tờ giấy chặn hoàn toàn chùm hạt α nên không khí quanh núm đồng ngừng bị ion hóa, không còn dòng ion trung hòa điện tích của tĩnh điện kế.",
            ],
            [
              "paper_insulates_wire",
              "Tờ giấy truyền thêm điện tích dương từ nguồn phóng xạ sang quả cầu đồng.",
            ],
          ].map(([val, label]) => (
            <label
              key={val}
              style={{ display: "flex", gap: "8px", marginBottom: "7px", fontSize: "13.5px", cursor: "pointer" }}
            >
              <input
                type="radio"
                name="b25-elec-quiz"
                checked={elecQuiz === val}
                onChange={() => {
                  setElecQuiz(val);
                  patchNotebook((cur) => ({
                    ...cur,
                    preClassWork: { ...(cur.preClassWork ?? {}), b25ElecQuiz: val },
                  }));
                  checkPreDone(hasPrediction, elecLabDone, val);
                }}
              />
              <span>{label}</span>
            </label>
          ))}
          {elecQuiz && (
            <p
              role="status"
              style={{
                margin: "6px 0 0",
                fontSize: "13px",
                fontWeight: 600,
                color: elecQuiz === "stop_paper" ? "#198038" : "#b42332",
              }}
            >
              {elecQuiz === "stop_paper"
                ? "✓ Chính xác! Tia α ion hóa không khí cực mạnh trên quãng ngắn (~4–5 cm) nhưng bị chặn hoàn toàn bởi một tờ giấy."
                : "Chưa đúng. Hãy thử trượt tấm Giấy mỏng vào khe trên bàn tĩnh điện kế 3D phía trên để quan sát đám mây ion biến mất."}
            </p>
          )}
        </section>
      </div>
    );
  }

  if (section.kind === "b25_table_25_1") {
    return (
      <div style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
        <div className={styles.tableScroll} style={{ margin: 0 }} data-testid="b25-table-scroll">
          <table
            className={styles.cdsTable}
            aria-label="Bảng 25.1 Độ phóng xạ theo thời gian SGK trang 121"
          >
            <caption>
              Bảng 25.1 SGK tr. 121 — Đối chiếu cặp đo (t, H) với H₀/2 = 75,5 Bq (kẹp giữa 30 s và 60 s → T ≈ 39,5 s)
            </caption>
            <thead>
              <tr>
                <th scope="col">t (s)</th>
                {SGK_TABLE_25_1.map((r) => (
                  <th
                    key={r.t}
                    scope="col"
                    className={styles.numCell}
                    style={r.t === 30 || r.t === 60 ? { background: "#edf5ff", color: "#002d9c" } : undefined}
                  >
                    {r.t}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              <tr>
                <th scope="row">H (Bq)</th>
                {SGK_TABLE_25_1.map((r) => (
                  <td
                    key={r.t}
                    className={styles.numCell}
                    style={r.t === 30 || r.t === 60 ? { background: "#edf5ff", fontWeight: 700 } : undefined}
                  >
                    {r.h}
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>

        <Ba137mScalerApparatusV3
          onProgress={(done) => onMarkSectionComplete(section.id, done)}
        />
      </div>
    );
  }

  if (section.kind === "b25_equations_energy") {
    return (
      <McaSpectrumApparatusV3
        onProgress={(done) => onMarkSectionComplete(section.id, done)}
      />
    );
  }

  if (section.kind === "b25_after_transfer") {
    const daysNum = Number(i131Days.replace(",", "."));
    const daysOk = Number.isFinite(daysNum) && Math.abs(daysNum - 24) < 0.05;
    const fdgOk = fdgChoice === "patient2_more_146";
    const canPass = daysOk && fdgOk && reflection.trim().length >= 8;

    return (
      <div style={{ border: "1px solid #d0d7de", padding: "16px", background: "#ffffff" }}>
        <LockedPredictionReviewBanner
          choices={B25_PREDICTION_CHOICES}
          notebook={notebook}
          onJumpToPreClass={() => onJumpToSection("b25-electroscope")}
        />

        <div style={{ marginBottom: "14px" }}>
          <h4 style={{ margin: "0 0 6px", fontSize: "15px" }}>
            Câu 1 · Hoạt độ dược chất <Nuclide sym="I" a={131} z={53} /> (T = 8,0 ngày)
          </h4>
          <p style={{ margin: "0 0 8px", fontSize: "14px", lineHeight: 1.55 }}>
            Một mẫu <Nuclide sym="I" a={131} z={53} /> mới điều chế có <code>H₀ = 400 MBq</code>. Sau bao nhiêu ngày thì độ phóng xạ giảm còn <code>50 MBq</code> (<code>= H₀ / 8</code>)?
          </p>
          <input
            type="number"
            inputMode="decimal"
            value={i131Days}
            onChange={(e) => setI131Days(e.target.value)}
            placeholder="Nhập số ngày (ví dụ: 24)…"
            style={{
              minHeight: "40px",
              padding: "6px 12px",
              border: "1px solid #8d8d8d",
              fontSize: "14px",
              width: "220px",
            }}
          />
        </div>

        <fieldset
          style={{
            border: "1px solid #e0e0e0",
            padding: "10px 12px",
            marginBottom: "12px",
          }}
        >
          <legend style={{ fontWeight: 700, fontSize: "14px", padding: "0 4px" }}>
            Câu 2 · Chuẩn bị liều chụp PET <Nuclide sym="F" a={18} z={9} />-FDG (T = 110 phút) cho hai bệnh nhân
          </legend>
          <p style={{ margin: "4px 0 8px", fontSize: "13.5px", lineHeight: 1.5 }}>
            Hai liều FDG được pha chế cùng thời điểm lúc 7h00 sáng. Bệnh nhân 1 tiêm lúc 8h00, Bệnh nhân 2 tiêm lúc 9h00 (muộn hơn 60 phút) nhưng tại thời điểm tiêm cả hai cần nhận cùng hoạt độ <code>300 MBq</code>. Hỏi lúc 7h00 phải chuẩn bị hoạt độ ban đầu cho Bệnh nhân 2 như thế nào so với Bệnh nhân 1?
          </p>
          {[
            [
              "patient2_more_146",
              "Bệnh nhân 2 cần chuẩn bị hoạt độ ban đầu lớn gấp 2^(60/110) ≈ 1,46 lần (nhiều hơn ~46%) để bù phần phân rã trong 60 phút chờ thêm.",
            ],
            [
              "equal_both",
              "Chuẩn bị hoạt độ ban đầu bằng hệt nhau vì cả hai đều tiêm 300 MBq.",
            ],
          ].map(([val, label]) => (
            <label
              key={val}
              style={{ display: "flex", gap: "8px", marginBottom: "6px", fontSize: "13.5px", cursor: "pointer" }}
            >
              <input
                type="radio"
                name="b25-fdg"
                checked={fdgChoice === val}
                onChange={() => setFdgChoice(val)}
              />
              <span>{label}</span>
            </label>
          ))}
        </fieldset>

        <label style={{ display: "block", fontSize: "13.5px", fontWeight: 700, marginBottom: "10px" }}>
          Nhận xét tổng kết &amp; đối chiếu dự đoán Pha 1 của em:
          <textarea
            rows={2}
            value={reflection}
            onChange={(e) => setReflection(e.target.value)}
            placeholder="Ghi ngắn gọn điều em rút ra từ chuỗi thiết bị đo tĩnh điện kế → Scaler-Timer → MCA…"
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
            setSubmittedAfter(true);
            patchNotebook((cur) => ({
              ...cur,
              afterClassWork: {
                ...(cur.afterClassWork ?? {}),
                b25I131Days: i131Days,
                b25FdgChoice: fdgChoice,
                b25Reflection: reflection,
                b25Submitted: canPass,
              },
            }));
            onMarkSectionComplete(section.id, canPass, { allowUnmark: true });
          }}
        >
          Nộp bài đánh giá tổng hợp Bài 25
        </button>

        {submittedAfter && (
          <p
            role="status"
            style={{
              margin: "10px 0 0",
              fontSize: "13.5px",
              fontWeight: 600,
              color: canPass ? "#198038" : "#b42332",
            }}
          >
            {canPass
              ? "✓ Chính xác! t = 3 × 8,0 = 24 ngày và H₀₂ / H₀₁ = 2^(60/110) ≈ 1,459. Đã lưu kết quả Bài 25."
              : "Kiểm tra lại: H/H₀ = 50/400 = 1/8 = 2⁻³ ⇒ t = 3T = 24 ngày; ca tiêm muộn hơn 60 phút cần chuẩn bị gấp 2^(60/110) ≈ 1,46 lần; và điền nhận xét (≥ 8 kí tự)."}
          </p>
        )}
      </div>
    );
  }

  return null;
}
