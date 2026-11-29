"use client";

/**
 * MassSpectrometerFallbackDiagram — Sơ đồ Nguyên lí 2D chuẩn SGK & Đề thi THPT (viewBox="0 0 980 540")
 * Chuỗi vật lí đầy đủ, KHÔNG CHỒNG LẤP bất kỳ thẻ <text> nào:
 *   1) Buồng nguồn ion (+q) & Khe tăng tốc S₁ (U_acc)
 *   2) Bộ lọc vận tốc Wien (E ⊥ B₀): Vectơ lực điện F⃗_đ hướng xuống cân bằng lực từ F⃗_t hướng lên (kí hiệu × B⃗₀) => v = E/B₀
 *   3) Khe chuẩn trực đơn tốc S₂
 *   4) Buồng từ trường đều B⃗ (kí hiệu ⊙ hướng ra ngoài theo đúng quy tắc bàn tay trái/phải cho ion +q uốn xuống dưới)
 *      với các quỹ đạo bán nguyệt đường kính D = 2mv/(qB), thước đo trực tiếp Δx = 2·Δm·v/(qB) trên kính ảnh / dải Faraday
 *      và cột thẻ đọc vạch phổ đồng vị tách biệt hoàn toàn bên phải.
 */

import type { MassSpectrometerSimulationResult } from "../../physics/mass-spectrometer-engine";
import { radiusMetersToWorldUnits } from "./geometry";

const PEAK_COLORS = ["#38bdf8", "#4ade80", "#fbbf24", "#fb7185"] as const;

export interface MassSpectrometerFallbackDiagramProps {
  readonly simResult: MassSpectrometerSimulationResult;
  readonly highlightedA: number | null;
  readonly selectedPartId: string | null;
  readonly onSelectPart: (partId: string | null) => void;
  readonly onSelectIsotopeA: (a: number) => void;
}

