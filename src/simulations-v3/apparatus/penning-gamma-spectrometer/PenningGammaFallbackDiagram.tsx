"use client";

import {
  BINDING_ENERGY_CURVE_POINTS,
  type PenningMeasurementResult,
  type PenningNuclideId,
  type PenningStationMode,
} from "../../physics/penning-gamma-engine";

export interface PenningGammaFallbackDiagramProps {
  readonly stationMode: PenningStationMode;
  readonly cutaway: boolean;
  readonly selectedPartId: string | null;
  readonly onSelectPart: (partId: string | null) => void;
  readonly penningResult: PenningMeasurementResult;
  readonly onSelectNuclide?: (id: PenningNuclideId) => void;
}

export function PenningGammaFallbackDiagram({
  stationMode,
  cutaway,
  selectedPartId,
  onSelectPart,
  penningResult,
  onSelectNuclide,
}: PenningGammaFallbackDiagramProps) {
  const strokeFor = (id: string, base: string) => (selectedPartId === id ? "#22d3ee" : base);

  // Panel (c) W_lk / A plot geometry
  const xL = 68;
  const plotW = 868;
  const yT = 344;
  const plotH = 144;
  const xForA = (a: number) => xL + (Math.min(245, Math.max(0, a)) / 245) * plotW;
  const yForW = (w: number) => yT + plotH - (Math.min(9.6, Math.max(0, w)) / 9.6) * plotH;

  const curvePath = BINDING_ENERGY_CURVE_POINTS.map(
    (pt, idx) => `${idx === 0 ? "M" : "L"}${xForA(pt.a).toFixed(1)},${yForW(pt.bindingPerNucleonMeV).toFixed(1)}`,
  ).join(" ");

  const selX = xForA(penningResult.nuclide.a);
  const selY = yForW(penningResult.bindingEnergyPerNucleonMeV);

  return (
    <svg
      viewBox="0 0 980 540"
      role="img"
      aria-label="Sơ đồ nguyên lí 2D Bẫy Penning tứ cực, Giản đồ bậc năng lượng liên kết và Đường cong W_lk/A"
      style={{ width: "100%", height: "auto", display: "block", background: "#060c18", borderRadius: "8px" }}
    >
      <defs>
        <marker id="pg-arrow-cyan" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5.5" markerHeight="5.5" orient="auto">
          <path d="M0,1 L9,5 L0,9 Z" fill="#38bdf8" />
        </marker>
        <marker id="pg-arrow-amber" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5.5" markerHeight="5.5" orient="auto">
          <path d="M0,1 L9,5 L0,9 Z" fill="#fbbf24" />
        </marker>
        <marker id="pg-arrow-green" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5.5" markerHeight="5.5" orient="auto">
          <path d="M0,1 L9,5 L0,9 Z" fill="#4ade80" />
        </marker>
      </defs>

      {/* HEADER BAR */}
      <rect x={14} y={8} width={952} height={30} rx={6} fill="#0f172a" stroke="#1e293b" />
      <text x={26} y={27} fill="#7dd3fc" fontSize="11.5" fontWeight="800">
        TRẠM ĐO ĐỘ HỤT KHỐI BẪY PENNING (10⁻⁸ u) &amp; PHỔ KẾ GAMMA ¹₁H(n, γ)²₁H
      </text>
      <text x={954} y={27} textAnchor="end" fill="#fde68a" fontSize="10.5" fontFamily="monospace" fontWeight="700">
        m_p=1,00728 u · m_n=1,00866 u · 1 u·c²=931,5 MeV
      </text>

      {/* =================================================================== */}
      {/* PANEL (a): 2D QUADRUPOLE E-FIELD + AXIAL B-FIELD PENNING & HPGe     */}
      {/* =================================================================== */}
      <rect
        x={14}
        y={44}
        width={468}
        height={252}
        rx={9}
        fill="#091120"
        stroke={stationMode === "penning_trap" ? "#38bdf8" : "#1e293b"}
        strokeWidth={1.5}
      />
      <text x={248} y={63} textAnchor="middle" fill="#93c5fd" fontSize="11.5" fontWeight="800">
        (a) Mặt cắt trường tứ cực E⃗ + B⃗ dọc trục &amp; Trạm phổ kế HPGe
      </text>

      {/* Superconducting Solenoid Coils & Axial B⃗ */}
      <g onClick={() => onSelectPart("superconducting-solenoid")} style={{ cursor: "pointer" }}>
        <rect
          x={26}
          y={74}
          width={278}
          height={166}
          rx={10}
          fill={cutaway ? "rgba(29, 78, 216, 0.14)" : "rgba(30, 58, 138, 0.36)"}
          stroke={strokeFor("superconducting-solenoid", "#38bdf8")}
          strokeWidth={2}
        />
        <rect x={38} y={79} width={254} height={12} rx={3} fill="#1d4ed8" />
        <rect x={38} y={223} width={254} height={12} rx={3} fill="#1d4ed8" />
        {/* Axial B⃗ vector */}
        <line
          x1={44}
          y1={157}
          x2={284}
          y2={157}
          stroke="#38bdf8"
          strokeWidth={1.8}
          strokeDasharray="6 4"
          markerEnd="url(#pg-arrow-cyan)"
        />
        <text x={165} y={89} textAnchor="middle" fill="#e0f2fe" fontSize="9.5" fontWeight="700">
          Solenoid siêu dẫn: B⃗ dọc trục ({penningResult.magneticFieldT.toFixed(1)} T)
        </text>
      </g>

      {/* 3 Gold-Plated Hyperbolic Electrodes + Quadrupole E⃗ Field Lines + Epicycloid Orbit */}
      <g onClick={() => onSelectPart("hyperbolic-electrodes")} style={{ cursor: "pointer" }}>
        {/* Top & Bottom Ring Electrode Cross-Sections (-U_0/2) */}
        <path d="M118,98 Q165,124 212,98 Z" fill="#f59e0b" stroke={strokeFor("hyperbolic-electrodes", "#fde047")} strokeWidth={1.5} />
        <path d="M118,216 Q165,190 212,216 Z" fill="#f59e0b" stroke={strokeFor("hyperbolic-electrodes", "#fde047")} strokeWidth={1.5} />
        {/* Left & Right Hyperbolic Endcaps (+U_0/2) */}
        <path d="M68,118 Q98,157 68,196 L58,196 L58,118 Z" fill="#fbbf24" stroke={strokeFor("hyperbolic-electrodes", "#fef08a")} strokeWidth={1.5} />
        <path d="M262,118 Q232,157 262,196 L272,196 L272,118 Z" fill="#fbbf24" stroke={strokeFor("hyperbolic-electrodes", "#fef08a")} strokeWidth={1.5} />

        {/* 4 Quadrupole Electric Field Lines E⃗ (from +U_0/2 Endcaps to -U_0/2 Ring) */}
        <path d="M88,144 Q138,146 148,114" fill="none" stroke="#fbbf24" strokeWidth={1.4} markerEnd="url(#pg-arrow-amber)" />
        <path d="M242,144 Q192,146 182,114" fill="none" stroke="#fbbf24" strokeWidth={1.4} markerEnd="url(#pg-arrow-amber)" />
        <path d="M88,170 Q138,168 148,200" fill="none" stroke="#fbbf24" strokeWidth={1.4} markerEnd="url(#pg-arrow-amber)" />
        <path d="M242,170 Q192,168 182,200" fill="none" stroke="#fbbf24" strokeWidth={1.4} markerEnd="url(#pg-arrow-amber)" />

        {/* Epicycloid Ion Cloud Orbit */}
        <circle cx={165} cy={157} r={24} fill="rgba(56, 189, 248, 0.14)" stroke="#22d3ee" strokeWidth={1.6} strokeDasharray="3 2" />
        <circle cx={189} cy={157} r={4.5} fill="#fde047" />
        <text x={165} y={154} textAnchor="middle" fill="#ffffff" fontSize="10.5" fontWeight="800">
          {penningResult.nuclide.ionLabel}
        </text>
        <text x={44} y={142} fill="#fde68a" fontSize="9" fontWeight="700">
          +U₀/2
        </text>
        <text x={252} y={142} fill="#fde68a" fontSize="9" fontWeight="700">
          +U₀/2
        </text>
        <text x={220} y={110} fill="#fbbf24" fontSize="9" fontWeight="700">
          −U₀/2 (E⃗)
        </text>
      </g>

      {/* FT-ICR Cyclotron Frequency Counter */}
      <g onClick={() => onSelectPart("cyclotron-counter")} style={{ cursor: "pointer" }}>
        <rect
          x={26}
          y={248}
          width={278}
          height={38}
          rx={6}
          fill="#0f172a"
          stroke={strokeFor("cyclotron-counter", "#22d3ee")}
          strokeWidth={1.6}
        />
        <text x={165} y={264} textAnchor="middle" fill="#67e8f9" fontSize="9.5" fontWeight="700">
          THU ẢNH ĐIỆN BNC → MÁY ĐẾM FT-ICR
        </text>
        <text x={165} y={279} textAnchor="middle" fill="#4ade80" fontSize="10.5" fontFamily="monospace" fontWeight="700">
          f_c = {penningResult.measuredCyclotronFreqMHz.toFixed(5)} MHz
        </text>
      </g>

      {/* Right Sub-Column in Panel (a): Neutron Capture Gamma Station */}
      <g onClick={() => onSelectPart("thermal-neutron-collimator")} style={{ cursor: "pointer" }}>
        <rect
          x={314}
          y={74}
          width={156}
          height={42}
          rx={6}
          fill="#1e293b"
          stroke={strokeFor("thermal-neutron-collimator", "#4ade80")}
          strokeWidth={1.6}
        />
        <text x={392} y={92} textAnchor="middle" fill="#bbf7d0" fontSize="9.5" fontWeight="700">
          Ống chuẩn trực n nhiệt
        </text>
        <text x={392} y={107} textAnchor="middle" fill="#94a3b8" fontSize="9">
          Chùm ¹₀n chậm (0,025 eV)
        </text>
      </g>

      <line x1={392} y1={116} x2={392} y2={132} stroke="#38bdf8" strokeWidth={2} markerEnd="url(#pg-arrow-cyan)" />

      <g onClick={() => onSelectPart("hydrogen-target")} style={{ cursor: "pointer" }}>
        <rect
          x={314}
          y={134}
          width={156}
          height={46}
          rx={6}
          fill="rgba(254, 243, 199, 0.16)"
          stroke={strokeFor("hydrogen-target", "#fde047")}
          strokeWidth={1.6}
        />
        <text x={392} y={153} textAnchor="middle" fill="#fef08a" fontSize="9.5" fontWeight="700">
          Bia Paraffin giàu ¹₁H
        </text>
        <text x={392} y={169} textAnchor="middle" fill="#fde68a" fontSize="9">
          ¹₁H + n → ²₁H + γ
        </text>
      </g>

      <line x1={392} y1={180} x2={392} y2={196} stroke="#fbbf24" strokeWidth={2} markerEnd="url(#pg-arrow-amber)" />

      <g onClick={() => onSelectPart("shielded-gamma-detector")} style={{ cursor: "pointer" }}>
        <rect
          x={314}
          y={198}
          width={156}
          height={88}
          rx={6}
          fill="#0f172a"
          stroke={strokeFor("shielded-gamma-detector", "#fb7185")}
          strokeWidth={1.8}
        />
        <text x={392} y={217} textAnchor="middle" fill="#fda4af" fontSize="9.5" fontWeight="700">
          HPGe (LN₂ 77 K) + Chì
        </text>
        <text x={392} y={236} textAnchor="middle" fill="#cbd5e1" fontSize="9">
          Cáp BNC → Phổ kế MCA
        </text>
        <text x={392} y={256} textAnchor="middle" fill="#fde047" fontSize="10" fontFamily="monospace" fontWeight="700">
          E_γ = 2,2246 MeV
        </text>
        <text x={392} y={274} textAnchor="middle" fill="#4ade80" fontSize="9.5" fontFamily="monospace">
          Δm_D = 0,002388 u
        </text>
      </g>

      {/* =================================================================== */}
      {/* PANEL (b): ENERGY-LEVEL STEP DIAGRAM (m_0·c² -> m_X·c²)             */}
      {/* =================================================================== */}
      <rect x={492} y={44} width={474} height={252} rx={9} fill="#091120" stroke="#1e293b" strokeWidth={1.5} />
      <text x={729} y={63} textAnchor="middle" fill="#93c5fd" fontSize="11.5" fontWeight="800">
        (b) Giản đồ bậc năng lượng: Hạt rời rạc → Hạt nhân liên kết
      </text>

      {/* Vertical Energy Axis */}
      <line x1={522} y1={246} x2={522} y2={82} stroke="#64748b" strokeWidth={1.6} markerEnd="url(#pg-arrow-cyan)" />
      <text x={516} y={90} textAnchor="end" fill="#94a3b8" fontSize="9.5" fontWeight="700">
        W
      </text>

      {/* Upper Level: Free Separated Nucleons Z·m_p + N·m_n */}
      <line x1={538} y1={118} x2={796} y2={118} stroke="#fbbf24" strokeWidth={3.2} />
      {[552, 568, 584, 600, 616].map((nx, idx) => (
        <circle
          key={nx}
          cx={nx}
          cy={103}
          r={5.5}
          fill={idx % 2 === 0 ? "#fb7185" : "#38bdf8"}
        />
      ))}
      <text x={634} y={107} fill="#fde68a" fontSize="10" fontWeight="700">
        {penningResult.nuclide.z}p + {penningResult.nuclide.n}n tự do
      </text>
      <text x={806} y={114} fill="#fef3c7" fontSize="10" fontFamily="monospace" fontWeight="700">
        Z·m_p + N·m_n
      </text>
      <text x={806} y={129} fill="#fbbf24" fontSize="10" fontFamily="monospace">
        = {penningResult.freeNucleonMassU.toFixed(5)} u
      </text>

      {/* Energy Step Transition Arrows */}
      <line
        x1={648}
        y1={122}
        x2={648}
        y2={220}
        stroke="#4ade80"
        strokeWidth={2.4}
        markerEnd="url(#pg-arrow-green)"
      />
      <line
        x1={586}
        y1={222}
        x2={586}
        y2={124}
        stroke="#fbbf24"
        strokeWidth={1.6}
        strokeDasharray="4 3"
        markerEnd="url(#pg-arrow-amber)"
      />
      <text x={578} y={176} textAnchor="end" fill="#fcd34d" fontSize="9.5">
        Thu W_lk
      </text>
      <text x={662} y={164} fill="#4ade80" fontSize="10.5" fontWeight="800">
        ΔE = W_lk = Δm·c²
      </text>
      <text x={662} y={182} fill="#bbf7d0" fontSize="10.5" fontFamily="monospace" fontWeight="700">
        = {penningResult.bindingEnergyMeV.toFixed(2)} MeV
      </text>
      <text x={662} y={199} fill="#7dd3fc" fontSize="9.5" fontFamily="monospace">
        (Δm = {penningResult.massDefectU.toFixed(6)} u)
      </text>

      {/* Lower Level: Bound Nucleus m_X */}
      <line x1={538} y1={228} x2={796} y2={228} stroke="#4ade80" strokeWidth={3.2} />
      <circle cx={562} cy={214} r={9} fill="#0284c7" stroke="#bae6fd" strokeWidth={1.2} />
      <text x={678} y={220} textAnchor="middle" fill="#dcfce7" fontSize="10.5" fontWeight="700">
        Hạt nhân liên kết {penningResult.nuclide.symbol}
      </text>
      <text x={806} y={224} fill="#bbf7d0" fontSize="10" fontFamily="monospace" fontWeight="700">
        m_X·c² (m_X &lt; m₀)
      </text>
      <text x={806} y={239} fill="#4ade80" fontSize="10" fontFamily="monospace">
        = {penningResult.measuredMassU.toFixed(5)} u
      </text>

      {/* Summary Relation Strip */}
      <rect x={508} y={252} width={442} height={34} rx={6} fill="#0f172a" stroke="#1e293b" />
      <text x={729} y={273} textAnchor="middle" fill="#e2e8f0" fontSize="10" fontWeight="600">
        Đang đo {penningResult.nuclide.symbol}: W_lk/A = {penningResult.bindingEnergyPerNucleonMeV.toFixed(3)} MeV/nucleon · (Riêng ²₁H phát γ 2,2246 MeV)
      </text>

      {/* =================================================================== */}
      {/* PANEL (c): INTERACTIVE W_lk / A BINDING ENERGY CURVE                */}
      {/* =================================================================== */}
      <rect x={14} y={304} width={952} height={226} rx={9} fill="#091120" stroke="#1e293b" strokeWidth={1.5} />
      <text x={490} y={324} textAnchor="middle" fill="#4ade80" fontSize="11.5" fontWeight="800">
        (c) Đường cong Năng lượng liên kết riêng W_lk / A (MeV/nucleon) — Nhấp hạt nhân để nạp Bẫy Penning
      </text>

      {/* Horizontal Grid Lines */}
      {[2, 4, 6, 8].map((val) => (
        <g key={val}>
          <line x1={xL} y1={yForW(val)} x2={xL + plotW} y2={yForW(val)} stroke="#1e293b" strokeDasharray="3 3" />
          <text x={xL - 8} y={yForW(val) + 3} textAnchor="end" fill="#94a3b8" fontSize="9.5">
            {val}
          </text>
        </g>
      ))}

      {/* Stability Peak Band 50 <= A <= 72 */}
      <rect
        x={xForA(50)}
        y={yT}
        width={xForA(72) - xForA(50)}
        height={plotH}
        fill="rgba(34, 197, 94, 0.12)"
      />

      {/* Curve Path */}
      <path d={curvePath} fill="none" stroke="#38bdf8" strokeWidth={2.4} />

      {/* Fusion & Fission Pedagogical Trend Annotations */}
      <text x={205} y={456} fill="#7dd3fc" fontSize="10" fontWeight="700">
        ↗ Tổng hợp hạt nhân nhẹ (tỏa năng lượng)
      </text>
      <text x={605} y={448} fill="#fcd34d" fontSize="10" fontWeight="700">
        ↖ Phân hạch hạt nhân rất nặng (tỏa năng lượng)
      </text>

      {/* Interactive Points */}
      {BINDING_ENERGY_CURVE_POINTS.map((pt) => {
        const px = xForA(pt.a);
        const py = yForW(pt.bindingPerNucleonMeV);
        const isSel = pt.nuclideId === penningResult.nuclide.id;
        const isFe56 = pt.symbol === "⁵⁶Fe";
        return (
          <g
            key={pt.symbol}
            data-testid={pt.nuclideId ? `schematic-nuclide-${pt.nuclideId}` : undefined}
            onClick={() => pt.nuclideId && onSelectNuclide?.(pt.nuclideId)}
            style={{ cursor: pt.nuclideId ? "pointer" : "default" }}
          >
            <circle
              cx={px}
              cy={py}
              r={isSel ? 6.5 : isFe56 ? 5.5 : pt.nuclideId ? 4.2 : 2.8}
              fill={isSel ? "#fde047" : isFe56 ? "#4ade80" : pt.nuclideId ? "#38bdf8" : "#64748b"}
              stroke={isSel || isFe56 ? "#ffffff" : "none"}
              strokeWidth={1.4}
            />
          </g>
        );
      })}

      {/* Dedicated Non-Overlapping Key Landmark Callouts */}
      <text x={xForA(2) + 8} y={yForW(1.1123) - 4} fill="#cbd5e1" fontSize="9.5" fontWeight="700">
        ²H (1,11)
      </text>
      <text x={xForA(4) + 8} y={yForW(7.073) + 13} fill="#bae6fd" fontSize="9.5" fontWeight="700">
        ⁴He (7,07)
      </text>
      <text x={xForA(16) + 8} y={yForW(7.976) + 14} fill="#cbd5e1" fontSize="9.5" fontWeight="700">
        ¹⁶O (7,98)
      </text>

      {/* Highlighted ⁵⁶Fe Peak Callout */}
      <line
        x1={xForA(56)}
        y1={yForW(8.79)}
        x2={xForA(56) + 22}
        y2={yForW(8.79) - 10}
        stroke="#4ade80"
        strokeWidth={1.4}
      />
      <text x={xForA(56) + 26} y={yForW(8.79) - 8} fill="#4ade80" fontSize="10.5" fontWeight="800">
        Đỉnh bền vững: ⁵⁶Fe (8,8 MeV/nucleon)
      </text>

      {/* Heavy Uranium Callout */}
      <text x={xForA(235) - 10} y={yForW(7.59) - 10} textAnchor="end" fill="#fde68a" fontSize="10" fontWeight="700">
        ²³⁵U (7,59 MeV/nucleon)
      </text>

      {/* Active Crosshair Guide */}
      <line x1={selX} y1={selY + 7} x2={selX} y2={yT + plotH} stroke="rgba(253, 224, 71, 0.4)" strokeDasharray="3 3" />

      {/* Axes & X Ticks */}
      <line x1={xL} y1={yT + plotH} x2={xL + plotW} y2={yT + plotH} stroke="#475569" strokeWidth={1.4} />
      <line x1={xL} y1={yT} x2={xL} y2={yT + plotH} stroke="#475569" strokeWidth={1.4} />
      {[0, 50, 100, 150, 200, 240].map((aTick) => (
        <text key={aTick} x={xForA(aTick)} y={506} textAnchor="middle" fill="#94a3b8" fontSize="9.5">
          {aTick}
        </text>
      ))}
      <text x={490} y={522} textAnchor="middle" fill="#cbd5e1" fontSize="10" fontWeight="600">
        Số khối A (nucleon) — Vùng 50 &lt; A &lt; 70 có W_lk / A cực đại (~8,8 MeV/nucleon), hạt nhân bền vững nhất
      </text>
    </svg>
  );
}
