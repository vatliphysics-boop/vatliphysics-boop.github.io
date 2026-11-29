"use client";

import { useState } from "react";
import {
  isVerifiedVideoUrl,
  loadStudentNotebook,
  saveStudentNotebook,
  type Chapter4SectionSpec,
  type StudentLessonNotebook,
} from "@/lib/chapter4-lessons";
import styles from "../NuclearLabManual.module.css";

export interface Chapter4SectionModuleProps {
  readonly lessonCode: "B21" | "B22" | "B23" | "B24" | "B25";
  readonly section: Chapter4SectionSpec;
  readonly notebook: StudentLessonNotebook;
  readonly onSavePreClassPrediction: (choice: string, reason: string) => void;
  readonly onPatchNotebook?: (
    updater: (current: StudentLessonNotebook) => StudentLessonNotebook,
  ) => void;
  readonly onMarkSectionComplete: (
    sectionId: string,
    done: boolean,
    options?: { readonly allowUnmark?: boolean },
  ) => void;
  readonly onJumpToSection: (sectionId: string) => void;
}

export function createNotebookPatcher(
  lessonCode: Chapter4SectionModuleProps["lessonCode"],
  onPatchNotebook?: Chapter4SectionModuleProps["onPatchNotebook"],
) {
  return (updater: (current: StudentLessonNotebook) => StudentLessonNotebook) => {
    if (onPatchNotebook) {
      onPatchNotebook(updater);
      return;
    }
    const current = loadStudentNotebook(lessonCode);
    saveStudentNotebook(lessonCode, updater(current));
  };
}

export function VerifiedFlowVideoBlock({
  url,
  title,
}: {
  readonly url?: string;
  readonly title: string;
}) {
  if (!isVerifiedVideoUrl(url)) return null;
  return (
    <div
      style={{
        marginBottom: "16px",
        border: "1px solid #d0d7de",
        background: "#0b1220",
        padding: "12px",
      }}
    >
      <p style={{ margin: "0 0 8px", fontSize: "13px", fontWeight: 700, color: "#f4f4f4" }}>
        Video minh họa trực quan (Flow): {title}
      </p>
      <video
        controls
        playsInline
        preload="metadata"
        src={url}
        style={{ width: "100%", maxHeight: "420px", display: "block", background: "#000" }}
      >
        Trình duyệt chưa hỗ trợ phát trực tiếp. <a href={url}>Mở tệp video</a>.
      </video>
    </div>
  );
}

export interface PredictionOptionItem {
  readonly id: string;
  readonly label: string;
}

export interface SelfCheckOptionItem {
  readonly id: string;
  readonly label: string;
  readonly feedback: string;
  readonly isCorrect?: boolean;
}

