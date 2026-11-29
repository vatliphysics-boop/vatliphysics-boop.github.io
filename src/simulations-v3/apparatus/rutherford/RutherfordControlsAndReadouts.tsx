"use client";

import type { HistogramBin } from "../../core/types";
import {
  RUTHERFORD_LIMITS,
  type RutherfordRun,
  type RutherfordSettings,
} from "../../physics/rutherford-engine";
import type { ContinuousBeamStats } from "./geometry";

export function RutherfordBeamControls({
  beamMode,
  isRunning,
  continuousRunning,
  continuousStats,
  elapsedZs,
  effectiveElapsedZs,
  hasReachedScreen,
  run,
  showScintillation,
  showBeam,
  onBeamModeChange,
  onRunPause,
  onToggleContinuousRunning,
  onReset,
  onToggleScintillation,
  onToggleBeam,
}: {
  readonly beamMode: "single" | "continuous";
  readonly isRunning: boolean;
  readonly continuousRunning: boolean;
  readonly continuousStats: ContinuousBeamStats;
  readonly elapsedZs: number | "completed";
  readonly effectiveElapsedZs: number;
  readonly hasReachedScreen: boolean;
  readonly run: RutherfordRun | null;
  readonly showScintillation: boolean;
  readonly showBeam: boolean;
  readonly onBeamModeChange: (mode: "single" | "continuous") => void;
  readonly onRunPause: () => void;
  readonly onToggleContinuousRunning: () => void;
  readonly onReset: () => void;
  readonly onToggleScintillation: (checked: boolean) => void;
  readonly onToggleBeam: (checked: boolean) => void;
}) {
  const pos1Pct =
    continuousStats.totalHits > 0
      ? ((continuousStats.pos1Hits / continuousStats.totalHits) * 100).toFixed(2)
      : "99.15";

  return (
    <div
      style={{
        display: "grid",
        gap: "12px",
        padding: "14px",
        background: "var(--bg-surface-elevated, #f8fafc)",
        border: "1px solid var(--border-light, #cbd5e1)",
        borderRadius: "10px",
      }}
    >
      <div
        role="group"
        aria-label="Chọn chế độ chùm tia khảo sát"
        style={{ display: "flex", flexWrap: "wrap", gap: "8px", alignItems: "center" }}
      >
        <button
          type="button"
          data-testid="rutherford-mode-single"
          aria-pressed={beamMode === "single"}
          onClick={() => onBeamModeChange("single")}
          style={{
            padding: "8px 14px",
            fontSize: "13px",
            fontWeight: 700,
            borderRadius: "8px",
            border: beamMode === "single" ? "2px solid #0284c7" : "1px solid #cbd5e1",
            background: beamMode === "single" ? "#e0f2fe" : "#ffffff",
            color: beamMode === "single" ? "#0c4a6e" : "#334155",
            cursor: "pointer",
          }}
        >
          Tia đơn khảo sát chậm (đo b &amp; θ)
        </button>

        <button
          type="button"
          data-testid="rutherford-mode-continuous"
          aria-pressed={beamMode === "continuous"}
          onClick={() => onBeamModeChange("continuous")}
          style={{
            padding: "8px 14px",
            fontSize: "13px",
            fontWeight: 700,
            borderRadius: "8px",
            border: beamMode === "continuous" ? "2px solid #059669" : "1px solid #cbd5e1",
            background: beamMode === "continuous" ? "#ecfdf5" : "#ffffff",
            color: beamMode === "continuous" ? "#065f46" : "#334155",
            cursor: "pointer",
          }}
        >
          Chùm tia thực nghiệm liên tục (~310 hạt α/s · Au 4·10⁻⁷ m)
        </button>
      </div>

      <div style={{ display: "flex", gap: "10px", flexWrap: "wrap", alignItems: "center" }}>
        {beamMode === "single" ? (
          <button
            type="button"
            data-run-alpha-btn
            onClick={onRunPause}
            disabled={!run}
            style={{
              padding: "10px 20px",
              fontSize: "14px",
              fontWeight: 700,
              borderRadius: "8px",
              border: "none",
              background: "#1d4ed8",
              color: "#ffffff",
              cursor: run ? "pointer" : "not-allowed",
              minHeight: "44px",
            }}
          >
            {isRunning
              ? "Tạm dừng"
              : elapsedZs !== "completed" && effectiveElapsedZs > 0 && run && effectiveElapsedZs < run.durationZs
                ? "Tiếp tục đường bay"
                : "Chạy bắn hạt α"}
          </button>
        ) : (
          <button
            type="button"
            data-run-alpha-btn
            onClick={onToggleContinuousRunning}
            style={{
              padding: "10px 20px",
              fontSize: "14px",
              fontWeight: 700,
              borderRadius: "8px",
              border: "none",
              background: continuousRunning ? "#b45309" : "#059669",
              color: "#ffffff",
              cursor: "pointer",
              minHeight: "44px",
            }}
          >
            {continuousRunning ? "Tạm dừng chùm tia liên tục" : "Phát tiếp chùm tia liên tục"}
          </button>
        )}

        <button
          type="button"
          data-reset-rutherford-btn
          onClick={onReset}
          style={{
            padding: "10px 16px",
            fontSize: "14px",
            fontWeight: 600,
            borderRadius: "8px",
            border: "1px solid #94a3b8",
            background: "#ffffff",
            color: "#0f172a",
            cursor: "pointer",
            minHeight: "44px",
          }}
        >
          Đặt lại thiết bị &amp; góc nhìn
        </button>

        <span
          role="status"
          style={{
            fontSize: "13px",
            fontWeight: 600,
            color: beamMode === "continuous" || hasReachedScreen ? "#15803d" : "#0369a1",
          }}
        >
          {beamMode === "continuous"
            ? `Chùm α liên tục qua lá vàng Au (4·10⁻⁷ m): ${pos1Pct}% đi thẳng tới (1), rất hiếm tia dội ngược > 90° về (2)`
            : isRunning
              ? "Đang bắn hạt α từ nguồn R qua lá vàng D tới màn S..."
              : hasReachedScreen && run
                ? `✦ Hạt α đã đến màn S: lóe đốm sáng tại góc lệch θ = ${run.scatteringAngleDeg.toFixed(1)}°`
                : "Đã đổi thông số — bấm “Chạy bắn hạt α” để quan sát hạt chạm màn S"}
        </span>
      </div>

      {beamMode === "continuous" && (
        <div
          data-testid="rutherford-continuous-stats"
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(170px, 1fr))",
            gap: "8px",
            padding: "10px 12px",
            background: "#0f172a",
            color: "#f8fafc",
            borderRadius: "8px",
            fontVariantNumeric: "tabular-nums",
            fontSize: "12.5px",
          }}
        >
          <div>
            <span style={{ color: "#94a3b8", display: "block", fontSize: "11px" }}>Tổng hạt α chạm màn S</span>
            <strong style={{ color: "#38bdf8", fontSize: "15px" }}>
              {continuousStats.totalHits.toLocaleString("vi-VN")} hạt
            </strong>
          </div>
          <div>
            <span style={{ color: "#94a3b8", display: "block", fontSize: "11px" }}>Đi thẳng tới Vị trí (1) (&le; 10°)</span>
            <strong style={{ color: "#4ade80", fontSize: "15px" }}>
              {continuousStats.pos1Hits.toLocaleString("vi-VN")} ({pos1Pct}%)
            </strong>
          </div>
          <div>
            <span style={{ color: "#94a3b8", display: "block", fontSize: "11px" }}>Lệch góc rộng (10°–90°)</span>
            <strong style={{ color: "#fbbf24", fontSize: "15px" }}>
              {continuousStats.wideHits.toLocaleString("vi-VN")} hạt
            </strong>
          </div>
          <div>
            <span style={{ color: "#94a3b8", display: "block", fontSize: "11px" }}>Tán xạ ngược &gt; 90° (Vị trí 2)</span>
            <strong style={{ color: "#fb7185", fontSize: "15px" }}>
              {continuousStats.pos2Hits.toLocaleString("vi-VN")} hạt
            </strong>
          </div>
        </div>
      )}

      <div
        role="group"
        aria-label="Chế độ hiển thị thực nghiệm và Mô hình giải thích"
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(250px, 1fr))",
          gap: "10px",
        }}
      >
        <label
          style={{
            display: "flex",
            alignItems: "flex-start",
            gap: "10px",
            padding: "10px 12px",
            borderRadius: "8px",
            border: showScintillation ? "1.5px solid #16a34a" : "1px solid #cbd5e1",
            background: showScintillation ? "#f0fdf4" : "#ffffff",
            cursor: "pointer",
            fontSize: "13.5px",
            lineHeight: 1.45,
          }}
        >
          <input
            type="checkbox"
            data-toggle-scintillation
            checked={showScintillation}
            onChange={(e) => onToggleScintillation(e.target.checked)}
            style={{ marginTop: "3px" }}
          />
          <span>
            <strong style={{ display: "block", color: "#14532d" }}>
              Lớp 1: Đốm sáng trên màn ZnS (S) — Quan sát thực nghiệm
            </strong>
            <span style={{ fontSize: "12px", color: "#475569" }}>
              Thể hiện đốm lóe xanh lục tắt dần theo hằng số lân quang τ trên màn S tại vị trí (1) và (2).
            </span>
          </span>
        </label>

        <label
          style={{
            display: "flex",
            alignItems: "flex-start",
            gap: "10px",
            padding: "10px 12px",
            borderRadius: "8px",
            border: showBeam ? "1.5px solid #0284c7" : "1px solid #cbd5e1",
            background: showBeam ? "#f0f9ff" : "#ffffff",
            cursor: "pointer",
            fontSize: "13.5px",
            lineHeight: 1.45,
          }}
        >
          <input
            type="checkbox"
            data-toggle-explanatory-model
            checked={showBeam}
            onChange={(e) => onToggleBeam(e.target.checked)}
            style={{ marginTop: "3px" }}
          />
          <span>
            <strong style={{ display: "block", color: "#0c4a6e" }}>
              Lớp 2: Quỹ đạo hạt α — Chế độ “Mô hình giải thích”
            </strong>
            <span style={{ fontSize: "12px", color: "#475569" }}>
              Hiện đường đi hyperbol và cung góc lệch θ ở chế độ tia đơn (mắt không thấy trực tiếp qua kính M).
            </span>
          </span>
        </label>
      </div>
    </div>
  );
}

