"use client";

import { useEffect, useRef, useState } from "react";
import type { B23VideoModeChoice } from "./b23-teacher-config";

export interface B23VideoAnswerRecord {
  readonly tries: number;
  readonly firstOk: boolean;
  readonly done: boolean;
  readonly note?: string;
}

export interface B23DualVideoPlayerProps {
  readonly teacherVideoChoice: B23VideoModeChoice;
  readonly defaultTab?: "anim2d" | "webmp4";
  readonly answers: Readonly<Record<string, B23VideoAnswerRecord>>;
  readonly onRecordAnswer: (qId: string, ok: boolean, note?: string) => void;
}

interface EmbeddedQuestionSpec {
  readonly id: string;
  readonly animTimeSec: number;
  readonly mp4TimeSec: number;
  readonly prompt: string;
  readonly options: readonly string[];
  readonly correctIdx: number;
  readonly explanation: string;
  readonly askShortReason?: boolean;
}

export const B23_EMBEDDED_VIDEO_QUESTIONS: readonly EmbeddedQuestionSpec[] = [
  {
    id: "vq1",
    animTimeSec: 105,
    mp4TimeSec: 18.2,
    prompt:
      "Câu 1/4 · Mẫu A có 64 hạt nhân phóng xạ với chu kì bán rã T = 20 s. Theo định luật phóng xạ, ở mốc t = 40 s số hạt nhân còn lại kì vọng là bao nhiêu?",
    options: ["32 hạt", "16 hạt", "8 hạt", "0 hạt"],
    correctIdx: 1,
    explanation:
      "40 s = 2T. Sau mỗi chu kì T, số hạt còn lại kì vọng giảm đi một nửa: 64 → 32 → 16 hạt.",
  },
  {
    id: "vq2",
    animTimeSec: 215,
    mp4TimeSec: 48.2,
    prompt:
      "Câu 2/4 · Ở mốc 40 s, một lượt chạy thực tế với 64 hạt còn 20 hạt chứ không phải đúng 16 hạt. Điều này phản ánh bản chất vật lí nào?",
    options: [
      "Mô phỏng bị lỗi tính toán",
      "Chu kì bán rã T của chất đã tự dài ra",
      "Thời điểm phân rã của từng hạt là ngẫu nhiên nên một mẫu nhỏ có thể dao động quanh giá trị kì vọng",
      "Định luật phóng xạ không áp dụng được cho hạt nhân",
    ],
    correctIdx: 2,
    explanation:
      "Định luật N = N₀·2^(−t/T) cho giá trị kì vọng thống kê. Mẫu 64 hạt có dao động ngẫu nhiên đáng kể; khi N₀ rất lớn tỉ lệ N/N₀ mới hội tụ sát đường hàm mũ.",
    askShortReason: true,
  },
  {
    id: "vq3",
    animTimeSec: 325,
    mp4TimeSec: 69.6,
    prompt:
      "Câu 3/4 · Hai mẫu X và Y đang chứa cùng số hạt nhân chưa phân rã N. Biết T_X = 20 s và T_Y = 40 s. So sánh độ phóng xạ H = λN của hai mẫu tại thời điểm đó:",
    options: [
      "H của X bằng H của Y",
      "H của X gấp 2 lần H của Y",
      "H của Y gấp 2 lần H của X",
      "Chưa đủ dữ kiện so sánh",
    ],
    correctIdx: 1,
    explanation:
      "λ = ln2 / T nên λ_X = 2λ_Y. Với cùng số hạt N, H = λN suy ra H_X = 2H_Y (chất có chu kì bán rã ngắn hơn phân rã mạnh hơn).",
  },
  {
    id: "vq4",
    animTimeSec: 430,
    mp4TimeSec: 84.5,
    prompt:
      "Câu 4/4 · Sau thời gian t = 2T, phần số hạt nhân mẹ còn lại theo kì vọng và ba nguyên tắc giảm chiếu xạ ngoài là:",
    options: [
      "Còn 1/2 · Tăng thời gian, giảm khoảng cách, bỏ che chắn",
      "Còn 1/4 · Giảm thời gian, tăng khoảng cách, che chắn phù hợp",
      "Còn 0 (hết sạch) · Chỉ cần đứng sau tờ giấy cho mọi loại tia",
      "Còn 3/4 · Đun nóng mẫu để phân rã hết nhanh hơn",
    ],
    correctIdx: 1,
    explanation:
      "Sau 2T còn N₀/4 (đã phân rã 3/4). Ba nguyên tắc an toàn bức xạ cơ bản: giảm thời gian tiếp xúc, tăng khoảng cách tới nguồn và dùng vật liệu che chắn phù hợp từng tia.",
  },
];

const ANIM_TOTAL_SEC = 460; // 7 phút 40 giây (nằm đúng chuẩn 7–9 phút Bảng 3)

interface AnimSceneCaption {
  readonly from: number;
  readonly to: number;
  readonly chapter: string;
  readonly subtitle: string;
}

