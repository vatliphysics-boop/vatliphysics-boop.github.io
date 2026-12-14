"use client";

import { useState } from "react";
import { B23_SECTION_INFOGRAPHICS } from "@/data/infographic-reels-all";
import { InfographicReelPoster } from "@/components/learning/InfographicReels";
import type { StudentLessonNotebook } from "@/lib/chapter4-lessons";

/* ============================================================================
   1. SAU GIỜ HỌC · QUIZ PHÂN NHÁNH ĐỊNH TUYẾN HỌC LIỆU BÙ THEO LỖI
   ============================================================================ */

type BranchNode =
  | {
      readonly kind: "q";
      readonly label: string;
      readonly prompt: string;
      readonly opts: readonly string[];
      readonly ans: number;
      readonly rightNext: string;
      readonly wrongNext: string;
    }
  | {
      readonly kind: "rem";
      readonly title: string;
      readonly body: string;
      readonly next: string;
    };

const BRANCH_NODES: Readonly<Record<string, BranchNode>> = {
  q1: {
    kind: "q",
    label: "Q1 · Đã phân rã vs Còn lại",
    prompt:
      "Một đồng vị phóng xạ có chu kì bán rã T = 2 giờ. Sau 6 giờ, PHẦN SỐ HẠT NHÂN ĐÃ PHÂN RÃ so với số hạt ban đầu là:",
    opts: ["1/8", "7/8", "1/3", "3/4"],
    ans: 1,
    rightNext: "q2",
    wrongNext: "r1",
  },
  r1: {
    kind: "rem",
    title: "Học liệu bù 1 · Phân biệt phần CÒN LẠI và phần ĐÃ PHÂN RÃ",
    body: "Sau t = 6 giờ = 3T, phần hạt nhân mẹ CÒN LẠI là N/N₀ = 2^(−3) = 1/8. Do đó phần hạt nhân ĐÃ PHÂN RÃ là ΔN/N₀ = 1 − 1/8 = 7/8. Luôn kiểm tra kỹ đề bài hỏi N hay ΔN!",
    next: "q1b",
  },
  q1b: {
    kind: "q",
    label: "Q1 bù",
    prompt: "Câu hỏi bù 1: Sau thời gian t = 2T, phần số hạt nhân mẹ ĐÃ PHÂN RÃ so với ban đầu là:",
    opts: ["1/4", "1/2", "3/4", "1"],
    ans: 2,
    rightNext: "q2",
    wrongNext: "q2",
  },
  q2: {
    kind: "q",
    label: "Q2 · H = λN",
    prompt:
      "Hai mẫu X và Y đang có cùng số hạt nhân chưa phân rã N. Biết T_X = 1 ngày, T_Y = 10 ngày. Hệ thức đúng về độ phóng xạ tại thời điểm đó là:",
    opts: ["H_X = H_Y", "H_X = 10 H_Y", "H_Y = 10 H_X", "H_X = 2 H_Y"],
    ans: 1,
    rightNext: "q3",
    wrongNext: "r2",
  },
  r2: {
    kind: "rem",
    title: "Học liệu bù 2 · Liên hệ H = λN và λ = ln 2 / T",
    body: "Hằng số phóng xạ λ tỉ lệ nghịch với chu kì bán rã T. Vì T_X nhỏ hơn T_Y 10 lần nên λ_X lớn gấp 10 lần λ_Y. Với cùng số hạt N, H = λN ⇒ H_X = 10 H_Y.",
    next: "q2b",
  },
  q2b: {
    kind: "q",
    label: "Q2 bù",
    prompt: "Câu hỏi bù 2: Đồng vị có chu kì bán rã T càng lớn thì hằng số phóng xạ λ của nó:",
    opts: ["càng lớn", "càng nhỏ", "không đổi", "bằng 0"],
    ans: 1,
    rightNext: "q3",
    wrongNext: "q3",
  },
  q3: {
    kind: "q",
    label: "Q3 · Đâm xuyên tương đối",
    prompt:
      "Khi so sánh khả năng đâm xuyên tương đối ở mức chương trình phổ thông, vật liệu nào dưới đây đã đủ để chặn chùm tia β⁻?",
    opts: [
      "Một tờ giấy mỏng",
      "Tấm nhôm dày vài milimét",
      "Không cần vật chắn vì β⁻ dừng sau 1 mm không khí",
      "Chỉ tường chì dày hàng mét mới chặn được",
    ],
    ans: 1,
    rightNext: "q4",
    wrongNext: "r3",
  },
  r3: {
    kind: "rem",
    title: "Học liệu bù 3 · Thứ tự đâm xuyên α < β < γ",
    body: "Tia α bị tờ giấy chặn; tia β đi vài mét trong không khí và bị tấm nhôm vài mm chặn; tia γ xuyên mạnh nhất nên cần chì dày hoặc bê tông dày để làm suy yếu.",
    next: "q3b",
  },
  q3b: {
    kind: "q",
    label: "Q3 bù",
    prompt: "Câu hỏi bù 3: Bức xạ nào bị chặn lại ngay bởi một tờ giấy?",
    opts: ["Tia α", "Tia β⁻", "Tia γ", "Cả ba loại tia"],
    ans: 0,
    rightNext: "q4",
    wrongNext: "q4",
  },
  q4: {
    kind: "q",
    label: "Q4 · Ngẫu nhiên vs Thống kê",
    prompt:
      "Một nhóm chạy mô phỏng với N₀ = 10 hạt; sau 1 chu kì T còn lại 7 hạt. Kết luận nào dưới đây có căn cứ khoa học đúng?",
    opts: [
      "Chu kì bán rã T của đồng vị đã tăng lên trong lượt đó",
      "Với mẫu rất nhỏ, số hạt còn lại dao động ngẫu nhiên quanh kỳ vọng 5; cần lặp nhiều lượt hoặc khảo sát mẫu lớn",
      "Định luật phóng xạ bị sai",
      "Lượt tiếp theo chắc chắn phải còn đúng 3 hạt để bù lại",
    ],
    ans: 1,
    rightNext: "q5",
    wrongNext: "r4",
  },
  r4: {
    kind: "rem",
    title: "Học liệu bù 4 · Dao động ngẫu nhiên ở mẫu nhỏ và quy luật ở mẫu lớn",
    body: "Mỗi hạt phân rã độc lập với xác suất 1/2 trong 1T (không có “trí nhớ” để bù cho lượt trước). Khi N₀ rất lớn (1 000 hạt, 10²⁰ hạt), tỉ lệ N(T)/N₀ mới hội tụ sát 0,5.",
    next: "q4b",
  },
  q4b: {
    kind: "q",
    label: "Q4 bù",
    prompt: "Câu hỏi bù 4: Cách nào giúp kiểm chứng quy luật bán rã đáng tin cậy nhất trên mô phỏng?",
    opts: [
      "Chỉ chạy 1 lượt với 10 hạt",
      "Chạy lặp nhiều lượt hoặc tăng cỡ mẫu lên thật lớn rồi đối chiếu tỉ lệ trung bình",
      "Chỉ theo dõi 1 hạt duy nhất",
      " Xoá bỏ các lượt lệch khỏi N₀/2",
    ],
    ans: 1,
    rightNext: "q5",
    wrongNext: "q5",
  },
  q5: {
    kind: "q",
    label: "Q5 · Thử thách vận dụng",
    prompt:
      "Thử thách: Độ phóng xạ của một mẫu giảm từ 800 Bq xuống 100 Bq sau 24 giờ. Chu kì bán rã T của mẫu là:",
    opts: ["3 giờ", "8 giờ", "12 giờ", "6 giờ"],
    ans: 1,
    rightNext: "end",
    wrongNext: "r5",
  },
  r5: {
    kind: "rem",
    title: "Gợi ý giải câu thử thách Q5",
    body: "Tỉ số H / H₀ = 100 / 800 = 1/8 = 2^(−3) ⇒ Thời gian đã trôi qua 3 chu kì bán rã: 3T = 24 giờ ⇒ T = 8 giờ.",
    next: "end",
  },
};

