"use client";

import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { loadStudentNotebook } from "@/lib/chapter4-lessons";
import { usePersistedLabState } from "@/lib/use-persisted-lab-state";
import {
  getBlackettStageAtProgress,
  type BlackettRunMode,
} from "../../physics/blackett-engine";
import { BlackettControlsAndInquiry } from "./BlackettControlsAndInquiry";
import { BlackettStageViewport } from "./BlackettStageViewport";
import {
  BLACKETT_V3_STORAGE_KEY,
  INITIAL_BLACKETT_V3_STATE,
  parseBlackettV3State,
} from "./parts";

function subscribeStorage(cb: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  const handler = () => cb();
  window.addEventListener("storage", handler);
  window.addEventListener("chapter4-storage-changed", handler);
  return () => {
    window.removeEventListener("storage", handler);
    window.removeEventListener("chapter4-storage-changed", handler);
  };
}

function getB22NotebookLockedSnap(): boolean {
  if (typeof window === "undefined") return false;
  const nb = loadStudentNotebook("B22");
  return Boolean((nb.initialPredictionChoice ?? nb.preClassPredictionChoice ?? "").trim());
}

const SERVER_LOCKED_SNAP = () => false;

export interface BlackettApparatusV3Props {
  /** Khi nhúng trong Pha 1 (/hoc-lieu/truc-quan?bai=B22), trạng thái khóa dự đoán lấy trực tiếp từ sổ tay Pha 1 */
  readonly externalPredictionLocked?: boolean;
  /** Khi nhúng trong Pha 1, phần giải thích đặt ngay sau Bước Khóa dự đoán của Pha 1 nên ẩn khối dự đoán độc lập */
  readonly hideStandalonePrediction?: boolean;
  /** Ẩn thẻ đối chiếu Hình 22.1 – 22.2 nội bộ nếu trang cha đã hiển thị riêng */
  readonly hideBuiltInComparisonCards?: boolean;
  readonly onRunsObservedChange?: (status: {
    readonly hasRunStraight: boolean;
    readonly hasRunYFork: boolean;
  }) => void;
}

