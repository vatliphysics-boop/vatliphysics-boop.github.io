"use client";

import {
  MEDICAL_ISOTOPE_SPECS,
  PET_BORE_RADIUS_M,
  PET_RING_MODULE_COUNT,
  RECON_GRID_DIM,
  type PetSpectData,
} from "../../physics/pet-spect-engine";

export interface PetSpectFallbackDiagramProps {
  readonly data: PetSpectData;
  readonly selectedPartId: string | null;
  readonly onSelectPart: (partId: string | null) => void;
}

function heatColor(norm: number): string {
  const u = Math.max(0, Math.min(1, norm));
  if (u < 0.25) return `rgba(14, 116, 144, ${(0.18 + u * 2.2).toFixed(2)})`;
  if (u < 0.65) return `rgba(56, 189, 248, ${(0.45 + u * 0.55).toFixed(2)})`;
  if (u < 0.85) return "#f59e0b";
  return "#ef4444";
}

export function PetSpectFallbackDiagram({
  data,
  selectedPartId,
  onSelectPart,
}: PetSpectFallbackDiagramProps) {
  const cx = 230;
  const cy = 200;
  const ringR = 148;
  const scalePx = ringR / PET_BORE_RADIUS_M;
  const maxGridVal = Math.max(1, ...data.reconGrid);
  const isoSpec = MEDICAL_ISOTOPE_SPECS[data.isotopeId];

  const camRad = (data.gantryAngleDeg * Math.PI) / 180;
  const camX = cx + Math.cos(camRad) * 112;
  const camY = cy - Math.sin(camRad) * 112;

  return (
    <svg
      viewBox="0 0 840 400"
      style={{
        width: "100%",
        height: "auto",
        display: "block",
        background: "#07111f",
        borderRadius: "8px",
        border: "1px solid #1e293b",
      }}
      role="img"
      aria-label="Sơ đồ kỹ thuật mặt cắt vòng đầu dò PET 28 mô-đun LYSO, chuẩn trực SPECT và lát cắt tái tạo 2D"
    >
      {/* Gantry Outer Ring */}
      <circle
        cx={cx}
        cy={cy}
        r={ringR + 24}
        fill="#0f172a"
        stroke={selectedPartId === "scanner-gantry" ? "#38bdf8" : "#334155"}
        strokeWidth="3"
        onClick={() => onSelectPart("scanner-gantry")}
        style={{ cursor: "pointer" }}
      />

      {/* 28 LYSO Scintillation Modules */}
      <g onClick={() => onSelectPart("lyso-detector-ring")} style={{ cursor: "pointer" }}>
        {Array.from({ length: PET_RING_MODULE_COUNT }, (_, idx) => {
          const ang = ((idx + 0.5) / PET_RING_MODULE_COUNT) * Math.PI * 2;
          const mx = cx + Math.cos(ang) * ringR;
          const my = cy - Math.sin(ang) * ringR;
          const active =
            data.mode === "pet_coincidence" &&
            data.activeModules !== null &&
            (data.activeModules[0] === idx || data.activeModules[1] === idx);
          return (
            <rect
              key={idx}
              x={mx - 8}
              y={my - 5}
              width="16"
              height="10"
              rx="2"
              transform={`rotate(${(-ang * 180) / Math.PI + 90}, ${mx}, ${my})`}
              fill={active ? "#facc15" : "#0284c7"}
              stroke={active ? "#fef08a" : "#38bdf8"}
              strokeWidth="1"
            />
          );
        })}
      </g>

      {/* Patient Couch Cross-Section & Anatomical Phantom */}
      <rect
        x={cx - 64}
        y={cy + 46}
        width="128"
        height="10"
        rx="4"
        fill="#334155"
        stroke={selectedPartId === "patient-couch" ? "#38bdf8" : "#64748b"}
        onClick={() => onSelectPart("patient-couch")}
        style={{ cursor: "pointer" }}
      />
      <g onClick={() => onSelectPart("anatomical-phantom")} style={{ cursor: "pointer" }}>
        <ellipse
          cx={cx}
          cy={cy + 6}
          rx="62"
          ry="44"
          fill="rgba(56, 189, 248, 0.16)"
          stroke={selectedPartId === "anatomical-phantom" ? "#38bdf8" : "#7dd3fc"}
          strokeWidth="2"
        />
        <circle
          cx={cx + 0.068 * scalePx}
          cy={cy - 0.048 * scalePx}
          r={data.mode === "targeted_therapy" ? 14 : 11}
          fill="#f97316"
          stroke="#fde047"
          strokeWidth="2"
        />
      </g>

      {/* Mode-Specific Radiation Tracks */}
      {data.mode === "pet_coincidence" &&
        data.recentLors.map((lor, i) => (
          <line
            key={i}
            x1={cx + lor.hitA[0] * scalePx}
            y1={cy - lor.hitA[1] * scalePx}
            x2={cx + lor.hitB[0] * scalePx}
            y2={cy - lor.hitB[1] * scalePx}
            stroke={i === 0 ? "#fde047" : "#38bdf8"}
            strokeWidth={i === 0 ? 2.2 : 1.1}
            opacity={Math.max(0.22, 0.9 - i * 0.055)}
          />
        ))}

      {data.mode === "spect_collimator" && (
        <g onClick={() => onSelectPart("spect-gamma-head")} style={{ cursor: "pointer" }}>
          {data.recentSpectRays.map((ray, i) => (
            <line
              key={i}
              x1={cx + ray.originXY[0] * scalePx}
              y1={cy - ray.originXY[1] * scalePx}
              x2={cx + ray.endXY[0] * scalePx}
              y2={cy - ray.endXY[1] * scalePx}
              stroke={ray.accepted ? "#4ade80" : "#f97316"}
              strokeWidth="1.5"
              strokeDasharray={ray.accepted ? undefined : "3 2"}
            />
          ))}
          <g transform={`translate(${camX}, ${camY}) rotate(${-data.gantryAngleDeg + 90})`}>
            <rect x="-42" y="-18" width="84" height="14" rx="3" fill="#cbd5e1" />
            <rect x="-40" y="-4" width="80" height="9" fill="#475569" stroke="#facc15" strokeWidth="1" />
          </g>
        </g>
      )}

      {data.mode === "targeted_therapy" && (
        <circle
          cx={cx + 0.068 * scalePx}
          cy={cy - 0.048 * scalePx}
          r={data.isotopeId === "Ra223" ? 17 : 24}
          fill="none"
          stroke="#4ade80"
          strokeWidth="2"
          strokeDasharray="4 2"
        />
      )}

      <text x={cx} y="384" textAnchor="middle" fill="#cbd5e1" fontSize="11.5" fontWeight="700">
        Khoang Gantry 84 cm · Bàn trượt: {data.couchOffsetMm} mm · {isoSpec.symbolVi} (T₁/₂ = {isoSpec.halfLifeDisplayVi})
      </text>

      {/* Right Panel: Live 2D Clinical Reconstruction Heatmap */}
      <g
        transform="translate(476, 36)"
        onClick={() => onSelectPart("radiologist-workstation")}
        style={{ cursor: "pointer" }}
      >
        <rect
          x="0"
          y="0"
          width="332"
          height="328"
          rx="10"
          fill="#0b1526"
          stroke={selectedPartId === "radiologist-workstation" ? "#38bdf8" : "#1e293b"}
          strokeWidth="2"
        />
        <text x="166" y="26" textAnchor="middle" fill="#38bdf8" fontSize="12.5" fontWeight="700">
          TRẠM TÁI TẠO LÁT CẮT Y HỌC HẠT NHÂN 2D
        </text>

        {data.reconGrid.map((val, idx) => {
          const gx = idx % RECON_GRID_DIM;
          const gy = Math.floor(idx / RECON_GRID_DIM);
          const cellPx = 18;
          return (
            <rect
              key={idx}
              x={58 + gx * cellPx}
              y={44 + (RECON_GRID_DIM - 1 - gy) * cellPx}
              width={cellPx - 1}
              height={cellPx - 1}
              fill={heatColor(val / maxGridVal)}
            />
          );
        })}

        <text x="166" y="284" textAnchor="middle" fill="#e2e8f0" fontSize="11" fontWeight="600">
          {data.mode === "pet_coincidence" &&
            `Sự kiện trùng phùng 180°: ${data.coincidenceCount} LOR (Δt = ${data.lastDeltaTimeNs.toFixed(2)} ns)`}
          {data.mode === "spect_collimator" &&
            `Chuẩn trực nhận: ${data.spectAcceptedCount} · Chì chặn tia xiên: ${data.spectRejectedObliqueCount}`}
          {data.mode === "targeted_therapy" &&
            `Liều khối u: ${data.tumorDoseGy.toFixed(1)} Gy · Mô lành lân cận: ${data.healthyTissueDoseGy.toFixed(2)} Gy`}
        </text>
        <text x="166" y="306" textAnchor="middle" fill="#86efac" fontSize="10.5">
          Hoạt độ còn lại A(t) = {data.remainingActivityMbq.toFixed(1)} MBq · Tỉ số SNR = {data.contrastSnr.toFixed(1)}
        </text>
      </g>
    </svg>
  );
}
