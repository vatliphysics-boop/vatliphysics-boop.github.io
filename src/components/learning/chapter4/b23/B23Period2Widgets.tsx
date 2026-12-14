"use client";

import { useState } from "react";

/* ============================================================================
   1. TIẾT 2 · BÀI TẬP ĐỊNH LƯỢNG H = λN & CHU KÌ BÁN RÃ (CÓ GỢI Ý 3 BƯỚC)
   ============================================================================ */

export interface QuantExerciseSpec {
  readonly id: string;
  readonly title: string;
  readonly prompt: string;
  readonly unit: string;
  readonly answer: number;
  readonly trapVal?: number;
  readonly trapMsg?: string;
  readonly hints: readonly [string, string, string];
}

const DAY_SEC = 86400;
const HOUR_SEC = 3600;

export const B23_QUANT_EXERCISES: readonly QuantExerciseSpec[] = [
  {
    id: "e1",
    title: "Bài 1 · Tính độ phóng xạ H = λN từ số hạt nhân",
    prompt:
      "Một mẫu dùng trong y học chứa N = 2,0·10¹⁵ hạt nhân ¹³¹I (chu kì bán rã T = 8 ngày). Tính độ phóng xạ H của mẫu theo đơn vị Bq.",
    unit: "Bq",
    answer: (Math.LN2 / (8 * DAY_SEC)) * 2e15,
    hints: [
      "Bước 1: Đổi chu kì bán rã T ra giây: T = 8 × 86 400 = 691 200 s.",
      "Bước 2: Tính hằng số phóng xạ λ = ln 2 / T ≈ 0,693 / 691 200 ≈ 1,00·10⁻⁶ s⁻¹.",
      "Bước 3: H = λN ≈ 1,00·10⁻⁶ × 2,0·10¹⁵ ≈ 2,01·10⁹ Bq (nhập 2,01.10^9 hoặc 2e9).",
    ],
  },
  {
    id: "e2",
    title: "Bài 2 · Suy giảm độ phóng xạ H(t) = H₀·2^(−t/T)",
    prompt:
      "Một nguồn ⁶⁰Co có độ phóng xạ ban đầu H₀ = 3,7·10¹⁰ Bq, chu kì bán rã T = 5,27 năm. Tính độ phóng xạ của nguồn sau 10,54 năm.",
    unit: "Bq",
    answer: 3.7e10 / 4,
    hints: [
      "Bước 1: Lập tỉ số thời gian t / T = 10,54 / 5,27 = 2 chu kì bán rã.",
      "Bước 2: Áp dụng H(t) = H₀·2^(−2) = H₀ / 4.",
      "Bước 3: H = 3,7·10¹⁰ / 4 = 9,25·10⁹ Bq (nhập 9,25.10^9).",
    ],
  },
  {
    id: "e3",
    title: "Bài 3 · Tìm số hạt nhân N từ độ phóng xạ H",
    prompt:
      "Một liều dược chất phóng xạ ⁹⁹ᵐTc dùng trong chẩn đoán hình ảnh có độ phóng xạ H = 7,4·10⁸ Bq. Biết T = 6,0 giờ. Tính số hạt nhân ⁹⁹ᵐTc trong liều đó.",
    unit: "hạt",
    answer: 7.4e8 / (Math.LN2 / (6 * HOUR_SEC)),
    hints: [
      "Bước 1: Đổi T = 6,0 × 3 600 = 21 600 s ⇒ λ = ln 2 / 21 600 ≈ 3,21·10⁻⁵ s⁻¹.",
      "Bước 2: Từ H = λN suy ra N = H / λ.",
      "Bước 3: N ≈ 7,4·10⁸ / 3,21·10⁻⁵ ≈ 2,31·10¹³ hạt (nhập 2,31.10^13).",
    ],
  },
  {
    id: "e4",
    title: "Bài 4 · Định tuổi mẫu vật hữu cơ bằng ¹⁴C",
    prompt:
      "Độ phóng xạ ¹⁴C của một mẫu gỗ cổ bằng 12,5% độ phóng xạ của mẫu gỗ mới cùng loại và cùng khối lượng carbon. Biết T = 5 730 năm. Tính tuổi của mẫu gỗ cổ.",
    unit: "năm",
    answer: 3 * 5730,
    hints: [
      "Bước 1: Đổi 12,5% = 0,125 = 1/8 = 2^(−3).",
      "Bước 2: Từ H / H₀ = 2^(−t/T) = 2^(−3) suy ra t / T = 3.",
      "Bước 3: t = 3 × 5 730 = 17 190 năm.",
    ],
  },
  {
    id: "e5",
    title: "Bài 5 · Phân biệt “phần còn lại” và “phần đã phân rã”",
    prompt:
      "Đồng vị ²²²Rn có chu kì bán rã T = 3,8 ngày. Sau bao lâu thì 75% số hạt nhân ban đầu ĐÃ PHÂN RÃ?",
    unit: "ngày",
    answer: 7.6,
    trapVal: 3.8 * Math.log2(1 / 0.75),
    trapMsg:
      "Chú ý bẫy! Em vừa tính thời gian để còn lại 75% (mới phân rã 25%). Đề bài hỏi 75% ĐÃ PHÂN RÃ, tức số hạt CÒN LẠI là 25%!",
    hints: [
      "Bước 1: 75% số hạt đã phân rã ⇒ phần hạt nhân mẹ CÒN LẠI là 100% − 75% = 25% = 1/4.",
      "Bước 2: N / N₀ = 2^(−t/T) = 1/4 = 2^(−2) ⇒ t = 2T.",
      "Bước 3: t = 2 × 3,8 = 7,6 ngày.",
    ],
  },
];

