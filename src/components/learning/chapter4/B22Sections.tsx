"use client";

import { useState } from "react";
import { Nuclide } from "@/components/learning/Nuclide";
import type { B22TrackPartCode, StudentLessonNotebook } from "@/lib/chapter4-lessons";
import { BlackettApparatusV3 } from "@/simulations-v3/apparatus/blackett/BlackettApparatusV3";
import { PenningGammaApparatusV3 } from "@/simulations-v3/apparatus/penning-gamma-spectrometer/PenningGammaApparatusV3";
import { FissionChamberApparatusV3 } from "@/simulations-v3/apparatus/fission-chamber/FissionChamberApparatusV3";
import { TokamakApparatusV3 } from "@/simulations-v3/apparatus/tokamak/TokamakApparatusV3";
import styles from "../NuclearLabManual.module.css";
import { B22ConservationWorkbench } from "./B22ConservationWorkbench";
import {
  LockedPredictionReviewBanner,
  PreClassPredictionCard,
  createNotebookPatcher,
  type Chapter4SectionModuleProps,
  type PredictionOptionItem,
} from "./shared-section-ui";

export const B22_PREDICTION_CHOICES: readonly PredictionOptionItem[] = [
  {
    id: "elastic_scatter",
    label:
      "Hạt α chỉ va chạm đàn hồi đẩy hạt nhân khí Nitrogen nảy sang bên rồi hạt α tiếp tục bay theo nhánh còn lại; không có nguyên tố mới tạo thành.",
  },
  {
    id: "nuclear_transmutation",
    label:
      "Hạt α bị hạt nhân Nitrogen bắt giữ ngay tại đỉnh (2) và biến đổi thành hai hạt nhân mới, nên vệt α kết thúc tại đỉnh và chỉ tách ra 2 nhánh chữ Y.",
  },
  {
    id: "alpha_splits_alone",
    label:
      "Hạt α tự vỡ đôi giữa không trung mà không cần tương tác với bất kì hạt nhân khí Nitrogen nào trong buồng sương.",
  },
] as const;

const B22_TRACK_PARTS: readonly {
  readonly code: B22TrackPartCode;
  readonly label: string;
  readonly correctRole: string;
}[] = [
  { code: "1", label: "Chi tiết (1) — Vệt thẳng đi tới từ trái", correctRole: "incident_alpha" },
  { code: "2", label: "Chi tiết (2) — Đỉnh rẽ nhánh chữ Y", correctRole: "collision_vertex" },
  { code: "3", label: "Chi tiết (3) — Nhánh vệt sương mảnh, vươn dài", correctRole: "light_fast_branch" },
  { code: "4", label: "Chi tiết (4) — Nhánh vệt sương rất đậm, ngắn", correctRole: "heavy_recoil_branch" },
] as const;

const B22_TRACK_ROLE_OPTIONS = [
  { value: "", label: "— Chọn đúng vai trò của chi tiết trên Hình 22.2 —" },
  { value: "incident_alpha", label: "Vệt giọt sương của hạt α bay tới từ khe nguồn và kết thúc hẳn tại đỉnh tương tác" },
  { value: "collision_vertex", label: "Điểm va chạm nơi hạt α tương tác trực diện với hạt nhân khí Nitrogen trong buồng" },
  { value: "light_fast_branch", label: "Vệt của hạt nhẹ mang điện nhỏ (proton ¹₁H) văng đi xa với tốc độ lớn" },
  { value: "heavy_recoil_branch", label: "Vệt của hạt nhân mới nặng hơn (¹⁷₈O), điện tích lớn gây ion hóa dày đặc và dừng nhanh" },
] as const;

function isB22PreComplete(
  nb: StudentLessonNotebook,
  rolesOv?: Readonly<Partial<Record<B22TrackPartCode, string>>>,
  selfOv?: string,
): boolean {
  const hasP = Boolean((nb.initialPredictionChoice ?? nb.preClassPredictionChoice ?? "").trim());
  const hasR = Boolean((nb.initialPredictionReason ?? nb.preClassPredictionReason ?? "").trim());
  const rMap = rolesOv ?? nb.preClassWork?.b22TrackRoles ?? {};
  const rolesOk = B22_TRACK_PARTS.every((p) => rMap[p.code] === p.correctRole);
  const sc = selfOv ?? nb.preClassWork?.selfCheckChoice ?? "";
  return hasP && hasR && rolesOk && sc === "two_branches_transmute";
}

