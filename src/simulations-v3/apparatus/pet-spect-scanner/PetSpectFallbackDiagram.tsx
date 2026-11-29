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
  if (u < 0.22) return "#082f49";
  if (u < 0.58) return "#0284c7";
  if (u < 0.82) return "#f59e0b";
  return "#ef4444";
}

export function PetSpectFallbackDiagram({
  data,
  selectedPartId,
  onSelectPart,
}: PetSpectFallbackDiagramProps) {
  const isoSpec = MEDICAL_ISOTOPE_SPECS[data.isotopeId];
  const maxGridVal = Math.max(1, ...data.reconGrid);

  // Column (a) PET geometry
  const petCx = 171;
  const petCy = 238;
  const petR = 86;
  const petScale = petR / PET_BORE_RADIUS_M;

  return (
    <svg
      viewBox="0 0 980 560"
      style={{
        width: "100%",
        height: "auto",
        display: "block",
        background: "#07111f",
        borderRadius: "8px",
        border: "1px solid #1e293b",
      }}
      role="img"
      aria-label="Sơ đồ so sánh 3 cột Y học hạt nhân: chuẩn trực điện tử trùng phùng 180 độ PET, ống chuẩn trực chì đa lỗ SPECT và xạ trị đích quãng chạy ngắn"
    >
      {/* Top Header & Live Radiotracer Decay Status */}
      <rect x="18" y="12" width="944" height="42" rx="8" fill="#0f172a" stroke="#1e293b" />
      <text x="32" y="37" fill="#f8fafc" fontSize="11.4" fontWeight="800">
        Y HỌC HẠT NHÂN: (a) CHỤP PET 180° · (b) SPECT · (c) XẠ TRỊ ĐÍCH
      </text>
      <text x="948" y="37" textAnchor="end" fill="#7dd3fc" fontSize="10.6" fontWeight="700">
        {isoSpec.tracerNameVi} · T₁/₂ = {isoSpec.halfLifeDisplayVi} · A(t) ={" "}
        {data.remainingActivityMbq.toFixed(1)} MBq
      </text>

      {/* ==================== COLUMN (a): PET 180° ELECTRONIC COINCIDENCE ==================== */}
      <g>
        <rect
          x="18"
          y="64"
          width="306"
          height="410"
          rx="10"
          fill="#0b1526"
          stroke={
            selectedPartId === "lyso-detector-ring" || data.mode === "pet_coincidence"
              ? "#38bdf8"
              : "#1e293b"
          }
          strokeWidth={data.mode === "pet_coincidence" ? "2.4" : "1.5"}
        />
        <text x="171" y="88" textAnchor="middle" fill="#38bdf8" fontSize="11.5" fontWeight="800">
          (a) PET — CHUẨN TRỰC ĐIỆN TỬ 180°
        </text>
        <text x="171" y="106" textAnchor="middle" fill="#cbd5e1" fontSize="10" fontWeight="600">
          ¹⁸F (β⁺ + e⁻ → 2γ × 511 keV) · Không cần ống chì
        </text>

        {/* Gantry Shell & 28 LYSO + SiPM Blocks */}
        <circle
          cx={petCx}
          cy={petCy}
          r={petR + 14}
          fill="#0f172a"
          stroke={selectedPartId === "scanner-gantry" ? "#38bdf8" : "#334155"}
          strokeWidth="2.2"
          onClick={() => onSelectPart("scanner-gantry")}
          style={{ cursor: "pointer" }}
        />

        <g onClick={() => onSelectPart("lyso-detector-ring")} style={{ cursor: "pointer" }}>
          {Array.from({ length: PET_RING_MODULE_COUNT }, (_, idx) => {
            const ang = ((idx + 0.5) / PET_RING_MODULE_COUNT) * Math.PI * 2;
            const mx = petCx + Math.cos(ang) * petR;
            const my = petCy - Math.sin(ang) * petR;
            const active =
              (data.activeModules !== null &&
                (data.activeModules[0] === idx || data.activeModules[1] === idx)) ||
              (data.activeModules === null && (idx === 3 || idx === 17));
            return (
              <rect
                key={idx}
                x={mx - 6}
                y={my - 4}
                width="12"
                height="8"
                rx="1.5"
                transform={`rotate(${(-ang * 180) / Math.PI + 90}, ${mx}, ${my})`}
                fill={active ? "#facc15" : "#0284c7"}
                stroke={active ? "#fef08a" : "#38bdf8"}
                strokeWidth="0.9"
              />
            );
          })}
        </g>

        {/* Phantom Cross-Section & Hypermetabolic Hotspot */}
        <g onClick={() => onSelectPart("anatomical-phantom")} style={{ cursor: "pointer" }}>
          <ellipse
            cx={petCx}
            cy={petCy + 4}
            rx="44"
            ry="31"
            fill="rgba(56, 189, 248, 0.15)"
            stroke="#7dd3fc"
            strokeWidth="1.6"
          />
          <circle
            cx={petCx + 0.068 * petScale}
            cy={petCy - 0.048 * petScale}
            r="8.5"
            fill="#f97316"
            stroke="#fef08a"
            strokeWidth="1.8"
          />
        </g>

        {/* Live or Reference 180° 511 keV Coincidence LORs */}
        {data.recentLors.length > 0 ? (
          data.recentLors.slice(0, 8).map((lor, i) => (
            <line
              key={i}
              x1={petCx + lor.hitA[0] * petScale}
              y1={petCy - lor.hitA[1] * petScale}
              x2={petCx + lor.hitB[0] * petScale}
              y2={petCy - lor.hitB[1] * petScale}
              stroke={i === 0 ? "#fde047" : "#38bdf8"}
              strokeWidth={i === 0 ? 2.2 : 1.1}
              opacity={Math.max(0.28, 0.92 - i * 0.08)}
            />
          ))
        ) : (
          <line
            x1={petCx - 66}
            y1={petCy + 46}
            x2={petCx + 76}
            y2={petCy - 52}
            stroke="#fde047"
            strokeWidth="2.2"
          />
        )}
        <text x={petCx + 42} y={petCy - 58} fill="#fef08a" fontSize="9.5" fontWeight="700">
          γ₁ (511 keV)
        </text>
        <text x={petCx - 76} y={petCy + 64} fill="#fef08a" fontSize="9.5" fontWeight="700">
          γ₂ (180°)
        </text>

        {/* Coincidence Timing Electronics Box */}
        <g onClick={() => onSelectPart("coincidence-electronics")} style={{ cursor: "pointer" }}>
          <rect
            x="34"
            y="362"
            width="274"
            height="50"
            rx="7"
            fill="#091322"
            stroke={selectedPartId === "coincidence-electronics" ? "#38bdf8" : "#1e293b"}
          />
          <text x="171" y="382" textAnchor="middle" fill="#67e8f9" fontSize="10.5" fontWeight="700">
            Mạch trùng phùng TOF: Cửa sổ Δt &lt; 5,0 ns
          </text>
          <text x="171" y="400" textAnchor="middle" fill="#e2e8f0" fontSize="10">
            Đã thu: {data.coincidenceCount} LOR · Δt_mới = {data.lastDeltaTimeNs.toFixed(2)} ns
          </text>
        </g>

        <text x="171" y="434" textAnchor="middle" fill="#94a3b8" fontSize="10">
          Hai photon 511 keV bay ngược chiều 180° giúp xác định
        </text>
        <text x="171" y="451" textAnchor="middle" fill="#94a3b8" fontSize="10">
          thẳng đường LOR điện tử mà không tốn tấm chắn chì.
        </text>
      </g>

      {/* ==================== COLUMN (b): SPECT PARALLEL-HOLE LEAD COLLIMATOR ==================== */}
      <g>
        <rect
          x="337"
          y="64"
          width="306"
          height="410"
          rx="10"
          fill="#0b1526"
          stroke={
            selectedPartId === "spect-gamma-head" || data.mode === "spect_collimator"
              ? "#facc15"
              : "#1e293b"
          }
          strokeWidth={data.mode === "spect_collimator" ? "2.4" : "1.5"}
        />
        <text x="490" y="88" textAnchor="middle" fill="#facc15" fontSize="11.5" fontWeight="800">
          (b) SPECT — ỐNG CHUẨN TRỰC CHÌ CƠ HỌC
        </text>
        <text x="490" y="106" textAnchor="middle" fill="#cbd5e1" fontSize="10" fontWeight="600">
          ⁹⁹ᵐTc phát 1 tia γ đơn 140 keV (T₁/₂ = 6,0 giờ)
        </text>

        {/* NaI(Tl) Gamma Camera + Honeycomb Parallel-Hole Lead Collimator */}
        <g onClick={() => onSelectPart("spect-gamma-head")} style={{ cursor: "pointer" }}>
          <rect
            x="382"
            y="128"
            width="216"
            height="28"
            rx="5"
            fill="#1e293b"
            stroke="#94a3b8"
            strokeWidth="1.8"
          />
          <text x="490" y="146" textAnchor="middle" fill="#e2e8f0" fontSize="10" fontWeight="700">
            Tinh thể nhấp nháy NaI(Tl) + Dàn PMT
          </text>

          {/* Lead Collimator Plate with Parallel Septa */}
          <rect
            x="386"
            y="158"
            width="208"
            height="36"
            rx="3"
            fill="#0f172a"
            stroke="#facc15"
            strokeWidth="1.5"
          />
          {[404, 426, 448, 470, 492, 514, 536, 558, 580].map((sx) => (
            <rect key={sx} x={sx - 3} y="159" width="6" height="34" fill="#64748b" />
          ))}
          <text x="490" y="210" textAnchor="middle" fill="#fde047" fontSize="9.5" fontWeight="700">
            Vách ngăn chì (Pb) tổ ong đa lỗ song song
          </text>
        </g>

        {/* Organ Phantom & Accepted vs Rejected 140 keV Gamma Rays */}
        <ellipse
          cx="490"
          cy="312"
          rx="62"
          ry="34"
          fill="rgba(56, 189, 248, 0.14)"
          stroke="#7dd3fc"
          strokeWidth="1.6"
        />
        <ellipse cx="498" cy="308" rx="22" ry="13" fill="#f97316" stroke="#fde047" strokeWidth="1.5" />

        {/* Perpendicular Accepted Rays (Green) */}
        {[459, 481, 503].map((rx) => (
          <line
            key={rx}
            x1={rx}
            y1="298"
            x2={rx}
            y2="156"
            stroke="#4ade80"
            strokeWidth="2"
          />
        ))}
        {/* Oblique Rejected Rays Absorbed by Lead Septa (Orange Dashed) */}
        <line x1="494" y1="298" x2="426" y2="184" stroke="#f97316" strokeWidth="1.8" strokeDasharray="4 3" />
        <line x1="506" y1="298" x2="558" y2="184" stroke="#f97316" strokeWidth="1.8" strokeDasharray="4 3" />
        <circle cx="426" cy="184" r="4" fill="#ef4444" />
        <circle cx="558" cy="184" r="4" fill="#ef4444" />

        <text x="352" y="256" fill="#4ade80" fontSize="9.5" fontWeight="700">
          Tia ⊥ đi lọt
        </text>
        <text x="628" y="256" textAnchor="end" fill="#fdba74" fontSize="9.5" fontWeight="700">
          Tia xiên bị Pb chặn
        </text>

        <rect x="353" y="362" width="274" height="50" rx="7" fill="#091322" stroke="#1e293b" />
        <text x="490" y="382" textAnchor="middle" fill="#fde047" fontSize="10.5" fontWeight="700">
          Đầu SPECT quay {data.gantryAngleDeg.toFixed(0)}° (Góc nhận ±4,5°)
        </text>
        <text x="490" y="400" textAnchor="middle" fill="#e2e8f0" fontSize="10">
          Qua chuẩn trực: {data.spectAcceptedCount} · Bị chì hấp thụ: {data.spectRejectedObliqueCount}
        </text>

        <text x="490" y="434" textAnchor="middle" fill="#94a3b8" fontSize="10">
          Vì chỉ có 1 tia γ đơn 140 keV, phải dùng ống chì song song
        </text>
        <text x="490" y="451" textAnchor="middle" fill="#94a3b8" fontSize="10">
          loại bỏ tia xiên và quay đầu thu quanh cơ thể để dựng ảnh.
        </text>
      </g>

      {/* ==================== COLUMN (c): SHORT-RANGE RADIONUCLIDE THERAPY ==================== */}
      <g>
        <rect
          x="656"
          y="64"
          width="306"
          height="410"
          rx="10"
          fill="#0b1526"
          stroke={data.mode === "targeted_therapy" ? "#4ade80" : "#1e293b"}
          strokeWidth={data.mode === "targeted_therapy" ? "2.4" : "1.5"}
        />
        <text x="809" y="88" textAnchor="middle" fill="#4ade80" fontSize="11.5" fontWeight="800">
          (c) XẠ TRỊ ĐÍCH — HỦY CHỌN LỌC MÔ BỆNH
        </text>
        <text x="809" y="106" textAnchor="middle" fill="#cbd5e1" fontSize="10" fontWeight="600">
          ¹³¹I (β⁻: ~1,5 mm) · ²²³Ra (α: &lt; 0,1 mm, vài tế bào)
        </text>

        {/* Healthy Tissue Spared vs Localized Tumor Destruction */}
        <g onClick={() => onSelectPart("anatomical-phantom")} style={{ cursor: "pointer" }}>
          <circle
            cx="809"
            cy="242"
            r="86"
            fill="rgba(34, 197, 94, 0.1)"
            stroke="#22c55e"
            strokeWidth="1.8"
          />
          <text x="809" y="142" textAnchor="middle" fill="#86efac" fontSize="10" fontWeight="700">
            Mô lành lân cận (Được bảo vệ an toàn)
          </text>

          {/* Beta- (~1.5 mm) vs Alpha (< 0.1 mm) Range Rings */}
          <circle
            cx="809"
            cy="242"
            r="52"
            fill="none"
            stroke="#38bdf8"
            strokeWidth="1.6"
            strokeDasharray="4 3"
          />
          <circle
            cx="809"
            cy="242"
            r="38"
            fill="rgba(234, 88, 12, 0.35)"
            stroke="#facc15"
            strokeWidth="2"
          />
          {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => {
            const rad = (deg * Math.PI) / 180;
            const rTrack = data.isotopeId === "Ra223" ? 39 : 50;
            return (
              <line
                key={deg}
                x1={809 + Math.cos(rad) * 14}
                y1={242 + Math.sin(rad) * 14}
                x2={809 + Math.cos(rad) * rTrack}
                y2={242 + Math.sin(rad) * rTrack}
                stroke={data.isotopeId === "Ra223" ? "#fde047" : "#38bdf8"}
                strokeWidth="2.2"
              />
            );
          })}
          <text x="809" y="240" textAnchor="middle" fill="#ffffff" fontSize="10.5" fontWeight="800">
            Khối u đích
          </text>
          <text x="809" y="254" textAnchor="middle" fill="#fef08a" fontSize="9.5" fontWeight="700">
            Đứt gãy ADN
          </text>
          <text x="809" y="344" textAnchor="middle" fill="#7dd3fc" fontSize="9.5" fontWeight="700">
            Vòng ngoài: β⁻ ¹³¹I (~1,5 mm) · Vòng trong: α ²²³Ra (0,07 mm)
          </text>
        </g>

        <rect x="672" y="362" width="274" height="50" rx="7" fill="#091322" stroke="#1e293b" />
        <text x="809" y="382" textAnchor="middle" fill="#86efac" fontSize="10.5" fontWeight="700">
          Liều khối u: {data.tumorDoseGy.toFixed(2)} Gy · Mô lành: {data.healthyTissueDoseGy.toFixed(3)} Gy
        </text>
        <text x="809" y="400" textAnchor="middle" fill="#e2e8f0" fontSize="10">
          Tỉ số chọn lọc mô đích &gt; 20–80 lần nhờ quãng chạy cực ngắn
        </text>

        <text x="809" y="434" textAnchor="middle" fill="#94a3b8" fontSize="10">
          Dược chất gắn đặc hiệu vào mô bệnh, trút toàn bộ động năng
        </text>
        <text x="809" y="451" textAnchor="middle" fill="#94a3b8" fontSize="10">
          ion hóa cao trong phạm vi milimét mà không xuyên hại mô lành.
        </text>
      </g>

      {/* ==================== BOTTOM WORKSTATION AXIAL RECONSTRUCTION BAR ==================== */}
      <g onClick={() => onSelectPart("radiologist-workstation")} style={{ cursor: "pointer" }}>
        <rect
          x="18"
          y="484"
          width="944"
          height="64"
          rx="10"
          fill="#0f172a"
          stroke={selectedPartId === "radiologist-workstation" ? "#38bdf8" : "#1e293b"}
          strokeWidth="1.8"
        />
        {/* Mini Live 12x12 Axial Slice Preview */}
        <g transform="translate(32, 492)">
          {data.reconGrid.map((val, idx) => {
            const gx = idx % RECON_GRID_DIM;
            const gy = Math.floor(idx / RECON_GRID_DIM);
            return (
              <rect
                key={idx}
                x={gx * 4}
                y={(RECON_GRID_DIM - 1 - gy) * 4}
                width="3.5"
                height="3.5"
                fill={heatColor(val / maxGridVal)}
              />
            );
          })}
        </g>

        <text x="96" y="510" fill="#38bdf8" fontSize="11.5" fontWeight="800">
          TRẠM TÁI TẠO ẢNH Y HỌC HẠT NHÂN (Bàn trượt sợi carbon: {data.couchOffsetMm} mm · SNR ={" "}
          {data.contrastSnr.toFixed(1)})
        </text>
        <text x="96" y="531" fill="#cbd5e1" fontSize="10.5">
          Chẩn đoán (PET/SPECT) dùng tia γ xuyên thoát ra ngoài đầu dò + T₁/₂ ngắn; Xạ trị đích (¹³¹I, ²²³Ra) dùng hạt β⁻/α quãng chạy mm hủy khối u tại chỗ.
        </text>
      </g>
    </svg>
  );
}
