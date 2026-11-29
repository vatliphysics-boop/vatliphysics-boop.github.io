"use client";

import {
  ELECTROSCOPE_ABSORBERS,
  ELECTROSCOPE_SOURCES,
  type ElectroscopeStateData,
} from "../../physics/electroscope-engine";
import {
  ElectroscopeDiagramRightColumn,
  type PhiSamplePoint,
} from "./ElectroscopeDiagramRightColumn";

export type { PhiSamplePoint };

export interface ElectroscopeFallbackDiagramProps {
  readonly data: ElectroscopeStateData;
  readonly cutaway: boolean;
  readonly selectedPartId: string | null;
  readonly onSelectPart: (partId: string | null) => void;
  readonly phiHistory?: readonly PhiSamplePoint[];
}

export function ElectroscopeFallbackDiagram({
  data,
  cutaway,
  selectedPartId,
  onSelectPart,
  phiHistory,
}: ElectroscopeFallbackDiagramProps) {
  const knobX = 486;
  const knobY = 178;
  const drumY = 346;
  const drumR = 100;
  const hingeY = 294;

  // Map distance d (2..14 cm) to SVG x along calibrated bench (1 cm = 22 px)
  const sourceNozzleX = knobX - data.distanceCm * 22;
  const slotX = Math.min(knobX - 44, Math.max(sourceNozzleX + 28, 362));

  const leafRad = (data.leafAngleDeg * Math.PI) / 180;
  const leafLen = 84;
  const leafMidX = knobX + 5 + Math.sin(leafRad * 0.65) * (leafLen * 0.52);
  const leafMidY = hingeY + Math.cos(leafRad * 0.65) * (leafLen * 0.52);
  const leafTipX = knobX + 5 + Math.sin(leafRad) * leafLen;
  const leafTipY = hingeY + Math.cos(leafRad) * leafLen;

  const srcMeta = ELECTROSCOPE_SOURCES[data.source];
  const absMeta = ELECTROSCOPE_ABSORBERS[data.absorber];
  const signChar = data.polarity === "negative" ? "−" : "+";
  const attractedChar = data.polarity === "negative" ? "+" : "−";

  const partStroke = (id: string, fallback: string) =>
    selectedPartId === id ? "#38bdf8" : fallback;

  const rayColor =
    data.source === "po210_alpha"
      ? "#fbbf24"
      : data.source === "sr90_beta"
        ? "#38bdf8"
        : "#4ade80";

  const beamEndX = data.diagnostics.blockedByAbsorber
    ? slotX - 4
    : data.source === "po210_alpha"
      ? Math.min(knobX - 18, sourceNozzleX + 110)
      : knobX + 26;

  return (
    <svg
      viewBox="0 0 980 540"
      style={{
        width: "100%",
        height: "auto",
        display: "block",
        background: "#07101d",
        borderRadius: "8px",
        border: "1px solid #1e293b",
      }}
      role="img"
      aria-label="Sơ đồ nguyên lí tĩnh điện kế lá vàng, ion hóa phân tử không khí N₂/O₂ và đồ thị phóng điện φ(t)"
    >
      {/* Top Header Strip */}
      <rect x="16" y="12" width="948" height="36" rx="8" fill="#0f172a" stroke="#1e293b" />
      <text x="28" y="34" fill="#e2e8f0" fontSize="11.2" fontWeight="700">
        CƠ CHẾ ION HÓA KHÔNG KHÍ (N₂, O₂) &amp; LÁ VÀNG (HÌNH 25.1 SGK)
      </text>
      <text x="950" y="34" textAnchor="end" fill="#38bdf8" fontSize="10.8" fontWeight="700">
        {srcMeta.symbol} · d = {data.distanceCm.toFixed(1)} cm · φ(t) = {data.leafAngleDeg.toFixed(1)}°
      </text>

      {/* Left-Center Apparatus & Electrostatic Schematic Frame */}
      <rect x="16" y="56" width="602" height="470" rx="10" fill="#091322" stroke="#1e293b" />

      {/* Inset Box: Microscopic N2 / O2 Air Ionization Mechanism */}
      <rect x="28" y="66" width="332" height="66" rx="7" fill="#0d1b30" stroke="#334155" />
      <text x="38" y="83" fill="#fde047" fontSize="10.5" fontWeight="700">
        Cơ chế vi mô: Tia phóng xạ bứt e⁻ khỏi phân tử N₂, O₂
      </text>
      <line x1="40" y1="106" x2="86" y2="106" stroke={rayColor} strokeWidth="2.4" />
      <polygon points="90,106 82,102 82,110" fill={rayColor} />
      <ellipse cx="118" cy="106" rx="22" ry="12" fill="#1e293b" stroke="#94a3b8" />
      <text x="118" y="110" textAnchor="middle" fill="#f8fafc" fontSize="9.5" fontWeight="700">
        N₂, O₂
      </text>
      <line x1="144" y1="102" x2="176" y2="94" stroke="#fb7185" strokeWidth="1.6" />
      <circle cx="190" cy="92" r="9" fill="rgba(251,113,133,0.22)" stroke="#fb7185" />
      <text x="190" y="95" textAnchor="middle" fill="#fecdd3" fontSize="9" fontWeight="700">
        +
      </text>
      <text x="205" y="95" fill="#fda4af" fontSize="9.5">
        N₂⁺, O₂⁺
      </text>
      <line x1="144" y1="110" x2="176" y2="118" stroke="#38bdf8" strokeWidth="1.6" />
      <circle cx="190" cy="120" r="8" fill="rgba(56,189,248,0.22)" stroke="#38bdf8" />
      <text x="190" y="123" textAnchor="middle" fill="#e0f2fe" fontSize="9" fontWeight="700">
        −
      </text>
      <text x="205" y="123" fill="#7dd3fc" fontSize="9.5">
        e⁻ / O₂⁻
      </text>
      <text x="268" y="109" fill="#94a3b8" fontSize="9">
        (~35 eV/cặp)
      </text>

      {/* HV / Ebonite Charging Probe */}
      <g style={{ cursor: "pointer" }} onClick={() => onSelectPart("hv_charging_probe")}>
        <rect
          x="496"
          y="66"
          width="110"
          height="42"
          rx="7"
          fill="#132238"
          stroke={partStroke("hv_charging_probe", "#22d3ee")}
          strokeWidth="1.6"
        />
        <text x="551" y="83" textAnchor="middle" fill="#67e8f9" fontSize="10" fontWeight="700">
          [E] Đũa nạp điện
        </text>
        <text x="551" y="99" textAnchor="middle" fill="#cbd5e1" fontSize="9.5">
          {data.polarity === "negative" ? "Êbônit (−Q)" : "Thủy tinh (+Q)"}
        </text>
        <path
          d={`M 520 108 Q 505 136 ${knobX + 18} ${knobY - 10}`}
          fill="none"
          stroke="#22d3ee"
          strokeWidth="1.3"
          strokeDasharray="3 3"
        />
      </g>

      {/* Calibrated Linear Rail & Bench */}
      <rect x="28" y="490" width="576" height="16" rx="4" fill="#1e293b" stroke="#475569" />
      <line x1="150" y1="486" x2={knobX} y2="486" stroke="#94a3b8" strokeWidth="3" />
      {[2, 4, 6, 8, 10, 12, 14].map((cm) => {
        const tx = knobX - cm * 22;
        return (
          <g key={cm}>
            <line x1={tx} y1="480" x2={tx} y2="490" stroke="#cbd5e1" strokeWidth="1.3" />
            <text x={tx} y="518" textAnchor="middle" fill="#94a3b8" fontSize="9.5" fontFamily="monospace">
              {cm}cm
            </text>
          </g>
        );
      })}

      {/* Alpha Nominal Air Range Bracket */}
      {data.source === "po210_alpha" && data.shutterOpen && (
        <g>
          <line
            x1={sourceNozzleX}
            y1="144"
            x2={sourceNozzleX + 110}
            y2="144"
            stroke="#fbbf24"
            strokeWidth="1.5"
            strokeDasharray="4 3"
          />
          <line x1={sourceNozzleX + 110} y1="138" x2={sourceNozzleX + 110} y2="150" stroke="#fbbf24" strokeWidth="1.8" />
          <text x={sourceNozzleX + 55} y="139" textAnchor="middle" fill="#fde047" fontSize="9.5" fontWeight="700">
            Tầm bay α ≈ 5,0 cm
          </text>
        </g>
      )}

      {/* Collimated Lead Source Holder & Carriage */}
      <g style={{ cursor: "pointer" }} onClick={() => onSelectPart("source_clamp_rail")}>
        <line
          x1={sourceNozzleX - 42}
          y1={knobY + 24}
          x2={sourceNozzleX - 42}
          y2="486"
          stroke="#64748b"
          strokeWidth="6"
        />
        <rect x={sourceNozzleX - 64} y="474" width="44" height="12" rx="3" fill="#334155" stroke="#94a3b8" />
        <rect
          x={sourceNozzleX - 88}
          y={knobY - 23}
          width="88"
          height="46"
          rx="6"
          fill="#334155"
          stroke={partStroke("source_clamp_rail", "#f59e0b")}
          strokeWidth="2"
        />
        <rect x={sourceNozzleX - 82} y={knobY - 23} width="10" height="46" fill="#eab308" />
        <text
          x={sourceNozzleX - 38}
          y={knobY - 3}
          textAnchor="middle"
          fill="#fef08a"
          fontSize="10.5"
          fontWeight="700"
        >
          {srcMeta.symbol}
        </text>
        <text x={sourceNozzleX - 38} y={knobY + 12} textAnchor="middle" fill="#cbd5e1" fontSize="9">
          {data.source === "po210_alpha" ? "Chùm α" : data.source === "sr90_beta" ? "Chùm β⁻" : "Chùm γ"}
        </text>
        <rect
          x={sourceNozzleX - 2}
          y={data.shutterOpen ? knobY - 40 : knobY - 15}
          width="7"
          height="30"
          rx="2"
          fill={data.shutterOpen ? "#22c55e" : "#f59e0b"}
        />
      </g>

      {/* Absorber Filter Slot */}
      <g style={{ cursor: "pointer" }} onClick={() => onSelectPart("absorber_slot")}>
        <line
          x1={slotX}
          y1="146"
          x2={slotX}
          y2="486"
          stroke={partStroke("absorber_slot", "#475569")}
          strokeWidth="2"
          strokeDasharray="4 3"
        />
        {data.absorber !== "none" && (
          <rect
            x={slotX - (data.absorber === "aluminum_3mm" ? 4.5 : 2)}
            y={knobY - 38}
            width={data.absorber === "aluminum_3mm" ? 9 : 4}
            height="76"
            rx="1.5"
            fill={data.absorber === "aluminum_3mm" ? "#cbd5e1" : "#f8fafc"}
            stroke="#4ade80"
            strokeWidth="1.5"
          />
        )}
        <rect x={slotX - 66} y="454" width="132" height="22" rx="5" fill="#0f172a" stroke="#334155" />
        <text x={slotX} y="469" textAnchor="middle" fill="#86efac" fontSize="9.5" fontWeight="600">
          [A] {absMeta.label}
        </text>
      </g>

      {/* Primary Radiation Beam, Cutoff Marker & Drift Ion Cloud */}
      {data.shutterOpen && (
        <g>
          <line
            x1={sourceNozzleX + 6}
            y1={knobY}
            x2={beamEndX}
            y2={knobY}
            stroke={rayColor}
            strokeWidth={data.source === "po210_alpha" ? "3.4" : "2"}
            strokeDasharray={data.source === "co60_gamma" ? "6 3" : undefined}
          />
          {data.diagnostics.blockedByAbsorber && (
            <text x={slotX - 10} y={knobY - 44} textAnchor="end" fill="#fb7185" fontSize="10" fontWeight="700">
              ✕ Bị tấm chắn hấp thụ hết!
            </text>
          )}
          {!data.diagnostics.blockedByAbsorber && data.diagnostics.outOfAirRange && (
            <text x={beamEndX} y={knobY + 34} textAnchor="middle" fill="#fbbf24" fontSize="10" fontWeight="700">
              Ngoài tầm bay α (&gt; 5,5 cm)
            </text>
          )}

          {data.diagnostics.reachesKnob && data.leafAngleDeg > 0.4 && (
            <g>
              <path
                d={`M ${knobX - 54} ${knobY - 26} Q ${knobX - 30} ${knobY - 28} ${knobX - 18} ${knobY - 12}`}
                fill="none"
                stroke={data.polarity === "negative" ? "#fb7185" : "#38bdf8"}
                strokeWidth="1.8"
              />
              <text
                x={knobX - 6}
                y="136"
                textAnchor="middle"
                fill={data.polarity === "negative" ? "#fda4af" : "#7dd3fc"}
                fontSize="9.5"
                fontWeight="700"
              >
                Hút ion ({attractedChar}) trung hòa cầu đồng
              </text>
            </g>
          )}

          {data.airIons.slice(0, 24).map((ion, idx) => {
            const ix = Math.max(40, Math.min(600, knobX + (ion.x - 0.85) * 86));
            const iy = Math.max(145, Math.min(242, knobY - (ion.y - 2.28) * 82));
            const isPos = ion.chargeSign > 0;
            return (
              <g key={idx}>
                <circle
                  cx={ix}
                  cy={iy}
                  r="5.2"
                  fill={isPos ? "rgba(251,113,133,0.28)" : "rgba(56,189,248,0.28)"}
                  stroke={isPos ? "#fb7185" : "#38bdf8"}
                />
                <text x={ix} y={iy + 3} textAnchor="middle" fill="#f8fafc" fontSize="8.5" fontWeight="700">
                  {isPos ? "+" : "−"}
                </text>
              </g>
            );
          })}
        </g>
      )}

      {/* Grounded Cylindrical Case */}
      <g style={{ cursor: "pointer" }} onClick={() => onSelectPart("metal_case")}>
        <rect x={knobX - 62} y="474" width="124" height="16" rx="3" fill="#334155" />
        <circle
          cx={knobX}
          cy={drumY}
          r={drumR}
          fill={cutaway ? "rgba(15,23,42,0.55)" : "rgba(22,42,62,0.86)"}
          stroke={partStroke("metal_case", "#94a3b8")}
          strokeWidth="5"
        />
        <text x={knobX} y="468" textAnchor="middle" fill="#94a3b8" fontSize="9.5" fontWeight="600">
          [V] Vỏ trụ kim loại nối đất ⏚
        </text>
      </g>

      {/* Amber Bushing, Central Brass Stem & Top Sphere */}
      <g style={{ cursor: "pointer" }} onClick={() => onSelectPart("brass_knob_rod")}>
        <rect
          x={knobX - 15}
          y={drumY - drumR - 12}
          width="30"
          height="24"
          rx="4"
          fill="#d97706"
          stroke={partStroke("brass_knob_rod", "#fbbf24")}
          strokeWidth="1.8"
        />
        <text x={knobX - 22} y={drumY - drumR + 3} textAnchor="end" fill="#fdba74" fontSize="9.5">
          Nút hổ phách
        </text>
        <line x1={knobX} y1={knobY + 14} x2={knobX} y2={hingeY + 90} stroke="#eab308" strokeWidth="6" />
        <circle
          cx={knobX}
          cy={knobY}
          r="21"
          fill="#eab308"
          stroke={partStroke("brass_knob_rod", "#fef08a")}
          strokeWidth="2.2"
        />
        <text x={knobX} y={knobY + 4} textAnchor="middle" fill="#0f172a" fontSize="11" fontWeight="800">
          {signChar}Q
        </text>
      </g>

      {/* Curved Gold Leaf, Like-Charge Signs, Coulomb Repulsion Vector & Protractor Scale */}
      <g style={{ cursor: "pointer" }} onClick={() => onSelectPart("gold_leaf_scale")}>
        <path
          d={`M ${knobX} ${hingeY + 80} A 80 80 0 0 0 ${knobX + 62} ${hingeY + 50}`}
          fill="none"
          stroke="#cbd5e1"
          strokeWidth="1.6"
          strokeDasharray="3 2"
        />
        <text x={knobX + 8} y={hingeY + 94} fill="#94a3b8" fontSize="8.5">
          0°
        </text>
        <text x={knobX + 66} y={hingeY + 52} fill="#94a3b8" fontSize="8.5">
          45°
        </text>

        <path
          d={`M ${knobX + 4} ${hingeY} Q ${leafMidX} ${leafMidY} ${leafTipX} ${leafTipY}`}
          fill="none"
          stroke="#fde047"
          strokeWidth="3.8"
          strokeLinecap="round"
        />

        {data.leafAngleDeg > 4 && (
          <g>
            {[0.32, 0.62, 0.88].map((frac, idx) => (
              <g key={idx}>
                <text x={knobX - 9} y={hingeY + frac * 76} textAnchor="middle" fill="#fef08a" fontSize="10" fontWeight="800">
                  {signChar}
                </text>
                <text
                  x={knobX + 10 + Math.sin(leafRad) * frac * 74}
                  y={hingeY + Math.cos(leafRad) * frac * 74}
                  textAnchor="middle"
                  fill="#fef08a"
                  fontSize="10"
                  fontWeight="800"
                >
                  {signChar}
                </text>
              </g>
            ))}
            <line
              x1={leafMidX + 4}
              y1={leafMidY}
              x2={leafMidX + 26}
              y2={leafMidY - 8}
              stroke="#fb7185"
              strokeWidth="2"
            />
            <polygon
              points={`${leafMidX + 30},${leafMidY - 10} ${leafMidX + 21},${leafMidY - 11} ${leafMidX + 23},${leafMidY - 4}`}
              fill="#fb7185"
            />
            <text x={knobX - 18} y={hingeY + 46} textAnchor="end" fill="#fda4af" fontSize="9.5" fontWeight="700">
              Đẩy Coulomb F⃗_C
            </text>
          </g>
        )}

        <text x={knobX + 42} y={hingeY + 86} textAnchor="middle" fill="#fde047" fontSize="11.5" fontWeight="800">
          φ = {data.leafAngleDeg.toFixed(1)}°
        </text>
      </g>

      <ElectroscopeDiagramRightColumn
        data={data}
        phiHistory={phiHistory}
        selectedPartId={selectedPartId}
        onSelectPart={onSelectPart}
      />
    </svg>
  );
}
