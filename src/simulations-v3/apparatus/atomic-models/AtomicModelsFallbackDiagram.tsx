"use client";

/**
 * AtomicModelsFallbackDiagram — Sơ đồ Nguyên lí 2D chuẩn SGK & Đề thi (viewBox="0 0 980 540")
 * Đối chứng trực quan 3 cột song song:
 *   1) Buồng A · Mô hình Thomson (1904): cầu dương phân bố đều (~10⁻¹⁰ m) -> chùm α đi xuyên thẳng θ < 0,1°
 *   2) Buồng B · Mô hình Hạt nhân Rutherford (1911): hạt nhân +Ze đặc (~10⁻¹⁵ m) -> đường cong hyperbol & tán xạ ngược > 90°
 *   3) Đám mây Lượng tử 1s (Hydrogen, lát cắt z = 0): mật độ |ψ₁ₛ(r)|² ∝ exp(−2r/a₀)
 * Kèm 2 đồ thị định lượng bên dưới: Mật độ điện tích dương ρ(r) và Cường độ điện trường xuyên tâm E(r).
 * Đảm bảo TUYỆT ĐỐI KHÔNG CHỒNG LẤP bất kỳ thẻ <text> nào!
 */

import { useMemo } from "react";
import {
  summarizeElectronSamples,
  THOMSON_MAX_DEFLECTION_DEG,
  type AtomicModelId,
  type ElectronSamplePoint,
} from "../../physics/atomic-models-engine";

export interface AtomicModelsFallbackDiagramProps {
  readonly activeModel: AtomicModelId;
  readonly compareSideBySide: boolean;
  readonly showPositiveCharge: boolean;
  readonly samples: readonly ElectronSamplePoint[];
  readonly highlightLatest: boolean;
  readonly selectedPartId: string | null;
  readonly onSelectPart: (partId: string | null) => void;
}

const CLOUD_PX_PER_A0 = 26;