const ANIM_CAPTIONS: readonly AnimSceneCaption[] = [
  {
    from: 0,
    to: 52,
    chapter: "Chương 1/5 · Thí nghiệm Becquerel (1896) & Tính tự phát",
    subtitle:
      "Năm 1896, Henri Becquerel phát hiện muối Uranium bọc kín trong ngăn tối vẫn tự phát tia làm đen kính ảnh.",
  },
  {
    from: 52,
    to: 105,
    chapter: "Chương 1/5 · Không phụ thuộc tác động bên ngoài",
    subtitle:
      "Dù thay đổi nhiệt độ, áp suất hay hợp chất hoá học, tốc độ phóng xạ của hạt nhân không bền vẫn không thay đổi: đó là tính TỰ PHÁT.",
  },
  {
    from: 105,
    to: 160,
    chapter: "Chương 2/5 · Một hạt nhân riêng lẻ vs Tập hợp 64 hạt",
    subtitle:
      "Theo dõi 1 hạt nhân riêng lẻ: không ai đoán trước được giây nào nó phân rã. Nhưng với mẫu 64 hạt (T = 20 s), cứ sau mỗi chu kì T kỳ vọng còn một nửa.",
  },
  {
    from: 160,
    to: 215,
    chapter: "Chương 2/5 · Thăng giáng ngẫu nhiên ở mẫu nhỏ",
    subtitle:
      "Ở mốc 40 s (= 2T), giá trị kì vọng là 16 hạt, nhưng một lượt cụ thể của 64 hạt có thể còn 20 hạt hoặc 14 hạt do tính ngẫu nhiên của từng hạt.",
  },
  {
    from: 215,
    to: 270,
    chapter: "Chương 3/5 · Từ ngẫu nhiên vi mô đến quy luật thống kê mẫu lớn",
    subtitle:
      "Khi tăng cỡ mẫu lên N₀ = 1 000 hạt rồi hàng tỉ hạt, độ lệch tương đối nhỏ dần và tỉ lệ N(t)/N₀ bám sát đường cong hàm mũ trơn.",
  },
  {
    from: 270,
    to: 325,
    chapter: "Chương 3/5 · Biểu diễn hàm mũ x = x₀e^(−λt)",
    subtitle:
      "Định luật phóng xạ tổng quát: N(t) = N₀·2^(−t/T) = N₀·e^(−λt), trong đó hằng số phóng xạ λ = ln2 / T đặc trưng cho từng đồng vị.",
  },
  {
    from: 325,
    to: 380,
    chapter: "Chương 4/5 · Độ phóng xạ H = λN (đơn vị Becquerel)",
    subtitle:
      "Độ phóng xạ H = λN = H₀·e^(−λt) đo tốc độ phân rã (1 Bq = 1 phân rã/giây). Cùng số hạt N, mẫu có T ngắn hơn có λ lớn hơn và phát tia mạnh hơn.",
  },
  {
    from: 380,
    to: 430,
    chapter: "Chương 5/5 · Ba loại tia α, β, γ & Che chắn tương đối",
    subtitle:
      "Tia α (⁴₂He) bị tờ giấy chặn; tia β (e⁻/e⁺) bị tấm nhôm vài mm chặn; tia γ (photon năng lượng cao) xuyên mạnh nhất, cần chì dày hoặc bê tông làm suy yếu.",
  },
  {
    from: 430,
    to: 461,
    chapter: "Chương 5/5 · Tổng kết & Chuẩn bị hoạt động trên lớp",
    subtitle:
      "Ghi nhớ: Tự phát – Ngẫu nhiên ở 1 hạt – Quy luật hàm mũ ở mẫu lớn – An toàn: Thời gian, Khoảng cách, Che chắn. Cùng bước sang mô phỏng tiếp theo!",
  },
];

