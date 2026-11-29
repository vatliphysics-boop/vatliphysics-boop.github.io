"use client";

import type {
  FissionStationMode,
  HahnFrischChamberResponse,
} from "../../physics/fission-chamber-engine";

export interface FissionChamberFallbackDiagramProps {
  readonly stationMode: FissionStationMode;
  readonly cutaway: boolean;
  readonly selectedPartId: string | null;
  readonly onSelectPart: (partId: string | null) => void;
  readonly chamberResponse: HahnFrischChamberResponse;
  readonly controlRodInsertionPct: number;
  readonly kEffective: number;
}

export function FissionChamberFallbackDiagram({
  stationMode,
  cutaway,
  selectedPartId,
  onSelectPart,
  chamberResponse,
  controlRodInsertionPct,
  kEffective,
}: FissionChamberFallbackDiagramProps) {
  const strokeFor = (id: string, base: string) => (selectedPartId === id ? "#22d3ee" : base);
  const paraffinEngaged = chamberResponse.paraffinThicknessCm >= 0.5;
  const rodDropPx = (controlRodInsertionPct / 100) * 76;

  const isSubcritical = kEffective < 0.985;
  const isSupercritical = kEffective > 1.015;

  return (
    <svg
      viewBox="0 0 980 540"
      role="img"
      aria-label="Sơ đồ nguyên lí 2D mạch điện RC Buồng phân hạch Hahn–Frisch, giọt chất lỏng Bohr–Wheeler và cây nhân neutron k_eff"
      style={{ width: "100%", height: "auto", display: "block", background: "#060c18", borderRadius: "8px" }}
    >
      <defs>
        <marker id="fc-arrow-cyan" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5.5" markerHeight="5.5" orient="auto">
          <path d="M0,1 L9,5 L0,9 Z" fill="#38bdf8" />
        </marker>
        <marker id="fc-arrow-rose" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5.5" markerHeight="5.5" orient="auto">
          <path d="M0,1 L9,5 L0,9 Z" fill="#fb7185" />
        </marker>
        <marker id="fc-arrow-green" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5.5" markerHeight="5.5" orient="auto">
          <path d="M0,1 L9,5 L0,9 Z" fill="#4ade80" />
        </marker>
      </defs>

      {/* HEADER BAR */}
      <rect x={14} y={8} width={952} height={30} rx={6} fill="#0f172a" stroke="#1e293b" />
      <text x={26} y={27} fill="#7dd3fc" fontSize="11.5" fontWeight="800">
        BUỒNG ION HÓA PHÂN HẠCH HAHN – FRISCH &amp; BÓ NHIÊN LIỆU DÂY CHUYỀN 5×5
      </text>
      <text x={954} y={27} textAnchor="end" fill="#fde68a" fontSize="10.5" fontFamily="monospace" fontWeight="700">
        Paraffin={chamberResponse.paraffinThicknessCm.toFixed(1)} cm · σ_f={chamberResponse.effectiveCrossSectionBarn.toFixed(1)} b · k_eff={kEffective.toFixed(2)}
      </text>

      {/* =================================================================== */}
      {/* PANEL (a): 2D RC CIRCUIT SCHEMATIC OF HAHN–FRISCH CHAMBER           */}
      {/* =================================================================== */}
      <rect
        x={14}
        y={44}
        width={514}
        height={260}
        rx={9}
        fill="#091120"
        stroke={stationMode === "hahn_frisch_chamber" ? "#38bdf8" : "#1e293b"}
        strokeWidth={1.5}
      />
      <text x={271} y={63} textAnchor="middle" fill="#93c5fd" fontSize="11.5" fontWeight="800">
        (a) Sơ đồ mạch RC Buồng ion hóa phân hạch (HV, điện trở R, tụ C, xung ΔV)
      </text>

      {/* Am-Be Fast Neutron Source */}
      <g onClick={() => onSelectPart("am-be-source")} style={{ cursor: "pointer" }}>
        <rect
          x={26}
          y={114}
          width={72}
          height={52}
          rx={6}
          fill="#334155"
          stroke={strokeFor("am-be-source", "#fbbf24")}
          strokeWidth={1.8}
        />
        <text x={62} y={136} textAnchor="middle" fill="#fef08a" fontSize="10" fontWeight="800">
          Am–Be
        </text>
        <text x={62} y={152} textAnchor="middle" fill="#cbd5e1" fontSize="9">
          n 2 MeV
        </text>
      </g>

      {/* Sliding Paraffin Wax Block */}
      <g onClick={() => onSelectPart("paraffin-moderator")} style={{ cursor: "pointer" }}>
        <line x1={134} y1={92} x2={134} y2={252} stroke="#475569" strokeDasharray="3 3" />
        <rect
          x={116}
          y={paraffinEngaged ? 102 : 186}
          width={Math.max(20, chamberResponse.paraffinThicknessCm * 3.4)}
          height={74}
          rx={4}
          fill="rgba(254, 243, 199, 0.86)"
          stroke={strokeFor("paraffin-moderator", "#f59e0b")}
          strokeWidth={2}
        />
        <text x={136} y={86} textAnchor="middle" fill="#fde68a" fontSize="9.5" fontWeight="700">
          CH₂: {chamberResponse.paraffinThicknessCm.toFixed(1)} cm
        </text>
      </g>

      {/* Neutron Beam */}
      <line
        x1={98}
        y1={140}
        x2={184}
        y2={140}
        stroke={paraffinEngaged ? "#38bdf8" : "#f59e0b"}
        strokeWidth={2.5}
        strokeDasharray="4 3"
        markerEnd="url(#fc-arrow-cyan)"
      />

      {/* ConFlat Ionization Chamber */}
      <g onClick={() => onSelectPart("ionization-chamber")} style={{ cursor: "pointer" }}>
        <rect
          x={186}
          y={94}
          width={126}
          height={92}
          rx={10}
          fill={cutaway ? "rgba(30, 41, 59, 0.45)" : "#1e293b"}
          stroke={strokeFor("ionization-chamber", "#38bdf8")}
          strokeWidth={2}
        />
        {/* Brass Cathode + U₃O₈ Coating */}
        <line x1={212} y1={106} x2={212} y2={174} stroke="#d97706" strokeWidth={5} />
        <line x1={217} y1={112} x2={217} y2={168} stroke="#fde047" strokeWidth={2.4} />
        {/* Collector Anode */}
        <line x1={286} y1={106} x2={286} y2={174} stroke="#38bdf8" strokeWidth={4} />

        {/* Back-to-Back Dense Fission Fragment Tracks */}
        {paraffinEngaged && (
          <>
            <line x1={220} y1={140} x2={272} y2={116} stroke="#fb7185" strokeWidth={3.4} markerEnd="url(#fc-arrow-rose)" />
            <line x1={220} y1={140} x2={270} y2={164} stroke="#4ade80" strokeWidth={3.8} markerEnd="url(#fc-arrow-green)" />
          </>
        )}
        <text x={249} y={202} textAnchor="middle" fill="#bae6fd" fontSize="9.5" fontWeight="700">
          Bản cực ²³⁵U₃O₈ (Ar)
        </text>
      </g>

      {/* RC High-Voltage Bias & Pulse Coupling Circuit */}
      <g onClick={() => onSelectPart("preamp-oscilloscope")} style={{ cursor: "pointer" }}>
        {/* Cathode to Ground Rail */}
        <path d="M212,174 L212,276 L396,276" fill="none" stroke="#64748b" strokeWidth={1.8} />
        {/* Ground Symbol */}
        <line x1={382} y1={276} x2={410} y2={276} stroke="#94a3b8" strokeWidth={2} />
        <line x1={387} y1={281} x2={405} y2={281} stroke="#94a3b8" strokeWidth={1.6} />
        <line x1={392} y1={286} x2={400} y2={286} stroke="#94a3b8" strokeWidth={1.4} />

        {/* Anode to Node N(358, 140) */}
        <line x1={286} y1={140} x2={388} y2={140} stroke="#38bdf8" strokeWidth={2} />
        <circle cx={356} cy={140} r={3.2} fill="#38bdf8" />

        {/* Load Resistor R (zig-zag) + DC HV Supply to Ground */}
        <path
          d="M356,140 L356,156 L349,162 L363,170 L349,178 L363,186 L349,194 L356,200 L356,222"
          fill="none"
          stroke="#fbbf24"
          strokeWidth={1.8}
        />
        <text x={343} y={182} textAnchor="end" fill="#fde68a" fontSize="9.5" fontWeight="700">
          R = 10 MΩ
        </text>

        {/* HV Battery Plates */}
        <line x1={344} y1={222} x2={368} y2={222} stroke="#fb7185" strokeWidth={2.4} />
        <line x1={350} y1={229} x2={362} y2={229} stroke="#94a3b8" strokeWidth={1.8} />
        <line x1={344} y1={236} x2={368} y2={236} stroke="#fb7185" strokeWidth={2.4} />
        <line x1={350} y1={243} x2={362} y2={243} stroke="#94a3b8" strokeWidth={1.8} />
        <line x1={356} y1={243} x2={356} y2={276} stroke="#64748b" strokeWidth={1.8} />
        <text x={338} y={236} textAnchor="end" fill="#fda4af" fontSize="9.5" fontWeight="700">
          HV (+600 V)
        </text>

        {/* Coupling Capacitor C */}
        <line x1={388} y1={126} x2={388} y2={154} stroke="#22d3ee" strokeWidth={2.6} />
        <line x1={396} y1={126} x2={396} y2={154} stroke="#22d3ee" strokeWidth={2.6} />
        <line x1={396} y1={140} x2={422} y2={140} stroke="#4ade80" strokeWidth={2} />
        <text x={392} y={118} textAnchor="middle" fill="#67e8f9" fontSize="9.5" fontWeight="700">
          Tụ C
        </text>

        {/* Pulse ΔV CRT Scope Box */}
        <rect
          x={422}
          y={96}
          width={94}
          height={108}
          rx={7}
          fill="#04120c"
          stroke={strokeFor("preamp-oscilloscope", "#4ade80")}
          strokeWidth={1.8}
        />
        <text x={469} y={113} textAnchor="middle" fill="#86efac" fontSize="9.5" fontWeight="800">
          Xung ΔV (CRT)
        </text>
        {paraffinEngaged ? (
          <path
            d="M430,174 L448,173 L456,122 L465,168 L478,174 L488,128 L497,172 L508,174"
            fill="none"
            stroke="#4ade80"
            strokeWidth={2}
          />
        ) : (
          <path
            d="M430,174 L446,171 L462,174 L478,170 L494,174 L508,172"
            fill="none"
            stroke="#f59e0b"
            strokeWidth={1.6}
          />
        )}
        <text x={469} y={194} textAnchor="middle" fill="#fde047" fontSize="9.5" fontFamily="monospace" fontWeight="700">
          {paraffinEngaged ? "ΔV ≈ 102 mV" : "α ≈ 5 mV"}
        </text>
        <text x={469} y={228} textAnchor="middle" fill="#94a3b8" fontSize="9.5" fontFamily="monospace">
          ΔV = ΔQ / C
        </text>
        <text x={469} y={246} textAnchor="middle" fill="#4ade80" fontSize="9">
          {paraffinEngaged ? "Phân hạch >> α" : "Dưới ngưỡng lọc"}
        </text>
      </g>

      {/* =================================================================== */}
      {/* PANEL (b): BOHR–WHEELER LIQUID-DROP DEFORMATION SEQUENCE            */}
      {/* =================================================================== */}
      <rect x={14} y={314} width={514} height={216} rx={9} fill="#091120" stroke="#1e293b" strokeWidth={1.5} />
      <text x={271} y={334} textAnchor="middle" fill="#fde047" fontSize="11.5" fontWeight="800">
        (b) Chuỗi biến dạng giọt chất lỏng Bohr–Wheeler: ²³⁵U + n → ²³⁶U* → ⁹⁵Y + ¹³⁸I + 3n
      </text>

      {/* Stage 1: Spherical U-235 + thermal n */}
      <circle cx={40} cy={404} r={4.5} fill="#38bdf8" />
      <line x1={46} y1={404} x2={62} y2={404} stroke="#38bdf8" strokeWidth={1.8} markerEnd="url(#fc-arrow-cyan)" />
      <circle cx={90} cy={404} r={22} fill="#0369a1" stroke="#7dd3fc" strokeWidth={1.6} />
      <text x={90} y={408} textAnchor="middle" fill="#ffffff" fontSize="10" fontWeight="800">
        ²³⁵U
      </text>
      <text x={78} y={456} textAnchor="middle" fill="#bae6fd" fontSize="9.5" fontWeight="700">
        1. Bắt n chậm
      </text>
      <text x={78} y={472} textAnchor="middle" fill="#94a3b8" fontSize="9">
        ²³⁵₉₂U + ¹₀n
      </text>

      <text x={126} y={408} fill="#64748b" fontSize="14" fontWeight="700">→</text>

      {/* Stage 2: Excited Ellipsoid U-236* */}
      <ellipse cx={188} cy={404} rx={32} ry={19} fill="#0284c7" stroke="#38bdf8" strokeWidth={1.6} />
      <text x={188} y={408} textAnchor="middle" fill="#ffffff" fontSize="10" fontWeight="800">
        ²³⁶U*
      </text>
      <text x={188} y={456} textAnchor="middle" fill="#7dd3fc" fontSize="9.5" fontWeight="700">
        2. Giọt kéo dài
      </text>
      <text x={188} y={472} textAnchor="middle" fill="#94a3b8" fontSize="9">
        Dao động tứ cực
      </text>

      <text x={232} y={408} fill="#64748b" fontSize="14" fontWeight="700">→</text>

      {/* Stage 3: Saddle-Point Necking Dumbbell */}
      <path
        d="M254,404 C254,384 282,384 294,396 C302,401 310,401 318,396 C330,384 358,384 358,404 C358,424 330,424 318,412 C310,407 302,407 294,412 C282,424 254,424 254,404 Z"
        fill="#d97706"
        stroke="#fde047"
        strokeWidth={1.6}
      />
      <text x={306} y={456} textAnchor="middle" fill="#fcd34d" fontSize="9.5" fontWeight="700">
        3. Thắt cổ chai
      </text>
      <text x={306} y={472} textAnchor="middle" fill="#94a3b8" fontSize="9">
        Đẩy Coulomb thắng
      </text>

      <text x={370} y={408} fill="#64748b" fontSize="14" fontWeight="700">→</text>

      {/* Stage 4: Scission Fragments + 3 Prompt Neutrons */}
      <circle cx={416} cy={386} r={13} fill="#fb7185" />
      <text x={416} y={390} textAnchor="middle" fill="#0f172a" fontSize="9.5" fontWeight="800">
        ⁹⁵Y
      </text>
      <circle cx={424} cy={422} r={16} fill="#4ade80" />
      <text x={424} y={426} textAnchor="middle" fill="#052e16" fontSize="9.5" fontWeight="800">
        ¹³⁸I
      </text>
      {[384, 404, 424].map((ny) => (
        <g key={ny}>
          <line x1={444} y1={404} x2={482} y2={ny} stroke="#fde047" strokeWidth={1.6} strokeDasharray="3 2" />
          <circle cx={488} cy={ny} r={3.8} fill="#fde047" />
        </g>
      ))}
      <text x={504} y={408} fill="#fef08a" fontSize="10" fontWeight="800">
        3n
      </text>
      <text x={452} y={456} textAnchor="middle" fill="#86efac" fontSize="9.5" fontWeight="700">
        4. Tỏa ~200 MeV
      </text>
      <text x={452} y={472} textAnchor="middle" fill="#94a3b8" fontSize="9">
        ⁹⁵₃₉Y + ¹³⁸₅₃I + 3¹₀n
      </text>

      <rect x={28} y={488} width={486} height={28} rx={5} fill="#0f172a" stroke="#1e293b" />
      <text x={271} y={506} textAnchor="middle" fill="#cbd5e1" fontSize="9.5" fontFamily="monospace">
        Bảo toàn A: 235 + 1 = 95 + 138 + 3 = 236  |  Bảo toàn Z: 92 + 0 = 39 + 53 + 0 = 92
      </text>

      {/* =================================================================== */}
      {/* PANEL (c): NEUTRON GENERATION BRANCHING TREE & 5×5 FUEL LATTICE     */}
      {/* =================================================================== */}
      <rect
        x={538}
        y={44}
        width={428}
        height={486}
        rx={9}
        fill="#091120"
        stroke={stationMode === "fuel_lattice_k" ? "#4ade80" : "#1e293b"}
        strokeWidth={1.5}
      />
      <text x={752} y={63} textAnchor="middle" fill="#4ade80" fontSize="11.5" fontWeight="800">
        (c) Cây phân nhánh thế hệ neutron (k_eff = {kEffective.toFixed(2)})
      </text>

      {/* Generation Column Labels */}
      <text x={578} y={84} textAnchor="middle" fill="#94a3b8" fontSize="9.5" fontWeight="700">Thế hệ 0</text>
      <text x={684} y={84} textAnchor="middle" fill="#94a3b8" fontSize="9.5" fontWeight="700">Thế hệ 1</text>
      <text x={796} y={84} textAnchor="middle" fill="#94a3b8" fontSize="9.5" fontWeight="700">Thế hệ 2</text>
      <text x={908} y={84} textAnchor="middle" fill="#94a3b8" fontSize="9.5" fontWeight="700">Thế hệ 3</text>

      {/* Gen 0 -> Gen 1 */}
      <line x1={588} y1={176} x2={674} y2={118} stroke={isSupercritical ? "#4ade80" : "#475569"} strokeWidth={1.8} />
      <line x1={588} y1={176} x2={674} y2={176} stroke="#38bdf8" strokeWidth={2.2} />
      <line x1={588} y1={176} x2={674} y2={234} stroke="#475569" strokeWidth={1.6} strokeDasharray="3 3" />
      <circle cx={578} cy={176} r={11} fill="#0284c7" stroke="#bae6fd" strokeWidth={1.4} />
      <text x={578} y={180} textAnchor="middle" fill="#ffffff" fontSize="8.5" fontWeight="800">U</text>

      {/* Gen 1 Nodes */}
      {isSupercritical ? (
        <>
          <circle cx={684} cy={118} r={9.5} fill="#15803d" stroke="#86efac" />
          <line x1={694} y1={118} x2={786} y2={102} stroke="#4ade80" strokeWidth={1.8} />
          <line x1={694} y1={118} x2={786} y2={140} stroke="#4ade80" strokeWidth={1.8} />
        </>
      ) : (
        <>
          <rect x={675} y={109} width={18} height={18} rx={3} fill="#1e293b" stroke="#fb7185" />
          <text x={684} y={122} textAnchor="middle" fill="#fda4af" fontSize="8.5" fontWeight="800">B</text>
        </>
      )}

      <circle cx={684} cy={176} r={9.5} fill="#0284c7" stroke="#7dd3fc" />
      <line
        x1={694}
        y1={176}
        x2={786}
        y2={176}
        stroke={isSubcritical ? "#64748b" : "#38bdf8"}
        strokeWidth={2}
      />
      {isSupercritical && (
        <line x1={694} y1={176} x2={786} y2={216} stroke="#4ade80" strokeWidth={1.8} />
      )}

      {/* Bottom Gen 1 always absorbed by Boron/leakage */}
      <rect x={675} y={225} width={18} height={18} rx={3} fill="#1e293b" stroke="#fb7185" />
      <text x={684} y={238} textAnchor="middle" fill="#fda4af" fontSize="8.5" fontWeight="800">B</text>

      {/* Gen 2 -> Gen 3 Nodes */}
      {isSupercritical && (
        <>
          {[102, 140, 216].map((gy) => (
            <g key={gy}>
              <circle cx={796} cy={gy} r={8.5} fill="#15803d" stroke="#86efac" />
              <line x1={805} y1={gy} x2={898} y2={gy - 10} stroke="#fde047" strokeWidth={1.6} />
              <line x1={805} y1={gy} x2={898} y2={gy + 10} stroke="#fde047" strokeWidth={1.6} />
              <circle cx={908} cy={gy - 10} r={5.5} fill="#fde047" />
              <circle cx={908} cy={gy + 10} r={5.5} fill="#fde047" />
            </g>
          ))}
        </>
      )}

      {isSubcritical ? (
        <>
          <rect x={787} y={167} width={18} height={18} rx={3} fill="#1e293b" stroke="#fb7185" />
          <text x={796} y={180} textAnchor="middle" fill="#fda4af" fontSize="8.5" fontWeight="800">B</text>
          <text x={908} y={180} textAnchor="middle" fill="#64748b" fontSize="9.5" fontWeight="700">0 n</text>
        </>
      ) : (
        <>
          <circle cx={796} cy={176} r={8.5} fill="#0284c7" stroke="#7dd3fc" />
          <line x1={805} y1={176} x2={898} y2={176} stroke="#38bdf8" strokeWidth={2} />
          <circle cx={908} cy={176} r={7.5} fill="#4ade80" />
        </>
      )}

      <rect x={554} y={258} width={396} height={28} rx={5} fill="#0f172a" stroke="#1e293b" />
      <text x={752} y={276} textAnchor="middle" fill="#fde68a" fontSize="9.5" fontWeight="700">
        {isSubcritical
          ? "k < 1 (Dưới tới hạn): Thanh Boron [B] hấp thụ mạnh → chuỗi phân hạch tắt dần"
          : isSupercritical
            ? "k > 1 (Trên tới hạn): Số phân hạch nhân bội nhanh qua mỗi thế hệ"
            : "k = 1 (Tới hạn): Đúng 1 neutron/phân hạch duy trì thế hệ sau → công suất ổn định"}
      </text>

      {/* Lower Right: 5×5 Fuel Assembly & Control Rod Drive */}
      <text x={752} y={308} textAnchor="middle" fill="#bae6fd" fontSize="10.5" fontWeight="700">
        Bó 5×5 thanh ²³⁵U &amp; Thanh điều khiển Boron (hạ {controlRodInsertionPct}%)
      </text>

      <g onClick={() => onSelectPart("fuel-rod-lattice")} style={{ cursor: "pointer" }}>
        <rect
          x={566}
          y={344}
          width={372}
          height={146}
          rx={8}
          fill="rgba(2, 132, 199, 0.18)"
          stroke={strokeFor("fuel-rod-lattice", "#22d3ee")}
          strokeWidth={1.8}
        />
        {[0, 1, 2, 3, 4].map((idx) => (
          <rect
            key={idx}
            x={608 + idx * 68}
            y={360}
            width={16}
            height={118}
            rx={3}
            fill="#d4a44c"
            stroke="#fef08a"
            strokeWidth={0.9}
          />
        ))}
      </g>

      <g onClick={() => onSelectPart("control-rod-spider")} style={{ cursor: "pointer" }}>
        <rect
          x={596}
          y={316 + rodDropPx * 0.42}
          width={312}
          height={10}
          rx={3}
          fill="#0f172a"
          stroke={strokeFor("control-rod-spider", "#fb7185")}
          strokeWidth={1.6}
        />
        {[0, 1, 2, 3].map((idx) => (
          <rect
            key={idx}
            x={644 + idx * 68}
            y={326 + rodDropPx * 0.42}
            width={10}
            height={88}
            fill="#1e293b"
            stroke="#fda4af"
            strokeWidth={0.9}
          />
        ))}
      </g>

      <text x={752} y={512} textAnchor="middle" fill="#94a3b8" fontSize="9.5">
        Nước nhẹ H₂O làm chậm neutron nhanh → giữ k = 1 trong lò phản ứng điện hạt nhân
      </text>
    </svg>
  );
}