export interface BranchStepTrail {
  readonly label: string;
  readonly ok?: boolean;
  readonly isRemedial?: boolean;
}

export function B23BranchingQuizWidget({
  savedTrail,
  onFinishBranchQuiz,
}: {
  readonly savedTrail?: readonly BranchStepTrail[];
  readonly onFinishBranchQuiz: (mainCorrect: number, trail: readonly BranchStepTrail[]) => void;
}) {
  const [nodeId, setNodeId] = useState<string>(savedTrail && savedTrail.length > 0 ? "end" : "q1");
  const [trail, setTrail] = useState<readonly BranchStepTrail[]>(savedTrail ?? []);
  const [picked, setPicked] = useState<number | null>(null);
  const [lockedFeedback, setLockedFeedback] = useState<{ ok: boolean; nextId: string } | null>(null);

  const mainScore = trail.filter((t) => !t.isRemedial && /^Q\d ·/.test(t.label) && t.ok).length;
  const remCount = trail.filter((t) => t.isRemedial).length;

  const current = nodeId === "end" ? null : BRANCH_NODES[nodeId];

  return (
    <section
      style={{
        background: "#ffffff",
        border: "1px solid #cbd5e1",
        borderRadius: "10px",
        padding: "16px",
        display: "flex",
        flexDirection: "column",
        gap: "12px",
      }}
    >
      <div>
        <div style={{ fontSize: "11.5px", fontWeight: 700, color: "#203090" }}>
          SAU GIỜ HỌC (BẢNG 3): QUIZ PHÂN NHÁNH ĐỊNH TUYẾN HỌC LIỆU BÙ THEO LỖI
        </div>
        <h3 style={{ margin: "2px 0 4px", fontSize: "16px", color: "#0f172a" }}>
          Tự đánh giá &amp; nhận học liệu bù tự động ngay tại khái niệm còn nhầm
        </h3>
      </div>

      {/* Lộ trình các nút đã đi qua */}
      {trail.length > 0 && (
        <div style={{ display: "flex", flexWrap: "wrap", gap: "6px", alignItems: "center" }}>
          <span style={{ fontSize: "12px", fontWeight: 700, color: "#475569" }}>Lộ trình của em:</span>
          {trail.map((st, idx) => (
            <span
              key={`${idx}-${st.label}`}
              style={{
                padding: "3px 9px",
                borderRadius: "999px",
                fontSize: "11.5px",
                fontWeight: 600,
                background: st.isRemedial ? "#fef3c7" : st.ok ? "#dcfce7" : "#fee2e2",
                color: st.isRemedial ? "#92400e" : st.ok ? "#166534" : "#991b1b",
              }}
            >
              {st.isRemedial ? `📘 ${st.label}` : `${st.label} ${st.ok ? "✓" : "✗"}`}
            </span>
          ))}
        </div>
      )}

      {nodeId === "end" ? (
        <div
          style={{
            padding: "14px",
            borderRadius: "8px",
            background: "#f0fdf4",
            border: "1px solid #86efac",
            fontSize: "13.5px",
          }}
        >
          <strong>✓ Đã hoàn thành Quiz phân nhánh!</strong> Số câu chính đúng ngay lần đầu:{" "}
          <strong>{mainScore}/5</strong> · Số trạm học liệu bù đã đi qua: <strong>{remCount}</strong>.
          <div style={{ marginTop: "10px" }}>
            <button
              type="button"
              onClick={() => {
                setTrail([]);
                setNodeId("q1");
                setPicked(null);
                setLockedFeedback(null);
              }}
              style={{
                padding: "6px 12px",
                borderRadius: "7px",
                border: "1px solid #203090",
                background: "#ffffff",
                color: "#203090",
                fontWeight: 700,
                fontSize: "12.5px",
                cursor: "pointer",
              }}
            >
              Làm lại Quiz phân nhánh
            </button>
          </div>
        </div>
      ) : current?.kind === "rem" ? (
        <div
          style={{
            padding: "14px",
            borderRadius: "8px",
            background: "#fffbeb",
            border: "1.5px solid #f59e0b",
          }}
        >
          <div style={{ fontSize: "14px", fontWeight: 700, color: "#92400e", marginBottom: "6px" }}>
            📘 {current.title}
          </div>
          <p style={{ margin: "0 0 10px", fontSize: "13.5px", lineHeight: 1.55, color: "#1e293b" }}>
            {current.body}
          </p>
          <button
            type="button"
            onClick={() => {
              const nextTrail = [...trail, { label: current.title.split("·")[0].trim(), isRemedial: true }];
              setTrail(nextTrail);
              if (current.next === "end") {
                const sc = nextTrail.filter((t) => !t.isRemedial && /^Q\d ·/.test(t.label) && t.ok).length;
                onFinishBranchQuiz(sc, nextTrail);
              }
              setNodeId(current.next);
            }}
            style={{
              padding: "7px 14px",
              borderRadius: "7px",
              border: "none",
              background: "#d97706",
              color: "#ffffff",
              fontWeight: 700,
              fontSize: "13px",
              cursor: "pointer",
            }}
          >
            Đã hiểu học liệu bù → Tiếp tục
          </button>
        </div>
      ) : current?.kind === "q" ? (
        <div>
          <div style={{ fontSize: "14px", fontWeight: 700, marginBottom: "8px" }}>{current.prompt}</div>
          <div style={{ display: "grid", gap: "6px" }}>
            {current.opts.map((opt, idx) => (
              <label
                key={opt}
                style={{
                  display: "flex",
                  gap: "8px",
                  alignItems: "flex-start",
                  padding: "8px 11px",
                  borderRadius: "8px",
                  border: "1px solid #cbd5e1",
                  background: !lockedFeedback
                    ? picked === idx
                      ? "#eef2ff"
                      : "#ffffff"
                    : idx === current.ans
                    ? "#dcfce7"
                    : picked === idx
                    ? "#fee2e2"
                    : "#ffffff",
                  fontSize: "13px",
                  cursor: lockedFeedback ? "default" : "pointer",
                }}
              >
                <input
                  type="radio"
                  name={`b23-bq-${nodeId}`}
                  disabled={Boolean(lockedFeedback)}
                  checked={picked === idx}
                  onChange={() => setPicked(idx)}
                  style={{ marginTop: "3px" }}
                />
                <span>{opt}</span>
              </label>
            ))}
          </div>

          <div style={{ marginTop: "10px" }}>
            {!lockedFeedback ? (
              <button
                type="button"
                disabled={picked === null}
                onClick={() => {
                  if (picked === null) return;
                  const ok = picked === current.ans;
                  const nextId = ok ? current.rightNext : current.wrongNext;
                  const nextTrail = [...trail, { label: current.label, ok }];
                  setTrail(nextTrail);
                  setLockedFeedback({ ok, nextId });
                  if (nextId === "end") {
                    const sc = nextTrail.filter((t) => !t.isRemedial && /^Q\d ·/.test(t.label) && t.ok).length;
                    onFinishBranchQuiz(sc, nextTrail);
                  }
                }}
                style={{
                  padding: "7px 15px",
                  borderRadius: "7px",
                  border: "none",
                  background: picked === null ? "#94a3b8" : "#203090",
                  color: "#ffffff",
                  fontWeight: 700,
                  fontSize: "13px",
                  cursor: picked === null ? "not-allowed" : "pointer",
                }}
              >
                Chốt câu trả lời
              </button>
            ) : (
              <div style={{ display: "flex", gap: "10px", alignItems: "center", flexWrap: "wrap" }}>
                <span
                  style={{
                    fontSize: "13px",
                    fontWeight: 700,
                    color: lockedFeedback.ok ? "#15803d" : "#b91c1c",
                  }}
                >
                  {lockedFeedback.ok
                    ? "✓ Chính xác! Chuyển sang câu kế tiếp."
                    : "✗ Chưa đúng — hệ thống chuyển sang thẻ Học liệu bù tương ứng."}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    const target = lockedFeedback.nextId;
                    setPicked(null);
                    setLockedFeedback(null);
                    setNodeId(target);
                  }}
                  style={{
                    padding: "7px 14px",
                    borderRadius: "7px",
                    border: "none",
                    background: "#203090",
                    color: "#ffffff",
                    fontWeight: 700,
                    fontSize: "13px",
                    cursor: "pointer",
                  }}
                >
                  Tiếp tục →
                </button>
              </div>
            )}
          </div>
        </div>
      ) : null}
    </section>
  );
}

