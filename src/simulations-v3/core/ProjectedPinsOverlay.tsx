"use client";

import type { ResolvedScreenPin } from "./pin-projection";

export function ProjectedPinsOverlay({
  apparatusId,
  pins,
  selectedPartId,
  onSelectPart,
}: {
  readonly apparatusId: string;
  readonly pins: readonly ResolvedScreenPin[];
  readonly selectedPartId: string | null;
  readonly onSelectPart: (partId: string | null) => void;
}) {
  if (!pins.length) return null;

  return (
    <div
      data-testid={`v3-projected-pins-${apparatusId}`}
      style={{
        position: "absolute",
        inset: 0,
        pointerEvents: "none",
        overflow: "hidden",
        zIndex: 4,
      }}
    >
      <svg
        width="100%"
        height="100%"
        style={{ position: "absolute", inset: 0, pointerEvents: "none" }}
        aria-hidden="true"
      >
        {pins.map((pin) => {
          const isSel = pin.id === selectedPartId;
          return (
            <g key={`leader-${pin.id}`}>
              <line
                x1={pin.anchorX}
                y1={pin.anchorY}
                x2={pin.boxX}
                y2={pin.boxY}
                stroke={isSel ? "#22d3ee" : pin.accent}
                strokeWidth={isSel ? 1.8 : 1.15}
                strokeDasharray={isSel ? undefined : "3 2"}
                opacity={isSel ? 0.95 : 0.72}
              />
              <circle
                cx={pin.anchorX}
                cy={pin.anchorY}
                r={isSel ? 4.2 : 3.1}
                fill={isSel ? "#22d3ee" : pin.accent}
                stroke="#0f172a"
                strokeWidth={1.2}
              />
            </g>
          );
        })}
      </svg>

      {pins.map((pin) => {
        const isSel = pin.id === selectedPartId;
        const text = pin.code ? `${pin.code} · ${pin.label}` : pin.label;
        return (
          <button
            key={pin.id}
            type="button"
            data-testid={`v3-pin-${apparatusId}-${pin.id}`}
            data-3d-pin={pin.code ?? pin.id}
            onClick={() => onSelectPart(isSel ? null : pin.id)}
            style={{
              position: "absolute",
              left: `${pin.boxX}px`,
              top: `${pin.boxY}px`,
              transform: "translate(-50%, -50%)",
              pointerEvents: "auto",
              display: "inline-flex",
              alignItems: "center",
              gap: "5px",
              padding: "3px 8px",
              borderRadius: "999px",
              border: isSel ? "1.8px solid #22d3ee" : `1px solid ${pin.accent}`,
              background: isSel ? "rgba(8, 47, 73, 0.95)" : "rgba(15, 23, 42, 0.88)",
              color: "#f8fafc",
              fontSize: "11px",
              fontWeight: 700,
              whiteSpace: "nowrap",
              cursor: "pointer",
              boxShadow: "0 2px 8px rgba(0, 0, 0, 0.45)",
            }}
          >
            <span
              style={{
                width: "6.5px",
                height: "6.5px",
                borderRadius: "50%",
                background: pin.accent,
                flexShrink: 0,
              }}
            />
            <span>{text}</span>
          </button>
        );
      })}
    </div>
  );
}
