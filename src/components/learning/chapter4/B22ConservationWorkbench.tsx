"use client";

import { Nuclide } from "@/components/learning/Nuclide";
import { usePersistedLabState } from "@/lib/use-persisted-lab-state";
import styles from "../NuclearLabManual.module.css";

interface ReactionItem {
  readonly id: string;
  readonly kindLabel: "Phản ứng kích thích" | "Phân rã tự phát";
  readonly leftLabel: string;
  readonly knownRightLabel: string;
  readonly targetSym: string;
  readonly targetA: number;
  readonly targetZ: number;
}

const REACTIONS: readonly ReactionItem[] = [
  {
    id: "blackett",
    kindLabel: "Phản ứng kích thích",
    leftLabel: "⁴₂He + ¹⁴₇N",
    knownRightLabel: "¹₁H",
    targetSym: "O",
    targetA: 17,
    targetZ: 8,
  },
  {
    id: "chadwick_n",
    kindLabel: "Phản ứng kích thích",
    leftLabel: "⁴₂He + ⁹₄Be",
    knownRightLabel: "¹²₆C",
    targetSym: "n",
    targetA: 1,
    targetZ: 0,
  },
  {
    id: "u238_alpha",
    kindLabel: "Phân rã tự phát",
    leftLabel: "²³⁸₉₂U",
    knownRightLabel: "⁴₂He",
    targetSym: "Th",
    targetA: 234,
    targetZ: 90,
  },
  {
    id: "c14_beta",
    kindLabel: "Phân rã tự phát",
    leftLabel: "¹⁴₆C",
    knownRightLabel: "⁰₋₁e + ν̄ₑ",
    targetSym: "N",
    targetA: 14,
    targetZ: 7,
  },
];

interface BalancerState {
  readonly activeId: string;
  readonly inputsA: Readonly<Record<string, string>>;
  readonly inputsZ: Readonly<Record<string, string>>;
  readonly solvedIds: readonly string[];
}

const INITIAL_BALANCER_STATE: BalancerState = {
  activeId: "blackett",
  inputsA: {},
  inputsZ: {},
  solvedIds: [],
};

function parseBalancerState(raw: unknown): BalancerState {
  if (!raw || typeof raw !== "object") return INITIAL_BALANCER_STATE;
  const obj = raw as Partial<BalancerState>;
  return {
    activeId: typeof obj.activeId === "string" ? obj.activeId : "blackett",
    inputsA: obj.inputsA && typeof obj.inputsA === "object" ? obj.inputsA : {},
    inputsZ: obj.inputsZ && typeof obj.inputsZ === "object" ? obj.inputsZ : {},
    solvedIds: Array.isArray(obj.solvedIds)
      ? obj.solvedIds.filter((x): x is string => typeof x === "string")
      : [],
  };
}

