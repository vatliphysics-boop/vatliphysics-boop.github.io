"use client";

import { useEffect, useRef, useState } from "react";
import { Nuclide } from "@/components/learning/Nuclide";

/* ============================================================================
   1. MÔ PHỎNG 2D ALPHA DECAY / BETA DECAY VỚI CÂU HỎI DỰ ĐOÁN & ĐO 1 HẠT
   ============================================================================ */

interface DecayNuclideSpec {
  readonly id: string;
  readonly name: string;
  readonly sym: string;
  readonly a: number;
  readonly z: number;
  readonly mode: "a" | "b-" | "b+";
  readonly daughterSym: string;
  readonly halfLifeVal: number;
  readonly unit: string;
  readonly halfLifeText: string;
}

const DECAY_NUCLIDES: readonly DecayNuclideSpec[] = [
  { id: "po211", name: "Polonium-211", sym: "Po", a: 211, z: 84, mode: "a", daughterSym: "Pb", halfLifeVal: 0.516, unit: "s", halfLifeText: "0,516 s" },
  { id: "u238", name: "Uranium-238", sym: "U", a: 238, z: 92, mode: "a", daughterSym: "Th", halfLifeVal: 4.47e9, unit: "năm", halfLifeText: "4,47·10⁹ năm" },
  { id: "c14", name: "Carbon-14", sym: "C", a: 14, z: 6, mode: "b-", daughterSym: "N", halfLifeVal: 5730, unit: "năm", halfLifeText: "5 730 năm" },
  { id: "h3", name: "Tritium (³H)", sym: "H", a: 3, z: 1, mode: "b-", daughterSym: "He", halfLifeVal: 12.3, unit: "năm", halfLifeText: "12,3 năm" },
  { id: "c11", name: "Carbon-11", sym: "C", a: 11, z: 6, mode: "b+", daughterSym: "B", halfLifeVal: 20.4, unit: "phút", halfLifeText: "20,4 phút" },
];

const PARTICLE_CHOICES = [
  "Hạt α (hạt nhân ⁴₂He)",
  "Hạt β⁻ (electron e⁻ kèm phản neutrino ν̄)",
  "Hạt β⁺ (positron e⁺ kèm neutrino ν)",
  "Chỉ phát photon γ (không đổi Z, A)",
] as const;