/* ============================================================================
   2. SAU GIỜ HỌC · INFOGRAPHIC 3D/2D CÓ SẴN CỦA WEB + POSTER 1 TRANG TÓM TẮT
   ============================================================================ */

export function B23InfographicSection({
  showWeb3DReels,
  showSummaryPoster,
}: {
  readonly showWeb3DReels: boolean;
  readonly showSummaryPoster: boolean;
}) {
  const [activeReelIdx, setActiveReelIdx] = useState(0);

  if (!showWeb3DReels && !showSummaryPoster) return null;

  return (
    <section
      style={{
        background: "#ffffff",
        border: "1px solid #cbd5e1",
        borderRadius: "10px",
        padding: "16px",
        display: "flex",
        flexDirection: "column",
        gap: "14px",
      }}
    >
      <div>
        <div style={{ fontSize: "11.5px", fontWeight: 700, color: "#203090" }}>
          SAU GIỜ HỌC (BẢNG 3): INFOGRAPHIC CỦNG CỐ TRỰC QUAN 3D &amp; SƠ ĐỒ TÓM TẮT
        </div>
        <h3 style={{ margin: "2px 0 4px", fontSize: "16px", color: "#0f172a" }}>
          Infographic tương tác Bài 23 (tích hợp mô phỏng 3D ngay trên thẻ kiến thức)
        </h3>
      </div>

      {showWeb3DReels && B23_SECTION_INFOGRAPHICS.length > 0 && (
        <div>
          <div style={{ display: "flex", gap: "8px", flexWrap: "wrap", marginBottom: "10px" }}>
            {B23_SECTION_INFOGRAPHICS.map((reel, idx) => (
              <button
                key={reel.id}
                type="button"
                onClick={() => setActiveReelIdx(idx)}
                style={{
                  padding: "7px 13px",
                  borderRadius: "8px",
                  border: activeReelIdx === idx ? "2px solid #203090" : "1px solid #cbd5e1",
                  background: activeReelIdx === idx ? "#203090" : "#f8fafc",
                  color: activeReelIdx === idx ? "#ffffff" : "#1e293b",
                  fontSize: "12.5px",
                  fontWeight: 700,
                  cursor: "pointer",
                }}
              >
                🖼️ {reel.sectionCode}: {reel.posterTitle}
              </button>
            ))}
          </div>
          <InfographicReelPoster
            reel={B23_SECTION_INFOGRAPHICS[activeReelIdx] ?? B23_SECTION_INFOGRAPHICS[0]}
          />
        </div>
      )}

      {showSummaryPoster && (
        <div
          style={{
            border: "1.5px solid #9bb0df",
            borderRadius: "12px",
            overflow: "hidden",
            background: "#f8fafc",
          }}
        >
          <div
            style={{
              background: "linear-gradient(120deg, #203090, #2f8fc0)",
              color: "#ffffff",
              padding: "12px 16px",
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              flexWrap: "wrap",
              gap: "8px",
            }}
          >
            <div>
              <strong style={{ fontSize: "15px" }}>
                Tờ tóm tắt 1 trang: Hiện tượng phóng xạ (Vật lí 12 · Bài 23)
              </strong>
              <div style={{ fontSize: "12px", opacity: 0.92 }}>
                Tự phát · Ngẫu nhiên ở từng hạt · Quy luật hàm mũ x = x₀e^(−λt) ở tập hợp lớn · An toàn bức xạ
              </div>
            </div>
            <button
              type="button"
              onClick={() => window.print()}
              style={{
                padding: "5px 11px",
                borderRadius: "6px",
                border: "1px solid rgba(255,255,255,0.6)",
                background: "rgba(255,255,255,0.16)",
                color: "#fff",
                fontWeight: 700,
                fontSize: "12px",
                cursor: "pointer",
              }}
            >
              🖨️ In / Lưu PDF trang này
            </button>
          </div>
          <div
            style={{
              padding: "14px 16px",
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))",
              gap: "10px",
              fontSize: "12.5px",
            }}
          >
            <div style={{ background: "#fff", padding: "10px", borderRadius: "8px", border: "1px solid #dbe2ef" }}>
              <strong style={{ color: "#203090" }}>1. Bản chất:</strong> Tự phát, ngẫu nhiên, không phụ thuộc nhiệt độ, áp suất, liên kết hoá học.
            </div>
            <div style={{ background: "#fff", padding: "10px", borderRadius: "8px", border: "1px solid #dbe2ef" }}>
              <strong style={{ color: "#203090" }}>2. Định luật &amp; Độ phóng xạ:</strong>{" "}
              <code>x = x₀e^(−λt) = x₀·2^(−t/T)</code>; <code>λ = ln 2 / T</code>; <code>H = λN</code> (1 Bq = 1 phân rã/s).
            </div>
            <div style={{ background: "#fff", padding: "10px", borderRadius: "8px", border: "1px solid #dbe2ef" }}>
              <strong style={{ color: "#203090" }}>3. Ba tia phóng xạ:</strong> α (⁴₂He, giấy chặn) · β⁻/β⁺ (e⁻/e⁺, nhôm vài mm chặn) · γ (photon, chì dày/bê tông làm yếu).
            </div>
            <div style={{ background: "#fff", padding: "10px", borderRadius: "8px", border: "1px solid #dbe2ef" }}>
              <strong style={{ color: "#203090" }}>4. An toàn &amp; Ứng dụng:</strong> Biển cánh quạt ba lá ISO 361; Thời gian – Khoảng cách – Che chắn; Y học (⁹⁹ᵐTc, ¹³¹I, ⁶⁰Co), khảo cổ (¹⁴C).
            </div>
          </div>
        </div>
      )}
    </section>
  );
}

