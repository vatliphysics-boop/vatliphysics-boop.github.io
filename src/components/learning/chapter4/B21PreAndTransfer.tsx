"use client";

import { useState } from "react";
import { Nuclide } from "@/components/learning/Nuclide";
import type { B21ApparatusPartCode, StudentLessonNotebook } from "@/lib/chapter4-lessons";
import styles from "../NuclearLabManual.module.css";
import {
  LockedPredictionReviewBanner,
  PreClassPredictionCard,
  createNotebookPatcher,
  type Chapter4SectionModuleProps,
  type PredictionOptionItem,
} from "./shared-section-ui";

export const B21_PREDICTION_CHOICES: readonly PredictionOptionItem[] = [
  {
    id: "straight",
    label:
      "Hầu hết hạt α đi xuyên thẳng hoặc chỉ lệch góc rất nhỏ (< 1°); không có hạt nào bật ngược lại.",
  },
  {
    id: "deflect_large",
    label:
      "Đa số hạt α đi xuyên thẳng tới vị trí (1), nhưng có một tỉ lệ rất nhỏ (~10⁻⁴) bị lệch góc lớn, thậm chí bật ngược về vị trí (2) (> 90°).",
  },
  {
    id: "blocked",
    label: "Lá vàng D chắn gần hết chùm hạt α, hầu như không có đốm sáng ở vị trí (1) đối diện nguồn.",
  },
] as const;

const B21_APPARATUS_PARTS: readonly {
  readonly code: B21ApparatusPartCode;
  readonly label: string;
  readonly correctRole: string;
}[] = [
  { code: "R", label: "Nguồn phát hạt α (R)", correctRole: "emit_alpha" },
  { code: "D", label: "Lá vàng rất mỏng (D)", correctRole: "scatter_target" },
  { code: "S", label: "Màn huỳnh quang ZnS (S)", correctRole: "flash_screen" },
  { code: "M", label: "Kính hiển vi quan sát (M)", correctRole: "observer_microscope" },
] as const;

const B21_ROLE_OPTIONS = [
  { value: "", label: "— Chọn đúng công dụng theo Hình 21.2 —" },
  { value: "emit_alpha", label: "Phát chùm hạt α mang điện dương (+2e) chuẩn trực bắn vào lá vàng D" },
  { value: "scatter_target", label: "Bia tán xạ bằng vàng rất mỏng (độ dày cỡ 4·10⁻⁷ m) đặt tại tâm" },
  { value: "flash_screen", label: "Màn phủ chất huỳnh quang ZnS phát đốm sáng lóe khi hạt α đập vào" },
  { value: "observer_microscope", label: "Kính hiển vi xoay từ vị trí (1) đến vị trí (2) để quan sát đốm sáng" },
] as const;

function isB21PreAllComplete(
  nb: StudentLessonNotebook,
  rolesOverride?: Readonly<Partial<Record<B21ApparatusPartCode, string>>>,
  selfCheckOverride?: string,
): boolean {
  const hasPrediction = Boolean(
    (nb.initialPredictionChoice ?? nb.preClassPredictionChoice ?? "").trim() &&
      (nb.initialPredictionReason ?? nb.preClassPredictionReason ?? "").trim(),
  );
  const roles = rolesOverride ?? nb.preClassWork?.apparatusRoles ?? {};
  const allRolesOk = B21_APPARATUS_PARTS.every((p) => roles[p.code] === p.correctRole);
  const sc = selfCheckOverride ?? nb.preClassWork?.selfCheckChoice ?? "";
  return hasPrediction && allRolesOk && sc === "flashes_ratio";
}

