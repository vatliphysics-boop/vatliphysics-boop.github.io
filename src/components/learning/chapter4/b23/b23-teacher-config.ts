"use client";

import { useCallback, useState, useSyncExternalStore } from "react";

export type B23VideoModeChoice = "both" | "anim2d" | "webmp4";
export type B23StageKey = "before" | "period1" | "period2a" | "period2b" | "after";

export interface B23TeacherPersonalizationConfig {
  readonly presetId: "bang3_all" | "bang3_paper" | "focus_3d" | "light_2d" | "custom";
  // Bước 1: Trước giờ học (25–30 phút)
  readonly videoChoice: B23VideoModeChoice;
  readonly prePrediction: boolean;
  readonly preAlphaBeta: boolean;
  readonly preGeiger3D: boolean;
  readonly preCheckpoint: boolean;
  readonly preQuiz6: boolean;
  // Bước 2: Trên lớp – Tiết 1 (45 phút)
  readonly p1HalfLife3D: boolean;
  readonly p1MultiRunLab: boolean;
  // Bước 3A & 3B: Trên lớp – Tiết 2 (45 phút)
  readonly p2QuantExercises: boolean;
  readonly selectedExerciseIds: readonly string[];
  readonly p2RadiationField3D: boolean;
  readonly p2CardSorting: boolean;
  readonly p2Shielding3D: boolean;
  readonly p2SafetyScenarios: boolean;
  readonly selectedScenarioIds: readonly string[];
  // Bước 4: Sau giờ học (15–20 phút)
  readonly afterBranchingQuiz: boolean;
  readonly afterWebInfographic3D: boolean;
  readonly afterSummaryPoster: boolean;
  readonly afterAmsCarbon14_3D: boolean;
  readonly afterReflectionExport: boolean;
}

export const ALL_B23_EXERCISE_IDS = ["e1", "e2", "e3", "e4", "e5"] as const;
export const ALL_B23_SCENARIO_IDS = ["k1", "k2", "k3", "k4", "k5"] as const;

export const DEFAULT_B23_TEACHER_CONFIG: B23TeacherPersonalizationConfig = {
  presetId: "bang3_all",
  videoChoice: "both",
  prePrediction: true,
  preAlphaBeta: true,
  preGeiger3D: true,
  preCheckpoint: true,
  preQuiz6: true,
  p1HalfLife3D: true,
  p1MultiRunLab: true,
  p2QuantExercises: true,
  selectedExerciseIds: [...ALL_B23_EXERCISE_IDS],
  p2RadiationField3D: true,
  p2CardSorting: true,
  p2Shielding3D: true,
  p2SafetyScenarios: true,
  selectedScenarioIds: [...ALL_B23_SCENARIO_IDS],
  afterBranchingQuiz: true,
  afterWebInfographic3D: true,
  afterSummaryPoster: true,
  afterAmsCarbon14_3D: true,
  afterReflectionExport: true,
};

export const B23_TEACHER_PRESETS: Readonly<
  Record<
    Exclude<B23TeacherPersonalizationConfig["presetId"], "custom">,
    { readonly label: string; readonly desc: string; readonly config: B23TeacherPersonalizationConfig }
  >
> = {
  bang3_all: {
    label: "Đầy đủ Bảng 3 + 5 Trạm 3D/2D Web",
    desc: "Kết hợp trọn vẹn kịch bản Bảng 3 của bài báo với cả 5 trạm thiết bị 3D PBR + 2D sơ đồ nguyên lí và 2 lựa chọn video.",
    config: DEFAULT_B23_TEACHER_CONFIG,
  },
  bang3_paper: {
    label: "Tinh gọn sát Bảng 3 bài báo",
    desc: "Ưu tiên phim hoạt hình 2D 8 phút có câu hỏi nhúng, Alpha/Beta Decay, mô phỏng bán rã nhiều lượt, bài tập H = λN, card sorting, biển báo, quiz phân nhánh, infographic và phản tư.",
    config: {
      ...DEFAULT_B23_TEACHER_CONFIG,
      presetId: "bang3_paper",
      videoChoice: "anim2d",
      preGeiger3D: false,
      afterAmsCarbon14_3D: false,
    },
  },
  focus_3d: {
    label: "Trọng tâm Thí nghiệm 3D PBR trên lớp",
    desc: "Tập trung khai thác sâu 5 trạm thiết bị 3D PBR + 2D sơ đồ nguyên lí (Ống đếm GM, Tháp chì bán rã, Vùng trường tách tia, Bàn che chắn 1/r², Hệ AMS C-14) kèm video sẵn trong web.",
    config: {
      ...DEFAULT_B23_TEACHER_CONFIG,
      presetId: "focus_3d",
      videoChoice: "webmp4",
      p1MultiRunLab: true,
      selectedExerciseIds: ["e1", "e4", "e5"],
      selectedScenarioIds: ["k1", "k2", "k3"],
    },
  },
  light_2d: {
    label: "Gọn nhẹ 2D (máy cấu hình thấp / tiết ngắn)",
    desc: "Dùng phim hoạt hình 2D, mô phỏng 2D nhiều lượt, 3 bài tập cốt lõi, card sorting, tình huống an toàn, quiz phân nhánh và infographic 1 trang.",
    config: {
      ...DEFAULT_B23_TEACHER_CONFIG,
      presetId: "light_2d",
      videoChoice: "anim2d",
      preGeiger3D: false,
      p1HalfLife3D: false,
      p2RadiationField3D: false,
      p2Shielding3D: false,
      afterWebInfographic3D: false,
      afterAmsCarbon14_3D: false,
      selectedExerciseIds: ["e1", "e2", "e5"],
      selectedScenarioIds: ["k1", "k2", "k4"],
    },
  },
};

