"use client";

import { useEffect, useRef, useState } from "react";
import {
  clampSimulationDt,
  createSeededRng,
} from "../../core/types";
import {
  computePhosphorDecay,
  ZNS_PHOSPHOR_TAU_SEC,
} from "../../physics/rutherford-engine";
import type { ObserverPositionSummary } from "./parts";

interface EyepieceFlash {
  readonly id: number;
  readonly x: number;
  readonly y: number;
  readonly peakRadius: number;
  readonly bornSec: number;
}

export interface RutherfordEyepieceOverlayProps {
  readonly observerAngleDeg: number;
  readonly observerSummary: ObserverPositionSummary;
  readonly showScintillation: boolean;
  readonly showBeam: boolean;
  readonly beamMode: "single" | "continuous";
  readonly continuousRunning: boolean;
  readonly hasReachedScreen: boolean;
  readonly isHitInsideMicroscopeWindow: boolean;
  readonly impactFm: number;
  readonly scatteringAngleDeg: number | null;
  readonly detectorAngleDeg: number | null;
  readonly eyepiecePaused: boolean;
  readonly onSelectAngle: (deg: number) => void;
}

/** Expected Poisson flash rate (flashes/s) in the microscope FOV at observer angle θ */
function expectedEyepieceRatePerSec(angleDeg: number): number {
  const clamped = Math.max(1.8, Math.min(176, Math.abs(angleDeg)));
  const sinHalf = Math.sin((clamped * Math.PI) / 360);
  // Scales with 1/sin^4(theta/2), capped for distinct visual flashes at 0°
  const raw = 0.22 / Math.max(1e-6, sinHalf ** 4);
  if (angleDeg <= 12) return 18.5;
  if (angleDeg <= 35) return Math.min(8.5, Math.max(2.2, raw * 0.008));
  if (angleDeg <= 90) return Math.max(0.55, Math.min(2.2, raw * 0.04));
  return 0.28; // Rare backscatter flashes at Position (2) (> 90°)
}

