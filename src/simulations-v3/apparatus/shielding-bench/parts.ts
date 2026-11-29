/**
 * Component registry, camera presets, and persisted state schema for the 3D Optical–Nuclear
 * Radiation Shielding & Safety Bench (`b23_safety`, SGK Vật lí 12 KNTT tr. 109–110).
 */

import { clampParameter, type ApparatusCameraSpec, type ApparatusComponent } from "../../core/types";
import {
  SHIELDING_DISTANCE_CM_SPEC,
  SHIELDING_EXPOSURE_MIN_SPEC,
  SHIELDING_THICKNESS_MM_SPECS,
  type ShieldingAbsorberType,
  type ShieldingSourceId,
} from "../../physics/shielding-bench-engine";

export type ShieldingBenchCameraMode =
  | "overview"
  | "source_filter"
  | "gm_carriage"
  | "survey_meter";

export const SHIELDING_BENCH_CAMERA_PRESETS: readonly ApparatusCameraSpec<ShieldingBenchCameraMode>[] = [
  {
    mode: "overview",
    label: "Toàn cảnh bàn đo",
    badge: "5–100 cm",
    description: "Toàn cảnh thanh ray quang – hạt nhân, hộp nguồn, khay tấm chắn vi kế, xe trượt ống GM và máy đo suất liều",
    position: [0.2, 3.15, 9.8],
    target: [0.15, -0.15, 0],
    fov: 40,
  },
  {
    mode: "source_filter",
    label: "Nguồn & Khay chắn vi kế",
    badge: "e^(−μx)",
    description: "Cận cảnh mặt cắt ổ nguồn ²⁴¹Am / ⁹⁰Sr / ¹³⁷Cs, biển cảnh báo bức xạ và khay vi kế Giấy / Al / Pb",
    position: [-2.85, 1.35, 4.85],
    target: [-3.1, -0.1, 0],
    fov: 38,
    autoCutaway: true,
  },
  {
    mode: "gm_carriage",
    label: "Xe trượt ống GM & Thước d",
    badge: "1/d²",
    description: "Cận cảnh xe trượt mang ống đếm Geiger–Müller dọc thước chia vạch từ 5 cm đến 100 cm",
    position: [0.45, 1.65, 5.4],
    target: [0.15, -0.25, 0],
    fov: 39,
    autoCutaway: true,
  },
  {
    mode: "survey_meter",
    label: "Máy đo suất liều µSv/h",
    badge: "ALARA",
    description: "Trực diện màn hình máy khảo sát suất liều (µSv/h), tốc độ đếm CPM và liều tích lũy D = Ḑ·Δt",
    position: [3.2, 1.15, 4.9],
    target: [3.15, 0.15, 0.3],
    fov: 38,
  },
] as const;

export const SHIELDING_BENCH_COMPONENTS: readonly ApparatusComponent[] = [
  {
    id: "sealed-source-holder",
    nameVi: "Ổ xoay nguồn phóng xạ kín (²⁴¹Am / ⁹⁰Sr / ¹³⁷Cs)",
    nameEn: "Rotary Sealed Source Collimator Drum",
    category: "source",
    role: "Chứa các nguồn chuẩn phát tia α (²⁴¹Am), β⁻ (⁹⁰Sr) hoặc γ (¹³⁷Cs) trong vỏ bọc chì có cửa chuẩn trực hướng dọc trục ray.",
  },
  {
    id: "warning-signs-placard",
    nameVi: "Cặp biển cảnh báo phóng xạ chuẩn SGK & ISO 21482",
    nameEn: "Trefoil & ISO 21482 Supplemental Radiation Signs",
    category: "structure",
    role: "Gồm biển tam giác vàng 3 cánh quạt (cảnh báo khu vực có bức xạ ion hóa) và biển đỏ ISO 21482 (nguồn nguy hiểm chết người — tuyệt đối không tháo mở, tránh xa ngay).",
  },
  {
    id: "micrometer-filter-tray",
    nameVi: "Khay trượt vật chắn kèm thước vi kế (x mm)",
    nameEn: "Micrometer-Measured Sliding Absorber Tray",
    category: "target",
    role: "Đặt tờ giấy (0,1 mm), tấm nhôm Al (3 mm) hoặc gạch chì Pb (10–50 mm) vào chùm tia để đo quy luật suy giảm mũ I = I₀·e^(−μx).",
  },
  {
    id: "optical-nuclear-rail",
    nameVi: "Thanh ray nhôm khắc vạch chuẩn (d = 5 – 100 cm)",
    nameEn: "Graduated Optical–Nuclear Aluminum Rail",
    category: "structure",
    role: "Định tâm nguồn – tấm chắn – đầu dò trên cùng trục và đo chính xác khoảng cách d từ 5 cm đến 100 cm.",
  },
  {
    id: "gm-carriage-probe",
    nameVi: "Xe trượt đầu dò Geiger–Müller & cáp BNC",
    nameEn: "Sliding GM Detector Carriage & Coaxial BNC",
    category: "detector",
    role: "Trượt êm dọc thanh ray để kiểm chứng tầm bay ngắn của tia α trong không khí và quy luật nghịch đảo bình phương khoảng cách I ∝ 1/d².",
  },
  {
    id: "survey-meter-unit",
    nameVi: "Máy đo suất liều (µSv/h), CPM & Đồng hồ liều Δt",
    nameEn: "Digital Dose-Rate Survey Meter & Dosimeter Timer",
    category: "measurement",
    role: "Hiển thị suất liều Ḑ (µSv/h), tốc độ đếm CPM, phát âm báo xung tùy chọn và tính tổng liều hấp thụ tích lũy D = Ḑ·Δt (µSv).",
  },
] as const;