export function AtomicModelsFallbackDiagram({
  activeModel,
  compareSideBySide,
  showPositiveCharge,
  samples,
  highlightLatest,
  selectedPartId,
  onSelectPart,
}: AtomicModelsFallbackDiagramProps) {
  const latest = highlightLatest && samples.length > 0 ? samples[samples.length - 1] : null;
  const stats = useMemo(() => summarizeElectronSamples(samples), [samples]);

  const thomsonHighlighted =
    selectedPartId === "chamber-thomson" ||
    (!selectedPartId && (compareSideBySide || activeModel === "thomson"));
  const rutherfordHighlighted =
    selectedPartId === "chamber-rutherford" ||
    (!selectedPartId && (compareSideBySide || activeModel === "rutherford"));
  const cloudHighlighted =
    selectedPartId === "quantum-cloud-chamber" ||
    (!selectedPartId && activeModel === "cloud");

  const activeBannerText = compareSideBySide
    ? "Đối chứng song song Thomson & Rutherford"
    : activeModel === "thomson"
      ? "Đang xét: Mô hình Thomson (1904)"
      : activeModel === "rutherford"
        ? "Đang xét: Mô hình Hạt nhân Rutherford (1911)"
        : `Đang xét: Đám mây Lượng tử 1s (${samples.length} mẫu)`;

  return (
    <svg
      viewBox="0 0 980 540"
      style={{ width: "100%", height: "auto", display: "block" }}
      role="img"
      aria-label="Sơ đồ đối chứng 2D mô hình nguyên tử Thomson, Rutherford và đám mây lượng tử 1s kèm đồ thị mật độ điện tích dương ρ(r) và điện trường xuyên tâm E(r)"
    >
      <defs>
        <clipPath id="atomic-cloud-slice-clip">
          <rect x="668" y="96" width="286" height="196" rx="6" />
        </clipPath>
        <marker
          id="atomic-alpha-tip-blue"
          viewBox="0 0 10 10"
          refX="8"
          refY="5"
          markerWidth="5"
          markerHeight="5"
          orient="auto"
        >
          <path d="M 0 1.5 L 10 5 L 0 8.5 z" fill="#38bdf8" />
        </marker>
        <marker
          id="atomic-alpha-tip-amber"
          viewBox="0 0 10 10"
          refX="8"
          refY="5"
          markerWidth="5.5"
          markerHeight="5.5"
          orient="auto"
        >
          <path d="M 0 1.5 L 10 5 L 0 8.5 z" fill="#fbbf24" />
        </marker>
        <marker
          id="atomic-alpha-tip-rose"
          viewBox="0 0 10 10"
          refX="8"
          refY="5"
          markerWidth="5.5"
          markerHeight="5.5"
          orient="auto"
        >
          <path d="M 0 1.5 L 10 5 L 0 8.5 z" fill="#fb7185" />
        </marker>
      </defs>

      {/* Outer Frame */}
      <rect x="4" y="4" width="972" height="532" rx="12" fill="#07101e" stroke="#1e293b" strokeWidth="1.5" />

      {/* Top Header Strip */}
      <text x="20" y="30" fill="#e2e8f0" fontSize="12.5" fontWeight="800">
        ĐỐI CHỨNG CẤU TRÚC NGUYÊN TỬ: TÁN XẠ HẠT α, MẬT ĐỘ ĐIỆN TÍCH ρ(r) &amp; ĐIỆN TRƯỜNG E(r)
      </text>
      <text x="960" y="30" textAnchor="end" fill="#7dd3fc" fontSize="11.5" fontWeight="700">
        {activeBannerText}
      </text>
      <line x1="16" y1="40" x2="964" y2="40" stroke="#1e293b" strokeWidth="1" />

      {/* =====================================================================
          COL 1 (x=16..326, y=48..324): BUỒNG A · MÔ HÌNH THOMSON (1904)
         ===================================================================== */}
      <g
        data-fallback-part="chamber-thomson"
        onClick={() => onSelectPart(selectedPartId === "chamber-thomson" ? null : "chamber-thomson")}
        style={{ cursor: "pointer" }}
      >
        <rect
          x="16"
          y="48"
          width="310"
          height="276"
          rx="10"
          fill="#0a1528"
          stroke={thomsonHighlighted ? "#38bdf8" : "#1e3a5f"}
          strokeWidth={thomsonHighlighted ? "2" : "1.2"}
        />
        <text x="28" y="68" fill="#fca5a5" fontSize="11.3" fontWeight="800">
          1. Buồng A · Thomson
        </text>
        <text x="314" y="68" textAnchor="end" fill="#7dd3fc" fontSize="10.6" fontWeight="700">
          θ_max ≈ {THOMSON_MAX_DEFLECTION_DEG.toFixed(2)}° (&lt;0,1°)
        </text>
        <text x="28" y="85" fill="#94a3b8" fontSize="10.2">
          Cầu dương +Ze trải đều (R_a ≈ 10⁻¹⁰ m) · e⁻ rải rác
        </text>

        <rect x="26" y="96" width="290" height="196" rx="6" fill="#060d1a" stroke="#1e293b" />

        {/* Collimator Alpha Gun A */}
        <rect x="34" y="178" width="42" height="32" rx="4" fill="#475569" stroke="#fbbf24" strokeWidth="1.2" />
        <text x="55" y="198" textAnchor="middle" fill="#fef08a" fontSize="9.8" fontWeight="700">
          Nguồn α
        </text>

        {/* Parallel Alpha Rays passing virtually straight (< 0.1 deg) */}
        {[-38, -23, -8, 8, 23, 38].map((dy) => (
          <line
            key={dy}
            x1="76"
            y1={194 + dy}
            x2="286"
            y2={194 + dy + dy * 0.015}
            stroke="#38bdf8"
            strokeWidth="1.8"
            strokeOpacity="0.88"
            markerEnd="url(#atomic-alpha-tip-blue)"
          />
        ))}

        {/* Diffuse Positive Sphere */}
        <circle
          cx="182"
          cy="194"
          r="54"
          fill={showPositiveCharge ? "rgba(248, 113, 113, 0.25)" : "rgba(148, 163, 184, 0.08)"}
          stroke={showPositiveCharge ? "#f87171" : "#64748b"}
          strokeWidth="1.8"
        />
        {showPositiveCharge &&
          [
            [-22, -20],
            [22, -20],
            [0, 0],
            [-22, 22],
            [22, 22],
          ].map(([dx, dy], idx) => (
            <text
              key={idx}
              x={182 + dx}
              y={198 + dy}
              textAnchor="middle"
              fill="#fecaca"
              fontSize="11"
              fontWeight="800"
            >
              +
            </text>
          ))}
        {/* Stationary embedded electrons */}
        {[
          [-30, 4],
          [28, -2],
          [0, -28],
          [2, 30],
        ].map(([ex, ey], idx) => (
          <circle key={idx} cx={182 + ex} cy={194 + ey} r="3.6" fill="#38bdf8" stroke="#e0f2fe" strokeWidth="0.8" />
        ))}

        {/* ZnS Screen Arc A */}
        <path d="M 284 134 A 72 72 0 0 1 284 254" fill="none" stroke="#4ade80" strokeWidth="4.5" strokeLinecap="round" />
        <circle cx="297" cy="194" r="6.5" fill="#86efac" />

        <text x="171" y="311" textAnchor="middle" fill="#86efac" fontSize="10.5" fontWeight="700">
          100% tia α đi xuyên thẳng · Không có phản xạ!
        </text>
      </g>

      {/* =====================================================================
          COL 2 (x=335..645, y=48..324): BUỒNG B · MÔ HÌNH RUTHERFORD (1911)
         ===================================================================== */}
      <g
        data-fallback-part="chamber-rutherford"
        onClick={() => onSelectPart(selectedPartId === "chamber-rutherford" ? null : "chamber-rutherford")}
        style={{ cursor: "pointer" }}
      >
        <rect
          x="335"
          y="48"
          width="310"
          height="276"
          rx="10"
          fill="#0a1528"
          stroke={rutherfordHighlighted ? "#fb7185" : "#1e3a5f"}
          strokeWidth={rutherfordHighlighted ? "2" : "1.2"}
        />
        <text x="347" y="68" fill="#fde047" fontSize="12" fontWeight="800">
          2. Buồng B · Rutherford (1911)
        </text>
        <text x="633" y="68" textAnchor="end" fill="#fda4af" fontSize="11" fontWeight="700">
          Có tia lệch &gt; 90°!
        </text>
        <text x="347" y="85" fill="#94a3b8" fontSize="10.2">
          Hạt nhân +Ze đặc cực nhỏ (R_hn ≈ 10⁻¹⁵ m) ở tâm
        </text>

        <rect x="345" y="96" width="290" height="196" rx="6" fill="#060d1a" stroke="#1e293b" />

        {/* Collimator Alpha Gun B */}
        <rect x="353" y="178" width="42" height="32" rx="4" fill="#475569" stroke="#fbbf24" strokeWidth="1.2" />
        <text x="374" y="198" textAnchor="middle" fill="#fef08a" fontSize="9.8" fontWeight="700">
          Nguồn α
        </text>

        {/* Surround 300 deg ZnS Screen Ring B */}
        <path
          d="M 436 254 A 78 74 0 1 0 436 134"
          fill="none"
          stroke="#4ade80"
          strokeWidth="4"
          strokeOpacity="0.82"
          strokeLinecap="round"
        />

        {/* Classical Planetary Electron Orbits */}
        <ellipse
          cx="504"
          cy="194"
          rx="54"
          ry="24"
          transform="rotate(-24 504 194)"
          fill="none"
          stroke="#38bdf8"
          strokeOpacity="0.38"
          strokeDasharray="4 3"
        />
        <ellipse
          cx="504"
          cy="194"
          rx="54"
          ry="24"
          transform="rotate(26 504 194)"
          fill="none"
          stroke="#38bdf8"
          strokeOpacity="0.38"
          strokeDasharray="4 3"
        />

        {/* Majority (>99%) Straight Alpha Rays through empty space */}
        {[-40, -24, 24, 40].map((dy) => (
          <line
            key={dy}
            x1="395"
            y1={194 + dy}
            x2="574"
            y2={194 + dy}
            stroke="#7dd3fc"
            strokeWidth="1.7"
            markerEnd="url(#atomic-alpha-tip-blue)"
          />
        ))}

        {/* Grazing Hyperbolic Wide-Angle Coulomb Deflection */}
        <path
          d="M 395 186 L 478 186 Q 502 185 554 132"
          fill="none"
          stroke="#fbbf24"
          strokeWidth="2.2"
          markerEnd="url(#atomic-alpha-tip-amber)"
        />
        <circle cx="557" cy="129" r="4" fill="#fde047" />

        {/* Near-Head-On Hyperbolic Backscattering (> 90 deg) */}
        <path
          d="M 395 198 L 484 198 Q 499 199 438 252"
          fill="none"
          stroke="#fb7185"
          strokeWidth="2.5"
          markerEnd="url(#atomic-alpha-tip-rose)"
        />
        <circle cx="435" cy="254" r="4.8" fill="#fb7185" stroke="#ffffff" strokeWidth="1" />

        {/* Tiny Concentrated Positive Nucleus */}
        {showPositiveCharge && <circle cx="504" cy="194" r="14" fill="rgba(255, 77, 79, 0.28)" />}
        <circle cx="504" cy="194" r="5" fill="#ff4d4f" stroke="#fde047" strokeWidth="1.4" />
        <circle cx="582" cy="194" r="5.8" fill="#86efac" />

        {/* Non-overlapping backscatter callout inside bottom of Chamber B */}
        <text x="504" y="280" textAnchor="middle" fill="#fda4af" fontSize="10.2" fontWeight="700">
          ✦ Tán xạ ngược θ &gt; 90° (tỉ lệ ~10⁻⁴)
        </text>

        <text x="490" y="311" textAnchor="middle" fill="#fde047" fontSize="10.5" fontWeight="700">
          &gt;99% đi thẳng · Tia sát hạt nhân dội ngược Hyperbol
        </text>
      </g>

      {/* =====================================================================
          COL 3 (x=654..964, y=48..324): ĐÁM MÂY LƯỢNG TỬ HYDROGEN 1s (z = 0)
         ===================================================================== */}
      <g
        data-fallback-part="quantum-cloud-chamber"
        onClick={() =>
          onSelectPart(selectedPartId === "quantum-cloud-chamber" ? null : "quantum-cloud-chamber")
        }
        style={{ cursor: "pointer" }}
      >
        <rect
          x="654"
          y="48"
          width="310"
          height="276"
          rx="10"
          fill="#0a1528"
          stroke={cloudHighlighted ? "#38bdf8" : "#1e3a5f"}
          strokeWidth={cloudHighlighted ? "2" : "1.2"}
        />
        <text x="666" y="68" fill="#7dd3fc" fontSize="12" fontWeight="800">
          3. Đám mây Lượng tử 1s (z = 0)
        </text>
        <text x="952" y="68" textAnchor="end" fill="#bae6fd" fontSize="11" fontWeight="700">
          {samples.length} mẫu đo
        </text>
        <text x="666" y="85" fill="#94a3b8" fontSize="10.2">
          Mật độ |ψ₁ₛ(r)|² = (1/πa₀³)·e⁻²ʳ/ᵃ⁰ quanh hạt nhân
        </text>

        <rect x="668" y="96" width="286" height="196" rx="6" fill="#060d1a" stroke="#1e293b" />

        <g clipPath="url(#atomic-cloud-slice-clip)">
          <line x1="674" y1="194" x2="948" y2="194" stroke="#1e293b" />
          <line x1="811" y1="102" x2="811" y2="286" stroke="#1e293b" />

          {/* Analytical 1s soft radial glow */}
          <circle cx="811" cy="194" r={CLOUD_PX_PER_A0 * 1.8} fill="rgba(56, 189, 248, 0.06)" />
          <circle cx="811" cy="194" r={CLOUD_PX_PER_A0} fill="rgba(56, 189, 248, 0.12)" />

          {/* Bohr Radius Reference Circles 1a0 & 2a0 */}
          <circle
            cx="811"
            cy="194"
            r={CLOUD_PX_PER_A0}
            fill="none"
            stroke="#38bdf8"
            strokeOpacity="0.55"
            strokeDasharray="4 3"
          />
          <circle
            cx="811"
            cy="194"
            r={CLOUD_PX_PER_A0 * 2}
            fill="none"
            stroke="#475569"
            strokeDasharray="2 4"
          />

          {samples.map((pt) => (
            <circle
              key={pt.id}
              cx={811 + pt.xA0 * CLOUD_PX_PER_A0}
              cy={194 - pt.yA0 * CLOUD_PX_PER_A0}
              r={samples.length > 250 ? 1.8 : 2.3}
              fill="#38bdf8"
              fillOpacity="0.88"
            />
          ))}

          {latest && (
            <circle
              cx={811 + latest.xA0 * CLOUD_PX_PER_A0}
              cy={194 - latest.yA0 * CLOUD_PX_PER_A0}
              r="6"
              fill="none"
              stroke="#fde047"
              strokeWidth="1.8"
            />
          )}

          {/* Central Proton +1e */}
          <circle
            cx="811"
            cy="194"
            r={showPositiveCharge ? "4.8" : "3.4"}
            fill="#ff4d4f"
            stroke="#ffffff"
            strokeWidth="1"
          />
        </g>

        <text x="842" y="188" fill="#93c5fd" fontSize="9.8" fontWeight="700">
          1a₀
        </text>
        <text x="869" y="188" fill="#64748b" fontSize="9.8" fontWeight="700">
          2a₀
        </text>

        <text x="811" y="311" textAnchor="middle" fill="#bae6fd" fontSize="10.5" fontWeight="700">
          {samples.length > 0
            ? `Vùng r ≤ 1a₀ chiếm ${stats.innerPercent}% (${stats.innerCount}/${stats.total} mẫu)`
            : "Hạt nhân +1e ở tâm · Electron phân bố theo xác suất"}
        </text>
      </g>

      {/* =====================================================================
          ROW 2 LEFT (x=16..484, y=334..524): POSITIVE CHARGE DENSITY ρ(r)
         ===================================================================== */}
      <rect x="16" y="334" width="468" height="190" rx="10" fill="#0a1528" stroke="#1e3a5f" strokeWidth="1.2" />
      <text x="28" y="355" fill="#e2e8f0" fontSize="11.8" fontWeight="800">
        ĐỒ THỊ MẬT ĐỘ ĐIỆN TÍCH DƯƠNG ρ₊(r) THEO BÁN KÍNH r
      </text>

      {/* Axes */}
      <rect x="68" y="366" width="396" height="114" rx="4" fill="#060d1a" stroke="#1e293b" />
      <line x1="82" y1="470" x2="452" y2="470" stroke="#475569" strokeWidth="1.2" />
      <line x1="82" y1="372" x2="82" y2="470" stroke="#475569" strokeWidth="1.2" />
      <text x="74" y="382" textAnchor="end" fill="#94a3b8" fontSize="9.8" fontWeight="700">
        ρ₊
      </text>

      {/* Rutherford concentrated nuclear density spike at r <= R_hn */}
      <path
        d="M 82 470 L 82 376 L 94 376 L 94 470 L 446 470"
        fill="rgba(251, 113, 133, 0.32)"
        stroke="#fb7185"
        strokeWidth="2.2"
      />

      {/* Thomson uniform low plateau across r <= R_atom */}
      <path
        d="M 82 448 L 368 448 L 368 470 L 446 470"
        fill="rgba(56, 189, 248, 0.14)"
        stroke="#38bdf8"
        strokeWidth="2"
        strokeDasharray="6 3"
      />

      {/* Non-overlapping curve callouts */}
      <text x="104" y="390" fill="#fda4af" fontSize="10.4" fontWeight="700">
        Rutherford: ρ_hn ≈ 10¹⁵·ρ_T (cô đặc tại r ≤ R_hn)
      </text>
      <text x="164" y="440" fill="#7dd3fc" fontSize="10.4" fontWeight="700">
        Thomson: ρ_T = 3Ze/(4πR_a³) trải đều, rất loãng
      </text>

      {/* X-axis ticks */}
      <text x="82" y="494" textAnchor="middle" fill="#cbd5e1" fontSize="9.8" fontWeight="600">
        0
      </text>
      <text x="128" y="494" textAnchor="middle" fill="#fda4af" fontSize="9.8" fontWeight="600">
        R_hn (~10⁻¹⁵ m)
      </text>
      <text x="368" y="494" textAnchor="middle" fill="#7dd3fc" fontSize="9.8" fontWeight="600">
        R_a (~10⁻¹⁰ m)
      </text>
      <text x="450" y="494" textAnchor="end" fill="#94a3b8" fontSize="9.8">
        r
      </text>
      <text x="250" y="514" textAnchor="middle" fill="#94a3b8" fontSize="10.2">
        Thể tích hạt nhân nhỏ hơn nguyên tử ~10¹⁵ lần ⇒ Mật độ dương cô đặc gấp ~10¹⁵ lần!
      </text>

      {/* =====================================================================
          ROW 2 RIGHT (x=496..964, y=334..524): RADIAL ELECTRIC FIELD E(r)
         ===================================================================== */}
      <rect x="496" y="334" width="468" height="190" rx="10" fill="#0a1528" stroke="#1e3a5f" strokeWidth="1.2" />
      <text x="508" y="355" fill="#e2e8f0" fontSize="11.8" fontWeight="800">
        ĐỒ THỊ CƯỜNG ĐỘ ĐIỆN TRƯỜNG XUYÊN TÂM E(r) ĐẨY HẠT α
      </text>

      {/* Axes */}
      <rect x="548" y="366" width="396" height="114" rx="4" fill="#060d1a" stroke="#1e293b" />
      <line x1="562" y1="470" x2="932" y2="470" stroke="#475569" strokeWidth="1.2" />
      <line x1="562" y1="372" x2="562" y2="470" stroke="#475569" strokeWidth="1.2" />
      <text x="554" y="382" textAnchor="end" fill="#94a3b8" fontSize="9.8" fontWeight="700">
        E(r)
      </text>

      {/* Rutherford E(r) = kZe / r^2 towering near R_hn and meeting Thomson at R_a */}
      <path
        d="M 574 376 Q 596 436 668 446 Q 755 453 848 455 Q 892 462 930 465"
        fill="none"
        stroke="#fbbf24"
        strokeWidth="2.5"
      />

      {/* Thomson E(r) proportional to r inside sphere (0 -> R_a), then 1/r^2 outside */}
      <path
        d="M 562 470 L 848 455 Q 892 462 930 465"
        fill="none"
        stroke="#38bdf8"
        strokeWidth="2"
        strokeDasharray="6 3"
      />
      <line x1="848" y1="374" x2="848" y2="470" stroke="#334155" strokeWidth="1" strokeDasharray="3 3" />

      {/* Non-overlapping curve callouts */}
      <text x="586" y="390" fill="#fde047" fontSize="10.4" fontWeight="700">
        Rutherford: E_R = kZe/r² cực mạnh sát tâm (~10²¹ V/m)
      </text>
      <text x="646" y="446" fill="#7dd3fc" fontSize="10.4" fontWeight="700">
        Thomson: E_T ∝ r rất yếu khắp lòng cầu
      </text>

      {/* X-axis ticks */}
      <text x="562" y="494" textAnchor="middle" fill="#cbd5e1" fontSize="9.8" fontWeight="600">
        0
      </text>
      <text x="598" y="494" textAnchor="middle" fill="#fde047" fontSize="9.8" fontWeight="600">
        R_hn
      </text>
      <text x="848" y="494" textAnchor="middle" fill="#7dd3fc" fontSize="9.8" fontWeight="600">
        R_a (~10⁻¹⁰ m)
      </text>
      <text x="930" y="494" textAnchor="end" fill="#94a3b8" fontSize="9.8">
        r
      </text>
      <text x="730" y="514" textAnchor="middle" fill="#94a3b8" fontSize="10.2">
        Sát bề mặt hạt nhân, điện trường đẩy E_R mạnh gấp ~10¹⁰ lần cực đại mô hình Thomson!
      </text>
    </svg>
  );
}
