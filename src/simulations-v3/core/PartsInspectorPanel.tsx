"use client";

import type { ApparatusComponent } from "./types";

const CATEGORY_DEFAULT_MATERIALS: Record<ApparatusComponent["category"], string> = {
  source: "Vỏ chì nguyên chất đúc dày 35 mm bọc ống thép không gỉ SUS304L",
  collimator: "Hợp kim chì–antimon khoan lỗ tâm chuẩn trực chính xác ±0,05 mm",
  target: "Lá mẫu tinh khiết cao gắn trên giá kẹp đồng thau cách điện chân không",
  detector: "Tinh thể nhấp nháy / bán dẫn độ nhạy cao ghép kín quang học và đầu nối BNC",
  structure: "Thép không gỉ chân không cao mặt bích ConFlat siết bu-lông lục giác & gioăng đồng",
  measurement: "Khối điện tử tiền khuếch đại nhạy điện tích, bộ biến đổi ADC & màn hiển thị số",
  control: "Cơ cấu trục vít me – tay quay khía nhám đồng thau & công tắc chuyển mạch chuẩn phòng thí nghiệm",
};

const CATEGORY_DEFAULT_COUNTERFACTUAL: Record<ApparatusComponent["category"], string> = {
  source: "Không có chùm hạt/bức xạ sơ cấp đi vào vùng khảo sát; máy đo chỉ còn ghi nhận phông bức xạ tự nhiên.",
  collimator: "Chùm hạt phát tán rộng theo mọi hướng 4π sr, làm nhòe hoàn toàn góc lệch và vị trí vạch đo trên đầu dò.",
  target: "Chùm hạt truyền thẳng không xảy ra tương tác tán xạ hay phản ứng hạt nhân cần khảo sát.",
  detector: "Tương tác vật lí vẫn diễn ra nhưng không chuyển đổi được thành xung điện để đếm hoặc phân tích phổ.",
  structure: "Không khí lọt vào làm hạt α / ion mất sạch động năng chỉ sau vài cm va chạm phân tử khí.",
  measurement: "Tín hiệu xung điện microvolt từ đầu dò bị chìm trong nhiễu nhiệt, không đọc được số đếm hay phổ năng lượng.",
  control: "Không thể thay đổi có kiểm soát biến độc lập (B, E, bề dày tấm chắn, độ ngập thanh điều khiển) để kiểm chứng quy luật.",
};