export function RutherfordParameterAndReadoutSection({
  settings,
  run,
  histogram,
  onImpactChange,
  onEnergyChange,
}: {
  readonly settings: RutherfordSettings;
  readonly run: RutherfordRun | null;
  readonly histogram: readonly HistogramBin[];
  readonly onImpactChange: (b: number) => void;
  readonly onEnergyChange: (e: number) => void;
}) {
  return (
    <>
      <div style={{ display: "grid", gap: "12px" }}>
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
            gap: "16px",
            padding: "14px 16px",
            background: "#ffffff",
            border: "1px solid #cbd5e1",
            borderRadius: "10px",
          }}
        >
          <label style={{ display: "grid", gap: "6px" }}>
            <span style={{ fontSize: "13.5px", fontWeight: 700, color: "#0f172a" }}>
              Tham số va chạm b: <span style={{ color: "#0369a1" }}>{settings.impactFm} fm</span>
            </span>
            <input
              type="range"
              data-slider-impact-b
              min={RUTHERFORD_LIMITS.impactFm.min}
              max={RUTHERFORD_LIMITS.impactFm.max}
              step={1}
              value={settings.impactFm}
              onChange={(e) => onImpactChange(Number(e.target.value))}
            />
            <span style={{ fontSize: "11.5px", color: "#64748b" }}>
              Khoảng cách từ đường bay ban đầu của hạt α tới tâm hạt nhân vàng (0 – 100 fm; 1 fm = 10⁻¹⁵ m)
            </span>
          </label>

          <label style={{ display: "grid", gap: "6px" }}>
            <span style={{ fontSize: "13.5px", fontWeight: 700, color: "#0f172a" }}>
              Động năng hạt α tới E: <span style={{ color: "#0369a1" }}>{settings.energyMeV.toFixed(1)} MeV</span>
            </span>
            <input
              type="range"
              data-slider-energy-e
              min={RUTHERFORD_LIMITS.energyMeV.min}
              max={RUTHERFORD_LIMITS.energyMeV.max}
              step={0.5}
              value={settings.energyMeV}
              onChange={(e) => onEnergyChange(Number(e.target.value))}
            />
            <span style={{ fontSize: "11.5px", color: "#64748b" }}>
              Giữ nguyên E giữa hai lượt lưu khi khảo sát vai trò của tham số va chạm b (3,0 – 10,0 MeV)
            </span>
          </label>
        </div>

        <div
          role="note"
          data-rutherford-single-beam-note
          style={{
            padding: "11px 14px",
            background: "#fffbeb",
            border: "1px solid #f59e0b",
            borderLeft: "4px solid #d97706",
            borderRadius: "8px",
            fontSize: "12.5px",
            lineHeight: 1.55,
            color: "#78350f",
          }}
        >
          <strong>Lưu ý giới hạn mô hình:</strong> Quỹ đạo tia đơn khảo sát 1 hạt α bay gần hạt nhân vàng ở quy mô femtômét (<strong>KHÔNG đại diện cho tần suất của cả chùm</strong>). Hãy bật <strong>“Chùm tia thực nghiệm liên tục”</strong> ở trên để quan sát trực quan &gt; 99% hạt đi thẳng tới vị trí (1) và chỉ tỉ lệ rất hiếm dội ngược &gt; 90° về vị trí (2).
        </div>
      </div>

      {run && (
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(155px, 1fr))",
            gap: "12px",
            padding: "14px 16px",
            background: "var(--bg-surface-elevated, #f8fafc)",
            border: "1px solid #cbd5e1",
            borderRadius: "10px",
            fontVariantNumeric: "tabular-nums",
          }}
        >
          <div>
            <div style={{ fontSize: "11px", color: "#64748b", textTransform: "uppercase", fontWeight: 600 }}>Động năng E</div>
            <div style={{ fontSize: "19px", fontWeight: 700 }}>{settings.energyMeV.toFixed(1)} MeV</div>
          </div>
          <div>
            <div style={{ fontSize: "11px", color: "#64748b", textTransform: "uppercase", fontWeight: 600 }}>Tham số va chạm b</div>
            <div style={{ fontSize: "19px", fontWeight: 700 }}>{settings.impactFm} fm</div>
          </div>
          <div>
            <div style={{ fontSize: "11px", color: "#64748b", textTransform: "uppercase", fontWeight: 600 }}>Góc lệch (tán xạ) θ</div>
            <div style={{ fontSize: "19px", fontWeight: 700, color: "#0369a1" }}>{run.scatteringAngleDeg.toFixed(2)}°</div>
          </div>
          <div>
            <div style={{ fontSize: "11px", color: "#64748b", textTransform: "uppercase", fontWeight: 600 }}>Khoảng cách gần nhất</div>
            <div style={{ fontSize: "19px", fontWeight: 700 }}>{run.closestApproachFm.toFixed(1)} fm</div>
          </div>
        </div>
      )}

      <details
        style={{
          padding: "12px 14px",
          background: "#ffffff",
          border: "1px solid #cbd5e1",
          borderRadius: "10px",
        }}
      >
        <summary style={{ cursor: "pointer", fontSize: "13.5px", fontWeight: 700, color: "#0f172a" }}>
          Biểu đồ phân bố góc tán xạ của chùm hạt α (quy luật 1/sin⁴(θ/2) — phù hợp thí nghiệm Geiger–Marsden)
        </summary>
        <div style={{ marginTop: "12px" }}>
          <div
            style={{
              display: "flex",
              alignItems: "flex-end",
              gap: "2px",
              height: "110px",
              padding: "8px",
              background: "#f8fafc",
              borderRadius: "8px",
            }}
          >
            {histogram.map((bin, i) => {
              const maxCount = Math.max(...histogram.map((b) => b.count), 1);
              const heightPct = (bin.count / maxCount) * 100;
              return (
                <div
                  key={i}
                  style={{
                    flex: 1,
                    height: `${heightPct}%`,
                    minHeight: bin.count > 0 ? "2px" : "0",
                    background: "#0284c7",
                    borderRadius: "2px 2px 0 0",
                    position: "relative",
                  }}
                  title={`${bin.angleDeg}°: ${bin.count} sự kiện`}
                >
                  {i % 3 === 0 && (
                    <span
                      style={{
                        position: "absolute",
                        bottom: "-18px",
                        left: "50%",
                        transform: "translateX(-50%)",
                        fontSize: "10px",
                        color: "#64748b",
                        whiteSpace: "nowrap",
                      }}
                    >
                      {bin.angleDeg}°
                    </span>
                  )}
                </div>
              );
            })}
          </div>
          <p style={{ fontSize: "12px", color: "#64748b", marginTop: "24px", marginBottom: 0 }}>
            Đa số tuyệt đối hạt α tập trung ở góc nhỏ quanh vị trí (1) (0°), rất hiếm hạt lệch góc lớn &gt; 90° về vị trí (2).
          </p>
        </div>
      </details>
    </>
  );
}