export function B23AlphaBetaDecayWidget({
  onCompleteOne,
}: {
  readonly onCompleteOne?: () => void;
}) {
  const [selectedId, setSelectedId] = useState("po211");
  const [predParticle, setPredParticle] = useState("");
  const [predZ, setPredZ] = useState("");
  const [predA, setPredA] = useState("");
  const [decayed, setDecayed] = useState(false);
  const [animProg, setAnimProg] = useState(0);
  const [waits, setWaits] = useState<readonly { readonly name: string; readonly k: number }[]>([]);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const nuc = DECAY_NUCLIDES.find((n) => n.id === selectedId) ?? DECAY_NUCLIDES[0];
  const expectedZ = nuc.mode === "a" ? nuc.z - 2 : nuc.mode === "b-" ? nuc.z + 1 : nuc.z - 1;
  const expectedA = nuc.mode === "a" ? nuc.a - 4 : nuc.a;
  const expectedPIdx = nuc.mode === "a" ? 0 : nuc.mode === "b-" ? 1 : 2;

  useEffect(() => {
    if (!decayed) return;
    let raf = 0;
    const t0 = performance.now();
    const step = (now: number) => {
      const p = Math.min(1, (now - t0) / 1400);
      setAnimProg(p);
      if (p < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [decayed]);

  useEffect(() => {
    const cv = canvasRef.current;
    if (!cv) return;
    const ctx = cv.getContext("2d");
    if (!ctx) return;
    const w = cv.width;
    const h = cv.height;
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = "#0f172a";
    ctx.fillRect(0, 0, w, h);

    // Hàng rào thế năng minh hoạ (tunneling / biến đổi β)
    ctx.strokeStyle = "rgba(56, 189, 248, 0.22)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    for (let x = 20; x < w - 20; x += 4) {
      const dx = (x - w * 0.3) / 48;
      const potY = h * 0.78 - 70 * Math.exp(-dx * dx * 0.6) + 28 * Math.exp(-dx * dx * 3.5);
      if (x === 20) ctx.moveTo(x, potY);
      else ctx.lineTo(x, potY);
    }
    ctx.stroke();

    const cx = w * 0.3;
    const cy = h * 0.48;
    const tot = 18;
    for (let i = 0; i < tot; i++) {
      const ang = (i / tot) * Math.PI * 2 + (i % 3) * 0.5;
      const r = (i % 3) * 11;
      const isP = i % 2 === 0;
      ctx.beginPath();
      ctx.arc(cx + Math.cos(ang) * r, cy + Math.sin(ang) * r, 7, 0, Math.PI * 2);
      ctx.fillStyle = isP ? "#ef4444" : "#94a3b8";
      ctx.fill();
    }

    ctx.fillStyle = "#f8fafc";
    ctx.font = "700 13.5px system-ui, sans-serif";
    ctx.textAlign = "center";
    const shownSym = decayed && animProg > 0.35 ? nuc.daughterSym : nuc.sym;
    const shownA = decayed && animProg > 0.35 ? expectedA : nuc.a;
    const shownZ = decayed && animProg > 0.35 ? expectedZ : nuc.z;
    ctx.fillText(`${shownSym}-${shownA} (Z = ${shownZ}, A = ${shownA})`, cx, h - 18);

    if (decayed) {
      const dist = animProg * (w * 0.56);
      if (nuc.mode === "a") {
        const ax = cx + 44 + dist;
        const ay = cy - dist * 0.14;
        [
          [-5, -5, true],
          [5, -5, false],
          [-5, 5, false],
          [5, 5, true],
        ].forEach(([dx, dy, p]) => {
          ctx.beginPath();
          ctx.arc(ax + Number(dx), ay + Number(dy), 6, 0, Math.PI * 2);
          ctx.fillStyle = p ? "#ef4444" : "#cbd5e1";
          ctx.fill();
        });
        ctx.fillStyle = "#fde047";
        ctx.fillText("Hạt α (⁴₂He)", ax, ay - 16);
      } else {
        const col = nuc.mode === "b-" ? "#38bdf8" : "#fb923c";
        ctx.beginPath();
        ctx.arc(cx + 35 + dist, cy - dist * 0.2, 5, 0, Math.PI * 2);
        ctx.fillStyle = col;
        ctx.fill();
        ctx.fillText(nuc.mode === "b-" ? "e⁻ (β⁻)" : "e⁺ (β⁺)", cx + 35 + dist, cy - dist * 0.2 - 12);

        ctx.setLineDash([4, 4]);
        ctx.strokeStyle = "#c084fc";
        ctx.beginPath();
        ctx.moveTo(cx + 28, cy);
        ctx.lineTo(cx + 28 + dist, cy + dist * 0.22);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = "#c084fc";
        ctx.fillText(nuc.mode === "b-" ? "ν̄ (phản neutrino)" : "ν (neutrino)", cx + 28 + dist, cy + dist * 0.22 + 16);
      }
    }
  }, [nuc, decayed, animProg, expectedA, expectedZ]);

  const canFire = predParticle !== "" && predZ.trim() !== "" && predA.trim() !== "";
  const allRight =
    decayed &&
    Number(predParticle) === expectedPIdx &&
    Number(predZ) === expectedZ &&
    Number(predA) === expectedA;

  return (
    <section
      style={{
        background: "#ffffff",
        border: "1px solid #cbd5e1",
        borderRadius: "10px",
        padding: "16px",
      }}
    >
      <div style={{ fontSize: "11.5px", fontWeight: 700, color: "#203090", marginBottom: "4px" }}>
        TRƯỚC GIỜ HỌC · MÔ PHỎNG 2D ALPHA DECAY / BETA DECAY VỚI CÂU HỎI DỰ ĐOÁN
      </div>
      <h3 style={{ margin: "0 0 8px", fontSize: "16px", color: "#0f172a" }}>
        Dự đoán hạt nhân con (Z, A) trước khi kích hoạt phân rã &amp; thử thời gian chờ 1 hạt
      </h3>

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))",
          gap: "14px",
        }}
      >
        <div
          style={{
            background: "#f8fafc",
            border: "1px solid #e2e8f0",
            borderRadius: "8px",
            padding: "12px",
            display: "flex",
            flexDirection: "column",
            gap: "8px",
          }}
        >
          <label style={{ fontSize: "13px", fontWeight: 700 }}>
            Chọn hạt nhân mẹ khảo sát:
            <select
              value={selectedId}
              onChange={(e) => {
                setSelectedId(e.target.value);
                setDecayed(false);
                setAnimProg(0);
                setPredParticle("");
                setPredZ("");
                setPredA("");
              }}
              style={{
                display: "block",
                width: "100%",
                marginTop: "4px",
                padding: "7px 10px",
                borderRadius: "6px",
                border: "1px solid #94a3b8",
                fontSize: "13.5px",
              }}
            >
              {DECAY_NUCLIDES.map((n) => (
                <option key={n.id} value={n.id}>
                  {n.name} ({n.mode === "a" ? "Phân rã α" : n.mode === "b-" ? "Phân rã β⁻" : "Phân rã β⁺"} · T = {n.halfLifeText})
                </option>
              ))}
            </select>
          </label>

          <div style={{ fontSize: "13px", color: "#334155" }}>
            Hạt nhân mẹ: <Nuclide sym={nuc.sym} a={nuc.a} z={nuc.z} /> (Z = {nuc.z}, A = {nuc.a})
          </div>

          <label style={{ fontSize: "12.5px", fontWeight: 700 }}>
            1. Dự đoán bức xạ phát ra:
            <select
              value={predParticle}
              disabled={decayed}
              onChange={(e) => setPredParticle(e.target.value)}
              style={{
                display: "block",
                width: "100%",
                marginTop: "4px",
                padding: "6px 8px",
                borderRadius: "6px",
                border: "1px solid #94a3b8",
              }}
            >
              <option value="">– Chọn hạt phát ra –</option>
              {PARTICLE_CHOICES.map((c, idx) => (
                <option key={c} value={idx}>
                  {c}
                </option>
              ))}
            </select>
          </label>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "8px" }}>
            <label style={{ fontSize: "12.5px", fontWeight: 700 }}>
              2. Dự đoán Z con:
              <input
                type="number"
                value={predZ}
                disabled={decayed}
                onChange={(e) => setPredZ(e.target.value)}
                placeholder="Z = ?"
                style={{
                  display: "block",
                  width: "100%",
                  marginTop: "4px",
                  padding: "6px 8px",
                  borderRadius: "6px",
                  border: "1px solid #94a3b8",
                }}
              />
            </label>
            <label style={{ fontSize: "12.5px", fontWeight: 700 }}>
              3. Dự đoán A con:
              <input
                type="number"
                value={predA}
                disabled={decayed}
                onChange={(e) => setPredA(e.target.value)}
                placeholder="A = ?"
                style={{
                  display: "block",
                  width: "100%",
                  marginTop: "4px",
                  padding: "6px 8px",
                  borderRadius: "6px",
                  border: "1px solid #94a3b8",
                }}
              />
            </label>
          </div>

          <div style={{ display: "flex", gap: "8px", marginTop: "4px" }}>
            <button
              type="button"
              disabled={!canFire || decayed}
              onClick={() => {
                setAnimProg(0);
                setDecayed(true);
                onCompleteOne?.();
              }}
              style={{
                padding: "7px 14px",
                borderRadius: "7px",
                border: "none",
                background: !canFire || decayed ? "#94a3b8" : "#203090",
                color: "#ffffff",
                fontWeight: 700,
                fontSize: "13px",
                cursor: !canFire || decayed ? "not-allowed" : "pointer",
              }}
            >
              ▶ Cho phân rã &amp; Đối chiếu
            </button>
            <button
              type="button"
              onClick={() => {
                setDecayed(false);
                setAnimProg(0);
              }}
              style={{
                padding: "7px 12px",
                borderRadius: "7px",
                border: "1px solid #cbd5e1",
                background: "#ffffff",
                fontSize: "13px",
                fontWeight: 600,
                cursor: "pointer",
              }}
            >
              Đặt lại
            </button>
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
          <canvas
            ref={canvasRef}
            width={520}
            height={215}
            style={{ width: "100%", height: "auto", borderRadius: "8px", display: "block" }}
            aria-label="Buồng minh họa phân rã Alpha và Beta 2D"
          />

          {decayed && (
            <div
              style={{
                padding: "10px 12px",
                borderRadius: "8px",
                background: allRight ? "#dcfce7" : "#fef3c7",
                color: allRight ? "#14532d" : "#78350f",
                fontSize: "13px",
                lineHeight: 1.5,
              }}
            >
              <strong>{allRight ? "✓ Dự đoán chính xác hoàn toàn!" : "Đối chiếu bảo toàn số khối A & điện tích Z:"}</strong>{" "}
              <Nuclide sym={nuc.sym} a={nuc.a} z={nuc.z} /> →{" "}
              <Nuclide sym={nuc.daughterSym} a={expectedA} z={expectedZ} /> +{" "}
              {nuc.mode === "a" ? (
                <Nuclide sym="He" a={4} z={2} />
              ) : nuc.mode === "b-" ? (
                "e⁻ + ν̄"
              ) : (
                "e⁺ + ν"
              )}{" "}
              (Z con = {expectedZ}, A con = {expectedA}; em đoán Z = {predZ}, A = {predA}).
            </div>
          )}

          {/* Thử thời gian chờ ngẫu nhiên của 1 hạt riêng lẻ */}
          <div
            style={{
              padding: "10px 12px",
              borderRadius: "8px",
              background: "#f8fafc",
              border: "1px solid #e2e8f0",
              fontSize: "12.5px",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
              <strong>⏱ Thử bốc thăm thời điểm phân rã của 1 hạt {nuc.name} mới:</strong>
              <div style={{ display: "flex", gap: "6px" }}>
                <button
                  type="button"
                  onClick={() => {
                    const k = -Math.log(1 - Math.random()) / Math.LN2;
                    setWaits((prev) => [...prev.slice(-7), { name: nuc.name, k }]);
                  }}
                  style={{
                    padding: "4px 10px",
                    borderRadius: "6px",
                    border: "1px solid #203090",
                    background: "#eef2ff",
                    color: "#203090",
                    fontWeight: 700,
                    cursor: "pointer",
                  }}
                >
                  + Thử 1 hạt mới
                </button>
                {waits.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setWaits([])}
                    style={{
                      padding: "4px 8px",
                      borderRadius: "6px",
                      border: "1px solid #cbd5e1",
                      background: "#fff",
                      cursor: "pointer",
                    }}
                  >
                    Xoá
                  </button>
                )}
              </div>
            </div>
            {waits.length > 0 && (
              <div style={{ marginTop: "6px", color: "#334155" }}>
                Các lần chờ phân rã (theo bội số của T):{" "}
                <strong>{waits.map((w, i) => `Lần ${i + 1}: ${w.k.toFixed(2)}T`).join(" · ")}</strong>
                {" "}→ Mỗi hạt phân rã ở thời điểm hoàn toàn ngẫu nhiên!
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

/* ============================================================================
   2. CHECKPOINT & QUIZ 6 CÂU CHUẨN BỊ TRƯỚC GIỜ HỌC
   ============================================================================ */

export const B23_PRECLASS_QUIZ6 = [
  {
    q: "Câu 1. Hiện tượng phóng xạ có bản chất là:",
    opts: [
      "Phản ứng hạt nhân kích thích khi bắn neutron vào hạt nhân nặng",
      "Quá trình hạt nhân không bền tự phát biến đổi thành hạt nhân khác, kèm theo phát ra tia phóng xạ",
      "Phản ứng hoá học toả nhiệt của các nguyên tố kim loại nặng",
      "Quá trình chỉ xảy ra khi nung mẫu phóng xạ ở nhiệt độ trên 1 000 °C",
    ],
    ans: 1,
    fb: "Phóng xạ là quá trình tự phát nội tại của hạt nhân, không phụ thuộc nhiệt độ, áp suất hay liên kết hoá học.",
  },
  {
    q: "Câu 2. Hệ thức liên hệ giữa hằng số phóng xạ λ và chu kì bán rã T là:",
    opts: ["λ = T·ln 2", "λ = ln 2 / T", "λ = T / ln 2", "λ = 1 / (2T)"],
    ans: 1,
    fb: "λ = ln 2 / T ≈ 0,693 / T. Khi tính độ phóng xạ theo Bq, T cần đổi ra giây (s).",
  },
  {
    q: "Câu 3. Khi hạt nhân ²³⁸₉₂U phân rã α (⁴₂He), hạt nhân con tạo thành là:",
    opts: ["²³⁴₉₀Th", "²³⁸₉₃Np", "²³⁴₉₂U", "²³⁰₈₈Ra"],
    ans: 0,
    fb: "Bảo toàn số khối A và điện tích Z: A = 238 − 4 = 234, Z = 92 − 2 = 90 (Thorium).",
  },
  {
    q: "Câu 4. Khi hạt nhân ¹⁴₆C phân rã β⁻ (phát electron ⁰₋₁e và phản neutrino), hạt nhân con là:",
    opts: ["¹⁴₅B", "¹⁰₄Be", "¹⁴₇N", "¹⁵₇N"],
    ans: 2,
    fb: "Phân rã β⁻: số khối A giữ nguyên (14), nguyên tử số Z tăng 1 (6 → 7, Nitrogen).",
  },
  {
    q: "Câu 5. Sau thời gian t = 3T, số hạt nhân mẹ chưa phân rã (theo kì vọng) bằng bao nhiêu phần số hạt ban đầu N₀?",
    opts: ["1/3", "1/6", "1/8", "7/8"],
    ans: 2,
    fb: "N = N₀·2^(−3) = N₀/8 (còn phần đã phân rã là 7/8).",
  },
  {
    q: "Câu 6. Phát biểu nào đúng về một hạt nhân phóng xạ riêng lẻ có chu kì bán rã T?",
    opts: [
      "Đúng thời điểm t = T hạt nhân đó chắc chắn phân rã",
      "Không thể biết trước chính xác lúc nào nó phân rã; chỉ xác định được xác suất phân rã",
      "Sau thời gian T hạt nhân đó phân rã mất một nửa khối lượng của chính nó",
      "Làm lạnh mẫu xuống rất thấp sẽ ngăn không cho nó phân rã",
    ],
    ans: 1,
    fb: "Thời điểm phân rã của từng hạt là ngẫu nhiên; quy luật hàm mũ chỉ áp dụng thống kê cho mẫu rất lớn.",
  },
] as const;

export function B23CheckpointAndQuiz6Widget({
  showCheckpoint,
  showQuiz6,
  checkpointText,
  checkpointQuestion,
  firstQuizScore,
  onSaveCheckpoint,
  onSaveQuizScore,
}: {
  readonly showCheckpoint: boolean;
  readonly showQuiz6: boolean;
  readonly checkpointText: string;
  readonly checkpointQuestion: string;
  readonly firstQuizScore?: number;
  readonly onSaveCheckpoint: (understood: string, questionForTeacher: string) => void;
  readonly onSaveQuizScore: (score: number, isFirst: boolean) => void;
}) {
  const [cpUnderstood, setCpUnderstood] = useState(checkpointText);
  const [cpQuestion, setCpQuestion] = useState(checkpointQuestion);
  const [cpSaved, setCpSaved] = useState(false);

  const [picks, setPicks] = useState<readonly (number | null)[]>(
    B23_PRECLASS_QUIZ6.map(() => null),
  );
  const [submitted, setSubmitted] = useState(false);

  const currentScore = picks.reduce<number>(
    (acc, p, idx) => acc + (p === B23_PRECLASS_QUIZ6[idx].ans ? 1 : 0),
    0,
  );

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
      {showCheckpoint && (
        <section
          style={{
            background: "#ffffff",
            border: "1px solid #cbd5e1",
            borderRadius: "10px",
            padding: "16px",
          }}
        >
          <div style={{ fontSize: "11.5px", fontWeight: 700, color: "#203090", marginBottom: "4px" }}>
            CHECKPOINT TRƯỚC GIỜ HỌC · MINH CHỨNG GỬI GIÁO VIÊN
          </div>
          <h3 style={{ margin: "0 0 10px", fontSize: "15.5px" }}>
            Tóm tắt điều em đã hiểu &amp; câu hỏi gửi cô tổng hợp đầu Tiết 1
          </h3>
          <div style={{ display: "grid", gap: "10px" }}>
            <label style={{ fontSize: "13px", fontWeight: 600 }}>
              1. Một điểm cốt lõi em rút ra sau khi xem video và chạy mô phỏng trước giờ:
              <textarea
                rows={2}
                value={cpUnderstood}
                onChange={(e) => {
                  setCpUnderstood(e.target.value);
                  setCpSaved(false);
                }}
                placeholder="Ví dụ: Em phân biệt được 1 hạt nhân phân rã ngẫu nhiên với giá trị kì vọng của tập hợp lớn…"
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
            <label style={{ fontSize: "13px", fontWeight: 600 }}>
              2. Điều em còn băn khoăn muốn cô giải đáp trên lớp:
              <input
                type="text"
                value={cpQuestion}
                onChange={(e) => {
                  setCpQuestion(e.target.value);
                  setCpSaved(false);
                }}
                placeholder="Ví dụ: Vì sao khi tính H theo Bq bắt buộc phải đổi chu kì bán rã T ra giây?"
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
            <div>
              <button
                type="button"
                onClick={() => {
                  onSaveCheckpoint(cpUnderstood.trim(), cpQuestion.trim());
                  setCpSaved(true);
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
                Lưu Checkpoint trước giờ
              </button>
              {cpSaved && (
                <span style={{ marginLeft: "10px", fontSize: "12.5px", color: "#15803d", fontWeight: 600 }}>
                  ✓ Đã lưu Checkpoint vào vở học tập trên máy
                </span>
              )}
            </div>
          </div>
        </section>
      )}

      {showQuiz6 && (
        <section
          style={{
            background: "#ffffff",
            border: "1px solid #cbd5e1",
            borderRadius: "10px",
            padding: "16px",
          }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: "8px" }}>
            <div>
              <div style={{ fontSize: "11.5px", fontWeight: 700, color: "#203090" }}>
                TRƯỚC GIỜ HỌC · QUIZ 6 CÂU KIỂM TRA CHUẨN BỊ
              </div>
              <h3 style={{ margin: "2px 0 8px", fontSize: "15.5px" }}>
                Quiz 6 câu (ghi nhận riêng điểm lần làm đầu tiên làm minh chứng tự học)
              </h3>
            </div>
            {firstQuizScore !== undefined && (
              <span
                style={{
                  alignSelf: "flex-start",
                  background: "#eef2ff",
                  color: "#203090",
                  fontWeight: 700,
                  fontSize: "12.5px",
                  padding: "5px 10px",
                  borderRadius: "999px",
                }}
              >
                Điểm lần đầu đã lưu: {firstQuizScore}/6
              </span>
            )}
          </div>

          <div style={{ display: "grid", gap: "12px" }}>
            {B23_PRECLASS_QUIZ6.map((item, qIdx) => {
              const picked = picks[qIdx];
              const isOk = picked === item.ans;
              return (
                <div
                  key={item.q}
                  style={{
                    borderTop: qIdx === 0 ? "none" : "1px dashed #cbd5e1",
                    paddingTop: qIdx === 0 ? 0 : "10px",
                  }}
                >
                  <div style={{ fontSize: "13.5px", fontWeight: 700, marginBottom: "6px" }}>
                    {item.q}
                  </div>
                  <div style={{ display: "grid", gap: "5px" }}>
                    {item.opts.map((opt, oIdx) => {
                      const chosen = picked === oIdx;
                      const bg = !submitted
                        ? chosen
                          ? "#eef2ff"
                          : "#ffffff"
                        : oIdx === item.ans
                        ? "#dcfce7"
                        : chosen
                        ? "#fee2e2"
                        : "#ffffff";
                      return (
                        <label
                          key={opt}
                          style={{
                            display: "flex",
                            gap: "8px",
                            alignItems: "flex-start",
                            padding: "7px 10px",
                            borderRadius: "7px",
                            border: "1px solid #cbd5e1",
                            background: bg,
                            fontSize: "13px",
                            cursor: submitted ? "default" : "pointer",
                          }}
                        >
                          <input
                            type="radio"
                            name={`b23-q6-${qIdx}`}
                            disabled={submitted}
                            checked={chosen}
                            onChange={() =>
                              setPicks((prev) => prev.map((v, i) => (i === qIdx ? oIdx : v)))
                            }
                            style={{ marginTop: "3px" }}
                          />
                          <span>{opt}</span>
                        </label>
                      );
                    })}
                  </div>
                  {submitted && (
                    <div
                      style={{
                        marginTop: "6px",
                        fontSize: "12.5px",
                        fontWeight: 600,
                        color: isOk ? "#15803d" : "#b91c1c",
                      }}
                    >
                      {isOk ? "✓ Đúng." : "✗ Chưa đúng."} {item.fb}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          <div style={{ display: "flex", gap: "8px", marginTop: "12px", alignItems: "center", flexWrap: "wrap" }}>
            {!submitted ? (
              <button
                type="button"
                disabled={picks.some((p) => p === null)}
                onClick={() => {
                  setSubmitted(true);
                  onSaveQuizScore(currentScore, firstQuizScore === undefined);
                }}
                style={{
                  padding: "7px 16px",
                  borderRadius: "8px",
                  border: "none",
                  background: picks.some((p) => p === null) ? "#94a3b8" : "#203090",
                  color: "#ffffff",
                  fontWeight: 700,
                  fontSize: "13px",
                  cursor: picks.some((p) => p === null) ? "not-allowed" : "pointer",
                }}
              >
                Nộp Quiz 6 câu
              </button>
            ) : (
              <>
                <span style={{ fontSize: "13.5px", fontWeight: 700, color: "#0f172a" }}>
                  Kết quả lượt này: {currentScore}/6 câu đúng
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setSubmitted(false);
                    setPicks(B23_PRECLASS_QUIZ6.map(() => null));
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
                  Làm lại để ôn tập
                </button>
              </>
            )}
          </div>
        </section>
      )}
    </div>
  );
}

/* ============================================================================
   3. TIẾT 1 · BÀN CHẠY MÔ PHỎNG NHIỀU LƯỢT (1 HẠT vs MẪU NHỎ vs MẪU LỚN)
   ============================================================================ */

export interface MultiRunTrialRecord {
  readonly n0: number;
  readonly halfLifeSec: number;
  readonly predictedNT: number;
  readonly vals: readonly [number, number, number, number];
  readonly particle1DecayInT: number;
}

export function B23Period1MultiRunLab({
  savedTrials,
  groupExplanation,
  onSaveTrialsAndExplanation,
}: {
  readonly savedTrials: readonly MultiRunTrialRecord[];
  readonly groupExplanation: string;
  readonly onSaveTrialsAndExplanation: (
    trials: readonly MultiRunTrialRecord[],
    explanation: string,
  ) => void;
}) {
  const [n0, setN0] = useState(10);
  const [halfLifeSec, setHalfLifeSec] = useState(20);
  const [guess, setGuess] = useState("");
  const [guessErr, setGuessErr] = useState("");
  const [showExpected, setShowExpected] = useState(true);
  const [trials, setTrials] = useState<readonly MultiRunTrialRecord[]>(savedTrials);
  const [activeTimes, setActiveTimes] = useState<readonly number[] | null>(null);
  const [explain, setExplain] = useState(groupExplanation);
  const [savedStamp, setSavedStamp] = useState("");
  const chartRef = useRef<HTMLCanvasElement>(null);

  const handleRunTrial = () => {
    const g = guess.trim();
    const numG = Number(g);
    if (g === "" || !Number.isFinite(numG) || numG < 0 || numG > n0) {
      setGuessErr(`Bắt buộc dự đoán N(T) từ 0 đến ${n0} trước khi chạy lượt mới!`);
      return;
    }
    setGuessErr("");
    const lam = Math.LN2 / halfLifeSec;
    const times: number[] = [];
    for (let i = 0; i < n0; i++) {
      times.push(-Math.log(1 - Math.random()) / lam);
    }
    const countAt = (mult: number) => times.filter((t) => t > mult * halfLifeSec).length;
    const rec: MultiRunTrialRecord = {
      n0,
      halfLifeSec,
      predictedNT: Math.round(numG),
      vals: [countAt(1), countAt(2), countAt(3), countAt(4)],
      particle1DecayInT: Number((times[0] / halfLifeSec).toFixed(2)),
    };
    const next = [...trials, rec];
    setTrials(next);
    setActiveTimes(times);
    setGuess("");
    onSaveTrialsAndExplanation(next, explain);
  };

  useEffect(() => {
    const cv = chartRef.current;
    if (!cv) return;
    const ctx = cv.getContext("2d");
    if (!ctx) return;
    const w = cv.width;
    const h = cv.height;
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = "#f8fafc";
    ctx.fillRect(0, 0, w, h);

    const L = 52;
    const Tp = 18;
    const W = w - 74;
    const H = h - 54;
    const X = (k: number) => L + (W * k) / 4;
    const Y = (ratio: number) => Tp + H * (1 - ratio);

    ctx.strokeStyle = "#cbd5e1";
    ctx.lineWidth = 1;
    for (let k = 0; k <= 4; k++) {
      ctx.beginPath();
      ctx.moveTo(X(k), Tp);
      ctx.lineTo(X(k), Tp + H);
      ctx.stroke();
      ctx.fillStyle = "#475569";
      ctx.font = "600 11.5px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(k === 0 ? "0" : `${k}T`, X(k), Tp + H + 16);
    }
    [0, 0.25, 0.5, 0.75, 1].forEach((f) => {
      ctx.beginPath();
      ctx.moveTo(L, Y(f));
      ctx.lineTo(L + W, Y(f));
      ctx.stroke();
      ctx.fillStyle = "#475569";
      ctx.textAlign = "right";
      ctx.fillText(f.toFixed(2), L - 6, Y(f) + 4);
    });

    // Vẽ các lượt đã chạy theo tỉ lệ N/N0
    trials.forEach((tr, idx) => {
      const isLast = idx === trials.length - 1;
      ctx.strokeStyle = isLast ? "#dc2626" : "rgba(100, 116, 139, 0.4)";
      ctx.lineWidth = isLast ? 2.4 : 1.3;
      ctx.beginPath();
      ctx.moveTo(X(0), Y(1));
      tr.vals.forEach((v, kIdx) => {
        ctx.lineTo(X(kIdx + 1), Y(v / tr.n0));
      });
      ctx.stroke();
    });

    // Vẽ bậc thang chi tiết của lượt mới nhất
    if (activeTimes && activeTimes.length > 0) {
      const sorted = [...activeTimes].sort((a, b) => a - b);
      const tot = sorted.length;
      ctx.strokeStyle = "#dc2626";
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(X(0), Y(1));
      let cur = tot;
      for (const td of sorted) {
        const k = td / halfLifeSec;
        if (k > 4) break;
        ctx.lineTo(X(k), Y(cur / tot));
        cur--;
        ctx.lineTo(X(k), Y(cur / tot));
      }
      ctx.lineTo(X(4), Y(cur / tot));
      ctx.stroke();
    }

    if (showExpected) {
      ctx.setLineDash([6, 4]);
      ctx.strokeStyle = "#203090";
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      for (let i = 0; i <= 100; i++) {
        const k = (4 * i) / 100;
        const y = Math.pow(2, -k);
        if (i === 0) ctx.moveTo(X(k), Y(y));
        else ctx.lineTo(X(k), Y(y));
      }
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = "#203090";
      ctx.textAlign = "left";
      ctx.font = "700 12px system-ui, sans-serif";
      ctx.fillText("Đường kì vọng: x/x₀ = e^(−λt) = 2^(−t/T)", X(1.2), Y(0.58));
    }
  }, [trials, activeTimes, halfLifeSec, showExpected]);

  const exportCsv = () => {
    const header = "Luot,N0,T_giay,Du_doan_NT,N_1T,N_2T,N_3T,N_4T,Hat1_phan_ra_theo_T";
    const rows = trials.map((r, i) =>
      [i + 1, r.n0, r.halfLifeSec, r.predictedNT, ...r.vals, r.particle1DecayInT].join(","),
    );
    const blob = new Blob(["\ufeff" + [header, ...rows].join("\n")], {
      type: "text/csv;charset=utf-8",
    });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "B23_Tiet1_Bang_Du_Lieu_Nhom.csv";
    a.click();
  };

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
          TRÊN LỚP · TIẾT 1 (BẢNG 3): CHẠY LẶP NHIỀU LẦN · SO SÁNH MỘT HẠT VỚI TẬP HỢP LỚN · ĐỌC ĐỒ THỊ
        </div>
        <h3 style={{ margin: "2px 0 4px", fontSize: "16px", color: "#0f172a" }}>
          Bàn thu thập dữ liệu nhiều lượt chạy của nhóm &amp; kết nối hàm mũ x = x₀e^(−λt)
        </h3>
        <p style={{ margin: 0, fontSize: "13px", color: "#475569" }}>
          Nhóm dự đoán trước N(T), chạy lặp lại với <strong>N₀ = 1 (một hạt)</strong>,{" "}
          <strong>N₀ = 10 (mẫu nhỏ)</strong> và <strong>N₀ = 1 000 (tập hợp lớn)</strong> để lập bảng và đối chiếu đồ thị.
        </p>
      </div>

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))",
          gap: "14px",
          alignItems: "start",
        }}
      >
        <div
          style={{
            background: "#f8fafc",
            border: "1px solid #e2e8f0",
            borderRadius: "8px",
            padding: "12px",
            display: "grid",
            gap: "8px",
          }}
        >
          <label style={{ fontSize: "12.5px", fontWeight: 700 }}>
            Cỡ mẫu khảo sát N₀:
            <select
              value={n0}
              onChange={(e) => setN0(Number(e.target.value))}
              style={{
                display: "block",
                width: "100%",
                marginTop: "4px",
                padding: "6px 8px",
                borderRadius: "6px",
                border: "1px solid #94a3b8",
              }}
            >
              <option value={1}>1 hạt nhân đơn lẻ</option>
              <option value={10}>10 hạt (mẫu nhỏ)</option>
              <option value={100}>100 hạt (mẫu trung bình)</option>
              <option value={1000}>1 000 hạt (tập hợp lớn)</option>
            </select>
          </label>

          <label style={{ fontSize: "12.5px", fontWeight: 700 }}>
            Chu kì bán rã T (s):
            <select
              value={halfLifeSec}
              onChange={(e) => setHalfLifeSec(Number(e.target.value))}
              style={{
                display: "block",
                width: "100%",
                marginTop: "4px",
                padding: "6px 8px",
                borderRadius: "6px",
                border: "1px solid #94a3b8",
              }}
            >
              <option value={10}>10 s</option>
              <option value={20}>20 s</option>
              <option value={40}>40 s</option>
            </select>
          </label>

          <label style={{ fontSize: "12.5px", fontWeight: 700 }}>
            Dự đoán N(T) của nhóm trước khi chạy:
            <input
              type="number"
              min={0}
              max={n0}
              value={guess}
              onChange={(e) => setGuess(e.target.value)}
              placeholder={`Nhập số hạt (0..${n0})`}
              style={{
                display: "block",
                width: "100%",
                marginTop: "4px",
                padding: "6px 8px",
                borderRadius: "6px",
                border: "1px solid #94a3b8",
              }}
            />
          </label>
          {guessErr && <div style={{ fontSize: "12px", color: "#b91c1c", fontWeight: 600 }}>{guessErr}</div>}

          <button
            type="button"
            onClick={handleRunTrial}
            style={{
              padding: "8px 14px",
              borderRadius: "7px",
              border: "none",
              background: "#203090",
              color: "#ffffff",
              fontWeight: 700,
              fontSize: "13px",
              cursor: "pointer",
            }}
          >
            ▶ Chạy lượt mới &amp; Ghi bảng
          </button>

          <label style={{ fontSize: "12.5px", display: "flex", alignItems: "center", gap: "6px" }}>
            <input
              type="checkbox"
              checked={showExpected}
              onChange={(e) => setShowExpected(e.target.checked)}
            />
            <span>Hiện đường hàm mũ x = x₀e^(−λt)</span>
          </label>

          <div style={{ display: "flex", gap: "6px", flexWrap: "wrap" }}>
            <button
              type="button"
              disabled={trials.length === 0}
              onClick={exportCsv}
              style={{
                padding: "5px 10px",
                borderRadius: "6px",
                border: "1px solid #cbd5e1",
                background: "#fff",
                fontSize: "12px",
                fontWeight: 600,
                cursor: trials.length === 0 ? "not-allowed" : "pointer",
              }}
            >
              ⬇ Xuất bảng CSV
            </button>
            {trials.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  setTrials([]);
                  setActiveTimes(null);
                  onSaveTrialsAndExplanation([], explain);
                }}
                style={{
                  padding: "5px 10px",
                  borderRadius: "6px",
                  border: "1px solid #fca5a5",
                  background: "#fff",
                  color: "#b91c1c",
                  fontSize: "12px",
                  cursor: "pointer",
                }}
              >
                Xoá bảng
              </button>
            )}
          </div>
        </div>

        <div>
          <canvas
            ref={chartRef}
            width={560}
            height={265}
            style={{ width: "100%", height: "auto", borderRadius: "8px", border: "1px solid #cbd5e1" }}
            aria-label="Đồ thị tỉ lệ N/N0 các lượt chạy đối chiếu đường hàm mũ"
          />
          <div style={{ fontSize: "12px", color: "#64748b", marginTop: "4px" }}>
            Đường đỏ: lượt vừa chạy · Đường xám: các lượt trước · Nét đứt xanh: x/x₀ = e^(−λt)
          </div>
        </div>
      </div>

      {/* Bảng dữ liệu các lượt chạy */}
      <div style={{ overflowX: "auto" }}>
        <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "12.5px" }}>
          <thead>
            <tr style={{ background: "#eef2ff", color: "#16226a" }}>
              <th style={{ border: "1px solid #cbd5e1", padding: "6px 8px" }}>Lượt</th>
              <th style={{ border: "1px solid #cbd5e1", padding: "6px 8px" }}>N₀</th>
              <th style={{ border: "1px solid #cbd5e1", padding: "6px 8px" }}>Dự đoán N(T)</th>
              <th style={{ border: "1px solid #cbd5e1", padding: "6px 8px" }}>N(T)</th>
              <th style={{ border: "1px solid #cbd5e1", padding: "6px 8px" }}>N(2T)</th>
              <th style={{ border: "1px solid #cbd5e1", padding: "6px 8px" }}>N(3T)</th>
              <th style={{ border: "1px solid #cbd5e1", padding: "6px 8px" }}>N(4T)</th>
              <th style={{ border: "1px solid #cbd5e1", padding: "6px 8px" }}>Tỉ lệ N(T)/N₀</th>
              <th style={{ border: "1px solid #cbd5e1", padding: "6px 8px" }}>Hạt #1 phân rã lúc</th>
            </tr>
          </thead>
          <tbody>
            {trials.length === 0 ? (
              <tr>
                <td colSpan={9} style={{ border: "1px solid #cbd5e1", padding: "8px", color: "#64748b" }}>
                  Chưa có lượt chạy nào. Hãy nhập dự đoán N(T) rồi bấm “Chạy lượt mới &amp; Ghi bảng”.
                </td>
              </tr>
            ) : (
              trials.map((tr, i) => (
                <tr key={`${i}-${tr.n0}-${tr.particle1DecayInT}`}>
                  <td style={{ border: "1px solid #cbd5e1", padding: "5px 8px" }}>{i + 1}</td>
                  <td style={{ border: "1px solid #cbd5e1", padding: "5px 8px", fontWeight: 700 }}>{tr.n0}</td>
                  <td style={{ border: "1px solid #cbd5e1", padding: "5px 8px" }}>{tr.predictedNT}</td>
                  <td style={{ border: "1px solid #cbd5e1", padding: "5px 8px" }}>{tr.vals[0]}</td>
                  <td style={{ border: "1px solid #cbd5e1", padding: "5px 8px" }}>{tr.vals[1]}</td>
                  <td style={{ border: "1px solid #cbd5e1", padding: "5px 8px" }}>{tr.vals[2]}</td>
                  <td style={{ border: "1px solid #cbd5e1", padding: "5px 8px" }}>{tr.vals[3]}</td>
                  <td style={{ border: "1px solid #cbd5e1", padding: "5px 8px", fontWeight: 700 }}>
                    {(tr.vals[0] / tr.n0).toFixed(2)}
                  </td>
                  <td style={{ border: "1px solid #cbd5e1", padding: "5px 8px" }}>
                    {tr.particle1DecayInT} T
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Khung giải thích nhóm */}
      <div>
        <label style={{ fontSize: "13px", fontWeight: 700, display: "block" }}>
          Giải thích của nhóm: Từ bảng dữ liệu trên, vì sao không thể dự đoán chính xác thời điểm phân rã của một hạt nhân (#1) nhưng lại mô tả được quy luật của tập hợp lớn bằng hàm mũ x = x₀e^(−λt)?
          <textarea
            rows={3}
            value={explain}
            onChange={(e) => setExplain(e.target.value)}
            placeholder="Nêu rõ sự khác biệt giữa cột Hạt #1, các lượt N₀ = 10 và các lượt N₀ = 1 000…"
            style={{
              display: "block",
              width: "100%",
              marginTop: "5px",
              padding: "8px 10px",
              borderRadius: "6px",
              border: "1px solid #94a3b8",
              fontSize: "13px",
            }}
          />
        </label>
        <div style={{ marginTop: "8px", display: "flex", alignItems: "center", gap: "10px" }}>
          <button
            type="button"
            onClick={() => {
              onSaveTrialsAndExplanation(trials, explain.trim());
              setSavedStamp(new Date().toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" }));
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
            Lưu bảng dữ liệu &amp; giải thích nhóm
          </button>
          {savedStamp && (
            <span style={{ fontSize: "12.5px", color: "#15803d", fontWeight: 600 }}>
              ✓ Đã lưu minh chứng Tiết 1 lúc {savedStamp}
            </span>
          )}
        </div>
      </div>
    </section>
  );
}
