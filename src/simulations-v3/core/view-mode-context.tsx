"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import { normalizeViewModality, type ApparatusViewModality } from "./types";

export const PREFERRED_MODALITY_STORAGE_KEY = "v3:preferred-view-modality";
const MODALITY_CHANGE_EVENT = "v3-modality-changed";

interface ModalityContextValue {
  readonly urlInitialView?: ApparatusViewModality;
  readonly isolatedView?: ApparatusViewModality;
  readonly setIsolatedView?: (next: ApparatusViewModality) => void;
}

const ModalityContext = createContext<ModalityContextValue>({});

export function ApparatusViewModeProvider({
  initialView,
  isolated = false,
  children,
}: {
  readonly initialView?: string | null;
  readonly isolated?: boolean;
  readonly children: ReactNode;
}) {
  const parsed = useMemo(
    () => (initialView ? normalizeViewModality(initialView) : undefined),
    [initialView],
  );
  const [localView, setLocalView] = useState<ApparatusViewModality>(parsed ?? "3d");
  const value = useMemo<ModalityContextValue>(
    () =>
      isolated
        ? {
            urlInitialView: parsed,
            isolatedView: localView,
            setIsolatedView: setLocalView,
          }
        : { urlInitialView: parsed },
    [isolated, localView, parsed],
  );
  return <ModalityContext.Provider value={value}>{children}</ModalityContext.Provider>;
}

function subscribeModality(listener: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  window.addEventListener("storage", listener);
  window.addEventListener("popstate", listener);
  window.addEventListener(MODALITY_CHANGE_EVENT, listener);
  return () => {
    window.removeEventListener("storage", listener);
    window.removeEventListener("popstate", listener);
    window.removeEventListener(MODALITY_CHANGE_EVENT, listener);
  };
}

function readClientModalitySnapshot(fallback?: ApparatusViewModality): ApparatusViewModality {
  if (typeof window === "undefined") return fallback ?? "3d";
  try {
    const sp = new URLSearchParams(window.location.search);
    const urlView = sp.get("view");
    if (urlView) return normalizeViewModality(urlView);
    const stored = window.localStorage.getItem(PREFERRED_MODALITY_STORAGE_KEY);
    if (stored) return normalizeViewModality(stored);
  } catch {
    // ignore storage restriction
  }
  return fallback ?? "3d";
}

/**
 * Shared Dual-Modality hook (`3d` | `2d` | `split`).
 * Syncs URL `?view=3d|2d|split` + `localStorage` preference instantaneously
 * without reloading the page or resetting active physics state.
 */
export function useSharedViewModality(
  defaultView?: ApparatusViewModality,
): readonly [ApparatusViewModality, (next: ApparatusViewModality) => void] {
  const ctx = useContext(ModalityContext);
  const effectiveDefault = ctx.urlInitialView ?? defaultView ?? "3d";

  const sharedViewMode = useSyncExternalStore(
    subscribeModality,
    () => readClientModalitySnapshot(effectiveDefault),
    () => effectiveDefault,
  );

  const setSharedViewMode = useCallback((next: ApparatusViewModality) => {
    if (typeof window === "undefined") return;
    try {
      window.localStorage.setItem(PREFERRED_MODALITY_STORAGE_KEY, next);
    } catch {
      // ignore
    }
    try {
      const url = new URL(window.location.href);
      url.searchParams.set("view", next);
      window.history.replaceState(window.history.state, "", url.toString());
    } catch {
      // ignore
    }
    window.dispatchEvent(new Event(MODALITY_CHANGE_EVENT));
  }, []);

  if (ctx.isolatedView !== undefined && ctx.setIsolatedView) {
    return [ctx.isolatedView, ctx.setIsolatedView] as const;
  }

  return [sharedViewMode, setSharedViewMode] as const;
}

