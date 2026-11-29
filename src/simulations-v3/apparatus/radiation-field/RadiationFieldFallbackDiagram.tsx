"use client";

/**
 * RadiationFieldFallbackDiagram — Classic THPT Physics 12 exam schematic (`viewBox="0 0 980 540"`,
 * zero text overlap) showing × / • magnetic field B⃗ symbols, E⃗ vectors, Left-Hand Rule Lorentz force
 * vectors F⃗, realistic α vs β curvature & velocity fan, and Paper/Al/Pb barrier gate.
 */

import {
  computeRadiationFieldTrajectory,
  getRadiationSpeciesMeta,
  sampleDispersionBeamParticle,
  type AbsorberMaterial,
  type FieldPolarity,
  type FieldRegionMode,
  type RadiationSpecies,
} from "../../physics/radiation-field-engine";
import { ABSORBER_LABELS, type BeamSelectionMode } from "./parts";

export { RadiationFieldZnSPovOverlay } from "./RadiationFieldZnSPovOverlay";

export interface RadiationFieldFallbackDiagramProps {
  readonly beamSelection: BeamSelectionMode;
  readonly fieldMode: FieldRegionMode;
  readonly polarity: FieldPolarity;
  readonly absorber: AbsorberMaterial;
  readonly cutaway: boolean;
  readonly showCondensation: boolean;
  readonly showExplanatoryModel: boolean;
  readonly selectedPartId: string | null;
  readonly onSelectPart: (partId: string | null) => void;
}