export function PartsInspectorPanel({
  apparatusId,
  components,
  selectedPartId,
  onSelectPart,
  show3DPins,
  onToggleShow3DPins,
  showPinToggle = true,
}: {
  readonly apparatusId: string;
  readonly components: readonly ApparatusComponent[];
  readonly selectedPartId: string | null;
  readonly onSelectPart: (partId: string | null) => void;
  readonly show3DPins: boolean;
  readonly onToggleShow3DPins: (show: boolean) => void;
  readonly showPinToggle?: boolean;
}) {
  const selected = components.find((c) => c.id === selectedPartId) ?? null;

  return (
    <div
      data-testid={`v3-inspector-panel-${apparatusId}`}
      style={{
        padding: "12px 14px",
        background: "#0f172a",
        borderTop: "1px solid #1e293b",
        display: "grid",
        gap: "10px",
      }}
    >
      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          alignItems: "center",
          justifyContent: "space-between",
          gap: "8px",
        }}
      >
        <span style={{ fontSize: "12px", fontWeight: 700, color: "#cbd5e1" }}>
          Hồ sơ cấu tạo linh kiện (nhấp trực tiếp trên mô hình 3D, ghim ký hiệu, hoặc chọn bên dưới để thu phóng cận cảnh):
        </span>

        {showPinToggle && (
          <label
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "6px",
              fontSize: "12px",
              fontWeight: 600,
              color: "#93c5fd",
              cursor: "pointer",
            }}
          >
            <input
              type="checkbox"
              data-testid={`v3-pins-toggle-${apparatusId}`}
              checked={show3DPins}
              onChange={(e) => onToggleShow3DPins(e.target.checked)}
            />
            Hiện nhãn ký hiệu trên 3D
          </label>
        )}
      </div>

      <div style={{ display: "flex", flexWrap: "wrap", gap: "6px" }}>
        {components.map((comp, idx) => {
          const isSel = comp.id === selectedPartId;
          const badge = comp.pinCode ?? String(idx + 1);
          const accent = comp.pinAccent ?? "#38bdf8";
          return (
            <button
              key={comp.id}
              type="button"
              data-testid={`v3-part-${apparatusId}-${comp.id}`}
              aria-pressed={isSel}
              onClick={() => onSelectPart(isSel ? null : comp.id)}
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "6px",
                padding: "5px 10px",
                borderRadius: "999px",
                fontSize: "12px",
                fontWeight: isSel ? 700 : 500,
                cursor: "pointer",
                border: isSel ? `1.5px solid ${accent}` : "1px solid #334155",
                background: isSel ? "rgba(3, 105, 161, 0.38)" : "#1e293b",
                color: isSel ? "#f8fafc" : "#cbd5e1",
              }}
            >
              <span
                style={{
                  display: "inline-block",
                  padding: "0 5px",
                  borderRadius: "999px",
                  fontSize: "10.5px",
                  fontWeight: 800,
                  background: "rgba(15, 23, 42, 0.75)",
                  color: accent,
                }}
              >
                {badge}
              </span>
              <span>{comp.nameVi}</span>
            </button>
          );
        })}
      </div>

      {selected && (
        <div
          role="region"
          aria-label="Hồ sơ kỹ thuật chi tiết bộ phận"
          data-testid={`v3-inspector-card-${apparatusId}`}
          style={{
            padding: "12px 14px",
            borderRadius: "10px",
            background: "rgba(8, 25, 48, 0.92)",
            border: `1.5px solid ${selected.pinAccent ?? "#38bdf8"}`,
            display: "grid",
            gap: "8px",
          }}
        >
          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              justifyContent: "space-between",
              alignItems: "center",
              gap: "8px",
            }}
          >
            <div>
              <span style={{ fontSize: "14px", fontWeight: 800, color: "#38bdf8" }}>
                {selected.pinCode ? `[${selected.pinCode}] ` : ""}
                {selected.nameVi}
              </span>{" "}
              <span style={{ fontSize: "12px", color: "#94a3b8", fontStyle: "italic" }}>
                ({selected.nameEn})
              </span>
            </div>
            <button
              type="button"
              data-testid={`v3-inspector-close-${apparatusId}`}
              onClick={() => onSelectPart(null)}
              style={{
                padding: "4px 10px",
                borderRadius: "6px",
                border: "1px solid #475569",
                background: "#1e293b",
                color: "#f8fafc",
                fontSize: "11.5px",
                fontWeight: 600,
                cursor: "pointer",
              }}
            >
              ✕ Thu phóng về toàn cảnh
            </button>
          </div>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
              gap: "8px",
              fontSize: "12.5px",
              lineHeight: 1.5,
            }}
          >
            <div
              style={{
                padding: "8px 10px",
                borderRadius: "7px",
                background: "rgba(15, 23, 42, 0.72)",
                border: "1px solid #1e293b",
              }}
            >
              <div style={{ fontSize: "11px", fontWeight: 700, color: "#fbbf24", marginBottom: "2px" }}>
                CẤU TẠO &amp; VẬT LIỆU THỰC TẾ
              </div>
              <div style={{ color: "#e2e8f0" }}>
                {selected.materialVi ?? CATEGORY_DEFAULT_MATERIALS[selected.category]}
              </div>
            </div>

            <div
              style={{
                padding: "8px 10px",
                borderRadius: "7px",
                background: "rgba(15, 23, 42, 0.72)",
                border: "1px solid #1e293b",
              }}
            >
              <div style={{ fontSize: "11px", fontWeight: 700, color: "#38bdf8", marginBottom: "2px" }}>
                VAI TRÒ VẬT LÍ TRONG PHÉP ĐO
              </div>
              <div style={{ color: "#e2e8f0" }}>{selected.role}</div>
            </div>

            <div
              style={{
                padding: "8px 10px",
                borderRadius: "7px",
                background: "rgba(15, 23, 42, 0.72)",
                border: "1px solid #1e293b",
              }}
            >
              <div style={{ fontSize: "11px", fontWeight: 700, color: "#fb7185", marginBottom: "2px" }}>
                ĐIỀU GÌ XẢY RA NẾU BỎ CHI TIẾT NÀY?
              </div>
              <div style={{ color: "#fecdd3" }}>
                {selected.whatIfRemovedVi ?? CATEGORY_DEFAULT_COUNTERFACTUAL[selected.category]}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