export function DualModalityModeBar({
  apparatusId,
  viewMode,
  onViewModeChange,
  webglAvailable,
  onRetryWebGL,
}: {
  readonly apparatusId: string;
  readonly viewMode: ApparatusViewModality;
  readonly onViewModeChange: (mode: ApparatusViewModality) => void;
  readonly webglAvailable: boolean;
  readonly onRetryWebGL?: () => void;
}) {
  const tabs: readonly { mode: ApparatusViewModality; label: string; badge: string }[] = [
    { mode: "3d", label: "Mô hình Thiết bị 3D", badge: "PBR 3D" },
    { mode: "2d", label: "Sơ đồ Nguyên lí 2D", badge: "SGK 2D" },
    { mode: "split", label: "Đối chiếu 3D + 2D", badge: "Song song" },
  ];

  const showWebGLNotice = !webglAvailable && (viewMode === "3d" || viewMode === "split");

  return (
    <div style={{ display: "grid", gap: "8px" }}>
      <div
        role="tablist"
        aria-label="Chuyển đổi loại học liệu mô phỏng 3D và 2D"
        data-testid={`v3-modality-bar-${apparatusId}`}
        style={{
          display: "flex",
          flexWrap: "wrap",
          alignItems: "center",
          justifyContent: "space-between",
          gap: "8px",
          padding: "8px 12px",
          background: "#091122",
          border: "1px solid #1e3a5f",
          borderRadius: "10px",
        }}
      >
        <span style={{ fontSize: "12px", fontWeight: 700, color: "#93c5fd" }}>
          Học liệu kép (giữ nguyên dữ liệu đo khi chuyển đổi):
        </span>

        <div style={{ display: "flex", flexWrap: "wrap", gap: "6px" }}>
          {tabs.map((tab) => {
            const active = viewMode === tab.mode;
            return (
              <button
                key={tab.mode}
                type="button"
                role="tab"
                aria-selected={active}
                data-testid={`v3-mode-${apparatusId}-${tab.mode}`}
                data-modality-tab={tab.mode}
                onClick={() => onViewModeChange(tab.mode)}
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "6px",
                  padding: "6px 12px",
                  borderRadius: "7px",
                  fontSize: "12.5px",
                  fontWeight: active ? 800 : 600,
                  cursor: "pointer",
                  border: active ? "1.5px solid #38bdf8" : "1px solid #334155",
                  background: active ? "#0284c7" : "#1e293b",
                  color: "#f8fafc",
                }}
              >
                <span>{tab.label}</span>
                <span
                  style={{
                    fontSize: "10.5px",
                    padding: "1px 6px",
                    borderRadius: "999px",
                    background: active ? "rgba(15, 23, 42, 0.45)" : "rgba(15, 23, 42, 0.7)",
                    color: active ? "#e0f2fe" : "#94a3b8",
                  }}
                >
                  {tab.badge}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {showWebGLNotice && (
        <div
          role="alert"
          data-testid={`v3-webgl-unavailable-banner-${apparatusId}`}
          style={{
            display: "flex",
            flexWrap: "wrap",
            alignItems: "center",
            justifyContent: "space-between",
            gap: "10px",
            padding: "10px 14px",
            borderRadius: "8px",
            background: "rgba(120, 53, 15, 0.28)",
            border: "1px solid #f59e0b",
            color: "#fef3c7",
            fontSize: "12.5px",
          }}
        >
          <div>
            <strong>Trình duyệt hiện chưa khởi tạo được ngữ cảnh đồ họa 3D (WebGL):</strong> Hệ thống tự động hiển thị{" "}
            <strong>Sơ đồ Nguyên lí 2D tương tác</strong> dùng chung bộ giải vật lí để không gián đoạn bài học.
          </div>
          <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
            {onRetryWebGL && (
              <button
                type="button"
                data-testid={`v3-retry-webgl-${apparatusId}`}
                onClick={onRetryWebGL}
                style={{
                  padding: "5px 10px",
                  borderRadius: "6px",
                  border: "1px solid #fbbf24",
                  background: "#78350f",
                  color: "#ffffff",
                  fontSize: "12px",
                  fontWeight: 700,
                  cursor: "pointer",
                }}
              >
                ↻ Thử bật lại 3D
              </button>
            )}
            <button
              type="button"
              onClick={() => onViewModeChange("2d")}
              style={{
                padding: "5px 10px",
                borderRadius: "6px",
                border: "1px solid #10b981",
                background: "#065f46",
                color: "#ffffff",
                fontSize: "12px",
                fontWeight: 700,
                cursor: "pointer",
              }}
            >
              Chuyển sang tab Sơ đồ 2D
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