export const B23_SHIELDING_BENCH_STORAGE_KEY = "b23-shielding-bench-v3-v1";

export const SHIELDING_ABSORBER_LABELS: Readonly<Record<ShieldingAbsorberType, string>> = {
  none: "Không che chắn (0 mm)",
  paper: "Tờ giấy (0,1 mm)",
  aluminum: "Tấm nhôm Al (3 mm)",
  lead: "Gạch chì Pb (10–50 mm)",
};

export interface PersistedShieldingBenchState {
  readonly cameraMode: ShieldingBenchCameraMode;
  readonly cutaway: boolean;
  readonly selectedPartId: string | null;
  readonly sourceId: ShieldingSourceId;
  readonly distanceCm: number;
  readonly absorber: ShieldingAbsorberType;
  readonly thicknessMm: number;
  readonly exposureMinutes: number;
  readonly audioEnabled: boolean;
  readonly testedDistance: boolean;
  readonly testedShielding: boolean;
  readonly testedTime: boolean;
  readonly quizChoice: number | null;
  readonly quizSubmitted: boolean;
}

export const INITIAL_SHIELDING_BENCH_STATE: PersistedShieldingBenchState = {
  cameraMode: "overview",
  cutaway: true,
  selectedPartId: null,
  sourceId: "cs137_gamma",
  distanceCm: 20,
  absorber: "none",
  thicknessMm: 0,
  exposureMinutes: 30,
  audioEnabled: false,
  testedDistance: false,
  testedShielding: false,
  testedTime: false,
  quizChoice: null,
  quizSubmitted: false,
};

export function parseShieldingBenchState(
  raw: unknown,
  fallback: PersistedShieldingBenchState = INITIAL_SHIELDING_BENCH_STATE,
): PersistedShieldingBenchState {
  if (!raw || typeof raw !== "object") return fallback;
  const o = raw as Record<string, unknown>;
  const cameraMode: ShieldingBenchCameraMode =
    o.cameraMode === "overview" ||
    o.cameraMode === "source_filter" ||
    o.cameraMode === "gm_carriage" ||
    o.cameraMode === "survey_meter"
      ? o.cameraMode
      : fallback.cameraMode;
  const selectedPartId =
    typeof o.selectedPartId === "string" &&
    SHIELDING_BENCH_COMPONENTS.some((c) => c.id === o.selectedPartId)
      ? o.selectedPartId
      : null;
  const sourceId: ShieldingSourceId =
    o.sourceId === "am241_alpha" ||
    o.sourceId === "sr90_beta" ||
    o.sourceId === "cs137_gamma"
      ? o.sourceId
      : fallback.sourceId;
  const absorber: ShieldingAbsorberType =
    o.absorber === "none" ||
    o.absorber === "paper" ||
    o.absorber === "aluminum" ||
    o.absorber === "lead"
      ? o.absorber
      : fallback.absorber;
  const distanceCm =
    typeof o.distanceCm === "number"
      ? clampParameter(o.distanceCm, SHIELDING_DISTANCE_CM_SPEC.min, SHIELDING_DISTANCE_CM_SPEC.max)
      : fallback.distanceCm;
  const exposureMinutes =
    typeof o.exposureMinutes === "number"
      ? clampParameter(
          o.exposureMinutes,
          SHIELDING_EXPOSURE_MIN_SPEC.min,
          SHIELDING_EXPOSURE_MIN_SPEC.max,
        )
      : fallback.exposureMinutes;
  const tSpec = SHIELDING_THICKNESS_MM_SPECS[absorber];
  const thicknessMm =
    absorber === "none"
      ? 0
      : typeof o.thicknessMm === "number"
        ? clampParameter(o.thicknessMm, tSpec.min, tSpec.max)
        : tSpec.defaultValue;

  return {
    cameraMode,
    cutaway: typeof o.cutaway === "boolean" ? o.cutaway : fallback.cutaway,
    selectedPartId,
    sourceId,
    distanceCm,
    absorber,
    thicknessMm,
    exposureMinutes,
    // Always restore muted-by-default on fresh page load for classroom safety
    audioEnabled: false,
    testedDistance: Boolean(o.testedDistance),
    testedShielding: Boolean(o.testedShielding),
    testedTime: Boolean(o.testedTime),
    quizChoice:
      typeof o.quizChoice === "number" && [0, 1, 2, 3].includes(o.quizChoice)
        ? o.quizChoice
        : null,
    quizSubmitted: Boolean(o.quizSubmitted),
  };
}

export const SHIELDING_SAFETY_QUIZ_OPTIONS = [
  "Chỉ cần đeo găng tay mỏng hoặc dùng tờ giấy 0,1 mm là chắn được hoàn toàn tia γ mạnh từ nguồn ¹³⁷Cs.",
  "Khi tăng khoảng cách từ d = 15 cm lên d = 45 cm (tăng 3 lần) đối với nguồn phát tia γ điểm trong không khí, suất liều từ nguồn giảm đi 9 lần (theo quy luật 1/d²).",
  "Biển cảnh báo tam giác đỏ ISO 21482 (có hình đầu lâu và người chạy ra xa) cho phép học sinh tự tháo vỏ nguồn ra quan sát bên trong.",
  "Liều hấp thụ tích lũy D không phụ thuộc thời gian tiếp xúc Δt mà chỉ phụ thuộc loại đầu dò GM.",
] as const;

export const SHIELDING_SAFETY_CORRECT_QUIZ_INDEX = 1;