export function PreClassPredictionCard({
  heading,
  prompt,
  choices,
  notebook,
  onSavePrediction,
  onAfterLockCheck,
}: {
  readonly heading: string;
  readonly prompt: string;
  readonly choices: readonly PredictionOptionItem[];
  readonly notebook: StudentLessonNotebook;
  readonly onSavePrediction: (choice: string, reason: string) => void;
  readonly onAfterLockCheck?: (choice: string, reason: string) => void;
}) {
  const [choiceDraft, setChoiceDraft] = useState<string | null>(null);
  const [reasonDraft, setReasonDraft] = useState<string | null>(null);
  const [savedNotice, setSavedNotice] = useState("");

  const activeChoice = choiceDraft ?? notebook.preClassPredictionChoice ?? "";
  const activeReason = reasonDraft ?? notebook.preClassPredictionReason ?? "";

  const lockedId = notebook.initialPredictionChoice ?? notebook.preClassPredictionChoice;
  const lockedReason = notebook.initialPredictionReason ?? notebook.preClassPredictionReason ?? "";
  const lockedLabel = choices.find((c) => c.id === lockedId)?.label;

  return (
    <section
      style={{
        border: "1px solid #d0d7de",
        borderLeft: "4px solid #0f62fe",
        background: "#ffffff",
        padding: "14px 16px",
        marginBottom: "16px",
      }}
    >
      <h3 style={{ margin: "0 0 6px", fontSize: "15.5px", fontWeight: 700 }}>{heading}</h3>
      <p style={{ margin: "0 0 10px", fontSize: "14px", color: "#525252", lineHeight: 1.55 }}>
        {prompt}
      </p>

      {lockedLabel && lockedReason.trim() && (
        <div
          role="status"
          style={{
            marginBottom: "12px",
            padding: "10px 12px",
            background: "#edf5ff",
            border: "1px solid #a6c8ff",
            fontSize: "13.5px",
            lineHeight: 1.5,
          }}
        >
          <strong style={{ color: "#002d9c" }}>Dự đoán gốc đã khóa lần đầu:</strong> {lockedLabel}
          <div style={{ marginTop: "4px", color: "#161616" }}>
            <em>Lí do ban đầu:</em> “{lockedReason}”
          </div>
        </div>
      )}

      <fieldset style={{ border: "none", padding: 0, margin: "0 0 10px" }}>
        <legend style={{ fontSize: "13.5px", fontWeight: 700, marginBottom: "6px" }}>
          Chọn phương án dự đoán của em:
        </legend>
        {choices.map((ch) => (
          <label
            key={ch.id}
            style={{
              display: "flex",
              alignItems: "flex-start",
              gap: "8px",
              marginBottom: "7px",
              fontSize: "13.5px",
              lineHeight: 1.48,
              cursor: "pointer",
            }}
          >
            <input
              type="radio"
              value={ch.id}
              checked={activeChoice === ch.id}
              onChange={() => setChoiceDraft(ch.id)}
              style={{ marginTop: "3px" }}
            />
            <span>{ch.label}</span>
          </label>
        ))}
      </fieldset>

      <label style={{ display: "block", fontSize: "13.5px", fontWeight: 700, marginBottom: "10px" }}>
        Giải thích ngắn gọn lí do em dự đoán như vậy:
        <textarea
          value={activeReason}
          onChange={(e) => setReasonDraft(e.target.value)}
          rows={2}
          placeholder="Nêu lập luận vật lí ban đầu của em trước khi đối chiếu trên lớp…"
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

      <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "10px" }}>
        <button
          type="button"
          className={`${styles.cdsBtn} ${styles.cdsBtnPrimary} ${styles.cdsBtnSmall}`}
          onClick={() => {
            if (!activeChoice || !activeReason.trim()) {
              setSavedNotice("Vui lòng chọn dự đoán và ghi rõ lí do trước khi khóa.");
              return;
            }
            onSavePrediction(activeChoice, activeReason);
            onAfterLockCheck?.(activeChoice, activeReason);
            setSavedNotice("✓ Đã lưu dự đoán trước giờ học (bản chốt đầu tiên được khóa giữ nguyên).");
          }}
        >
          {lockedLabel ? "Cập nhật ghi chú (giữ nguyên bản gốc đã khóa)" : "Khóa dự đoán ban đầu"}
        </button>
        {savedNotice && (
          <span
            role="status"
            style={{
              fontSize: "13px",
              fontWeight: 600,
              color: savedNotice.startsWith("✓") ? "#198038" : "#b42332",
            }}
          >
            {savedNotice}
          </span>
        )}
      </div>
    </section>
  );
}

export function LockedPredictionReviewBanner({
  choices,
  notebook,
  onJumpToPreClass,
}: {
  readonly choices: readonly PredictionOptionItem[];
  readonly notebook: StudentLessonNotebook;
  readonly onJumpToPreClass: () => void;
}) {
  const lockedId = notebook.initialPredictionChoice ?? notebook.preClassPredictionChoice;
  const lockedReason = notebook.initialPredictionReason ?? notebook.preClassPredictionReason ?? "";
  const lockedLabel = choices.find((c) => c.id === lockedId)?.label;

  return (
    <div
      style={{
        marginBottom: "14px",
        padding: "10px 14px",
        background: lockedLabel ? "#edf5ff" : "#fcf4d6",
        borderLeft: `4px solid ${lockedLabel ? "#0f62fe" : "#8e6a00"}`,
        fontSize: "13.5px",
        lineHeight: 1.5,
        display: "flex",
        flexWrap: "wrap",
        justifyContent: "space-between",
        alignItems: "center",
        gap: "10px",
      }}
    >
      {lockedLabel ? (
        <div>
          <strong>Đối chiếu dự đoán gốc ở Pha 1:</strong> {lockedLabel}{" "}
          {lockedReason ? <span>— Lí do: “{lockedReason}”</span> : null}
        </div>
      ) : (
        <>
          <span>Em chưa khóa dự đoán ở Pha 1. Hãy ghi dự đoán trước để đối chiếu kết quả thực nghiệm!</span>
          <button
            type="button"
            className={`${styles.cdsBtn} ${styles.cdsBtnSmall}`}
            onClick={onJumpToPreClass}
          >
            Mở Pha 1 ghi dự đoán
          </button>
        </>
      )}
    </div>
  );
}
