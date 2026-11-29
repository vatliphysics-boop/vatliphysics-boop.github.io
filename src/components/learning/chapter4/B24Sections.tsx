"use client";

import { useState } from "react";
import { Nuclide } from "@/components/learning/Nuclide";
import { PwrPlantApparatusV3 } from "@/simulations-v3/apparatus/pwr-plant/PwrPlantApparatusV3";
import { PetSpectApparatusV3 } from "@/simulations-v3/apparatus/pet-spect-scanner/PetSpectApparatusV3";
import { CobaltIrradiatorApparatusV3 } from "@/simulations-v3/apparatus/cobalt-irradiator/CobaltIrradiatorApparatusV3";
import styles from "../NuclearLabManual.module.css";
import {
  LockedPredictionReviewBanner,
  PreClassPredictionCard,
  createNotebookPatcher,
  type Chapter4SectionModuleProps,
  type PredictionOptionItem,
} from "./shared-section-ui";

export const B24_PREDICTION_CHOICES: readonly PredictionOptionItem[] = [
  {
    id: "direct_boil_single_loop",
    label:
      "Nước bơm qua các thanh nhiên liệu ²³⁵U sôi thành hơi rồi dẫn thẳng sang quay tua-bin máy phát để tránh thất thoát nhiệt.",
  },
  {
    id: "isolated_three_loops",
    label:
      "Vòng nước sơ cấp qua tâm lò (~15,5 MPa) phải tách kín hoàn toàn qua ống trao đổi nhiệt bình sinh hơi với vòng hơi thứ cấp quay tua-bin để cách ly phóng xạ.",
  },
  {
    id: "electric_direct_core",
    label:
      "Phản ứng phân hạch biến thẳng thành dòng điện xoay chiều trong thanh điều khiển B₄C mà không cần tua-bin hơi.",
  },
] as const;

const B24_CASES = [
  {
    id: "weld",
    title: "Hồ sơ 1 · Kiểm tra khuyết tật mối hàn đường ống thép dày",
    correct: "gamma_penetrate",
    options: [
      ["gamma_penetrate", "Dùng nguồn phát tia γ (⁶⁰Co / ¹⁹²Ir) từ bên ngoài vì khả năng đâm xuyên mạnh qua kim loại dày"],
      ["alpha_surface", "Dùng nguồn phát tia α (²¹⁰Po) vì hạt α nặng xuyên qua thép dày dễ nhất"],
    ],
  },
  {
    id: "thyroid",
    title: "Hồ sơ 2 · Ghi hình chẩn đoán chức năng tuyến giáp từ ngoài cơ thể",
    correct: "gamma_short_half_life",
    options: [
      ["gamma_short_half_life", "Dược chất phát tia γ / cặp γ 511 keV thoát ra ngoài tới đầu dò SPECT/PET và có chu kì bán rã ngắn"],
      ["alpha_century", "Đồng vị thuần α có chu kì bán rã hàng trăm năm giữ lâu trong mô"],
    ],
  },
  {
    id: "fruit",
    title: "Hồ sơ 3 · Chiếu xạ kiểm dịch thanh long xuất khẩu",
    correct: "cobalt_no_activation",
    options: [
      ["cobalt_no_activation", "Chiếu chùm tia γ ⁶⁰Co trong buồng bê tông liên động; trái cây đi ra có 0 Bq dư, không bị nhiễm phóng xạ"],
      ["mix_powder", "Trộn trực tiếp muối đồng vị ⁶⁰Co vào thùng trái cây để diệt vi sinh vật"],
    ],
  },
] as const;

