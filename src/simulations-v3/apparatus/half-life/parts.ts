/**
 * Component registry, camera presets, and persisted state schema for the 3D Radioactive
 * Half-Life Lead Castle & Scaler-Recorder Apparatus (Bài 23, SGK Vật lí 12 KNTT tr. 107–109).
 */

import type { ApparatusCameraSpec, ApparatusComponent } from "../../core/types";

export type HalfLifeCameraMode =
  | "overview"
  | "lead_castle"
  | "gm_detector"
  | "scaler_recorder";

export const HALF_LIFE_CAMERA_PRESETS: readonly ApparatusCameraSpec<HalfLifeCameraMode>[] = [
  {
    mode: "overview",
    label: "Toàn cảnh bàn đo",
    badge: "360°",
    description: "Toàn cảnh buồng chì phân tầng, đầu dò GM cửa sổ đáy, cáp BNC và máy đếm Scaler – Băng ghi H(t)",
    position: [0.15, 2.85, 8.9],
    target: [0.05, 0.1, 0],
    fov: 40,
  },
  {
    mode: "lead_castle",
    label: "Mặt cắt buồng chì & mẫu",
    badge: "N₀ hạt",
    description: "Cận cảnh tinh thể mẫu phóng xạ mạng 3D bên trong buồng chì phân tầng",
    position: [-2.05, 0.55, 4.35],
    target: [-2.05, -0.42, 0],
    fov: 38,
    autoCutaway: true,
  },
  {
    mode: "gm_detector",
    label: "Đầu dò GM cửa sổ đáy",
    badge: "GM",
    description: "Cận cảnh cửa sổ mica đáy ống đếm Geiger–Müller hứng tia phân rã từ tinh thể mẫu",
    position: [-1.85, 1.55, 4.55],
    target: [-2.05, 0.45, 0],
    fov: 38,
    autoCutaway: true,
  },
  {
    mode: "scaler_recorder",
    label: "Scaler & Băng ghi H(t)",
    badge: "Bq",
    description: "Trực diện máy đếm số Scaler và màn hình ghi đồ thị N(t) / H(t) (Bq) theo thời gian thực",
    position: [2.05, 0.95, 5.15],
    target: [2.05, 0.25, 0],
    fov: 38,
  },
] as const;

export const HALF_LIFE_COMPONENTS: readonly ApparatusComponent[] = [
  {
    id: "sample-crystal",
    nameVi: "Tinh thể mẫu phóng xạ mạng 3D (N₀ hạt)",
    nameEn: "3D Radioactive Sample Crystal Lattice",
    category: "source",
    role: "Tập hợp hàng trăm hạt nhân mẹ đặt trên chén đồng trong buồng chì; từng hạt phân rã ngẫu nhiên nhưng tổng thể tuân theo N(t) = N₀·2^(−t/T).",
  },
  {
    id: "lead-castle",
    nameVi: "Buồng chì che chắn phân tầng (Lead Castle)",
    nameEn: "Interlocking Cutaway Lead Shield Castle",
    category: "collimator",
    role: "Các vòng chì dày xếp chồng ngăn phông bức xạ vũ trụ bên ngoài và che chắn an toàn quanh mẫu phóng xạ.",
  },
  {
    id: "end-window-gm",
    nameVi: "Ống đếm Geiger–Müller cửa sổ đáy",
    nameEn: "Vertical End-Window GM Detector",
    category: "detector",
    role: "Đặt thẳng đứng ngay phía trên mẫu để cửa sổ mica mỏng hứng trực tiếp các hạt bức xạ phát ra mỗi khi hạt nhân mẹ phân rã.",
  },
  {
    id: "bnc-signal-link",
    nameVi: "Dây cáp đồng trục cao áp & tín hiệu BNC",
    nameEn: "HV & Signal Coaxial BNC Cable",
    category: "structure",
    role: "Cấp cao áp phân cực cho dây Anode ống GM và dẫn xung đếm về máy Scaler.",
  },
  {
    id: "digital-scaler",
    nameVi: "Máy đếm xung Scaler & Hoạt độ kế số",
    nameEn: "Digital Scaler & Activity Meter (Bq)",
    category: "measurement",
    role: "Đo tốc độ đếm theo thời gian t và suy ra hoạt độ phóng xạ H(t) = λN(t) = H₀·2^(−t/T) (đơn vị Becquerel, Bq).",
  },
  {
    id: "nt-ht-recorder",
    nameVi: "Băng ghi đồ thị N(t) / H(t) thời gian thực",
    nameEn: "Real-Time Exponential Decay Recorder",
    category: "measurement",
    role: "Vẽ đồng bộ đường cong phân rã mũ qua các mốc chu kì bán rã T, 2T, 3T, 4T cùng nhịp với tinh thể mẫu 3D.",
  },
] as const;

export const B23_HALF_LIFE_V3_STORAGE_KEY = "b23-half-life-v3-state-v1";

