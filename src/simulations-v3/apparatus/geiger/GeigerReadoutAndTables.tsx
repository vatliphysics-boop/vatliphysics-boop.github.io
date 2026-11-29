"use client";

/**
 * GeigerReadoutAndTables — Signal-path part selector & live digital counter/timer controls (< 260 lines).
 */

import type { CSSProperties } from "react";
import type { ApparatusComponent } from "../../core/types";
import {
  GEIGER_SIGNAL_PATH_PARTS,
  type GeigerMeasurementStatus,
  type GeigerSavedRun,
} from "./parts";
import { GeigerComparisonTables } from "./GeigerTables";

const ACTION_BTN: CSSProperties = {
  padding: "9px 15px",
  minHeight: "42px",
  fontSize: "13.5px",
  fontWeight: 700,
  borderRadius: "8px",
};

export function GeigerSignalPathBar({
  selectedPartId,
  selectedComponent,
  showPins,
  onTogglePins,
  onSelectPart,
  onClearPart,
}: {
  readonly selectedPartId: string | null;
  readonly selectedComponent: ApparatusComponent | undefined;
  readonly showPins: boolean;
  readonly onTogglePins: (next: boolean) => void;
  readonly onSelectPart: (partId: string) => void;
  readonly onClearPart: () => void;
}) {
  return (
    <div style={{ padding: "12px 14px", background: "#f8fafc", border: "1px solid #cbd5e1", borderRadius: "10px" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "8px", marginBottom: "8px" }}>
        <div style={{ fontSize: "14px", fontWeight: 700, color: "#0f172a" }}>
          Cấu tạo &amp; đường đi tín hiệu bộ đếm Geiger–Müller (Hình 23.2 SGK tr. 105) — chạm bộ phận để xem tên &amp; chức năng:
        </div>
        <label style={{ display: "inline-flex", alignItems: "center", gap: "6px", fontSize: "12px", color: "#334155", cursor: "pointer" }}>
          <input type="checkbox" checked={showPins} onChange={(e) => onTogglePins(e.target.checked)} />
          Hiện nhãn đường tín hiệu trên mô hình
        </label>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))", gap: "8px" }}>
        {GEIGER_SIGNAL_PATH_PARTS.map((item) => {
          const active = selectedPartId === item.partId;
          return (
            <button
              key={item.partId}
              type="button"
              aria-pressed={active}
              data-geiger-part-btn={item.partId}
              onClick={() => onSelectPart(item.partId)}
              style={{
                minHeight: "46px",
                padding: "8px 10px",
                borderRadius: "8px",
                border: active ? "2px solid #0f62fe" : "1px solid #94a3b8",
                background: active ? "#edf5ff" : "#ffffff",
                color: active ? "#002d9c" : "#0f172a",
                fontSize: "12.5px",
                fontWeight: 700,
                cursor: "pointer",
                textAlign: "left",
              }}
            >
              <span>{item.shortBadge}</span>
              <span style={{ display: "block", fontSize: "11px", fontWeight: 500, color: active ? "#0f62fe" : "#475569", marginTop: "2px" }}>
                {item.signalCue}
              </span>
            </button>
          );
        })}
      </div>

      {selectedComponent ? (
        <div
          role="status"
          data-geiger-selected-part-card={selectedComponent.id}
          style={{
            marginTop: "10px",
            padding: "12px 14px",
            background: "#eff6ff",
            border: "1.5px solid #3b82f6",
            borderRadius: "8px",
            fontSize: "13.5px",
            lineHeight: 1.55,
            color: "#0f172a",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "flex-start",
            gap: "12px",
          }}
        >
          <div>
            <strong style={{ color: "#1d4ed8", fontSize: "14px" }}>Đang chọn: {selectedComponent.nameVi}</strong>{" "}
            <span style={{ fontSize: "12px", color: "#475569", fontStyle: "italic" }}>({selectedComponent.nameEn})</span>
            <div style={{ marginTop: "4px" }}>{selectedComponent.role}</div>
          </div>
          <button
            type="button"
            onClick={onClearPart}
            style={{ padding: "5px 10px", fontSize: "12px", borderRadius: "6px", border: "1px solid #93c5fd", background: "#ffffff", color: "#1e3a8a", cursor: "pointer", minHeight: "32px" }}
          >
            Bỏ chọn
          </button>
        </div>
      ) : (
        <div style={{ marginTop: "10px", padding: "8px 12px", background: "#ffffff", border: "1px dashed #cbd5e1", borderRadius: "6px", fontSize: "12.5px", color: "#475569" }}>
          Đường đi tín hiệu: <strong>Mẫu phóng xạ (1)</strong> → tia làm ion hóa khí trong <strong>Ống đếm GM (2)</strong> → <strong>Đầu nối BNC ra (OUT)</strong> → <strong>Dây cáp tín hiệu đồng trục</strong> → <strong>Đầu nối BNC vào (SIGNAL IN)</strong> → <strong>Bộ đếm tăng màn hình +1</strong> trong cửa sổ <strong>Bộ định thời 5,0 giây</strong>.
        </div>
      )}
    </div>
  );
}