export function B24Sections({
  lessonCode,
  section,
  notebook,
  onSavePreClassPrediction,
  onPatchNotebook,
  onMarkSectionComplete,
  onJumpToSection,
}: Chapter4SectionModuleProps) {
  const patchNotebook = createNotebookPatcher(lessonCode, onPatchNotebook);
  const [pwrPreObserved, setPwrPreObserved] = useState(
    Boolean(notebook.preClassWork?.b24PwrPreObserved),
  );
  const [preQuizChoice, setPreQuizChoice] = useState(
    String(notebook.preClassWork?.b24PreQuizChoice ?? ""),
  );

  const savedAfter = (notebook.afterClassWork ?? {}) as Record<string, unknown>;
  const [caseAnswers, setCaseAnswers] = useState<Record<string, string>>({
    weld: typeof savedAfter.b24CaseWeld === "string" ? savedAfter.b24CaseWeld : "",
    thyroid: typeof savedAfter.b24CaseThyroid === "string" ? savedAfter.b24CaseThyroid : "",
    fruit: typeof savedAfter.b24CaseFruit === "string" ? savedAfter.b24CaseFruit : "",
  });
  const [reflection, setReflection] = useState(
    typeof savedAfter.b24Reflection === "string" ? savedAfter.b24Reflection : "",
  );
  const [submittedAfter, setSubmittedAfter] = useState(Boolean(savedAfter.b24Submitted));

  const hasPrediction = Boolean(
    (notebook.initialPredictionChoice ?? notebook.preClassPredictionChoice ?? "").trim() &&
      (notebook.initialPredictionReason ?? notebook.preClassPredictionReason ?? "").trim(),
  );

  if (section.kind === "b24_energy_chain") {
    const checkPreDone = (predOk: boolean, simOk: boolean, quizVal: string) => {
      if (predOk && simOk && quizVal === "pressurizer_isolated") {
        onMarkSectionComplete(section.id, true);
      }
    };

    return (
      <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
        <PreClassPredictionCard
          heading="Bước 1 (Trước giờ học · NX6) · Dự đoán về cấu trúc vòng tải nhiệt nhà máy điện hạt nhân PWR"
          prompt="Theo em, nước đi xuyên qua các bó nhiên liệu phân hạch ²³⁵U trong tâm lò có được dẫn trực tiếp ra quay tua-bin hơi bên gian máy phát không? Vì sao?"
          choices={B24_PREDICTION_CHOICES}
          notebook={notebook}
          onSavePrediction={onSavePreClassPrediction}
          onAfterLockCheck={() => checkPreDone(true, pwrPreObserved, preQuizChoice)}
        />

        <PwrPlantApparatusV3
          initialFocus="energy_chain"
          onProgress={(done) => {
            if (done && !pwrPreObserved) {
              setPwrPreObserved(true);
              patchNotebook((cur) => ({
                ...cur,
                preClassWork: { ...(cur.preClassWork ?? {}), b24PwrPreObserved: true },
              }));
              checkPreDone(hasPrediction, true, preQuizChoice);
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
            Bước 3 · Tự kiểm tra nhanh sau khi quan sát mặt cắt lò PWR 3D: Vai trò của Bình điều áp (~15,5 MPa) và Bình sinh hơi ống chữ U là gì?
          </p>
          {[
            [
              "pressurizer_isolated",
              "Giữ nước vòng sơ cấp (~315 °C) ở trạng thái lỏng không sôi và truyền nhiệt gián tiếp qua vách ống chữ U để hơi sạch vòng 2 không nhiễm phóng xạ.",
            ],
            [
              "mix_water",
              "Trộn trực tiếp nước tâm lò với nước sông tháp giải nhiệt để tăng áp suất hơi.",
            ],
          ].map(([id, text]) => (
            <label
              key={id}
              style={{ display: "flex", gap: "8px", marginBottom: "7px", fontSize: "13.5px", cursor: "pointer" }}
            >
              <input
                type="radio"
                name="b24-pre-quiz"
                checked={preQuizChoice === id}
                onChange={() => {
                  setPreQuizChoice(id);
                  patchNotebook((cur) => ({
                    ...cur,
                    preClassWork: { ...(cur.preClassWork ?? {}), b24PreQuizChoice: id },
                  }));
                  checkPreDone(hasPrediction, pwrPreObserved, id);
                }}
              />
              <span>{text}</span>
            </label>
          ))}
          {preQuizChoice && (
            <p
              role="status"
              style={{
                margin: "6px 0 0",
                fontSize: "13px",
                fontWeight: 600,
                color: preQuizChoice === "pressurizer_isolated" ? "#198038" : "#b42332",
              }}
            >
              {preQuizChoice === "pressurizer_isolated"
                ? "✓ Chính xác! Ba vòng tuần hoàn tách kín là hàng rào an toàn cốt lõi của lò nước áp lực PWR."
                : "Chưa đúng. Vòng 1, vòng 2 và vòng 3 tách biệt hoàn toàn, tuyệt đối không trộn lẫn lưu chất."}
            </p>
          )}
        </section>
      </div>
    );
  }

  if (section.kind === "b24_reactor_control") {
    return (
      <div>
        <LockedPredictionReviewBanner
          choices={B24_PREDICTION_CHOICES}
          notebook={notebook}
          onJumpToPreClass={() => onJumpToSection("b24-energy-chain")}
        />
        <PwrPlantApparatusV3
          initialFocus="reactor_control"
          onProgress={(done) => onMarkSectionComplete(section.id, done)}
        />
      </div>
    );
  }

  if (section.kind === "b24_medicine") {
    return (
      <PetSpectApparatusV3
        onProgress={(done) => onMarkSectionComplete(section.id, done)}
      />
    );
  }

  if (section.kind === "b24_bio_food") {
    return (
      <CobaltIrradiatorApparatusV3
        onProgress={(done) => onMarkSectionComplete(section.id, done)}
      />
    );
  }

  if (section.kind === "b24_after_transfer") {
    const allCorrect = B24_CASES.every((c) => caseAnswers[c.id] === c.correct);
    const canPass = allCorrect && reflection.trim().length >= 8;

    return (
      <div style={{ border: "1px solid #d0d7de", padding: "16px", background: "#ffffff" }}>
        <LockedPredictionReviewBanner
          choices={B24_PREDICTION_CHOICES}
          notebook={notebook}
          onJumpToPreClass={() => onJumpToSection("b24-energy-chain")}
        />

        <p style={{ margin: "0 0 12px", fontSize: "14.5px", fontWeight: 700 }}>
          Thẩm định 3 hồ sơ ứng dụng bức xạ công nghiệp – y sinh (<Nuclide sym="Co" a={60} z={27} />,{" "}
          <Nuclide sym="F" a={18} z={9} />, <Nuclide sym="Tc" a="99m" z={43} />):
        </p>

        {B24_CASES.map((item) => (
          <fieldset
            key={item.id}
            style={{
              border: "1px solid #e0e0e0",
              padding: "10px 12px",
              marginBottom: "10px",
            }}
          >
            <legend style={{ fontWeight: 700, fontSize: "13.5px", padding: "0 4px" }}>
              {item.title}
            </legend>
            {item.options.map(([val, label]) => (
              <label
                key={val}
                style={{ display: "flex", gap: "8px", marginTop: "6px", fontSize: "13.5px", cursor: "pointer" }}
              >
                <input
                  type="radio"
                  name={`b24-case-${item.id}`}
                  checked={caseAnswers[item.id] === val}
                  onChange={() =>
                    setCaseAnswers((prev) => ({ ...prev, [item.id]: val }))
                  }
                />
                <span>{label}</span>
              </label>
            ))}
          </fieldset>
        ))}

        <label style={{ display: "block", fontSize: "13.5px", fontWeight: 700, marginBottom: "10px" }}>
          Đối chiếu với dự đoán Pha 1: Vì sao thực phẩm sau khi đi qua buồng chiếu xạ ⁶⁰Co và hơi nước quay tua-bin lò PWR đều không mang tính phóng xạ?
          <textarea
            rows={2}
            value={reflection}
            onChange={(e) => setReflection(e.target.value)}
            placeholder="Nêu sự khác nhau giữa chiếu bức xạ / truyền nhiệt gián tiếp và nhiễm bẩn hạt nhân phóng xạ…"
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
                b24CaseWeld: caseAnswers.weld,
                b24CaseThyroid: caseAnswers.thyroid,
                b24CaseFruit: caseAnswers.fruit,
                b24Reflection: reflection,
                b24Submitted: canPass,
              },
            }));
            onMarkSectionComplete(section.id, canPass, { allowUnmark: true });
          }}
        >
          Nộp hồ sơ vận dụng Bài 24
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
              ? "✓ Đã hoàn thành trọn vẹn Bài 24! Kết quả thẩm định 3 hồ sơ và nhận xét phản tư đã được lưu trên thiết bị."
              : "Cần rà soát lại các hồ sơ chưa đúng hoặc bổ sung câu giải thích đối chiếu (tối thiểu 8 kí tự)."}
          </p>
        )}
      </div>
    );
  }

  return null;
}
