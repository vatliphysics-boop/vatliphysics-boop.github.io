"use client";

/**
 * RutherfordFallbackDiagram — Sơ đồ Nguyên lí 2D chuẩn SGK & Đề thi (viewBox="0 0 960 520")
 * Dùng chung cho cả 3 chế độ Học liệu kép ([Sơ đồ Nguyên lí 2D], [Đối chiếu 3D + 2D], và Fallback khi tắt WebGL):
 * - Khung trái: Mặt cắt hộp chân không Hình 21.2 SGK (R, D, S, M, G, P, vị trí (1) & (2)) tương tác trực tiếp
 * - Khung phải trên: Quỹ đạo Hyperbol Coulomb chính xác theo (b, E) kèm vectơ lực đẩy tĩnh điện F⃗_C, góc lệch θ, d_min
 * - Khung phải dưới: Biểu đồ phân bố góc thực nghiệm N(θ) ∝ 1/sin⁴(θ/2) đồng bộ góc kính M và tia đang xét
 */

import { useMemo, type KeyboardEvent } from "react";
import type { CameraMode } from "../../core/CameraPresets";
import type { HistogramBin } from "../../core/types";
import {
  createRutherfordRun,
  generateRutherfordDistribution,
  rutherfordTrail,
  type RutherfordSample,
} from "../../physics/rutherford-engine";
import type { ObserverPositionSummary } from "./parts";

export interface RutherfordFallbackDiagramProps {
  readonly cameraMode: CameraMode;
  readonly cutawayShell?: boolean;
  readonly beamMode?: "single" | "continuous";
  readonly activeCorePartId: string | null;
  readonly observerAngleDeg: number;
  readonly observerSummary: ObserverPositionSummary;
  readonly show3DPins: boolean;
  readonly showScintillation: boolean;
  readonly showBeam: boolean;
  readonly hasReachedScreen: boolean;
  readonly isHitInsideMicroscopeWindow: boolean;
  readonly scatteringAngleDeg: number | null;
  readonly detectorAngleDeg: number | null;
  readonly impactFm: number;
  readonly energyMeV?: number;
  readonly closestApproachFm?: number | null;
  readonly histogram?: readonly HistogramBin[];
  readonly visibleTrailSamples: readonly RutherfordSample[];
  readonly eyepieceFlashSpots: readonly (readonly [number, number, number])[];
  readonly flashBeat: number;
  readonly showFallbackNotice?: boolean;
  readonly onSelectPart: (partId: string) => void;
  readonly onRetryWebGL: () => void;
}

