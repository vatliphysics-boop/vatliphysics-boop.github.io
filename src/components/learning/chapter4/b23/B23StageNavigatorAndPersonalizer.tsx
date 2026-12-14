"use client";

import { useState } from "react";
import {
  ALL_B23_EXERCISE_IDS,
  ALL_B23_SCENARIO_IDS,
  B23_TEACHER_PRESETS,
  encodeB23ConfigParam,
  type B23StageKey,
  type B23TeacherPersonalizationConfig,
  type B23VideoModeChoice,
} from "./b23-teacher-config";

export interface B23StageNavigatorProps {
  readonly activeSectionId: string;
  readonly completedSectionIds: readonly string[];
  readonly onJumpToSection: (sectionId: string) => void;
  readonly config: B23TeacherPersonalizationConfig;
  readonly onUpdateConfig: (patch: Partial<B23TeacherPersonalizationConfig>) => void;
  readonly onApplyPreset: (
    presetId: Exclude<B23TeacherPersonalizationConfig["presetId"], "custom">,
  ) => void;
  readonly stepKey: B23StageKey;
}

const STAGES: readonly {
  readonly num: number;
  readonly title: string;
  readonly time: string;
  readonly sectionIds: readonly string[];
  readonly primaryId: string;
  readonly summary: string;
}[] = [
  {
    num: 1,
    title: "Trước giờ học",
    time: "25–30 phút",
    sectionIds: ["b23-cloud-geiger"],
    primaryId: "b23-cloud-geiger",
    summary: "2 lựa chọn Video nhúng · Alpha/Beta Decay · Ống đếm GM 3D/2D · Quiz 6 câu",
  },
  {
    num: 2,
    title: "Trên lớp · Tiết 1",
    time: "45 phút",
    sectionIds: ["b23-half-life"],
    primaryId: "b23-half-life",
    summary: "Tháp chì 3D/2D · Chạy lặp nhiều lượt (1 hạt vs mẫu lớn) · Đồ thị x = x₀e^(−λt)",
  },
  {
    num: 3,
    title: "Trên lớp · Tiết 2",
    time: "45 phút (2 trạm)",
    sectionIds: ["b23-radiation-types", "b23-safety"],
    primaryId: "b23-radiation-types",
    summary: "Bài tập H = λN · Tách tia 3D/2D · Card sorting · Che chắn 1/r² & Biển báo",
  },
  {
    num: 4,
    title: "Sau giờ học",
    time: "15–20 phút",
    sectionIds: ["b23-carbon14"],
    primaryId: "b23-carbon14",
    summary: "Quiz phân nhánh bù lỗi · Infographic 3D/2D · AMS ¹⁴C · Phản tư & Minh chứng",
  },
];

