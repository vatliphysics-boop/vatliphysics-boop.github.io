"use client";

import {
  IRRADIATION_PRODUCT_SPECS,
  type CobaltIrradiatorData,
  type IrradiationProductId,
} from "../../physics/cobalt-irradiator-engine";

export interface CobaltIrradiatorFallbackDiagramProps {
  readonly data: CobaltIrradiatorData;
  readonly selectedPartId: string | null;
  readonly onSelectPart: (partId: string | null) => void;
  readonly onSelectProduct?: (productId: IrradiationProductId) => void;
}

const MONORAIL_WAYPOINTS: readonly [number, number][] = [
  [92, 388],
  [188, 382],
  [188, 178],
  [256, 184],
  [380, 184],
  [380, 352],
  [256, 352],
  [438, 184],
  [494, 376],
  [526, 376],
];

function samplePolyline(
  pts: readonly [number, number][],
  phase: number,
): readonly [number, number] {
  const u = Math.max(0, Math.min(0.9999, phase)) * (pts.length - 1);
  const idx = Math.floor(u);
  const f = u - idx;
  const a = pts[idx];
  const b = pts[Math.min(pts.length - 1, idx + 1)];
  return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f];
}

export function CobaltIrradiatorFallbackDiagram({
  data,
  selectedPartId,
  onSelectPart,
  onSelectProduct,
}: CobaltIrradiatorFallbackDiagramProps) {
  const hoistFrac = data.sourceHoistPct / 100;
  const productSpec = IRRADIATION_PRODUCT_SPECS[data.productId];
  const [cartonX, cartonY] = samplePolyline(MONORAIL_WAYPOINTS, data.conveyorPhase);
  const strokeFor = (id: string, fallback: string) =>
    selectedPartId === id ? "#38bdf8" : fallback;
  const progressPct = Math.min(100, Math.round(data.dosimeterRatio * 100));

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
      aria-label="Mặt bằng kiến trúc mê cung bê tông chắn tia gamma Cobalt-60, biểu đồ liều ứng dụng kGy và xác nhận 0 Bq phóng xạ cảm ứng"
    >
      {/* Top Header */}
      <rect x="18" y="12" width="944" height="40" rx="8" fill="#0f172a" stroke="#1e293b" />
      <text x="32" y="36" fill="#f8fafc" fontSize="11.4" fontWeight="800">
        MẶT BẰNG MÊ CUNG BỨC XẠ ⁶⁰Co (BÊ TÔNG 1,8 m) &amp; THANG LIỀU kGy
      </text>
      <text x="948" y="36" textAnchor="end" fill="#7dd3fc" fontSize="10.6" fontWeight="700">
        Nguồn ⁶⁰Co: {data.sourceActivityKci} kCi (1,17 &amp; 1,33 MeV) · Nâng: {data.sourceHoistPct.toFixed(0)}%
      </text>

      {/* ==================== LEFT PANEL: 2D ARCHITECTURAL MAZE PLAN VIEW ==================== */}
      <rect x="18" y="62" width="550" height="484" rx="10" fill="#0b1526" stroke="#1e293b" />
      <text x="293" y="85" textAnchor="middle" fill="#38bdf8" fontSize="11.5" fontWeight="800">
        MẶT BẰNG KIẾN TRÚC MÊ CUNG CHẮN BỨC XẠ (NHÌN TỪ TRÊN XUỐNG)
      </text>
      <text x="293" y="102" textAnchor="middle" fill="#94a3b8" fontSize="10">
        Tia γ suy giảm qua nhiều lần tán xạ vách bê tông — 0 tia truyền thẳng tới cửa Interlock
      </text>

      {/* 1.8 m Biological Concrete Walls & Chicane Baffles */}
      <g onClick={() => onSelectPart("concrete-labyrinth")} style={{ cursor: "pointer" }}>
        {/* Outer perimeter concrete walls */}
        <rect
          x="46"
          y="116"
          width="494"
          height="32"
          fill="#475569"
          stroke={strokeFor("concrete-labyrinth", "#64748b")}
          strokeWidth="1.8"
        />
        <rect x="46" y="148" width="32" height="188" fill="#475569" />
        <rect x="508" y="148" width="32" height="188" fill="#475569" />
        <rect x="142" y="404" width="398" height="32" fill="#475569" />

        {/* Internal Zig-Zag Chicane Maze Baffles */}
        <rect x="136" y="216" width="28" height="188" fill="#64748b" />
        <rect x="210" y="148" width="28" height="184" fill="#64748b" />
        <rect x="396" y="148" width="28" height="184" fill="#64748b" />
        <rect x="454" y="222" width="24" height="182" fill="#64748b" />

        <text x="293" y="136" textAnchor="middle" fill="#f8fafc" fontSize="10" fontWeight="700">
          TƯỜNG BÊ TÔNG SINH HỌC DÀY 1,8 m (ρ = 2,35 g/cm³)
        </text>
      </g>

      {/* Central 6 m Deionized Water Pool & Cherenkov Aura */}
      <g onClick={() => onSelectPart("deionized-pool")} style={{ cursor: "pointer" }}>
        <rect
          x="266"
          y="218"
          width="104"
          height="100"
          rx="6"
          fill="rgba(2, 132, 199, 0.34)"
          stroke={strokeFor("deionized-pool", "#38bdf8")}
          strokeWidth="2"
        />
        <circle cx="318" cy="268" r="38" fill="rgba(56, 189, 248, 0.32)" />
        <text x="318" y="334" textAnchor="middle" fill="#bae6fd" fontSize="9.5" fontWeight="700">
          Bể 6 m Cherenkov
        </text>
      </g>

      {/* Multi-Bounce Gamma Ray Attenuation Across Concrete Maze */}
      <g opacity={hoistFrac > 0.15 ? 0.96 : 0.45}>
        {/* Blocked direct ray into inner concrete baffle */}
        <line x1="318" y1="268" x2="238" y2="268" stroke="#fde047" strokeWidth="2.8" />
        <circle cx="238" cy="268" r="4.5" fill="#ef4444" />

        {/* 3-Bounce Compton Scatter Attenuation Path */}
        <line x1="318" y1="268" x2="232" y2="404" stroke="#fde047" strokeWidth="2.6" />
        <line
          x1="232"
          y1="404"
          x2="164"
          y2="314"
          stroke="#fb923c"
          strokeWidth="1.9"
          strokeDasharray="5 3"
        />
        <line
          x1="164"
          y1="314"
          x2="104"
          y2="278"
          stroke="#38bdf8"
          strokeWidth="1.2"
          strokeDasharray="2 3"
        />
        <circle cx="232" cy="404" r="3.5" fill="#fb923c" />
        <circle cx="164" cy="314" r="3" fill="#38bdf8" />
      </g>

      {/* Double-Encapsulated Co-60 Source Rack & Overhead Hoist */}
      <g onClick={() => onSelectPart("co60-source-rack")} style={{ cursor: "pointer" }}>
        {hoistFrac > 0.2 && (
          <circle
            cx="318"
            cy="268"
            r="68"
            fill="rgba(56, 189, 248, 0.1)"
            stroke="#38bdf8"
            strokeDasharray="4 4"
          />
        )}
        <rect
          x="284"
          y="258"
          width="68"
          height="20"
          rx="4"
          fill="#0f172a"
          stroke={strokeFor("co60-source-rack", "#67e8f9")}
          strokeWidth="2"
        />
        <text x="318" y="272" textAnchor="middle" fill="#fef08a" fontSize="9.5" fontWeight="800">
          ⁶⁰Co ({data.sourceHoistPct.toFixed(0)}%)
        </text>
      </g>

      <g onClick={() => onSelectPart("cable-hoist")} style={{ cursor: "pointer" }}>
        <rect
          x="292"
          y="200"
          width="52"
          height="14"
          rx="3"
          fill="#1e3a8a"
          stroke={strokeFor("cable-hoist", "#f59e0b")}
          strokeWidth="1.5"
        />
        <text x="318" y="210" textAnchor="middle" fill="#fde68a" fontSize="8.5" fontWeight="700">
          Tời cáp
        </text>
      </g>

      {/* Closed-Loop Monorail Track & Moving Carton with Dosimeter Patch */}
      <g onClick={() => onSelectPart("monorail-conveyor")} style={{ cursor: "pointer" }}>
        <polyline
          points={MONORAIL_WAYPOINTS.map(([x, y]) => `${x},${y}`).join(" ")}
          fill="none"
          stroke={strokeFor("monorail-conveyor", "#94a3b8")}
          strokeWidth="2.8"
          strokeDasharray="6 4"
        />
        <rect
          x={cartonX - 16}
          y={cartonY - 12}
          width="32"
          height="24"
          rx="4"
          fill="#b45309"
          stroke="#fde047"
          strokeWidth="1.8"
        />
        <rect
          x={cartonX - 6}
          y={cartonY - 5}
          width="12"
          height="10"
          rx="1.5"
          fill={data.dosimeterHex}
          stroke="#ffffff"
          strokeWidth="0.9"
        />
      </g>

      {/* Hardwired Safety Interlock Door */}
      <g onClick={() => onSelectPart("interlock-door")} style={{ cursor: "pointer" }}>
        <rect
          x={data.interlockClosed ? 50 : 24}
          y="338"
          width="84"
          height="14"
          rx="3"
          fill={data.interlockClosed ? "#eab308" : "#ef4444"}
          stroke={strokeFor("interlock-door", "#fef08a")}
          strokeWidth="1.8"
        />
        <text
          x="92"
          y="456"
          textAnchor="middle"
          fill={data.interlockClosed ? "#4ade80" : "#fca5a5"}
          fontSize="10"
          fontWeight="800"
        >
          {data.interlockClosed ? "Cửa Interlock: ĐÓNG" : "Cửa MỞ: RƠI NGUỒN"}
        </text>
        <text x="92" y="472" textAnchor="middle" fill="#94a3b8" fontSize="9.5">
          0 tia γ truyền thẳng
        </text>
      </g>

      {/* Exit GM Portal Monitor */}
      <g onClick={() => onSelectPart("gm-exit-portal")} style={{ cursor: "pointer" }}>
        <rect
          x="502"
          y="348"
          width="42"
          height="52"
          rx="5"
          fill="rgba(20, 83, 45, 0.35)"
          stroke={strokeFor("gm-exit-portal", "#22c55e")}
          strokeWidth="2.2"
        />
        <text x="523" y="378" textAnchor="middle" fill="#4ade80" fontSize="9.5" fontWeight="800">
          GM
        </text>
        <text x="488" y="456" textAnchor="middle" fill="#86efac" fontSize="10" fontWeight="700">
          Cổng GM: 0 Bq dư
        </text>
        <text x="488" y="472" textAnchor="middle" fill="#94a3b8" fontSize="9.5">
          Ngoài tường: {data.exteriorCorridorDoseUsvH.toFixed(2)} µSv/h
        </text>
      </g>

      {/* Maze Attenuation Legend Bar */}
      <rect x="32" y="488" width="522" height="46" rx="7" fill="#091322" stroke="#1e293b" />
      <text x="46" y="507" fill="#fde047" fontSize="10" fontWeight="700">
        ━ Tia γ sơ cấp (100% I₀)
      </text>
      <text x="206" y="507" fill="#fb923c" fontSize="10" fontWeight="700">
        ╌ Tán xạ bậc 1 (~2% I₀)
      </text>
      <text x="372" y="507" fill="#38bdf8" fontSize="10" fontWeight="700">
        ┈ Tán xạ bậc 2 (&lt;0,05%)
      </text>
      <text x="46" y="525" fill="#cbd5e1" fontSize="10">
        Suất liều mặt bể nước ({data.waterCoverDepthM.toFixed(1)} m H₂O): {data.poolSurfaceDoseUsvH.toFixed(2)} µSv/h · Lô hoàn tất: {data.completedBatches}
      </text>

      {/* ==================== RIGHT PANEL: CUMULATIVE DOSE kGy CHART & 0 Bq VERIFICATION ==================== */}
      <rect x="582" y="62" width="380" height="322" rx="10" fill="#0b1526" stroke="#1e293b" />
      <text x="772" y="85" textAnchor="middle" fill="#fbbf24" fontSize="11.5" fontWeight="800">
        THANG LIỀU TÍCH LŨY (kGy) &amp; ỨNG DỤNG CÔNG NGHIỆP
      </text>

      {/* Live Radiochromic Dosimeter Progress */}
      <rect x="598" y="98" width="348" height="54" rx="8" fill="#091322" stroke="#1e293b" />
      <rect
        x="610"
        y="109"
        width="26"
        height="32"
        rx="4"
        fill={data.dosimeterHex}
        stroke="#ffffff"
        strokeWidth="1.4"
      />
      <text x="648" y="122" fill="#f8fafc" fontSize="10.5" fontWeight="700">
        Nhãn Radiochromic: {data.absorbedDoseKgy.toFixed(2)} / {productSpec.targetDoseKgy} kGy ({progressPct}%)
      </text>
      <rect x="648" y="130" width="284" height="10" rx="5" fill="#1e293b" />
      <rect
        x="648"
        y="130"
        width={Math.max(4, (284 * progressPct) / 100)}
        height="10"
        rx="5"
        fill={data.dosimeterHex}
      />

      {/* Interactive Dose Application Bands */}
      {(
        [
          {
            id: "sprout_seed" as const,
            y: 162,
            badge: "0,05 – 0,15 kGy",
            title: "Ức chế nảy mầm & Tạo giống cây trồng",
            desc: "Khoai tây, hành tỏi bảo quản dài ngày; gây biến dị chọn giống.",
            accent: "#4ade80",
          },
          {
            id: "dragon_fruit" as const,
            y: 232,
            badge: "1 – 7 kGy (KD 0,6 kGy)",
            title: "Thanh trùng thực phẩm & Kiểm dịch trái cây",
            desc: "Triệt sản ruồi đục quả thanh long xuất khẩu, diệt khuẩn Salmonella.",
            accent: "#fb923c",
          },
          {
            id: "surgical_kit" as const,
            y: 302,
            badge: "25 kGy",
            title: "Tiệt trùng y tế xuyên bao bì kín",
            desc: "Phá hủy hoàn toàn ADN vi khuẩn, bào tử trong bộ phẫu thuật, ống tiêm.",
            accent: "#38bdf8",
          },
        ] as const
      ).map((band) => {
        const active = data.productId === band.id;
        return (
          <g
            key={band.id}
            onClick={() => {
              onSelectPart("monorail-conveyor");
              onSelectProduct?.(band.id);
            }}
            style={{ cursor: "pointer" }}
          >
            <rect
              x="598"
              y={band.y}
              width="348"
              height="62"
              rx="8"
              fill={active ? "rgba(2, 132, 199, 0.22)" : "#091322"}
              stroke={active ? band.accent : "#1e293b"}
              strokeWidth={active ? "2.2" : "1.2"}
            />
            <text x="612" y={band.y + 22} fill={band.accent} fontSize="10.5" fontWeight="800">
              [{band.badge}] {band.title}
            </text>
            <text x="612" y={band.y + 42} fill="#cbd5e1" fontSize="9.8">
              {band.desc}
            </text>
          </g>
        );
      })}

      {/* 0 Bq Induced-Activity Verification Card */}
      <g onClick={() => onSelectPart("gm-exit-portal")} style={{ cursor: "pointer" }}>
        <rect
          x="582"
          y="396"
          width="380"
          height="150"
          rx="10"
          fill="#071a14"
          stroke={selectedPartId === "gm-exit-portal" ? "#38bdf8" : "#22c55e"}
          strokeWidth="1.8"
        />
        <text x="600" y="422" fill="#4ade80" fontSize="11.5" fontWeight="800">
          ✓ KIỂM CHỨNG VẬT LÍ: 0 Bq PHÓNG XẠ CẢM ỨNG
        </text>
        <text x="600" y="444" fill="#e2e8f0" fontSize="10">
          • Tia γ của ⁶⁰Co (1,17 &amp; 1,33 MeV) chỉ bẻ gãy liên kết ADN vi sinh.
        </text>
        <text x="600" y="464" fill="#e2e8f0" fontSize="10">
          • E_γ &lt; ngưỡng quang hạt nhân E_th(γ,n) ≥ 2,22 MeV (C,N,O &gt; 10 MeV).
        </text>
        <text x="600" y="484" fill="#86efac" fontSize="10" fontWeight="600">
          • Thực phẩm &amp; dụng cụ y tế tuyệt đối KHÔNG trở thành nguồn phóng xạ!
        </text>

        <rect x="600" y="498" width="344" height="34" rx="6" fill="#052e16" stroke="#16a34a" />
        <text x="772" y="519" textAnchor="middle" fill="#dcfce7" fontSize="10.5" fontWeight="800">
          CỔNG ĐO GM XÁC NHẬN: {data.residualActivityBq} Bq DƯ (Phông tự nhiên:{" "}
          {data.gmPortalBackgroundCps} cps)
        </text>
      </g>
    </svg>
  );
}