export function RutherfordFallbackDiagram({
  cameraMode,
  cutawayShell = false,
  beamMode = "single",
  activeCorePartId,
  observerAngleDeg,
  observerSummary,
  show3DPins,
  showScintillation,
  showBeam,
  hasReachedScreen,
  isHitInsideMicroscopeWindow,
  scatteringAngleDeg,
  detectorAngleDeg,
  impactFm,
  energyMeV = 8,
  closestApproachFm = null,
  histogram,
  visibleTrailSamples,
  eyepieceFlashSpots,
  flashBeat,
  showFallbackNotice = false,
  onSelectPart,
  onRetryWebGL,
}: RutherfordFallbackDiagramProps) {
  const isSelected = (partId: string) => activeCorePartId === partId;
  const hitDeg = detectorAngleDeg !== null ? Math.abs(detectorAngleDeg) : scatteringAngleDeg ?? 0;
  const isCut = cameraMode === "cutaway" || cutawayShell;

  const keyActivate = (partId: string) => (e: KeyboardEvent) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      onSelectPart(partId);
    }
  };

  const partAttrs = (partId: string, label: string) => ({
    role: "button" as const,
    tabIndex: 0,
    "data-fallback-part": partId,
    "data-fallback-selected": isSelected(partId) ? "true" : "false",
    "aria-label": label,
    onClick: () => onSelectPart(partId),
    onKeyDown: keyActivate(partId),
    style: { cursor: "pointer" },
  });

  // Exact analytical Coulomb trajectory for top-right closeup panel
  const analyticalCoulomb = useMemo(() => {
    try {
      const clampedB = Math.max(0, Math.min(100, impactFm));
      const clampedE = Math.max(3, Math.min(10, energyMeV));
      const rRun = createRutherfordRun({ impactFm: clampedB, energyMeV: clampedE });
      const fullSamples = rutherfordTrail(rRun, rRun.durationZs, 84);
      let periapsis = fullSamples[0];
      for (const s of fullSamples) {
        if (s.radiusFm < periapsis.radiusFm) periapsis = s;
      }
      return {
        run: rRun,
        fullSamples,
        periapsis,
      };
    } catch {
      return null;
    }
  }, [impactFm, energyMeV]);

  const effectiveBins = useMemo(
    () => (histogram && histogram.length > 0 ? histogram : generateRutherfordDistribution(1000, 10, 42)),
    [histogram],
  );

  // Left Panel Geometry (Hình 21.2 SGK Vacuum Chamber Cross-Section)
  const cx = 266;
  const cy = 262;
  const rS = 132;
  const rG = 160;
  const explodeShift = cameraMode === "exploded" ? -10 : 0;

  // Angle 0° = straight ahead (+X, Position 1); positive angle scatters counter-clockwise (upward-left toward >90° Position 2)
  const polarChamberPt = (deg: number, radiusPx: number) => {
    const rad = (deg * Math.PI) / 180;
    return {
      x: Number((cx + radiusPx * Math.cos(rad)).toFixed(1)),
      y: Number((cy - radiusPx * Math.sin(rad)).toFixed(1)),
    };
  };

  const pos1Pt = polarChamberPt(0, rS);
  const pos2Pt = polarChamberPt(140, rS);
  const micInnerPt = polarChamberPt(observerAngleDeg, rS - 2);
  const micOuterPt = polarChamberPt(observerAngleDeg, rS + 34);
  const hitChamberPt = polarChamberPt(hitDeg, rS);

  const chamberTrailPoints = visibleTrailSamples
    .map((s) => `${(cx + (s.xFm / 180) * rS).toFixed(1)},${(cy - (s.yFm / 180) * rS).toFixed(1)}`)
    .join(" ");

  // Screen S arc with small aperture gap at 180° (-168° .. +168°) for incoming alpha beam
  const sStart = polarChamberPt(-166, rS);
  const sEnd = polarChamberPt(166, rS);

  // Top-Right Panel Geometry (Hyperbolic Coulomb Closeup around Au +79e)
  const nx = 744;
  const ny = 188;
  const fmScale = 0.78; // 180 fm -> ~140 px

  const thetaVal =
    scatteringAngleDeg ?? analyticalCoulomb?.run.scatteringAngleDeg ?? 0;
  const dMinFm =
    closestApproachFm ?? analyticalCoulomb?.run.closestApproachFm ?? 0;

  const fullHyperbolaPolyline = analyticalCoulomb
    ? analyticalCoulomb.fullSamples
        .map((s) => `${(nx + s.xFm * fmScale).toFixed(1)},${(ny - s.yFm * fmScale).toFixed(1)}`)
        .join(" ")
    : "";

  const activeHyperbolaPolyline =
    visibleTrailSamples.length >= 2
      ? visibleTrailSamples
          .map((s) => `${(nx + s.xFm * fmScale).toFixed(1)},${(ny - s.yFm * fmScale).toFixed(1)}`)
          .join(" ")
      : fullHyperbolaPolyline;

  // Periapsis & repulsive Coulomb force vector F_C pointing radially away from (nx, ny)
  const periPx = analyticalCoulomb
    ? {
        x: nx + analyticalCoulomb.periapsis.xFm * fmScale,
        y: ny - analyticalCoulomb.periapsis.yFm * fmScale,
      }
    : { x: nx - 24, y: ny - 18 };

  const fDx = periPx.x - nx;
  const fDy = periPx.y - ny;
  const fLen = Math.max(1e-4, Math.hypot(fDx, fDy));
  const fVecLenPx = 38;
  const fTip = {
    x: Number((periPx.x + (fDx / fLen) * fVecLenPx).toFixed(1)),
    y: Number((periPx.y + (fDy / fLen) * fVecLenPx).toFixed(1)),
  };

  const bPx = Math.min(82, Math.max(0, impactFm * fmScale));
  const clampedThetaArc = Math.max(5, Math.min(176, thetaVal));
  const thetaArcR = 30;
  const thetaArcEnd = {
    x: Number((nx + thetaArcR * Math.cos((clampedThetaArc * Math.PI) / 180)).toFixed(1)),
    y: Number((ny - thetaArcR * Math.sin((clampedThetaArc * Math.PI) / 180)).toFixed(1)),
  };
  const asympRayEnd = {
    x: Number((nx + 130 * Math.cos((thetaVal * Math.PI) / 180)).toFixed(1)),
    y: Number((ny - 130 * Math.sin((thetaVal * Math.PI) / 180)).toFixed(1)),
  };

  // Bottom-Right Panel Geometry (Histogram N(theta) ∝ 1/sin^4(theta/2))
  const histX0 = 578;
  const histX1 = 926;
  const histW = histX1 - histX0; // 348 px
  const histY0 = 334;
  const histY1 = 456;
  const histH = histY1 - histY0; // 122 px
  const maxLogCount = Math.log10(
    Math.max(10, ...effectiveBins.map((b) => b.count)) + 1,
  );

  const theoryCurvePoints = useMemo(() => {
    const pts: string[] = [];
    const refSin = Math.sin((5 * Math.PI) / 360);
    const maxCount = Math.max(10, ...effectiveBins.map((b) => b.count));
    for (let deg = 5; deg <= 175; deg += 5) {
      const sinHalf = Math.sin((deg * Math.PI) / 360);
      const relCount = maxCount * (refSin / sinHalf) ** 4;
      const logRatio = Math.min(1, Math.log10(relCount + 1) / maxLogCount);
      const px = histX0 + (deg / 180) * histW;
      const py = histY1 - logRatio * histH;
      pts.push(`${px.toFixed(1)},${py.toFixed(1)}`);
    }
    return pts.join(" ");
  }, [effectiveBins, maxLogCount, histW, histH]);

  const obsHistX = histX0 + (Math.min(180, Math.max(0, observerAngleDeg)) / 180) * histW;
  const thetaHistX = histX0 + (Math.min(180, Math.max(0, thetaVal)) / 180) * histW;

  return (
    <div
      data-testid="rutherford-webgl-fallback"
      data-fallback-view={cameraMode}
      style={{
        width: "100%",
        display: "grid",
        gap: "8px",
        boxSizing: "border-box",
      }}
    >
      {showFallbackNotice && (
        <div
          role="status"
          data-testid="rutherford-webgl-fallback-notice"
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: "8px",
            padding: "8px 12px",
            borderRadius: "8px",
            background: "rgba(30, 41, 59, 0.94)",
            border: "1px solid #f59e0b",
            color: "#fef3c7",
            fontSize: "12.5px",
            lineHeight: 1.45,
          }}
        >
          <span>
            <strong>Sơ đồ Nguyên lí 2D tương tác (Hình 21.2 SGK):</strong> Trình duyệt hiện không khởi tạo được ngữ cảnh 3D WebGL. Em vẫn chọn được từng bộ phận <strong>R–D–S–M</strong>, đọc quỹ đạo Coulomb và thực hiện trọn vẹn nhiệm vụ khảo sát.
          </span>
          <button
            type="button"
            data-retry-webgl-btn
            onClick={onRetryWebGL}
            style={{
              padding: "5px 10px",
              minHeight: "32px",
              fontSize: "12px",
              fontWeight: 600,
              borderRadius: "6px",
              border: "1px solid #fbbf24",
              background: "rgba(120, 53, 15, 0.75)",
              color: "#fef3c7",
              cursor: "pointer",
              flexShrink: 0,
            }}
          >
            Thử bật lại 3D
          </button>
        </div>
      )}

      <svg
        viewBox="0 0 960 520"
        role="img"
        aria-label="Sơ đồ nguyên lí 2D thí nghiệm tán xạ hạt alpha Rutherford: Mặt cắt thiết bị Hình 21.2 (R, D, S, M, vị trí 1 và 2), quỹ đạo hyperbol Coulomb kèm vectơ lực đẩy tĩnh điện F_C và biểu đồ phân bố góc N(θ)"
        style={{ width: "100%", height: "auto", display: "block" }}
      >
        <defs>
          <clipPath id="ruth-coulomb-plot-clip">
            <rect x="538" y="64" width="396" height="174" rx="6" />
          </clipPath>
          <marker
            id="ruth-arrow-force"
            viewBox="0 0 10 10"
            refX="8"
            refY="5"
            markerWidth="6"
            markerHeight="6"
            orient="auto-start-reverse"
          >
            <path d="M 0 1 L 10 5 L 0 9 z" fill="#fb7185" />
          </marker>
          <marker
            id="ruth-arrow-beam"
            viewBox="0 0 10 10"
            refX="8"
            refY="5"
            markerWidth="5.5"
            markerHeight="5.5"
            orient="auto"
          >
            <path d="M 0 1.5 L 10 5 L 0 8.5 z" fill="#38bdf8" />
          </marker>
        </defs>

        {/* Outer Technical Sheet Background */}
        <rect x="4" y="4" width="952" height="512" rx="12" fill="#07101e" stroke="#1e293b" strokeWidth="1.5" />

        {/* =================================================================
            LEFT PANEL (x=16..516, y=16..504): SGK HÌNH 21.2 VACUUM CHAMBER
           ================================================================= */}
        <rect x="16" y="16" width="500" height="488" rx="10" fill="#0a1528" stroke="#1e3a5f" strokeWidth="1.2" />
        <text x="30" y="38" fill="#e2e8f0" fontSize="12.5" fontWeight="800">
          MẶT CẮT THIẾT BỊ HÌNH 21.2 SGK (R – D – S – M)
        </text>
        <text x="502" y="38" textAnchor="end" fill="#93c5fd" fontSize="11" fontWeight="600">
          {isCut ? "Vỏ G: Mở cắt lớp" : "Chân không ~10⁻⁵ mmHg"}
        </text>
        <line x1="26" y1="48" x2="506" y2="48" stroke="#1e293b" strokeWidth="1" />

        {/* Pedestal & Vacuum Pump Port (P) */}
        <g {...partAttrs("base-platform", "Chọn Chân đế & Ống hút chân không (P)")}>
          <rect x={cx - 18} y={cy + rG - 2} width="36" height="32" rx="3" fill="#785c1e" stroke={isSelected("base-platform") ? "#22d3ee" : "#d4a017"} strokeWidth="1.5" />
          <ellipse cx={cx} cy={cy + rG + 32} rx="64" ry="8" fill="#1e293b" stroke={isSelected("base-platform") ? "#22d3ee" : "#64748b"} strokeWidth="1.5" />
          <path d={`M ${cx + 18} ${cy + rG + 14} L 340 443`} fill="none" stroke="#d4a017" strokeWidth="3" />
          <rect x="322" y="432" width="182" height="22" rx="6" fill="rgba(15, 23, 42, 0.92)" stroke={isSelected("base-platform") ? "#22d3ee" : "#64748b"} strokeWidth="1.2" />
          <text x="413" y="447" textAnchor="middle" fill="#cbd5e1" fontSize="11" fontWeight="700">
            P · Chân đế &amp; Ống hút
          </text>
        </g>

        {/* Vacuum Chamber (G) */}
        <g {...partAttrs("vacuum-chamber", "Chọn Hộp chân không (G)")}>
          <circle
            cx={cx}
            cy={cy + explodeShift}
            r={rG}
            fill={isCut ? "rgba(15, 23, 42, 0.42)" : "rgba(30, 58, 95, 0.25)"}
            stroke={isSelected("vacuum-chamber") ? "#22d3ee" : "#64748b"}
            strokeWidth={isSelected("vacuum-chamber") ? "3" : "2"}
            strokeDasharray={isCut ? "8 5" : undefined}
          />
          <rect x="184" y="60" width="164" height="22" rx="11" fill="rgba(15, 23, 42, 0.92)" stroke={isSelected("vacuum-chamber") ? "#22d3ee" : "#64748b"} strokeWidth="1.2" />
          <text x="266" y="75" textAnchor="middle" fill="#cbd5e1" fontSize="11" fontWeight="700">
            G · Hộp chân không
          </text>
        </g>

        {/* Angular degree reference ticks inside chamber */}
        {[0, 30, 60, 90, 120, 150, -30, -60, -90, -120, -150].map((deg) => {
          const pIn = polarChamberPt(deg, rS + 4);
          const pOut = polarChamberPt(deg, rS + 11);
          return (
            <line
              key={deg}
              x1={pIn.x}
              y1={pIn.y}
              x2={pOut.x}
              y2={pOut.y}
              stroke="#475569"
              strokeWidth={deg % 90 === 0 ? "1.6" : "1"}
            />
          );
        })}

        {/* Optical axis 0°–180° */}
        <line x1={cx - rG + 14} y1={cy} x2={cx + rS + 8} y2={cy} stroke="#334155" strokeWidth="1" strokeDasharray="4 4" />

        {/* Fluorescent ZnS Screen Ring (S) */}
        <g {...partAttrs("scintillation-screen", "Chọn Màn huỳnh quang ZnS (S)")}>
          <path
            d={`M ${sStart.x} ${sStart.y} A ${rS} ${rS} 0 1 0 ${sEnd.x} ${sEnd.y}`}
            fill="none"
            stroke={isSelected("scintillation-screen") ? "#22d3ee" : "#4ade80"}
            strokeWidth={isSelected("scintillation-screen") ? "8.5" : "6"}
            strokeLinecap="round"
          />
          <line x1="176" y1="360" x2="122" y2="432" stroke="#4ade80" strokeWidth="1.1" strokeDasharray="3 3" />
          {show3DPins && (
            <g data-3d-pin="S">
              <rect x="26" y="432" width="180" height="22" rx="11" fill="rgba(15, 23, 42, 0.94)" stroke={isSelected("scintillation-screen") ? "#22d3ee" : "#4ade80"} strokeWidth="1.4" />
              <text x="116" y="447" textAnchor="middle" fill="#bbf7d0" fontSize="11" fontWeight="700">
                S · Màn huỳnh quang ZnS
              </text>
            </g>
          )}
        </g>

        {/* Continuous Beam vs Single Trajectory inside Chamber */}
        {beamMode === "continuous" && (
          <g style={{ pointerEvents: "none" }}>
            <line x1="126" y1={cy} x2={pos1Pt.x - 3} y2={pos1Pt.y} stroke="#7dd3fc" strokeWidth="4.5" strokeOpacity="0.88" />
            {[24, -32, 58, -48].map((deg) => {
              const pt = polarChamberPt(deg, rS - 3);
              return (
                <line
                  key={deg}
                  x1={cx}
                  y1={cy}
                  x2={pt.x}
                  y2={pt.y}
                  stroke="#fbbf24"
                  strokeWidth="1.5"
                  strokeDasharray="5 3"
                  strokeOpacity="0.82"
                />
              );
            })}
            <line x1={cx} y1={cy} x2={pos2Pt.x} y2={pos2Pt.y} stroke="#fb7185" strokeWidth="1.9" strokeDasharray="3 3" />
          </g>
        )}

        {showBeam && beamMode === "single" && (
          <g style={{ pointerEvents: "none" }}>
            <line
              x1="126"
              y1={cy - (impactFm / 180) * rS}
              x2={cx}
              y2={cy - (impactFm / 180) * rS}
              stroke="#64748b"
              strokeWidth="1.1"
              strokeDasharray="3 3"
            />
            {chamberTrailPoints && (
              <polyline points={chamberTrailPoints} fill="none" stroke="#38bdf8" strokeWidth="2.5" markerEnd="url(#ruth-arrow-beam)" />
            )}
          </g>
        )}

        {/* Scintillation Flashes on Screen S */}
        {showScintillation && (
          <g style={{ pointerEvents: "none" }}>
            {[-7, -3, 0, 3, 7, 26, -34, 58, 140].map((deg, idx) => {
              const pt = polarChamberPt(deg, rS);
              return (
                <circle
                  key={idx}
                  cx={pt.x}
                  cy={pt.y}
                  r={Math.abs(deg) <= 10 ? 3.5 : 2.6}
                  fill={deg > 90 ? "#fda4af" : "#86efac"}
                  fillOpacity="0.88"
                />
              );
            })}
            {beamMode === "single" && hasReachedScreen && (
              <g>
                <circle cx={hitChamberPt.x} cy={hitChamberPt.y} r="13" fill="#22c55e" fillOpacity="0.32" />
                <circle cx={hitChamberPt.x} cy={hitChamberPt.y} r="7.5" fill="#4ade80" fillOpacity="0.78" />
                <circle cx={hitChamberPt.x} cy={hitChamberPt.y} r="4" fill="#ecfdf5" />
              </g>
            )}
          </g>
        )}

        {/* Alpha Source & Lead Collimator (R) */}
        <g {...partAttrs("alpha-source", "Chọn Nguồn phát hạt alpha (R)")}>
          <rect
            x="54"
            y={cy - 18 + explodeShift * 0.4}
            width="58"
            height="36"
            rx="4"
            fill="#475569"
            stroke={isSelected("alpha-source") ? "#22d3ee" : "#fbbf24"}
            strokeWidth={isSelected("alpha-source") ? "2.8" : "1.8"}
          />
          <rect x="112" y={cy - 7 + explodeShift * 0.4} width="16" height="14" rx="2" fill="#d4a44c" />
          <circle cx="74" cy={cy + explodeShift * 0.4} r="6.5" fill="#f59e0b" />
          {show3DPins && (
            <g data-3d-pin="R">
              <rect x="26" y="296" width="144" height="22" rx="11" fill="rgba(15, 23, 42, 0.94)" stroke={isSelected("alpha-source") ? "#22d3ee" : "#fbbf24"} strokeWidth="1.4" />
              <text x="98" y="311" textAnchor="middle" fill="#fef08a" fontSize="11" fontWeight="700">
                R · Nguồn hạt α
              </text>
            </g>
          )}
        </g>

        {/* Ultra-thin Gold Foil (D) */}
        <g {...partAttrs("gold-foil", "Chọn Lá vàng rất mỏng (D)")}>
          {isSelected("gold-foil") && (
            <circle cx={cx} cy={cy + explodeShift} r="19" fill="none" stroke="#22d3ee" strokeWidth="2.2" />
          )}
          <rect
            x={cx - 3.5}
            y={cy - 24 + explodeShift}
            width="7"
            height="48"
            rx="2"
            fill="#fde047"
            stroke={isSelected("gold-foil") ? "#22d3ee" : "#ca8a04"}
            strokeWidth="1.6"
          />
          <line x1={cx} y1={cy + 24 + explodeShift} x2={cx} y2="306" stroke="#fde047" strokeWidth="1.1" strokeDasharray="2 2" />
          {show3DPins && (
            <g data-3d-pin="D">
              <rect x="200" y="306" width="132" height="22" rx="11" fill="rgba(15, 23, 42, 0.94)" stroke={isSelected("gold-foil") ? "#22d3ee" : "#fde047"} strokeWidth="1.4" />
              <text x="266" y="321" textAnchor="middle" fill="#fef9c3" fontSize="11" fontWeight="700">
                D · Lá vàng mỏng
              </text>
            </g>
          )}
        </g>

        {/* Rotating Microscope (M) with non-overlapping dedicated badge */}
        <g {...partAttrs("rotating-microscope", "Chọn Kính hiển vi (M)")}>
          <line
            x1={micInnerPt.x}
            y1={micInnerPt.y}
            x2={micOuterPt.x}
            y2={micOuterPt.y}
            stroke={isSelected("rotating-microscope") ? "#22d3ee" : "#eab308"}
            strokeWidth={isSelected("rotating-microscope") ? "12" : "9.5"}
            strokeLinecap="round"
          />
          <circle cx={micOuterPt.x} cy={micOuterPt.y} r="6.5" fill="#0284c7" stroke="#ffffff" strokeWidth="1.5" />
          {show3DPins && (
            <g data-3d-pin="M">
              <line x1={micOuterPt.x} y1={micOuterPt.y} x2="418" y2="132" stroke="#38bdf8" strokeWidth="1.1" strokeDasharray="3 3" />
              <rect x="344" y="110" width="160" height="22" rx="11" fill="rgba(15, 23, 42, 0.94)" stroke={isSelected("rotating-microscope") ? "#22d3ee" : "#38bdf8"} strokeWidth="1.4" />
              <text x="424" y="125" textAnchor="middle" fill="#e0f2fe" fontSize="11" fontWeight="700">
                M · Kính ({observerAngleDeg}°)
              </text>
            </g>
          )}
        </g>

        {/* Position (1) & Position (2) Callouts */}
        {show3DPins && (
          <g style={{ pointerEvents: "none" }}>
            <g data-3d-pos-marker="1">
              <circle cx={pos1Pt.x} cy={pos1Pt.y} r="5.2" fill="#22c55e" stroke="#ffffff" strokeWidth="1.2" />
              <line x1={pos1Pt.x} y1={pos1Pt.y + 6} x2="424" y2="348" stroke="#4ade80" strokeWidth="1.1" strokeDasharray="3 3" />
              <rect x="342" y="348" width="164" height="22" rx="6" fill="rgba(20, 83, 45, 0.94)" stroke="#4ade80" strokeWidth="1" />
              <text x="424" y="363" textAnchor="middle" fill="#bbf7d0" fontSize="10.8" fontWeight="700">
                Vị trí (1) · 0° (hướng tới)
              </text>
            </g>

            <g data-3d-pos-marker="2">
              <circle cx={pos2Pt.x} cy={pos2Pt.y} r="5.2" fill="#fb7185" stroke="#ffffff" strokeWidth="1.2" />
              <line x1={pos2Pt.x} y1={pos2Pt.y - 6} x2="128" y2="132" stroke="#fb7185" strokeWidth="1.1" strokeDasharray="3 3" />
              <rect x="26" y="110" width="178" height="22" rx="6" fill="rgba(136, 19, 55, 0.94)" stroke="#fb7185" strokeWidth="1" />
              <text x="115" y="125" textAnchor="middle" fill="#fecdd3" fontSize="10.8" fontWeight="700">
                Vị trí (2) · &gt; 90° (góc lớn)
              </text>
            </g>
          </g>
        )}

        {/* Inset Eyepiece Reticle Scope when cameraMode === "instrument" */}
        {cameraMode === "instrument" && (
          <g data-testid="fallback-microscope-flashes" transform="translate(68, 190)">
            <circle cx="0" cy="0" r="38" fill="#041910" stroke="#d4a017" strokeWidth="2.5" />
            <line x1="-34" y1="0" x2="34" y2="0" stroke="#14532d" strokeWidth="0.9" />
            <line x1="0" y1="-34" x2="0" y2="34" stroke="#14532d" strokeWidth="0.9" />
            {showScintillation &&
              observerSummary.zone === "position_1" &&
              [0, 1, 2, 3].map((k) => {
                const [sx, sy, sr] = eyepieceFlashSpots[(flashBeat * 3 + k * 3) % eyepieceFlashSpots.length];
                return <circle key={k} cx={sx * 0.65} cy={sy * 0.65} r={sr * 0.9} fill="#86efac" />;
              })}
            {showScintillation && beamMode === "single" && hasReachedScreen && isHitInsideMicroscopeWindow && (
              <circle cx="0" cy="0" r="6" fill="#ecfdf5" stroke="#4ade80" strokeWidth="2" />
            )}
          </g>
        )}

        {/* Left Panel Bottom Status Bar */}
        <rect x="26" y="466" width="480" height="26" rx="6" fill="#060d1a" stroke="#1e293b" />
        <text x="36" y="483" fill="#cbd5e1" fontSize="10.8" fontWeight="600">
          Kính M: {observerSummary.shortBadge}
        </text>
        {showScintillation && beamMode === "single" && hasReachedScreen ? (
          <text
            x="496"
            y="483"
            textAnchor="end"
            fill="#86efac"
            fontSize="10.8"
            fontWeight="700"
            data-scintillation-flash-label="visible"
          >
            ✦ Đốm lóe màn S (|θ| ≈ {Math.round(hitDeg)}°)
          </text>
        ) : (
          <text x="496" y="483" textAnchor="end" fill="#7dd3fc" fontSize="10.8" fontWeight="600">
            {beamMode === "continuous" ? "Đang phát chùm α liên tục" : "Sẵn sàng khảo sát tia α"}
          </text>
        )}

        {/* =================================================================
            TOP-RIGHT PANEL (x=528..944, y=16..268): HYPERBOLIC COULOMB CLOSEUP
           ================================================================= */}
        <rect x="528" y="16" width="416" height="252" rx="10" fill="#0a1528" stroke="#1e3a5f" strokeWidth="1.2" />
        <text x="542" y="37" fill="#bae6fd" fontSize="11.2" fontWeight="800">
          QUỸ ĐẠO HYPERBOL COULOMB · Au (+79e)
        </text>
        <g data-explanatory-label="angle">
          <rect x="836" y="22" width="98" height="21" rx="5" fill="rgba(120, 53, 15, 0.92)" stroke="#fbbf24" strokeWidth="1.1" />
          <text x="885" y="36.5" textAnchor="middle" fill="#fef08a" fontSize="11" fontWeight="800">
            θ = {thetaVal.toFixed(1)}°
          </text>
        </g>

        <text
          x="542"
          y="55"
          fill="#94a3b8"
          fontSize="10.8"
          fontWeight="600"
          data-explanatory-label="trajectory"
        >
          Mô hình giải thích: b = {impactFm.toFixed(1)} fm · E = {energyMeV.toFixed(1)} MeV · d_min = {dMinFm.toFixed(1)} fm
        </text>

        <rect x="538" y="64" width="396" height="174" rx="6" fill="#060d1a" stroke="#1e293b" />

        <g clipPath="url(#ruth-coulomb-plot-clip)">
          {/* Central nuclear axis & incident impact-parameter asymptote */}
          <line x1="542" y1={ny} x2="928" y2={ny} stroke="#334155" strokeWidth="1" strokeDasharray="4 4" />
          <line x1="542" y1={ny - bPx} x2="880" y2={ny - bPx} stroke="#475569" strokeWidth="1" strokeDasharray="3 3" />

          {/* Outgoing asymptote ray & scattering angle arc theta */}
          <line x1={nx} y1={ny} x2={asympRayEnd.x} y2={asympRayEnd.y} stroke="#fbbf24" strokeWidth="1.1" strokeDasharray="4 3" strokeOpacity="0.7" />
          <path
            d={`M ${nx + thetaArcR} ${ny} A ${thetaArcR} ${thetaArcR} 0 0 0 ${thetaArcEnd.x} ${thetaArcEnd.y}`}
            fill="none"
            stroke="#fbbf24"
            strokeWidth="2.2"
          />

          {/* Impact parameter caliper b on far left */}
          {bPx >= 6 && (
            <line x1="558" y1={ny} x2="558" y2={ny - bPx} stroke="#7dd3fc" strokeWidth="1.6" />
          )}

          {/* Faint full hyperbola + bright active trajectory */}
          {fullHyperbolaPolyline && (
            <polyline points={fullHyperbolaPolyline} fill="none" stroke="#0284c7" strokeWidth="1.4" strokeOpacity="0.45" />
          )}
          {showBeam && activeHyperbolaPolyline && (
            <polyline points={activeHyperbolaPolyline} fill="none" stroke="#38bdf8" strokeWidth="2.8" markerEnd="url(#ruth-arrow-beam)" />
          )}

          {/* Closest approach dashed segment d_min & periapsis marker */}
          <line x1={nx} y1={ny} x2={periPx.x} y2={periPx.y} stroke="#fde047" strokeWidth="1.2" strokeDasharray="2 2" />
          <circle cx={periPx.x} cy={periPx.y} r="4.2" fill="#fde047" stroke="#0f172a" strokeWidth="1" />

          {/* Repulsive Electrostatic Force Vector F_C */}
          <line
            x1={periPx.x}
            y1={periPx.y}
            x2={fTip.x}
            y2={fTip.y}
            stroke="#fb7185"
            strokeWidth="2.4"
            markerEnd="url(#ruth-arrow-force)"
          />

          {/* Leader line from F_C legend badge to force vector tip */}
          <line x1="816" y1="81" x2={fTip.x} y2={fTip.y} stroke="#fb7185" strokeWidth="0.9" strokeDasharray="2 3" strokeOpacity="0.75" />

          {/* Gold Nucleus +79e */}
          <circle cx={nx} cy={ny} r="13" fill="rgba(251, 113, 133, 0.22)" />
          <circle cx={nx} cy={ny} r="6.5" fill="#fbbf24" stroke="#fb7185" strokeWidth="1.8" />
        </g>

        {/* Non-overlapping labels inside Top-Right Panel */}
        <text x="566" y={Math.min(180, Math.max(82, ny - bPx * 0.5 + 4))} fill="#7dd3fc" fontSize="11" fontWeight="700">
          b
        </text>
        <text x={nx} y="216" textAnchor="middle" fill="#fde047" fontSize="10.8" fontWeight="700">
          Hạt nhân Au (+79e)
        </text>
        <rect x="816" y="70" width="110" height="21" rx="5" fill="rgba(136, 19, 55, 0.88)" stroke="#fb7185" strokeWidth="1" />
        <text x="871" y="84.5" textAnchor="middle" fill="#fecdd3" fontSize="10.5" fontWeight="700">
          Vectơ đẩy F⃗_C
        </text>

        <text x="736" y="255" textAnchor="middle" fill="#94a3b8" fontSize="10.5" fontWeight="600">
          tan(θ/2) = k·q_α·Q_Au / (2·E·b) · Lực tĩnh điện F⃗_C = k·q_α·Q_Au / r²
        </text>

        {/* =================================================================
            BOTTOM-RIGHT PANEL (x=528..944, y=280..504): HISTOGRAM N(θ)
           ================================================================= */}
        <rect x="528" y="280" width="416" height="224" rx="10" fill="#0a1528" stroke="#1e3a5f" strokeWidth="1.2" />
        <text x="542" y="301" fill="#86efac" fontSize="12" fontWeight="800">
          PHÂN BỐ GÓC TÁN XẠ N(θ) ∝ 1 / sin⁴(θ/2)
        </text>
        <text x="932" y="301" textAnchor="end" fill="#94a3b8" fontSize="10.5" fontWeight="600">
          Thang log₁₀(N + 1)
        </text>
        <text x="542" y="318" fill="#cbd5e1" fontSize="10.3">
          Cột lục: Dữ liệu đếm theo kênh · Đường vàng: 1/sin⁴(θ/2) · Vạch lam: Kính M ({observerAngleDeg}°)
        </text>

        {/* Plot Frame & Grid */}
        <rect x={histX0} y={histY0} width={histW} height={histH} fill="#060d1a" stroke="#1e293b" />
        {[
          { y: 338, label: "10³" },
          { y: 377, label: "10²" },
          { y: 416, label: "10¹" },
          { y: 456, label: "0" },
        ].map((tk) => (
          <g key={tk.label}>
            <line x1={histX0} y1={tk.y} x2={histX1} y2={tk.y} stroke="#1e293b" strokeWidth="0.9" strokeDasharray="3 3" />
            <text x={histX0 - 6} y={tk.y + 3.5} textAnchor="end" fill="#94a3b8" fontSize="9.8">
              {tk.label}
            </text>
          </g>
        ))}

        {/* Histogram Bars */}
        {effectiveBins.map((bin, idx) => {
          const x = histX0 + ((bin.angleDeg - bin.binWidthDeg / 2) / 180) * histW + 1.5;
          const bw = Math.max(4, (bin.binWidthDeg / 180) * histW - 3);
          const barH = (Math.log10(bin.count + 1) / maxLogCount) * (histH - 6);
          const isBackscatter = bin.angleDeg > 90;
          return (
            <rect
              key={idx}
              x={x}
              y={histY1 - barH}
              width={bw}
              height={Math.max(1.5, barH)}
              rx="2"
              fill={isBackscatter ? "#fb7185" : "#22c55e"}
              fillOpacity="0.72"
            />
          );
        })}

        {/* Analytical 1/sin^4(theta/2) Curve */}
        <polyline points={theoryCurvePoints} fill="none" stroke="#fbbf24" strokeWidth="2" />

        {/* Live Microscope Angle & Current Ray Theta Markers */}
        <line x1={obsHistX} y1={histY0} x2={obsHistX} y2={histY1} stroke="#38bdf8" strokeWidth="1.8" strokeDasharray="4 2" />
        <circle cx={thetaHistX} cy={histY0 + 8} r="4.2" fill="#fde047" stroke="#0f172a" strokeWidth="1" />

        {/* X-Axis Ticks (0° .. 180°) */}
        {[0, 30, 60, 90, 120, 150, 180].map((deg) => {
          const tx = histX0 + (deg / 180) * histW;
          return (
            <text key={deg} x={tx} y="473" textAnchor="middle" fill="#cbd5e1" fontSize="10" fontWeight="600">
              {deg}°
            </text>
          );
        })}

        <text x="736" y="494" textAnchor="middle" fill="#fde047" fontSize="10.5" fontWeight="600">
          N(0°..15°) gấp ~10⁴ lần N(&gt;90°) ⇒ Nguyên tử phần lớn rỗng, điện tích dương tập trung ở hạt nhân!
        </text>
      </svg>
    </div>
  );
}
