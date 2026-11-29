"use client";

import type { PwrPlantData } from "../../physics/pwr-plant-engine";

export function PwrScadaPovOverlay({
  data,
  netEfficiencyPct,
}: {
  readonly data: PwrPlantData;
  readonly netEfficiencyPct: string;
}) {
  const pressBar = (data.pressurizerMpa * 10).toFixed(0);
  return (
    <div style={{ display: "grid", gap: "6px", fontSize: "11px", color: "#e2e8f0" }}>
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          padding: "4px 8px",
          borderRadius: "6px",
          background: data.scramActive ? "rgba(185, 28, 28, 0.35)" : "rgba(20, 83, 45, 0.38)",
          border: `1px solid ${data.scramActive ? "#f87171" : "#4ade80"}`,
          fontWeight: 700,
        }}
      >
        <span style={{ color: data.scramActive ? "#fca5a5" : "#86efac" }}>
          {data.scramActive ? "⚠ SCRAM KHẨN CẤP" : "● LÒ VẬN HÀNH ỔN ĐỊNH"}
        </span>
        <span style={{ fontFamily: "monospace", color: "#f8fafc" }}>
          {data.scramActive
            ? `${data.scramDropDurationSec.toFixed(2)} s`
            : `B₄C ${data.rodInsertionPct.toFixed(0)}%`}
        </span>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "5px" }}>
        <div
          style={{
            background: "#0f172a",
            border: "1px solid #1e293b",
            borderRadius: "6px",
            padding: "5px 7px",
          }}
        >
          <div style={{ fontSize: "10px", color: "#94a3b8" }}>Hệ số nhân k_eff</div>
          <div
            style={{
              fontSize: "13px",
              fontWeight: 800,
              color: "#38bdf8",
              fontFamily: "monospace",
            }}
          >
            {data.kEff.toFixed(3)}{" "}
            <span style={{ fontSize: "10px", color: "#cbd5e1" }}>
              ({data.reactivityPcm >= 0 ? "+" : ""}
              {data.reactivityPcm} pcm)
            </span>
          </div>
        </div>
        <div
          style={{
            background: "#0f172a",
            border: "1px solid #1e293b",
            borderRadius: "6px",
            padding: "5px 7px",
          }}
        >
          <div style={{ fontSize: "10px", color: "#94a3b8" }}>Áp suất Vòng 1</div>
          <div
            style={{
              fontSize: "13px",
              fontWeight: 800,
              color: "#fbbf24",
              fontFamily: "monospace",
            }}
          >
            {pressBar} bar{" "}
            <span style={{ fontSize: "10px", color: "#fde68a" }}>
              ({data.pressurizerMpa.toFixed(1)} MPa)
            </span>
          </div>
        </div>
      </div>

      <div
        style={{
          background: "#0f172a",
          border: "1px solid #1e293b",
          borderRadius: "6px",
          padding: "5px 7px",
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between" }}>
          <span style={{ color: "#94a3b8" }}>T_hot / T_cold (Vòng 1):</span>
          <strong style={{ color: "#fdba74", fontFamily: "monospace" }}>
            {data.loop1HotLegC.toFixed(1)} / {data.loop1ColdLegC.toFixed(1)} °C
          </strong>
        </div>
        <div style={{ fontSize: "10px", color: "#7dd3fc", marginTop: "2px" }}>
          Biên độ dưới sôi: +{data.subcoolingMarginC.toFixed(1)} °C (T_sôi ={" "}
          {data.saturationTempC.toFixed(0)} °C)
        </div>
      </div>

      <div
        style={{
          background: "#0f172a",
          border: "1px solid #1e293b",
          borderRadius: "6px",
          padding: "5px 7px",
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between" }}>
          <span style={{ color: "#94a3b8" }}>MW_th → MW_e:</span>
          <strong style={{ color: "#4ade80", fontFamily: "monospace" }}>
            {data.nuclearPowerMw.toFixed(0)} → {data.electricalOutputMw.toFixed(0)} MW (η=
            {netEfficiencyPct}%)
          </strong>
        </div>
        <div
          style={{
            height: "5px",
            background: "#1e293b",
            borderRadius: "999px",
            marginTop: "4px",
            overflow: "hidden",
          }}
        >
          <div
            style={{
              width: `${Math.min(100, (data.electricalOutputMw / 1100) * 100)}%`,
              height: "100%",
              background: data.scramActive ? "#f97316" : "#22c55e",
            }}
          />
        </div>
      </div>
    </div>
  );
}
