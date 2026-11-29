"use client";

import type { CameraMode } from "../../core/CameraPresets";
import type { RutherfordRun } from "../../physics/rutherford-engine";
import {
  sampleEqualTimeFlashCount,
  type ObserverPositionSummary,
} from "./parts";

const OBSERVER_QUICK_PRESETS: readonly { readonly deg: number; readonly label: string }[] = [
  { deg: 0, label: "0° · Vị trí (1)" },
  { deg: 35, label: "35° · Góc lệch nhỏ" },
  { deg: 90, label: "90° · Vuông góc" },
  { deg: 140, label: "140° · Vị trí (2)" },
  { deg: 160, label: "160° · Vị trí (2)" },
];

export interface RutherfordObserverPanelProps {
  readonly observerAngleDeg: number;
  readonly observerSummary: ObserverPositionSummary;
  readonly cameraMode: CameraMode;
  readonly showBeam: boolean;
  readonly showScintillation: boolean;
  readonly hasReachedScreen: boolean;
  readonly isHitInsideMicroscopeWindow: boolean;
  readonly run: RutherfordRun | null;
  readonly eyepieceFlashSpots: readonly (readonly [number, number, number])[];
  readonly flashBeat: number;
  readonly eyepiecePaused: boolean;
  readonly countPos1: number | null;
  readonly countPos2: number | null;
  readonly countTrialSeed: number;
  readonly onObserverAngleChange: (deg: number) => void;
  readonly onToggleInstrumentCamera: () => void;
  readonly onToggleEyepiecePaused: () => void;
  readonly onUpdateEqualTimeCounts: (next: {
    observerAngleDeg?: number;
    countPos1?: number | null;
    countPos2?: number | null;
    countTrialSeed?: number;
  }) => void;
}

