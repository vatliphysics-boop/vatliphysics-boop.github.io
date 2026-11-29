"use client";

/**
 * ShieldingPovAndSigns — Modular SGK & ISO 21482 radiation warning sign cards
 * and backlit LCD Dose-Rate Survey Meter POV overlay (`μSv/h` & `CPM`).
 */

import type { ShieldingSafetyEvaluation } from "../../physics/shielding-bench-engine";

export function SgkRadiationWarningSignsRow() {
  return (
    <div
      data-testid="sgk-radiation-warning-signs"
      style={{
        display: "grid",
        gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 275px), 1fr))",
        gap: "12px",
      }}
    >
      <div style={{ display: "flex", gap: "12px", alignItems: "center", padding: "10px 12px", borderRadius: "10px", background: "#fffbeb", border: "1.5px solid #f59e0b" }}>
        <svg width="64" height="58" viewBox="0 0 100 90" role="img" aria-label="Biển cảnh báo khu vực có bức xạ ion hóa hình tam giác vàng ba cánh quạt đen" style={{ flexShrink: 0 }}>
          <polygon points="50,6 94,84 6,84" fill="#facc15" stroke="#0f172a" strokeWidth="5" strokeLinejoin="round" />
          <circle cx="50" cy="57" r="5" fill="#0f172a" />
          <path d="M50,57 L36,35 A24,24 0 0,1 64,35 Z" fill="#0f172a" />
          <path d="M50,57 L74,58 A24,24 0 0,1 60,78 Z" fill="#0f172a" />
          <path d="M50,57 L40,78 A24,24 0 0,1 26,58 Z" fill="#0f172a" />
          <circle cx="50" cy="57" r="8" fill="none" stroke="#facc15" strokeWidth="2.6" />
        </svg>
        <div style={{ fontSize: "12.5px", lineHeight: 1.45, color: "#78350f" }}>
          <strong style={{ display: "block", color: "#92400e", fontSize: "13px" }}>
            Biển cảnh báo bức xạ ion hóa (Nền vàng – 3 cánh quạt)
          </strong>
          Cảnh báo khu vực, phòng thí nghiệm hoặc bình chứa có nguồn phóng xạ; tuân thủ quy định kiểm soát liều và khoảng cách.
        </div>
      </div>

      <div style={{ display: "flex", gap: "12px", alignItems: "center", padding: "10px 12px", borderRadius: "10px", background: "#fef2f2", border: "1.5px solid #ef4444" }}>
        <svg width="64" height="58" viewBox="0 0 100 90" role="img" aria-label="Biển cảnh báo bổ sung nguồn phóng xạ nguy hiểm ISO 21482 nền đỏ có biểu tượng bức xạ, đầu lâu xương chéo và người chạy ra xa" style={{ flexShrink: 0 }}>
          <polygon points="50,6 94,84 6,84" fill="#dc2626" stroke="#0f172a" strokeWidth="5" strokeLinejoin="round" />
          <line x1="22" y1="54" x2="78" y2="54" stroke="#0f172a" strokeWidth="2.5" />
          <circle cx="50" cy="34" r="3.5" fill="#0f172a" />
          <path d="M50,34 L42,22 A14,14 0 0,1 58,22 Z" fill="#0f172a" />
          <path d="M50,34 L63,35 A14,14 0 0,1 55,46 Z" fill="#0f172a" />
          <path d="M50,34 L45,46 A14,14 0 0,1 37,35 Z" fill="#0f172a" />
          <line x1="41" y1="47" x2="34" y2="52" stroke="#0f172a" strokeWidth="2" />
          <line x1="59" y1="47" x2="66" y2="52" stroke="#0f172a" strokeWidth="2" />
          <circle cx="33" cy="66" r="6" fill="#0f172a" />
          <circle cx="31" cy="65" r="1.4" fill="#dc2626" />
          <circle cx="35" cy="65" r="1.4" fill="#dc2626" />
          <line x1="24" y1="74" x2="42" y2="80" stroke="#0f172a" strokeWidth="2.4" />
          <line x1="42" y1="74" x2="24" y2="80" stroke="#0f172a" strokeWidth="2.4" />
          <circle cx="62" cy="61" r="3.2" fill="#0f172a" />
          <path d="M57,67 L63,66 L67,72 M61,66 L58,74 L53,79 M61,72 L66,79" stroke="#0f172a" strokeWidth="2.4" fill="none" strokeLinecap="round" />
          <path d="M70,76 L82,76 M78,72 L83,76 L78,80" stroke="#0f172a" strokeWidth="2.5" fill="none" />
        </svg>
        <div style={{ fontSize: "12.5px", lineHeight: 1.45, color: "#7f1d1d" }}>
          <strong style={{ display: "block", color: "#991b1b", fontSize: "13px" }}>
            Biển bổ sung nguồn nguy hiểm (ISO 21482 – Nền đỏ)
          </strong>
          Cảnh báo trực tiếp trên vỏ nguồn hoạt độ rất cao:{" "}
          <strong>Nguy hiểm chết người — Tuyệt đối không tháo mở, rời xa ngay lập tức!</strong>
        </div>
      </div>
    </div>
  );
}

export function ShieldingSurveyMeterPovOverlay({
  evaluation,
}: {
  readonly evaluation: ShieldingSafetyEvaluation;
}) {
  const alarmColor =
    evaluation.safetyLevel === "safe"
      ? "#22c55e"
      : evaluation.safetyLevel === "caution"
        ? "#f59e0b"
        : "#ef4444";
  const barRatio = Math.min(1, Math.log10(1 + evaluation.totalDoseRateUsvPerH) / 2.6);

  return (
    <div style={{ display: "grid", gap: "6px", fontFamily: "ui-monospace, SFMono-Regular, Menlo, monospace", fontSize: "11px" }}>
      <div style={{ padding: "7px 9px", background: "#05141e", border: `1.5px solid ${alarmColor}`, borderRadius: "6px", display: "grid", gap: "4px" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <span style={{ fontSize: "9.5px", color: "#94a3b8", fontWeight: 700 }}>SUẤT LIỀU TƯƠNG ĐƯƠNG Ḑ</span>
          <span style={{ display: "inline-flex", alignItems: "center", gap: "4px", fontSize: "9.5px", fontWeight: 800, color: alarmColor }}>
            ● {evaluation.safetyLevel === "safe" ? "ALARA OK" : evaluation.safetyLevel === "caution" ? "CẢNH BÁO" : "BÁO ĐỘNG"}
          </span>
        </div>
        <div style={{ fontSize: "19px", fontWeight: 800, color: "#38bdf8" }}>
          {evaluation.totalDoseRateUsvPerH.toFixed(2)} <span style={{ fontSize: "12px" }}>µSv/h</span>
        </div>
        <div style={{ height: "6px", background: "#1e293b", borderRadius: "3px", overflow: "hidden" }}>
          <div style={{ width: `${barRatio * 100}%`, height: "100%", background: alarmColor }} />
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", color: "#fde047", fontSize: "10.5px", fontWeight: 700 }}>
          <span>{Math.round(evaluation.meanCpm)} CPM</span>
          <span style={{ color: "#6ee7b7" }}>D = {evaluation.accumulatedDoseUsv.toFixed(2)} µSv</span>
        </div>
      </div>
    </div>
  );
}