export function RutherfordEyepieceOverlay({
  observerAngleDeg,
  observerSummary,
  showScintillation,
  showBeam,
  beamMode,
  continuousRunning,
  hasReachedScreen,
  isHitInsideMicroscopeWindow,
  impactFm,
  scatteringAngleDeg,
  detectorAngleDeg,
  eyepiecePaused,
  onSelectAngle,
}: RutherfordEyepieceOverlayProps) {
  const [trackedAngle, setTrackedAngle] = useState(observerAngleDeg);
  const [clockSec, setClockSec] = useState(0);
  const [flashes, setFlashes] = useState<readonly EyepieceFlash[]>([]);
  const [liveCount, setLiveCount] = useState(0);
  const [integrationSec, setIntegrationSec] = useState(0);

  if (trackedAngle !== observerAngleDeg) {
    setTrackedAngle(observerAngleDeg);
    setFlashes([]);
    setLiveCount(0);
    setIntegrationSec(0);
  }

  const nextIdRef = useRef(1);
  const clockRef = useRef(0);

  useEffect(() => {
    if (!showScintillation || eyepiecePaused) return;
    if (beamMode === "continuous" && !continuousRunning) return;
    if (
      typeof window !== "undefined" &&
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      return;
    }

    const rng = createSeededRng(9121 + observerAngleDeg * 37);
    let raf = 0;
    let lastMs = performance.now();
    let uiAccum = 0;

    const tick = (nowMs: number) => {
      const dt = clampSimulationDt((nowMs - lastMs) / 1000);
      lastMs = nowMs;
      clockRef.current += dt;
      uiAccum += dt;

      if (uiAccum >= 0.045) {
        const stepDt = uiAccum;
        uiAccum = 0;
        const nowSec = clockRef.current;
        const rate = expectedEyepieceRatePerSec(observerAngleDeg);
        const spawnedCount = rng.poisson(rate * stepDt);

        setClockSec(nowSec);
        setIntegrationSec((prev) => prev + stepDt);
        if (spawnedCount > 0) {
          setLiveCount((prev) => prev + spawnedCount);
        }

        setFlashes((prev) => {
          const alive = prev.filter(
            (f) => computePhosphorDecay(nowSec - f.bornSec, ZNS_PHOSPHOR_TAU_SEC) > 0.02,
          );
          const added: EyepieceFlash[] = [];
          const visAdd = Math.min(6, spawnedCount);
          for (let i = 0; i < visAdd; i++) {
            const r = Math.sqrt(rng.next()) * 118;
            const a = rng.next() * Math.PI * 2;
            added.push({
              id: nextIdRef.current++,
              x: r * Math.cos(a),
              y: r * Math.sin(a),
              peakRadius: rng.range(3.6, 6.2),
              bornSec: nowSec - rng.range(0, stepDt),
            });
          }
          return [...alive.slice(-42), ...added];
        });
      }

      raf = requestAnimationFrame(tick);
    };

    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [showScintillation, eyepiecePaused, observerAngleDeg, beamMode, continuousRunning]);

  const ticks = [-120, -90, -60, -30, 30, 60, 90, 120];
  const hitTargetDeg =
    detectorAngleDeg !== null ? Math.min(160, Math.max(0, Math.round(Math.abs(detectorAngleDeg)))) : null;

  return (
    <>
      {/* Thị trường tròn màn huỳnh quang ZnS tối kèm vạch thước chữ thập & đốm lóe tắt dần exp(-Δt/τ) */}
      <div
        data-microscope-eyepiece-overlay
        aria-hidden="true"
        style={{
          position: "absolute",
          inset: 0,
          pointerEvents: "none",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background:
            "radial-gradient(circle at 50% 50%, rgba(2, 16, 9, 0.22) 0%, rgba(2, 16, 9, 0.45) 34%, rgba(3, 7, 18, 0.95) 51%, rgba(2, 6, 14, 0.99) 100%)",
        }}
      >
        <svg
          viewBox="-160 -160 320 320"
          style={{
            width: "min(376px, 78%)",
            height: "min(376px, 78%)",
            overflow: "visible",
          }}
        >
          <defs>
            <radialGradient id="znsPhosphorField" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#052113" stopOpacity="0.88" />
              <stop offset="75%" stopColor="#03140b" stopOpacity="0.94" />
              <stop offset="100%" stopColor="#010905" stopOpacity="0.98" />
            </radialGradient>
          </defs>

          {/* Nền tối màn ZnS trong thị kính */}
          <circle cx="0" cy="0" r="142" fill="url(#znsPhosphorField)" />
          {/* Vành đồng thị kính hiển vi M */}
          <circle cx="0" cy="0" r="146" fill="none" stroke="#d4a017" strokeWidth="4.5" strokeOpacity="0.92" />
          <circle cx="0" cy="0" r="140" fill="none" stroke="#22c55e" strokeWidth="1.5" strokeOpacity="0.72" />

          {/* Thước dây tóc chữ thập chia vạch (Crosshair Reticle Scale) */}
          <line x1="-136" y1="0" x2="136" y2="0" stroke="rgba(74, 222, 128, 0.42)" strokeWidth="1" />
          <line x1="0" y1="-136" x2="0" y2="136" stroke="rgba(74, 222, 128, 0.42)" strokeWidth="1" />
          <circle cx="0" cy="0" r="68" fill="none" stroke="rgba(74, 222, 128, 0.3)" strokeWidth="1" strokeDasharray="4 4" />
          <circle cx="0" cy="0" r="108" fill="none" stroke="rgba(74, 222, 128, 0.18)" strokeWidth="0.9" strokeDasharray="2 4" />

          {ticks.map((pos) => {
            const major = Math.abs(pos) % 60 === 0;
            const halfLen = major ? 6 : 3.2;
            return (
              <g key={pos} stroke="rgba(134, 239, 172, 0.52)" strokeWidth={major ? "1.2" : "0.9"}>
                <line x1={pos} y1={-halfLen} x2={pos} y2={halfLen} />
                <line x1={-halfLen} y1={pos} x2={halfLen} y2={pos} />
              </g>
            );
          })}

          {/* Các đốm lóe huỳnh quang ZnS xanh lục nhạt tắt dần theo hàm mũ τ = 0,42 s */}
          {showScintillation && (
            <g>
              {flashes.map((fl) => {
                const decay = computePhosphorDecay(clockSec - fl.bornSec, ZNS_PHOSPHOR_TAU_SEC);
                if (decay <= 0.02) return null;
                return (
                  <g key={fl.id}>
                    <circle
                      cx={fl.x}
                      cy={fl.y}
                      r={fl.peakRadius * (1.5 + 1.4 * decay)}
                      fill="#4ade80"
                      fillOpacity={0.34 * decay}
                    />
                    <circle
                      cx={fl.x}
                      cy={fl.y}
                      r={fl.peakRadius * (0.65 + 0.55 * decay)}
                      fill="#dcfce7"
                      fillOpacity={Math.min(1, 0.98 * decay)}
                    />
                  </g>
                );
              })}

              {beamMode === "single" && hasReachedScreen && isHitInsideMicroscopeWindow && (
                <g>
                  <circle cx="0" cy="0" r="30" fill="#22c55e" fillOpacity="0.32" />
                  <circle cx="0" cy="0" r="16" fill="#4ade80" fillOpacity="0.68" />
                  <circle cx="0" cy="0" r="7.5" fill="#ecfdf5" />
                  <rect x="-82" y="-58" width="164" height="22" rx="5" fill="rgba(5, 46, 22, 0.94)" stroke="#4ade80" strokeWidth="1.2" />
                  <text x="0" y="-43" textAnchor="middle" fill="#86efac" fontSize="11.5" fontWeight="700">
                    ✦ Đốm lóe trên màn S
                  </text>
                </g>
              )}
            </g>
          )}

          <rect x="-106" y="108" width="212" height="22" rx="11" fill="rgba(4, 24, 15, 0.92)" stroke="#4ade80" strokeWidth="1" />
          <text x="0" y="123" textAnchor="middle" fill="#bbf7d0" fontSize="10.5" fontWeight="700">
            Màn ZnS (S) · θ = {observerAngleDeg}° · τ = {ZNS_PHOSPHOR_TAU_SEC.toFixed(2)} s
          </text>
        </svg>
      </div>

      {/* HUD Thị kính hiển vi M kèm bộ đếm đốm lóe trực tiếp tại góc quan sát θ */}
      <div
        role="region"
        aria-label="Góc nhìn qua thị kính hiển vi M"
        data-microscope-pov-hud
        style={{
          position: "absolute",
          top: "54px",
          right: "12px",
          width: "min(282px, calc(100% - 24px))",
          padding: "10px 12px",
          background: "rgba(4, 15, 12, 0.94)",
          border: "1.5px solid #4ade80",
          borderRadius: "10px",
          color: "#ecfdf5",
          fontSize: "12px",
          lineHeight: 1.45,
          zIndex: 3,
        }}
      >
        <div style={{ fontWeight: 700, color: "#86efac", marginBottom: "3px" }}>
          🔬 Thị kính hiển vi M (θ = {observerAngleDeg}°)
        </div>
        <div style={{ fontWeight: 600, color: "#fde047", marginBottom: "5px" }}>
          {observerSummary.shortBadge}
        </div>

        {/* Bộ đếm đốm lóe trực tiếp tại góc θ */}
        <div
          data-testid="eyepiece-live-counter"
          style={{
            padding: "6px 8px",
            marginBottom: "6px",
            borderRadius: "6px",
            background: "rgba(6, 36, 22, 0.92)",
            border: "1px solid rgba(74, 222, 128, 0.45)",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            gap: "6px",
            fontVariantNumeric: "tabular-nums",
          }}
        >
          <div>
            <div style={{ fontSize: "11px", color: "#a7f3d0" }}>
              Bộ đếm trực tiếp (Δt = {integrationSec.toFixed(1)} s):
            </div>
            <strong style={{ fontSize: "14px", color: "#4ade80" }}>
              {liveCount} đốm lóe
            </strong>{" "}
            <span style={{ fontSize: "11px", color: "#86efac" }}>
              ({integrationSec > 0.4 ? (liveCount / integrationSec).toFixed(1) : "0.0"} đốm/s)
            </span>
          </div>
          <button
            type="button"
            onClick={() => {
              setLiveCount(0);
              setIntegrationSec(0);
              setFlashes([]);
            }}
            style={{
              padding: "3px 7px",
              fontSize: "11px",
              borderRadius: "4px",
              border: "1px solid #4ade80",
              background: "rgba(15, 23, 42, 0.85)",
              color: "#bbf7d0",
              cursor: "pointer",
            }}
          >
            Đặt lại đếm
          </button>
        </div>

        <div style={{ color: "#cbd5e1", marginBottom: "6px", fontSize: "11.5px" }}>
          {beamMode === "single" && isHitInsideMicroscopeWindow
            ? "✦ Hạt α đang xét vừa tạo đốm lóe trên màn ZnS ngay tâm dây tóc!"
            : observerSummary.relativeFrequencyLabel}
        </div>

        {showBeam && beamMode === "single" && scatteringAngleDeg !== null && (
          <div
            style={{
              padding: "5px 8px",
              borderRadius: "6px",
              background: "rgba(12, 74, 110, 0.85)",
              border: "1px solid #38bdf8",
              color: "#e0f2fe",
              fontSize: "11.5px",
              marginBottom: "6px",
            }}
          >
            <strong>Mô hình giải thích:</strong> Quỹ đạo (b = {impactFm} fm) ·{" "}
            <strong>θ = {scatteringAngleDeg.toFixed(1)}°</strong>
          </div>
        )}

        <div style={{ display: "flex", gap: "4px", flexWrap: "wrap" }}>
          <button
            type="button"
            onClick={() => onSelectAngle(0)}
            style={{
              padding: "3px 7px",
              fontSize: "11px",
              fontWeight: 600,
              borderRadius: "4px",
              border: "1px solid #4ade80",
              background: observerAngleDeg === 0 ? "rgba(74, 222, 128, 0.3)" : "rgba(15, 23, 42, 0.85)",
              color: "#bbf7d0",
              cursor: "pointer",
            }}
          >
            0° · Vị trí (1)
          </button>
          <button
            type="button"
            onClick={() => onSelectAngle(140)}
            style={{
              padding: "3px 7px",
              fontSize: "11px",
              fontWeight: 600,
              borderRadius: "4px",
              border: "1px solid #fb7185",
              background: observerAngleDeg === 140 ? "rgba(251, 113, 133, 0.3)" : "rgba(15, 23, 42, 0.85)",
              color: "#fecdd3",
              cursor: "pointer",
            }}
          >
            140° · Vị trí (2)
          </button>
          {hitTargetDeg !== null && beamMode === "single" && (
            <button
              type="button"
              onClick={() => onSelectAngle(hitTargetDeg)}
              style={{
                padding: "3px 7px",
                fontSize: "11px",
                fontWeight: 600,
                borderRadius: "4px",
                border: "1px solid #38bdf8",
                background: "rgba(12, 74, 110, 0.55)",
                color: "#bae6fd",
                cursor: "pointer",
              }}
            >
              Tới đốm lóe ({hitTargetDeg}°)
            </button>
          )}
        </div>
      </div>
    </>
  );
}