export function MassSpectrometerFallbackDiagram({
  simResult,
  highlightedA,
  selectedPartId,
  onSelectPart,
  onSelectIsotopeA,
}: MassSpectrometerFallbackDiagramProps) {
  const beamY = 142;
  const slitS1X = 148;
  const slitS2X = 416;

  // Compute clean visual radii in px [54 .. 168] preserving ordering AND ensuring visible arc separation
  const peaks = simResult.peaks;
  const rawRadiiPx = peaks.map((pk) =>
    Math.max(48, Math.min(164, radiusMetersToWorldUnits(pk.radiusM) * 98)),
  );
  const adjustedRadiiPx: number[] = [];
  for (let i = 0; i < rawRadiiPx.length; i++) {
    const prev = i > 0 ? adjustedRadiiPx[i - 1] + 13 : 48;
    adjustedRadiiPx.push(Math.min(172, Math.max(rawRadiiPx[i], prev)));
  }

  const firstPeak = peaks[0];
  const lastPeak = peaks[peaks.length - 1];
  const deltaXCm =
    peaks.length >= 2 && firstPeak && lastPeak
      ? lastPeak.collectorPositionCm - firstPeak.collectorPositionCm
      : 0;

  const firstEndY = adjustedRadiiPx.length > 0 ? beamY + 2 * adjustedRadiiPx[0] : 260;
  const lastEndY =
    adjustedRadiiPx.length > 0
      ? beamY + 2 * adjustedRadiiPx[adjustedRadiiPx.length - 1]
      : 340;

  return (
    <svg
      viewBox="0 0 980 540"
      style={{ width: "100%", height: "auto", display: "block" }}
      role="img"
      aria-label={`Sơ đồ nguyên lí 2D Khối phổ kế Bainbridge – Aston đang phân tích nguyên tố ${simResult.element.nameVi} (${simResult.element.symbol})`}
    >
      <defs>
        <marker
          id="ms-vec-amber"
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
          id="ms-vec-green"
          viewBox="0 0 10 10"
          refX="8"
          refY="5"
          markerWidth="5.5"
          markerHeight="5.5"
          orient="auto"
        >
          <path d="M 0 1.5 L 10 5 L 0 8.5 z" fill="#4ade80" />
        </marker>
        <marker
          id="ms-vec-cyan"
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

      {/* Outer Frame */}
      <rect x="4" y="4" width="972" height="532" rx="12" fill="#07101e" stroke="#1e293b" strokeWidth="1.5" />

      {/* Top Title Header */}
      <text x="20" y="30" fill="#e2e8f0" fontSize="12.5" fontWeight="800">
        SƠ ĐỒ NGUYÊN LÍ KHỐI PHỔ KẾ BAINBRIDGE – ASTON · NGUYÊN TỐ {simResult.element.nameVi.toUpperCase()} ({simResult.element.symbol}, Z = {simResult.element.z})
      </text>
      <text x="960" y="30" textAnchor="end" fill="#7dd3fc" fontSize="11.5" fontWeight="700">
        Đường kính quỹ đạo: D = 2R = 2mv / (qB) ∝ A
      </text>
      <line x1="16" y1="40" x2="964" y2="40" stroke="#1e293b" strokeWidth="1" />

      {/* =====================================================================
          1. ION SOURCE & ACCELERATING SLIT S1 (x=20..154)
         ===================================================================== */}
      <g
        data-fallback-part="ion-source"
        onClick={() => onSelectPart(selectedPartId === "ion-source" ? null : "ion-source")}
        style={{ cursor: "pointer" }}
      >
        <text x="80" y="64" textAnchor="middle" fill="#bae6fd" fontSize="11.5" fontWeight="800">
          1. Nguồn ion (+q)
        </text>
        <rect
          x="22"
          y="96"
          width="110"
          height="92"
          rx="8"
          fill="#111e33"
          stroke={selectedPartId === "ion-source" ? "#38bdf8" : "#64748b"}
          strokeWidth={selectedPartId === "ion-source" ? "2.2" : "1.5"}
        />
        {/* Gas inlet pipe on left */}
        <rect x="12" y="134" width="12" height="16" rx="2" fill="#94a3b8" />
        {/* Plasma glow */}
        <circle cx="76" cy={beamY} r="22" fill="rgba(56, 189, 248, 0.24)" stroke="#38bdf8" strokeWidth="1" strokeDasharray="3 2" />
        <text x="76" y={beamY + 4} textAnchor="middle" fill="#e0f2fe" fontSize="11" fontWeight="800">
          {simResult.element.symbol}⁺
        </text>

        {/* Accelerating Slit S1 */}
        <rect x={slitS1X - 4} y="92" width="8" height="40" rx="1.5" fill="#cbd5e1" />
        <rect x={slitS1X - 4} y="152" width="8" height="40" rx="1.5" fill="#cbd5e1" />
        <text x={slitS1X} y="84" textAnchor="middle" fill="#7dd3fc" fontSize="11" fontWeight="800">
          S₁
        </text>

        <rect x="20" y="202" width="132" height="36" rx="6" fill="#0a1528" stroke="#1e3a5f" />
        <text x="86" y="218" textAnchor="middle" fill="#cbd5e1" fontSize="10.2" fontWeight="700">
          Tăng tốc qua S₁:
        </text>
        <text x="86" y="232" textAnchor="middle" fill="#7dd3fc" fontSize="10.5" fontWeight="800">
          U_acc = {simResult.acceleratingVoltageKV.toFixed(1)} kV
        </text>
      </g>

      {/* =====================================================================
          2. WIEN CROSSED-FIELD VELOCITY SELECTOR (x=172..392)
         ===================================================================== */}
      <g
        data-fallback-part="wien-filter"
        onClick={() => onSelectPart(selectedPartId === "wien-filter" ? null : "wien-filter")}
        style={{ cursor: "pointer" }}
      >
        <text x="282" y="64" textAnchor="middle" fill="#fde047" fontSize="11.5" fontWeight="800">
          2. Bộ lọc vận tốc Wien (E⃗ ⊥ B⃗₀)
        </text>
        <rect
          x="172"
          y="88"
          width="220"
          height="108"
          rx="8"
          fill="#0a1528"
          stroke={selectedPartId === "wien-filter" ? "#38bdf8" : "#475569"}
          strokeWidth={selectedPartId === "wien-filter" ? "2.2" : "1.5"}
        />

        {/* Upper Positive Plate (+HV Red/Amber) & Lower Negative Plate (-HV Blue) */}
        <rect x="184" y="96" width="196" height="8" rx="2" fill="#f59e0b" />
        <text x="192" y="91" fill="#fbbf24" fontSize="9.8" fontWeight="800">
          + Bản dương (E = {simResult.electricFieldKVPerM} kV/m)
        </text>

        <rect x="184" y="180" width="196" height="8" rx="2" fill="#38bdf8" />
        <text x="192" y="202" fill="#7dd3fc" fontSize="9.8" fontWeight="700">
          − Bản âm (B₀ = {simResult.wienMagneticT.toFixed(2)} T)
        </text>

        {/* Crossed B0 Magnetic Field Symbols (× into page) */}
        {[200, 238, 326, 364].map((bx) =>
          [120, 166].map((by) => (
            <text
              key={`${bx}-${by}`}
              x={bx}
              y={by}
              textAnchor="middle"
              fill="#64748b"
              fontSize="12"
              fontWeight="700"
            >
              ×
            </text>
          )),
        )}
        <text x="206" y="135" fill="#94a3b8" fontSize="9.8" fontWeight="700">
          B⃗₀ (×)
        </text>

        {/* Off-speed thermal ions curving into Slit S2 jaws */}
        <path
          d={`M ${slitS1X + 4} ${beamY} Q 290 ${beamY - 2} ${slitS2X - 8} 118`}
          fill="none"
          stroke="#64748b"
          strokeWidth="1.4"
          strokeDasharray="4 3"
        />
        <path
          d={`M ${slitS1X + 4} ${beamY} Q 290 ${beamY + 2} ${slitS2X - 8} 166`}
          fill="none"
          stroke="#64748b"
          strokeWidth="1.4"
          strokeDasharray="4 3"
        />

        {/* Selected Monochromatic Ion Beam v = E / B0 */}
        <line
          x1="98"
          y1={beamY}
          x2={slitS2X}
          y2={beamY}
          stroke="#38bdf8"
          strokeWidth="2.8"
          markerEnd="url(#ms-vec-cyan)"
        />

        {/* Explicit Force Balance Vectors F_t (up) and F_d (down) on test ion at x=282 */}
        <circle cx="282" cy={beamY} r="4.5" fill="#f8fafc" stroke="#0284c7" strokeWidth="1.5" />
        <line
          x1="282"
          y1={beamY - 5}
          x2="282"
          y2="112"
          stroke="#4ade80"
          strokeWidth="2.1"
          markerEnd="url(#ms-vec-green)"
        />
        <text x="292" y="118" fill="#86efac" fontSize="10.2" fontWeight="800">
          F⃗_t
        </text>

        <line
          x1="282"
          y1={beamY + 5}
          x2="282"
          y2="172"
          stroke="#fbbf24"
          strokeWidth="2.1"
          markerEnd="url(#ms-vec-amber)"
        />
        <text x="292" y="172" fill="#fde047" fontSize="10.2" fontWeight="800">
          F⃗_đ
        </text>

        {/* Wien Formula Box */}
        <rect x="172" y="212" width="220" height="52" rx="7" fill="#0a1528" stroke="#1e3a5f" />
        <text x="282" y="231" textAnchor="middle" fill="#e2e8f0" fontSize="10.5" fontWeight="700">
          Cân bằng lực: F⃗_đ = −F⃗_t  ⇔  qE = qvB₀
        </text>
        <text x="282" y="251" textAnchor="middle" fill="#fde047" fontSize="11" fontWeight="800">
          ⇒ v = E/B₀ = {(simResult.selectedVelocityMPerS / 1e5).toFixed(2)}×10⁵ m/s
        </text>
      </g>

      {/* =====================================================================
          3. COLLIMATOR VELOCITY-SELECTING SLIT S2 (x=416)
         ===================================================================== */}
      <g
        data-fallback-part="collimator-slit-s2"
        onClick={() =>
          onSelectPart(selectedPartId === "collimator-slit-s2" ? null : "collimator-slit-s2")
        }
        style={{ cursor: "pointer" }}
      >
        <rect
          x={slitS2X - 6}
          y="88"
          width="12"
          height="44"
          rx="2"
          fill="#d4a44c"
          stroke={selectedPartId === "collimator-slit-s2" ? "#38bdf8" : "#fef08a"}
          strokeWidth="1.2"
        />
        <rect
          x={slitS2X - 6}
          y="152"
          width="12"
          height="44"
          rx="2"
          fill="#d4a44c"
          stroke={selectedPartId === "collimator-slit-s2" ? "#38bdf8" : "#fef08a"}
          strokeWidth="1.2"
        />
        <text x={slitS2X} y="78" textAnchor="middle" fill="#fef08a" fontSize="11.5" fontWeight="800">
          S₂
        </text>
      </g>

      {/* =====================================================================
          4. UNIFORM ANALYZING MAGNETIC SECTOR B (x=416..760, y=52..522)
         ===================================================================== */}
      <g
        data-fallback-part="analyzing-magnet"
        onClick={() =>
          onSelectPart(selectedPartId === "analyzing-magnet" ? null : "analyzing-magnet")
        }
        style={{ cursor: "pointer" }}
      >
        <rect
          x={slitS2X}
          y="52"
          width="344"
          height="470"
          rx="10"
          fill="#08162b"
          stroke={selectedPartId === "analyzing-magnet" ? "#38bdf8" : "#1d4ed8"}
          strokeWidth={selectedPartId === "analyzing-magnet" ? "2.4" : "1.8"}
        />
        <text x="588" y="75" textAnchor="middle" fill="#93c5fd" fontSize="12" fontWeight="800">
          3. Buồng từ trường đều B⃗ = {simResult.analyzingMagneticT.toFixed(2)} T (⊙ hướng ra)
        </text>
        <text x="588" y="93" textAnchor="middle" fill="#94a3b8" fontSize="10.5" fontWeight="600">
          Lực Lorentz hướng tâm: qvB = mv²/R  ⇒  R = mv / (qB)
        </text>

        {/* Uniform Out-of-Page Magnetic Field Symbols (⊙) */}
        {[468, 540, 612, 684, 732].map((gx) =>
          [136, 216, 296, 376, 456].map((gy) => (
            <g key={`${gx}-${gy}`} opacity="0.45">
              <circle cx={gx} cy={gy} r="6.5" fill="none" stroke="#3b82f6" strokeWidth="1" />
              <circle cx={gx} cy={gy} r="1.8" fill="#60a5fa" />
            </g>
          )),
        )}
      </g>

      {/* =====================================================================
          5. PHOTOGRAPHIC PLATE / FARADAY CUP ARRAY & LIVE Δx RULER
         ===================================================================== */}
      <g
        data-fallback-part="faraday-detector"
        onClick={() =>
          onSelectPart(selectedPartId === "faraday-detector" ? null : "faraday-detector")
        }
        style={{ cursor: "pointer" }}
      >
        <rect
          x={slitS2X - 18}
          y="206"
          width="18"
          height="304"
          rx="3"
          fill="#1e293b"
          stroke={selectedPartId === "faraday-detector" ? "#38bdf8" : "#4ade80"}
          strokeWidth="1.5"
        />
        {/* Graduated mm ruler ticks along detector plate */}
        {Array.from({ length: 29 }, (_, i) => {
          const ty = 214 + i * 10;
          const major = i % 5 === 0;
          return (
            <line
              key={i}
              x1={slitS2X - 18}
              y1={ty}
              x2={slitS2X - (major ? 10 : 14)}
              y2={ty}
              stroke="#86efac"
              strokeWidth={major ? "1.2" : "0.8"}
            />
          );
        })}

        {/* Dedicated Detector & Δx Readout Card on Left (x=20..374, y=282..516) */}
        <rect x="20" y="284" width="350" height="106" rx="8" fill="#0a1528" stroke="#1e3a5f" />
        <text x="34" y="306" fill="#86efac" fontSize="11.5" fontWeight="800">
          4. Kính ảnh &amp; Dải cốc Faraday (Hội tụ 180°)
        </text>
        <text x="34" y="325" fill="#cbd5e1" fontSize="10.5">
          • Vị trí chạm tính từ khe S₂: D = 2R = 2·m·v / (q·B)
        </text>
        <text x="34" y="344" fill="#cbd5e1" fontSize="10.5">
          • Khoảng tách hai đồng vị: Δx = 2·Δm·v / (q·B)
        </text>
        <text x="34" y="366" fill="#fde047" fontSize="11" fontWeight="800">
          {peaks.length >= 2 && firstPeak && lastPeak
            ? `⇒ Thước đo Δx (${firstPeak.isotope.label} ↔ ${lastPeak.isotope.label}) = ${deltaXCm.toFixed(2)} cm`
            : `⇒ Đơn đồng vị ${firstPeak?.isotope.label ?? ""}: D = ${firstPeak ? firstPeak.collectorPositionCm.toFixed(2) : "—"} cm`}
        </text>
        <text x="34" y="382" fill="#94a3b8" fontSize="10">
          Tỉ lệ truyền qua cửa sổ lọc Wien: {Math.round(simResult.wienPassFraction * 100)}% · Tổng đếm: {simResult.totalFaradayCounts.toLocaleString("vi-VN")} ion
        </text>

        {/* Live Visual Caliper Bracket for Δx between lightest and heaviest isotope strikes */}
        {peaks.length >= 2 && (
          <g>
            <line x1={slitS2X - 34} y1={firstEndY} x2={slitS2X - 19} y2={firstEndY} stroke="#fde047" strokeWidth="1.3" strokeDasharray="2 2" />
            <line x1={slitS2X - 34} y1={lastEndY} x2={slitS2X - 19} y2={lastEndY} stroke="#fde047" strokeWidth="1.3" strokeDasharray="2 2" />
            <line x1={slitS2X - 28} y1={firstEndY} x2={slitS2X - 28} y2={lastEndY} stroke="#fde047" strokeWidth="1.8" />
            <text
              x={slitS2X - 33}
              y={(firstEndY + lastEndY) / 2 + 4}
              textAnchor="end"
              fill="#fde047"
              fontSize="10.5"
              fontWeight="800"
            >
              Δx
            </text>
          </g>
        )}
      </g>

      {/* Nuclear Size & Structure Summary Box (Bottom-Left x=20..374, y=402..522) */}
      <g
        data-fallback-part="readout-rack"
        onClick={() => onSelectPart(selectedPartId === "readout-rack" ? null : "readout-rack")}
        style={{ cursor: "pointer" }}
      >
        <rect
          x="20"
          y="402"
          width="350"
          height="120"
          rx="8"
          fill="#0a1528"
          stroke={selectedPartId === "readout-rack" ? "#38bdf8" : "#1e3a5f"}
        />
        <text x="34" y="423" fill="#22d3ee" fontSize="11.5" fontWeight="800">
          5. Máy ghi phổ &amp; Cấu trúc hạt nhân (SGK Bảng 21.1)
        </text>
        <text x="34" y="443" fill="#e2e8f0" fontSize="10.5">
          • Kí hiệu hạt nhân: ᴬᶻX gồm Z proton và N = A − Z neutron
        </text>
        <text x="34" y="462" fill="#e2e8f0" fontSize="10.5">
          • Bán kính hạt nhân: R_hn = 1,2·10⁻¹⁵ · A^(1/3) (m)
        </text>
        <text x="34" y="482" fill="#86efac" fontSize="10.5" fontWeight="700">
          • Nguyên tử {simResult.element.symbol}: R_ng.tử ≈ {(simResult.element.atomicRadiusM * 1e10).toFixed(2)}·10⁻¹⁰ m (lớn gấp ~10⁴–10⁵ lần R_hn)
        </text>
        <text x="34" y="504" fill="#94a3b8" fontSize="10">
          Nhấp vào từng thẻ đồng vị bên phải để làm nổi quỹ đạo tương ứng.
        </text>
      </g>

      {/* =====================================================================
          6. SEMICIRCULAR ISOTOPE TRAJECTORIES + DE-COLLIDED RIGHT SPECTRUM CARDS
         ===================================================================== */}
      <text x="868" y="68" textAnchor="middle" fill="#e2e8f0" fontSize="11.5" fontWeight="800">
        VẠCH PHỔ ĐỒNG VỊ THU ĐƯỢC
      </text>

      {peaks.map((pk, idx) => {
        const rPx = adjustedRadiiPx[idx] ?? 90;
        const endY = beamY + 2 * rPx;
        const apexX = slitS2X + rPx;
        const apexY = beamY + rPx;
        const color = PEAK_COLORS[idx % PEAK_COLORS.length];
        const isHi = highlightedA === null || highlightedA === pk.isotope.a;

        // Strictly spaced right-hand cards (idx = 0..3 -> y = 82, 192, 302, 412, height = 96 px)
        const cardY = 82 + idx * 110;
        const cardMidY = cardY + 46;

        return (
          <g
            key={pk.isotope.a}
            onClick={() => onSelectIsotopeA(pk.isotope.a)}
            style={{ cursor: "pointer" }}
            opacity={isHi ? 1 : 0.42}
          >
            {/* 180 deg Semicircular Trajectory */}
            <path
              d={`M ${slitS2X} ${beamY} A ${rPx} ${rPx} 0 0 1 ${slitS2X} ${endY.toFixed(1)}`}
              fill="none"
              stroke={color}
              strokeWidth={pk.expectedIntensityPct > 50 ? "3.2" : "2.2"}
            />

            {/* Strike Spot on Faraday Array */}
            <circle cx={slitS2X - 2} cy={endY} r="5.2" fill={color} stroke="#0f172a" strokeWidth="1" />

            {/* Leader Line from Semicircle Apex to Dedicated Right Card */}
            <line
              x1={apexX}
              y1={apexY}
              x2="772"
              y2={cardMidY}
              stroke={color}
              strokeWidth="1.1"
              strokeDasharray="3 3"
              strokeOpacity="0.75"
            />
            <circle cx={apexX} cy={apexY} r="3.4" fill={color} />

            {/* De-collided Isotope Readout Card (x=772..962) */}
            <rect
              x="772"
              y={cardY}
              width="190"
              height="94"
              rx="8"
              fill="#0a1528"
              stroke={highlightedA === pk.isotope.a ? "#f8fafc" : color}
              strokeWidth={highlightedA === pk.isotope.a ? "2" : "1.3"}
            />
            <text x="784" y={cardY + 21} fill={color} fontSize="12" fontWeight="800">
              {pk.isotope.label} ({pk.isotope.z}p, {pk.isotope.n}n)
            </text>
            <text x="950" y={cardY + 21} textAnchor="end" fill="#f8fafc" fontSize="10.8" fontWeight="700">
              {pk.isotope.isTrace ? "Vết px" : `${pk.expectedIntensityPct}%`}
            </text>
            <text x="784" y={cardY + 41} fill="#cbd5e1" fontSize="10.3">
              Bán kính: R = {(pk.radiusM * 100).toFixed(2)} cm
            </text>
            <text x="784" y={cardY + 59} fill="#cbd5e1" fontSize="10.3">
              Vị trí rơi: D = {pk.collectorPositionCm.toFixed(2)} cm
            </text>
            <text x="784" y={cardY + 78} fill="#94a3b8" fontSize="10">
              Đếm Faraday: {pk.faradayCounts.toLocaleString("vi-VN")} xung
            </text>
          </g>
        );
      })}
    </svg>
  );
}
