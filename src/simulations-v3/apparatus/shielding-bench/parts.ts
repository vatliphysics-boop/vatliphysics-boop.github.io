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
    badge: "0–100 cm",
    description:
      "Toàn cảnh thanh ray nhôm khắc vạch 0–100 cm, ổ nguồn, mâm xoay vật chắn Giấy/Al/Pb, xe trượt GM vít đồng và máy đo suất liều LCD",
    position: [0.2, 3.15, 9.8],
    target: [0.15, -0.15, 0],
    fov: 40,
  },
  {
    mode: "source_filter",
    label: "Nguồn & Mâm chắn xoay",
    badge: "e^(−μx)",
    description: "Cận cảnh mặt cắt ổ nguồn ²⁴¹Am / ⁹⁰Sr / ¹³⁷Cs, biển cảnh báo bức xạ và mâm xoay Giấy / Al / Pb",
    position: [-2.85, 1.35, 4.85],
    target: [-3.1, -0.1, 0],
    fov: 38,
    autoCutaway: true,
  },
  {
    mode: "gm_carriage",
    label: "Xe trượt ống GM & Thước r",
    badge: "1/r²",
    description: "Cận cảnh xe trượt vít hãm đồng thau mang ống đếm Geiger–Müller dọc thanh ray 0–100 cm",
    position: [0.45, 1.65, 5.4],
    target: [0.15, -0.25, 0],
    fov: 39,
    autoCutaway: true,
  },
  {
    mode: "survey_meter",
    label: "Máy đo suất liều µSv/h",
    badge: "ALARA",
    description: "Trực diện màn hình LCD máy đo suất liều (µSv/h), tốc độ đếm CPM, đèn báo ngưỡng và liều D = Ḑ·Δt",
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
    pinCode: "☢",
    pinLabel: "Ổ nguồn ²⁴¹Am/⁹⁰Sr/¹³⁷Cs",
    pinAccent: "#fb923c",
    anchor3D: [-4.95, 0.42, 0],
    explodedOffset: [-1.45, 0.35, 0],
    inspectCameraOffset: [1.65, 1.05, 3.2],
    materialVi:
      "Tang trống hợp kim chì dày 30 mm bọc vỏ thép không gỉ, tích hợp lỗ chuẩn trực hướng dọc tâm thanh ray.",
    role: "Chứa các nguồn chuẩn phát tia α (²⁴¹Am), β⁻ (⁹⁰Sr) hoặc γ (¹³⁷Cs) phát chùm tia ổn định dọc trục đo.",
    whatIfRemovedVi:
      "Không có nguồn chuẩn đã biết loại tia và năng lượng để đối chiếu hiệu quả che chắn của Giấy, Nhôm và Chì.",
  },
  {
    id: "warning-signs-placard",
    nameVi: "Cặp biển cảnh báo phóng xạ chuẩn SGK & ISO 21482",
    nameEn: "Trefoil & ISO 21482 Supplemental Radiation Signs",
    category: "structure",
    pinCode: "ISO",
    pinLabel: "Biển cảnh báo phóng xạ",
    pinAccent: "#facc15",
    anchor3D: [-4.35, 1.38, -1.15],
    explodedOffset: [-0.85, 0.95, -0.85],
    inspectCameraOffset: [1.2, 0.75, 2.9],
    materialVi:
      "Bảng nhôm sơn tĩnh điện phản quang tiêu chuẩn an toàn bức xạ quốc tế ISO 361 & ISO 21482.",
    role: "Gồm biển tam giác vàng 3 cánh quạt (cảnh báo khu vực có bức xạ ion hóa) và biển đỏ ISO 21482 (nguồn nguy hiểm chết người — tuyệt đối không tháo mở, rời xa ngay).",
    whatIfRemovedVi:
      "Người vận hành thiếu nhận diện trực quan về mối nguy bức xạ vô hình, dễ vi phạm khoảng cách và thời gian an toàn ALARA.",
  },
  {
    id: "micrometer-filter-tray",
    nameVi: "Mâm xoay vật chắn Giấy / Nhôm / Chì kèm vi kế",
    nameEn: "Rotary Turret Absorber Carousel & Micrometer",
    category: "target",
    pinCode: "d₁/₂",
    pinLabel: "Mâm xoay Giấy/Al/Pb",
    pinAccent: "#38bdf8",
    anchor3D: [-3.95, 0.58, 0],
    explodedOffset: [-0.45, 1.25, 0.65],
    inspectCameraOffset: [1.5, 1.05, 3.3],
    materialVi:
      "Mâm xoay cơ khí 4 vị trí giữ tấm giấy trắng mờ (0,1 mm), nhôm phay xước Al (3 mm) và khối chì Pb xám sẫm (10–50 mm) chỉnh vi kế đồng.",
    role: "Xoay chọn nhanh vật liệu chắn trên đường đi chùm tia để kiểm chứng độ lọc lựa α/β/γ và định luật suy giảm hàm mũ I(x) = I₀·e^(−μx) (bề dày một nửa d₁/₂ = ln 2 / μ).",
    whatIfRemovedVi:
      "Không thể đặt tấm chắn chuẩn xác vuông góc trục chùm tia để đo hệ số suy giảm tuyến tính μ và lớp giảm một nửa d₁/₂.",
  },
  {
    id: "optical-nuclear-rail",
    nameVi: "Thanh ray nhôm khắc vạch chuẩn (0 – 100 cm)",
    nameEn: "0–100 cm Graduated Aluminum Optical–Nuclear Rail",
    category: "structure",
    pinCode: "0-100",
    pinLabel: "Ray khắc vạch 0–100 cm",
    pinAccent: "#cbd5e1",
    anchor3D: [-1.1, -1.32, 0.35],
    explodedOffset: [0, -0.65, 0],
    inspectCameraOffset: [1.2, 1.45, 4.2],
    materialVi:
      "Thanh nhôm định hình anod hóa cứng có rãnh mang cá dẫn hướng và thước khắc laser từng vạch cm/mm từ 0 đến 100 cm.",
    role: "Giữ nguồn – mâm chắn – đầu dò thẳng hàng đồng trục và cho phép đọc chính xác khoảng cách r để kiểm chứng quy luật nghịch đảo bình phương I ∝ 1/r².",
    whatIfRemovedVi:
      "Đầu dò bị lệch trục chùm tia khi di chuyển ra xa, làm sai lệch hoàn toàn phép kiểm chứng định luật 1/r².",
  },
  {
    id: "gm-carriage-probe",
    nameVi: "Xe trượt vít đồng mang đầu dò GM & cáp xoắn BNC",
    nameEn: "Brass-Thumbscrew GM Carriage & Coiled Coax Cable",
    category: "detector",
    pinCode: "GM",
    pinLabel: "Xe trượt GM & vít đồng",
    pinAccent: "#22d3ee",
    anchor3D: [-2.64, 0.25, 0],
    explodedOffset: [0.35, 1.05, 0.65],
    inspectCameraOffset: [1.4, 1.0, 3.4],
    materialVi:
      "Đế trượt hợp kim nhôm có vít tai hồng đồng thau khía nhám khóa vị trí, đỡ ống GM cửa sổ mica nối dây đồng trục xoắn đàn hồi.",
    role: "Trượt êm từ r = 5 cm đến 100 cm để đo sự đứt quãng tầm bay Bragg của tia α trong không khí (~8,5 cm) và sự giảm cường độ theo 1/r² của tia γ.",
    whatIfRemovedVi:
      "Không thu nhận được mật độ dòng hạt bức xạ tại các khoảng cách r khác nhau dọc bàn quang – hạt nhân.",
  },
  {
    id: "survey-meter-unit",
    nameVi: "Máy đo suất liều LCD (µSv/h, CPM) & Đèn báo ngưỡng",
    nameEn: "LCD Dose-Rate Survey Meter & Threshold Alarm LED",
    category: "measurement",
    pinCode: "µSv/h",
    pinLabel: "Đồng hồ suất liều LCD",
    pinAccent: "#4ade80",
    anchor3D: [3.55, -0.05, 0.85],
    explodedOffset: [1.45, 0.25, 0.65],
    inspectCameraOffset: [0.25, 0.9, 3.6],
    materialVi:
      "Máy khảo sát bức xạ màn hình tinh thể lỏng LCD có đèn LED vòm cảnh báo ngưỡng liều ALARA (Xanh / Vàng / Đỏ) và bộ tích phân liều Δt.",
    role: "Hiển thị trực tiếp suất liều tương đương Ḑ (µSv/h), tốc độ đếm CPM, tổng liều tích lũy D = Ḑ·Δt (µSv) và phát đèn cảnh báo khi vượt ngưỡng an toàn.",
    whatIfRemovedVi:
      "Không quy đổi được xung điện đầu dò thành đại lượng an toàn bức xạ chuẩn (suất liều µSv/h và liều tích lũy µSv).",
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
