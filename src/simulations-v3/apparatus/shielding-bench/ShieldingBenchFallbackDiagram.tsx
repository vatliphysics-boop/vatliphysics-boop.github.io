"use client";

/**
 * ShieldingBenchFallbackDiagram — Upgraded 2D pedagogical schematic (`viewBox="0 0 980 540"`, zero text overlap):
 * - 2D penetration cross-section (`α, β⁻, γ` through Paper → Al → Pb showing Half-Value Layer `d₁/₂ = ln 2 / μ`)
 * - Synchronized 0–100 cm optical-nuclear rail & LCD survey meter
 * - Dual graphs of exponential attenuation `I(x) = I₀·e^(−μx)` and inverse-square law `I(r) ∝ 1/r²`!
 */

import { useMemo } from "react";
import {
  ALPHA_AIR_BRAGG_CUTOFF_CM,
  computeAbsorberTransmission,
  computeAlphaAirRangeFactor,
  computeBeerLambertFactor,
  computeInverseSquareFactor,
  getLinearAttenuationPerMm,
  getShieldingSourceMeta,
  SHIELDING_THICKNESS_MM_SPECS,
  type ShieldingSafetyEvaluation,
} from "../../physics/shielding-bench-engine";
import { SHIELDING_ABSORBER_LABELS } from "./parts";

export { SgkRadiationWarningSignsRow, ShieldingSurveyMeterPovOverlay } from "./ShieldingPovAndSigns";

export interface ShieldingBenchFallbackDiagramProps {
  readonly evaluation: ShieldingSafetyEvaluation;
  readonly cutaway: boolean;
  readonly selectedPartId: string | null;
  readonly onSelectPart: (partId: string | null) => void;
}

