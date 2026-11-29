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
    description:
      "Toàn cảnh tháp chì phân tầng có cửa kính chì quan sát, đầu dò GM cửa sổ đáy, cáp BNC và máy đếm Scaler – Băng ghi H(t)",
    position: [0.15, 2.85, 8.9],
    target: [0.05, 0.1, 0],
    fov: 40,
  },
  {
    mode: "lead_castle",
    label: "Mặt cắt buồng chì & mẫu",
    badge: "N₀ hạt",
    description: "Cận cảnh tinh thể mẫu phóng xạ mạng 3D trên chén đồng bên trong tháp chì phân tầng",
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
    nameVi: "Tinh thể mẫu đồng vị & Chén giữ mẫu (N₀ hạt)",
    nameEn: "3D Isotope Sample Crystal & Planchet Holder",
    category: "source",
    pinCode: "N₀",
    pinLabel: "Mẫu đồng vị N₀ hạt",
    pinAccent: "#fb923c",
    anchor3D: [-2.05, -0.68, 0],
    explodedOffset: [-1.35, -0.38, 0.75],
    inspectCameraOffset: [1.35, 0.95, 2.8],
    materialVi:
      "Chén mẫu đồng thau mạ vàng định tâm dưới đầu dò, chứa tinh thể đồng vị phóng xạ gồm N₀ hạt nhân mẹ.",
    role: "Tập hợp hàng trăm hạt nhân mẹ trong buồng chì; từng hạt phân rã ngẫu nhiên độc lập nhưng cả quần thể tuân theo định luật hàm mũ N(t) = N₀·2^(−t/T).",
    whatIfRemovedVi:
      "Buồng đo trống rỗng, đầu dò GM chỉ còn đếm lác đác vài xung phông bức xạ tự nhiên và không có đường cong bán rã.",
  },
  {
    id: "lead-castle",
    nameVi: "Tháp chì xếp vòng ngàm chữ V (Lead Castle)",
    nameEn: "Interlocking Lead Shield Castle & Leaded Viewport",
    category: "collimator",
    pinCode: "Pb",
    pinLabel: "Tháp chì giảm phông",
    pinAccent: "#facc15",
    anchor3D: [-2.05, -0.15, 1.15],
    explodedOffset: [-1.15, 0.2, -0.85],
    inspectCameraOffset: [1.8, 1.25, 3.6],
    materialVi:
      "5 tầng vòng chì đúc dày 35 mm có rãnh ngàm chữ V chống lọt tia ở khe nối, tích hợp cửa sổ kính pha chì quan sát.",
    role: "Chặn bức xạ phông môi trường bên ngoài và che chắn an toàn bức xạ phát ra từ mẫu, giúp phép đo N(t), H(t) ở các chu kì muộn (3T, 4T) không bị lấn át bởi nhiễu nền.",
    whatIfRemovedVi:
      "Phông bức xạ tự nhiên bên ngoài lọt vào đầu dò tạo thành đường nền cao, làm sai lệch nghiêm trọng hệ số góc −λ trên đồ thị ln N(t).",
  },
  {
    id: "end-window-gm",
    nameVi: "Ống đếm Geiger–Müller cửa sổ mica đáy",
    nameEn: "Vertical End-Window GM Probe",
    category: "detector",
    pinCode: "GM",
    pinLabel: "Đầu dò GM cửa sổ đáy",
    pinAccent: "#38bdf8",
    anchor3D: [-2.05, 1.05, 0],
    explodedOffset: [-0.25, 1.45, 0],
    inspectCameraOffset: [1.4, 0.95, 3.1],
    materialVi:
      "Ống trụ thép không gỉ chứa khí Ar + halogen áp suất thấp, đáy bịt lá mica mỏng ~2 mg/cm² đối diện trực tiếp chén mẫu.",
    role: "Đặt thẳng đứng ngay phía trên chén mẫu với góc khối cố định để chuyển mỗi hạt phóng xạ lọt vào thành một xung điện đếm được.",
    whatIfRemovedVi:
      "Các hạt nhân mẹ vẫn phân rã theo chu kì bán rã T nhưng không có cảm biến biến đổi sự kiện phân rã thành tín hiệu điện.",
  },
  {
    id: "bnc-signal-link",
    nameVi: "Cáp đồng trục cao áp & tín hiệu BNC",
    nameEn: "HV & Signal Coaxial BNC Cable",
    category: "structure",
    pinCode: "BNC",
    pinLabel: "Cáp đồng trục BNC",
    pinAccent: "#22d3ee",
    anchor3D: [-0.55, 1.35, 0.65],
    explodedOffset: [0.15, 0.95, 0.85],
    inspectCameraOffset: [1.3, 1.05, 3.2],
    materialVi:
      "Cáp đồng trục RG-59 bọc lưới đồng chống nhiễu kèm hai đầu khóa lưỡi lê BNC mạ niken.",
    role: "Dẫn thế phân cực cao áp ổn định cho dây Anode đầu dò GM và truyền xung đếm nguyên vẹn sang máy đếm Scaler-Timer.",
    whatIfRemovedVi:
      "Đứt liên kết điện giữa đầu dò GM trong tháp chì và máy đếm số Scaler đặt bên ngoài.",
  },
  {
    id: "digital-scaler",
    nameVi: "Đồng hồ đếm xung Scaler-Timer & Hoạt độ kế Bq",
    nameEn: "Real-Time Digital Scaler-Timer & Bq Activity Meter",
    category: "measurement",
    pinCode: "Bq",
    pinLabel: "Đồng hồ Scaler H(t)",
    pinAccent: "#34d399",
    anchor3D: [1.42, -0.15, 0.85],
    explodedOffset: [1.15, -0.35, 0.65],
    inspectCameraOffset: [0.35, 0.95, 3.8],
    materialVi:
      "Khối đếm xung tốc độ cao tích hợp bộ định thời thạch anh và vi xử lí tính toán hoạt độ H(t) = λN(t) theo đơn vị Becquerel (Bq).",
    role: "Hiển thị đồng thời thời gian trôi qua t (kèm tỉ số t/T), số hạt còn lại N(t) và độ phóng xạ H(t) = H₀·2^(−t/T) (Bq).",
    whatIfRemovedVi:
      "Không định lượng được tức thời độ phóng xạ H(t) (số phân rã/giây) tại từng thời điểm khảo sát.",
  },
  {
    id: "nt-ht-recorder",
    nameVi: "Băng ghi đồ thị N(t), H(t) & ln N(t) thời gian thực",
    nameEn: "Real-Time Exponential & Semi-Log Decay Recorder",
    category: "measurement",
    pinCode: "ln N",
    pinLabel: "Băng ghi mũ 2^(−t/T)",
    pinAccent: "#4ade80",
    anchor3D: [2.95, 1.15, 0.6],
    explodedOffset: [1.55, 0.65, -0.35],
    inspectCameraOffset: [0.35, 0.95, 3.8],
    materialVi:
      "Màn hình đồ họa độ phân giải cao tự động vẽ đường cong thực nghiệm chồng lên hàm mũ lý thuyết qua các mốc 0, T, 2T, 3T, 4T.",
    role: "Đối chiếu trực quan sự hội tụ của quần thể hạt phân rã ngẫu nhiên về đường cong mũ N(t) = N₀·2^(−t/T) và đường thẳng bán lôgarit.",
    whatIfRemovedVi:
      "Học sinh chỉ thấy con số nhảy tức thời mà khó nhận ra quy luật giảm một nửa đều đặn sau mỗi chu kì bán rã T.",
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