function fmtClock(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

function draw2DCinemaFrame(ctx: CanvasRenderingContext2D, w: number, h: number, t: number) {
  // Nền studio khoa học tối
  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, "#0b132b");
  grad.addColorStop(1, "#162447");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Lưới mờ tinh tế
  ctx.strokeStyle = "rgba(148, 163, 184, 0.08)";
  ctx.lineWidth = 1;
  for (let x = 40; x < w; x += 40) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, h);
    ctx.stroke();
  }
  for (let y = 40; y < h; y += 40) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
    ctx.stroke();
  }

  if (t < 105) {
    // CHƯƠNG 1: Thí nghiệm Becquerel & Tính tự phát
    const p = t / 105;
    ctx.fillStyle = "#38bdf8";
    ctx.font = "700 16px system-ui, sans-serif";
    ctx.textAlign = "left";
    ctx.fillText("THÍ NGHIỆM BECQUEREL (1896): TÍNH TỰ PHÁT CỦA PHÓNG XẠ", 28, 36);

    // Kính ảnh bọc giấy đen
    ctx.fillStyle = "#1e293b";
    ctx.strokeStyle = "#64748b";
    ctx.lineWidth = 2;
    ctx.fillRect(90, h * 0.64, 250, 34);
    ctx.strokeRect(90, h * 0.64, 250, 34);
    ctx.fillStyle = "#cbd5e1";
    ctx.font = "600 12.5px system-ui, sans-serif";
    ctx.fillText("Kính ảnh bọc kín giấy đen trong tối", 112, h * 0.64 + 21);

    // Vệt đen lan dần trên kính ảnh
    const glow = Math.min(1, p * 1.4);
    const rg = ctx.createRadialGradient(215, h * 0.64, 4, 215, h * 0.64, 85);
    rg.addColorStop(0, `rgba(250, 204, 21, ${0.75 * glow})`);
    rg.addColorStop(1, "rgba(250, 204, 21, 0)");
    ctx.fillStyle = rg;
    ctx.fillRect(110, h * 0.56, 210, 48);

    // Khối tinh thể muối Uranium
    ctx.beginPath();
    ctx.moveTo(185, h * 0.42);
    ctx.lineTo(225, h * 0.35);
    ctx.lineTo(255, h * 0.44);
    ctx.lineTo(238, h * 0.52);
    ctx.lineTo(192, h * 0.52);
    ctx.closePath();
    ctx.fillStyle = "#22c55e";
    ctx.fill();
    ctx.strokeStyle = "#86efac";
    ctx.stroke();
    ctx.fillStyle = "#dcfce7";
    ctx.fillText("Muối Uranium (²³⁸U)", 164, h * 0.31);

    // Tia phát tự phát xuống kính ảnh
    for (let i = 0; i < 9; i++) {
      const ph = (t * 1.9 + i * 0.37) % 1;
      const rx = 198 + (i - 4) * 9 + Math.sin(i * 3) * 6;
      const ry = h * 0.5 + ph * (h * 0.15);
      ctx.beginPath();
      ctx.arc(rx, ry, 3, 0, Math.PI * 2);
      ctx.fillStyle = "#fde047";
      ctx.fill();
    }

    // Bảng đo bên phải: Nhiệt độ / Áp suất thay đổi nhưng tốc độ phân rã không đổi
    const tempC = Math.round(20 + 180 * Math.abs(Math.sin(t * 0.12)));
    ctx.fillStyle = "rgba(15, 23, 42, 0.85)";
    ctx.strokeStyle = "#334155";
    ctx.fillRect(w * 0.54, 70, w * 0.4, 195);
    ctx.strokeRect(w * 0.54, 70, w * 0.4, 195);
    ctx.fillStyle = "#f8fafc";
    ctx.font = "700 13.5px system-ui, sans-serif";
    ctx.fillText("Thử tác động ngoại cảnh:", w * 0.57, 98);
    ctx.font = "600 13px system-ui, sans-serif";
    ctx.fillStyle = "#fb923c";
    ctx.fillText(`• Nhiệt độ thử: ${tempC} °C`, w * 0.57, 128);
    ctx.fillStyle = "#38bdf8";
    ctx.fillText(`• Áp suất thử: ${(1 + 4 * Math.abs(Math.cos(t * 0.1))).toFixed(1)} atm`, w * 0.57, 154);
    ctx.fillStyle = "#4ade80";
    ctx.fillText("⇒ Chu kì bán rã T: KHÔNG ĐỔI", w * 0.57, 192);
    ctx.fillText("⇒ Bản chất: Quá trình TỰ PHÁT nội tại", w * 0.57, 218);
  } else if (t < 215) {
    // CHƯƠNG 2: 1 hạt riêng lẻ vs Khay 64 hạt (T = 20 s)
    const localT = t - 105; // 0..110
    const simSec = Math.min(50, (localT / 100) * 45);
    ctx.fillStyle = "#38bdf8";
    ctx.font = "700 16px system-ui, sans-serif";
    ctx.textAlign = "left";
    ctx.fillText("MỘT HẠT NHÂN RIÊNG LẺ vs MẪU 64 HẠT (T = 20 s)", 28, 36);

    // Khung trái: 1 hạt Po-211
    ctx.fillStyle = "rgba(15, 23, 42, 0.8)";
    ctx.strokeStyle = "#475569";
    ctx.fillRect(28, 62, w * 0.36, h - 110);
    ctx.strokeRect(28, 62, w * 0.36, h - 110);
    ctx.fillStyle = "#f8fafc";
    ctx.font = "700 13.5px system-ui, sans-serif";
    ctx.fillText("Theo dõi 1 hạt riêng lẻ:", 44, 88);
    const trialIdx = Math.floor(localT / 22) + 1;
    const trialStops = [7.4, 31.2, 14.8, 42.5, 19.1];
    const targetWait = trialStops[(trialIdx - 1) % trialStops.length] ?? 15;
    const trialElapsed = (localT % 22) * 2.2;
    const decayedSingle = trialElapsed >= targetWait;
    const cx = 28 + w * 0.18;
    const cy = 158;
    const jit = decayedSingle ? 0 : Math.sin(t * 24) * 2.2;
    ctx.beginPath();
    ctx.arc(cx + jit, cy, 22, 0, Math.PI * 2);
    ctx.fillStyle = decayedSingle ? "#64748b" : "#ef4444";
    ctx.fill();
    if (decayedSingle) {
      const fly = Math.min(75, (trialElapsed - targetWait) * 8);
      ctx.beginPath();
      ctx.arc(cx + 26 + fly, cy - fly * 0.35, 8, 0, Math.PI * 2);
      ctx.fillStyle = "#facc15";
      ctx.fill();
    }
    ctx.fillStyle = "#e2e8f0";
    ctx.font = "600 12.5px system-ui, sans-serif";
    ctx.fillText(`Lần thử hạt #${trialIdx}: ${decayedSingle ? `Phân rã lúc ${targetWait}s!` : `Đang chờ ${trialElapsed.toFixed(1)}s…`}`, 44, 218);
    ctx.fillStyle = "#fbbf24";
    ctx.fillText("→ Mỗi hạt phân rã ở thời điểm NGẪU NHIÊN", 44, 244);

    // Khung phải: Lưới 64 hạt (8x8), cố định để ở t=40s còn đúng 20 hạt như câu hỏi nhúng!
    ctx.fillStyle = "rgba(15, 23, 42, 0.8)";
    ctx.fillRect(w * 0.43, 62, w * 0.53, h - 110);
    ctx.strokeRect(w * 0.43, 62, w * 0.53, h - 110);
    let alive64 = 0;
    for (let i = 0; i < 64; i++) {
      // Tạo ngưỡng phân rã tất định giả ngẫu nhiên sao cho tại simSec=40 còn đúng 20 hạt
      const rank = (i * 37 + 11) % 64;
      const decayAt = rank < 31 ? (rank / 31) * 20 : rank < 44 ? 20 + ((rank - 31) / 13) * 20 : 41 + (rank - 44) * 1.5;
      const alive = simSec < decayAt;
      if (alive) alive64++;
      const gx = w * 0.47 + (i % 8) * 26;
      const gy = 112 + Math.floor(i / 8) * 24;
      ctx.beginPath();
      ctx.arc(gx, gy, 8, 0, Math.PI * 2);
      ctx.fillStyle = alive ? "#38bdf8" : "rgba(148,163,184,0.22)";
      ctx.fill();
    }
    ctx.fillStyle = "#f8fafc";
    ctx.font = "700 13.5px system-ui, sans-serif";
    ctx.fillText(`Mẫu 64 hạt (T = 20 s) · t = ${simSec.toFixed(0)} s`, w * 0.46, 88);
    ctx.fillStyle = "#38bdf8";
    ctx.fillText(`Còn lại thực tế: ${alive64}/64 hạt`, w * 0.76, 136);
    ctx.fillStyle = "#a5b4fc";
    ctx.font = "600 12.5px system-ui, sans-serif";
    ctx.fillText(`Kì vọng N₀·2^(−t/T): ${(64 * Math.pow(2, -simSec / 20)).toFixed(1)} hạt`, w * 0.76, 162);
  } else if (t < 325) {
    // CHƯƠNG 3: Đồ thị hàm mũ x = x0*e^(-lambda*t) của mẫu lớn N0 = 1000
    const p = Math.min(1, (t - 215) / 95);
    ctx.fillStyle = "#38bdf8";
    ctx.font = "700 16px system-ui, sans-serif";
    ctx.textAlign = "left";
    ctx.fillText("QUY LUẬT THỐNG KÊ MẪU LỚN: x(t) = x₀·e^(−λt) = x₀·2^(−t/T)", 28, 36);

    const L = 86;
    const Tp = 68;
    const W = w - 140;
    const H = h - 135;
    ctx.strokeStyle = "#64748b";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(L, Tp);
    ctx.lineTo(L, Tp + H);
    ctx.lineTo(L + W, Tp + H);
    ctx.stroke();

    for (let k = 0; k <= 4; k++) {
      const x = L + (W * k) / 4;
      ctx.strokeStyle = "rgba(148,163,184,0.18)";
      ctx.beginPath();
      ctx.moveTo(x, Tp);
      ctx.lineTo(x, Tp + H);
      ctx.stroke();
      ctx.fillStyle = "#cbd5e1";
      ctx.font = "600 12px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(k === 0 ? "0" : `${k}T`, x, Tp + H + 18);
    }
    [1, 0.5, 0.25, 0.125].forEach((f, idx) => {
      const y = Tp + H * (1 - f);
      ctx.strokeStyle = "rgba(148,163,184,0.18)";
      ctx.beginPath();
      ctx.moveTo(L, y);
      ctx.lineTo(L + W, y);
      ctx.stroke();
      ctx.fillStyle = "#cbd5e1";
      ctx.textAlign = "right";
      ctx.fillText(["N₀", "N₀/2", "N₀/4", "N₀/8"][idx] ?? "", L - 8, y + 4);
    });

    // Đường mẫu nhỏ 64 hạt (răng cưa nhẹ)
    const maxK = 4 * p;
    ctx.strokeStyle = "#fb923c";
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let i = 0; i <= 80; i++) {
      const kk = (maxK * i) / 80;
      const wobble = Math.sin(kk * 7.5) * 0.045 * Math.exp(-kk * 0.25);
      const val = Math.max(0, Math.min(1, Math.pow(2, -kk) + wobble));
      const x = L + (W * kk) / 4;
      const y = Tp + H * (1 - val);
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();

    // Đường hàm mũ mẫu lớn N0 = 1000+
    ctx.strokeStyle = "#38bdf8";
    ctx.lineWidth = 3;
    ctx.beginPath();
    for (let i = 0; i <= 120; i++) {
      const kk = (maxK * i) / 120;
      const val = Math.pow(2, -kk);
      const x = L + (W * kk) / 4;
      const y = Tp + H * (1 - val);
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();

    ctx.textAlign = "left";
    ctx.fillStyle = "#fb923c";
    ctx.fillText("— Mẫu nhỏ (64 hạt): dao động quanh kì vọng", L + W * 0.42, Tp + 26);
    ctx.fillStyle = "#38bdf8";
    ctx.fillText("— Tập hợp lớn (N₀ ≫ 1): bám sát N₀·e^(−λt)", L + W * 0.42, Tp + 48);
  } else if (t < 380) {
    // CHƯƠNG 4: H = lambda * N, so sánh T_X = 20s và T_Y = 40s
    ctx.fillStyle = "#38bdf8";
    ctx.font = "700 16px system-ui, sans-serif";
    ctx.textAlign = "left";
    ctx.fillText("HẰNG SỐ PHÓNG XẠ λ = ln2/T & ĐỘ PHÓNG XẠ H = λN (1 Bq = 1 phân rã/s)", 28, 36);

    const boxes = [
      { label: "Mẫu X: T_X = 20 s (chu kì ngắn)", sub: "λ_X = ln2 / 20 ≈ 0,0347 s⁻¹ → H_X LỚN GẤP ĐÔI", x: 55, rate: 2.2, col: "#f43f5e" },
      { label: "Mẫu Y: T_Y = 40 s (chu kì dài gấp đôi)", sub: "λ_Y = ln2 / 40 ≈ 0,0173 s⁻¹ → H_Y BẰNG MỘT NỬA", x: w * 0.53, rate: 1.0, col: "#38bdf8" },
    ];
    boxes.forEach((b) => {
      ctx.fillStyle = "rgba(15, 23, 42, 0.85)";
      ctx.strokeStyle = b.col;
      ctx.lineWidth = 2;
      ctx.fillRect(b.x, 70, w * 0.41, h - 125);
      ctx.strokeRect(b.x, 70, w * 0.41, h - 125);
      ctx.fillStyle = "#f8fafc";
      ctx.font = "700 13.5px system-ui, sans-serif";
      ctx.fillText(b.label, b.x + 16, 98);
      ctx.fillStyle = "#cbd5e1";
      ctx.font = "600 12px system-ui, sans-serif";
      ctx.fillText("Đang có cùng số hạt nhân mẹ N", b.x + 16, 120);

      for (let i = 0; i < 24; i++) {
        const px = b.x + 36 + (i % 6) * 44;
        const py = 152 + Math.floor(i / 6) * 28;
        const flash = Math.sin(t * 5 * b.rate + i * 1.7) > 0.72;
        ctx.beginPath();
        ctx.arc(px, py, flash ? 10 : 6.5, 0, Math.PI * 2);
        ctx.fillStyle = flash ? "#fde047" : b.col;
        ctx.fill();
      }
      ctx.fillStyle = "#fde047";
      ctx.font = "700 12.5px system-ui, sans-serif";
      ctx.fillText(b.sub, b.x + 16, h - 72);
    });
  } else {
    // CHƯƠNG 5: Tia alpha, beta, gamma qua Giấy - Nhôm - Chì & Thời gian - Khoảng cách - Che chắn
    ctx.fillStyle = "#38bdf8";
    ctx.font = "700 16px system-ui, sans-serif";
    ctx.textAlign = "left";
    ctx.fillText("PHÂN BIỆT α, β, γ & NGUYÊN TẮC THỜI GIAN – KHOẢNG CÁCH – CHE CHẮN", 28, 36);

    const barriers = [
      { x: w * 0.34, w: 10, col: "#f8fafc", lbl: "Giấy" },
      { x: w * 0.56, w: 18, col: "#94a3b8", lbl: "Nhôm (vài mm)" },
      { x: w * 0.78, w: 34, col: "#475569", lbl: "Chì dày / Bê tông" },
    ];
    barriers.forEach((b) => {
      ctx.fillStyle = b.col;
      ctx.fillRect(b.x, 72, b.w, 168);
      ctx.fillStyle = "#e2e8f0";
      ctx.font = "600 12px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(b.lbl, b.x + b.w / 2, 258);
    });

    const rays = [
      { y: 105, stopX: w * 0.34, col: "#ef4444", name: "Tia α (⁴₂He, +2e)" },
      { y: 156, stopX: w * 0.56, col: "#38bdf8", name: "Tia β (e⁻/e⁺)" },
      { y: 207, stopX: w * 0.78 + 34, col: "#c084fc", name: "Tia γ (photon)" },
    ];
    rays.forEach((r) => {
      ctx.textAlign = "left";
      ctx.fillStyle = r.col;
      ctx.font = "700 13px system-ui, sans-serif";
      ctx.fillText(r.name, 34, r.y - 10);
      ctx.strokeStyle = r.col;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(34, r.y);
      ctx.lineTo(r.stopX, r.y);
      ctx.stroke();
      if (r.name.includes("γ")) {
        // Tia gamma vẫn lọt qua chì một phần rất yếu
        ctx.strokeStyle = "rgba(192, 132, 252, 0.3)";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(r.stopX, r.y);
        ctx.lineTo(w - 35, r.y);
        ctx.stroke();
      }
    });

    ctx.fillStyle = "#fde047";
    ctx.font = "700 13px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(
      "An toàn bức xạ mức chương trình: Giảm THỜI GIAN · Tăng KHOẢNG CÁCH (1/d²) · CHE CHẮN phù hợp",
      w / 2,
      h - 54,
    );
  }
}