export function RadiationFieldFallbackDiagram({
  beamSelection,
  fieldMode,
  polarity,
  absorber,
  cutaway,
  showCondensation,
  showExplanatoryModel,
  selectedPartId,
  onSelectPart,
}: RadiationFieldFallbackDiagramProps) {
  const activeSpecies: readonly RadiationSpecies[] =
    beamSelection === "all"
      ? (["alpha", "beta_minus", "beta_plus", "gamma"] as const)
      : [beamSelection];

  const trajectories = activeSpecies.map((sp) =>
    computeRadiationFieldTrajectory(sp, fieldMode, polarity, absorber),
  );

  const toSvgX = (wx: number) => 150 + ((wx + 4.6) / 9.7) * 656;
  const toSvgY = (wy: number) => 245 - (wy / 2.45) * 149;
  const isSel = (id: string) => selectedPartId === id;

  const fieldBadge =
    fieldMode === "none"
      ? "Tắt trường ngoài (E⃗ = 0, B⃗ = 0)"
      : fieldMode === "electric"
        ? polarity === "normal"
          ? "Điện trường đều E⃗ hướng xuống (−Y)"
          : "Điện trường đều E⃗ hướng lên (+Y)"
        : polarity === "normal"
          ? "Từ trường đều B⃗ ⊗ hướng vào mặt phẳng hình vẽ"
          : "Từ trường đều B⃗ ⊙ hướng ra khỏi mặt phẳng hình vẽ";

  return (
    <div data-testid="radiation-field-webgl-fallback" style={{ color: "#f8fafc" }}>
      <svg
        viewBox="0 0 980 540"
        role="img"
        aria-label="Sơ đồ chuẩn đề thi THPT Vật lí 12: tách tia alpha, beta trừ, beta cộng, gamma trong điện trường E và từ trường B kèm véc-tơ lực Lorentz F"
        style={{ width: "100%", height: "auto", display: "block", background: "#070e1b", borderRadius: "8px" }}
      >
        <defs>
          <marker id="rf-force-amber" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
            <path d="M 0 1 L 10 5 L 0 9 z" fill="#fde047" />
          </marker>
          <marker id="rf-field-sky" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5.5" markerHeight="5.5" orient="auto">
            <path d="M 0 1 L 10 5 L 0 9 z" fill="#38bdf8" />
          </marker>
        </defs>

        <rect x="16" y="12" width="948" height="36" rx="7" fill="#0f172a" stroke="#1e293b" />
        <text x="30" y="35" fill="#e0f2fe" fontSize="11.5" fontWeight="800">
          SƠ ĐỒ TÁCH TIA α, β⁻, β⁺, γ TRONG TRƯỜNG E⃗ &amp; B⃗ (SGK &amp; ĐỀ THI THPT)
        </text>
        <text x="950" y="35" textAnchor="end" fill="#fde047" fontSize="11" fontWeight="700">
          {fieldBadge}
        </text>

        <rect x="16" y="56" width="948" height="386" rx="10" fill="#091326" stroke="#1e3a5f" />

        {/* 1. Deep-Drilled Lead Collimator Block */}
        <g onClick={() => onSelectPart(isSel("lead-collimator-pig") ? null : "lead-collimator-pig")} style={{ cursor: "pointer" }}>
          <rect x="30" y="185" width="120" height="120" rx="10" fill={cutaway ? "#334155" : "#475569"} stroke={isSel("lead-collimator-pig") ? "#22d3ee" : "#d4a44c"} strokeWidth={isSel("lead-collimator-pig") ? "3" : "2"} />
          {cutaway && (
            <>
              <rect x="46" y="231" width="28" height="28" rx="5" fill="#f97316" stroke="#fde047" strokeWidth="1.4" />
              <rect x="74" y="240" width="76" height="10" fill="#fef08a" />
            </>
          )}
          <text x="90" y="172" textAnchor="middle" fill="#fde047" fontSize="11" fontWeight="800">(R₀) Khối chì khoan sâu ☢</text>
          <text x="90" y="322" textAnchor="middle" fill="#cbd5e1" fontSize="10">Chuẩn trực chùm tia +X</text>
        </g>

        {/* 4. Mechanical DPDT Reversing Knife Switch */}
        <g onClick={() => onSelectPart(isSel("polarity-reversal-switch") ? null : "polarity-reversal-switch")} style={{ cursor: "pointer" }}>
          <rect x="28" y="346" width="138" height="78" rx="8" fill="#0f172a" stroke={isSel("polarity-reversal-switch") ? "#22d3ee" : "#d97706"} strokeWidth="2" />
          <circle cx="62" cy="378" r="5" fill="#ef4444" />
          <circle cx="132" cy="378" r="5" fill="#3b82f6" />
          <line x1="97" y1="396" x2={polarity === "normal" ? "66" : "128"} y2="366" stroke="#fbbf24" strokeWidth="4.5" strokeLinecap="round" />
          <text x="97" y="415" textAnchor="middle" fill="#fde68a" fontSize="10.5" fontWeight="700">
            ⇄ Cầu dao: {polarity === "normal" ? "Cực thuận" : "Đã đảo cực"}
          </text>
        </g>

        {/* 2. Electric Field Mode */}
        {fieldMode === "electric" && (
          <g onClick={() => onSelectPart(isSel("hv-capacitor-plates") ? null : "hv-capacitor-plates")} style={{ cursor: "pointer" }}>
            <rect x="212" y="76" width="444" height="18" rx="4" fill={polarity === "normal" ? "#dc2626" : "#2563eb"} stroke={isSel("hv-capacitor-plates") ? "#22d3ee" : "#f8fafc"} strokeWidth="1.6" />
            <text x="434" y="70" textAnchor="middle" fill="#f8fafc" fontSize="11.5" fontWeight="800">
              {polarity === "normal" ? "Bản cực trên nối cọc Đỏ (+U)" : "Bản cực trên nối cọc Đen (−U)"}
            </text>
            <rect x="212" y="398" width="444" height="18" rx="4" fill={polarity === "normal" ? "#2563eb" : "#dc2626"} stroke={isSel("hv-capacitor-plates") ? "#22d3ee" : "#f8fafc"} strokeWidth="1.6" />
            <text x="434" y="432" textAnchor="middle" fill="#f8fafc" fontSize="11.5" fontWeight="800">
              {polarity === "normal" ? "Bản cực dưới nối cọc Đen (−U)" : "Bản cực dưới nối cọc Đỏ (+U)"}
            </text>
            {[250, 342, 434, 526, 618].map((ex) => (
              <line
                key={ex}
                x1={ex}
                y1={polarity === "normal" ? 102 : 390}
                x2={ex}
                y2={polarity === "normal" ? 390 : 102}
                stroke="#38bdf8"
                strokeOpacity="0.28"
                strokeWidth="1.6"
                strokeDasharray="6 4"
                markerEnd="url(#rf-field-sky)"
              />
            ))}
            <text x="266" y="122" fill="#7dd3fc" fontSize="12" fontWeight="800">E⃗ đều</text>
          </g>
        )}

        {/* 3. Magnetic Field Mode */}
        {fieldMode === "magnetic" && (
          <g onClick={() => onSelectPart(isSel("electromagnet-poles") ? null : "electromagnet-poles")} style={{ cursor: "pointer" }}>
            <rect x="208" y="80" width="452" height="332" rx="16" fill="rgba(14, 116, 144, 0.1)" stroke={isSel("electromagnet-poles") ? "#22d3ee" : "#f59e0b"} strokeWidth="2.2" strokeDasharray="8 5" />
            <text x="434" y="72" textAnchor="middle" fill="#fde68a" fontSize="11.5" fontWeight="800">
              Nam châm điện chữ U: {polarity === "normal" ? "B⃗ ⊗ vuông góc hướng vào trong" : "B⃗ ⊙ vuông góc hướng ra ngoài"}
            </text>
            {[244, 320, 396, 472, 548, 624].map((bx) =>
              [118, 182, 245, 308, 372].map((by) => (
                <g key={`${bx}-${by}`} opacity="0.46">
                  <circle cx={bx} cy={by} r="8.5" fill="none" stroke="#38bdf8" strokeWidth="1.2" />
                  {polarity === "normal" ? (
                    <>
                      <line x1={bx - 4.5} y1={by - 4.5} x2={bx + 4.5} y2={by + 4.5} stroke="#38bdf8" strokeWidth="1.5" />
                      <line x1={bx + 4.5} y1={by - 4.5} x2={bx - 4.5} y2={by + 4.5} stroke="#38bdf8" strokeWidth="1.5" />
                    </>
                  ) : (
                    <circle cx={bx} cy={by} r="2.8" fill="#38bdf8" />
                  )}
                </g>
              )),
            )}
          </g>
        )}

        <line x1="150" y1="245" x2="806" y2="245" stroke="#334155" strokeWidth="1.2" strokeDasharray="4 4" />

        {/* 5. Sliding Absorber Gate */}
        <g onClick={() => onSelectPart(isSel("sliding-absorber-gate") ? null : "sliding-absorber-gate")} style={{ cursor: "pointer" }}>
          <rect x="696" y="84" width="30" height="324" rx="4" fill="rgba(148, 163, 184, 0.08)" stroke="#475569" strokeDasharray="4 3" />
          {absorber !== "none" && (
            <rect
              x="700"
              y="88"
              width={absorber === "paper" ? 6 : absorber === "aluminum" ? 13 : 22}
              height="316"
              rx="2"
              fill={absorber === "paper" ? "#f8fafc" : absorber === "aluminum" ? "#cbd5e1" : "#334155"}
              stroke={isSel("sliding-absorber-gate") ? "#22d3ee" : "#e2e8f0"}
              strokeWidth="1.6"
            />
          )}
          <text x="711" y="74" textAnchor="middle" fill="#67e8f9" fontSize="10.5" fontWeight="800">{ABSORBER_LABELS[absorber]}</text>
        </g>

        {/* 6. Curved Millimeter-Graduated ZnS Phosphor Screen */}
        <g onClick={() => onSelectPart(isSel("curved-phosphor-screen") ? null : "curved-phosphor-screen")} style={{ cursor: "pointer" }}>
          <path d="M 776 86 Q 828 245 776 404" fill="none" stroke={isSel("curved-phosphor-screen") ? "#22d3ee" : "#10b981"} strokeWidth="8" strokeLinecap="round" />
          {[
            { wy: 2.0, lbl: "+40 mm" },
            { wy: 1.0, lbl: "+20 mm" },
            { wy: 0, lbl: "0 mm" },
            { wy: -1.0, lbl: "−20 mm" },
            { wy: -2.0, lbl: "−40 mm" },
          ].map((m) => {
            const sy = toSvgY(m.wy);
            return (
              <g key={m.lbl}>
                <line x1="806" y1={sy} x2="816" y2={sy} stroke="#6ee7b7" strokeWidth="1.5" />
                <text x="952" y={sy + 4} textAnchor="end" fill="#94a3b8" fontSize="9.5" fontFamily="monospace">{m.lbl}</text>
              </g>
            );
          })}
          <text x="886" y="74" textAnchor="middle" fill="#6ee7b7" fontSize="10.8" fontWeight="800">Màn ZnS (mm)</text>
        </g>

        {/* Trajectories, Velocity Dispersion Fans & Force Vectors F⃗ */}
        {trajectories.map((traj) => {
          const meta = getRadiationSpeciesMeta(traj.species);
          const polyPts = traj.explanatoryPoints.map((pt) => `${toSvgX(pt.x).toFixed(1)},${toSvgY(pt.y).toFixed(1)}`).join(" ");
          const endPt = traj.explanatoryPoints[traj.explanatoryPoints.length - 1];

          const isBeta = traj.species === "beta_minus" || traj.species === "beta_plus";
          const slowPts: string[] = [];
          const fastPts: string[] = [];
          if (isBeta && fieldMode !== "none") {
            for (let step = 0; step <= 26; step++) {
              const sSlow = sampleDispersionBeamParticle({ species: traj.species, fieldMode, polarity, absorber, progress: step / 26, energyFactor: 0.76 });
              const sFast = sampleDispersionBeamParticle({ species: traj.species, fieldMode, polarity, absorber, progress: step / 26, energyFactor: 1.35 });
              slowPts.push(`${toSvgX(sSlow.x).toFixed(1)},${toSvgY(sSlow.y).toFixed(1)}`);
              fastPts.unshift(`${toSvgX(sFast.x).toFixed(1)},${toSvgY(sFast.y).toFixed(1)}`);
            }
          }

          const forceAnchorIdx = traj.species === "alpha" ? 20 : 13;
          const fPt = traj.explanatoryPoints[Math.min(traj.explanatoryPoints.length - 1, forceAnchorIdx)];
          const fSign = traj.deflectionSignY;

          return (
            <g key={traj.species}>
              {slowPts.length > 0 && (
                <polygon points={[...slowPts, ...fastPts].join(" ")} fill={meta.colorHex} fillOpacity="0.18" stroke={meta.colorHex} strokeOpacity="0.42" strokeWidth="1.2" strokeDasharray="3 2" />
              )}

              {showCondensation &&
                traj.condensationDroplets.map((d, idx) => (
                  <circle key={idx} cx={toSvgX(d.x)} cy={toSvgY(d.y)} r={d.radius * 26} fill={traj.species === "gamma" ? "#bbf7d0" : "#e2e8f0"} fillOpacity={traj.species === "alpha" ? 0.78 : 0.52} />
                ))}

              {showExplanatoryModel && (
                <>
                  <polyline points={polyPts} fill="none" stroke={meta.colorHex} strokeWidth={traj.species === "alpha" ? 3.8 : 2.6} />
                  {fieldMode !== "none" && fSign !== 0 && fPt && (
                    <g>
                      <line x1={toSvgX(fPt.x)} y1={toSvgY(fPt.y)} x2={toSvgX(fPt.x)} y2={toSvgY(fPt.y) - fSign * (traj.species === "alpha" ? 26 : 36)} stroke="#fde047" strokeWidth="2.2" markerEnd="url(#rf-force-amber)" />
                      <text x={toSvgX(fPt.x) + 8} y={toSvgY(fPt.y) - fSign * (traj.species === "alpha" ? 18 : 26)} fill="#fde047" fontSize="10.5" fontWeight="800">
                        F⃗({meta.symbol})
                      </text>
                    </g>
                  )}
                  {endPt && (
                    <text
                      x={Math.min(896, toSvgX(endPt.x) + 14)}
                      y={traj.species === "alpha" && beamSelection === "all" && fieldMode !== "none" ? toSvgY(endPt.y) + (fSign > 0 ? 14 : -8) : toSvgY(endPt.y) + 4}
                      fill={meta.colorHex}
                      fontSize="12.5"
                      fontWeight="800"
                    >
                      {meta.symbol} {traj.species === "gamma" ? "(thẳng)" : isBeta ? "(quạt β)" : "(cong nhẹ)"}
                    </text>
                  )}
                </>
              )}
            </g>
          );
        })}

        {/* Bottom Exam Formula & Left-Hand Rule Reference Strip */}
        <rect x="16" y="452" width="308" height="76" rx="8" fill="#0f172a" stroke="#1e293b" />
        <text x="28" y="472" fill="#fde047" fontSize="11" fontWeight="800">1. LỰC ĐIỆN &amp; QUY TẮC BÀN TAY TRÁI (LORENTZ)</text>
        <text x="28" y="492" fill="#e2e8f0" fontSize="10.5">• F⃗_E = qE⃗ · F⃗_B = q(v⃗ × B⃗) vuông góc với v⃗</text>
        <text x="28" y="511" fill="#93c5fd" fontSize="10.2">• Hạt β⁻ (q = −e &lt; 0): chiều dòng điện ngược chiều v⃗!</text>

        <rect x="336" y="452" width="316" height="76" rx="8" fill="#0f172a" stroke="#1e293b" />
        <text x="348" y="472" fill="#38bdf8" fontSize="11" fontWeight="800">2. ĐỘ CONG QUỸ ĐẠO &amp; QUẠT TÁN SẮC VẬN TỐC β</text>
        <text x="348" y="492" fill="#e2e8f0" fontSize="10.5">• Bán kính cong R = mv / (|q|B): R_α ≫ R_β vì m_α ≈ 7 300 m_e</text>
        <text x="348" y="511" fill="#bae6fd" fontSize="10.2">• Tia β có phổ năng lượng liên tục nên xòe thành dải quạt</text>

        <rect x="664" y="452" width="300" height="76" rx="8" fill="#0f172a" stroke="#1e293b" />
        <text x="676" y="472" fill="#4ade80" fontSize="11" fontWeight="800">3. ĐỘ ĐÂM XUYÊN QUA VẬT CHẮN (HÌNH 23.4)</text>
        <text x="676" y="492" fill="#e2e8f0" fontSize="10.5">• Giấy (~0,1 mm) chặn α · Nhôm Al (3 mm) chặn β⁻/β⁺</text>
        <text x="676" y="511" fill="#86efac" fontSize="10.2">• Tia γ (q = 0) truyền thẳng, suy giảm mạnh qua chì Pb dày</text>
      </svg>
    </div>
  );
}