export function B21PreSetupSection({
  lessonCode,
  section,
  notebook,
  onSavePreClassPrediction,
  onPatchNotebook,
  onMarkSectionComplete,
}: Chapter4SectionModuleProps) {
  const patchNotebook = createNotebookPatcher(lessonCode, onPatchNotebook);
  const roles = notebook.preClassWork?.apparatusRoles ?? {};
  const selfCheck = notebook.preClassWork?.selfCheckChoice ?? "";

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
      {/* Hình 21.1 & Hình 21.2a-b sơ đồ đối chiếu gọn rõ */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))",
          gap: "12px",
        }}
      >
        <figure style={{ margin: 0, border: "1px solid #d0d7de", background: "#f8fafc", padding: "12px" }}>
          <svg
            viewBox="0 0 320 140"
            role="img"
            aria-label="Hình 21.1 SGK: Mô hình nguyên tử Thomson với điện tích dương trải đều và các electron xen kẽ"
            style={{ width: "100%", height: "auto", display: "block" }}
          >
            <circle cx="90" cy="70" r="52" fill="#fee2e2" stroke="#dc2626" strokeWidth="2" />
            {[-24, 0, 24].map((dx) =>
              [-20, 20].map((dy) => (
                <text key={`${dx}-${dy}`} x={90 + dx} y={74 + dy} textAnchor="middle" fill="#b91c1c" fontSize="13" fontWeight="700">
                  +
                </text>
              )),
            )}
            {[[-18, -4], [18, -8], [0, 14], [-16, 24], [20, 22]].map(([ex, ey], idx) => (
              <g key={idx}>
                <circle cx={90 + ex} cy={70 + ey} r="7" fill="#0284c7" />
                <text x={90 + ex} y={74 + ey} textAnchor="middle" fill="#fff" fontSize="10" fontWeight="700">
                  −
                </text>
              </g>
            ))}
            <text x="158" y="46" fill="#0f172a" fontSize="12" fontWeight="700">
              Hình 21.1 · Mô hình Thomson
            </text>
            <text x="158" y="68" fill="#475569" fontSize="11">
              Điện tích (+) trải đều toàn cầu
            </text>
            <text x="158" y="86" fill="#475569" fontSize="11">
              (~10⁻¹⁰ m), lực đẩy yếu.
            </text>
          </svg>
        </figure>

        <figure style={{ margin: 0, border: "1px solid #bae6fd", background: "#0b1220", padding: "12px", color: "#e2e8f0" }}>
          <svg
            viewBox="0 0 340 140"
            role="img"
            aria-label="Hình 21.2b SGK: Mặt cắt thí nghiệm tán xạ hạt alpha Rutherford gồm nguồn R, lá vàng D, màn huỳnh quang S, kính hiển vi M ở vị trí (1) và (2)"
            style={{ width: "100%", height: "auto", display: "block" }}
          >
            <circle cx="170" cy="70" r="52" fill="none" stroke="#4ade80" strokeWidth="3" strokeDasharray="8 3" />
            <rect x="28" y="58" width="44" height="24" fill="#475569" stroke="#cbd5e1" />
            <text x="44" y="74" fill="#fde047" fontSize="12" fontWeight="700">R</text>
            <line x1="72" y1="70" x2="220" y2="70" stroke="#fb923c" strokeWidth="2.2" />
            <line x1="170" y1="70" x2="128" y2="34" stroke="#facc15" strokeWidth="1.8" strokeDasharray="4 2" />
            <rect x="167" y="52" width="6" height="36" fill="#facc15" />
            <text x="165" y="46" fill="#fde047" fontSize="12" fontWeight="700">D</text>
            <text x="230" y="74" fill="#86efac" fontSize="11.5" fontWeight="700">(1) M</text>
            <text x="86" y="30" fill="#7dd3fc" fontSize="11.5" fontWeight="700">(2) &gt;90°</text>
            <text x="184" y="132" fill="#4ade80" fontSize="11" fontWeight="700">Màn ZnS (S)</text>
          </svg>
        </figure>
      </div>

      {/* Ghép vai trò R - D - S - M */}
      <section style={{ border: "1px solid #d0d7de", background: "#ffffff", padding: "14px 16px" }}>
        <h3 style={{ margin: "0 0 8px", fontSize: "15px", fontWeight: 700 }}>
          Bước 1 · Nhận diện đúng 4 bộ phận R – D – S – M trên Hình 21.2 (SGK tr. 91)
        </h3>
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(230px, 1fr))",
            gap: "10px",
          }}
        >
          {B21_APPARATUS_PARTS.map((part) => (
            <label key={part.code} style={{ fontSize: "13px", fontWeight: 600 }}>
              {part.label}
              <select
                value={roles[part.code] ?? ""}
                onChange={(e) => {
                  const nextRoles = { ...roles, [part.code]: e.target.value };
                  patchNotebook((cur) => ({
                    ...cur,
                    preClassWork: { ...(cur.preClassWork ?? {}), apparatusRoles: nextRoles },
                  }));
                  onMarkSectionComplete(
                    section.id,
                    isB21PreAllComplete(notebook, nextRoles, selfCheck),
                    { allowUnmark: true },
                  );
                }}
                style={{
                  display: "block",
                  width: "100%",
                  marginTop: "4px",
                  minHeight: "38px",
                  padding: "6px 8px",
                  border: "1px solid #8d8d8d",
                  background: "#fff",
                  fontSize: "13px",
                }}
              >
                {B21_ROLE_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </label>
          ))}
        </div>
      </section>

      <PreClassPredictionCard
        heading="Bước 2 (Trước giờ học · NX6) · Khóa dự đoán ban đầu trước khi bắn hạt α trên thiết bị 3D"
        prompt="Từ mô hình nguyên tử Thomson ở Hình 21.1, em dự đoán kết quả đốm sáng trên màn S ở vị trí (1) và vị trí (2) như thế nào?"
        choices={B21_PREDICTION_CHOICES}
        notebook={notebook}
        onSavePrediction={onSavePreClassPrediction}
        onAfterLockCheck={(choice, reason) => {
          const nextNb = {
            ...notebook,
            preClassPredictionChoice: choice,
            preClassPredictionReason: reason,
            initialPredictionChoice: notebook.initialPredictionChoice ?? choice,
            initialPredictionReason: notebook.initialPredictionReason ?? reason,
          };
          if (isB21PreAllComplete(nextNb)) {
            onMarkSectionComplete(section.id, true);
          }
        }}
      />

      <section style={{ border: "1px solid #d0d7de", background: "#ffffff", padding: "14px 16px" }}>
        <fieldset style={{ border: "none", padding: 0, margin: 0 }}>
          <legend style={{ fontSize: "14px", fontWeight: 700, marginBottom: "8px" }}>
            Bước 3 · Tự kiểm tra: Mắt đặt ở kính hiển vi M nhìn thấy gì trực tiếp trên màn huỳnh quang S (SGK tr. 91)?
          </legend>
          {[
            [
              "flashes_ratio",
              "Chỉ nhìn thấy các đốm sáng lóe trên màn S; khi chuyển kính M từ vị trí (1) sang vị trí (2) (> 90°), vẫn có đốm sáng nhưng tần suất ít hơn ở (1) cỡ 10⁴ lần.",
            ],
            [
              "see_tracks",
              "Nhìn thấy trực tiếp đường quỹ đạo cong của từng hạt α bay trong chân không.",
            ],
          ].map(([id, text]) => (
            <label
              key={id}
              style={{ display: "flex", gap: "8px", marginBottom: "7px", fontSize: "13.5px", cursor: "pointer" }}
            >
              <input
                type="radio"
                name="b21-pre-selfcheck"
                checked={selfCheck === id}
                onChange={() => {
                  patchNotebook((cur) => ({
                    ...cur,
                    preClassWork: { ...(cur.preClassWork ?? {}), selfCheckChoice: id },
                  }));
                  onMarkSectionComplete(
                    section.id,
                    isB21PreAllComplete(notebook, roles, id),
                    { allowUnmark: true },
                  );
                }}
              />
              <span>{text}</span>
            </label>
          ))}
        </fieldset>
      </section>
    </div>
  );
}