export function B23DualVideoPlayer({
  teacherVideoChoice,
  defaultTab,
  answers,
  onRecordAnswer,
}: B23DualVideoPlayerProps) {
  const [selectedTab, setSelectedTab] = useState<"anim2d" | "webmp4">(
    defaultTab ?? (teacherVideoChoice === "webmp4" ? "webmp4" : "anim2d"),
  );
  const activeMode: "anim2d" | "webmp4" =
    teacherVideoChoice === "both" ? selectedTab : teacherVideoChoice;

  // Trạng thái trình phát hoạt hình 2D
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [animPlaying, setAnimPlaying] = useState(false);
  const [animTime, setAnimTime] = useState(0);
  const [animSpeed, setAnimSpeed] = useState<1 | 2 | 4>(1);

  // Trạng thái trình phát MP4 sẵn có trong web
  const videoRef = useRef<HTMLVideoElement>(null);
  const [mp4Duration, setMp4Duration] = useState(93.7);
  const [mp4Time, setMp4Time] = useState(0);

  // Trạng thái hộp thoại câu hỏi nhúng
  const [activeQuestion, setActiveQuestion] = useState<EmbeddedQuestionSpec | null>(null);
  const [pickedOption, setPickedOption] = useState<number | null>(null);
  const [reasonNote, setReasonNote] = useState("");
  const [feedback, setFeedback] = useState<{ readonly ok: boolean; readonly text: string } | null>(
    null,
  );

  const nextUnanswered = B23_EMBEDDED_VIDEO_QUESTIONS.find((q) => !answers[q.id]?.done) ?? null;

  // Vòng lặp hoạt hình 2D 60fps
  useEffect(() => {
    if (activeMode !== "anim2d") return;
    const cv = canvasRef.current;
    if (!cv) return;
    const ctx = cv.getContext("2d");
    if (!ctx) return;
    draw2DCinemaFrame(ctx, cv.width, cv.height, animTime);
  }, [activeMode, animTime]);

  useEffect(() => {
    if (activeMode !== "anim2d" || !animPlaying || activeQuestion) return;
    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = ((now - last) / 1000) * animSpeed;
      last = now;
      setAnimTime((prev) => {
        const nextT = Math.min(ANIM_TOTAL_SEC, prev + dt);
        if (nextUnanswered && nextT >= nextUnanswered.animTimeSec) {
          setAnimPlaying(false);
          setActiveQuestion(nextUnanswered);
          setPickedOption(null);
          setFeedback(null);
          return nextUnanswered.animTimeSec;
        }
        if (nextT >= ANIM_TOTAL_SEC) {
          setAnimPlaying(false);
        }
        return nextT;
      });
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [activeMode, animPlaying, animSpeed, activeQuestion, nextUnanswered]);

  const currentCaption =
    ANIM_CAPTIONS.find((c) => animTime >= c.from && animTime < c.to) ??
    ANIM_CAPTIONS[ANIM_CAPTIONS.length - 1];

  const openQuestionModal = (q: EmbeddedQuestionSpec) => {
    setAnimPlaying(false);
    videoRef.current?.pause();
    setActiveQuestion(q);
    setPickedOption(null);
    setReasonNote("");
    setFeedback(null);
  };

  const handleSubmitEmbeddedAnswer = () => {
    if (!activeQuestion || pickedOption === null) return;
    const ok = pickedOption === activeQuestion.correctIdx;
    onRecordAnswer(activeQuestion.id, ok, reasonNote.trim() || undefined);
    setFeedback({
      ok,
      text: ok
        ? `✓ Chính xác! ${activeQuestion.explanation}`
        : `✗ Chưa đúng. Gợi ý: ${activeQuestion.explanation}`,
    });
  };

  const handleContinueAfterQuestion = () => {
    const finishedQ = activeQuestion;
    setActiveQuestion(null);
    setFeedback(null);
    setPickedOption(null);
    if (activeMode === "anim2d" && finishedQ) {
      setAnimTime(Math.min(ANIM_TOTAL_SEC, finishedQ.animTimeSec + 0.3));
      setAnimPlaying(true);
    } else if (activeMode === "webmp4" && videoRef.current && finishedQ) {
      videoRef.current.currentTime = finishedQ.mp4TimeSec + 0.15;
      const p = videoRef.current.play();
      if (p && p.catch) p.catch(() => {});
    }
  };

  const answeredCount = B23_EMBEDDED_VIDEO_QUESTIONS.filter((q) => answers[q.id]?.done).length;

  return (
    <section
      id="b23-video-player"
      style={{
        background: "#ffffff",
        border: "2px solid #203090",
        borderRadius: "10px",
        padding: "16px",
        display: "flex",
        flexDirection: "column",
        gap: "12px",
        boxShadow: "0 4px 14px rgba(32, 48, 144, 0.08)",
      }}
    >
      {/* Tiêu đề & Thanh chọn giữa 2 Video */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "flex-start",
          flexWrap: "wrap",
          gap: "10px",
        }}
      >
        <div>
          <span
            style={{
              display: "inline-block",
              background: "#e0f2fe",
              color: "#0369a1",
              fontSize: "11.5px",
              fontWeight: 700,
              padding: "2px 8px",
              borderRadius: "999px",
              marginBottom: "4px",
            }}
          >
            TRƯỚC GIỜ HỌC · VIDEO CÓ CÂU HỎI NHÚNG ({answeredCount}/4 CÂU ĐÃ HOÀN THÀNH)
          </span>
          <h3 style={{ margin: 0, fontSize: "16px", color: "#0f172a" }}>
            Xem video &amp; trả lời 4 câu hỏi nhúng (tự động dừng tại các mốc kiến thức)
          </h3>
        </div>

        {teacherVideoChoice === "both" ? (
          <div
            role="tablist"
            aria-label="Chọn phiên bản video học tập"
            style={{ display: "flex", gap: "6px", flexWrap: "wrap" }}
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeMode === "anim2d"}
              onClick={() => {
                videoRef.current?.pause();
                setSelectedTab("anim2d");
              }}
              style={{
                padding: "7px 12px",
                borderRadius: "8px",
                border: activeMode === "anim2d" ? "2px solid #203090" : "1px solid #cbd5e1",
                background: activeMode === "anim2d" ? "#203090" : "#f8fafc",
                color: activeMode === "anim2d" ? "#ffffff" : "#1e293b",
                fontSize: "12.5px",
                fontWeight: 700,
                cursor: "pointer",
              }}
            >
              🎬 Video 1: Phim hoạt hình 2D (7′40″ · 5 chương)
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeMode === "webmp4"}
              onClick={() => {
                setAnimPlaying(false);
                setSelectedTab("webmp4");
              }}
              style={{
                padding: "7px 12px",
                borderRadius: "8px",
                border: activeMode === "webmp4" ? "2px solid #203090" : "1px solid #cbd5e1",
                background: activeMode === "webmp4" ? "#203090" : "#f8fafc",
                color: activeMode === "webmp4" ? "#ffffff" : "#1e293b",
                fontSize: "12.5px",
                fontWeight: 700,
                cursor: "pointer",
              }}
            >
              🎥 Video 2: Video thuyết minh sẵn trong Web (MP4)
            </button>
          </div>
        ) : (
          <span
            style={{
              fontSize: "12px",
              fontWeight: 600,
              color: "#475569",
              background: "#f1f5f9",
              padding: "5px 10px",
              borderRadius: "6px",
            }}
          >
            Giáo viên đã chọn:{" "}
            {activeMode === "anim2d"
              ? "Phim hoạt hình 2D tương tác (7′40″)"
              : "Video thuyết minh có sẵn trong Web"}
          </span>
        )}
      </div>

      {/* Khung trình phát chính + Lớp phủ câu hỏi nhúng */}
      <div
        style={{
          position: "relative",
          borderRadius: "10px",
          overflow: "hidden",
          background: "#0b132b",
          border: "1px solid #1e293b",
        }}
      >
        {activeMode === "anim2d" ? (
          <div>
            <canvas
              ref={canvasRef}
              width={860}
              height={340}
              style={{ width: "100%", height: "auto", display: "block" }}
              aria-label="Phim hoạt hình 2D Hiện tượng phóng xạ có câu hỏi nhúng"
            />
            {/* Thanh phụ đề tiếng Việt */}
            <div
              style={{
                background: "rgba(9, 14, 34, 0.94)",
                color: "#f8fafc",
                padding: "10px 14px",
                borderTop: "1px solid #1e293b",
              }}
            >
              <div style={{ fontSize: "11.5px", fontWeight: 700, color: "#38bdf8" }}>
                {currentCaption?.chapter}
              </div>
              <div style={{ fontSize: "13.5px", marginTop: "2px", lineHeight: 1.45 }}>
                {currentCaption?.subtitle}
              </div>
            </div>
            {/* Thanh điều khiển hoạt hình 2D */}
            <div
              style={{
                background: "#0f172a",
                padding: "9px 14px",
                display: "flex",
                alignItems: "center",
                gap: "10px",
                flexWrap: "wrap",
                color: "#e2e8f0",
                fontSize: "12.5px",
              }}
            >
              <button
                type="button"
                onClick={() => setAnimPlaying((p) => !p)}
                style={{
                  padding: "6px 14px",
                  borderRadius: "7px",
                  border: "none",
                  background: "#38bdf8",
                  color: "#082f49",
                  fontWeight: 700,
                  cursor: "pointer",
                }}
              >
                {animPlaying ? "⏸ Tạm dừng" : "▶ Phát hoạt hình 2D"}
              </button>
              <span style={{ fontVariantNumeric: "tabular-nums" }}>
                {fmtClock(animTime)} / {fmtClock(ANIM_TOTAL_SEC)}
              </span>
              <input
                type="range"
                min={0}
                max={ANIM_TOTAL_SEC}
                step={1}
                value={Math.floor(animTime)}
                aria-label="Thanh thời gian phim hoạt hình 2D"
                onChange={(e) => {
                  const target = Number(e.target.value);
                  if (nextUnanswered && target > nextUnanswered.animTimeSec) {
                    setAnimTime(nextUnanswered.animTimeSec);
                    openQuestionModal(nextUnanswered);
                  } else {
                    setAnimTime(target);
                  }
                }}
                style={{ flex: 1, minWidth: "140px" }}
              />
              <label style={{ display: "inline-flex", alignItems: "center", gap: "4px" }}>
                <span>Tốc độ:</span>
                <select
                  value={animSpeed}
                  onChange={(e) => setAnimSpeed(Number(e.target.value) as 1 | 2 | 4)}
                  style={{
                    background: "#1e293b",
                    color: "#fff",
                    border: "1px solid #475569",
                    borderRadius: "5px",
                    padding: "3px 6px",
                  }}
                >
                  <option value={1}>1×</option>
                  <option value={2}>2×</option>
                  <option value={4}>4×</option>
                </select>
              </label>
            </div>
          </div>
        ) : (
          <div>
            <video
              ref={videoRef}
              controls
              playsInline
              preload="metadata"
              poster="/videos/nuclear-lessons/b23.jpg"
              src="/videos/nuclear-lessons/b23.mp4"
              style={{ width: "100%", maxHeight: "460px", display: "block", background: "#000" }}
              onLoadedMetadata={(e) => {
                if (e.currentTarget.duration) setMp4Duration(e.currentTarget.duration);
              }}
              onTimeUpdate={(e) => {
                const cur = e.currentTarget.currentTime;
                setMp4Time(cur);
                if (!activeQuestion && nextUnanswered && cur >= nextUnanswered.mp4TimeSec) {
                  e.currentTarget.pause();
                  openQuestionModal(nextUnanswered);
                }
              }}
              onSeeking={(e) => {
                if (nextUnanswered && e.currentTarget.currentTime > nextUnanswered.mp4TimeSec + 0.25) {
                  e.currentTarget.currentTime = Math.max(0, nextUnanswered.mp4TimeSec - 0.1);
                }
              }}
            >
              <track
                kind="captions"
                srcLang="vi"
                label="Tiếng Việt"
                src="/videos/nuclear-lessons/b23.vi.vtt"
                default
              />
            </video>
            <div
              style={{
                background: "#0f172a",
                color: "#cbd5e1",
                padding: "8px 14px",
                fontSize: "12px",
                display: "flex",
                justifyContent: "space-between",
                flexWrap: "wrap",
                gap: "8px",
              }}
            >
              <span>
                Giọng đọc tổng hợp tiếng Việt (Kim Thanh) · Phụ đề tiếng Việt · Tiến độ{" "}
                {fmtClock(mp4Time)} / {fmtClock(mp4Duration)}
              </span>
              <span>Không thể tua vượt qua mốc câu hỏi nhúng chưa trả lời</span>
            </div>
          </div>
        )}

        {/* Lớp phủ câu hỏi nhúng ngay trên khung video */}
        {activeQuestion && (
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Câu hỏi nhúng trong video"
            style={{
              position: "absolute",
              inset: 0,
              background: "rgba(10, 16, 38, 0.92)",
              padding: "16px",
              overflowY: "auto",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <div
              style={{
                background: "#ffffff",
                color: "#0f172a",
                borderRadius: "12px",
                padding: "16px 18px",
                maxWidth: "620px",
                width: "100%",
                boxShadow: "0 10px 30px rgba(0,0,0,0.35)",
              }}
            >
              <div style={{ fontSize: "12px", fontWeight: 700, color: "#203090", marginBottom: "4px" }}>
                ⏸ VIDEO TẠM DỪNG · CÂU HỎI NHÚNG TƯƠNG TÁC
              </div>
              <p style={{ margin: "0 0 10px", fontSize: "14.5px", fontWeight: 700, lineHeight: 1.45 }}>
                {activeQuestion.prompt}
              </p>
              <div style={{ display: "grid", gap: "6px" }}>
                {activeQuestion.options.map((opt, idx) => (
                  <label
                    key={opt}
                    style={{
                      display: "flex",
                      gap: "8px",
                      alignItems: "flex-start",
                      padding: "8px 10px",
                      borderRadius: "8px",
                      border:
                        pickedOption === idx ? "1.5px solid #203090" : "1px solid #cbd5e1",
                      background: pickedOption === idx ? "#eef2ff" : "#ffffff",
                      fontSize: "13.5px",
                      cursor: "pointer",
                    }}
                  >
                    <input
                      type="radio"
                      name={`b23-vq-${activeQuestion.id}`}
                      checked={pickedOption === idx}
                      onChange={() => setPickedOption(idx)}
                      style={{ marginTop: "3px" }}
                    />
                    <span>{opt}</span>
                  </label>
                ))}
              </div>

              {activeQuestion.askShortReason && (
                <label style={{ display: "block", marginTop: "8px", fontSize: "12.5px", fontWeight: 600 }}>
                  Giải thích ngắn theo cách hiểu của em (không bắt buộc):
                  <input
                    type="text"
                    value={reasonNote}
                    onChange={(e) => setReasonNote(e.target.value)}
                    placeholder="Ví dụ: Vì mỗi hạt phân rã độc lập, ngẫu nhiên nên mẫu nhỏ có dao động…"
                    style={{
                      display: "block",
                      width: "100%",
                      marginTop: "4px",
                      padding: "6px 10px",
                      borderRadius: "6px",
                      border: "1px solid #94a3b8",
                      fontSize: "13px",
                    }}
                  />
                </label>
              )}

              {feedback && (
                <div
                  style={{
                    marginTop: "10px",
                    padding: "8px 12px",
                    borderRadius: "8px",
                    background: feedback.ok ? "#dcfce7" : "#fee2e2",
                    color: feedback.ok ? "#14532d" : "#7f1d1d",
                    fontSize: "13px",
                    fontWeight: 600,
                  }}
                >
                  {feedback.text}
                </div>
              )}

              <div style={{ display: "flex", gap: "8px", marginTop: "12px", flexWrap: "wrap" }}>
                {!answers[activeQuestion.id]?.done ? (
                  <button
                    type="button"
                    disabled={pickedOption === null}
                    onClick={handleSubmitEmbeddedAnswer}
                    style={{
                      padding: "7px 15px",
                      borderRadius: "8px",
                      border: "none",
                      background: pickedOption === null ? "#94a3b8" : "#203090",
                      color: "#ffffff",
                      fontWeight: 700,
                      fontSize: "13px",
                      cursor: pickedOption === null ? "not-allowed" : "pointer",
                    }}
                  >
                    Kiểm tra đáp án
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={handleContinueAfterQuestion}
                    style={{
                      padding: "7px 15px",
                      borderRadius: "8px",
                      border: "none",
                      background: "#16a34a",
                      color: "#ffffff",
                      fontWeight: 700,
                      fontSize: "13px",
                      cursor: "pointer",
                    }}
                  >
                    Xem tiếp video ▶
                  </button>
                )}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Dải 4 mốc câu hỏi nhúng để bấm ôn lại nhanh */}
      <div style={{ display: "flex", gap: "8px", flexWrap: "wrap", alignItems: "center" }}>
        <span style={{ fontSize: "12px", fontWeight: 700, color: "#475569" }}>
          4 chặng câu hỏi nhúng:
        </span>
        {B23_EMBEDDED_VIDEO_QUESTIONS.map((q, idx) => {
          const done = Boolean(answers[q.id]?.done);
          const unlocked = idx === 0 || Boolean(answers[B23_EMBEDDED_VIDEO_QUESTIONS[idx - 1].id]?.done);
          return (
            <button
              key={q.id}
              type="button"
              disabled={!unlocked}
              onClick={() => openQuestionModal(q)}
              style={{
                padding: "4px 10px",
                borderRadius: "999px",
                border: done ? "1px solid #16a34a" : "1px solid #cbd5e1",
                background: done ? "#dcfce7" : unlocked ? "#f8fafc" : "#f1f5f9",
                color: done ? "#166534" : unlocked ? "#0f172a" : "#94a3b8",
                fontSize: "12px",
                fontWeight: 600,
                cursor: unlocked ? "pointer" : "not-allowed",
              }}
            >
              {done ? "✓ " : "○ "}Chặng {idx + 1} (
              {activeMode === "anim2d" ? fmtClock(q.animTimeSec) : fmtClock(q.mp4TimeSec)})
            </button>
          );
        })}
      </div>
    </section>
  );
}