export function GeigerReadoutAndTables({
  displayedPulses,
  formattedReadout,
  effectiveElapsedSec,
  activeDuration,
  effectiveStatus,
  isPulseFlashing,
  currentWindowSaved,
  savedRuns,
  hasTwoSavedRuns,
  onResetCounter,
  onStartMeasure5s,
  onSaveCurrentRun,
  onRemeasureNewWindow,
  onClearSavedRuns,
}: {
  readonly displayedPulses: number;
  readonly formattedReadout: string;
  readonly effectiveElapsedSec: number;
  readonly activeDuration: number;
  readonly effectiveStatus: GeigerMeasurementStatus;
  readonly isPulseFlashing: boolean;
  readonly currentWindowSaved: boolean;
  readonly savedRuns: readonly GeigerSavedRun[];
  readonly hasTwoSavedRuns: boolean;
  readonly onResetCounter: () => void;
  readonly onStartMeasure5s: () => void;
  readonly onSaveCurrentRun: () => void;
  readonly onRemeasureNewWindow: () => void;
  readonly onClearSavedRuns: () => void;
}) {
  const busy = effectiveStatus === "measuring";
  const canSave = effectiveStatus === "completed" && !currentWindowSaved;

  return (
    <>
      <div
        data-testid="geiger-live-readout-panel"
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 260px), 1fr))",
          gap: "14px",
          padding: "16px",
          background: "#0f172a",
          color: "#f8fafc",
          borderRadius: "10px",
          border: "1px solid #334155",
          alignItems: "center",
        }}
      >
        <div style={{ display: "flex", gap: "14px", alignItems: "center", flexWrap: "wrap", fontVariantNumeric: "tabular-nums" }}>
          <div style={{ padding: "10px 16px", background: "#020617", border: isPulseFlashing ? "2px solid #4ade80" : "2px solid #38bdf8", borderRadius: "8px", minWidth: "150px", textAlign: "center" }}>
            <div style={{ fontSize: "11px", fontWeight: 700, color: "#94a3b8", textTransform: "uppercase" }}>Số đọc trên bộ đếm</div>
            <div
              data-testid="geiger-screen-pulse-count"
              data-geiger-pulses={displayedPulses}
              style={{ fontSize: "32px", fontFamily: "ui-monospace, SFMono-Regular, Menlo, monospace", fontWeight: 800, color: isPulseFlashing ? "#86efac" : "#fb7185", letterSpacing: "2px", lineHeight: 1.2 }}
            >
              {formattedReadout}
            </div>
            <div style={{ fontSize: "12px", fontWeight: 700, color: "#fde047" }}>{displayedPulses} xung ghi nhận</div>
          </div>

          <div style={{ padding: "10px 14px", background: "#020617", border: "1.5px solid #f59e0b", borderRadius: "8px", minWidth: "142px", textAlign: "center" }}>
            <div style={{ fontSize: "11px", fontWeight: 700, color: "#fde68a", textTransform: "uppercase" }}>Bộ định thời cửa sổ</div>
            <div data-testid="geiger-timer-value" style={{ fontSize: "24px", fontFamily: "ui-monospace, SFMono-Regular, Menlo, monospace", fontWeight: 800, color: "#38bdf8", lineHeight: 1.35 }}>
              {effectiveElapsedSec.toFixed(1)} / {activeDuration.toFixed(1)} s
            </div>
            <div style={{ fontSize: "11.5px", color: "#cbd5e1" }}>
              {busy ? "Đang mở cổng đếm..." : effectiveStatus === "completed" ? "Đã đóng cổng 5,0 giây" : "Đã đặt về 0,0 giây"}
            </div>
          </div>
        </div>

        <div style={{ display: "grid", gap: "10px" }}>
          <div style={{ fontSize: "12.5px", color: "#bae6fd", fontWeight: 600 }}>
            Quy trình đo: <strong>1. Đặt lại bộ đếm</strong> → <strong>2. Bấm đo 5 giây</strong> → <strong>3. Đọc số xung &amp; Lưu lượt</strong> → <strong>4. Đo lại</strong>
          </div>
          <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
            <button
              type="button"
              data-geiger-reset-btn
              onClick={onResetCounter}
              disabled={busy}
              style={{ ...ACTION_BTN, border: "1px solid #94a3b8", background: "#1e293b", color: "#f8fafc", cursor: busy ? "not-allowed" : "pointer", opacity: busy ? 0.6 : 1 }}
            >
              Đặt lại bộ đếm
            </button>
            <button
              type="button"
              data-geiger-measure-btn
              onClick={onStartMeasure5s}
              disabled={busy}
              style={{ ...ACTION_BTN, border: "none", background: busy ? "#0369a1" : "#2563eb", color: "#ffffff", cursor: busy ? "not-allowed" : "pointer" }}
            >
              {busy ? "Đang đo 5 giây..." : "Bấm đo 5 giây"}
            </button>
            <button
              type="button"
              data-geiger-save-run-btn
              onClick={onSaveCurrentRun}
              disabled={!canSave}
              style={{ ...ACTION_BTN, border: "none", background: canSave ? "#16a34a" : "#475569", color: "#ffffff", cursor: canSave ? "pointer" : "not-allowed" }}
            >
              {currentWindowSaved ? "✓ Đã lưu lượt này" : "Lưu lượt"}
            </button>
            <button
              type="button"
              data-geiger-remeasure-btn
              onClick={onRemeasureNewWindow}
              disabled={busy}
              style={{ ...ACTION_BTN, border: "1.5px solid #38bdf8", background: "rgba(14, 165, 233, 0.18)", color: "#e0f2fe", cursor: busy ? "not-allowed" : "pointer", opacity: busy ? 0.6 : 1 }}
            >
              Đo lại
            </button>
          </div>
        </div>
      </div>

      <div
        role="note"
        data-testid="geiger-unit-distinction-note"
        style={{ padding: "11px 14px", background: "#fffbeb", border: "1px solid #f59e0b", borderLeft: "4px solid #d97706", borderRadius: "8px", fontSize: "13px", lineHeight: 1.55, color: "#78350f" }}
      >
        <strong>Lưu ý bản chất số đọc của máy:</strong> Số hiển thị trên màn hình là <strong>số xung ghi nhận trong cửa sổ đo</strong> (ví dụ <code>5,0 giây</code>, có thể bằng <code>0, 1, 2, 3… xung</code> tùy sự phóng xạ ngẫu nhiên). Đại lượng <strong>Độ phóng xạ (hoạt độ) H</strong> của toàn bộ nguồn có đơn vị <strong>Becquerel (Bq, phân rã/giây)</strong> và được trình bày riêng trong phần <strong>Định luật phóng xạ &amp; Chu kì bán rã</strong>.
      </div>

      <GeigerComparisonTables
        savedRuns={savedRuns}
        hasTwoSavedRuns={hasTwoSavedRuns}
        onClearSavedRuns={onClearSavedRuns}
      />
    </>
  );
}