export function BlackettApparatusV3({
  externalPredictionLocked,
  hideStandalonePrediction = false,
  hideBuiltInComparisonCards = false,
  onRunsObservedChange,
}: BlackettApparatusV3Props) {
  const rootRef = useRef<HTMLDivElement>(null);

  const [state, setState] = usePersistedLabState(
    BLACKETT_V3_STORAGE_KEY,
    INITIAL_BLACKETT_V3_STATE,
    parseBlackettV3State,
  );

  const {
    cameraMode,
    cutaway,
    selectedPartId,
    activeRun,
    completedRuns,
    standalonePredictionLocked,
  } = state;

  const notebookLocked = useSyncExternalStore(
    subscribeStorage,
    getB22NotebookLockedSnap,
    SERVER_LOCKED_SNAP,
  );
  const identitiesUnlocked =
    externalPredictionLocked !== undefined
      ? externalPredictionLocked
      : notebookLocked || standalonePredictionLocked;

  const [progress, setProgress] = useState<number>(1);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [showPartPins, setShowPartPins] = useState<boolean>(true);
  const [isHiddenAncestor, setIsHiddenAncestor] = useState<boolean>(false);

  const progressRef = useRef(progress);
  useEffect(() => {
    progressRef.current = progress;
  }, [progress]);

  const hasRunStraight = completedRuns.includes("straight");
  const hasRunYFork = completedRuns.includes("y_fork");

  useEffect(() => {
    onRunsObservedChange?.({ hasRunStraight, hasRunYFork });
  }, [hasRunStraight, hasRunYFork, onRunsObservedChange]);

  // Watch ancestor [hidden] so GPU context releases cleanly when switching lesson tabs
  useEffect(() => {
    const el = rootRef.current;
    if (!el || typeof MutationObserver === "undefined") return;
    const checkHidden = () => {
      setIsHiddenAncestor(Boolean(el.closest("[hidden]")));
    };
    checkHidden();
    const obs = new MutationObserver(checkHidden);
    obs.observe(document.body, {
      attributes: true,
      subtree: true,
      attributeFilter: ["hidden"],
    });
    return () => obs.disconnect();
  }, []);

  // Playback loop using wall-clock elapsed time (FPS-independent)
  useEffect(() => {
    if (!isPlaying) return;
    const durationMs = activeRun === "straight" ? 2100 : 3300;
    const startTs = performance.now();
    const startProg = progressRef.current >= 0.995 ? 0 : progressRef.current;
    let raf = 0;

    const step = (now: number) => {
      const elapsed = Math.max(0, now - startTs);
      const next = Math.min(1, startProg + elapsed / durationMs);
      progressRef.current = next;
      setProgress(next);

      if (next >= 1) {
        setIsPlaying(false);
        setState((prev) => ({
          ...prev,
          completedRuns: prev.completedRuns.includes(prev.activeRun)
            ? prev.completedRuns
            : [...prev.completedRuns, prev.activeRun],
        }));
        return;
      }
      raf = requestAnimationFrame(step);
    };

    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [isPlaying, activeRun, setState]);

  const startOrReplayRun = useCallback(
    (mode: BlackettRunMode) => {
      setState((prev) => ({ ...prev, activeRun: mode }));
      progressRef.current = 0;
      setProgress(0);
      setIsPlaying(true);
    },
    [setState],
  );

  const showCompletedRunInstant = useCallback(
    (mode: BlackettRunMode) => {
      setIsPlaying(false);
      progressRef.current = 1;
      setProgress(1);
      setState((prev) => ({
        ...prev,
        activeRun: mode,
        completedRuns: prev.completedRuns.includes(mode)
          ? prev.completedRuns
          : [...prev.completedRuns, mode],
      }));
    },
    [setState],
  );

  const stageInfo = useMemo(
    () => getBlackettStageAtProgress(activeRun, progress),
    [activeRun, progress],
  );

  return (
    <div
      ref={rootRef}
      data-testid="blackett-apparatus-v3"
      style={{
        border: "1px solid #cbd5e1",
        borderRadius: "12px",
        background: "#ffffff",
        overflow: "hidden",
        marginBottom: "16px",
      }}
    >
      {/* Top scientific header & model convention note */}
      <div
        style={{
          padding: "12px 16px",
          background: "#0f172a",
          color: "#f8fafc",
          borderBottom: "1px solid #1e293b",
          display: "flex",
          flexWrap: "wrap",
          justifyContent: "space-between",
          alignItems: "center",
          gap: "10px",
        }}
      >
        <div>
          <span
            style={{
              fontSize: "11.5px",
              fontWeight: 700,
              textTransform: "uppercase",
              letterSpacing: "0.05em",
              color: "#38bdf8",
              display: "block",
            }}
          >
            Thiết bị 3D chuẩn V3 · Tư liệu P. M. S. Blackett (1925, Proc. R. Soc. A 107)
          </span>
          <strong style={{ fontSize: "15.5px" }}>
            Buồng sương giãn nở Blackett 3D — Khảo sát vệt thẳng &amp; vết rẽ nhánh chữ Y (Hình 22.2 SGK tr. 96)
          </strong>
        </div>

        <label
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: "6px",
            fontSize: "12.5px",
            color: "#e2e8f0",
            cursor: "pointer",
          }}
        >
          <input
            type="checkbox"
            data-blackett-toggle-pins
            checked={showPartPins}
            onChange={(e) => setShowPartPins(e.target.checked)}
          />
          <span>Hiện nhãn bộ phận 3D</span>
        </label>
      </div>

      {/* Explicit scale & time convention banner */}
      <div
        data-testid="blackett-convention-note"
        style={{
          padding: "8px 14px",
          background: "#fffbeb",
          borderBottom: "1px solid #fde68a",
          fontSize: "12.5px",
          color: "#78350f",
          lineHeight: 1.5,
        }}
      >
        <strong>Quy ước mô hình:</strong> Kích thước vỏ buồng, hành trình giãn đoạn nhiệt pít-tông, bề dày giọt sương ngưng tụ và tốc độ xuất hiện tuần tự các đoạn vệt là <strong>tỉ lệ quy ước trực quan</strong> (trong thực tế phản ứng hạt nhân diễn ra tức thời cỡ <code>10⁻²¹ – 10⁻¹⁸ s</code> và vệt sương dài vài cm được chụp ngay sau cú giãn pít-tông).
      </div>

      {/* Built-in comparison cards */}
      {!hideBuiltInComparisonCards && (
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 260px), 1fr))",
            gap: "10px",
            padding: "12px 14px",
            background: "#f8fafc",
            borderBottom: "1px solid #e2e8f0",
          }}
        >
          <div style={{ padding: "10px 12px", background: "#ffffff", border: "1px solid #cbd5e1", borderRadius: "8px" }}>
            <strong style={{ display: "block", fontSize: "13px", color: "#0f172a", marginBottom: "4px" }}>
              Hình 22.1 SGK (tr. 96) · Sơ đồ thí nghiệm Rutherford (1919)
            </strong>
            <p style={{ margin: 0, fontSize: "12.5px", color: "#334155", lineHeight: 1.5 }}>
              Nguồn <code>P</code> phát hạt α trong bình khí Nitrogen; màn huỳnh quang <code>S</code> và kính hiển vi <code>K</code> đặt bên ngoài chỉ ghi nhận đốm chớp sáng của hạt phóng ra, <strong>chưa quan sát trực tiếp được điểm va chạm</strong>.
            </p>
          </div>
          <div style={{ padding: "10px 12px", background: "#f0f9ff", border: "1px solid #bae6fd", borderRadius: "8px" }}>
            <strong style={{ display: "block", fontSize: "13px", color: "#0369a1", marginBottom: "4px" }}>
              Hình 22.2 SGK (tr. 96) · Ảnh vết buồng sương Blackett (1925)
            </strong>
            <p style={{ margin: 0, fontSize: "12.5px", color: "#0c4a6e", lineHeight: 1.5 }}>
              Chụp qua cửa sổ kính phía trên hơn 23 000 tấm ảnh (~400 000 vệt α): phát hiện các vết chữ Y nơi <strong>vệt α kết thúc tại đỉnh</strong> và chỉ tách làm <strong>2 nhánh</strong> (không có nhánh thứ ba).
            </p>
          </div>
        </div>
      )}

      <BlackettStageViewport
        cameraMode={cameraMode}
        onCameraModeChange={(mode) => setState((prev) => ({ ...prev, cameraMode: mode }))}
        cutaway={cutaway}
        onCutawayChange={(nextCut) => setState((prev) => ({ ...prev, cutaway: nextCut }))}
        selectedPartId={selectedPartId}
        onSelectPart={(pid) => setState((prev) => ({ ...prev, selectedPartId: pid }))}
        activeRun={activeRun}
        progress={progress}
        stageInfo={stageInfo}
        showPartPins={showPartPins}
        identitiesUnlocked={identitiesUnlocked}
        isHiddenAncestor={isHiddenAncestor}
      />

      <BlackettControlsAndInquiry
        state={state}
        setState={setState}
        progress={progress}
        isPlaying={isPlaying}
        onPause={() => setIsPlaying(false)}
        onStartRun={startOrReplayRun}
        onShowInstant={showCompletedRunInstant}
        stageInfo={stageInfo}
        identitiesUnlocked={identitiesUnlocked}
        hideStandalonePrediction={hideStandalonePrediction}
      />
    </div>
  );
}