export function B22Sections({
  lessonCode,
  section,
  notebook,
  onSavePreClassPrediction,
  onPatchNotebook,
  onMarkSectionComplete,
  onJumpToSection,
}: Chapter4SectionModuleProps) {
  const patchNotebook = createNotebookPatcher(lessonCode, onPatchNotebook);
  const [afterCheckedLocal, setAfterCheckedLocal] = useState(false);

  const lockedId = notebook.initialPredictionChoice ?? notebook.preClassPredictionChoice;
  const lockedLabel = B22_PREDICTION_CHOICES.find((c) => c.id === lockedId)?.label;

  if (section.kind === "b22_blackett_track") {
    const trackRoles = notebook.preClassWork?.b22TrackRoles ?? {};
    const selfChoice = notebook.preClassWork?.selfCheckChoice ?? "";

    return (
      <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
        <BlackettApparatusV3
          externalPredictionLocked={Boolean(lockedLabel)}
          hideStandalonePrediction
        />

        <PreClassPredictionCard
          heading="Bước 2 (Trước giờ học · NX6) · Khóa dự đoán ban đầu về vết rẽ nhánh chữ Y của Blackett"
          prompt="Sau khi chạy Lượt 1 (vệt thẳng) và Lượt 2 (vết chữ Y) trên buồng sương 3D, em dự đoán điều gì xảy ra tại đỉnh (2)?"
          choices={B22_PREDICTION_CHOICES}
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
            if (isB22PreComplete(nextNb)) {
              onMarkSectionComplete(section.id, true);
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
          <h4 style={{ margin: "0 0 8px", fontSize: "15px" }}>
            Bước 3 · Ghép vai trò 4 chi tiết vết chữ Y (Hình 22.2 SGK tr. 96) &amp; Câu tự kiểm tra
          </h4>
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))",
              gap: "10px",
              marginBottom: "12px",
            }}
          >
            {B22_TRACK_PARTS.map((part) => (
              <label key={part.code} style={{ fontSize: "13px", fontWeight: 600 }}>
                {part.label}
                <select
                  value={trackRoles[part.code] ?? ""}
                  onChange={(e) => {
                    const nextRoles = { ...trackRoles, [part.code]: e.target.value };
                    patchNotebook((cur) => ({
                      ...cur,
                      preClassWork: { ...(cur.preClassWork ?? {}), b22TrackRoles: nextRoles },
                    }));
                    onMarkSectionComplete(
                      section.id,
                      isB22PreComplete(notebook, nextRoles, selfChoice),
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
                  {B22_TRACK_ROLE_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </label>
            ))}
          </div>

          <fieldset style={{ border: "none", padding: 0, margin: 0 }}>
            <legend style={{ fontSize: "13.5px", fontWeight: 700, marginBottom: "6px" }}>
              Điểm khác biệt cốt lõi giữa vết chữ Y của Blackett (Bài 22) và tán xạ lá vàng Rutherford (Bài 21) là gì?
            </legend>
            {[
              [
                "two_branches_transmute",
                "Tại đỉnh chữ Y vệt α kết thúc và chỉ tách thành 2 nhánh mới (¹⁷₈O + ¹₁H), chứng tỏ hạt nhân Nitrogen đã biến đổi thành nguyên tố khác.",
              ],
              [
                "same_as_b21",
                "Cả hai thí nghiệm đều chỉ là tán xạ tĩnh điện, nguyên tố hạt nhân bia giữ nguyên không đổi.",
              ],
            ].map(([id, text]) => (
              <label
                key={id}
                style={{ display: "flex", gap: "8px", marginBottom: "6px", fontSize: "13.5px", cursor: "pointer" }}
              >
                <input
                  type="radio"
                  name="b22-pre-selfcheck"
                  checked={selfChoice === id}
                  onChange={() => {
                    patchNotebook((cur) => ({
                      ...cur,
                      preClassWork: { ...(cur.preClassWork ?? {}), selfCheckChoice: id },
                    }));
                    onMarkSectionComplete(
                      section.id,
                      isB22PreComplete(notebook, trackRoles, id),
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

  if (section.kind === "b22_conservation") {
    return (
      <div>
        <LockedPredictionReviewBanner
          choices={B22_PREDICTION_CHOICES}
          notebook={notebook}
          onJumpToPreClass={() => onJumpToSection("b22-blackett-track")}
        />
        <B22ConservationWorkbench
          onProgress={(done) => onMarkSectionComplete(section.id, done)}
        />
      </div>
    );
  }

  if (section.kind === "b22_binding_energy") {
    return (
      <PenningGammaApparatusV3
        onProgress={(done) => onMarkSectionComplete(section.id, done)}
      />
    );
  }

  if (section.kind === "b22_fission") {
    return (
      <FissionChamberApparatusV3
        onProgress={(done) => onMarkSectionComplete(section.id, done)}
      />
    );
  }

  if (section.kind === "b22_fusion") {
    return (
      <TokamakApparatusV3
        onProgress={(done) => onMarkSectionComplete(section.id, done)}
      />
    );
  }

  if (section.kind === "b22_after_transfer") {
    const afterWork = notebook.afterClassWork ?? {};
    const b22NeutronCount = afterWork.b22NeutronCount ?? "";
    const b22AfterChoice = afterWork.b22AfterChoice ?? "";
    const b22ReasonNote = afterWork.b22ReasonNote ?? "";
    const b22Checked = Boolean(afterWork.b22Checked) || afterCheckedLocal;

    const kOk = b22NeutronCount.trim() !== "" && Number(b22NeutronCount.trim()) === 2;
    const choiceOk = b22AfterChoice === "correct";
    const noteOk = b22ReasonNote.trim().length >= 8;
    const allOk = kOk && choiceOk && noteOk;

    return (
      <div
        data-testid="b22-pha3-transfer-task"
        style={{
          border: "1px solid #d0d7de",
          borderTop: "4px solid #0f62fe",
          padding: "16px",
          background: "#ffffff",
        }}
      >
        <LockedPredictionReviewBanner
          choices={B22_PREDICTION_CHOICES}
          notebook={notebook}
          onJumpToPreClass={() => onJumpToSection("b22-blackett-track")}
        />

        <label style={{ display: "block", fontSize: "14px", fontWeight: 700, marginBottom: "12px" }}>
          1. Xét kênh phân hạch:{" "}
          <Nuclide sym="n" a={1} z={0} /> + <Nuclide sym="U" a={235} z={92} /> →{" "}
          <Nuclide sym="Mo" a={95} z={42} /> + <Nuclide sym="La" a={139} z={57} /> + <code>k</code>·
          <Nuclide sym="n" a={1} z={0} /> + 7·<Nuclide sym="e" a={0} z={-1} />. Tìm số neutron thứ cấp <code>k</code>:
          <input
            type="number"
            inputMode="numeric"
            data-b22-pha3-k-input
            value={b22NeutronCount}
            onChange={(e) => {
              const val = e.target.value;
              setAfterCheckedLocal(false);
              patchNotebook((cur) => ({
                ...cur,
                afterClassWork: { ...cur.afterClassWork, b22NeutronCount: val, b22Checked: false },
              }));
            }}
            placeholder="Nhập k (từ 1 + 235 = 95 + 139 + k)…"
            style={{
              display: "block",
              width: "260px",
              marginTop: "6px",
              minHeight: "40px",
              padding: "6px 10px",
              border: "1px solid #8d8d8d",
              fontSize: "14px",
            }}
          />
        </label>

        <fieldset style={{ border: "none", padding: 0, margin: "0 0 12px" }}>
          <legend style={{ fontWeight: 700, fontSize: "14px", marginBottom: "6px" }}>
            2. Theo đường cong năng lượng liên kết riêng <code>Eₗₖᵣ = Eₗₖ / A</code>, vì sao cả phân hạch{" "}
            <Nuclide sym="U" a={235} z={92} /> lẫn tổng hợp <Nuclide sym="H" a={2} z={1} /> +{" "}
            <Nuclide sym="H" a={3} z={1} /> đều tỏa năng lượng lớn?
          </legend>
          {[
            [
              "correct",
              "Vì các hạt nhân sản phẩm tiến về vùng số khối trung bình có Eₗₖ/A lớn hơn các hạt nhân ban đầu (độ hụt khối tăng, tổng khối lượng nghỉ giảm).",
            ],
            [
              "wrong1",
              "Vì tổng số nucleon A bị hao hụt sau phản ứng.",
            ],
          ].map(([val, label]) => (
            <label
              key={val}
              style={{ display: "flex", gap: "8px", marginBottom: "7px", fontSize: "13.5px", cursor: "pointer" }}
            >
              <input
                type="radio"
                name="b22-after"
                checked={b22AfterChoice === val}
                onChange={() => {
                  setAfterCheckedLocal(false);
                  patchNotebook((cur) => ({
                    ...cur,
                    afterClassWork: { ...cur.afterClassWork, b22AfterChoice: val, b22Checked: false },
                  }));
                }}
              />
              <span>{label}</span>
            </label>
          ))}
        </fieldset>

        <label style={{ display: "block", fontSize: "13.5px", fontWeight: 700, marginBottom: "10px" }}>
          3. Nhận xét đối chiếu với dự đoán gốc ở Pha 1:
          <textarea
            rows={2}
            value={b22ReasonNote}
            onChange={(e) => {
              const val = e.target.value;
              setAfterCheckedLocal(false);
              patchNotebook((cur) => ({
                ...cur,
                afterClassWork: { ...cur.afterClassWork, b22ReasonNote: val, b22Checked: false },
              }));
            }}
            placeholder="Giải thích ngắn gọn vì sao tổng A, Z bảo toàn nhưng năng lượng vẫn tỏa ra…"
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
                b22Checked: true,
                b22SubmittedAt: nowStr,
              },
            }));
            onMarkSectionComplete(section.id, allOk, { allowUnmark: true });
          }}
        >
          Nộp bài vận dụng B22 &amp; lưu kết quả
        </button>

        {b22Checked && (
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
              ? "✓ Hoàn thành chính xác Bài 22! Bảo toàn số khối 1 + 235 = 95 + 139 + k ⇒ k = 2 neutron."
              : "Kiểm tra lại: 1 + 235 = 95 + 139 + k ⇒ k = 2; chọn đúng giải thích theo Eₗₖ/A và điền nhận xét (≥ 8 kí tự)."}
          </p>
        )}
      </div>
    );
  }

  return null;
}