export type HalfLifeChartMode = "N" | "H";
export type HalfLifeLatticeCount = 64 | 125 | 216 | 343;

export const HALF_LIFE_LATTICE_OPTIONS: readonly HalfLifeLatticeCount[] = [64, 125, 216, 343] as const;

export interface PersistedHalfLifeV3State {
  readonly cameraMode: HalfLifeCameraMode;
  readonly cutaway: boolean;
  readonly selectedPartId: string | null;
  readonly initialCount: HalfLifeLatticeCount;
  readonly halfLifeSec: number;
  readonly seed: number;
  readonly chartMode: HalfLifeChartMode;
  readonly trackedIndex: number;
  readonly savedTimeSec: number;
  readonly hasObservedDecay: boolean;
  readonly hasChangedParam: boolean;
  readonly quizChoice: number | null;
  readonly quizSubmitted: boolean;
}

export const INITIAL_HALF_LIFE_V3_STATE: PersistedHalfLifeV3State = {
  cameraMode: "overview",
  cutaway: true,
  selectedPartId: null,
  initialCount: 216,
  halfLifeSec: 8,
  seed: 23,
  chartMode: "H",
  trackedIndex: 0,
  savedTimeSec: 0,
  hasObservedDecay: false,
  hasChangedParam: false,
  quizChoice: null,
  quizSubmitted: false,
};

export function parseHalfLifeV3State(
  raw: unknown,
  fallback: PersistedHalfLifeV3State = INITIAL_HALF_LIFE_V3_STATE,
): PersistedHalfLifeV3State {
  if (!raw || typeof raw !== "object") return fallback;
  const o = raw as Record<string, unknown>;
  const cameraMode: HalfLifeCameraMode =
    o.cameraMode === "overview" ||
    o.cameraMode === "lead_castle" ||
    o.cameraMode === "gm_detector" ||
    o.cameraMode === "scaler_recorder"
      ? o.cameraMode
      : fallback.cameraMode;
  const selectedPartId =
    typeof o.selectedPartId === "string" && HALF_LIFE_COMPONENTS.some((c) => c.id === o.selectedPartId)
      ? o.selectedPartId
      : null;
  const initialCount: HalfLifeLatticeCount =
    o.initialCount === 64 ||
    o.initialCount === 125 ||
    o.initialCount === 216 ||
    o.initialCount === 343
      ? o.initialCount
      : fallback.initialCount;
  const halfLifeSec =
    typeof o.halfLifeSec === "number" && Number.isFinite(o.halfLifeSec)
      ? Math.max(4, Math.min(20, Math.round(o.halfLifeSec)))
      : fallback.halfLifeSec;
  const seed =
    typeof o.seed === "number" && Number.isFinite(o.seed) && o.seed >= 1
      ? Math.floor(o.seed)
      : fallback.seed;
  const chartMode: HalfLifeChartMode =
    o.chartMode === "N" || o.chartMode === "H" ? o.chartMode : fallback.chartMode;
  const trackedIndex =
    typeof o.trackedIndex === "number" && Number.isFinite(o.trackedIndex)
      ? Math.max(0, Math.min(initialCount - 1, Math.floor(o.trackedIndex)))
      : 0;
  const maxDuration = halfLifeSec * 4;
  const savedTimeSec =
    typeof o.savedTimeSec === "number" && Number.isFinite(o.savedTimeSec)
      ? Math.max(0, Math.min(maxDuration, Number(o.savedTimeSec)))
      : 0;

  return {
    cameraMode,
    cutaway: typeof o.cutaway === "boolean" ? o.cutaway : fallback.cutaway,
    selectedPartId,
    initialCount,
    halfLifeSec,
    seed,
    chartMode,
    trackedIndex,
    savedTimeSec,
    hasObservedDecay: Boolean(o.hasObservedDecay) || savedTimeSec >= 1,
    hasChangedParam: Boolean(o.hasChangedParam),
    quizChoice:
      typeof o.quizChoice === "number" && [0, 1, 2].includes(o.quizChoice)
        ? o.quizChoice
        : null,
    quizSubmitted: Boolean(o.quizSubmitted),
  };
}

export const HALF_LIFE_QUIZ_OPTIONS = [
  "Sau 2 chu kì bán rã (t = 2T), toàn bộ 100% hạt nhân mẹ đã phân rã hết nên N(2T) = 0 và H(2T) = 0 Bq.",
  "Không thể dự đoán thời điểm phân rã của một hạt nhân riêng lẻ, nhưng với quần thể lớn thì số hạt còn lại N(t) và độ phóng xạ H(t) = λN(t) (Bq) giảm theo quy luật hàm mũ 2^(−t/T) (sau 2T còn 1/4).",
  "Độ phóng xạ H(t) (Bq) không phụ thuộc chu kì bán rã T, chỉ phụ thuộc khối lượng bình chứa.",
] as const;

export const HALF_LIFE_CORRECT_QUIZ_INDEX = 1;
