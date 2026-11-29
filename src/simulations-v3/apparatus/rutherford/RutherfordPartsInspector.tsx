"use client";

import type { ApparatusComponent } from "../../core/types";
import { RUTHERFORD_GOLD_FOIL_THICKNESS_M } from "../../physics/rutherford-engine";
import { CORE_SGK_21_2_PARTS } from "./parts";

export function RutherfordPartsInspector({
  activeCorePartId,
  selectedComponent,
  show3DPins,
  onToggleShow3DPins,
  onSelectPart,
}: {
  readonly activeCorePartId: string | null;
  readonly selectedComponent: ApparatusComponent | null;
  readonly show3DPins: boolean;
  readonly onToggleShow3DPins: (checked: boolean) => void;
  readonly onSelectPart: (partId: string | null) => void;
}) {
  return (
    <section
      aria-label="Nhận diện 4 bộ phận R, D, S, M theo Hình 21.2 SGK"
      style={{
        padding: "14px",
        background: "var(--bg-surface-elevated, #f8fafc)",
        border: "1px solid var(--border-light, #cbd5e1)",
        borderRadius: "10px",
      }}
    >
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: "8px",
          marginBottom: "8px",
        }}
      >
        <div style={{ fontSize: "14px", fontWeight: 700, color: "var(--text-primary, #0f172a)" }}>
          Cấu tạo bộ thí nghiệm Hình 21.2 (R – D – S – M) · Chạm từng bộ phận hoặc nhấp trên mô hình 3D để đọc công dụng:
        </div>
        <label
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: "6px",
            fontSize: "12px",
            color: "#334155",
            cursor: "pointer",
          }}
        >
          <input
            type="checkbox"
            checked={show3DPins}
            onChange={(e) => onToggleShow3DPins(e.target.checked)}
          />
          Hiện nhãn R–D–S–M &amp; (1), (2) trên 3D
        </label>
      </div>

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(152px, 1fr))",
          gap: "8px",
        }}
      >
        {CORE_SGK_21_2_PARTS.map((item) => {
          const isSelected = activeCorePartId === item.partId;
          return (
            <button
              key={item.partId}
              type="button"
              aria-pressed={isSelected}
              data-core-part-btn={item.partId}
              onClick={() => onSelectPart(isSelected ? null : item.partId)}
              style={{
                minHeight: "46px",
                padding: "8px 10px",
                borderRadius: "8px",
                border: isSelected
                  ? "2px solid #0f62fe"
                  : item.isPrimaryRDSM
                    ? "1.5px solid #64748b"
                    : "1px solid #cbd5e1",
                background: isSelected ? "#edf5ff" : item.isPrimaryRDSM ? "#ffffff" : "#f8fafc",
                color: isSelected ? "#002d9c" : "#0f172a",
                fontSize: "13px",
                fontWeight: 700,
                cursor: "pointer",
                textAlign: "left",
              }}
            >
              <span>{item.buttonLabel}</span>
              <span
                style={{
                  display: "block",
                  fontSize: "11px",
                  fontWeight: 500,
                  color: isSelected ? "#0f62fe" : "#475569",
                  marginTop: "2px",
                }}
              >
                {item.questionCue}
              </span>
            </button>
          );
        })}
      </div>

      {selectedComponent ? (
        <div
          role="status"
          data-selected-part-card={selectedComponent.id}
          style={{
            marginTop: "10px",
            padding: "12px 14px",
            background: "#eff6ff",
            border: "1.5px solid #3b82f6",
            borderRadius: "8px",
            fontSize: "13.5px",
            lineHeight: 1.55,
            color: "#0f172a",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "flex-start",
            gap: "12px",
          }}
        >
          <div>
            <strong style={{ color: "#1d4ed8", fontSize: "14px" }}>
              Đang chọn: {selectedComponent.nameVi}
            </strong>{" "}
            <span style={{ fontSize: "12px", color: "#475569", fontStyle: "italic" }}>
              ({selectedComponent.nameEn})
            </span>
            <div style={{ marginTop: "4px" }}>{selectedComponent.role}</div>
            {selectedComponent.materialVi && (
              <div style={{ marginTop: "6px", fontSize: "12.5px", color: "#1e40af" }}>
                <strong>Vật liệu &amp; chế tạo:</strong> {selectedComponent.materialVi}
              </div>
            )}
            {selectedComponent.whatIfRemovedVi && (
              <div style={{ marginTop: "4px", fontSize: "12.5px", color: "#9a3412" }}>
                <strong>Nếu tháo bỏ / hỏng:</strong> {selectedComponent.whatIfRemovedVi}
              </div>
            )}
          </div>
          <button
            type="button"
            onClick={() => onSelectPart(null)}
            style={{
              padding: "5px 10px",
              fontSize: "12px",
              borderRadius: "6px",
              border: "1px solid #93c5fd",
              background: "#ffffff",
              color: "#1e3a8a",
              cursor: "pointer",
              flexShrink: 0,
              minHeight: "32px",
            }}
          >
            Bỏ chọn
          </button>
        </div>
      ) : (
        <div
          style={{
            marginTop: "10px",
            padding: "9px 12px",
            background: "#ffffff",
            border: "1px solid #e2e8f0",
            borderRadius: "8px",
            fontSize: "12.5px",
            lineHeight: 1.55,
            color: "#334155",
          }}
        >
          <strong>4 bộ phận chính (Hình 21.2 SGK tr. 91):</strong>{" "}
          <strong>R</strong> (nguồn phát chùm hạt α mang điện dương) →{" "}
          <strong>D</strong> (lá vàng mỏng Au ~{(RUTHERFORD_GOLD_FOIL_THICKNESS_M * 1e7).toFixed(0)}·10⁻⁷ m trong hộp chân không <strong>G</strong> trên chân đế <strong>P</strong>) →{" "}
          <strong>S</strong> (màn phủ chất huỳnh quang ZnS phát đốm sáng lóe) →{" "}
          <strong>M</strong> (kính hiển vi xoay từ vị trí <strong>(1)</strong> đến vị trí <strong>(2)</strong>).
        </div>
      )}
    </section>
  );
}
