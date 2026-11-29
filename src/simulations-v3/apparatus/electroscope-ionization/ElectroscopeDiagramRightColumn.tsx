"use client";

import {
  MAX_LEAF_ANGLE_DEG,
  type ElectroscopeStateData,
} from "../../physics/electroscope-engine";

export interface PhiSamplePoint {
  readonly t: number;
  readonly phi: number;
}

export interface ElectroscopeDiagramRightColumnProps {
  readonly data: ElectroscopeStateData;
  readonly phiHistory?: readonly PhiSamplePoint[];
  readonly selectedPartId: string | null;
  readonly onSelectPart: (partId: string | null) => void;
}

export function ElectroscopeDiagramRightColumn({
  data,
  phiHistory,
  selectedPartId,
  onSelectPart,
}: ElectroscopeDiagramRightColumnProps) {
  const signChar = data.polarity === "negative" ? "−" : "+";
  const gx0 = 678;
  const gy0 = 102;
  const gw = 264;
  const gh = 142;

  const samples: readonly PhiSamplePoint[] =
    phiHistory && phiHistory.length >= 2
      ? phiHistory
      : [
          { t: 0, phi: 42 },
          { t: 6, phi: Math.max(0, 42 - data.diagnostics.dischargeRateDegPerSec * 6) },
          { t: 12, phi: Math.max(0, 42 - data.diagnostics.dischargeRateDegPerSec * 12) },
        ];

  const tMin = samples[0]?.t ?? 0;
  const tSpan = Math.max(10, (samples[samples.length - 1]?.t ?? 10) - tMin);
  const xOfT = (t: number) => gx0 + Math.min(1, Math.max(0, (t - tMin) / tSpan)) * gw;
  const yOfPhi = (p: number) =>
    gy0 + gh - (Math.min(MAX_LEAF_ANGLE_DEG, Math.max(0, p)) / MAX_LEAF_ANGLE_DEG) * gh;

  const livePolyline = samples
    .map((pt) => `${xOfT(pt.t).toFixed(1)},${yOfPhi(pt.phi).toFixed(1)}`)
    .join(" ");
  const lastSample = samples[samples.length - 1] ?? { t: 0, phi: data.leafAngleDeg };
  const watchAngleRad = ((data.stopwatchSec % 60) / 60) * Math.PI * 2;
  const watchStroke = selectedPartId === "digital_stopwatch" ? "#38bdf8" : "#10b981";

  return (
    <g>
      {/* Card 1: Real-Time φ(t) Discharge Graph */}
      <rect x="630" y="56" width="334" height="236" rx="10" fill="#091322" stroke="#1e293b" />
      <text x="644" y="78" fill="#38bdf8" fontSize="11.5" fontWeight="700">
        ĐỒ THỊ GÓC XÒE LÁ VÀNG φ(t) THEO THỜI GIAN
      </text>
      <text x="644" y="93" fill="#94a3b8" fontSize="9.5">
        So sánh tốc độ phóng điện: α (rất nhanh) &gt; β⁻ (vừa) &gt; γ (rất chậm)
      </text>

      <rect x={gx0} y={gy0} width={gw} height={gh} fill="#050b16" stroke="#334155" rx="4" />
      {[0, 15, 30, 45].map((deg) => {
        const py = yOfPhi(deg);
        return (
          <g key={deg}>
            <line x1={gx0} y1={py} x2={gx0 + gw} y2={py} stroke="#1e293b" />
            <text x={gx0 - 6} y={py + 3} textAnchor="end" fill="#94a3b8" fontSize="9" fontFamily="monospace">
              {deg}°
            </text>
          </g>
        );
      })}

      {/* Reference dashed slopes from 42° */}
      <line x1={gx0} y1={yOfPhi(42)} x2={gx0 + gw * 0.48} y2={yOfPhi(2)} stroke="rgba(251,191,36,0.32)" strokeDasharray="4 3" />
      <text x={gx0 + gw * 0.36} y={yOfPhi(11)} fill="rgba(251,191,36,0.75)" fontSize="8.5">
        mẫu α gần
      </text>
      <line x1={gx0} y1={yOfPhi(42)} x2={gx0 + gw} y2={yOfPhi(16)} stroke="rgba(56,189,248,0.28)" strokeDasharray="4 3" />
      <text x={gx0 + gw - 42} y={yOfPhi(21)} fill="rgba(56,189,248,0.72)" fontSize="8.5">
        mẫu β⁻
      </text>
      <line x1={gx0} y1={yOfPhi(42)} x2={gx0 + gw} y2={yOfPhi(39.5)} stroke="rgba(74,222,128,0.28)" strokeDasharray="4 3" />
      <text x={gx0 + gw - 38} y={yOfPhi(41) - 4} fill="rgba(74,222,128,0.72)" fontSize="8.5">
        mẫu γ
      </text>

      <polyline fill="none" stroke="#fde047" strokeWidth="2.4" points={livePolyline} />
      <circle
        cx={xOfT(lastSample.t)}
        cy={yOfPhi(lastSample.phi)}
        r="4.2"
        fill="#fde047"
        stroke="#0f172a"
        strokeWidth="1.5"
      />

      <text x={gx0} y="262" fill="#94a3b8" fontSize="9.5" fontFamily="monospace">
        t₀ = {tMin.toFixed(0)} s
      </text>
      <text x={gx0 + gw} y="262" textAnchor="end" fill="#fde047" fontSize="9.5" fontFamily="monospace" fontWeight="700">
        Hiện tại: φ = {data.leafAngleDeg.toFixed(1)}° (−{data.diagnostics.dischargeRateDegPerSec.toFixed(2)} °/s)
      </text>
      <text x="797" y="280" textAnchor="middle" fill="#cbd5e1" fontSize="9.5">
        Trục hoành: Thời gian khảo sát t (s) · Trục tung: Góc lệch φ (°)
      </text>

      {/* Card 2: Quantitative Ionization Diagnostics */}
      <rect x="630" y="302" width="334" height="118" rx="10" fill="#091322" stroke="#1e293b" />
      <text x="644" y="323" fill="#fbbf24" fontSize="11" fontWeight="700">
        THÔNG SỐ ĐỘNG HỌC ION HÓA &amp; TRUYỀN QUA TẤM CHẮN
      </text>
      <text x="644" y="344" fill="#e2e8f0" fontSize="10.5" fontFamily="monospace">
        • Hệ số truyền qua T_chắn = {(data.diagnostics.transmission * 100).toFixed(1)}%
      </text>
      <text x="644" y="364" fill="#e2e8f0" fontSize="10.5" fontFamily="monospace">
        • Tốc độ sinh ion: {data.diagnostics.ionPairRatePerSec.toExponential(2)} cặp/s
      </text>
      <text x="644" y="384" fill="#7dd3fc" fontSize="10.5" fontFamily="monospace">
        • Dòng ion trung hòa: I_ion = {data.diagnostics.ionizationCurrentPa.toFixed(1)} pA
      </text>
      <text x="644" y="404" fill="#86efac" fontSize="10.5" fontFamily="monospace">
        • Điện tích còn lại: Q(t) = {signChar}{data.chargeNc.toFixed(2)} nC
      </text>

      {/* Card 3: Clickable Digital-Mechanical Stopwatch */}
      <g style={{ cursor: "pointer" }} onClick={() => onSelectPart("digital_stopwatch")}>
        <rect
          x="630"
          y="430"
          width="334"
          height="96"
          rx="10"
          fill="#052e16"
          stroke={watchStroke}
          strokeWidth="1.8"
        />
        <circle cx="678" cy="478" r="28" fill="#0f172a" stroke="#d4a44c" strokeWidth="2.4" />
        <rect x="673" y="443" width="10" height="6" rx="2" fill="#d4a44c" />
        <line
          x1="678"
          y1="478"
          x2={678 + Math.sin(watchAngleRad) * 21}
          y2={478 - Math.cos(watchAngleRad) * 21}
          stroke="#ef4444"
          strokeWidth="2"
          strokeLinecap="round"
        />
        <circle cx="678" cy="478" r="2.8" fill="#f8fafc" />

        <text x="722" y="456" fill="#86efac" fontSize="10.5" fontWeight="700">
          [T] ĐỒNG HỒ BẤM GIÂY CƠ – SỐ (±0,1 s)
        </text>
        <text x="722" y="486" fill="#4ade80" fontSize="22" fontFamily="monospace" fontWeight="800">
          {data.stopwatchSec.toFixed(1)} s
        </text>
        <text x="722" y="508" fill="#a7f3d0" fontSize="10">
          Rò điện môi tự nhiên khi đóng nguồn: &lt; 0,02 °/s
        </text>
      </g>
    </g>
  );
}