export function B23StageNavigatorAndPersonalizer({
  activeSectionId,
  completedSectionIds,
  onJumpToSection,
  config,
  onUpdateConfig,
  onApplyPreset,
  stepKey,
}: B23StageNavigatorProps) {
  const [personalizerOpen, setPersonalizerOpen] = useState(false);
  const [showBang3, setShowBang3] = useState(false);
  const [copiedMsg, setCopiedMsg] = useState("");

  const handleCopyShareUrl = async () => {
    if (typeof window === "undefined") return;
    const url = new URL(window.location.href);
    url.searchParams.set("bai", "B23");
    url.searchParams.set("b23cfg", encodeB23ConfigParam(config));
    const shareLink = url.toString();
    try {
      await navigator.clipboard.writeText(shareLink);
      setCopiedMsg("✓ Đã sao chép đường dẫn bài dạy theo lựa chọn học liệu của giáo viên!");
    } catch {
      setCopiedMsg(`Đường dẫn cấu hình: ${shareLink}`);
    }
    window.setTimeout(() => setCopiedMsg(""), 4500);
  };

  const toggleInList = (
    list: readonly string[],
    id: string,
    key: "selectedExerciseIds" | "selectedScenarioIds",
  ) => {
    const exists = list.includes(id);
    const next = exists ? list.filter((x) => x !== id) : [...list, id];
    if (next.length === 0) return; // giữ tối thiểu 1 mục
    onUpdateConfig({ [key]: next });
  };

  const chipStyle = (active: boolean): React.CSSProperties => ({
    display: "inline-flex",
    alignItems: "center",
    gap: "6px",
    padding: "6px 11px",
    borderRadius: "8px",
    border: active ? "1.5px solid #203090" : "1px solid #cbd5e1",
    background: active ? "#eef2ff" : "#ffffff",
    color: active ? "#16226a" : "#475569",
    fontSize: "12.5px",
    fontWeight: active ? 700 : 500,
    cursor: "pointer",
  });

  return (
    <div
      style={{
        background: "#ffffff",
        border: "1px solid #cbd5e1",
        borderTop: "4px solid #203090",
        borderRadius: "10px",
        padding: "14px 16px",
        marginBottom: "16px",
        boxShadow: "0 2px 8px rgba(32,48,144,0.06)",
      }}
    >
      {/* Thanh 4 giai đoạn Bảng 3 */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: "8px",
          marginBottom: "10px",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
          <span
            style={{
              background: "#203090",
              color: "#ffffff",
              fontSize: "11.5px",
              fontWeight: 700,
              padding: "3px 9px",
              borderRadius: "999px",
            }}
          >
            KỊCH BẢN BẢNG 3 · BÀI BÁO
          </span>
          <strong style={{ fontSize: "14px", color: "#0f172a" }}>
            Tiến trình 4 giai đoạn bài “Hiện tượng phóng xạ”
          </strong>
        </div>

        <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
          <button
            type="button"
            onClick={() => {
              onJumpToSection("b23-cloud-geiger");
              window.setTimeout(() => {
                document
                  .getElementById("b23-video-player")
                  ?.scrollIntoView({ behavior: "smooth", block: "center" });
              }, 80);
            }}
            style={{
              padding: "5px 11px",
              borderRadius: "7px",
              border: "1px solid #0284c7",
              background: "#e0f2fe",
              color: "#0369a1",
              fontSize: "12.5px",
              fontWeight: 700,
              cursor: "pointer",
            }}
          >
            🎬 Mở Phim hoạt hình 2D (7′40″) / Video
          </button>
          <button
            type="button"
            onClick={() => setShowBang3((v) => !v)}
            style={{
              padding: "5px 11px",
              borderRadius: "7px",
              border: "1px solid #cbd5e1",
              background: showBang3 ? "#f1f5f9" : "#ffffff",
              color: "#1e293b",
              fontSize: "12.5px",
              fontWeight: 600,
              cursor: "pointer",
            }}
          >
            {showBang3 ? "Ẩn Bảng 3 đối chiếu" : "📋 Xem Bảng 3 của cô"}
          </button>
          <button
            type="button"
            onClick={() => setPersonalizerOpen((v) => !v)}
            aria-expanded={personalizerOpen}
            style={{
              padding: "5px 12px",
              borderRadius: "7px",
              border: "1.5px solid #203090",
              background: personalizerOpen ? "#203090" : "#eef2ff",
              color: personalizerOpen ? "#ffffff" : "#203090",
              fontSize: "12.5px",
              fontWeight: 700,
              cursor: "pointer",
            }}
          >
            🎛️ Giáo viên tự chọn học liệu bước này
          </button>
        </div>
      </div>

      {/* 4 thẻ chuyển nhanh 4 giai đoạn */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))",
          gap: "8px",
        }}
      >
        {STAGES.map((st) => {
          const isCurrent = st.sectionIds.includes(activeSectionId);
          const isDone = st.sectionIds.every((id) => completedSectionIds.includes(id));
          return (
            <button
              key={st.num}
              type="button"
              onClick={() => onJumpToSection(st.primaryId)}
              style={{
                textAlign: "left",
                padding: "9px 11px",
                borderRadius: "8px",
                border: isCurrent ? "2px solid #203090" : "1px solid #dbe2ef",
                background: isCurrent ? "#f0f4ff" : "#f8fafc",
                cursor: "pointer",
              }}
            >
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  fontSize: "11.5px",
                  fontWeight: 700,
                  color: isCurrent ? "#203090" : "#475569",
                }}
              >
                <span>
                  GIAI ĐOẠN {st.num} · {st.time}
                </span>
                {isDone && (
                  <span
                    style={{
                      background: "#16a34a",
                      color: "#fff",
                      borderRadius: "999px",
                      padding: "0 6px",
                      fontSize: "11px",
                    }}
                  >
                    ✓
                  </span>
                )}
              </div>
              <div style={{ fontSize: "13.5px", fontWeight: 700, color: "#0f172a", marginTop: "2px" }}>
                {st.title}
              </div>
              <div style={{ fontSize: "11.5px", color: "#64748b", marginTop: "2px", lineHeight: 1.35 }}>
                {st.summary}
              </div>
            </button>
          );
        })}
      </div>

      {/* Chuyển nhanh giữa 2 trạm của Tiết 2 khi đang ở Tiết 2 */}
      {(activeSectionId === "b23-radiation-types" || activeSectionId === "b23-safety") && (
        <div
          style={{
            display: "flex",
            gap: "8px",
            flexWrap: "wrap",
            marginTop: "10px",
            paddingTop: "10px",
            borderTop: "1px dashed #cbd5e1",
            alignItems: "center",
          }}
        >
          <span style={{ fontSize: "12.5px", fontWeight: 700, color: "#1e293b" }}>
            Hai trạm trong Tiết 2 (45 phút):
          </span>
          <button
            type="button"
            onClick={() => onJumpToSection("b23-radiation-types")}
            style={chipStyle(activeSectionId === "b23-radiation-types")}
          >
            Trạm 2A (25′): Bài tập H = λN, Trường tách tia 3D/2D &amp; Card sorting
          </button>
          <button
            type="button"
            onClick={() => onJumpToSection("b23-safety")}
            style={chipStyle(activeSectionId === "b23-safety")}
          >
            Trạm 2B (20′): Bàn che chắn 3D/2D, Biển báo &amp; Tình huống an toàn
          </button>
        </div>
      )}

      {/* Bảng 3 đối chiếu nguyên văn */}
      {showBang3 && (
        <div
          style={{
            marginTop: "12px",
            padding: "12px",
            background: "#f8fafc",
            border: "1px solid #cbd5e1",
            borderRadius: "8px",
            overflowX: "auto",
          }}
        >
          <p style={{ margin: "0 0 8px", fontSize: "13px", fontWeight: 700, color: "#203090" }}>
            Bảng 3. Kịch bản sử dụng học liệu số cho bài “Hiện tượng phóng xạ” (nguyên văn thiết kế của cô)
          </p>
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "12.5px" }}>
            <thead>
              <tr style={{ background: "#e8edfb", color: "#16226a" }}>
                <th style={{ border: "1px solid #cbd5e1", padding: "6px 8px", textAlign: "left" }}>Giai đoạn</th>
                <th style={{ border: "1px solid #cbd5e1", padding: "6px 8px", textAlign: "left" }}>Mục tiêu</th>
                <th style={{ border: "1px solid #cbd5e1", padding: "6px 8px", textAlign: "left" }}>Học liệu và nhiệm vụ</th>
                <th style={{ border: "1px solid #cbd5e1", padding: "6px 8px", textAlign: "left" }}>Vai trò giáo viên</th>
                <th style={{ border: "1px solid #cbd5e1", padding: "6px 8px", textAlign: "left" }}>Sản phẩm/minh chứng</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td style={{ border: "1px solid #cbd5e1", padding: "6px 8px" }}>Trước giờ học, 25–30 phút</td>
                <td style={{ border: "1px solid #cbd5e1", padding: "6px 8px" }}>Nhận biết tính tự phát, ngẫu nhiên; chuẩn bị λ, H và chu kì bán rã.</td>
                <td style={{ border: "1px solid #cbd5e1", padding: "6px 8px" }}>Video 7–9 phút có câu hỏi nhúng; Alpha Decay/Beta Decay với câu hỏi dự đoán; quiz 6 câu.</td>
                <td style={{ border: "1px solid #cbd5e1", padding: "6px 8px" }}>Theo dõi hoàn thành, tổng hợp lỗi và câu hỏi phổ biến.</td>
                <td style={{ border: "1px solid #cbd5e1", padding: "6px 8px" }}>Phiếu dự đoán, checkpoint, kết quả quiz.</td>
              </tr>
              <tr>
                <td style={{ border: "1px solid #cbd5e1", padding: "6px 8px" }}>Trên lớp, tiết 1</td>
                <td style={{ border: "1px solid #cbd5e1", padding: "6px 8px" }}>Từ dữ liệu rút ra tính ngẫu nhiên và quy luật thống kê; đọc đồ thị phân rã.</td>
                <td style={{ border: "1px solid #cbd5e1", padding: "6px 8px" }}>Nhóm chạy mô phỏng nhiều lần; so sánh một hạt với tập hợp lớn; lập và đọc đồ thị.</td>
                <td style={{ border: "1px solid #cbd5e1", padding: "6px 8px" }}>Gợi hỏi, kiểm tra lập luận, kết nối với x = x₀e^(−λt).</td>
                <td style={{ border: "1px solid #cbd5e1", padding: "6px 8px" }}>Bảng dữ liệu, đồ thị, giải thích nhóm.</td>
              </tr>
              <tr>
                <td style={{ border: "1px solid #cbd5e1", padding: "6px 8px" }}>Trên lớp, tiết 2</td>
                <td style={{ border: "1px solid #cbd5e1", padding: "6px 8px" }}>Vận dụng H = λN, chu kì bán rã; phân biệt alpha, beta, gamma; nhận diện an toàn.</td>
                <td style={{ border: "1px solid #cbd5e1", padding: "6px 8px" }}>Bài tập định lượng; card sorting; tình huống biển báo và nguyên tắc thời gian, khoảng cách, che chắn ở mức phù hợp.</td>
                <td style={{ border: "1px solid #cbd5e1", padding: "6px 8px" }}>Phản hồi sai lầm, chuẩn hóa thuật ngữ và yêu cầu an toàn.</td>
                <td style={{ border: "1px solid #cbd5e1", padding: "6px 8px" }}>Lời giải, bảng so sánh, câu trả lời tình huống.</td>
              </tr>
              <tr>
                <td style={{ border: "1px solid #cbd5e1", padding: "6px 8px" }}>Sau giờ học, 15–20 phút</td>
                <td style={{ border: "1px solid #cbd5e1", padding: "6px 8px" }}>Củng cố, tự đánh giá, mở rộng ứng dụng.</td>
                <td style={{ border: "1px solid #cbd5e1", padding: "6px 8px" }}>Quiz phân nhánh; infographic; phản tư ngắn về điều mô phỏng làm thay đổi cách hiểu.</td>
                <td style={{ border: "1px solid #cbd5e1", padding: "6px 8px" }}>Cung cấp phản hồi và học liệu bù theo lỗi.</td>
                <td style={{ border: "1px solid #cbd5e1", padding: "6px 8px" }}>Điểm quiz, phản tư cá nhân, dữ liệu hoàn thành.</td>
              </tr>
            </tbody>
          </table>
        </div>
      )}

      {/* Bàn cá nhân hóa học liệu ở từng bước cho Giáo viên */}
      {personalizerOpen && (
        <div
          style={{
            marginTop: "12px",
            padding: "14px",
            borderRadius: "10px",
            background: "#f5f7ff",
            border: "1.5px solid #9bb0df",
            display: "flex",
            flexDirection: "column",
            gap: "12px",
          }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: "8px" }}>
            <div>
              <strong style={{ fontSize: "13.5px", color: "#16226a" }}>
                🎛️ Cá nhân hóa học liệu dành cho Giáo viên (tự động lưu &amp; tạo link giao bài riêng)
              </strong>
              <p style={{ margin: "2px 0 0", fontSize: "12.5px", color: "#475569" }}>
                Bấm chọn gói gợi ý hoặc bật/tắt từng học liệu ở ngay bước hiện tại cho phù hợp với thời lượng và thiết bị của lớp.
              </p>
            </div>
            <button
              type="button"
              onClick={handleCopyShareUrl}
              style={{
                padding: "6px 12px",
                borderRadius: "8px",
                border: "none",
                background: "#203090",
                color: "#ffffff",
                fontSize: "12.5px",
                fontWeight: 700,
                cursor: "pointer",
              }}
            >
              🔗 Sao chép link bài dạy theo cấu hình này
            </button>
          </div>

          {copiedMsg && (
            <div
              role="status"
              style={{
                padding: "7px 11px",
                borderRadius: "7px",
                background: "#dcfce7",
                color: "#166534",
                fontSize: "12.5px",
                fontWeight: 600,
              }}
            >
              {copiedMsg}
            </div>
          )}

          {/* 4 gói cấu hình mẫu */}
          <div>
            <div style={{ fontSize: "12px", fontWeight: 700, color: "#334155", marginBottom: "6px" }}>
              Chọn nhanh gói kịch bản mẫu:
            </div>
            <div style={{ display: "flex", flexWrap: "wrap", gap: "6px" }}>
              {(Object.keys(B23_TEACHER_PRESETS) as (keyof typeof B23_TEACHER_PRESETS)[]).map((pid) => {
                const p = B23_TEACHER_PRESETS[pid];
                const active = config.presetId === pid;
                return (
                  <button
                    key={pid}
                    type="button"
                    onClick={() => onApplyPreset(pid)}
                    title={p.desc}
                    style={chipStyle(active)}
                  >
                    {active ? "● " : "○ "}
                    {p.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Tùy chọn chi tiết của đúng bước đang mở */}
          <div style={{ borderTop: "1px solid #cbd5e1", paddingTop: "10px" }}>
            {stepKey === "before" && (
              <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
                <div style={{ fontSize: "12.5px", fontWeight: 700, color: "#16226a" }}>
                  Tùy chọn học liệu Bước 1 – Trước giờ học (25–30 phút):
                </div>
                <div style={{ display: "flex", flexWrap: "wrap", gap: "8px", alignItems: "center" }}>
                  <span style={{ fontSize: "12.5px", fontWeight: 600 }}>Chế độ Video giao cho học sinh:</span>
                  {(
                    [
                      ["both", "Cho phép chọn cả 2 video (Khuyên dùng)"],
                      ["anim2d", "Chỉ dùng Video 1: Phim hoạt hình 2D 8 phút vừa tạo"],
                      ["webmp4", "Chỉ dùng Video 2: Video thuyết minh có sẵn trong web"],
                    ] as readonly [B23VideoModeChoice, string][]
                  ).map(([val, lbl]) => (
                    <button
                      key={val}
                      type="button"
                      onClick={() => onUpdateConfig({ videoChoice: val })}
                      style={chipStyle(config.videoChoice === val)}
                    >
                      {config.videoChoice === val ? "✓ " : ""}
                      {lbl}
                    </button>
                  ))}
                </div>
                <div style={{ display: "flex", flexWrap: "wrap", gap: "8px" }}>
                  {(
                    [
                      ["prePrediction", "Phiếu dự đoán khóa trước giờ (NX6)"],
                      ["preAlphaBeta", "Mô phỏng 2D Alpha/Beta Decay & đo 1 hạt"],
                      ["preGeiger3D", "Trạm 3D PBR + 2D Ống đếm Geiger–Müller"],
                      ["preCheckpoint", "Checkpoint gửi câu hỏi lên lớp"],
                      ["preQuiz6", "Quiz 6 câu chuẩn bị"],
                    ] as const
                  ).map(([k, lbl]) => (
                    <button
                      key={k}
                      type="button"
                      onClick={() => onUpdateConfig({ [k]: !config[k] })}
                      style={chipStyle(config[k])}
                    >
                      {config[k] ? "☑" : "☐"} {lbl}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {stepKey === "period1" && (
              <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
                <div style={{ fontSize: "12.5px", fontWeight: 700, color: "#16226a" }}>
                  Tùy chọn học liệu Bước 2 – Trên lớp, Tiết 1 (45 phút):
                </div>
                <div style={{ display: "flex", flexWrap: "wrap", gap: "8px" }}>
                  <button
                    type="button"
                    onClick={() => onUpdateConfig({ p1HalfLife3D: !config.p1HalfLife3D })}
                    style={chipStyle(config.p1HalfLife3D)}
                  >
                    {config.p1HalfLife3D ? "☑" : "☐"} Trạm 3D PBR + 2D Tháp chì bán rã &amp; Scaler N(t), H(t)
                  </button>
                  <button
                    type="button"
                    onClick={() => onUpdateConfig({ p1MultiRunLab: !config.p1MultiRunLab })}
                    style={chipStyle(config.p1MultiRunLab)}
                  >
                    {config.p1MultiRunLab ? "☑" : "☐"} Bàn chạy lặp nhiều lượt (1 hạt vs 10 hạt vs 1000 hạt) + Đồ thị x = x₀e^(−λt) &amp; Giải thích nhóm
                  </button>
                </div>
              </div>
            )}

            {(stepKey === "period2a" || stepKey === "period2b") && (
              <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
                <div style={{ fontSize: "12.5px", fontWeight: 700, color: "#16226a" }}>
                  Tùy chọn học liệu Bước 3 – Trên lớp, Tiết 2 (45 phút):
                </div>
                <div style={{ display: "flex", flexWrap: "wrap", gap: "8px" }}>
                  {(
                    [
                      ["p2QuantExercises", "Bộ bài tập định lượng H = λN (có gợi ý 3 bước)"],
                      ["p2RadiationField3D", "Trạm 3D PBR + 2D Trường Điện – Từ tách tia α, β, γ"],
                      ["p2CardSorting", "Trò chơi Card Sorting 14 thẻ α – β – γ & Bảng so sánh"],
                      ["p2Shielding3D", "Trạm 3D PBR + 2D Bàn che chắn Giấy/Nhôm/Chì & 1/r²"],
                      ["p2SafetyScenarios", "Nhận diện biển báo ISO 361 & Tình huống an toàn"],
                    ] as const
                  ).map(([k, lbl]) => (
                    <button
                      key={k}
                      type="button"
                      onClick={() => onUpdateConfig({ [k]: !config[k] })}
                      style={chipStyle(config[k])}
                    >
                      {config[k] ? "☑" : "☐"} {lbl}
                    </button>
                  ))}
                </div>
                {config.p2QuantExercises && (
                  <div style={{ display: "flex", flexWrap: "wrap", gap: "6px", alignItems: "center" }}>
                    <span style={{ fontSize: "12px", fontWeight: 600 }}>Chọn bài tập định lượng giao lớp:</span>
                    {ALL_B23_EXERCISE_IDS.map((id, i) => (
                      <button
                        key={id}
                        type="button"
                        onClick={() => toggleInList(config.selectedExerciseIds, id, "selectedExerciseIds")}
                        style={chipStyle(config.selectedExerciseIds.includes(id))}
                      >
                        {config.selectedExerciseIds.includes(id) ? "☑" : "☐"} Bài {i + 1}
                      </button>
                    ))}
                  </div>
                )}
                {config.p2SafetyScenarios && (
                  <div style={{ display: "flex", flexWrap: "wrap", gap: "6px", alignItems: "center" }}>
                    <span style={{ fontSize: "12px", fontWeight: 600 }}>Chọn tình huống an toàn giao lớp:</span>
                    {ALL_B23_SCENARIO_IDS.map((id, i) => (
                      <button
                        key={id}
                        type="button"
                        onClick={() => toggleInList(config.selectedScenarioIds, id, "selectedScenarioIds")}
                        style={chipStyle(config.selectedScenarioIds.includes(id))}
                      >
                        {config.selectedScenarioIds.includes(id) ? "☑" : "☐"} Tình huống {i + 1}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}

            {stepKey === "after" && (
              <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
                <div style={{ fontSize: "12.5px", fontWeight: 700, color: "#16226a" }}>
                  Tùy chọn học liệu Bước 4 – Sau giờ học (15–20 phút):
                </div>
                <div style={{ display: "flex", flexWrap: "wrap", gap: "8px" }}>
                  {(
                    [
                      ["afterBranchingQuiz", "Quiz phân nhánh định tuyến học liệu bù theo lỗi"],
                      ["afterWebInfographic3D", "Infographic trực quan 3D/2D có sẵn của Web (Mục I & II)"],
                      ["afterSummaryPoster", "Infographic tổng hợp 1 trang A4 (in / lưu PDF)"],
                      ["afterAmsCarbon14_3D", "Mở rộng: Trạm 3D PBR + 2D Hệ AMS Định tuổi ¹⁴C"],
                      ["afterReflectionExport", "Phiếu phản tư cá nhân & Xuất tệp minh chứng hoàn thành"],
                    ] as const
                  ).map(([k, lbl]) => (
                    <button
                      key={k}
                      type="button"
                      onClick={() => onUpdateConfig({ [k]: !config[k] })}
                      style={chipStyle(config[k])}
                    >
                      {config[k] ? "☑" : "☐"} {lbl}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