export const B23_TEACHER_CONFIG_KEY = "physics-b23-teacher-personalization-v1";
const B23_CONFIG_EVENT = "b23-teacher-config-changed";

const BOOL_KEYS: readonly (keyof B23TeacherPersonalizationConfig)[] = [
  "prePrediction",
  "preAlphaBeta",
  "preGeiger3D",
  "preCheckpoint",
  "preQuiz6",
  "p1HalfLife3D",
  "p1MultiRunLab",
  "p2QuantExercises",
  "p2RadiationField3D",
  "p2CardSorting",
  "p2Shielding3D",
  "p2SafetyScenarios",
  "afterBranchingQuiz",
  "afterWebInfographic3D",
  "afterSummaryPoster",
  "afterAmsCarbon14_3D",
  "afterReflectionExport",
];

export function encodeB23ConfigParam(cfg: B23TeacherPersonalizationConfig): string {
  const vChar = cfg.videoChoice === "anim2d" ? "a" : cfg.videoChoice === "webmp4" ? "w" : "b";
  let bits = 0;
  BOOL_KEYS.forEach((k, idx) => {
    if (cfg[k]) bits |= 1 << idx;
  });
  const ex = cfg.selectedExerciseIds.join(".");
  const sc = cfg.selectedScenarioIds.join(".");
  return `${vChar}-${bits.toString(36)}-${ex}-${sc}`;
}

export function decodeB23ConfigParam(param: string | null): B23TeacherPersonalizationConfig | null {
  if (!param) return null;
  const parts = param.trim().split("-");
  if (parts.length < 2) return null;
  const [vChar, bitStr, exStr, scStr] = parts;
  const bits = Number.parseInt(bitStr ?? "", 36);
  if (!Number.isFinite(bits)) return null;
  const videoChoice: B23VideoModeChoice =
    vChar === "a" ? "anim2d" : vChar === "w" ? "webmp4" : "both";
  const next: Record<string, unknown> = {
    ...DEFAULT_B23_TEACHER_CONFIG,
    presetId: "custom",
    videoChoice,
  };
  BOOL_KEYS.forEach((k, idx) => {
    next[k] = Boolean(bits & (1 << idx));
  });
  if (exStr) {
    const validEx = exStr
      .split(".")
      .filter((id) => (ALL_B23_EXERCISE_IDS as readonly string[]).includes(id));
    if (validEx.length > 0) next.selectedExerciseIds = validEx;
  }
  if (scStr) {
    const validSc = scStr
      .split(".")
      .filter((id) => (ALL_B23_SCENARIO_IDS as readonly string[]).includes(id));
    if (validSc.length > 0) next.selectedScenarioIds = validSc;
  }
  return next as unknown as B23TeacherPersonalizationConfig;
}