export function ShieldingBenchFallbackDiagram({
  evaluation,
  cutaway,
  selectedPartId,
  onSelectPart,
}: ShieldingBenchFallbackDiagramProps) {
  const meta = getShieldingSourceMeta(evaluation.sourceId);
  const isSel = (id: string) => selectedPartId === id;

  const mapRailX = (cm: number) => 612 + (Math.max(0, Math.min(100, cm)) / 100) * 192;
  const gmX = mapRailX(evaluation.distanceCm);
  const alphaStopX = mapRailX(ALPHA_AIR_BRAGG_CUTOFF_CM);
  const blockedByFilter =
    evaluation.absorber !== "none" && evaluation.absorberTransmissionFactor < 0.01;
  const beamEndX = blockedByFilter
    ? 590
    : evaluation.sourceId === "am241_alpha"
      ? Math.min(gmX, alphaStopX)
      : gmX;

  const plotAbsorber =
    evaluation.absorber !== "none"
      ? evaluation.absorber
      : evaluation.sourceId === "am241_alpha"
        ? "paper"
        : evaluation.sourceId === "sr90_beta"
          ? "aluminum"
          : "lead";
  const maxXmm = SHIELDING_THICKNESS_MM_SPECS[plotAbsorber].max;
  const plotMu = getLinearAttenuationPerMm(evaluation.sourceId, plotAbsorber);
  const plotHvl = plotMu > 0 ? Math.LN2 / plotMu : null;

  const attX = (xMm: number) => 68 + (Math.min(maxXmm, Math.max(0, xMm)) / Math.max(0.01, maxXmm)) * 392;
  const attY = (frac: number) => 332 + (1 - Math.min(1, Math.max(0, frac))) * 158;

  const attCurvePts = useMemo(() => {
    const pts: string[] = [];
    for (let i = 0; i <= 48; i++) {
      const xm = (maxXmm * i) / 48;
      const tr =
        evaluation.sourceId === "cs137_gamma"
          ? computeBeerLambertFactor(plotMu, xm)
          : xm === 0
            ? 1
            : computeAbsorberTransmission(evaluation.sourceId, plotAbsorber, xm);
      pts.push(`${attX(xm).toFixed(1)},${attY(tr).toFixed(1)}`);
    }
    return pts.join(" ");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [evaluation.sourceId, plotAbsorber, maxXmm, plotMu]);

  const invX = (rCm: number) => 552 + ((Math.min(100, Math.max(5, rCm)) - 5) / 95) * 392;
  const invNormAt = (rCm: number) => {
    const inv = Math.min(1.4, computeInverseSquareFactor(rCm, 10));
    const air = evaluation.sourceId === "am241_alpha" ? computeAlphaAirRangeFactor(rCm) : 1;
    return Math.min(1, (inv * air) / 1.0);
  };
  const invY = (normVal: number) => 332 + (1 - Math.min(1, Math.max(0, normVal))) * 158;

  const invCurvePts = useMemo(() => {
    const pts: string[] = [];
    for (let r = 10; r <= 100; r += 2) {
      pts.push(`${invX(r).toFixed(1)},${invY(invNormAt(r)).toFixed(1)}`);
    }
    return pts.join(" ");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [evaluation.sourceId]);

  const alarmHex =
    evaluation.safetyLevel === "safe"
      ? "#22c55e"
      : evaluation.safetyLevel === "caution"
        ? "#f59e0b"
        : "#ef4444";

  return (
    <div data-testid="shielding-bench-webgl-fallback" style={{ color: "#f8fafc" }}>
      <svg
        viewBox="0 0 980 540"
        role="img"
        aria-label="Sơ đồ 2D che chắn bức xạ α, β, γ qua Giấy, Nhôm, Chì và đồ thị suy giảm mũ e mũ trừ mu x cùng định luật 1 trên r bình phương"
        style={{ width: "100%", height: "auto", display: "block", background: "#070f1d", borderRadius: "8px" }}
      >
        <rect x="16" y="12" width="948" height="34" rx="7" fill="#0f172a" stroke="#1e293b" />
        <text x="28" y="34" fill="#e0f2fe" fontSize="11.4" fontWeight="800">
          CHE CHẮN BỨC XẠ α, β⁻, γ (GIẤY · NHÔM · CHÌ) &amp; ĐỊNH LUẬT KHOẢNG CÁCH 1/r²
        </text>
        <text x="952" y="34" textAnchor="end" fill="#fde047" fontSize="10.8" fontFamily="monospace" fontWeight="700">
          {meta.nuclide} ({meta.raySymbol}) · r={evaluation.distanceCm}cm · Ḑ={evaluation.totalDoseRateUsvPerH.toFixed(2)} µSv/h
        </text>

        {/* TOP-LEFT: PENETRATION CROSS-SECTION α, β, γ */}
        <rect x="16" y="54" width="466" height="220" rx="10" fill="#0b1528" stroke="#1e3a5f" />
        <text x="28" y="75" fill="#fde047" fontSize="11.5" fontWeight="800">
          1. MẶT CẮT ĐÂM XUYÊN α, β⁻, γ &amp; BỀ DÀY MỘT NỬA d₁/₂ = ln 2 / μ
        </text>

        <g onClick={() => onSelectPart(isSel("sealed-source-holder") ? null : "sealed-source-holder")} style={{ cursor: "pointer" }}>
          <rect x="28" y="96" width="64" height="142" rx="7" fill="#1e293b" stroke="#94a3b8" strokeWidth="1.5" />
          <text x="60" y="122" textAnchor="middle" fill="#fb923c" fontSize="12" fontWeight="800">α (⁴He)</text>
          <text x="60" y="170" textAnchor="middle" fill="#38bdf8" fontSize="12" fontWeight="800">β⁻ (e⁻)</text>
          <text x="60" y="218" textAnchor="middle" fill="#4ade80" fontSize="12" fontWeight="800">γ (hν)</text>
        </g>

        <g onClick={() => onSelectPart(isSel("micrometer-filter-tray") ? null : "micrometer-filter-tray")} style={{ cursor: "pointer" }}>
          <rect x="140" y="92" width="12" height="150" rx="2" fill="#f8fafc" stroke="#cbd5e1" />
          <text x="146" y="258" textAnchor="middle" fill="#f8fafc" fontSize="10" fontWeight="700">Giấy (0,1 mm)</text>
          <rect x="236" y="92" width="24" height="150" rx="2" fill="#cbd5e1" stroke="#94a3b8" />
          <text x="248" y="258" textAnchor="middle" fill="#bae6fd" fontSize="10" fontWeight="700">Nhôm Al (3 mm)</text>
          <rect x="332" y="92" width="84" height="150" rx="3" fill="#334155" stroke="#94a3b8" strokeWidth="1.5" />
          <line x1="360" y1="92" x2="360" y2="242" stroke="#fde047" strokeWidth="1.2" strokeDasharray="3 3" />
          <line x1="388" y1="92" x2="388" y2="242" stroke="#fde047" strokeWidth="1.2" strokeDasharray="3 3" />
          <text x="374" y="88" textAnchor="middle" fill="#fde047" fontSize="9.5" fontWeight="700">d₁/₂ · 2d₁/₂</text>
          <text x="374" y="258" textAnchor="middle" fill="#cbd5e1" fontSize="10" fontWeight="700">Chì Pb dày (I₀ → I₀/2 → I₀/4)</text>
        </g>

        <line x1="92" y1="118" x2="140" y2="118" stroke="#fb923c" strokeWidth="4" />
        <circle cx="140" cy="118" r="4.5" fill="#fb923c" />
        <text x="160" y="122" fill="#fdba74" fontSize="9.5" fontWeight="700">Chặn 100%</text>

        <line x1="92" y1="166" x2="236" y2="166" stroke="#38bdf8" strokeWidth="3" />
        <circle cx="236" cy="166" r="4.5" fill="#38bdf8" />
        <text x="266" y="170" fill="#7dd3fc" fontSize="9.5" fontWeight="700">Chặn β⁻</text>

        <line x1="92" y1="214" x2="332" y2="214" stroke="#4ade80" strokeWidth="3.4" />
        <line x1="332" y1="214" x2="360" y2="214" stroke="#4ade80" strokeWidth="2.6" strokeOpacity="0.8" />
        <line x1="360" y1="214" x2="388" y2="214" stroke="#4ade80" strokeWidth="1.9" strokeOpacity="0.6" />
        <line x1="388" y1="214" x2="466" y2="214" stroke="#4ade80" strokeWidth="1.3" strokeOpacity="0.45" strokeDasharray="4 3" />
        <text x="424" y="204" fill="#86efac" fontSize="9.5" fontWeight="700">I₀·e^(−μx)</text>

        {/* TOP-RIGHT: LIVE 0–100 cm BENCH & LCD METER */}
        <rect x="496" y="54" width="468" height="220" rx="10" fill="#0b1528" stroke="#1e3a5f" />
        <text x="510" y="75" fill="#7dd3fc" fontSize="11.5" fontWeight="800">
          2. BÀN RAY QUANG – HẠT NHÂN 0–100 cm &amp; ĐỒNG HỒ SUẤT LIỀU LCD
        </text>

        <g onClick={() => onSelectPart(isSel("warning-signs-placard") ? null : "warning-signs-placard")} style={{ cursor: "pointer" }}>
          <polygon points="524,84 538,108 510,108" fill="#facc15" stroke="#0f172a" strokeWidth="1.5" />
          <polygon points="554,84 568,108 540,108" fill="#dc2626" stroke="#0f172a" strokeWidth="1.5" />
        </g>

        <g onClick={() => onSelectPart(isSel("sealed-source-holder") ? null : "sealed-source-holder")} style={{ cursor: "pointer" }}>
          <rect x="510" y="124" width="54" height="52" rx="6" fill={cutaway ? "#334155" : "#475569"} stroke={isSel("sealed-source-holder") ? "#22d3ee" : "#facc15"} strokeWidth="2" />
          {cutaway && <circle cx="537" cy="150" r="9" fill={meta.colorHex} />}
          <text x="537" y="191" textAnchor="middle" fill="#fde047" fontSize="9.8" fontWeight="700">{meta.nuclide}</text>
        </g>

        <g onClick={() => onSelectPart(isSel("micrometer-filter-tray") ? null : "micrometer-filter-tray")} style={{ cursor: "pointer" }}>
          <rect x="578" y="112" width="18" height="76" rx="3" fill="rgba(148,163,184,0.14)" stroke="#64748b" strokeDasharray="3 2" />
          {evaluation.absorber !== "none" && (
            <rect
              x="580"
              y="116"
              width={evaluation.absorber === "paper" ? 4 : evaluation.absorber === "aluminum" ? 9 : 14}
              height="68"
              fill={evaluation.absorber === "paper" ? "#f8fafc" : evaluation.absorber === "aluminum" ? "#cbd5e1" : "#334155"}
            />
          )}
          <text x="587" y="105" textAnchor="middle" fill="#67e8f9" fontSize="9" fontWeight="700">
            {SHIELDING_ABSORBER_LABELS[evaluation.absorber].split(" ")[0]}
          </text>
        </g>

        <polygon points={`564,150 ${beamEndX},${150 - (beamEndX - 564) * 0.12} ${beamEndX},${150 + (beamEndX - 564) * 0.12}`} fill={meta.colorHex} fillOpacity={Math.max(0.14, evaluation.absorberTransmissionFactor * 0.4)} />

        <g onClick={() => onSelectPart(isSel("optical-nuclear-rail") ? null : "optical-nuclear-rail")} style={{ cursor: "pointer" }}>
          <rect x="510" y="216" width="304" height="14" rx="3" fill="#64748b" stroke={isSel("optical-nuclear-rail") ? "#22d3ee" : "none"} strokeWidth="2" />
          {[0, 20, 40, 60, 80, 100].map((d) => {
            const tx = mapRailX(d);
            return (
              <g key={d}>
                <line x1={tx} y1="216" x2={tx} y2="225" stroke="#0f172a" strokeWidth="1.4" />
                <text x={tx} y="244" textAnchor="middle" fill="#cbd5e1" fontSize="9">{d}</text>
              </g>
            );
          })}
          <text x="708" y="262" textAnchor="middle" fill="#94a3b8" fontSize="9.5">Thước nhôm r (0 – 100 cm)</text>
        </g>

        <g onClick={() => onSelectPart(isSel("gm-carriage-probe") ? null : "gm-carriage-probe")} style={{ cursor: "pointer" }}>
          <rect x={gmX} y="132" width="52" height="34" rx="6" fill="#1e293b" stroke={isSel("gm-carriage-probe") ? "#22d3ee" : "#38bdf8"} strokeWidth="2" />
          <line x1={gmX + 2} y1="136" x2={gmX + 2} y2="162" stroke="#f59e0b" strokeWidth="3.5" />
          <rect x={gmX + 20} y="166" width="12" height="50" fill="#475569" />
          <circle cx={gmX + 26} cy="208" r="4.5" fill="#d4a44c" />
          <text x={gmX + 26} y="124" textAnchor="middle" fill="#7dd3fc" fontSize="9.5" fontWeight="700">r={evaluation.distanceCm}cm</text>
        </g>

        <g onClick={() => onSelectPart(isSel("survey-meter-unit") ? null : "survey-meter-unit")} style={{ cursor: "pointer" }}>
          <rect x="828" y="88" width="124" height="170" rx="8" fill="#06131f" stroke={isSel("survey-meter-unit") ? "#22d3ee" : alarmHex} strokeWidth="2" />
          <circle cx="936" cy="102" r="6" fill={alarmHex} />
          <text x="838" y="106" fill="#94a3b8" fontSize="9.5" fontWeight="800">SURVEY LCD</text>
          <text x="838" y="138" fill="#38bdf8" fontSize="16" fontFamily="monospace" fontWeight="800">{evaluation.totalDoseRateUsvPerH.toFixed(2)}</text>
          <text x="838" y="154" fill="#7dd3fc" fontSize="10" fontWeight="700">µSv/h</text>
          <text x="838" y="182" fill="#fde047" fontSize="13" fontFamily="monospace" fontWeight="700">{Math.round(evaluation.meanCpm)} CPM</text>
          <text x="838" y="210" fill="#6ee7b7" fontSize="11.5" fontFamily="monospace" fontWeight="700">D={evaluation.accumulatedDoseUsv.toFixed(1)} µSv</text>
          <text x="838" y="236" fill="#cbd5e1" fontSize="9.5">Δt = {evaluation.exposureMinutes} phút</text>
        </g>

        {/* BOTTOM-LEFT GRAPH: I(x) = I₀·e^(−μx) */}
        <rect x="16" y="284" width="466" height="244" rx="10" fill="#0b1528" stroke="#1e3a5f" />
        <text x="28" y="306" fill="#38bdf8" fontSize="10.8" fontWeight="800">SUY GIẢM QUA VẬT CHẮN: I(x) = I₀ · e^(−μx)</text>
        <text x="468" y="306" textAnchor="end" fill="#fde047" fontSize="9.8" fontWeight="700">
          {plotHvl && plotHvl <= maxXmm * 2 ? `d₁/₂ = ln 2 / μ ≈ ${plotHvl.toFixed(2)} mm` : `μ = ${plotMu.toFixed(3)} mm⁻¹`}
        </text>

        {[1, 0.5, 0.25, 0].map((f) => (
          <g key={f}>
            <line x1="68" y1={attY(f)} x2="460" y2={attY(f)} stroke="#1e293b" strokeDasharray={f === 0 ? undefined : "3 3"} />
            <text x="62" y={attY(f) + 3.5} textAnchor="end" fill="#94a3b8" fontSize="9.5">{Math.round(f * 100)}%</text>
          </g>
        ))}
        {[0, 0.25, 0.5, 0.75, 1].map((u) => {
          const xm = u * maxXmm;
          return <text key={u} x={attX(xm)} y="506" textAnchor="middle" fill="#cbd5e1" fontSize="9.2">{xm.toFixed(maxXmm <= 1 ? 2 : 0)}mm</text>;
        })}
        <path d="M 68 326 V 490 H 460" fill="none" stroke="#64748b" strokeWidth="1.5" />
        <polyline points={attCurvePts} fill="none" stroke="#38bdf8" strokeWidth="2.6" />

        {plotHvl && plotHvl <= maxXmm && (
          <g>
            <line x1={attX(plotHvl)} y1={attY(0.5)} x2={attX(plotHvl)} y2="490" stroke="#fde047" strokeWidth="1.4" strokeDasharray="4 3" />
            <circle cx={attX(plotHvl)} cy={attY(0.5)} r="4" fill="#fde047" />
            <text x={attX(plotHvl) + 6} y={attY(0.5) - 6} fill="#fde047" fontSize="9.5" fontWeight="700">d₁/₂ (50%)</text>
          </g>
        )}

        <circle cx={attX(evaluation.thicknessMm)} cy={attY(evaluation.absorberTransmissionFactor)} r="5" fill="#4ade80" stroke="#ffffff" strokeWidth="1.4" />
        <text x="264" y="521" textAnchor="middle" fill="#94a3b8" fontSize="9.5">
          Đang chọn: x = {evaluation.thicknessMm.toFixed(2)} mm → Truyền qua {(evaluation.absorberTransmissionFactor * 100).toFixed(1)}%
        </text>

        {/* BOTTOM-RIGHT GRAPH: INVERSE-SQUARE 1/r² */}
        <rect x="496" y="284" width="468" height="244" rx="10" fill="#0b1528" stroke="#1e3a5f" />
        <text x="510" y="306" fill="#4ade80" fontSize="10.8" fontWeight="800">KHOẢNG CÁCH AN TOÀN: I(r) = I₀ · (r₀/r)²</text>
        <text x="950" y="306" textAnchor="end" fill="#fde047" fontSize="9.8" fontWeight="700">Chuẩn r₀ = 10 cm (100%)</text>

        {[1, 0.5, 0.25, 0].map((f) => (
          <g key={f}>
            <line x1="552" y1={invY(f)} x2="944" y2={invY(f)} stroke="#1e293b" strokeDasharray={f === 0 ? undefined : "3 3"} />
            <text x="546" y={invY(f) + 3.5} textAnchor="end" fill="#94a3b8" fontSize="9.5">{Math.round(f * 100)}%</text>
          </g>
        ))}
        {[10, 20, 40, 60, 80, 100].map((r) => (
          <text key={r} x={invX(r)} y="506" textAnchor="middle" fill="#cbd5e1" fontSize="9.2">{r}cm</text>
        ))}
        <path d="M 552 326 V 490 H 944" fill="none" stroke="#64748b" strokeWidth="1.5" />
        <polyline points={invCurvePts} fill="none" stroke="#4ade80" strokeWidth="2.6" />

        {evaluation.sourceId !== "am241_alpha" && (
          <g>
            <circle cx={invX(20)} cy={invY(0.25)} r="3.8" fill="#38bdf8" />
            <text x={invX(20) + 8} y={invY(0.25) - 5} fill="#7dd3fc" fontSize="9.5" fontWeight="700">2r₀ → I₀/4</text>
          </g>
        )}

        <line x1={invX(evaluation.distanceCm)} y1="332" x2={invX(evaluation.distanceCm)} y2="490" stroke="#fde047" strokeWidth="1.4" strokeDasharray="4 3" />
        <circle cx={invX(evaluation.distanceCm)} cy={invY(invNormAt(evaluation.distanceCm))} r="5" fill="#fde047" stroke="#0f172a" strokeWidth="1.4" />
        <text x="748" y="521" textAnchor="middle" fill="#94a3b8" fontSize="9.5">
          {evaluation.sourceId === "am241_alpha"
            ? "Tia α dừng hẳn trong không khí ở r > 8,5 cm (tầm bay Bragg hữu hạn)"
            : `Tại r = ${evaluation.distanceCm} cm: Hệ số khoảng cách (10/${evaluation.distanceCm})² = ${(evaluation.inverseSquareFactor * 100).toFixed(1)}%`}
        </text>
      </svg>
    </div>
  );
}