export function B21AfterTransferSection({
  lessonCode,
  section,
  notebook,
  onPatchNotebook,
  onMarkSectionComplete,
  onJumpToSection,
}: Chapter4SectionModuleProps) {
  const patchNotebook = createNotebookPatcher(lessonCode, onPatchNotebook);
  const [checkedLocal, setCheckedLocal] = useState(false);

  const afterWork = notebook.afterClassWork ?? {};
  const alZ = afterWork.alZ ?? "";
  const alN = afterWork.alN ?? "";
  const alRadiusFm = afterWork.alRadiusFm ?? "";
  const alChoice = afterWork.alChoice ?? "";
  const predictionReflection = afterWork.predictionReflection ?? "";
  const alChecked = Boolean(afterWork.checked) || checkedLocal;

  const parsedR = Number(alRadiusFm.trim().replace(",", "."));
  const rOk = alRadiusFm.trim() !== "" && Number.isFinite(parsedR) && Math.abs(parsedR - 3.6) <= 0.08;
  const zOk = alZ.trim() !== "" && Number(alZ.trim()) === 13;
  const nOk = alN.trim() !== "" && Number(alN.trim()) === 14;
  const choiceOk = alChoice === "smaller";
  const reflectionOk = predictionReflection.trim().length >= 8;
  const allOk = zOk && nOk && rOk && choiceOk && reflectionOk;

  return (
    <div
      data-testid="b21-pha3-al27-task"
      style={{ border: "1px solid #d0d7de", borderTop: "4px solid #0f62fe", padding: "16px", background: "#ffffff" }}
    >
      <LockedPredictionReviewBanner
        choices={B21_PREDICTION_CHOICES}
        notebook={notebook}
        onJumpToPreClass={() => onJumpToSection("b21-pre-setup")}
      />

      <h4 style={{ margin: "0 0 10px", fontSize: "15.5px" }}>
        Vận dụng sang bia tán xạ lá nhôm mỏng <Nuclide sym="Al" a={27} z={13} /> (thay cho <Nuclide sym="Au" a={197} z={79} />)
      </h4>

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))",
          gap: "10px",
          marginBottom: "12px",
        }}
      >
        <label style={{ fontSize: "13px", fontWeight: 700 }}>
          Số proton Z của ²⁷₁₃Al:
          <input
            type="number"
            value={alZ}
            onChange={(e) =>
              patchNotebook((cur) => ({
                ...cur,
                afterClassWork: { ...cur.afterClassWork, alZ: e.target.value, checked: false },
              }))
            }
            style={{ display: "block", width: "100%", marginTop: "4px", minHeight: "38px", padding: "6px 8px", border: "1px solid #8d8d8d" }}
          />
        </label>
        <label style={{ fontSize: "13px", fontWeight: 700 }}>
          Số neutron N = A − Z:
          <input
            type="number"
            value={alN}
            onChange={(e) =>
              patchNotebook((cur) => ({
                ...cur,
                afterClassWork: { ...cur.afterClassWork, alN: e.target.value, checked: false },
              }))
            }
            style={{ display: "block", width: "100%", marginTop: "4px", minHeight: "38px", padding: "6px 8px", border: "1px solid #8d8d8d" }}
          />
        </label>
        <label style={{ fontSize: "13px", fontWeight: 700 }}>
          Bán kính R = 1,2·A¹/³ (fm):
          <input
            type="text"
            value={alRadiusFm}
            onChange={(e) =>
              patchNotebook((cur) => ({
                ...cur,
                afterClassWork: { ...cur.afterClassWork, alRadiusFm: e.target.value, checked: false },
              }))
            }
            placeholder="Ví dụ: 3,6"
            style={{ display: "block", width: "100%", marginTop: "4px", minHeight: "38px", padding: "6px 8px", border: "1px solid #8d8d8d" }}
          />
        </label>
      </div>

      <fieldset style={{ border: "none", padding: 0, margin: "0 0 12px" }}>
        <legend style={{ fontSize: "13.5px", fontWeight: 700, marginBottom: "6px" }}>
          Ở cùng động năng E và tham số va chạm b, góc lệch θ của hạt α khi qua lá nhôm ²⁷₁₃Al so với lá vàng ¹⁹⁷₇₉Au sẽ:
        </legend>
        {[
          ["smaller", "Nhỏ hơn nhiều vì điện tích hạt nhân nhôm (+13e) nhỏ hơn vàng (+79e) nên lực đẩy Coulomb yếu hơn."],
          ["larger", "Lớn hơn vì hạt nhân nhôm nhẹ hơn hạt nhân vàng."],
        ].map(([val, label]) => (
          <label key={val} style={{ display: "flex", gap: "8px", marginBottom: "6px", fontSize: "13.5px", cursor: "pointer" }}>
            <input
              type="radio"
              name="b21-al-choice"
              checked={alChoice === val}
              onChange={() =>
                patchNotebook((cur) => ({
                  ...cur,
                  afterClassWork: { ...cur.afterClassWork, alChoice: val, checked: false },
                }))
              }
            />
            <span>{label}</span>
          </label>
        ))}
      </fieldset>

      <label style={{ display: "block", fontSize: "13.5px", fontWeight: 700, marginBottom: "10px" }}>
        Nhận xét đối chiếu lại dự đoán gốc của em ở Pha 1:
        <textarea
          rows={2}
          value={predictionReflection}
          onChange={(e) =>
            patchNotebook((cur) => ({
              ...cur,
              afterClassWork: { ...cur.afterClassWork, predictionReflection: e.target.value, checked: false },
            }))
          }
          placeholder="Ghi điều em rút ra sau khi so sánh dự đoán ban đầu với kết quả tán xạ góc lớn…"
          style={{ display: "block", width: "100%", marginTop: "5px", padding: "8px 10px", border: "1px solid #8d8d8d", fontSize: "13.5px", fontFamily: "inherit" }}
        />
      </label>

      <button
        type="button"
        className={`${styles.cdsBtn} ${styles.cdsBtnPrimary} ${styles.cdsBtnSmall}`}
        onClick={() => {
          const nowStr = new Date().toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" });
          setCheckedLocal(true);
          patchNotebook((cur) => ({
            ...cur,
            afterClassWork: { ...cur.afterClassWork, checked: true, submittedAt: nowStr },
          }));
          onMarkSectionComplete(section.id, allOk, { allowUnmark: true });
        }}
      >
        Nộp bài vận dụng B21 &amp; lưu kết quả
      </button>

      {alChecked && (
        <p role="status" style={{ margin: "10px 0 0", fontSize: "13.5px", fontWeight: 600, color: allOk ? "#198038" : "#b42332" }}>
          {allOk
            ? "✓ Hoàn thành chính xác Bài 21! Z = 13, N = 14, R = 1,2 · 27¹/³ = 3,6 fm và góc lệch giảm do Z_Al < Z_Au."
            : "Kiểm tra lại: Z = 13, N = 27 − 13 = 14, R = 1,2 × 3 = 3,6 fm, chiều thay đổi góc lệch và câu nhận xét (≥ 8 kí tự)."}
        </p>
      )}
    </div>
  );
}
