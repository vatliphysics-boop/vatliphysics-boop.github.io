"use client";

import type { BlackettAdiabaticStroke, BlackettRunMode } from "../../physics/blackett-engine";
import type { BlackettCameraMode, BlackettPartId } from "./parts";

export interface BlackettElevationPaneProps {
  readonly cameraMode: BlackettCameraMode;
  readonly cutaway: boolean;
  readonly selectedPartId: BlackettPartId | null;
  readonly onSelectPart: (partId: BlackettPartId) => void;
  readonly activeRun: BlackettRunMode;
  readonly stroke: BlackettAdiabaticStroke;
  readonly u1: number;
  readonly showVertex: boolean;
  readonly u3: number;
  readonly u4: number;
  readonly uStraight: number;
}

export function BlackettElevationPane({
  cameraMode,
  cutaway,
  selectedPartId,
  onSelectPart,
  activeRun,
  stroke,
  u1,
  showVertex,
  u3,
  u4,
  uStraight,
}: BlackettElevationPaneProps) {
  const strokeFor = (partId: BlackettPartId, base: string) =>
    selectedPartId === partId ? "#22d3ee" : base;

  const pistonDropPx = (1 - stroke.pistonOffsetY / 0.12) * 26;
  const pistonY = 304 + pistonDropPx;

  return (
    <g>
      <rect
        x={14}
        y={48}
        width={458}
        height={452}
        rx={10}
        fill="#091120"
        stroke={cameraMode === "port" ? "#38bdf8" : "#1e293b"}
        strokeWidth={1.5}
      />
      <text x={243} y={68} textAnchor="middle" fill="#93c5fd" fontSize="12" fontWeight="800">
        (a) Mặt cắt đứng dọc: Pít-tông đoạn nhiệt &amp; Máy ảnh lập thể
      </text>

      {/* 7. Twin Stereoscopic Overhead Cameras */}
      <g
        data-fallback-part="stereo-cameras"
        onClick={() => onSelectPart("stereo-cameras")}
        style={{ cursor: "pointer" }}
      >
        <line x1={110} y1={108} x2={376} y2={108} stroke="#475569" strokeWidth={3} />
        <line x1={116} y1={108} x2={116} y2={166} stroke="#334155" strokeWidth={2.5} />
        <line x1={370} y1={108} x2={370} y2={166} stroke="#334155" strokeWidth={2.5} />

        <g transform="translate(172, 118) rotate(-14)">
          <rect x={-22} y={-14} width={44} height={22} rx={3} fill="#1e293b" stroke={strokeFor("stereo-cameras", "#22d3ee")} strokeWidth={1.8} />
          <rect x={-8} y={8} width={16} height={11} rx={2} fill="#d97706" />
        </g>
        <g transform="translate(314, 118) rotate(14)">
          <rect x={-22} y={-14} width={44} height={22} rx={3} fill="#1e293b" stroke={strokeFor("stereo-cameras", "#22d3ee")} strokeWidth={1.8} />
          <rect x={-8} y={8} width={16} height={11} rx={2} fill="#d97706" />
        </g>
        <line x1={176} y1={138} x2={236} y2={240} stroke="rgba(34, 211, 238, 0.28)" strokeDasharray="4 3" />
        <line x1={310} y1={138} x2={250} y2={240} stroke="rgba(34, 211, 238, 0.28)" strokeDasharray="4 3" />
        <text x={243} y={92} textAnchor="middle" fill="#67e8f9" fontSize="10.5" fontWeight="700">
          7 · Cặp máy ảnh lập thể nghiêng góc Δφ
        </text>
      </g>

      {/* 4. Top Observation Glass Lid */}
      <g
        data-fallback-part="observation-window"
        onClick={() => onSelectPart("observation-window")}
        style={{ cursor: "pointer" }}
      >
        <rect
          x={108}
          y={168}
          width={270}
          height={14}
          rx={3}
          fill="rgba(186, 230, 253, 0.28)"
          stroke={strokeFor("observation-window", "#fbbf24")}
          strokeWidth={2.2}
        />
        <text x={243} y={161} textAnchor="middle" fill="#fcd34d" fontSize="10.5" fontWeight="700">
          4 · Nắp kính quang học borosilicate
        </text>
      </g>

      {/* 3. Rubber Gasket Ring */}
      <g
        data-fallback-part="rubber-gasket"
        onClick={() => onSelectPart("rubber-gasket")}
        style={{ cursor: "pointer" }}
      >
        <rect x={110} y={183} width={22} height={8} rx={3} fill="#10b981" stroke={strokeFor("rubber-gasket", "#4ade80")} />
        <rect x={354} y={183} width={22} height={8} rx={3} fill="#10b981" stroke={strokeFor("rubber-gasket", "#4ade80")} />
        <line x1={94} y1={187} x2={110} y2={187} stroke="#4ade80" strokeWidth={1.3} />
        <text x={26} y={191} fill="#6ee7b7" fontSize="10" fontWeight="700">
          3 · Gioăng kín
        </text>
      </g>

      {/* 1. N2 Expansion Cylinder Walls */}
      <g
        data-fallback-part="chamber-body"
        onClick={() => onSelectPart("chamber-body")}
        style={{ cursor: "pointer" }}
      >
        <rect
          x={114}
          y={191}
          width={258}
          height={186}
          fill={cutaway ? "rgba(15, 23, 42, 0.55)" : "#0b1322"}
          stroke={strokeFor("chamber-body", "#38bdf8")}
          strokeWidth={2.2}
          strokeDasharray={cutaway ? "6 3" : undefined}
        />
        <rect x={372} y={338} width={36} height={14} rx={2} fill="#d97706" />
        <line x1={408} y1={345} x2={422} y2={318} stroke="#fbbf24" strokeWidth={3} />
        <circle cx={423} cy={316} r={5} fill="#dc2626" />
        <text x={243} y={448} textAnchor="middle" fill="#7dd3fc" fontSize="10.5" fontWeight="700">
          1 · Xilanh khí N₂ kín &amp; Van xả áp đoạn nhiệt
        </text>
      </g>

      {/* 6. Mercury Slit Lamp & Horizontal Light Sheet */}
      <g
        data-fallback-part="observation-zone"
        onClick={() => onSelectPart("observation-zone")}
        style={{ cursor: "pointer" }}
      >
        <rect
          x={120}
          y={224}
          width={246}
          height={44}
          fill={`rgba(125, 211, 252, ${(0.08 + stroke.mistOpacity * 0.6).toFixed(3)})`}
          stroke={strokeFor("observation-zone", "rgba(253, 224, 71, 0.45)")}
          strokeDasharray="4 3"
        />
        <rect x={380} y={228} width={78} height={36} rx={5} fill="#334155" stroke={strokeFor("observation-zone", "#fde047")} strokeWidth={1.8} />
        <text x={419} y={250} textAnchor="middle" fill="#fef08a" fontSize="10" fontWeight="700">
          6 · Đèn Hg
        </text>
        <text x={243} y={214} textAnchor="middle" fill="#bae6fd" fontSize="10" fontWeight="600">
          Khoang khí ¹⁴₇N bão hòa hơi rượu–nước
        </text>
      </g>

      {/* 5. Collimated Alpha Source Entry Port */}
      <g
        data-fallback-part="alpha-entry-port"
        onClick={() => onSelectPart("alpha-entry-port")}
        style={{ cursor: "pointer" }}
      >
        <rect x={26} y={228} width={86} height={36} rx={5} fill="#9a3412" stroke={strokeFor("alpha-entry-port", "#fb7185")} strokeWidth={1.8} />
        <text x={69} y={250} textAnchor="middle" fill="#fffbeb" fontSize="10" fontWeight="700">
          5 · Nguồn α
        </text>
      </g>

      {/* 8. Side Elevation Vapor Track */}
      <g
        data-fallback-part="vapor-tracks"
        onClick={() => onSelectPart("vapor-tracks")}
        style={{ cursor: "pointer" }}
      >
        {activeRun === "straight" ? (
          <line x1={124} y1={246} x2={124 + 236 * uStraight} y2={246} stroke="#e0f2fe" strokeWidth={3.2} strokeDasharray="2 3" />
        ) : (
          <>
            {u1 > 0 && <line x1={124} y1={246} x2={124 + 106 * u1} y2={246} stroke="#38bdf8" strokeWidth={3.6} />}
            {showVertex && <circle cx={230} cy={246} r={4.5} fill="#facc15" />}
            {u3 > 0 && <line x1={230} y1={246} x2={230 + 118 * u3} y2={246 - 8 * u3} stroke="#fde047" strokeWidth={2} />}
            {u4 > 0 && <line x1={230} y1={246} x2={230 + 38 * u4} y2={246 + 9 * u4} stroke="#fb7185" strokeWidth={4.8} />}
          </>
        )}
        <text x={243} y={284} textAnchor="middle" fill="#e2e8f0" fontSize="10">
          8 · Mặt phẳng chùm sáng cắt ngang vết sương
        </text>
      </g>

      {/* 2. Black-Velvet Adiabatic Piston Base */}
      <g
        data-fallback-part="adiabatic-piston"
        onClick={() => onSelectPart("adiabatic-piston")}
        style={{ cursor: "pointer" }}
      >
        <rect x={118} y={pistonY} width={250} height={9} fill="#02040a" stroke="#475569" />
        <rect x={118} y={pistonY + 9} width={250} height={24} rx={2} fill="#b45309" stroke={strokeFor("adiabatic-piston", "#f59e0b")} strokeWidth={2} />
        <rect x={231} y={pistonY + 33} width={24} height={58} fill="#94a3b8" />
        <text x={243} y={422} textAnchor="middle" fill="#fcd34d" fontSize="10.5" fontWeight="700">
          2 · Pít-tông phủ nhung đen (sập đoạn nhiệt ΔV)
        </text>
      </g>

      <text x={243} y={484} textAnchor="middle" fill="#94a3b8" fontSize="10">
        Nhấp vào từng chi tiết (1–8) để tra cứu vật liệu &amp; vai trò thực nghiệm
      </text>
    </g>
  );
}
