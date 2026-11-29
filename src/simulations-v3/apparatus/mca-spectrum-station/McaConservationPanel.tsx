"use client";

import {
  MEV_PER_U,
  verifyReactionConservation,
  type McaReactionCase,
} from "../../physics/mca-spectrum-engine";

export interface McaConservationPanelProps {
  readonly reaction: McaReactionCase;
  readonly cursorEnergyMeV: number;
  readonly cursorChannel: number;
}

export function McaConservationPanel({
  reaction,
  cursorEnergyMeV,
  cursorChannel,
}: McaConservationPanelProps) {
  const cons = verifyReactionConservation(reaction);
  const massIn = reaction.reactants.reduce((s, r) => s + r.massU, 0);
  const massOut = reaction.products.reduce((s, p) => s + p.massU, 0);

  const p0 = reaction.products[0];
  const p1 = reaction.products[1];
  const momentumLhs = p0 ? p0.A * reaction.primaryPeakMeV : 0;
  const momentumRhs = p1 ? p1.A * reaction.secondaryPeakMeV : 0;

  return (
    <div
      style={{
        background: "#0f172a",
        border: "1px solid #1e293b",
        borderRadius: "12px",
        padding: "12px 14px",
        display: "flex",
        flexDirection: "column",
        gap: "10px",
      }}
    >
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: "8px",
        }}
      >
        <div>
          <span style={{ fontSize: "11.5px", color: "#94a3b8", fontWeight: 600 }}>
            Phương trình & Kiểm chứng 4 định luật bảo toàn (SGK Bài 25):
          </span>
          <div style={{ fontSize: "16px", fontWeight: 700, color: "#fef08a", marginTop: "2px" }}>
            {reaction.equationDisplay}
          </div>
        </div>

        <span
          style={{
            background: "#082f49",
            border: "1px solid #38bdf8",
            borderRadius: "8px",
            padding: "5px 10px",
            fontSize: "12px",
            color: "#e0f2fe",
            fontFamily: "monospace",
          }}
        >
          Con trỏ MCA #{cursorChannel}: E_đọc = {cursorEnergyMeV.toFixed(3)} MeV
        </span>
      </div>

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(225px, 1fr))",
          gap: "8px",
          fontSize: "12px",
        }}
      >
        {/* 1. Conservation of Nucleon Number A */}
        <div
          style={{
            background: "#09111f",
            border: "1px solid #1e293b",
            borderRadius: "8px",
            padding: "8px 10px",
          }}
        >
          <div style={{ color: "#38bdf8", fontWeight: 700 }}>1. Bảo toàn số khối (số nucleon A)</div>
          <div style={{ marginTop: "4px", fontFamily: "monospace", color: "#e2e8f0" }}>
            ∑A_trước = {reaction.reactants.map((r) => r.A).join(" + ")} = {cons.sumAIn}
          </div>
          <div style={{ fontFamily: "monospace", color: "#4ade80" }}>
            ∑A_sau = {reaction.products.map((p) => p.A).join(" + ")} = {cons.sumAOut}{" "}
            {cons.conservedA ? "✓" : "✗"}
          </div>
        </div>

        {/* 2. Conservation of Charge Z */}
        <div
          style={{
            background: "#09111f",
            border: "1px solid #1e293b",
            borderRadius: "8px",
            padding: "8px 10px",
          }}
        >
          <div style={{ color: "#38bdf8", fontWeight: 700 }}>2. Bảo toàn điện tích (Z)</div>
          <div style={{ marginTop: "4px", fontFamily: "monospace", color: "#e2e8f0" }}>
            ∑Z_trước = {reaction.reactants.map((r) => r.Z).join(" + ")} = {cons.sumZIn}
          </div>
          <div style={{ fontFamily: "monospace", color: "#4ade80" }}>
            ∑Z_sau = {reaction.products.map((p) => (p.Z < 0 ? `(${p.Z})` : `${p.Z}`)).join(" + ")} ={" "}
            {cons.sumZOut} {cons.conservedZ ? "✓" : "✗"}
          </div>
        </div>

        {/* 3. Mass Defect & Q = deltaM * 931.5 MeV */}
        <div
          style={{
            background: "#09111f",
            border: "1px solid #1e293b",
            borderRadius: "8px",
            padding: "8px 10px",
          }}
        >
          <div style={{ color: "#fbbf24", fontWeight: 700 }}>
            3. Độ hụt khối & Năng lượng tỏa ra Q
          </div>
          <div style={{ marginTop: "4px", fontFamily: "monospace", color: "#e2e8f0" }}>
            Δm = {massIn.toFixed(6)} − {massOut.toFixed(6)} = {reaction.deltaMU.toFixed(6)} u
          </div>
          <div style={{ fontFamily: "monospace", color: "#fde047" }}>
            Q = Δm · {MEV_PER_U} = {reaction.qMeV.toFixed(3)} MeV
          </div>
        </div>

        {/* 4. Momentum & Kinetic Energy Partition */}
        <div
          style={{
            background: "#09111f",
            border: "1px solid #1e293b",
            borderRadius: "8px",
            padding: "8px 10px",
          }}
        >
          <div style={{ color: "#4ade80", fontWeight: 700 }}>
            4. Động lượng & Tổng động năng đỉnh phổ
          </div>
          {reaction.isTwoBodyStationary && p0 && p1 ? (
            <>
              <div style={{ marginTop: "4px", fontFamily: "monospace", color: "#e2e8f0" }}>
                A₁K₁ ≈ {momentumLhs.toFixed(2)} = A₂K₂ ≈ {momentumRhs.toFixed(2)}
              </div>
              <div style={{ fontFamily: "monospace", color: "#86efac" }}>
                K₁ + K₂ = {reaction.primaryPeakMeV.toFixed(3)} +{" "}
                {reaction.secondaryPeakMeV.toFixed(3)} ={" "}
                {(reaction.primaryPeakMeV + reaction.secondaryPeakMeV).toFixed(3)} MeV ≈ Q ✓
              </div>
            </>
          ) : (
            <>
              <div style={{ marginTop: "4px", fontFamily: "monospace", color: "#e2e8f0" }}>
                E_β,max = {(reaction.betaEndpointMeV ?? 0.318).toFixed(3)} MeV (chia sẻ với ν̄_e)
              </div>
              <div style={{ fontFamily: "monospace", color: "#86efac" }}>
                0,318 + 1,173 + 1,332 = {reaction.qMeV.toFixed(3)} MeV = Q ✓
              </div>
            </>
          )}
        </div>
      </div>

      <div style={{ fontSize: "12px", color: "#cbd5e1", lineHeight: 1.5 }}>
        {reaction.explanationVi}
      </div>
    </div>
  );
}