export function parseB23TeacherConfig(raw: string): B23TeacherPersonalizationConfig {
  if (!raw) return DEFAULT_B23_TEACHER_CONFIG;
  try {
    const parsed = JSON.parse(raw) as Partial<B23TeacherPersonalizationConfig>;
    if (!parsed || typeof parsed !== "object") return DEFAULT_B23_TEACHER_CONFIG;
    const videoChoice: B23VideoModeChoice =
      parsed.videoChoice === "anim2d" || parsed.videoChoice === "webmp4"
        ? parsed.videoChoice
        : "both";
    const ex = Array.isArray(parsed.selectedExerciseIds)
      ? parsed.selectedExerciseIds.filter((x): x is string =>
          (ALL_B23_EXERCISE_IDS as readonly string[]).includes(String(x)),
        )
      : [...ALL_B23_EXERCISE_IDS];
    const sc = Array.isArray(parsed.selectedScenarioIds)
      ? parsed.selectedScenarioIds.filter((x): x is string =>
          (ALL_B23_SCENARIO_IDS as readonly string[]).includes(String(x)),
        )
      : [...ALL_B23_SCENARIO_IDS];

    return {
      presetId:
        parsed.presetId === "bang3_all" ||
        parsed.presetId === "bang3_paper" ||
        parsed.presetId === "focus_3d" ||
        parsed.presetId === "light_2d"
          ? parsed.presetId
          : "custom",
      videoChoice,
      prePrediction: parsed.prePrediction ?? true,
      preAlphaBeta: parsed.preAlphaBeta ?? true,
      preGeiger3D: parsed.preGeiger3D ?? true,
      preCheckpoint: parsed.preCheckpoint ?? true,
      preQuiz6: parsed.preQuiz6 ?? true,
      p1HalfLife3D: parsed.p1HalfLife3D ?? true,
      p1MultiRunLab: parsed.p1MultiRunLab ?? true,
      p2QuantExercises: parsed.p2QuantExercises ?? true,
      selectedExerciseIds: ex.length > 0 ? ex : [...ALL_B23_EXERCISE_IDS],
      p2RadiationField3D: parsed.p2RadiationField3D ?? true,
      p2CardSorting: parsed.p2CardSorting ?? true,
      p2Shielding3D: parsed.p2Shielding3D ?? true,
      p2SafetyScenarios: parsed.p2SafetyScenarios ?? true,
      selectedScenarioIds: sc.length > 0 ? sc : [...ALL_B23_SCENARIO_IDS],
      afterBranchingQuiz: parsed.afterBranchingQuiz ?? true,
      afterWebInfographic3D: parsed.afterWebInfographic3D ?? true,
      afterSummaryPoster: parsed.afterSummaryPoster ?? true,
      afterAmsCarbon14_3D: parsed.afterAmsCarbon14_3D ?? true,
      afterReflectionExport: parsed.afterReflectionExport ?? true,
    };
  } catch {
    return DEFAULT_B23_TEACHER_CONFIG;
  }
}

function subscribeConfig(cb: () => void) {
  window.addEventListener("storage", cb);
  window.addEventListener(B23_CONFIG_EVENT, cb);
  return () => {
    window.removeEventListener("storage", cb);
    window.removeEventListener(B23_CONFIG_EVENT, cb);
  };
}

const getServerRaw = () => "";

export function saveB23TeacherConfig(next: B23TeacherPersonalizationConfig): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(B23_TEACHER_CONFIG_KEY, JSON.stringify(next));
    window.dispatchEvent(new Event(B23_CONFIG_EVENT));
  } catch {
    // Ignore storage quota errors
  }
}

export function useB23TeacherConfig() {
  const raw = useSyncExternalStore(
    subscribeConfig,
    useCallback(() => {
      if (typeof window === "undefined") return "";
      const urlParam = new URLSearchParams(window.location.search).get("b23cfg");
      if (urlParam) {
        const fromUrl = decodeB23ConfigParam(urlParam);
        if (fromUrl) return JSON.stringify(fromUrl);
      }
      try {
        return window.localStorage.getItem(B23_TEACHER_CONFIG_KEY) ?? "";
      } catch {
        return "";
      }
    }, []),
    getServerRaw,
  );

  const config = parseB23TeacherConfig(raw);

  const updateConfig = useCallback(
    (patch: Partial<B23TeacherPersonalizationConfig>) => {
      const current = parseB23TeacherConfig(
        typeof window !== "undefined"
          ? window.localStorage.getItem(B23_TEACHER_CONFIG_KEY) ?? raw
          : raw,
      );
      const merged: B23TeacherPersonalizationConfig = {
        ...current,
        ...patch,
        presetId: patch.presetId ?? "custom",
      };
      saveB23TeacherConfig(merged);
    },
    [raw],
  );

  const applyPreset = useCallback(
    (presetId: Exclude<B23TeacherPersonalizationConfig["presetId"], "custom">) => {
      saveB23TeacherConfig(B23_TEACHER_PRESETS[presetId].config);
    },
    [],
  );

  return { config, updateConfig, applyPreset };
}

export function useB23StepOpen(defaultOpen = false) {
  return useState(defaultOpen);
}