export function parseSciNumber(raw: string): number {
  let s = raw
    .trim()
    .replace(/\s+/g, "")
    .replace(/−/g, "-");
  if (!s) return Number.NaN;
  if (/^[+-]?\d+([.,]\d+)?e[+-]?\d+$/i.test(s)) {
    return Number(s.replace(",", "."));
  }
  let exp = 0;
  const m = s.match(/(?:[x×*·.])?10\^\(?([+-]?\d+)\)?$/i);
  if (m && m.index !== undefined) {
    exp = Number.parseInt(m[1], 10);
    s = s.slice(0, m.index) || "1";
  }
  if (/^\d{1,3}(\.\d{3})+$/.test(s)) {
    s = s.replace(/\./g, "");
  }
  s = s.replace(",", ".");
  const base = Number(s);
  return Number.isFinite(base) ? base * Math.pow(10, exp) : Number.NaN;
}

export function B23QuantExercisesWidget({
  selectedIds,
  solvedMap,
  onMarkSolved,
}: {
  readonly selectedIds: readonly string[];
  readonly solvedMap: Readonly<Record<string, boolean>>;
  readonly onMarkSolved: (exId: string, hintsUsed: number) => void;
}) {
  const [inputs, setInputs] = useState<Record<string, string>>({});
  const [hintsShown, setHintsShown] = useState<Record<string, number>>({});
  const [messages, setMessages] = useState<Record<string, { ok: boolean; text: string }>>({});

  const visibleExercises = B23_QUANT_EXERCISES.filter((e) => selectedIds.includes(e.id));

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
          TRÊN LỚP · TIẾT 2 (BẢNG 3): NỐI MÔ HÌNH VI MÔ VỚI PHƯƠNG TRÌNH &amp; BÀI TẬP ĐỊNH LƯỢNG H = λN
        </div>
        <h3 style={{ margin: "2px 0 4px", fontSize: "16px", color: "#0f172a" }}>
          Bài tập định lượng H = λN và chu kì bán rã (hỗ trợ gợi ý từng bước)
        </h3>
        <div
          style={{
            padding: "8px 12px",
            borderRadius: "8px",
            background: "#eef2ff",
            color: "#1e293b",
            fontSize: "12.5px",
            lineHeight: 1.5,
          }}
        >
          <strong>Kết nối từ Tiết 1:</strong> Xác suất phân rã trong một đơn vị thời gian tỉ lệ với{" "}
          <code>λ = ln 2 / T</code>, nên tốc độ phân rã của cả mẫu là{" "}
          <strong>H(t) = λ·N(t) = H₀·e^(−λt)</strong> — có cùng biểu diễn hàm mũ{" "}
          <code>x = x₀e^(−λt)</code> như số hạt còn lại N(t). Nhập số dạng <code>2,01.10^9</code>,{" "}
          <code>2e9</code> hoặc số thường (sai số chấp nhận ±3%).
        </div>
      </div>

      <div style={{ display: "grid", gap: "12px" }}>
        {visibleExercises.map((ex) => {
          const hCount = hintsShown[ex.id] ?? 0;
          const msg = messages[ex.id];
          const isSolved = Boolean(solvedMap[ex.id]);
          return (
            <div
              key={ex.id}
              style={{
                border: "1px solid #e2e8f0",
                borderRadius: "8px",
                padding: "12px",
                background: isSolved ? "#f0fdf4" : "#f8fafc",
              }}
            >
              <div style={{ fontSize: "13.5px", fontWeight: 700, color: "#0f172a" }}>
                {ex.title} {isSolved && <span style={{ color: "#15803d" }}>✓</span>}
              </div>
              <p style={{ margin: "4px 0 8px", fontSize: "13px", color: "#334155", lineHeight: 1.5 }}>
                {ex.prompt}
              </p>
              <div style={{ display: "flex", gap: "8px", flexWrap: "wrap", alignItems: "center" }}>
                <input
                  type="text"
                  value={inputs[ex.id] ?? ""}
                  onChange={(e) => setInputs((p) => ({ ...p, [ex.id]: e.target.value }))}
                  placeholder="Nhập đáp số…"
                  style={{
                    padding: "6px 10px",
                    borderRadius: "6px",
                    border: "1px solid #94a3b8",
                    fontSize: "13px",
                    width: "190px",
                  }}
                />
                <span style={{ fontSize: "13px", fontWeight: 600 }}>{ex.unit}</span>
                <button
                  type="button"
                  onClick={() => {
                    const val = parseSciNumber(inputs[ex.id] ?? "");
                    if (!Number.isFinite(val)) {
                      setMessages((p) => ({
                        ...p,
                        [ex.id]: { ok: false, text: "Chưa đọc được số. Ví dụ cách nhập: 2,01.10^9 hoặc 17190." },
                      }));
                      return;
                    }
                    const relErr = Math.abs(val - ex.answer) / Math.abs(ex.answer);
                    if (relErr <= 0.03) {
                      setMessages((p) => ({
                        ...p,
                        [ex.id]: { ok: true, text: `✓ Chính xác! ${ex.hints[2]}` },
                      }));
                      onMarkSolved(ex.id, hCount);
                    } else if (ex.trapVal && Math.abs(val - ex.trapVal) / ex.trapVal <= 0.04 && ex.trapMsg) {
                      setMessages((p) => ({
                        ...p,
                        [ex.id]: { ok: false, text: ex.trapMsg ?? "" },
                      }));
                    } else {
                      const logDiff = Math.log10(Math.abs(val / ex.answer));
                      const unitWarn =
                        Math.abs(logDiff - Math.round(logDiff)) < 0.06 && Math.round(logDiff) !== 0
                          ? " Lưu ý kiểm tra lại bước đổi đơn vị thời gian T ra giây (s)!"
                          : "";
                      setMessages((p) => ({
                        ...p,
                        [ex.id]: { ok: false, text: `✗ Chưa khớp đáp số.${unitWarn} Em có thể mở gợi ý từng bước.` },
                      }));
                    }
                  }}
                  style={{
                    padding: "6px 13px",
                    borderRadius: "7px",
                    border: "none",
                    background: "#203090",
                    color: "#ffffff",
                    fontWeight: 700,
                    fontSize: "12.5px",
                    cursor: "pointer",
                  }}
                >
                  Kiểm tra
                </button>
                <button
                  type="button"
                  disabled={hCount >= 3}
                  onClick={() =>
                    setHintsShown((p) => ({ ...p, [ex.id]: Math.min(3, (p[ex.id] ?? 0) + 1) }))
                  }
                  style={{
                    padding: "6px 11px",
                    borderRadius: "7px",
                    border: "1px solid #cbd5e1",
                    background: "#ffffff",
                    fontSize: "12.5px",
                    fontWeight: 600,
                    cursor: hCount >= 3 ? "not-allowed" : "pointer",
                  }}
                >
                  {hCount >= 2 ? "Xem lời giải" : `Mở gợi ý (${hCount}/3)`}
                </button>
              </div>

              {msg && (
                <div
                  style={{
                    marginTop: "8px",
                    padding: "7px 10px",
                    borderRadius: "6px",
                    background: msg.ok ? "#dcfce7" : "#fee2e2",
                    color: msg.ok ? "#14532d" : "#7f1d1d",
                    fontSize: "12.5px",
                    fontWeight: 600,
                  }}
                >
                  {msg.text}
                </div>
              )}

              {hCount > 0 && (
                <div style={{ marginTop: "6px", display: "grid", gap: "4px" }}>
                  {ex.hints.slice(0, hCount).map((h) => (
                    <div
                      key={h}
                      style={{
                        padding: "6px 10px",
                        borderRadius: "6px",
                        background: "#eff6ff",
                        color: "#1e3a8a",
                        fontSize: "12.5px",
                      }}
                    >
                      💡 {h}
                    </div>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}

/* ============================================================================
   2. TIẾT 2 · CARD SORTING 14 THẺ PHÂN LOẠI α, β, γ & BẢNG SO SÁNH CHUẨN HÓA
   ============================================================================ */

type RayCol = "alpha" | "beta" | "gamma";

const SORT_CARDS: readonly { readonly id: string; readonly text: string; readonly col: RayCol }[] = [
  { id: "c1", text: "Là dòng hạt nhân ⁴₂He", col: "alpha" },
  { id: "c2", text: "Mang điện tích +2e", col: "alpha" },
  { id: "c3", text: "Hạt nhân con có Z giảm 2, A giảm 4", col: "alpha" },
  { id: "c4", text: "Bị tờ giấy chặn lại; đi được vài cm trong không khí", col: "alpha" },
  { id: "c5", text: "Khả năng ion hoá môi trường mạnh nhất", col: "alpha" },
  { id: "c6", text: "Là dòng electron (β⁻) hoặc positron (β⁺)", col: "beta" },
  { id: "c7", text: "Hạt nhân con có Z tăng hoặc giảm 1, số khối A không đổi", col: "beta" },
  { id: "c8", text: "Phát ra kèm neutrino hoặc phản neutrino", col: "beta" },
  { id: "c9", text: "Đi vài mét trong không khí; bị tấm nhôm dày vài mm chặn", col: "beta" },
  { id: "c10", text: "Là sóng điện từ bước sóng rất ngắn (photon năng lượng cao)", col: "gamma" },
  { id: "c11", text: "Không bị lệch trong điện trường và từ trường", col: "gamma" },
  { id: "c12", text: "Không làm thay đổi số khối A và nguyên tử số Z", col: "gamma" },
  { id: "c13", text: "Đâm xuyên mạnh nhất; cần chì dày hoặc bê tông để làm suy yếu", col: "gamma" },
  { id: "c14", text: "Thường phát kèm khi hạt nhân con sau phân rã α, β ở trạng thái kích thích", col: "gamma" },
];

export function B23CardSortingWidget({
  onPerfectSort,
}: {
  readonly onPerfectSort?: (rightCount: number) => void;
}) {
  const [placed, setPlaced] = useState<Record<string, RayCol>>({});
  const [selectedCardId, setSelectedCardId] = useState<string | null>(null);
  const [checked, setChecked] = useState(false);

  const unplaced = SORT_CARDS.filter((c) => !placed[c.id]);
  const rightCount = SORT_CARDS.filter((c) => placed[c.id] === c.col).length;
  const allCorrect = checked && rightCount === SORT_CARDS.length;

  const placeInto = (cardId: string, col: RayCol) => {
    setPlaced((prev) => ({ ...prev, [cardId]: col }));
    setSelectedCardId(null);
    setChecked(false);
  };

  const cols: readonly { readonly key: RayCol; readonly label: string; readonly color: string }[] = [
    { key: "alpha", label: "Tia α (Alpha)", color: "#b91c1c" },
    { key: "beta", label: "Tia β (β⁻, β⁺)", color: "#1d4ed8" },
    { key: "gamma", label: "Tia γ (Gamma)", color: "#7e22ce" },
  ];

  return (
    <section
      style={{
        background: "#ffffff",
        border: "1px solid #cbd5e1",
        borderRadius: "10px",
        padding: "16px",
        marginTop: "16px",
        display: "flex",
        flexDirection: "column",
        gap: "12px",
      }}
    >
      <div>
        <div style={{ fontSize: "11.5px", fontWeight: 700, color: "#203090" }}>
          TRÊN LỚP · TIẾT 2 (BẢNG 3): CARD SORTING PHÂN BIỆT BỨC XẠ ALPHA, BETA, GAMMA
        </div>
        <h3 style={{ margin: "2px 0 4px", fontSize: "16px", color: "#0f172a" }}>
          Kéo thả (hoặc chạm chọn thẻ rồi bấm “Đặt vào đây”) để lập bảng so sánh 3 loại tia
        </h3>
      </div>

      {/* Kho thẻ chưa xếp */}
      <div
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault();
          const id = e.dataTransfer.getData("text/plain");
          if (id) {
            setPlaced((prev) => {
              const cp = { ...prev };
              delete cp[id];
              return cp;
            });
            setChecked(false);
          }
        }}
        style={{
          minHeight: "52px",
          padding: "10px",
          borderRadius: "8px",
          border: "2px dashed #cbd5e1",
          background: "#f8fafc",
          display: "flex",
          flexWrap: "wrap",
          gap: "8px",
        }}
      >
        {unplaced.length === 0 ? (
          <span style={{ fontSize: "12.5px", color: "#64748b" }}>
            Đã xếp hết 14 thẻ vào 3 cột. Hãy bấm “Kiểm tra phân loại” bên dưới!
          </span>
        ) : (
          unplaced.map((c) => (
            <button
              key={c.id}
              type="button"
              draggable
              onDragStart={(e) => e.dataTransfer.setData("text/plain", c.id)}
              onClick={() => setSelectedCardId(selectedCardId === c.id ? null : c.id)}
              style={{
                padding: "6px 10px",
                borderRadius: "7px",
                border: selectedCardId === c.id ? "2px solid #f59e0b" : "1px solid #94a3b8",
                background: selectedCardId === c.id ? "#fef3c7" : "#ffffff",
                fontSize: "12.5px",
                textAlign: "left",
                cursor: "grab",
              }}
            >
              {c.text}
            </button>
          ))
        )}
      </div>

      {/* 3 cột Alpha, Beta, Gamma */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
          gap: "10px",
        }}
      >
        {cols.map((col) => {
          const cardsInCol = SORT_CARDS.filter((c) => placed[c.id] === col.key);
          return (
            <div
              key={col.key}
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                const id = e.dataTransfer.getData("text/plain");
                if (id) placeInto(id, col.key);
              }}
              style={{
                border: "1.5px solid #cbd5e1",
                borderRadius: "10px",
                minHeight: "155px",
                display: "flex",
                flexDirection: "column",
                overflow: "hidden",
              }}
            >
              <div
                style={{
                  background: col.color,
                  color: "#ffffff",
                  padding: "7px 11px",
                  fontWeight: 700,
                  fontSize: "13px",
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                }}
              >
                <span>{col.label}</span>
                {selectedCardId && (
                  <button
                    type="button"
                    onClick={() => placeInto(selectedCardId, col.key)}
                    style={{
                      background: "rgba(255,255,255,0.2)",
                      color: "#fff",
                      border: "1px solid rgba(255,255,255,0.7)",
                      borderRadius: "5px",
                      padding: "2px 7px",
                      fontSize: "11.5px",
                      cursor: "pointer",
                    }}
                  >
                    + Đặt vào đây
                  </button>
                )}
              </div>
              <div style={{ padding: "8px", display: "grid", gap: "6px" }}>
                {cardsInCol.map((c) => {
                  const ok = c.col === col.key;
                  return (
                    <button
                      key={c.id}
                      type="button"
                      draggable
                      onDragStart={(e) => e.dataTransfer.setData("text/plain", c.id)}
                      onClick={() => setSelectedCardId(selectedCardId === c.id ? null : c.id)}
                      style={{
                        padding: "6px 9px",
                        borderRadius: "6px",
                        border: checked
                          ? ok
                            ? "1.5px solid #16a34a"
                            : "1.5px solid #dc2626"
                          : selectedCardId === c.id
                          ? "2px solid #f59e0b"
                          : "1px solid #cbd5e1",
                        background: checked ? (ok ? "#dcfce7" : "#fee2e2") : "#ffffff",
                        fontSize: "12px",
                        textAlign: "left",
                        cursor: "pointer",
                      }}
                    >
                      {checked ? (ok ? "✓ " : "✗ ") : ""}
                      {c.text}
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>

      <div style={{ display: "flex", gap: "8px", alignItems: "center", flexWrap: "wrap" }}>
        <button
          type="button"
          onClick={() => {
            setChecked(true);
            onPerfectSort?.(rightCount);
          }}
          style={{
            padding: "7px 15px",
            borderRadius: "7px",
            border: "none",
            background: "#203090",
            color: "#ffffff",
            fontWeight: 700,
            fontSize: "13px",
            cursor: "pointer",
          }}
        >
          Kiểm tra phân loại ({Object.keys(placed).length}/14 thẻ)
        </button>
        <button
          type="button"
          onClick={() => {
            setPlaced({});
            setSelectedCardId(null);
            setChecked(false);
          }}
          style={{
            padding: "7px 12px",
            borderRadius: "7px",
            border: "1px solid #cbd5e1",
            background: "#ffffff",
            fontSize: "12.5px",
            cursor: "pointer",
          }}
        >
          Xếp lại từ đầu
        </button>
        {checked && (
          <span style={{ fontSize: "13px", fontWeight: 700, color: allCorrect ? "#15803d" : "#b91c1c" }}>
            Đúng {rightCount}/14 thẻ.
          </span>
        )}
      </div>

      {allCorrect && (
        <div style={{ overflowX: "auto", marginTop: "4px" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "12.5px" }}>
            <thead>
              <tr style={{ background: "#eef2ff", color: "#16226a" }}>
                <th style={{ border: "1px solid #cbd5e1", padding: "6px 8px" }}>Tiêu chí chuẩn hóa</th>
                <th style={{ border: "1px solid #cbd5e1", padding: "6px 8px" }}>Tia α</th>
                <th style={{ border: "1px solid #cbd5e1", padding: "6px 8px" }}>Tia β (β⁻, β⁺)</th>
                <th style={{ border: "1px solid #cbd5e1", padding: "6px 8px" }}>Tia γ</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td style={{ border: "1px solid #cbd5e1", padding: "6px 8px", fontWeight: 700 }}>Bản chất &amp; điện tích</td>
                <td style={{ border: "1px solid #cbd5e1", padding: "6px 8px" }}>Dòng hạt nhân ⁴₂He (+2e)</td>
                <td style={{ border: "1px solid #cbd5e1", padding: "6px 8px" }}>Electron (−e) hoặc positron (+e), kèm ν̄ / ν</td>
                <td style={{ border: "1px solid #cbd5e1", padding: "6px 8px" }}>Photon năng lượng cao (q = 0)</td>
              </tr>
              <tr>
                <td style={{ border: "1px solid #cbd5e1", padding: "6px 8px", fontWeight: 700 }}>Đâm xuyên tương đối</td>
                <td style={{ border: "1px solid #cbd5e1", padding: "6px 8px" }}>Yếu nhất (bị tờ giấy chặn; ion hoá mạnh nhất)</td>
                <td style={{ border: "1px solid #cbd5e1", padding: "6px 8px" }}>Trung bình (bị tấm nhôm vài mm chặn)</td>
                <td style={{ border: "1px solid #cbd5e1", padding: "6px 8px" }}>Mạnh nhất (cần chì dày hoặc bê tông làm suy yếu)</td>
              </tr>
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

/* ============================================================================
   3. TIẾT 2 · TÌNH HUỐNG BIỂN BÁO & NGUYÊN TẮC AN TOÀN MỨC CHƯƠNG TRÌNH
   ============================================================================ */

export const B23_SAFETY_SCENARIOS = [
  {
    id: "k1",
    q: "Tình huống 1. Ở hành lang bệnh viện có một phòng gắn biển tam giác vàng hình cánh quạt ba lá (ISO 361), cửa đang khép hờ. Cách ứng xử đúng là:",
    opts: [
      "Đi thật nhanh qua phòng để tiết kiệm thời gian",
      "Không tự ý đi vào khu vực có biển cảnh báo bức xạ; đi lối khác và hỏi nhân viên y tế khi cần",
      "Mở cửa vào xem thiết bị bên trong rồi ra ngay",
      "Chỉ cần nín thở khi đi ngang qua trong phòng",
    ],
    ans: 1,
    fb: "Biển cánh quạt ba lá cảnh báo khu vực có bức xạ ion hoá, chỉ dành cho nhân viên chuyên môn hoặc bệnh nhân được chỉ định.",
  },
  {
    id: "k2",
    q: "Tình huống 2. Tại bãi phế liệu, người dân phát hiện một khối kim loại nặng có khắc biểu tượng cánh quạt ba lá phóng xạ. Cách xử trí an toàn là:",
    opts: [
      "Đem về cất giữ hoặc bán phế liệu",
      "Cạy nắp ra kiểm tra bên trong là chất gì",
      "Không chạm vào, rời xa khu vực, nhắc mọi người giữ khoảng cách và báo ngay cho chính quyền hoặc cơ quan chức năng",
      "Đeo găng tay vải rồi tự mang đến trường hỏi thầy cô",
    ],
    ans: 2,
    fb: "Nguồn phóng xạ thất lạc cực kì nguy hiểm (như sự cố Goiânia 1987). Tuyệt đối không chạm hay tự ý di chuyển – giữ khoảng cách và báo cơ quan có thẩm quyền.",
  },
  {
    id: "k3",
    q: "Tình huống 3. Tại khoa xạ trị bệnh viện, phòng đặt máy phát tia γ có tường bê tông dày lót chì, ghế chờ đặt cách xa phòng máy và thời gian chiếu của người bệnh được tính tối thiểu cần thiết. Thiết kế này minh hoạ:",
    opts: [
      "Tường chì đã triệt tiêu tuyệt đối 100% tia γ nên khoảng cách không còn tác dụng",
      "Sự phối hợp đồng thời 3 nguyên tắc an toàn bức xạ: giảm thời gian, tăng khoảng cách và che chắn phù hợp",
      "Giữ nhiệt độ phòng cao để đồng vị phóng xạ phân rã hết nhanh hơn",
      "Dùng từ trường của chì để bẻ cong tia γ",
    ],
    ans: 1,
    fb: "Tia γ không mang điện (không lệch trong từ trường), tốc độ phân rã không đổi theo nhiệt độ và vật chắn chỉ làm suy yếu cường độ chùm tia nên luôn phối hợp Thời gian – Khoảng cách – Che chắn.",
  },
  {
    id: "k4",
    q: "Tình huống 4. Một bạn nói: “Tia α bị tờ giấy hay lớp sừng ngoài da chặn lại, nên hít phải bụi chứa đồng vị phát α cũng hoàn toàn vô hại.” Nhận xét nào đúng?",
    opts: [
      "Đúng, tia α vô hại trong mọi trường hợp",
      "Sai: tia α ít gây chiếu xạ từ bên ngoài, nhưng nếu nguồn phát α xâm nhập vào trong cơ thể (hít, nuốt) thì gây tổn thương mô rất mạnh do khả năng ion hoá lớn",
      "Đúng, chỉ có tia γ mới gây ion hoá nguyên tử",
      "Sai, vì tia α xuyên qua tường bê tông mạnh hơn tia γ",
    ],
    ans: 1,
    fb: "Cần phân biệt rõ chiếu xạ ngoài và nhiễm xạ trong: hạt α có khả năng ion hoá rất mạnh nên đặc biệt nguy hiểm khi đi vào cơ thể.",
  },
  {
    id: "k5",
    q: "Tình huống 5. Sau khi bệnh nhân uống thuốc chứa ¹³¹I (T ≈ 8 ngày, phát β⁻ và γ) để điều trị tuyến giáp, bác sĩ dặn hạn chế ngồi sát lâu bên trẻ nhỏ trong vài ngày đầu. Cơ sở vật lí của lời dặn này là:",
    opts: [
      "Phóng xạ lây truyền qua đường hô hấp giống vi khuẩn, virus",
      "Giảm thời gian và tăng khoảng cách để giảm chiếu xạ γ; đồng thời hoạt độ H của ¹³¹I giảm dần theo chu kì bán rã và đào thải sinh học",
      "¹³¹I giữ nguyên độ phóng xạ vĩnh viễn",
      "Chỉ cần bật quạt điện thổi bay tia γ là hết",
    ],
    ans: 1,
    fb: "Giữ khoảng cách và giảm thời gian ở gần làm giảm liều chiếu, trong khi hoạt độ H(t) giảm dần theo hàm mũ.",
  },
] as const;

export function B23SafetyScenariosWidget({
  selectedIds,
  onCompleteScenarios,
}: {
  readonly selectedIds: readonly string[];
  readonly onCompleteScenarios?: (correctCount: number) => void;
}) {
  const [picks, setPicks] = useState<Record<string, number>>({});
  const [checked, setChecked] = useState(false);

  const items = B23_SAFETY_SCENARIOS.filter((s) => selectedIds.includes(s.id));
  const correctCount = items.filter((s) => picks[s.id] === s.ans).length;

  return (
    <section
      style={{
        background: "#ffffff",
        border: "1px solid #cbd5e1",
        borderRadius: "10px",
        padding: "16px",
        marginTop: "16px",
        display: "flex",
        flexDirection: "column",
        gap: "12px",
      }}
    >
      <div>
        <div style={{ fontSize: "11.5px", fontWeight: 700, color: "#203090" }}>
          TRÊN LỚP · TIẾT 2 (BẢNG 3): TÌNH HUỐNG BIỂN BÁO &amp; NGUYÊN TẮC THỜI GIAN – KHOẢNG CÁCH – CHE CHẮN
        </div>
        <h3 style={{ margin: "2px 0 4px", fontSize: "16px", color: "#0f172a" }}>
          Xử lí tình huống an toàn bức xạ ở mức chương trình phổ thông
        </h3>
        <p style={{ margin: 0, fontSize: "12.5px", color: "#64748b" }}>
          Lưu ý phạm vi sư phạm: Học liệu tập trung nhận diện biển báo và vận dụng nguyên tắc an toàn; không mô tả hay hướng dẫn thao tác với nguồn phóng xạ thật.
        </p>
      </div>

      <div style={{ display: "grid", gap: "12px" }}>
        {items.map((sc) => {
          const p = picks[sc.id];
          const ok = p === sc.ans;
          return (
            <div key={sc.id} style={{ borderTop: "1px dashed #cbd5e1", paddingTop: "10px" }}>
              <div style={{ fontSize: "13.5px", fontWeight: 700, marginBottom: "6px" }}>{sc.q}</div>
              <div style={{ display: "grid", gap: "5px" }}>
                {sc.opts.map((opt, idx) => (
                  <label
                    key={opt}
                    style={{
                      display: "flex",
                      gap: "8px",
                      alignItems: "flex-start",
                      padding: "7px 10px",
                      borderRadius: "7px",
                      border: "1px solid #cbd5e1",
                      background: !checked
                        ? p === idx
                          ? "#eef2ff"
                          : "#ffffff"
                        : idx === sc.ans
                        ? "#dcfce7"
                        : p === idx
                        ? "#fee2e2"
                        : "#ffffff",
                      fontSize: "13px",
                      cursor: "pointer",
                    }}
                  >
                    <input
                      type="radio"
                      name={`b23-scen-${sc.id}`}
                      checked={p === idx}
                      onChange={() => {
                        setPicks((prev) => ({ ...prev, [sc.id]: idx }));
                        setChecked(false);
                      }}
                      style={{ marginTop: "3px" }}
                    />
                    <span>{opt}</span>
                  </label>
                ))}
              </div>
              {checked && p !== undefined && (
                <div
                  style={{
                    marginTop: "6px",
                    fontSize: "12.5px",
                    fontWeight: 600,
                    color: ok ? "#15803d" : "#b91c1c",
                  }}
                >
                  {ok ? "✓ Đúng." : "✗ Chưa đúng."} {sc.fb}
                </div>
              )}
            </div>
          );
        })}
      </div>

      <div>
        <button
          type="button"
          onClick={() => {
            setChecked(true);
            onCompleteScenarios?.(correctCount);
          }}
          style={{
            padding: "7px 15px",
            borderRadius: "7px",
            border: "none",
            background: "#203090",
            color: "#ffffff",
            fontWeight: 700,
            fontSize: "13px",
            cursor: "pointer",
          }}
        >
          Kiểm tra các tình huống ({correctCount}/{items.length} đúng)
        </button>
      </div>
    </section>
  );
}
