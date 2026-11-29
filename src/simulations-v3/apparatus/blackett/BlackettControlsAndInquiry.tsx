"use client";

import { useMemo, useState } from "react";
import { Nuclide } from "@/components/learning/Nuclide";
import {
  computeBlackettAdiabaticStroke,
  verifyBlackettConservation,
  type BlackettRunMode,
  type BlackettStageInfo,
} from "../../physics/blackett-engine";
import {
  BLACKETT_COMPONENTS,
  BLACKETT_PART_GUIDES,
  type BlackettPartId,
  type BlackettV3PersistedState,
} from "./parts";

export interface BlackettControlsAndInquiryProps {
  readonly state: BlackettV3PersistedState;
  readonly setState: (
    updater: BlackettV3PersistedState | ((prev: BlackettV3PersistedState) => BlackettV3PersistedState),
  ) => void;
  readonly progress: number;
  readonly isPlaying: boolean;
  readonly onPause: () => void;
  readonly onStartRun: (mode: BlackettRunMode) => void;
  readonly onShowInstant: (mode: BlackettRunMode) => void;
  readonly stageInfo: BlackettStageInfo;
  readonly identitiesUnlocked: boolean;
  readonly hideStandalonePrediction: boolean;
}

export function BlackettControlsAndInquiry({
  state,
  setState,
  progress,
  isPlaying,
  onPause,
  onStartRun,
  onShowInstant,
  stageInfo,
  identitiesUnlocked,
  hideStandalonePrediction,
}: BlackettControlsAndInquiryProps) {
  const {
    selectedPartId,
    activeRun,
    completedRuns,
    standalonePredictionChoice,
    standalonePredictionReason,
    azVerified,
  } = state;

  const hasRunStraight = completedRuns.includes("straight");
  const hasRunYFork = completedRuns.includes("y_fork");

  const stroke = useMemo(() => computeBlackettAdiabaticStroke(progress), [progress]);
  const conservation = useMemo(() => verifyBlackettConservation(), []);
  const selectedGuide = useMemo(
    () => BLACKETT_PART_GUIDES.find((g) => g.partId === selectedPartId) ?? null,
    [selectedPartId],
  );
  const selectedSpec = useMemo(
    () => BLACKETT_COMPONENTS.find((c) => c.id === selectedPartId) ?? null,
    [selectedPartId],
  );

  const [checkO17A, setCheckO17A] = useState("17");
  const [checkO17Z, setCheckO17Z] = useState("8");
  const [checkP1A, setCheckP1A] = useState("1");
  const [checkP1Z, setCheckP1Z] = useState("1");
  const standaloneAzOk =
    Number(checkO17A.trim()) === 17 &&
    Number(checkO17Z.trim()) === 8 &&
    Number(checkP1A.trim()) === 1 &&
    Number(checkP1Z.trim()) === 1;

  const togglePart = (partId: BlackettPartId) => {
    setState((prev) => ({
      ...prev,
      selectedPartId: prev.selectedPartId === partId ? null : partId,
    }));
  };

  return (
    <>
      {/* Quick Part Selector Bar + Selected Part Inspection Card */}
      <div style={{ padding: "12px 14px", background: "#f8fafc", borderBottom: "1px solid #e2e8f0" }}>
        <div style={{ display: "flex", flexWrap: "wrap", gap: "6px", alignItems: "center" }}>
          <span style={{ fontSize: "12.5px", fontWeight: 700, color: "#334155", marginRight: "4px" }}>
            Chọn linh kiện buồng sương:
          </span>
          {BLACKETT_PART_GUIDES.map((guide) => {
            const active = selectedPartId === guide.partId;
            return (
              <button
                key={guide.partId}
                type="button"
                data-blackett-part-btn={guide.partId}
                aria-pressed={active}
                onClick={() => togglePart(guide.partId)}
                style={{
                  padding: "5px 10px",
                  minHeight: "34px",
                  fontSize: "12px",
                  fontWeight: 600,
                  borderRadius: "6px",
                  border: active ? "2px solid #0284c7" : "1px solid #cbd5e1",
                  background: active ? "#e0f2fe" : "#ffffff",
                  color: active ? "#0c4a6e" : "#1e293b",
                  cursor: "pointer",
                }}
              >
                {guide.buttonLabel}
              </button>
            );
          })}
        </div>

        {selectedGuide && (
          <div
            data-blackett-selected-part-card={selectedGuide.partId}
            role="status"
            style={{
              marginTop: "10px",
              padding: "10px 12px",
              borderRadius: "8px",
              background: "#f0f9ff",
              border: "1.5px solid #0284c7",
              display: "grid",
              gap: "6px",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: "10px" }}>
              <div style={{ fontSize: "13px", lineHeight: 1.5, color: "#0f172a" }}>
                <strong style={{ color: "#0369a1", display: "block", marginBottom: "2px" }}>
                  [{selectedSpec?.pinCode ?? selectedGuide.stepNumber}] {selectedGuide.shortName}
                </strong>
                <span>{selectedGuide.detailFunction}</span>
              </div>
              <button
                type="button"
                onClick={() => setState((prev) => ({ ...prev, selectedPartId: null }))}
                style={{
                  padding: "4px 9px",
                  fontSize: "12px",
                  borderRadius: "6px",
                  border: "1px solid #94a3b8",
                  background: "#ffffff",
                  cursor: "pointer",
                  flexShrink: 0,
                }}
              >
                Bỏ chọn
              </button>
            </div>
            {selectedSpec && (
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 240px), 1fr))",
                  gap: "8px",
                  fontSize: "12px",
                  paddingTop: "4px",
                  borderTop: "1px solid #bae6fd",
                }}
              >
                <div>
                  <strong style={{ color: "#92400e" }}>Vật liệu chế tạo:</strong>{" "}
                  <span style={{ color: "#334155" }}>{selectedSpec.materialVi}</span>
                </div>
                <div>
                  <strong style={{ color: "#be123c" }}>Nếu thiếu chi tiết này:</strong>{" "}
                  <span style={{ color: "#334155" }}>{selectedSpec.whatIfRemovedVi}</span>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Two Replayable Runs Controls + Adiabatic Expansion Telemetry */}
      <div style={{ padding: "14px 16px", background: "#ffffff" }}>
        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            gap: "8px",
            alignItems: "center",
            marginBottom: "10px",
          }}
        >
          <button
            type="button"
            data-blackett-run-straight-btn
            onClick={() => onStartRun("straight")}
            style={{
              padding: "8px 14px",
              minHeight: "40px",
              fontSize: "13.5px",
              fontWeight: 700,
              borderRadius: "8px",
              border: activeRun === "straight" ? "2px solid #0284c7" : "1px solid #94a3b8",
              background: activeRun === "straight" ? "#e0f2fe" : "#f8fafc",
              color: "#0f172a",
              cursor: "pointer",
            }}
          >
            ▶ Chạy Lượt 1: Vệt thẳng (Hạt α đi xuyên qua) {hasRunStraight ? "✓" : ""}
          </button>

          <button
            type="button"
            data-blackett-run-yfork-btn
            onClick={() => onStartRun("y_fork")}
            style={{
              padding: "8px 14px",
              minHeight: "40px",
              fontSize: "13.5px",
              fontWeight: 700,
              borderRadius: "8px",
              border: activeRun === "y_fork" ? "2px solid #1d4ed8" : "1px solid #1d4ed8",
              background: activeRun === "y_fork" ? "#1d4ed8" : "#eff6ff",
              color: activeRun === "y_fork" ? "#ffffff" : "#1e3a8a",
              cursor: "pointer",
            }}
          >
            ▶ Chạy Lượt 2: Vết chữ Y (1)→(2)→(3)→(4) {hasRunYFork ? "✓" : ""}
          </button>

          {isPlaying ? (
            <button
              type="button"
              data-blackett-pause-btn
              onClick={onPause}
              style={{
                padding: "8px 12px",
                minHeight: "40px",
                fontSize: "13px",
                fontWeight: 600,
                borderRadius: "8px",
                border: "1px solid #d97706",
                background: "#fef3c7",
                color: "#92400e",
                cursor: "pointer",
              }}
            >
              ⏸ Tạm dừng
            </button>
          ) : (
            <button
              type="button"
              data-blackett-complete-instant-btn
              onClick={() => onShowInstant(activeRun)}
              style={{
                padding: "8px 12px",
                minHeight: "40px",
                fontSize: "13px",
                fontWeight: 600,
                borderRadius: "8px",
                border: "1px solid #cbd5e1",
                background: "#f8fafc",
                color: "#334155",
                cursor: "pointer",
              }}
            >
              Hiện trọn vệt ({activeRun === "y_fork" ? "Chữ Y" : "Vệt thẳng"})
            </button>
          )}
        </div>

        {/* Adiabatic Expansion Telemetry Strip */}
        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            gap: "12px",
            padding: "7px 11px",
            marginBottom: "10px",
            borderRadius: "7px",
            background: "#0f172a",
            color: "#e2e8f0",
            fontSize: "12px",
            fontVariantNumeric: "tabular-nums",
          }}
        >
          <span>
            Pít-tông giãn đoạn nhiệt:{" "}
            <strong style={{ color: "#38bdf8" }}>V₂/V₁ = {stroke.expansionRatio.toFixed(2)}</strong>
          </span>
          <span>
            Nhiệt độ khí N₂:{" "}
            <strong style={{ color: "#7dd3fc" }}>{stroke.gasTempK.toFixed(1)} K</strong>
          </span>
          <span>
            Độ quá bão hòa hơi rượu–nước:{" "}
            <strong style={{ color: "#fbbf24" }}>S = {stroke.supersaturation.toFixed(2)}</strong>
          </span>
        </div>

        {/* Live stage explanation */}
        <div
          role="status"
          data-testid="blackett-live-stage-description"
          style={{
            padding: "10px 12px",
            borderRadius: "8px",
            background: "#f8fafc",
            borderLeft: "4px solid #0284c7",
            fontSize: "13.5px",
            lineHeight: 1.55,
            color: "#1e293b",
          }}
        >
          <strong>{stageInfo.stepBadge}:</strong> {stageInfo.descriptionVi}
        </div>

        {/* Standalone prediction + post-prediction explanation */}
        {!hideStandalonePrediction && (
          <div
            data-testid="blackett-standalone-inquiry"
            style={{
              marginTop: "14px",
              padding: "14px",
              borderRadius: "10px",
              border: "1px solid #cbd5e1",
              background: "#f8fafc",
            }}
          >
            {!identitiesUnlocked ? (
              <div>
                <strong style={{ display: "block", fontSize: "14px", marginBottom: "6px", color: "#0f172a" }}>
                  Dự đoán trước khi mở giải thích của Blackett:
                </strong>
                <p style={{ margin: "0 0 8px", fontSize: "13px", color: "#334155" }}>
                  Vì sao ở Lượt 2 vệt hạt α tới <code>(1)</code> dừng hẳn tại đỉnh <code>(2)</code> và chỉ tách ra{" "}
                  <strong>2 nhánh</strong> <code>(3)</code>, <code>(4)</code> (không có nhánh thứ ba)?
                </p>
                <div style={{ display: "grid", gap: "6px", marginBottom: "8px" }}>
                  {[
                    [
                      "scatter",
                      "Hạt α chỉ va chạm đàn hồi rồi tự biến mất không để lại hạt nhân mới.",
                    ],
                    [
                      "transmute",
                      "Hạt α bị hạt nhân ¹⁴₇N bắt giữ tạo biến đổi hạt nhân sinh ra hai hạt nhân mới (nhánh mảnh dài và nhánh đậm ngắn).",
                    ],
                  ].map(([val, label]) => (
                    <label
                      key={val}
                      style={{
                        display: "flex",
                        gap: "8px",
                        alignItems: "flex-start",
                        fontSize: "13px",
                        cursor: "pointer",
                      }}
                    >
                      <input
                        type="radio"
                        name="blackett-standalone-pred"
                        checked={standalonePredictionChoice === val}
                        onChange={() =>
                          setState((prev) => ({ ...prev, standalonePredictionChoice: val }))
                        }
                      />
                      <span>{label}</span>
                    </label>
                  ))}
                </div>
                <input
                  type="text"
                  value={standalonePredictionReason}
                  onChange={(e) =>
                    setState((prev) => ({ ...prev, standalonePredictionReason: e.target.value }))
                  }
                  placeholder="Nhập ngắn gọn lí do dự đoán của em…"
                  style={{
                    width: "100%",
                    minHeight: "38px",
                    padding: "6px 10px",
                    border: "1px solid #94a3b8",
                    borderRadius: "6px",
                    fontSize: "13px",
                    marginBottom: "8px",
                  }}
                />
                <button
                  type="button"
                  data-blackett-standalone-lock-btn
                  disabled={!standalonePredictionChoice || !standalonePredictionReason.trim()}
                  onClick={() =>
                    setState((prev) => ({ ...prev, standalonePredictionLocked: true }))
                  }
                  style={{
                    padding: "7px 14px",
                    minHeight: "38px",
                    borderRadius: "7px",
                    border: "none",
                    fontWeight: 700,
                    fontSize: "13px",
                    background:
                      standalonePredictionChoice && standalonePredictionReason.trim()
                        ? "#1d4ed8"
                        : "#94a3b8",
                    color: "#ffffff",
                    cursor:
                      standalonePredictionChoice && standalonePredictionReason.trim()
                        ? "pointer"
                        : "not-allowed",
                  }}
                >
                  Khóa dự đoán &amp; mở giải thích hai nhánh (3), (4)
                </button>
              </div>
            ) : (
              <div data-testid="blackett-post-prediction-explanation">
                <strong style={{ display: "block", fontSize: "14px", color: "#065f46", marginBottom: "6px" }}>
                  ✓ Giải thích sau bước dự đoán &amp; Kiểm tra bảo toàn A, Z ở hai vế:
                </strong>
                <ul style={{ margin: "0 0 10px", paddingLeft: "18px", fontSize: "13px", lineHeight: 1.6 }}>
                  <li>
                    <strong>Vệt α tới (1) kết thúc tại đỉnh (2):</strong> Hạt <Nuclide sym="He" a={4} z={2} /> đã nhập vào hạt nhân <Nuclide sym="N" a={14} z={7} /> tại đỉnh va chạm, không còn hạt α bay tiếp.
                  </li>
                  <li>
                    <strong>Nhánh mảnh, dài (3) là proton <Nuclide sym="H" a={1} z={1} />:</strong> Khối lượng nhỏ (<code>A = 1</code>), điện tích <code>+1e</code> nên bay vọt đi rất xa với mật độ giọt sương mảnh.
                  </li>
                  <li>
                    <strong>Nhánh đậm, ngắn (4) là hạt nhân oxygen-17 <Nuclide sym="O" a={17} z={8} />:</strong> Hạt nhân nặng (<code>A = 17</code>), điện tích lớn <code>+8e</code> nên ion hóa khí cực mạnh tạo vệt rất dày và dừng lại nhanh.
                  </li>
                </ul>

                <div
                  style={{
                    padding: "10px 12px",
                    background: "#ffffff",
                    border: "1px solid #cbd5e1",
                    borderRadius: "8px",
                    fontSize: "13px",
                  }}
                >
                  <div style={{ fontWeight: 700, marginBottom: "6px" }}>
                    Phương trình: <Nuclide sym="He" a={4} z={2} /> + <Nuclide sym="N" a={14} z={7} /> →{" "}
                    <Nuclide sym="O" a={17} z={8} /> + <Nuclide sym="H" a={1} z={1} /> — Kiểm tra bảo toàn hai vế:
                  </div>
                  <div style={{ display: "flex", flexWrap: "wrap", gap: "12px", marginBottom: "8px" }}>
                    <label style={{ fontSize: "12.5px" }}>
                      A(O):{" "}
                      <input
                        type="number"
                        value={checkO17A}
                        onChange={(e) => setCheckO17A(e.target.value)}
                        style={{ width: "54px", padding: "3px 6px" }}
                      />
                    </label>
                    <label style={{ fontSize: "12.5px" }}>
                      Z(O):{" "}
                      <input
                        type="number"
                        value={checkO17Z}
                        onChange={(e) => setCheckO17Z(e.target.value)}
                        style={{ width: "54px", padding: "3px 6px" }}
                      />
                    </label>
                    <label style={{ fontSize: "12.5px" }}>
                      A(p):{" "}
                      <input
                        type="number"
                        value={checkP1A}
                        onChange={(e) => setCheckP1A(e.target.value)}
                        style={{ width: "54px", padding: "3px 6px" }}
                      />
                    </label>
                    <label style={{ fontSize: "12.5px" }}>
                      Z(p):{" "}
                      <input
                        type="number"
                        value={checkP1Z}
                        onChange={(e) => setCheckP1Z(e.target.value)}
                        style={{ width: "54px", padding: "3px 6px" }}
                      />
                    </label>
                    <button
                      type="button"
                      onClick={() =>
                        setState((prev) => ({ ...prev, azVerified: standaloneAzOk }))
                      }
                      style={{
                        padding: "4px 10px",
                        borderRadius: "6px",
                        border: "1px solid #0284c7",
                        background: "#e0f2fe",
                        fontWeight: 700,
                        fontSize: "12.5px",
                        cursor: "pointer",
                      }}
                    >
                      Đối chiếu ∑A &amp; ∑Z
                    </button>
                  </div>
                  <div style={{ color: standaloneAzOk ? "#15803d" : "#b91c1c", fontWeight: 600 }}>
                    {standaloneAzOk || azVerified
                      ? `✓ Bảo toàn số nucleon A: ${conservation.reactants.alpha.a} + ${conservation.reactants.nitrogen.a} = ${conservation.products.oxygen17.a} + ${conservation.products.proton.a} = ${conservation.reactants.sumA} · Bảo toàn điện tích Z: ${conservation.reactants.alpha.z} + ${conservation.reactants.nitrogen.z} = ${conservation.products.oxygen17.z} + ${conservation.products.proton.z} = ${conservation.reactants.sumZ}.`
                      : "Kiểm tra lại: ¹⁷₈O có A = 17, Z = 8 và proton ¹₁H có A = 1, Z = 1."}
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </>
  );
}
