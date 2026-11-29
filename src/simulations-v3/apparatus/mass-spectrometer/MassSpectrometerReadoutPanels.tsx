"use client";

import {
  buildSgkTable211Rows,
  type IsotopeSpectrumPeak,
  type MassSpecElementSymbol,
  type MassSpectrometerSimulationResult,
} from "../../physics/mass-spectrometer-engine";

const PEAK_COLORS = ["#38bdf8", "#4ade80", "#fbbf24", "#fb7185"] as const;
const SGK_TABLE_21_1 = buildSgkTable211Rows();

export interface MassSpectrometerReadoutPanelsProps {
  readonly mode: "isotopes" | "size_table" | "full";
  readonly simResult: MassSpectrometerSimulationResult;
  readonly selectedPeak: IsotopeSpectrumPeak;
  readonly onSelectIsotopeA: (a: number) => void;
  readonly onSelectElement: (symbol: MassSpecElementSymbol) => void;
}

export function MassSpectrometerReadoutPanels({
  mode,
  simResult,
  selectedPeak,
  onSelectIsotopeA,
  onSelectElement,
}: MassSpectrometerReadoutPanelsProps) {
  const iso = selectedPeak.isotope;
  const maxCounts = Math.max(1, ...simResult.peaks.map((p) => p.faradayCounts));

  return (
    <div style={{ display: "grid", gap: "14px" }}>
      {/* 1. Phổ khối lượng Faraday trực tiếp & Thẻ cấu trúc hạt nhân ᴬᶻX + Bán kính R = 1,2·10⁻¹⁵·A¹/³ m */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(290px, 1fr))",
          gap: "14px",
        }}
      >
        {/* Biểu đồ phổ khối lượng m/z (Cường độ IUPAC & số đếm Poisson cốc Faraday) */}
        <section
          aria-label="Phổ khối lượng đồng vị thu được trên dải cốc Faraday"
          style={{
            background: "#09111f",
            border: "1px solid #1e293b",
            borderRadius: "10px",
            padding: "12px 14px",
            color: "#f8fafc",
          }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "8px", marginBottom: "8px", flexWrap: "wrap" }}>
            <strong style={{ fontSize: "13.5px", color: "#38bdf8" }}>
              Phổ khối lượng cốc Faraday (m/z · IUPAC)
            </strong>
            <span style={{ fontSize: "11.5px", color: "#94a3b8", fontFamily: "monospace" }}>
              Tổng thu: {simResult.totalFaradayCounts.toLocaleString("vi-VN")} ion
            </span>
          </div>

          <div style={{ display: "grid", gap: "8px" }}>
            {simResult.peaks.map((pk, idx) => {
              const isSel = pk.isotope.a === iso.a;
              const barPct = Math.max(3, (pk.faradayCounts / maxCounts) * 100);
              const color = PEAK_COLORS[idx % PEAK_COLORS.length];

              return (
                <button
                  key={pk.isotope.a}
                  type="button"
                  data-testid={`mass-spec-peak-${pk.isotope.symbol}-${pk.isotope.a}`}
                  onClick={() => onSelectIsotopeA(pk.isotope.a)}
                  style={{
                    textAlign: "left",
                    padding: "8px 10px",
                    borderRadius: "8px",
                    border: isSel ? `1.5px solid ${color}` : "1px solid #1e293b",
                    background: isSel ? "rgba(15, 23, 42, 0.95)" : "#0b1526",
                    color: "#f8fafc",
                    cursor: "pointer",
                  }}
                >
                  <div style={{ display: "flex", justifyContent: "space-between", fontSize: "12.5px", marginBottom: "4px", gap: "6px" }}>
                    <span>
                      <strong style={{ color }}>{pk.isotope.label}</strong> · m/z ≈ {pk.mOverZ.toFixed(2)} u/e ·{" "}
                      <span style={{ color: "#cbd5e1" }}>R = {(pk.radiusM * 100).toFixed(2)} cm</span>
                    </span>
                    <strong style={{ color: "#fde047", fontVariantNumeric: "tabular-nums" }}>
                      {pk.isotope.isTrace
                        ? `Vết (${pk.faradayCounts} xung)`
                        : `${pk.expectedIntensityPct}% (${pk.faradayCounts.toLocaleString("vi-VN")} xung)`}
                    </strong>
                  </div>
                  <div style={{ height: "8px", background: "#050b14", borderRadius: "4px", overflow: "hidden" }}>
                    <div
                      style={{
                        width: `${barPct}%`,
                        height: "100%",
                        background: color,
                        borderRadius: "4px",
                      }}
                    />
                  </div>
                </button>
              );
            })}
          </div>
          <p style={{ margin: "8px 0 0", fontSize: "11.5px", color: "#94a3b8" }}>
            Nhấp vào từng vạch phổ để làm nổi quỹ đạo đồng vị tương ứng và đọc cấu trúc hạt nhân ᴬᶻX.
          </p>
        </section>

        {/* Thẻ Kí hiệu hạt nhân ᴬᶻX (N = A - Z) & Công thức bán kính hạt nhân R = 1,2·10⁻¹⁵·A¹/³ m */}
        <section
          aria-label="Cấu trúc hạt nhân và bán kính hạt nhân của đồng vị đang chọn"
          style={{
            background: "#0f172a",
            border: "1px solid #334155",
            borderRadius: "10px",
            padding: "12px 14px",
            color: "#f8fafc",
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
            gap: "10px",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "14px" }}>
            <div
              data-testid="mass-spec-nuclide-card"
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "3px",
                padding: "8px 14px",
                background: "#08101f",
                border: "1.5px solid #38bdf8",
                borderRadius: "8px",
                fontFamily: "serif",
              }}
            >
              <span style={{ display: "flex", flexDirection: "column", fontSize: "13px", lineHeight: 1.1, textAlign: "right", color: "#fde047", fontWeight: 700 }}>
                <span>{iso.a}</span>
                <span style={{ color: "#7dd3fc" }}>{iso.z}</span>
              </span>
              <span style={{ fontSize: "26px", fontWeight: 700, color: "#ffffff" }}>{iso.symbol}</span>
            </div>

            <div>
              <div style={{ fontSize: "14px", fontWeight: 700, color: "#bae6fd" }}>
                Đồng vị {iso.label} — {simResult.element.nameVi} {iso.nameVi ? `(${iso.nameVi})` : ""}
              </div>
              <div style={{ fontSize: "12px", color: "#cbd5e1", marginTop: "2px" }}>
                Vị trí hội tụ trên dải Faraday: <strong>D = 2R = {selectedPeak.collectorPositionCm.toFixed(2)} cm</strong>
              </div>
            </div>
          </div>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(3, 1fr)",
              gap: "8px",
              textAlign: "center",
              fontVariantNumeric: "tabular-nums",
            }}
          >
            <div style={{ background: "#08101f", padding: "7px", borderRadius: "6px", border: "1px solid #1e293b" }}>
              <div style={{ fontSize: "11px", color: "#94a3b8" }}>Số proton (Z)</div>
              <strong style={{ fontSize: "17px", color: "#7dd3fc" }}>{iso.z}</strong>
            </div>
            <div style={{ background: "#08101f", padding: "7px", borderRadius: "6px", border: "1px solid #1e293b" }}>
              <div style={{ fontSize: "11px", color: "#94a3b8" }}>Số neutron (N = A − Z)</div>
              <strong style={{ fontSize: "17px", color: "#4ade80" }}>{iso.n}</strong>
            </div>
            <div style={{ background: "#08101f", padding: "7px", borderRadius: "6px", border: "1px solid #1e293b" }}>
              <div style={{ fontSize: "11px", color: "#94a3b8" }}>Tổng nucleon (A)</div>
              <strong style={{ fontSize: "17px", color: "#fde047" }}>{iso.a}</strong>
            </div>
          </div>

          <div
            style={{
              padding: "9px 11px",
              borderRadius: "8px",
              background: "rgba(3, 105, 161, 0.18)",
              border: "1px solid #0284c7",
              fontSize: "12.5px",
              lineHeight: 1.5,
            }}
          >
            <div>
              <strong>Bán kính hạt nhân (SGK tr. 94):</strong>{" "}
              <code>R = 1,2·10⁻¹⁵ · A¹/³</code> ={" "}
              <strong style={{ color: "#fde047" }}>
                {selectedPeak.nuclearRadiusFm.toFixed(2)} fm
              </strong>{" "}
              (<code>{selectedPeak.nuclearRadiusFm.toFixed(2)} × 10⁻¹⁵ m</code>)
            </div>
            {iso.note && (
              <div style={{ color: "#bae6fd", fontSize: "11.5px", marginTop: "3px" }}>
                • {iso.note}
              </div>
            )}
          </div>
        </section>
      </div>

      {/* 2. Bảng 21.1 SGK tương tác: Đối chiếu quy mô nguyên tử (~10⁻¹⁰ m) và hạt nhân (~10⁻¹⁵ m) cho đủ 8 nguyên tố */}
      {(mode === "full" || mode === "size_table" || mode === "isotopes") && (
        <details
          open={mode === "size_table" || mode === "full"}
          style={{
            background: "#0f172a",
            border: "1px solid #1e293b",
            borderRadius: "10px",
            padding: "12px 14px",
            color: "#e2e8f0",
          }}
        >
          <summary style={{ cursor: "pointer", fontSize: "13.5px", fontWeight: 700, color: "#38bdf8" }}>
            Bảng 21.1 SGK tương tác — So sánh bán kính nguyên tử (~10⁻¹⁰ m) và hạt nhân (~10⁻¹⁵ m) của 8 nguyên tố
          </summary>

          <div style={{ overflowX: "auto", marginTop: "10px" }}>
            <table
              data-testid="sgk-table-21-1"
              style={{
                width: "100%",
                borderCollapse: "collapse",
                fontSize: "12.5px",
                fontVariantNumeric: "tabular-nums",
              }}
            >
              <thead>
                <tr style={{ borderBottom: "1px solid #334155", color: "#94a3b8", textAlign: "left" }}>
                  <th style={{ padding: "6px 8px" }}>Nguyên tố</th>
                  <th style={{ padding: "6px 8px" }}>Hạt nhân chuẩn</th>
                  <th style={{ padding: "6px 8px" }}>Bán kính nguyên tử (m)</th>
                  <th style={{ padding: "6px 8px" }}>Bán kính hạt nhân R = r₀·A¹/³</th>
                  <th style={{ padding: "6px 8px" }}>Tỉ số R_nguyên_tử / R_hạt_nhân</th>
                </tr>
              </thead>
              <tbody>
                {SGK_TABLE_21_1.map((row) => {
                  const active = row.symbol === simResult.element.symbol;
                  return (
                    <tr
                      key={row.symbol}
                      onClick={() => onSelectElement(row.symbol)}
                      style={{
                        borderBottom: "1px solid #1e293b",
                        background: active ? "rgba(2, 132, 199, 0.24)" : "transparent",
                        cursor: "pointer",
                      }}
                    >
                      <td style={{ padding: "6px 8px", fontWeight: 700, color: active ? "#7dd3fc" : "#f8fafc" }}>
                        {row.symbol} — {row.nameVi}
                      </td>
                      <td style={{ padding: "6px 8px" }}>
                        ᴬ={row.a}, Z={row.z}, N={row.n}
                      </td>
                      <td style={{ padding: "6px 8px", color: "#bae6fd" }}>
                        {(row.atomicRadiusM * 1e10).toFixed(2)} × 10⁻¹⁰ m
                      </td>
                      <td style={{ padding: "6px 8px", color: "#86efac" }}>
                        {row.nuclearRadiusFm.toFixed(2)} × 10⁻¹⁵ m ({row.nuclearRadiusFm.toFixed(2)} fm)
                      </td>
                      <td style={{ padding: "6px 8px", fontWeight: 700, color: "#fde047" }}>
                        ~{row.atomToNucleusRatio.toLocaleString("vi-VN")} lần
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <p style={{ margin: "8px 0 0", fontSize: "11.5px", color: "#94a3b8" }}>
            Nhấp vào bất kỳ dòng nào trong Bảng 21.1 để nạp ngay mẫu nguyên tố đó vào nguồn ion của khối phổ kế 3D ở trên.
          </p>
        </details>
      )}
    </div>
  );
}
