"use client";

/**
 * GeigerTables — Side-by-side comparison tables: Student saved runs vs SGK Bảng 23.1 (< 180 lines).
 */

import type { CSSProperties } from "react";
import { SGK_TABLE_23_1_ROWS } from "../../physics/geiger-engine";
import type { GeigerSavedRun } from "./parts";

const CELL: CSSProperties = { padding: "7px 10px", border: "1px solid #cbd5e1" };

export function GeigerComparisonTables({
  savedRuns,
  hasTwoSavedRuns,
  onClearSavedRuns,
}: {
  readonly savedRuns: readonly GeigerSavedRun[];
  readonly hasTwoSavedRuns: boolean;
  readonly onClearSavedRuns: () => void;
}) {
  return (
    <div
      style={{
        display: "grid",
        gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 280px), 1fr))",
        gap: "16px",
        alignItems: "start",
      }}
    >
      <section
        data-testid="geiger-sim-results-card"
        aria-label="Kết quả mô phỏng của học sinh"
        style={{
          padding: "14px",
          borderRadius: "10px",
          border: "2px solid #0284c7",
          background: "#f8fafc",
          minWidth: 0,
        }}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: "8px",
            marginBottom: "8px",
          }}
        >
          <span
            style={{
              display: "inline-block",
              padding: "3px 10px",
              borderRadius: "999px",
              background: "#e0f2fe",
              color: "#0369a1",
              fontSize: "12px",
              fontWeight: 700,
            }}
          >
            Kết quả mô phỏng (Các lượt đo của em)
          </span>
          {savedRuns.length > 0 && (
            <button
              type="button"
              data-geiger-clear-saved-btn
              onClick={onClearSavedRuns}
              style={{
                padding: "4px 10px",
                minHeight: "30px",
                fontSize: "12px",
                borderRadius: "6px",
                border: "1px solid #cbd5e1",
                background: "#ffffff",
                color: "#475569",
                cursor: "pointer",
              }}
            >
              Xóa các lượt đã lưu
            </button>
          )}
        </div>

        <p style={{ margin: "0 0 10px", fontSize: "12.5px", color: "#475569", lineHeight: 1.5 }}>
          Mỗi lượt lưu độc lập <strong>thời lượng cửa sổ đo</strong> và <strong>số xung ghi nhận</strong> (kể cả lượt có <code>0 xung</code>). Hãy lưu ít nhất <strong>2 lượt đo</strong> để đối chiếu tính ngẫu nhiên.
        </p>

        {savedRuns.length === 0 ? (
          <div
            style={{
              padding: "14px",
              borderRadius: "8px",
              background: "#ffffff",
              border: "1px dashed #94a3b8",
              fontSize: "13px",
              color: "#64748b",
            }}
          >
            Chưa có lượt đo nào được lưu. Hãy bấm <strong>“Bấm đo 5 giây”</strong> rồi bấm <strong>“Lưu lượt”</strong>.
          </div>
        ) : (
          <div style={{ overflowX: "auto" }}>
            <table
              data-testid="geiger-sim-results-table"
              style={{ width: "100%", borderCollapse: "collapse", background: "#ffffff", fontSize: "13px", fontVariantNumeric: "tabular-nums" }}
            >
              <thead>
                <tr style={{ background: "#e0f2fe", textAlign: "left" }}>
                  <th style={CELL}>Lượt đã lưu</th>
                  <th style={CELL}>Thời lượng cửa sổ</th>
                  <th style={CELL}>Số xung ghi nhận</th>
                </tr>
              </thead>
              <tbody>
                {savedRuns.map((r, idx) => (
                  <tr key={r.id} data-geiger-saved-row={idx + 1}>
                    <td style={{ ...CELL, fontWeight: 700 }}>Lượt {idx + 1}</td>
                    <td style={CELL}>{r.durationSec.toFixed(1)} s</td>
                    <td style={{ ...CELL, fontWeight: 700, color: r.pulses === 0 ? "#b45309" : "#0369a1" }}>
                      {r.pulses} xung
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <div
          role="status"
          data-geiger-saved-status={hasTwoSavedRuns ? "ready" : "pending"}
          style={{
            marginTop: "10px",
            fontSize: "12.5px",
            fontWeight: 600,
            color: hasTwoSavedRuns ? "#15803d" : "#475569",
          }}
        >
          {hasTwoSavedRuns
            ? `✓ Đã lưu ${savedRuns.length} lượt đo độc lập (khôi phục nguyên vẹn sau khi tải lại trang).`
            : `Tiến độ thực hành bộ đếm: đã lưu ${savedRuns.length}/2 lượt đo 5 giây.`}
        </div>
      </section>

      <section
        data-testid="geiger-sgk-table-23-1-card"
        aria-label="Bảng 23.1 SGK Vật lí 12 trang 105"
        style={{
          padding: "14px",
          borderRadius: "10px",
          border: "2px solid #475569",
          background: "#ffffff",
          minWidth: 0,
        }}
      >
        <div style={{ marginBottom: "8px" }}>
          <span
            style={{
              display: "inline-block",
              padding: "3px 10px",
              borderRadius: "999px",
              background: "#f1f5f9",
              color: "#1e293b",
              fontSize: "12px",
              fontWeight: 700,
            }}
          >
            Bảng 23.1 SGK (trang 105) — Số liệu thí nghiệm trong sách giáo khoa
          </span>
        </div>
        <p style={{ margin: "0 0 10px", fontSize: "12.5px", color: "#475569", lineHeight: 1.5 }}>
          Dãy số xung chuẩn ghi nhận trong <strong>6 khoảng 5 giây liên tiếp</strong> trên SGK:{" "}
          <strong>1, 3, 2, 0, 3, 1</strong> (chú ý khoảng <code>15 – 20 s</code> có <code>0 xung</code>).
        </p>
        <div style={{ overflowX: "auto" }}>
          <table
            data-testid="sgk-table-23-1"
            style={{ width: "100%", borderCollapse: "collapse", fontSize: "13px", fontVariantNumeric: "tabular-nums" }}
          >
            <thead>
              <tr style={{ background: "#f1f5f9", textAlign: "left" }}>
                <th style={CELL}>Khoảng thời gian (s)</th>
                <th style={CELL}>Độ rộng cửa sổ</th>
                <th style={CELL}>Số xung (Bảng 23.1 SGK)</th>
              </tr>
            </thead>
            <tbody>
              {SGK_TABLE_23_1_ROWS.map((row) => (
                <tr key={row.index}>
                  <td style={CELL}>{row.windowLabel}</td>
                  <td style={CELL}>{row.durationSec} s</td>
                  <td style={{ ...CELL, fontWeight: 700, color: row.pulses === 0 ? "#b45309" : "#0f172a" }}>
                    {row.pulses}
                  </td>
                </tr>
              ))}
              <tr style={{ background: "#f8fafc", fontWeight: 700 }}>
                <td style={CELL}>Tổng cộng (0 – 30 s)</td>
                <td style={CELL}>30 s</td>
                <td style={CELL}>10</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