export function B22ConservationWorkbench({
  onProgress,
}: {
  readonly onProgress?: (done: boolean) => void;
}) {
  const [state, setState] = usePersistedLabState(
    "b22-reaction-balancer-v1",
    INITIAL_BALANCER_STATE,
    parseBalancerState,
  );

  const current = REACTIONS.find((r) => r.id === state.activeId) ?? REACTIONS[0];
  const valA = state.inputsA[current.id] ?? "";
  const valZ = state.inputsZ[current.id] ?? "";
  const isCurrentExact =
    valA.trim() !== "" &&
    valZ.trim() !== "" &&
    Number(valA) === current.targetA &&
    Number(valZ) === current.targetZ;

  return (
    <div
      style={{
        border: "1px solid #1e293b",
        borderRadius: "10px",
        background: "#0f172a",
        color: "#f8fafc",
        padding: "16px",
      }}
    >
      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          justifyContent: "space-between",
          alignItems: "center",
          gap: "8px",
          marginBottom: "12px",
        }}
      >
        <div>
          <strong style={{ fontSize: "15px", color: "#7dd3fc" }}>
            Bàn kiểm định Định luật bảo toàn số khối A &amp; điện tích Z
          </strong>
          <div style={{ fontSize: "12.5px", color: "#94a3b8" }}>
            Hoàn thành tối thiểu 2 phương trình (gồm cả phản ứng kích thích và phân rã tự phát): Đã giải{" "}
            <strong>{state.solvedIds.length}/4</strong>
          </div>
        </div>
        <div style={{ display: "flex", flexWrap: "wrap", gap: "6px" }}>
          {REACTIONS.map((item, idx) => {
            const solved = state.solvedIds.includes(item.id);
            const active = item.id === current.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setState((prev) => ({ ...prev, activeId: item.id }))}
                style={{
                  padding: "5px 10px",
                  borderRadius: "6px",
                  fontSize: "12px",
                  fontWeight: active ? 700 : 500,
                  cursor: "pointer",
                  border: active ? "1px solid #38bdf8" : "1px solid #334155",
                  background: active ? "#0284c7" : "#1e293b",
                  color: "#f8fafc",
                }}
              >
                #{idx + 1} · {item.leftLabel} {solved ? "✓" : ""}
              </button>
            );
          })}
        </div>
      </div>

      <div
        style={{
          padding: "14px",
          background: "#09111f",
          border: "1px solid #1e293b",
          borderRadius: "8px",
          marginBottom: "12px",
        }}
      >
        <span
          style={{
            display: "inline-block",
            padding: "2px 8px",
            borderRadius: "999px",
            fontSize: "11.5px",
            fontWeight: 700,
            background: "#1e293b",
            color: "#fde047",
            marginBottom: "8px",
          }}
        >
          {current.kindLabel}
        </span>

        <div style={{ fontSize: "18px", fontWeight: 700, marginBottom: "12px" }}>
          <code>{current.leftLabel}</code> → <code>?{current.targetSym}</code> +{" "}
          <code>{current.knownRightLabel}</code>
        </div>

        <div style={{ display: "flex", flexWrap: "wrap", gap: "12px", alignItems: "flex-end" }}>
          <label style={{ fontSize: "13px", fontWeight: 600 }}>
            Số khối A của hạt {current.targetSym}:
            <input
              type="number"
              value={valA}
              onChange={(e) =>
                setState((prev) => ({
                  ...prev,
                  inputsA: { ...prev.inputsA, [current.id]: e.target.value },
                }))
              }
              style={{
                display: "block",
                marginTop: "4px",
                padding: "7px 10px",
                width: "130px",
                background: "#1e293b",
                color: "#fff",
                border: "1px solid #475569",
                borderRadius: "6px",
              }}
            />
          </label>
          <label style={{ fontSize: "13px", fontWeight: 600 }}>
            Điện tích Z của hạt {current.targetSym}:
            <input
              type="number"
              value={valZ}
              onChange={(e) =>
                setState((prev) => ({
                  ...prev,
                  inputsZ: { ...prev.inputsZ, [current.id]: e.target.value },
                }))
              }
              style={{
                display: "block",
                marginTop: "4px",
                padding: "7px 10px",
                width: "130px",
                background: "#1e293b",
                color: "#fff",
                border: "1px solid #475569",
                borderRadius: "6px",
              }}
            />
          </label>
          <button
            type="button"
            className={`${styles.cdsBtn} ${styles.cdsBtnPrimary} ${styles.cdsBtnSmall}`}
            onClick={() => {
              if (!isCurrentExact) return;
              const nextSolved = state.solvedIds.includes(current.id)
                ? state.solvedIds
                : [...state.solvedIds, current.id];
              setState((prev) => ({ ...prev, solvedIds: nextSolved }));
              if (nextSolved.length >= 2) {
                onProgress?.(true);
              }
            }}
          >
            Kiểm tra ∑A &amp; ∑Z
          </button>
        </div>

        {(valA !== "" || valZ !== "") && (
          <p
            role="status"
            style={{
              margin: "10px 0 0",
              fontSize: "13px",
              fontWeight: 600,
              color: isCurrentExact ? "#4ade80" : "#fca5a5",
            }}
          >
            {isCurrentExact ? (
              <>
                ✓ Chính xác! Hạt tạo thành là{" "}
                <Nuclide sym={current.targetSym} a={current.targetA} z={current.targetZ} /> — bảo toàn cả số khối A lẫn điện tích Z.
              </>
            ) : (
              "Kiểm tra lại tổng chỉ số trên ∑A và tổng chỉ số dưới ∑Z ở hai vế (lưu ý electron β⁻ có A = 0, Z = −1; neutron có A = 1, Z = 0)."
            )}
          </p>
        )}
      </div>
    </div>
  );
}
