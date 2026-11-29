"use client";

import {
  energyMeVToChannel,
  MCA_CHANNEL_COUNT,
  MCA_KEV_PER_CHANNEL,
  MCA_REACTION_CASES,
  MEV_PER_U,
  verifyReactionConservation,
  type McaSpectrumStateData,
} from "../../physics/mca-spectrum-engine";

export interface McaSpectrumFallbackDiagramProps {
  readonly data: McaSpectrumStateData;
  readonly cutaway: boolean;
  readonly selectedPartId: string | null;
  readonly onSelectPart: (partId: string | null) => void;
}

export function McaSpectrumFallbackDiagram({
  data,
  cutaway,
  selectedPartId,
  onSelectPart,
}: McaSpectrumFallbackDiagramProps) {
  const reaction = MCA_REACTION_CASES[data.caseId];
  const cons = verifyReactionConservation(reaction);
  const massIn = reaction.reactants.reduce((s, r) => s + r.massU, 0);
  const massOut = reaction.products.reduce((s, p) => s + p.massU, 0);

  const p0 = reaction.products[0];
  const p1 = reaction.products[1];
  const primaryFrac = Math.min(0.92, Math.max(0.2, reaction.primaryPeakMeV / Math.max(0.1, reaction.qMeV)));

  const strokeFor = (id: string, fallback: string) =>
    selectedPartId === id ? "#38bdf8" : fallback;

  // Mini live MCA spectrum plot coordinates inside Panel 4 (x = 538..946, y = 378..506)
  const sx0 = 538;
  const sy0 = 378;
  const sw = 408;
  const sh = 128;
  let maxBinCount = 8;
  for (const b of data.bins) {
    if (b.counts > maxBinCount) maxBinCount = b.counts;
  }
  const xOfCh = (ch: number) => sx0 + (ch / (MCA_CHANNEL_COUNT - 1)) * sw;
  const yOfCnt = (cnt: number) => sy0 + sh - (cnt / maxBinCount) * sh;

  const specPts: string[] = [];
  for (let i = 0; i < data.bins.length; i += 2) {
    const c = Math.max(data.bins[i].counts, data.bins[Math.min(data.bins.length - 1, i + 1)].counts);
    specPts.push(`${xOfCh(i).toFixed(1)},${yOfCnt(c).toFixed(1)}`);
  }

  const ch1 = energyMeVToChannel(reaction.primaryPeakMeV);
  const ch2 = energyMeVToChannel(reaction.secondaryPeakMeV);
  const cursorX = xOfCh(data.cursorChannel);
  const cursorEnergyMeV = (data.cursorChannel * MCA_KEV_PER_CHANNEL) / 1000;

  return (
    <svg
      viewBox="0 0 980 560"
      style={{
        width: "100%",
        height: "auto",
        display: "block",
        background: "#07101d",
        borderRadius: "8px",
        border: "1px solid #1e293b",
      }}
      role="img"
      aria-label="Bảng động học phản ứng hạt nhân 2D: giản đồ vectơ động lượng giật lùi, bảo toàn A và Z, năng lượng nghỉ Q = Δmc² và phổ MCA"
    >
      {/* Top Header Strip */}
      <rect x="16" y="10" width="948" height="36" rx="8" fill="#0f172a" stroke="#1e293b" />
      <text x="28" y="33" fill="#e2e8f0" fontSize="11.2" fontWeight="700">
        ĐỘNG HỌC GIẬT LÙI, BẢO TOÀN A – Z &amp; PHỔ KẾ ĐA KÊNH MCA
      </text>
      <text x="950" y="33" textAnchor="end" fill="#fef08a" fontSize="11" fontWeight="700">
        {reaction.equationDisplay} · Q = {reaction.qMeV.toFixed(3)} MeV
      </text>

      {/* ==================== PANEL 1 (TOP-LEFT): CHAMBER & TWO-BODY RECOIL MOMENTUM ==================== */}
      <rect x="16" y="54" width="520" height="258" rx="10" fill="#091322" stroke="#1e293b" />
      <text x="28" y="74" fill="#38bdf8" fontSize="11" fontWeight="700">
        1. BUỒNG ĐO CHÂN KHÔNG &amp; GIẢN ĐỒ VECTƠ ĐỘNG LƯỢNG GIẬT LÙI HAI HẠT
      </text>

      {/* LN2 Dewar & HPGe / Recoil Arm (-X) */}
      <g style={{ cursor: "pointer" }} onClick={() => onSelectPart("hpge_recoil_arm")}>
        <rect
          x="28"
          y="162"
          width="54"
          height="90"
          rx="8"
          fill="#1d4ed8"
          stroke={strokeFor("hpge_recoil_arm", "#60a5fa")}
          strokeWidth="2"
        />
        <text x="55" y="204" textAnchor="middle" fill="#eff6ff" fontSize="9.5" fontWeight="700">
          LN₂
        </text>
        <text x="55" y="220" textAnchor="middle" fill="#bfdbfe" fontSize="8.5">
          77 K
        </text>
        <rect x="82" y="166" width="28" height="14" fill="#94a3b8" />
        <rect
          x="110"
          y="148"
          width="42"
          height="48"
          rx="4"
          fill="#c26a2d"
          stroke={strokeFor("hpge_recoil_arm", "#fdba74")}
          strokeWidth="2"
        />
        <text x="131" y="170" textAnchor="middle" fill="#fff7ed" fontSize="8.5" fontWeight="700">
          [Ge]
        </text>
        <text x="131" y="183" textAnchor="middle" fill="#fff7ed" fontSize="8">
          HPGe
        </text>
      </g>

      {/* CNC Vacuum Chamber */}
      <g style={{ cursor: "pointer" }} onClick={() => onSelectPart("vacuum_chamber")}>
        <circle
          cx="236"
          cy="172"
          r="72"
          fill={cutaway ? "rgba(15,23,42,0.5)" : "rgba(30,41,59,0.84)"}
          stroke={strokeFor("vacuum_chamber", "#cbd5e1")}
          strokeWidth="4.5"
        />
        <text x="236" y="92" textAnchor="middle" fill="#94a3b8" fontSize="9.5" fontWeight="600">
          [VC] Chân không ~10⁻⁵ mbar
        </text>
      </g>

      {/* Thin Reaction Foil + Equal-and-Opposite Momentum Vectors p_B = -p_alpha */}
      <g style={{ cursor: "pointer" }} onClick={() => onSelectPart("thin_reaction_foil")}>
        <line
          x1="236"
          y1="134"
          x2="236"
          y2="210"
          stroke={strokeFor("thin_reaction_foil", "#fde047")}
          strokeWidth="4"
        />
        <text x="236" y="125" textAnchor="middle" fill="#fef08a" fontSize="9" fontWeight="700">
          [F] Lá nguồn mỏng
        </text>

        {/* Rightward momentum vector p_alpha (exact length 62 px) */}
        <line x1="240" y1="172" x2="302" y2="172" stroke="#fbbf24" strokeWidth="3.2" />
        <polygon points="308,172 298,167 298,177" fill="#fbbf24" />
        <text x="275" y="158" textAnchor="middle" fill="#fde047" fontSize="9.5" fontWeight="800">
          p⃗_α ({reaction.primaryPeakMeV.toFixed(2)} MeV)
        </text>

        {/* Leftward recoil momentum vector p_B = -p_alpha (exact equal length 62 px) */}
        <line
          x1="232"
          y1="172"
          x2="170"
          y2="172"
          stroke={reaction.id === "co60_beta_gamma" ? "#4ade80" : "#fb7185"}
          strokeWidth="3.2"
          strokeDasharray={reaction.id === "co60_beta_gamma" ? "4 2" : undefined}
        />
        <polygon
          points="164,172 174,167 174,177"
          fill={reaction.id === "co60_beta_gamma" ? "#4ade80" : "#fb7185"}
        />
        <text x="198" y="196" textAnchor="middle" fill="#fda4af" fontSize="9.5" fontWeight="800">
          {reaction.id === "co60_beta_gamma" ? "2γ nối tiếp" : "p⃗_B = −p⃗_α"}
        </text>
      </g>

      {/* Gold-Faced Silicon PIPS Detector (+X) */}
      <g style={{ cursor: "pointer" }} onClick={() => onSelectPart("silicon_pips_detector")}>
        <rect
          x="320"
          y="148"
          width="46"
          height="48"
          rx="4"
          fill="#cbd5e1"
          stroke={strokeFor("silicon_pips_detector", "#fbbf24")}
          strokeWidth="2"
        />
        <line x1="321" y1="150" x2="321" y2="194" stroke="#eab308" strokeWidth="4" />
        <text x="344" y="170" textAnchor="middle" fill="#0f172a" fontSize="9" fontWeight="800">
          [Si]
        </text>
        <text x="344" y="183" textAnchor="middle" fill="#1e293b" fontSize="8">
          PIPS
        </text>
      </g>

      {/* Preamp + NIM Shaping Crate & BNC */}
      <g style={{ cursor: "pointer" }} onClick={() => onSelectPart("preamp_adc_chain")}>
        <path d="M 366 172 C 384 172, 384 214, 396 214" fill="none" stroke="#38bdf8" strokeWidth="2.8" />
        <path d="M 131 196 C 131 248, 372 248, 396 232" fill="none" stroke="#10b981" strokeWidth="2.4" />
        <rect
          x="396"
          y="192"
          width="60"
          height="58"
          rx="6"
          fill="#1e293b"
          stroke={strokeFor("preamp_adc_chain", "#4ade80")}
          strokeWidth="1.8"
        />
        <text x="426" y="216" textAnchor="middle" fill="#86efac" fontSize="9" fontWeight="700">
          [NIM]
        </text>
        <text x="426" y="232" textAnchor="middle" fill="#cbd5e1" fontSize="8.5">
          CSA+ADC
        </text>
      </g>

      {/* MCA Rack Link */}
      <g style={{ cursor: "pointer" }} onClick={() => onSelectPart("mca_console")}>
        <rect
          x="466"
          y="142"
          width="58"
          height="108"
          rx="7"
          fill="#082f49"
          stroke={strokeFor("mca_console", "#34d399")}
          strokeWidth="2"
        />
        <text x="495" y="176" textAnchor="middle" fill="#7dd3fc" fontSize="9.5" fontWeight="800">
          [MCA]
        </text>
        <text x="495" y="196" textAnchor="middle" fill="#fde047" fontSize="8.5" fontFamily="monospace">
          300 ch
        </text>
        <text x="495" y="214" textAnchor="middle" fill="#4ade80" fontSize="8.5" fontFamily="monospace">
          20 keV
        </text>
      </g>

      {/* Momentum -> Kinetic Energy Formula Strip */}
      <rect x="28" y="258" width="496" height="44" rx="6" fill="#0d1b30" stroke="#334155" />
      <text x="276" y="276" textAnchor="middle" fill="#fde047" fontSize="10.5" fontWeight="700">
        Định luật giật lùi (hạt mẹ đứng yên): p⃗_B = −p⃗_α ⇒ p_B² = p_α² ⇒ m_B·K_B = m_α·K_α
      </text>
      <text x="276" y="294" textAnchor="middle" fill="#bae6fd" fontSize="9.5" fontFamily="monospace">
        {reaction.isTwoBodyStationary && p0 && p1
          ? `Đối chiếu đỉnh phổ: ${p1.A}·(${reaction.secondaryPeakMeV.toFixed(3)}) ≈ ${(p1.A * reaction.secondaryPeakMeV).toFixed(2)} = ${p0.A}·(${reaction.primaryPeakMeV.toFixed(3)}) ≈ ${(p0.A * reaction.primaryPeakMeV).toFixed(2)} MeV·u`
          : `Phân rã 3 hạt có ν̄_e: E_β,max (${(reaction.betaEndpointMeV ?? 0.318).toFixed(3)}) + E_γ1 (1,173) + E_γ2 (1,332) = ${reaction.qMeV.toFixed(3)} MeV`}
      </text>

      {/* ==================== PANEL 2 (TOP-RIGHT): REST-MASS ENERGY DIAGRAM ==================== */}
      <rect x="548" y="54" width="416" height="258" rx="10" fill="#091322" stroke="#1e293b" />
      <text x="560" y="74" fill="#fbbf24" fontSize="11" fontWeight="700">
        2. GIẢN ĐỒ NĂNG LƯỢNG NGHỈ: Q = (m_trước − m_sau)c² = K_C + K_D
      </text>

      {/* Upper Rest-Mass Level m_trước * c^2 */}
      <text x="566" y="102" fill="#7dd3fc" fontSize="10" fontFamily="monospace" fontWeight="700">
        m_trước·c² ({massIn.toFixed(6)} u)
      </text>
      <line x1="566" y1="112" x2="850" y2="112" stroke="#38bdf8" strokeWidth="3.5" />

      {/* Mass Defect Transition Arrow Δm * c^2 = Q */}
      <line x1="620" y1="116" x2="620" y2="210" stroke="#fbbf24" strokeWidth="2.4" />
      <polygon points="620,216 615,206 625,206" fill="#fbbf24" />
      <rect x="634" y="132" width="212" height="58" rx="6" fill="#0f172a" stroke="#eab308" />
      <text x="740" y="152" textAnchor="middle" fill="#fde047" fontSize="10" fontFamily="monospace" fontWeight="700">
        Δm = +{reaction.deltaMU.toFixed(6)} u
      </text>
      <text x="740" y="174" textAnchor="middle" fill="#4ade80" fontSize="11" fontFamily="monospace" fontWeight="800">
        Q = Δm·{MEV_PER_U} = {reaction.qMeV.toFixed(3)} MeV
      </text>

      {/* Lower Rest-Mass Level m_sau * c^2 */}
      <line x1="566" y1="220" x2="946" y2="220" stroke="#4ade80" strokeWidth="3.5" />
      <text x="566" y="238" fill="#86efac" fontSize="10" fontFamily="monospace" fontWeight="700">
        m_sau·c² ({massOut.toFixed(6)} u)
      </text>

      {/* Stacked Kinetic Energy Partition Column K_C + K_D = Q (x = 868..938, y = 112..220) */}
      <rect
        x="868"
        y={112}
        width="68"
        height={108 * primaryFrac}
        fill="rgba(251,191,36,0.28)"
        stroke="#fbbf24"
      />
      <text
        x="902"
        y={112 + (108 * primaryFrac) / 2 + 4}
        textAnchor="middle"
        fill="#fef08a"
        fontSize="9.5"
        fontWeight="700"
      >
        K_C
      </text>
      <rect
        x="868"
        y={112 + 108 * primaryFrac}
        width="68"
        height={108 * (1 - primaryFrac)}
        fill="rgba(251,113,133,0.28)"
        stroke="#fb7185"
      />
      <text
        x="902"
        y="238"
        textAnchor="middle"
        fill="#fda4af"
        fontSize="9"
        fontWeight="700"
      >
        + K_D = Q
      </text>

      {/* Total Energy Balance Footer */}
      <rect x="560" y="258" width="392" height="44" rx="6" fill="#0d1b30" stroke="#334155" />
      <text x="756" y="276" textAnchor="middle" fill="#e2e8f0" fontSize="10" fontWeight="700">
        m_trước·c² = m_sau·c² + W_đ(sau) ⇒ Q = (m_trước − m_sau)c²
      </text>
      <text x="756" y="294" textAnchor="middle" fill="#86efac" fontSize="9.5" fontFamily="monospace">
        {reaction.isTwoBodyStationary
          ? `K_C + K_D = ${reaction.primaryPeakMeV.toFixed(3)} + ${reaction.secondaryPeakMeV.toFixed(3)} = ${(reaction.primaryPeakMeV + reaction.secondaryPeakMeV).toFixed(3)} MeV = Q ✓`
          : `E_β,max + E_γ1 + E_γ2 = 0,318 + 1,173 + 1,332 = ${reaction.qMeV.toFixed(3)} MeV = Q ✓`}
      </text>

      {/* ==================== PANEL 3 (BOTTOM-LEFT): NUCLEON & CHARGE CONSERVATION ==================== */}
      <rect x="16" y="324" width="466" height="224" rx="10" fill="#091322" stroke="#1e293b" />
      <text x="28" y="345" fill="#4ade80" fontSize="11" fontWeight="700">
        3. CÂN BẰNG BẢO TOÀN SỐ KHỐI (∑A) &amp; ĐIỆN TÍCH HẠT NHÂN (∑Z)
      </text>

      {/* Nuclide Equation Pill Strip */}
      <rect x="28" y="356" width="442" height="40" rx="7" fill="#0f172a" stroke="#334155" />
      <text x="249" y="381" textAnchor="middle" fill="#fef08a" fontSize="13.5" fontWeight="800">
        {reaction.equationDisplay}
      </text>

      {/* Sub-card Left: Conservation of A */}
      <rect x="28" y="406" width="214" height="128" rx="8" fill="#0d1b30" stroke="#1e293b" />
      <text x="40" y="427" fill="#38bdf8" fontSize="10.5" fontWeight="700">
        Bảo toàn số nuclôn (A)
      </text>
      <text x="40" y="451" fill="#e2e8f0" fontSize="10.5" fontFamily="monospace">
        ∑A_trước = {reaction.reactants.map((r) => r.A).join(" + ")} = {cons.sumAIn}
      </text>
      <text x="40" y="474" fill="#e2e8f0" fontSize="10.5" fontFamily="monospace">
        ∑A_sau   = {reaction.products.map((p) => p.A).join(" + ")} = {cons.sumAOut}
      </text>
      <rect x="40" y="492" width="190" height="28" rx="5" fill="#052e16" stroke="#15803d" />
      <text x="135" y="510" textAnchor="middle" fill="#4ade80" fontSize="10.5" fontWeight="700">
        ✓ BẢO TOÀN: {cons.sumAIn} = {cons.sumAOut}
      </text>

      {/* Sub-card Right: Conservation of Z */}
      <rect x="256" y="406" width="214" height="128" rx="8" fill="#0d1b30" stroke="#1e293b" />
      <text x="268" y="427" fill="#22d3ee" fontSize="10.5" fontWeight="700">
        Bảo toàn điện tích (Z)
      </text>
      <text x="268" y="451" fill="#e2e8f0" fontSize="10.5" fontFamily="monospace">
        ∑Z_trước = {reaction.reactants.map((r) => r.Z).join(" + ")} = {cons.sumZIn}
      </text>
      <text x="268" y="474" fill="#e2e8f0" fontSize="10.5" fontFamily="monospace">
        ∑Z_sau   = {reaction.products.map((p) => (p.Z < 0 ? `(${p.Z})` : `${p.Z}`)).join("+")} = {cons.sumZOut}
      </text>
      <rect x="268" y="492" width="190" height="28" rx="5" fill="#052e16" stroke="#15803d" />
      <text x="363" y="510" textAnchor="middle" fill="#4ade80" fontSize="10.5" fontWeight="700">
        ✓ BẢO TOÀN: {cons.sumZIn} = {cons.sumZOut}
      </text>

      {/* ==================== PANEL 4 (BOTTOM-RIGHT): LIVE MCA SPECTRUM ==================== */}
      <g style={{ cursor: "pointer" }} onClick={() => onSelectPart("mca_console")}>
        <rect
          x="494"
          y="324"
          width="470"
          height="224"
          rx="10"
          fill="#091322"
          stroke={strokeFor("mca_console", "#1e293b")}
          strokeWidth="1.8"
        />
        <text x="508" y="345" fill="#38bdf8" fontSize="10.8" fontWeight="700">
          4. PHỔ ĐA KÊNH MCA (0,0 – 6,0 MeV)
        </text>
        <text x="950" y="345" textAnchor="end" fill="#4ade80" fontSize="10.2" fontFamily="monospace" fontWeight="700">
          ∑N = {data.totalEvents} sự kiện
        </text>

        <rect x={sx0} y={sy0} width={sw} height={sh} rx="4" fill="#04101e" stroke="#334155" />
        {[0, 1, 2, 3, 4, 5, 6].map((mev) => {
          const gx = xOfCh(energyMeVToChannel(mev));
          return (
            <g key={mev}>
              <line x1={gx} y1={sy0} x2={gx} y2={sy0 + sh} stroke="#162942" />
              <text x={gx} y="522" textAnchor="middle" fill="#94a3b8" fontSize="9" fontFamily="monospace">
                {mev}.0
              </text>
            </g>
          );
        })}

        {/* Non-overlapping peak annotations */}
        <line x1={xOfCh(ch1)} y1={sy0} x2={xOfCh(ch1)} y2={sy0 + sh} stroke="rgba(251,191,36,0.35)" strokeDasharray="3 2" />
        <text
          x={Math.min(sx0 + sw - 68, xOfCh(ch1) + 4)}
          y="372"
          textAnchor="start"
          fill="#fde047"
          fontSize="9.5"
          fontFamily="monospace"
          fontWeight="700"
        >
          K₁={reaction.primaryPeakMeV.toFixed(2)}
        </text>

        <line x1={xOfCh(ch2)} y1={sy0} x2={xOfCh(ch2)} y2={sy0 + sh} stroke="rgba(251,113,133,0.35)" strokeDasharray="3 2" />
        <text
          x={Math.max(sx0 + 62, xOfCh(ch2) - 4)}
          y="372"
          textAnchor="end"
          fill="#fda4af"
          fontSize="9.5"
          fontFamily="monospace"
          fontWeight="700"
        >
          K₂={reaction.secondaryPeakMeV.toFixed(2)}
        </text>

        {/* Live MCA spectrum polyline & ROI cursor */}
        <polyline fill="none" stroke="#38bdf8" strokeWidth="1.8" points={specPts.join(" ")} />
        <line x1={cursorX} y1={sy0} x2={cursorX} y2={sy0 + sh} stroke="#fbbf24" strokeWidth="1.5" />

        <text x="742" y="539" textAnchor="middle" fill="#cbd5e1" fontSize="9.5" fontFamily="monospace">
          Trục hoành: E (MeV) · Con trỏ kênh #{data.cursorChannel} = {cursorEnergyMeV.toFixed(3)} MeV
        </text>
      </g>
    </svg>
  );
}
