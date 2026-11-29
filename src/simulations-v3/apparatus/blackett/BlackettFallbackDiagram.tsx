"use client";

import { useState } from "react";
import type { BlackettRunMode } from "../../physics/blackett-engine";
import { computeBlackettAdiabaticStroke, getBlackettStageAtProgress } from "../../physics/blackett-engine";
import { BlackettElevationPane } from "./BlackettElevationPane";
import type { BlackettCameraMode, BlackettPartId } from "./parts";

export interface BlackettFallbackDiagramProps {
  readonly cameraMode: BlackettCameraMode;
  readonly cutaway?: boolean;
  readonly selectedPartId: BlackettPartId | null;
  readonly onSelectPart: (partId: BlackettPartId) => void;
  readonly activeRun: BlackettRunMode;
  readonly progress: number;
  readonly identitiesUnlocked: boolean;
}

type AngleFocusMode = "triangle" | "theta_p" | "theta_o";

export function BlackettFallbackDiagram({
  cameraMode,
  cutaway = false,
  selectedPartId,
  onSelectPart,
  activeRun,
  progress,
  identitiesUnlocked,
}: BlackettFallbackDiagramProps) {
  const [angleFocus, setAngleFocus] = useState<AngleFocusMode>("triangle");

  const stageInfo = getBlackettStageAtProgress(activeRun, progress);
  const stroke = computeBlackettAdiabaticStroke(progress);
  const clamped = Math.max(0, Math.min(1, progress));

  const u1 = Math.max(0, Math.min(1, (clamped - 0.02) / 0.34));
  const showVertex = clamped >= 0.38;
  const u3 = Math.max(0, Math.min(1, (clamped - 0.48) / 0.28));
  const u4 = Math.max(0, Math.min(1, (clamped - 0.76) / 0.22));
  const uStraight = Math.max(0, Math.min(1, clamped / 0.92));

  const strokeFor = (partId: BlackettPartId, base: string) =>
    selectedPartId === partId ? "#22d3ee" : base;

  const cx = 706;
  const cy = 264;
  const rChamber = 142;
  const vx = 674;
  const vy = 264;
  const incStartX = 568;
  const incEndX = incStartX + (vx - incStartX) * u1;
  const thinEndX = vx + 146 * u3;
  const thinEndY = vy - 89 * u3;
  const thickEndX = vx + 34 * u4;
  const thickEndY = vy + 71 * u4;

  // Closed momentum vector triangle at vertex V(vx, vy): p_p + p_O = p_α
  const pProtonTipX = vx + 75;
  const pProtonTipY = vy - 46;
  const pOxygenTipX = vx + 22;
  const pOxygenTipY = vy + 46;
  const pAlphaSumX = vx + 97;
  const pAlphaSumY = vy;

  return (
    <svg
      viewBox="0 0 980 540"
      role="img"
      aria-label="Sơ đồ nguyên lí 2D Buồng sương Wilson–Blackett: mặt cắt đứng pít-tông và hình chiếu bằng bảo toàn động lượng"
      style={{ width: "100%", height: "auto", display: "block", background: "#060b16", borderRadius: "8px" }}
    >
      <defs>
        <clipPath id="blackett-plan-velvet-clip">
          <circle cx={cx} cy={cy} r={rChamber - 4} />
        </clipPath>
        <marker id="arrow-cyan" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
          <path d="M0,1 L9,5 L0,9 Z" fill="#38bdf8" />
        </marker>
        <marker id="arrow-gold" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
          <path d="M0,1 L9,5 L0,9 Z" fill="#fde047" />
        </marker>
        <marker id="arrow-rose" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
          <path d="M0,1 L9,5 L0,9 Z" fill="#fb7185" />
        </marker>
      </defs>

      <rect x={14} y={10} width={952} height={30} rx={6} fill="#0f172a" stroke="#1e293b" />
      <text x={26} y={29} fill="#7dd3fc" fontSize="11.5" fontWeight="800">
        BUỒNG SƯƠNG GIÃN NỞ WILSON – BLACKETT (1925) · ⁴₂He + ¹⁴₇N → ¹⁷₈O + ¹₁H
      </text>
      <text x={954} y={29} textAnchor="end" fill="#fde68a" fontSize="11" fontFamily="monospace" fontWeight="700">
        V₂/V₁={stroke.expansionRatio.toFixed(2)} · T₂={stroke.gasTempK.toFixed(1)} K · S={stroke.supersaturation.toFixed(2)}
      </text>

      <BlackettElevationPane
        cameraMode={cameraMode}
        cutaway={cutaway}
        selectedPartId={selectedPartId}
        onSelectPart={onSelectPart}
        activeRun={activeRun}
        stroke={stroke}
        u1={u1}
        showVertex={showVertex}
        u3={u3}
        u4={u4}
        uStraight={uStraight}
      />

      {/* RIGHT PANEL (b): PLAN VIEW + PROTRACTOR + MOMENTUM VECTOR TRIANGLE */}
      <rect
        x={484}
        y={48}
        width={482}
        height={452}
        rx={10}
        fill="#091120"
        stroke={cameraMode === "window" ? "#38bdf8" : "#1e293b"}
        strokeWidth={1.5}
      />
      <text x={725} y={68} textAnchor="middle" fill="#93c5fd" fontSize="12" fontWeight="800">
        (b) Chiếu bằng đỉnh buồng: Thước đo góc &amp; Bảo toàn động lượng
      </text>

      {[
        { id: "triangle" as const, x: 498, w: 146, label: "Tam giác p⃗_α = p⃗_O + p⃗_p" },
        { id: "theta_p" as const, x: 652, w: 146, label: "Đo góc θ_p = 31,3°" },
        { id: "theta_o" as const, x: 806, w: 146, label: "Đo góc θ_O = 64,4°" },
      ].map((pill) => {
        const active = angleFocus === pill.id;
        return (
          <g
            key={pill.id}
            data-testid={`blackett-2d-mode-${pill.id}`}
            onClick={() => setAngleFocus(pill.id)}
            style={{ cursor: "pointer" }}
          >
            <rect
              x={pill.x}
              y={78}
              width={pill.w}
              height={24}
              rx={12}
              fill={active ? "#0284c7" : "#1e293b"}
              stroke={active ? "#38bdf8" : "#334155"}
              strokeWidth={1.4}
            />
            <text x={pill.x + pill.w / 2} y={94} textAnchor="middle" fill="#f8fafc" fontSize="10" fontWeight="700">
              {pill.label}
            </text>
          </g>
        );
      })}

      <circle
        cx={cx}
        cy={cy}
        r={rChamber + 8}
        fill="#1e293b"
        stroke={strokeFor("observation-window", "#d97706")}
        strokeWidth={3}
        onClick={() => onSelectPart("observation-window")}
        style={{ cursor: "pointer" }}
      />
      <circle cx={cx} cy={cy} r={rChamber} fill="#03060d" />

      <g onClick={() => onSelectPart("alpha-entry-port")} style={{ cursor: "pointer" }}>
        <rect x={500} y={cy - 14} width={56} height={28} rx={4} fill="#9a3412" stroke="#fb7185" strokeWidth={1.5} />
        <text x={528} y={cy + 4} textAnchor="middle" fill="#fffbeb" fontSize="9.5" fontWeight="700">
          α tới
        </text>
      </g>

      <g clipPath="url(#blackett-plan-velvet-clip)">
        {activeRun === "straight" ? (
          [202, 232, 264, 296, 326].map((yLane, idx) => (
            <line
              key={yLane}
              x1={568}
              y1={yLane}
              x2={568 + 266 * uStraight}
              y2={yLane}
              stroke={idx === 2 ? "#e0f2fe" : "#475569"}
              strokeWidth={idx === 2 ? 3.8 : 2}
              strokeDasharray="2 3"
              strokeLinecap="round"
            />
          ))
        ) : (
          <>
            {[156, 372].map((yLane) => (
              <line
                key={yLane}
                x1={568}
                y1={yLane}
                x2={568 + 250 * Math.min(1, clamped / 0.35)}
                y2={yLane}
                stroke="#1e293b"
                strokeWidth={1.5}
              />
            ))}

            {showVertex && (
              <g opacity={0.88}>
                <circle cx={vx} cy={vy} r={58} fill="none" stroke="rgba(148, 163, 184, 0.28)" strokeDasharray="3 3" />
                <line x1={vx} y1={vy} x2={vx + 164} y2={vy} stroke="rgba(148, 163, 184, 0.48)" strokeWidth={1.2} strokeDasharray="4 4" />
                {[-75, -60, -45, -30, -15, 0, 15, 30, 45, 60, 75].map((deg) => {
                  const rad = (deg * Math.PI) / 180;
                  return (
                    <line
                      key={deg}
                      x1={vx + Math.cos(rad) * 54}
                      y1={vy + Math.sin(rad) * 54}
                      x2={vx + Math.cos(rad) * 61}
                      y2={vy + Math.sin(rad) * 61}
                      stroke="#64748b"
                      strokeWidth={1.2}
                    />
                  );
                })}

                {u3 > 0.5 && (
                  <path
                    d={`M ${vx + 46} ${vy} A 46 46 0 0 0 ${(vx + 46 * Math.cos(0.547)).toFixed(1)} ${(vy - 46 * Math.sin(0.547)).toFixed(1)}`}
                    fill={angleFocus === "theta_p" ? "rgba(253, 224, 71, 0.18)" : "none"}
                    stroke="#fde047"
                    strokeWidth={angleFocus === "theta_p" ? 2.8 : 1.8}
                  />
                )}
                {u4 > 0.5 && (
                  <path
                    d={`M ${vx + 36} ${vy} A 36 36 0 0 1 ${(vx + 36 * Math.cos(1.124)).toFixed(1)} ${(vy + 36 * Math.sin(1.124)).toFixed(1)}`}
                    fill={angleFocus === "theta_o" ? "rgba(251, 113, 133, 0.22)" : "none"}
                    stroke="#fb7185"
                    strokeWidth={angleFocus === "theta_o" ? 2.8 : 1.8}
                  />
                )}
              </g>
            )}

            {u1 > 0 && <line x1={incStartX} y1={vy} x2={incEndX} y2={vy} stroke="#38bdf8" strokeWidth={4.4} strokeLinecap="round" />}
            {u3 > 0 && <line x1={vx} y1={vy} x2={thinEndX} y2={thinEndY} stroke="#fde047" strokeWidth={2.2} strokeLinecap="round" />}
            {u4 > 0 && <line x1={vx} y1={vy} x2={thickEndX} y2={thickEndY} stroke="#fb7185" strokeWidth={6.2} strokeLinecap="round" />}

            {u4 >= 0.85 && (
              <g opacity={angleFocus === "triangle" ? 1 : 0.72}>
                <line x1={pProtonTipX} y1={pProtonTipY} x2={pAlphaSumX} y2={pAlphaSumY} stroke="#fb7185" strokeWidth={1.8} strokeDasharray="4 3" markerEnd="url(#arrow-rose)" />
                <line x1={pOxygenTipX} y1={pOxygenTipY} x2={pAlphaSumX} y2={pAlphaSumY} stroke="#fde047" strokeWidth={1.4} strokeDasharray="3 3" />
                <line x1={vx} y1={vy} x2={pProtonTipX} y2={pProtonTipY} stroke="#fde047" strokeWidth={2.6} markerEnd="url(#arrow-gold)" />
                <line x1={vx} y1={vy} x2={pOxygenTipX} y2={pOxygenTipY} stroke="#fb7185" strokeWidth={2.6} markerEnd="url(#arrow-rose)" />
                <line x1={vx} y1={vy} x2={pAlphaSumX} y2={pAlphaSumY} stroke="#38bdf8" strokeWidth={2.8} markerEnd="url(#arrow-cyan)" />
              </g>
            )}

            {showVertex && <circle cx={vx} cy={vy} r={5.5} fill="#facc15" stroke="#ffffff" strokeWidth={1.4} />}
          </>
        )}
      </g>

      {activeRun === "y_fork" && (
        <>
          {stageInfo.visibleLabels.show1 && (
            <text x={614} y={250} textAnchor="middle" fill="#7dd3fc" fontSize="10.5" fontWeight="700">(1) Vệt α</text>
          )}
          {stageInfo.visibleLabels.show2 && (
            <text x={658} y={285} textAnchor="end" fill="#facc15" fontSize="10.5" fontWeight="700">(2) Đỉnh</text>
          )}
          {stageInfo.visibleLabels.show3 && (
            <>
              <text x={788} y={160} textAnchor="middle" fill="#fde047" fontSize="10.5" fontWeight="700">
                {identitiesUnlocked ? "(3) Proton ¹₁H" : "(3) Nhánh mảnh dài"}
              </text>
              <text x={718} y={214} textAnchor="end" fill="#fef08a" fontSize="10.5" fontWeight="800">p⃗_p</text>
              <text x={734} y={240} fill="#fde047" fontSize="10" fontWeight="700">θ_p = 31,3°</text>
            </>
          )}
          {stageInfo.visibleLabels.show4 && (
            <>
              <text x={778} y={268} fill="#38bdf8" fontSize="10.5" fontWeight="800">p⃗_α = p⃗_O + p⃗_p</text>
              <text x={720} y={298} fill="#fda4af" fontSize="10" fontWeight="700">θ_O = 64,4°</text>
              <text x={682} y={316} textAnchor="end" fill="#fb7185" fontSize="10.5" fontWeight="800">p⃗_O</text>
              <text x={716} y={356} fill="#fda4af" fontSize="10.5" fontWeight="700">
                {identitiesUnlocked ? "(4) Hạt nhân ¹⁷₈O" : "(4) Nhánh đậm ngắn"}
              </text>
            </>
          )}
        </>
      )}

      <rect x={498} y={422} width={454} height={66} rx={7} fill="#0f172a" stroke="#1e293b" />
      <text x={512} y={444} fill="#67e8f9" fontSize="10.5" fontWeight="700">
        {angleFocus === "theta_p"
          ? "Thước đo góc nhánh (3): θ_p = 31,3° · Hạt nhẹ (A=1) phóng xa, lệch góc nhọn so với tia α tới."
          : angleFocus === "theta_o"
            ? "Thước đo góc nhánh (4): θ_O = 64,4° · Hạt nhân nặng (A=17) giật lùi góc lớn, ion hóa dày đặc."
            : "Tam giác vectơ động lượng tại đỉnh (2): p⃗_α = p⃗_O + p⃗_p (3 vệt đồng phẳng, không có hạt thứ ba)."}
      </text>
      <text x={512} y={466} fill="#cbd5e1" fontSize="10" fontFamily="monospace">
        Chiếu vuông góc: p_p·sin(31,3°) = p_O·sin(64,4°) | Dọc tia tới: p_p·cos θ_p + p_O·cos θ_O = p_α
      </text>

      <text x={490} y={524} textAnchor="middle" fill="#94a3b8" fontSize="11" fontWeight="600">
        {stageInfo.stepBadge} · Đồng bộ trực tiếp giữa Mô hình 3D và Sơ đồ Nguyên lí 2D
      </text>
    </svg>
  );
}