export function RutherfordObserverPanel({
  observerAngleDeg,
  observerSummary,
  cameraMode,
  showBeam,
  showScintillation,
  hasReachedScreen,
  isHitInsideMicroscopeWindow,
  run,
  eyepieceFlashSpots,
  flashBeat,
  eyepiecePaused,
  countPos1,
  countPos2,
  countTrialSeed,
  onObserverAngleChange,
  onToggleInstrumentCamera,
  onToggleEyepiecePaused,
  onUpdateEqualTimeCounts,
}: RutherfordObserverPanelProps) {
  const svgCx = 130;
  const svgCy = 112;
  const svgR = 72;
  const obsRad = (observerAngleDeg * Math.PI) / 180;
  const obsScreenX = Number((svgCx - svgR * Math.cos(obsRad)).toFixed(2));
  const obsScreenY = Number((svgCy + svgR * Math.sin(obsRad)).toFixed(2));
  const obsEyeX = Number((svgCx - (svgR + 23) * Math.cos(obsRad)).toFixed(2));
  const obsEyeY = Number((svgCy + (svgR + 23) * Math.sin(obsRad)).toFixed(2));

  const hitDeg = run ? Math.abs(run.detectorAngleDeg) : 0;
  const hitRad = (hitDeg * Math.PI) / 180;
  const hitSvgX = Number((svgCx - svgR * Math.cos(hitRad)).toFixed(2));
  const hitSvgY = Number((svgCy + svgR * Math.sin(hitRad)).toFixed(2));
  const clampedHitTarget = run ? Math.min(160, Math.max(0, Math.round(Math.abs(run.detectorAngleDeg)))) : 0;

  return (
    <section
      aria-label="Di chuyển kính hiển vi M giữa vị trí (1) và vị trí (2) theo Hình 21.2b"
      style={{
        padding: "16px",
        background: "#0f172a",
        color: "#f8fafc",
        borderRadius: "12px",
        border: "1px solid #334155",
        display: "grid",
        gap: "14px",
      }}
    >
      <div>
        <div style={{ display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: "8px", marginBottom: "6px" }}>
          <label htmlFor="rutherford-observer-slider" style={{ fontSize: "14px", fontWeight: 700, color: "#38bdf8" }}>
            Di chuyển kính hiển vi M từ vị trí (1) đến vị trí (2) (Hình 21.2b): {observerAngleDeg}° — {observerSummary.shortBadge}
          </label>
          <div style={{ display: "flex", gap: "6px", flexWrap: "wrap" }}>
            {run && (
              <button
                type="button"
                onClick={() => onObserverAngleChange(clampedHitTarget)}
                style={{
                  padding: "4px 10px",
                  fontSize: "12px",
                  borderRadius: "6px",
                  border: "1px solid #38bdf8",
                  background: "rgba(56, 189, 248, 0.15)",
                  color: "#bae6fd",
                  cursor: "pointer",
                  minHeight: "32px",
                }}
              >
                Đưa kính M tới điểm hạt đang chạm ({clampedHitTarget}°)
              </button>
            )}
            <button
              type="button"
              onClick={onToggleInstrumentCamera}
              style={{
                padding: "4px 10px",
                fontSize: "12px",
                fontWeight: 600,
                borderRadius: "6px",
                border: "1px solid #4ade80",
                background: cameraMode === "instrument" ? "rgba(74, 222, 128, 0.28)" : "rgba(20, 83, 45, 0.5)",
                color: "#bbf7d0",
                cursor: "pointer",
                minHeight: "32px",
              }}
            >
              {cameraMode === "instrument" ? "Thoát góc nhìn kính M" : "Bật góc nhìn qua kính M"}
            </button>
          </div>
        </div>

        <input
          id="rutherford-observer-slider"
          type="range"
          min={0}
          max={160}
          step={5}
          value={observerAngleDeg}
          onChange={(e) => onObserverAngleChange(Number(e.target.value))}
          style={{ width: "100%" }}
        />

        <div style={{ display: "flex", flexWrap: "wrap", gap: "6px", marginTop: "8px" }}>
          {OBSERVER_QUICK_PRESETS.map((p) => {
            const active = observerAngleDeg === p.deg;
            return (
              <button
                key={p.deg}
                type="button"
                data-observer-preset={p.deg}
                onClick={() => onObserverAngleChange(p.deg)}
                style={{
                  padding: "6px 10px",
                  minHeight: "36px",
                  fontSize: "12px",
                  fontWeight: 600,
                  borderRadius: "6px",
                  border: active ? "1.5px solid #4ade80" : "1px solid #475569",
                  background: active ? "rgba(74, 222, 128, 0.2)" : "rgba(30, 41, 59, 0.85)",
                  color: active ? "#86efac" : "#cbd5e1",
                  cursor: "pointer",
                }}
              >
                {p.label}
              </button>
            );
          })}
        </div>
      </div>

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(250px, 1fr))",
          gap: "14px",
          alignItems: "stretch",
        }}
      >
        {/* Sơ đồ mặt cắt chuẩn Hình 21.2b SGK */}
        <div
          style={{
            background: "#080e1a",
            border: "1px solid #334155",
            borderRadius: "8px",
            padding: "10px",
          }}
        >
          <div style={{ fontSize: "12.5px", fontWeight: 700, color: "#e2e8f0", marginBottom: "6px" }}>
            Sơ đồ mặt cắt Hình 21.2b (SGK tr. 91) — Chỉ rõ vị trí (1) và (2)
          </div>
          <svg
            viewBox="0 0 265 224"
            width="265"
            height="224"
            role="img"
            aria-label={`Sơ đồ mặt cắt Hình 21.2b SGK: nguồn R bên phải bắn sang trái qua lá vàng D tới vị trí (1) 0 độ, vị trí (2) lệch trên 90 độ; kính M đang ở ${observerAngleDeg} độ`}
            style={{ width: "100%", height: "auto", display: "block" }}
          >
            <circle cx={svgCx} cy={svgCy} r="94" fill="none" stroke="#64748b" strokeWidth="1.8" />
            <text x={svgCx} y="12" textAnchor="middle" fill="#cbd5e1" fontSize="10" fontWeight="600">Chân không (G)</text>
            <circle cx={svgCx} cy={svgCy} r={svgR} fill="none" stroke="#4ade80" strokeWidth="2.8" strokeOpacity="0.65" />
            <text x="64" y="176" fill="#86efac" fontSize="10.5" fontWeight="700">S</text>

            <path d="M 188 100 L 206 100 L 206 124 L 188 124 L 188 117 L 198 117 L 198 107 L 188 107 Z" fill="#0ea5e9" stroke="#bae6fd" strokeWidth="1.1" />
            <text x="192" y="94" textAnchor="middle" fill="#fde047" fontSize="11" fontWeight="700">R</text>
            <text x="234" y="109" textAnchor="middle" fill="#cbd5e1" fontSize="8.8" fontWeight="600">Nguồn hạt α</text>

            <line x1={svgCx} y1="94" x2={svgCx} y2="130" stroke="#facc15" strokeWidth="3.5" />
            <text x={svgCx - 8} y="89" textAnchor="middle" fill="#fde047" fontSize="11" fontWeight="700">D</text>

            {showBeam && (
              <g>
                <line x1="196" y1={svgCy} x2={svgCx - svgR} y2={svgCy} stroke="#94a3b8" strokeWidth="1.2" strokeDasharray="3 2" />
                {run && (
                  <>
                    <polyline points={`196,${svgCy} ${svgCx},${svgCy} ${hitSvgX.toFixed(1)},${hitSvgY.toFixed(1)}`} fill="none" stroke="#38bdf8" strokeWidth="2.2" />
                    <text x={svgCx} y="216" textAnchor="middle" fill="#7dd3fc" fontSize="8.8" fontWeight="700">
                      Mô hình giải thích: quỹ đạo &amp; θ = {run.scatteringAngleDeg.toFixed(1)}°
                    </text>
                  </>
                )}
              </g>
            )}

            {showScintillation && (
              <g>
                {[-6, -3, 0, 3, 6].map((deg) => {
                  const r = (deg * Math.PI) / 180;
                  return <circle key={deg} cx={svgCx - svgR * Math.cos(r)} cy={svgCy + svgR * Math.sin(r)} r="2.4" fill="#4ade80" />;
                })}
                <circle cx={svgCx - svgR * Math.cos((140 * Math.PI) / 180)} cy={svgCy + svgR * Math.sin((140 * Math.PI) / 180)} r="2.4" fill="#fb7185" />
                {run && hasReachedScreen && <circle cx={hitSvgX} cy={hitSvgY} r="4.8" fill="#86efac" stroke="#16a34a" strokeWidth="1.6" />}
              </g>
            )}

            <circle cx={svgCx - svgR} cy={svgCy} r="4.5" fill="none" stroke="#86efac" strokeWidth="1.6" />
            <text x="6" y={svgCy - 4} fill="#86efac" fontSize="9.5" fontWeight="700">(1) 0°</text>
            <text x="6" y={svgCy + 8} fill="#86efac" fontSize="8.2" fontWeight="600">gần hướng tới</text>

            <circle cx={svgCx - svgR * Math.cos((140 * Math.PI) / 180)} cy={svgCy + svgR * Math.sin((140 * Math.PI) / 180)} r="4.5" fill="none" stroke="#fda4af" strokeWidth="1.6" />
            <text x="192" y="173" fill="#fda4af" fontSize="9.5" fontWeight="700">(2) &gt;90°</text>
            <text x="192" y="184" fill="#fda4af" fontSize="8.2" fontWeight="600">góc lớn</text>

            <line x1={svgCx} y1={svgCy} x2={obsScreenX} y2={obsScreenY} stroke="#94a3b8" strokeWidth="1.1" strokeDasharray="2 2" />
            <line x1={obsScreenX} y1={obsScreenY} x2={obsEyeX} y2={obsEyeY} stroke="#eab308" strokeWidth="5.5" strokeLinecap="round" />
            <circle cx={obsEyeX} cy={obsEyeY} r="5" fill="#0f62fe" stroke="#ffffff" strokeWidth="1.2" />
            <text x={obsEyeX} y={obsEyeY > svgCy ? obsEyeY + 14 : obsEyeY - 8} textAnchor="middle" fill="#fef08a" fontSize="10.5" fontWeight="700">
              M ({observerAngleDeg}°)
            </text>
          </svg>
        </div>

        {/* Thị trường kính M & phép đếm cùng Δt = 10 s */}
        <div
          style={{
            background: "#080e1a",
            border: "1px solid #334155",
            borderRadius: "8px",
            padding: "12px",
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
            gap: "10px",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
            <svg
              viewBox="-56 -56 112 112"
              width="104"
              height="104"
              role="img"
              aria-label={`Thị trường qua kính hiển vi M tại góc ${observerAngleDeg} độ`}
              style={{ flexShrink: 0 }}
            >
              <circle cx="0" cy="0" r="50" fill="#04130d" stroke="#eab308" strokeWidth="2.8" />
              <line x1="-48" y1="0" x2="48" y2="0" stroke="#14532d" strokeWidth="0.8" />
              <line x1="0" y1="-48" x2="0" y2="48" stroke="#14532d" strokeWidth="0.8" />
              {showScintillation &&
                (() => {
                  const activeSpots: { cx: number; cy: number; r: number; opacity: number }[] = [];
                  if (isHitInsideMicroscopeWindow) activeSpots.push({ cx: 0, cy: 0, r: 5.2, opacity: 1 });
                  if (observerSummary.zone === "position_1") {
                    for (let k = 0; k < 4; k++) {
                      const [cx, cy, r] = eyepieceFlashSpots[(flashBeat * 3 + k * 5) % eyepieceFlashSpots.length];
                      activeSpots.push({ cx, cy, r, opacity: k === 0 ? 1 : 0.55 });
                    }
                  } else if (observerSummary.zone === "intermediate") {
                    if (flashBeat % 2 === 0) {
                      const [cx, cy, r] = eyepieceFlashSpots[(flashBeat * 2) % 8];
                      activeSpots.push({ cx, cy, r, opacity: 0.95 });
                    }
                  } else if (flashBeat % 6 === 0) {
                    const [cx, cy, r] = eyepieceFlashSpots[(flashBeat / 6) % 4];
                    activeSpots.push({ cx, cy, r: r + 0.6, opacity: 1 });
                  }
                  return activeSpots.map((sp, idx) => (
                    <g key={idx}>
                      <circle cx={sp.cx} cy={sp.cy} r={sp.r * 1.9} fill="#4ade80" fillOpacity={sp.opacity * 0.26} />
                      <circle cx={sp.cx} cy={sp.cy} r={sp.r} fill="#86efac" fillOpacity={sp.opacity} />
                    </g>
                  ));
                })()}
              {!showScintillation && (
                <text x="0" y="4" textAnchor="middle" fill="#94a3b8" fontSize="9.5">Đã tắt Lớp 1</text>
              )}
            </svg>

            <div style={{ fontSize: "13px", lineHeight: 1.5, flex: 1, minWidth: 0 }}>
              <div style={{ fontWeight: 700, color: "#86efac", marginBottom: "2px" }}>
                Qua kính M: {observerSummary.positionTitle}
              </div>
              <div style={{ color: "#fde047", fontWeight: 600, fontSize: "12px", marginBottom: "4px" }}>
                {observerSummary.relativeFrequencyLabel}
              </div>
              <div style={{ fontSize: "11.5px", color: "#cbd5e1", marginBottom: "6px" }}>
                {observerSummary.physicalMeaning}
              </div>
              <button
                type="button"
                onClick={onToggleEyepiecePaused}
                style={{
                  padding: "4px 10px",
                  minHeight: "30px",
                  fontSize: "11.5px",
                  borderRadius: "5px",
                  border: "1px solid #475569",
                  background: "rgba(30, 41, 59, 0.9)",
                  color: "#e2e8f0",
                  cursor: "pointer",
                }}
              >
                {eyepiecePaused ? "Tiếp tục chớp đốm" : "Tạm dừng chớp đốm"}
              </button>
            </div>
          </div>

          <div
            data-rutherford-equal-time-counter
            style={{
              padding: "10px 12px",
              background: "rgba(15, 23, 42, 0.92)",
              border: "1px solid #334155",
              borderRadius: "6px",
              fontSize: "12.5px",
              lineHeight: 1.55,
            }}
          >
            <div style={{ fontWeight: 700, color: "#bae6fd", marginBottom: "6px" }}>
              Đối chiếu số đốm lóe tại vị trí (1) và (2) trong cùng Δt = 10 s (lượt #{countTrialSeed}):
            </div>
            <div style={{ display: "flex", flexWrap: "wrap", gap: "6px", marginBottom: "8px" }}>
              <button
                type="button"
                data-count-pos1-btn
                onClick={() => {
                  const s1 = sampleEqualTimeFlashCount(0, countTrialSeed);
                  onUpdateEqualTimeCounts({ observerAngleDeg: 0, countPos1: s1.count });
                }}
                style={{
                  padding: "6px 10px",
                  minHeight: "34px",
                  fontSize: "12px",
                  fontWeight: 600,
                  borderRadius: "5px",
                  border: "1px solid #22c55e",
                  background: "rgba(34, 197, 94, 0.18)",
                  color: "#bbf7d0",
                  cursor: "pointer",
                }}
              >
                Đếm ở Vị trí (1) · 0°
              </button>
              <button
                type="button"
                data-count-pos2-btn
                onClick={() => {
                  const s2 = sampleEqualTimeFlashCount(140, countTrialSeed);
                  onUpdateEqualTimeCounts({ observerAngleDeg: 140, countPos2: s2.count });
                }}
                style={{
                  padding: "6px 10px",
                  minHeight: "34px",
                  fontSize: "12px",
                  fontWeight: 600,
                  borderRadius: "5px",
                  border: "1px solid #fb7185",
                  background: "rgba(251, 113, 133, 0.18)",
                  color: "#fecdd3",
                  cursor: "pointer",
                }}
              >
                Đếm ở Vị trí (2) · 140°
              </button>
              <button
                type="button"
                onClick={() => {
                  const nextSeed = countTrialSeed + 1;
                  onUpdateEqualTimeCounts({
                    countTrialSeed: nextSeed,
                    countPos1: countPos1 !== null ? sampleEqualTimeFlashCount(0, nextSeed).count : null,
                    countPos2: countPos2 !== null ? sampleEqualTimeFlashCount(140, nextSeed).count : null,
                  });
                }}
                style={{
                  padding: "6px 10px",
                  minHeight: "34px",
                  fontSize: "12px",
                  borderRadius: "5px",
                  border: "1px solid #64748b",
                  background: "transparent",
                  color: "#cbd5e1",
                  cursor: "pointer",
                }}
              >
                Lặp lượt đếm mới
              </button>
            </div>

            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(140px, 1fr))",
                gap: "8px",
                fontVariantNumeric: "tabular-nums",
              }}
            >
              <div style={{ padding: "6px 8px", background: "#0b1324", border: "1px solid #1e293b", borderRadius: "4px" }}>
                <span style={{ color: "#94a3b8", display: "block", fontSize: "11px" }}>Vị trí (1) · Δt = 10 s</span>
                <strong style={{ color: "#86efac", fontSize: "14px" }}>
                  {countPos1 !== null ? `${countPos1.toLocaleString("vi-VN")} đốm` : "Chưa đếm"}
                </strong>
                <span style={{ color: "#64748b", display: "block", fontSize: "11px" }}>Kì vọng: ~10 000 đốm</span>
              </div>
              <div style={{ padding: "6px 8px", background: "#0b1324", border: "1px solid #1e293b", borderRadius: "4px" }}>
                <span style={{ color: "#94a3b8", display: "block", fontSize: "11px" }}>Vị trí (2) · Δt = 10 s</span>
                <strong style={{ color: "#fda4af", fontSize: "14px" }}>
                  {countPos2 !== null ? `${countPos2.toLocaleString("vi-VN")} đốm` : "Chưa đếm"}
                </strong>
                <span style={{ color: "#64748b", display: "block", fontSize: "11px" }}>Kì vọng: ~1 đốm (~10⁻⁴ lần)</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
