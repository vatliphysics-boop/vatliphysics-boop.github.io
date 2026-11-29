"use client";

import type { TokamakEquilibriumResult } from "../../physics/tokamak-engine";

export interface TokamakFallbackDiagramProps {
  readonly selectedPartId: string | null;
  readonly onSelectPart: (partId: string | null) => void;
  readonly eq: TokamakEquilibriumResult;
}

export function TokamakFallbackDiagram({
  selectedPartId,
  onSelectPart,
  eq,
}: TokamakFallbackDiagramProps) {
  const strokeFor = (id: string, base: string) => (selectedPartId === id ? "#22d3ee" : base);

  const plasmaRx = Math.round(46 * eq.pinchRadiusNorm);
  const plasmaRy = Math.round(62 * eq.pinchRadiusNorm);

  // Panel (b) Quantum Tunneling energy level y
  const eNorm = Math.min(1, Math.max(0.08, eq.temperatureKeV / 15));
  const tunnelY = Math.round(174 - eNorm * 34);

  // Panel (c) Lawson Plane (T in [0..160] MK, n*tau_E in [0..5.0] x10^20 m^-3*s)
  const lxL = 556;
  const lPlotW = 386;
  const lyT = 324;
  const lPlotH = 162;
  const xForTMK = (tMK: number) => lxL + (Math.min(160, Math.max(0, tMK)) / 160) * lPlotW;
  const yForNTau = (nt: number) => lyT + lPlotH - (Math.min(5.0, Math.max(0, nt)) / 5.0) * lPlotH;

  const nTau20 = eq.density20 * eq.confinementTimeSec;
  const opX = xForTMK(eq.temperatureMK);
  const opY = yForNTau(nTau20);

  // Parabolic Lawson Q=1 boundary curve points
  const q1Curve = [28, 40, 55, 75, 95, 115, 135, 155]
    .map((tMK, idx) => {
      const optFactor = 1 + Math.pow((tMK - 130) / 58, 2);
      const reqNTau = Math.min(4.85, 0.95 * optFactor);
      return `${idx === 0 ? "M" : "L"}${xForTMK(tMK).toFixed(1)},${yForNTau(reqNTau).toFixed(1)}`;
    })
    .join(" ");

  const opLabelLeft = opX > 790;

  return (
    <svg
      viewBox="0 0 980 540"
      role="img"
      aria-label="Sơ đồ nguyên lí 2D Lò nhiệt hạch Tokamak: tổng hợp từ trường xoắn, rào thế xuyên hầm Coulomb và mặt phẳng Lawson"
      style={{ width: "100%", height: "auto", display: "block", background: "#060c18", borderRadius: "8px" }}
    >
      <defs>
        <marker id="tk-arrow-cyan" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5.5" markerHeight="5.5" orient="auto">
          <path d="M0,1 L9,5 L0,9 Z" fill="#38bdf8" />
        </marker>
        <marker id="tk-arrow-green" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5.5" markerHeight="5.5" orient="auto">
          <path d="M0,1 L9,5 L0,9 Z" fill="#4ade80" />
        </marker>
        <marker id="tk-arrow-gold" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
          <path d="M0,1 L9,5 L0,9 Z" fill="#fde047" />
        </marker>
      </defs>

      {/* HEADER BAR */}
      <rect x={14} y={8} width={952} height={30} rx={6} fill="#0f172a" stroke="#1e293b" />
      <text x={26} y={27} fill="#7dd3fc" fontSize="11.5" fontWeight="800">
        LÒ NHIỆT HẠCH TOKAMAK (ITER / JET) · {eq.channel === "D_T" ? "²₁H + ³₁H → ⁴₂He + ¹₀n (17,6 MeV)" : "²₁H + ²₁H → ³₂He + ¹₀n (~4,0 MeV)"}
      </text>
      <text x={954} y={27} textAnchor="end" fill="#fde68a" fontSize="10.5" fontFamily="monospace" fontWeight="700">
        B={eq.magneticFieldT.toFixed(1)} T · T={eq.temperatureMK.toFixed(0)} MK · Q={eq.qGain.toFixed(2)}
      </text>

      {/* =================================================================== */}
      {/* PANEL (a): D-SHAPED POLOIDAL, TOP VIEW & B_tor + B_pol = B_xoắn     */}
      {/* =================================================================== */}
      <rect x={14} y={44} width={468} height={486} rx={9} fill="#091120" stroke="#1e293b" strokeWidth={1.5} />
      <text x={248} y={63} textAnchor="middle" fill="#93c5fd" fontSize="11.5" fontWeight="800">
        (a) Tiết diện chữ D, Chiếu bằng &amp; B⃗_toroidal + B⃗_poloidal = B⃗_xoắn
      </text>

      {/* Upper-Left: D-Shaped Poloidal Cross-Section */}
      <g onClick={() => onSelectPart("central-solenoid")} style={{ cursor: "pointer" }}>
        <rect
          x={38}
          y={84}
          width={32}
          height={186}
          rx={4}
          fill="#1e293b"
          stroke={strokeFor("central-solenoid", "#fbbf24")}
          strokeWidth={2}
        />
        <text x={54} y={181} textAnchor="middle" fill="#fde68a" fontSize="10" fontWeight="800">
          CS
        </text>
      </g>

      <g onClick={() => onSelectPart("tf-pf-coils")} style={{ cursor: "pointer" }}>
        <path
          d="M84,82 L84,274 Q248,274 248,178 Q248,82 84,82 Z"
          fill="none"
          stroke={strokeFor("tf-pf-coils", "#1d4ed8")}
          strokeWidth={6}
        />
        <text x={156} y={96} textAnchor="middle" fill="#93c5fd" fontSize="9.5" fontWeight="700">
          Cuộn TF chữ D
        </text>
      </g>

      <g onClick={() => onSelectPart("lithium-blanket")} style={{ cursor: "pointer" }}>
        <ellipse
          cx={162}
          cy={174}
          rx={62}
          ry={76}
          fill="rgba(217, 119, 6, 0.16)"
          stroke={strokeFor("lithium-blanket", "#f59e0b")}
          strokeWidth={6}
        />
        <line x1={222} y1={132} x2={258} y2={122} stroke="#f59e0b" strokeWidth={1.3} />
        <text x={264} y={124} fill="#fde68a" fontSize="10" fontWeight="700">
          Chăn tái tạo Lithium (⁶Li)
        </text>
        <text x={264} y={140} fill="#cbd5e1" fontSize="9">
          ⁶₃Li + n → ⁴₂He + ³₁H
        </text>
      </g>

      <g onClick={() => onSelectPart("helical-plasma")} style={{ cursor: "pointer" }}>
        <ellipse
          cx={162}
          cy={172}
          rx={plasmaRx}
          ry={plasmaRy}
          fill={eq.qGain >= 1 ? "rgba(250, 204, 21, 0.34)" : "rgba(56, 189, 248, 0.28)"}
          stroke={strokeFor("helical-plasma", eq.qGain >= 1 ? "#fde047" : "#38bdf8")}
          strokeWidth={2.2}
        />
        <line x1={196} y1={172} x2={258} y2={176} stroke="#38bdf8" strokeWidth={1.3} />
        <text x={264} y={178} fill="#67e8f9" fontSize="10" fontWeight="700">
          Cột plasma D–T thắt từ
        </text>
        <text x={264} y={194} fill={eq.wallDetached ? "#4ade80" : "#fb7185"} fontSize="9.5" fontWeight="700">
          {eq.wallDetached ? "✓ Đã tách vách Beryllium" : "⚠ B yếu: Chạm vách lạnh"}
        </text>
      </g>

      <g onClick={() => onSelectPart("vacuum-vessel-diverter")} style={{ cursor: "pointer" }}>
        <path
          d="M132,244 L148,264 L176,264 L192,244"
          fill="#0f172a"
          stroke={strokeFor("vacuum-vessel-diverter", "#94a3b8")}
          strokeWidth={2.6}
        />
        <line x1={188} y1={256} x2={258} y2={246} stroke="#94a3b8" strokeWidth={1.3} />
        <text x={264} y={248} fill="#e2e8f0" fontSize="10" fontWeight="700">
          Cassette Divertor (W)
        </text>
        <text x={264} y={264} fill="#94a3b8" fontSize="9">
          Xả tro Helium &amp; nhiệt biên
        </text>
      </g>

      <line x1={26} y1={294} x2={470} y2={294} stroke="#1e293b" />

      {/* Lower-Left: Top-Down Toroidal View + Twin Tangential NBI */}
      <text x={130} y={314} textAnchor="middle" fill="#bae6fd" fontSize="10" fontWeight="700">
        Chiếu bằng &amp; 2 ống tiêm NBI
      </text>
      <circle
        cx={130}
        cy={408}
        r={74}
        fill="#060b16"
        stroke={strokeFor("vacuum-vessel-diverter", "#64748b")}
        strokeWidth={2}
        onClick={() => onSelectPart("vacuum-vessel-diverter")}
        style={{ cursor: "pointer" }}
      />
      <circle
        cx={130}
        cy={408}
        r={52}
        fill="none"
        stroke={eq.qGain >= 1 ? "#fde047" : "#38bdf8"}
        strokeWidth={Math.round(20 * eq.pinchRadiusNorm)}
        strokeOpacity={0.38}
        onClick={() => onSelectPart("helical-plasma")}
        style={{ cursor: "pointer" }}
      />
      <circle cx={130} cy={408} r={20} fill="#1e293b" stroke="#fbbf24" strokeWidth={1.8} />
      {Array.from({ length: 16 }, (_, idx) => {
        const a = (idx / 16) * Math.PI * 2;
        return (
          <line
            key={idx}
            x1={130 + Math.cos(a) * 22}
            y1={408 + Math.sin(a) * 22}
            x2={130 + Math.cos(a) * 78}
            y2={408 + Math.sin(a) * 78}
            stroke="#1d4ed8"
            strokeWidth={2}
          />
        );
      })}
      {/* 2 Tangential NBI Ducts */}
      <g onClick={() => onSelectPart("nbi-rf-heating")} style={{ cursor: "pointer" }}>
        <rect x={24} y={346} width={44} height={18} rx={3} fill="#334155" stroke={strokeFor("nbi-rf-heating", "#22d3ee")} strokeWidth={1.5} />
        <line x1={68} y1={355} x2={116} y2={364} stroke="#22d3ee" strokeWidth={2.2} strokeDasharray="3 2" />
        <rect x={24} y={448} width={44} height={18} rx={3} fill="#334155" stroke={strokeFor("nbi-rf-heating", "#22d3ee")} strokeWidth={1.5} />
        <line x1={68} y1={457} x2={116} y2={448} stroke="#22d3ee" strokeWidth={2.2} strokeDasharray="3 2" />
        <text x={46} y={358} textAnchor="middle" fill="#ecfeff" fontSize="8.5" fontWeight="700">NBI 1</text>
        <text x={46} y={460} textAnchor="middle" fill="#ecfeff" fontSize="8.5" fontWeight="700">NBI 2</text>
      </g>
      <text x={130} y={508} textAnchor="middle" fill="#94a3b8" fontSize="9.5">
        P_heat = {eq.heatingPowerMW} MW (tiếp tuyến)
      </text>

      {/* Lower-Right inside Panel (a): Vector Synthesis B_toroidal + B_poloidal = B_xoắn */}
      <rect x={244} y={306} width={226} height={210} rx={7} fill="#0f172a" stroke="#1e293b" />
      <text x={357} y={326} textAnchor="middle" fill="#fde047" fontSize="10" fontWeight="800">
        Tổng hợp từ trường xoắn ốc
      </text>
      <text x={357} y={343} textAnchor="middle" fill="#e2e8f0" fontSize="9.5" fontWeight="700">
        B⃗_toroidal + B⃗_poloidal = B⃗_xoắn
      </text>

      {/* Parallelogram Vector Diagram */}
      <line x1={274} y1={462} x2={422} y2={462} stroke="#38bdf8" strokeWidth={2.6} markerEnd="url(#tk-arrow-cyan)" />
      <line x1={274} y1={462} x2={274} y2={382} stroke="#4ade80" strokeWidth={2.6} markerEnd="url(#tk-arrow-green)" />
      <line x1={422} y1={462} x2={422} y2={382} stroke="#4ade80" strokeWidth={1.4} strokeDasharray="3 3" />
      <line x1={274} y1={382} x2={422} y2={382} stroke="#38bdf8" strokeWidth={1.4} strokeDasharray="3 3" />
      <line x1={274} y1={462} x2={422} y2={382} stroke="#fde047" strokeWidth={3} markerEnd="url(#tk-arrow-gold)" />

      <text x={282} y={372} fill="#86efac" fontSize="9.5" fontWeight="700">
        B⃗_poloidal (I_p)
      </text>
      <text x={364} y={428} fill="#fef08a" fontSize="10" fontWeight="800">
        B⃗_xoắn
      </text>
      <text x={348} y={482} textAnchor="middle" fill="#7dd3fc" fontSize="9.5" fontWeight="700">
        B⃗_toroidal ({eq.magneticFieldT.toFixed(1)} T)
      </text>
      <text x={357} y={504} textAnchor="middle" fill="#94a3b8" fontSize="9">
        Ngăn hạt trôi dạt phân cực vào vách
      </text>

      {/* =================================================================== */}
      {/* PANEL (b): COULOMB BARRIER + QUANTUM TUNNELING POTENTIAL U(r)       */}
      {/* =================================================================== */}
      <rect x={494} y={44} width={472} height={232} rx={9} fill="#091120" stroke="#1e293b" strokeWidth={1.5} />
      <text x={730} y={63} textAnchor="middle" fill="#fde047" fontSize="11.5" fontWeight="800">
        (b) Thế năng tương tác U(r): Rào thế Coulomb &amp; Xuyên hầm lượng tử
      </text>

      {/* Axes */}
      <line x1={542} y1={246} x2={542} y2={80} stroke="#64748b" strokeWidth={1.6} markerEnd="url(#tk-arrow-cyan)" />
      <line x1={542} y1={192} x2={944} y2={192} stroke="#64748b" strokeWidth={1.4} />
      <line x1={616} y1={84} x2={616} y2={246} stroke="#475569" strokeDasharray="3 3" />
      <text x={534} y={88} textAnchor="end" fill="#94a3b8" fontSize="9.5" fontWeight="700">U(r)</text>
      <text x={946} y={206} textAnchor="end" fill="#94a3b8" fontSize="9.5">r (fm)</text>
      <text x={616} y={260} textAnchor="middle" fill="#94a3b8" fontSize="9">r₀ ≈ 3 fm</text>

      {/* Deep Nuclear Strong-Force Well + Coulomb Repulsion Barrier Curve */}
      <path
        d="M 544 192 L 544 244 L 616 244 L 616 94 Q 658 148 736 172 Q 820 186 936 190"
        fill="rgba(20, 83, 45, 0.22)"
        stroke="#fb7185"
        strokeWidth={2.4}
      />
      <text x={626} y={96} fill="#fda4af" fontSize="10" fontWeight="700">
        Đỉnh rào đẩy Coulomb (~400 keV)
      </text>
      <text x={578} y={236} textAnchor="middle" fill="#4ade80" fontSize="9" fontWeight="700">
        Hố hạt nhân
      </text>

      {/* Quantum Tunneling Wave at Thermal Energy k_B*T */}
      <line x1={616} y1={tunnelY} x2={932} y2={tunnelY} stroke="rgba(56, 189, 248, 0.35)" strokeDasharray="4 3" />
      <path
        d={`M 926 ${tunnelY} Q 912 ${tunnelY - 12} 898 ${tunnelY} T 870 ${tunnelY} T 842 ${tunnelY} T 814 ${tunnelY} T 786 ${tunnelY} Q 720 ${tunnelY - 4} 616 ${tunnelY} Q 598 ${tunnelY + 26} 580 ${tunnelY + 26}`}
        fill="none"
        stroke="#22d3ee"
        strokeWidth={2.2}
      />
      <text x={824} y={tunnelY - 14} textAnchor="middle" fill="#67e8f9" fontSize="9.5" fontWeight="700">
        W_đ nhiệt ≈ {eq.temperatureKeV.toFixed(1)} keV ({eq.temperatureMK.toFixed(0)} MK)
      </text>
      <text x={776} y={216} textAnchor="middle" fill="#fde047" fontSize="9.5" fontWeight="700">
        ← Xuyên hầm lượng tử Gamow qua rào thế
      </text>

      {/* =================================================================== */}
      {/* PANEL (c): LIVE (T, n·τ_E) LAWSON IGNITION PLANE                    */}
      {/* =================================================================== */}
      <rect x={494} y={286} width={472} height={244} rx={9} fill="#091120" stroke="#1e293b" strokeWidth={1.5} />
      <text x={730} y={305} textAnchor="middle" fill="#4ade80" fontSize="11.5" fontWeight="800">
        (c) Mặt phẳng tiêu chuẩn Lawson (T, n·τ_E) thời gian thực
      </text>

      {/* Grid */}
      {[1, 2, 3, 4].map((nt) => (
        <g key={nt}>
          <line x1={lxL} y1={yForNTau(nt)} x2={lxL + lPlotW} y2={yForNTau(nt)} stroke="#1e293b" strokeDasharray="3 3" />
          <text x={lxL - 8} y={yForNTau(nt) + 3} textAnchor="end" fill="#94a3b8" fontSize="9">
            {nt}
          </text>
        </g>
      ))}
      <text x={520} y={328} textAnchor="middle" fill="#94a3b8" fontSize="9" fontWeight="700">
        n·τ_E
      </text>

      {/* ITER Q >= 10 Burning Ignition Region */}
      <path
        d={`M ${xForTMK(92)} ${lyT} L ${lxL + lPlotW} ${lyT} L ${lxL + lPlotW} ${yForNTau(2.75)} Q ${xForTMK(118)} ${yForNTau(2.65)} ${xForTMK(92)} ${lyT} Z`}
        fill="rgba(34, 197, 94, 0.2)"
        stroke="#22c55e"
        strokeWidth={1.4}
      />
      <text x={xForTMK(128)} y={lyT + 18} textAnchor="middle" fill="#86efac" fontSize="9.5" fontWeight="800">
        Vùng cháy ITER (Q ≥ 10)
      </text>

      {/* Q = 1 Breakeven Curve */}
      <path d={q1Curve} fill="none" stroke="#38bdf8" strokeWidth={2.2} />
      <text x={xForTMK(64)} y={yForNTau(1.9)} fill="#7dd3fc" fontSize="9.5" fontWeight="700">
        Hòa vốn Q = 1
      </text>

      {/* Live Operating Point Crosshair */}
      <line x1={opX} y1={lyT} x2={opX} y2={lyT + lPlotH} stroke="rgba(253, 224, 71, 0.35)" strokeDasharray="3 3" />
      <line x1={lxL} y1={opY} x2={lxL + lPlotW} y2={opY} stroke="rgba(253, 224, 71, 0.35)" strokeDasharray="3 3" />
      <circle
        cx={opX}
        cy={opY}
        r={6.5}
        fill={eq.qGain >= 1 ? "#4ade80" : "#fde047"}
        stroke="#ffffff"
        strokeWidth={1.8}
      />
      <text
        x={opLabelLeft ? opX - 10 : opX + 10}
        y={Math.max(lyT + 30, Math.min(lyT + lPlotH - 8, opY - 8))}
        textAnchor={opLabelLeft ? "end" : "start"}
        fill="#fef08a"
        fontSize="9.5"
        fontFamily="monospace"
        fontWeight="800"
      >
        Điểm chạy: Q={eq.qGain.toFixed(2)}
      </text>

      {/* Axes */}
      <line x1={lxL} y1={lyT + lPlotH} x2={lxL + lPlotW} y2={lyT + lPlotH} stroke="#475569" strokeWidth={1.4} />
      <line x1={lxL} y1={lyT} x2={lxL} y2={lyT + lPlotH} stroke="#475569" strokeWidth={1.4} />
      {[0, 40, 80, 120, 150].map((tTick) => (
        <text key={tTick} x={xForTMK(tTick)} y={500} textAnchor="middle" fill="#94a3b8" fontSize="9">
          {tTick}
        </text>
      ))}
      <text x={749} y={518} textAnchor="middle" fill="#cbd5e1" fontSize="9.5" fontWeight="600">
        Nhiệt độ plasma T (triệu độ K) · Trục tung: n·τ_E (×10²⁰ m⁻³·s)
      </text>
    </svg>
  );
}