/* ============================================================================
   3. SAU GIỜ HỌC · PHẢN TƯ CÁ NHÂN & XUẤT HỒ SƠ MINH CHỨNG 4 GIAI ĐOẠN
   ============================================================================ */

export function B23ReflectionAndExportWidget({
  notebook,
  initialPredictionLabel,
  onSaveReflection,
}: {
  readonly notebook: StudentLessonNotebook;
  readonly initialPredictionLabel: string;
  readonly onSaveReflection: (evidenceChanged: string, errorFixed: string) => void;
}) {
  const pre = notebook.preClassWork ?? {};
  const [evidenceText, setEvidenceText] = useState(
    String(pre.b23FinalReflectionEvidence ?? notebook.afterClassWork?.b23ReflectionNote ?? ""),
  );
  const [errorFixed, setErrorFixed] = useState(String(pre.b23FinalErrorFixed ?? ""));
  const [savedMsg, setSavedMsg] = useState("");

  const buildSummaryText = () => {
    const lines = [
      "HỒ SƠ MINH CHỨNG HỌC TẬP 4 GIAI ĐOẠN – BÀI 23: HIỆN TƯỢNG PHÓNG XẠ",
      `Thời điểm xuất: ${new Date().toLocaleString("vi-VN")}`,
      "",
      "1. TRƯỚC GIỜ HỌC (25–30 phút):",
      `   - Dự đoán khóa lần đầu: ${initialPredictionLabel || "(chưa khóa)"}`,
      `   - Lí do ban đầu: ${notebook.initialPredictionReason ?? "(chưa ghi)"}`,
      `   - Điểm Quiz 6 câu lần đầu: ${pre.b23Quiz6FirstScore !== undefined ? `${String(pre.b23Quiz6FirstScore)}/6` : "chưa nộp"}`,
      `   - Checkpoint điều đã hiểu: ${String(pre.b23CheckpointUnderstood ?? "–")}`,
      `   - Câu hỏi gửi giáo viên: ${String(pre.b23CheckpointQuestion ?? "–")}`,
      "",
      "2. TRÊN LỚP – TIẾT 1 (45 phút):",
      `   - Số lượt chạy bảng thống kê nhóm: ${Array.isArray(pre.b23Period1Trials) ? pre.b23Period1Trials.length : 0} lượt`,
      `   - Giải thích nhóm (1 hạt vs tập hợp lớn & x = x₀e^(−λt)): ${String(pre.b23Period1Explain ?? "–")}`,
      "",
      "3. TRÊN LỚP – TIẾT 2 (45 phút):",
      `   - Số bài tập định lượng H = λN giải đúng: ${pre.b23SolvedExercises && typeof pre.b23SolvedExercises === "object" ? Object.keys(pre.b23SolvedExercises as Record<string, boolean>).length : 0} bài`,
      `   - Card sorting α – β – γ: ${pre.b23CardSortScore !== undefined ? `${String(pre.b23CardSortScore)}/14 thẻ` : "chưa kiểm tra"}`,
      `   - Tình huống an toàn bức xạ: ${pre.b23SafetyScore !== undefined ? `${String(pre.b23SafetyScore)} câu đúng` : "chưa kiểm tra"}`,
      "",
      "4. SAU GIỜ HỌC (15–20 phút):",
      `   - Quiz phân nhánh: ${pre.b23BranchMainScore !== undefined ? `${String(pre.b23BranchMainScore)}/5 câu chính đúng ngay` : "chưa hoàn thành"}`,
      `   - Phản tư (bằng chứng từ mô phỏng làm thay đổi/củng cố cách hiểu): ${evidenceText || "–"}`,
      `   - Lỗi nhận thức đã tự sửa: ${errorFixed || "–"}`,
      `   - Các mục đã đánh dấu hoàn thành trên web: ${notebook.completedSectionIds.join(", ") || "chưa có"}`,
    ];
    return lines.join("\n");
  };

  const handleDownloadHtmlReport = () => {
    const txt = buildSummaryText()
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;");
    const html = `<!doctype html><html lang="vi"><head><meta charset="utf-8"><title>Minh chứng B23</title><style>body{font:14px/1.6 system-ui,sans-serif;max-width:860px;margin:24px auto;padding:0 16px}pre{white-space:pre-wrap;background:#f8fafc;border:1px solid #cbd5e1;padding:14px;border-radius:8px}</style></head><body><h1 style="color:#203090;font-size:19px">Minh chứng học tập Bài 23 – Hiện tượng phóng xạ</h1><pre>${txt}</pre></body></html>`;
    const blob = new Blob([html], { type: "text/html;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "Minh_Chung_B23_Hien_Tuong_Phong_Xa.html";
    a.click();
  };

  const handleCopyReport = async () => {
    try {
      await navigator.clipboard.writeText(buildSummaryText());
      setSavedMsg("✓ Đã sao chép toàn bộ minh chứng — có thể dán gửi cô qua Zalo!");
    } catch {
      setSavedMsg("Hãy dùng nút Tải tệp minh chứng (.html) để gửi cô.");
    }
  };

  return (
    <section
      style={{
        background: "#ffffff",
        border: "1px solid #cbd5e1",
        borderTop: "4px solid #16a34a",
        borderRadius: "10px",
        padding: "16px",
        display: "flex",
        flexDirection: "column",
        gap: "12px",
      }}
    >
      <div>
        <div style={{ fontSize: "11.5px", fontWeight: 700, color: "#15803d" }}>
          SAU GIỜ HỌC (BẢNG 3): PHẢN TƯ CÁ NHÂN &amp; XUẤT MINH CHỨNG HOÀN THÀNH 4 GIAI ĐOẠN
        </div>
        <h3 style={{ margin: "2px 0 4px", fontSize: "16px", color: "#0f172a" }}>
          Bằng chứng nào từ mô phỏng đã làm thay đổi hoặc củng cố cách hiểu của em?
        </h3>
      </div>

      <div
        style={{
          padding: "10px 12px",
          borderRadius: "8px",
          background: "#f8fafc",
          border: "1px solid #e2e8f0",
          fontSize: "12.5px",
        }}
      >
        <strong>Dự đoán khóa ban đầu của em ở Giai đoạn 1:</strong>{" "}
        {initialPredictionLabel || "(Em chưa khóa dự đoán ở mục Trước giờ học)"}
        {notebook.initialPredictionReason ? ` — Lí do lúc đầu: “${notebook.initialPredictionReason}”` : ""}
      </div>

      <label style={{ fontSize: "13px", fontWeight: 700 }}>
        1. Nêu cụ thể một bằng chứng/số liệu từ các mô phỏng 3D/2D (ống đếm GM, tháp chì bán rã, chạy lặp 10 hạt vs 1 000 hạt, bàn che chắn…) đã làm thay đổi hoặc củng cố cách hiểu của em:
        <textarea
          rows={3}
          value={evidenceText}
          onChange={(e) => setEvidenceText(e.target.value)}
          placeholder="Ví dụ: Khi đo ống đếm GM có khoảng 5s ra 0 xung và chạy N₀ = 10 có lượt còn 7 hạt, nhưng với N₀ = 1 000 tỉ lệ còn lại sát 0,50 giúp em hiểu rõ quy luật thống kê…"
          style={{
            display: "block",
            width: "100%",
            marginTop: "4px",
            padding: "8px 10px",
            borderRadius: "6px",
            border: "1px solid #94a3b8",
            fontSize: "13px",
          }}
        />
      </label>

      <label style={{ fontSize: "13px", fontWeight: 700 }}>
        2. Một nhầm lẫn em đã tự phát hiện và sửa được sau bài học:
        <input
          type="text"
          value={errorFixed}
          onChange={(e) => setErrorFixed(e.target.value)}
          placeholder="Ví dụ: Không còn nhầm “75% đã phân rã” với “còn lại 75%”, và nhớ đổi T sang giây khi tính H (Bq)…"
          style={{
            display: "block",
            width: "100%",
            marginTop: "4px",
            padding: "7px 10px",
            borderRadius: "6px",
            border: "1px solid #94a3b8",
            fontSize: "13px",
          }}
        />
      </label>

      <div style={{ display: "flex", gap: "8px", flexWrap: "wrap", alignItems: "center" }}>
        <button
          type="button"
          onClick={() => {
            onSaveReflection(evidenceText.trim(), errorFixed.trim());
            setSavedMsg("✓ Đã lưu phản tư cá nhân vào hồ sơ học tập trên trình duyệt!");
          }}
          style={{
            padding: "7px 15px",
            borderRadius: "7px",
            border: "none",
            background: "#15803d",
            color: "#ffffff",
            fontWeight: 700,
            fontSize: "13px",
            cursor: "pointer",
          }}
        >
          Lưu phản tư cá nhân
        </button>
        <button
          type="button"
          onClick={handleDownloadHtmlReport}
          style={{
            padding: "7px 14px",
            borderRadius: "7px",
            border: "1px solid #203090",
            background: "#eef2ff",
            color: "#203090",
            fontWeight: 700,
            fontSize: "13px",
            cursor: "pointer",
          }}
        >
          ⬇ Tải tệp minh chứng 4 giai đoạn (.html)
        </button>
        <button
          type="button"
          onClick={handleCopyReport}
          style={{
            padding: "7px 13px",
            borderRadius: "7px",
            border: "1px solid #cbd5e1",
            background: "#ffffff",
            fontSize: "12.5px",
            fontWeight: 600,
            cursor: "pointer",
          }}
        >
          📋 Sao chép minh chứng gửi Zalo
        </button>
      </div>

      {savedMsg && (
        <div style={{ fontSize: "12.5px", fontWeight: 700, color: "#15803d" }}>{savedMsg}</div>
      )}
    </section>
  );
}
