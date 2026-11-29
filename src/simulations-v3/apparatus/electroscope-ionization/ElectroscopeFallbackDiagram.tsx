"use client";

import {
  ELECTROSCOPE_ABSORBERS,
  ELECTROSCOPE_SOURCES,
  type ElectroscopeStateData,
} from "../../physics/electroscope-engine";

export interface ElectroscopeFallbackDiagramProps {
  readonly data: ElectroscopeStateData;
  readonly cutaway: boolean;
  readonly selectedPartId: string | null;
  readonly onSelectPart: (partId: string | null) => void;
}

export function ElectroscopeFallbackDiagram({
  data,
  cutaway,
  selectedPartId,
  onSelectPart,
}: ElectroscopeFallbackDiagramProps) {
  const knobX = 435;
  const knobY = 104;
  const drumY = 238;
  const drumR = 92;
  const hingeY = 204;

  // Map distance d (2..14 cm) to SVG x
  const sourceNozzleX = knobX - data.distanceCm * 20;
  const slotX = Math.min(knobX - 36, Math.max(sourceNozzleX + 26, 330));

  const leafRad = (data.leafAngleDeg * Math.PI) / 180;
  const leafLen = 78;
  const leafTipX = knobX + 4 + Math.sin(leafRad) * leafLen;
  const leafTipY = hingeY + Math.cos(leafRad) * leafLen;

  const srcMeta = ELECTROSCOPE_SOURCES[data.source];
  const absMeta = ELECTROSCOPE_ABSORBERS[data.absorber];
  const partStroke = (id: string, fallback: string) =>
    selectedPartId === id ? "#38bdf8" : fallback;

  return (
    <svg
      viewBox="0 0 680 375"
      style={{
        width: "100%",
        height: "auto",
        display: "block",
        background: "#07101d",
        borderRadius: "8px",
        border: "1px solid #1e293b",
      }}
      role="img"
      aria-label="Bản vẽ mặt cắt thí nghiệm tĩnh điện kế lá vàng khảo sát tác dụng ion hóa của tia phóng xạ"
    >
      {/* Optical rail & bench */}
      <rect x="24" y="338" width="632" height="16" rx="4" fill="#1e293b" stroke="#475569" />
      <line x1="80" y1="334" x2={knobX} y2="334" stroke="#64748b" strokeWidth="3" />

      {/* Distance scale ticks (cm) */}
      {[2, 4, 6, 8, 10, 12, 14].map((cm) => {
        const tx = knobX - cm * 20;
        return (
          <g key={cm}>
            <line x1={tx} y1="330" x2={tx} y2="338" stroke="#94a3b8" strokeWidth="1.2" />
            <text x={tx} y="366" textAnchor="middle" fill="#94a3b8" fontSize="9.5">
              {cm}cm
            </text>
          </g>
        );
      })}

      {/* Alpha range marker ~5 cm from source */}
      {data.source === "po210_alpha" && data.shutterOpen && (
        <g>
          <line
            x1={sourceNozzleX}
            y1="66"
            x2={sourceNozzleX + 100}
            y2="66"
            stroke="#fbbf24"
            strokeDasharray="4 3"
          />
          <text
            x={sourceNozzleX + 50}
            y="58"
            textAnchor="middle"
            fill="#fbbf24"
            fontSize="10"
          >
            Tầm bay α ≈ 5 cm
          </text>
        </g>
      )}

      {/* Sliding Lead Source Holder */}
      <g
        style={{ cursor: "pointer" }}
        onClick={() => onSelectPart("source_clamp_rail")}
      >
        <rect
          x={sourceNozzleX - 78}
          y={knobY - 22}
          width="78"
          height="44"
          rx="6"
          fill="#334155"
          stroke={partStroke("source_clamp_rail", "#94a3b8")}
          strokeWidth="2"
        />
        <line
          x1={sourceNozzleX - 38}
          y1={knobY + 22}
          x2={sourceNozzleX - 38}
          y2="334"
          stroke="#64748b"
          strokeWidth="6"
        />
        <text
          x={sourceNozzleX - 39}
          y={knobY + 4}
          textAnchor="middle"
          fill="#fef08a"
          fontSize="10.5"
          fontWeight="700"
        >
          {srcMeta.symbol}
        </text>
        {/* Shutter blade */}
        <rect
          x={sourceNozzleX - 2}
          y={data.shutterOpen ? knobY - 38 : knobY - 14}
          width="7"
          height="28"
          rx="2"
          fill={data.shutterOpen ? "#22c55e" : "#f59e0b"}
        />
      </g>

      {/* Absorber Filter Slot */}
      <g style={{ cursor: "pointer" }} onClick={() => onSelectPart("absorber_slot")}>
        <line
          x1={slotX}
          y1="72"
          x2={slotX}
          y2="334"
          stroke={partStroke("absorber_slot", "#475569")}
          strokeWidth="2"
          strokeDasharray="3 3"
        />
        {data.absorber !== "none" && (
          <rect
            x={slotX - (data.absorber === "aluminum_3mm" ? 4 : 2)}
            y={knobY - 36}
            width={data.absorber === "aluminum_3mm" ? 8 : 4}
            height="72"
            fill={data.absorber === "aluminum_3mm" ? "#cbd5e1" : "#f8fafc"}
            stroke="#38bdf8"
          />
        )}
        <text x={slotX} y="44" textAnchor="middle" fill="#cbd5e1" fontSize="9.5">
          {absMeta.label}
        </text>
      </g>

      {/* Radiation Beam & Air Ion Cloud */}
      {data.shutterOpen && (
        <g>
          <line
            x1={sourceNozzleX + 6}
            y1={knobY}
            x2={
              data.diagnostics.blockedByAbsorber
                ? slotX - 3
                : data.source === "po210_alpha"
                  ? Math.min(knobX - 12, sourceNozzleX + 100)
                  : knobX + 25
            }
            y2={knobY}
            stroke={
              data.source === "po210_alpha"
                ? "#fbbf24"
                : data.source === "sr90_beta"
                  ? "#38bdf8"
                  : "#4ade80"
            }
            strokeWidth={data.source === "po210_alpha" ? "3.2" : "1.8"}
            strokeDasharray={data.source === "co60_gamma" ? "5 3" : undefined}
          />
          {data.airIons.slice(0, 26).map((ion, idx) => {
            const ix = knobX + (ion.x - 0.85) * 80;
            const iy = knobY - (ion.y - 2.28) * 80;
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
                <text
                  x={ix}
                  y={iy + 3}
                  textAnchor="middle"
                  fill="#f8fafc"
                  fontSize="8.5"
                  fontWeight="700"
                >
                  {isPos ? "+" : "−"}
                </text>
              </g>
            );
          })}
        </g>
      )}

      {/* Grounded Metal Case */}
      <g style={{ cursor: "pointer" }} onClick={() => onSelectPart("metal_case")}>
        <rect x={knobX - 54} y="324" width="108" height="14" rx="3" fill="#334155" />
        <circle
          cx={knobX}
          cy={drumY}
          r={drumR}
          fill={cutaway ? "rgba(15,23,42,0.55)" : "rgba(30,41,59,0.82)"}
          stroke={partStroke("metal_case", "#94a3b8")}
          strokeWidth="5"
        />
        <text x={knobX - 78} y="320" fill="#94a3b8" fontSize="9.5">
          Vỏ nối đất ⏚
        </text>
      </g>

      {/* Amber Plug, Brass Stem & Top Knob */}
      <g style={{ cursor: "pointer" }} onClick={() => onSelectPart("brass_knob_rod")}>
        <rect
          x={knobX - 14}
          y={drumY - drumR - 10}
          width="28"
          height="22"
          rx="3"
          fill="#d97706"
          stroke={partStroke("brass_knob_rod", "#fbbf24")}
        />
        <line
          x1={knobX}
          y1={knobY + 10}
          x2={knobX}
          y2={hingeY + 80}
          stroke="#eab308"
          strokeWidth="6"
        />
        <ellipse
          cx={knobX}
          cy={knobY}
          rx="26"
          ry="11"
          fill="#eab308"
          stroke={partStroke("brass_knob_rod", "#fef08a")}
          strokeWidth="2"
        />
        <text x={knobX} y={knobY + 4} textAnchor="middle" fill="#0f172a" fontSize="10" fontWeight="700">
          {data.polarity === "negative" ? "−Q" : "+Q"}
        </text>
      </g>

      {/* Protractor Scale & Deflecting Gold Leaf */}
      <g style={{ cursor: "pointer" }} onClick={() => onSelectPart("gold_leaf_scale")}>
        <path
          d={`M ${knobX} ${hingeY + 68} A 68 68 0 0 0 ${knobX + 52} ${hingeY + 44}`}
          fill="none"
          stroke="#64748b"
          strokeWidth="1.6"
          strokeDasharray="3 2"
        />
        <line
          x1={knobX + 4}
          y1={hingeY}
          x2={leafTipX}
          y2={leafTipY}
          stroke="#fde047"
          strokeWidth="3.5"
          strokeLinecap="round"
        />
        <text x={knobX + 36} y={hingeY + 66} fill="#fde047" fontSize="11" fontWeight="700">
          φ = {data.leafAngleDeg.toFixed(1)}°
        </text>
      </g>

      {/* HV / Ebonite Charger & Stopwatch */}
      <g style={{ cursor: "pointer" }} onClick={() => onSelectPart("hv_charging_probe")}>
        <rect
          x="542"
          y="78"
          width="112"
          height="34"
          rx="6"
          fill="#1e293b"
          stroke={partStroke("hv_charging_probe", "#475569")}
        />
        <text x="598" y="99" textAnchor="middle" fill="#cbd5e1" fontSize="10">
          Nạp điện {data.polarity === "negative" ? "Êbônit (−)" : "Thủy tinh (+)"}
        </text>
      </g>

      <g style={{ cursor: "pointer" }} onClick={() => onSelectPart("digital_stopwatch")}>
        <rect
          x="542"
          y="258"
          width="114"
          height="58"
          rx="8"
          fill="#052e16"
          stroke={partStroke("digital_stopwatch", "#10b981")}
          strokeWidth="1.6"
        />
        <text x="599" y="278" textAnchor="middle" fill="#86efac" fontSize="9.5">
          ĐỒNG HỒ BẤM GIÂY
        </text>
        <text
          x="599"
          y="302"
          textAnchor="middle"
          fill="#4ade80"
          fontSize="16"
          fontFamily="monospace"
          fontWeight="700"
        >
          {data.stopwatchSec.toFixed(1)} s
        </text>
      </g>
    </svg>
  );
}
