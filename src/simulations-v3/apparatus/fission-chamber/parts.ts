import {
  clampParameter,
  type ApparatusCameraSpec,
  type ApparatusComponent,
} from "../../core/types";
import {
  CONTROL_ROD_INSERTION_SPEC,
  PARAFFIN_MODERATOR_SPEC,
  type FissionStationMode,
} from "../../physics/fission-chamber-engine";

export type FissionChamberCameraMode =
  | "overview"
  | "hahn_frisch"
  | "paraffin_rail"
  | "fuel_lattice";

export const FISSION_CHAMBER_CAMERA_PRESETS: readonly ApparatusCameraSpec<FissionChamberCameraMode>[] = [
  {
    mode: "overview",
    label: "Toàn cảnh hai trạm",
    badge: "Buồng Hahn–Frisch & Bó thanh nhiên liệu 5×5",
    description:
      "Quan sát toàn bộ bàn thực nghiệm phân hạch: Buồng ion hóa Hahn–Frisch bên trái và bình làm chậm nước chứa bó 5×5 thanh nhiên liệu ²³⁵U bên phải.",
    position: [0.1, 4.3, 7.9],
    target: [0.0, 0.85, -0.05],
    fov: 42,
    autoCutaway: true,
  },
  {
    mode: "hahn_frisch",
    label: "Cận Buồng Hahn–Frisch",
    badge: "Bản cực ²³⁵U₃O₈ & Tiền khuếch đại → DSO",
    description:
      "Mở mặt cắt buồng ion hóa song song để quan sát lớp phủ mỏng ²³⁵U₃O₈ và các mảnh phân hạch ~168 MeV ion hóa khí mạnh gấp ~20 lần hạt α nền.",
    position: [-1.75, 2.15, 3.55],
    target: [-1.55, 0.86, 0.1],
    fov: 39,
    autoCutaway: true,
  },
  {
    mode: "paraffin_rail",
    label: "Ray trượt sáp Paraffin",
    badge: "Làm chậm neutron nhanh 2 MeV → 0,025 eV",
    description:
      "Quan sát khối sáp Paraffin trượt cơ khí trên ray dẫn hướng giữa nguồn Am–Be và buồng đo làm tiết diện phân hạch σ_f tăng vọt từ 1,3 b lên 585 b.",
    position: [-2.1, 2.45, 2.85],
    target: [-2.05, 0.82, 0.0],
    fov: 40,
  },
  {
    mode: "fuel_lattice",
    label: "Bó nhiên liệu 5×5 (Hệ số k)",
    badge: "Mạng thanh ²³⁵U, nước làm chậm & thanh điều khiển",
    description:
      "Quan sát hàng trăm neutron đa thế hệ vận động giữa 25 thanh nhiên liệu ²³⁵U và cụm thanh hấp thụ Boron điều chỉnh k < 1, k = 1, k > 1.",
    position: [2.15, 2.85, 3.85],
    target: [2.05, 0.88, 0.15],
    fov: 40,
    autoCutaway: true,
  },
] as const;

export const FISSION_CHAMBER_COMPONENTS: readonly ApparatusComponent[] = [
  {
    id: "am-be-source",
    nameVi: "Nguồn neutron nhanh Am–Be bọc chì",
    nameEn: "Shielded Am–Be Fast Neutron Source",
    category: "source",
    role: "Phát chùm neutron nhanh (~2 MeV) qua ống chuẩn trực chì hướng về phía buồng ion hóa.",
  },
  {
    id: "paraffin-moderator",
    nameVi: "Khối sáp Paraffin làm chậm trên ray trượt",
    nameEn: "Sliding Paraffin Wax Neutron Moderator",
    category: "collimator",
    role: "Trượt cơ khí (0–12 cm) chắn ngang chùm tia: giàu hạt nhân ¹₁H giúp làm chậm neutron từ ~2 MeV xuống neutron nhiệt 0,025 eV, tăng σ_f từ 1,3 b lên 585 b.",
  },
  {
    id: "ionization-chamber",
    nameVi: "Buồng ion hóa bản cực phẳng phủ ²³⁵U₃O₈",
    nameEn: "²³⁵U₃O₈ Parallel-Plate Fission Ionization Chamber",
    category: "detector",
    role: "Hai bản cực phẳng đặt điện áp cao; mảnh phân hạch (~165–170 MeV) tạo xung điện áp ~100 mV vượt xa xung nhiễu hạt α tự nhiên (~5 mV).",
  },
  {
    id: "preamp-oscilloscope",
    nameVi: "Bộ tiền khuếch đại, cáp BNC & Dao động ký số",
    nameEn: "Charge Preamplifier, BNC & Digital Oscilloscope",
    category: "measurement",
    role: "Thu xung điện tích từ bản cực góp và hiển thị trực tiếp biên độ xung mảnh phân hạch trên màn hình dao động ký.",
  },
  {
    id: "fuel-rod-lattice",
    nameVi: "Bó 5×5 thanh nhiên liệu ²³⁵U ngâm nước làm chậm",
    nameEn: "5×5 ²³⁵U Fuel Pin Lattice in Water Moderator",
    category: "target",
    role: "25 thanh nhiên liệu ²³⁵U đặt trong nước vừa làm chậm neutron vừa tải nhiệt, duy trì phản ứng phân hạch dây chuyền.",
  },
  {
    id: "control-rod-spider",
    nameVi: "Cụm thanh điều khiển hấp thụ neutron (Boron/Cadmium)",
    nameEn: "Boron/Cadmium Control Rod Absorber Assembly",
    category: "control",
    role: "Rút lên hoặc hạ xuống giữa các thanh nhiên liệu để hấp thụ bớt neutron, điều khiển hệ số nhân neutron k ở mức dưới tới hạn, tới hạn (k = 1) hoặc trên tới hạn.",
  },
] as const;

const VALID_PART_IDS = new Set<string>(FISSION_CHAMBER_COMPONENTS.map((c) => c.id));

export const FISSION_CHAMBER_STORAGE_KEY = "b22-fission-chamber-v3-state-v1";

export interface FissionChamberPersistedState {
  readonly stationMode: FissionStationMode;
  readonly cameraMode: FissionChamberCameraMode;
  readonly cutaway: boolean;
  readonly selectedPartId: string | null;
  readonly paraffinThicknessCm: number;
  readonly controlRodInsertionPct: number;
  readonly observedModerationContrast: boolean;
  readonly observedCriticalityRegimes: readonly string[];
}

export const INITIAL_FISSION_CHAMBER_STATE: FissionChamberPersistedState = {
  stationMode: "hahn_frisch_chamber",
  cameraMode: "overview",
  cutaway: true,
  selectedPartId: null,
  paraffinThicknessCm: PARAFFIN_MODERATOR_SPEC.defaultValue,
  controlRodInsertionPct: CONTROL_ROD_INSERTION_SPEC.defaultValue,
  observedModerationContrast: false,
  observedCriticalityRegimes: ["critical"],
};

export function parseFissionChamberState(
  raw: unknown,
  fallback: FissionChamberPersistedState = INITIAL_FISSION_CHAMBER_STATE,
): FissionChamberPersistedState {
  if (!raw || typeof raw !== "object") return fallback;
  const obj = raw as Partial<FissionChamberPersistedState>;

  const stationMode: FissionStationMode =
    obj.stationMode === "hahn_frisch_chamber" || obj.stationMode === "fuel_lattice_k"
      ? obj.stationMode
      : fallback.stationMode;
  const cameraMode: FissionChamberCameraMode =
    obj.cameraMode === "overview" ||
    obj.cameraMode === "hahn_frisch" ||
    obj.cameraMode === "paraffin_rail" ||
    obj.cameraMode === "fuel_lattice"
      ? obj.cameraMode
      : fallback.cameraMode;

  const regimes = Array.isArray(obj.observedCriticalityRegimes)
    ? Array.from(
        new Set(
          obj.observedCriticalityRegimes.filter(
            (r): r is string => r === "subcritical" || r === "critical" || r === "supercritical",
          ),
        ),
      )
    : fallback.observedCriticalityRegimes;

  return {
    stationMode,
    cameraMode,
    cutaway: typeof obj.cutaway === "boolean" ? obj.cutaway : fallback.cutaway,
    selectedPartId:
      typeof obj.selectedPartId === "string" && VALID_PART_IDS.has(obj.selectedPartId)
        ? obj.selectedPartId
        : null,
    paraffinThicknessCm: clampParameter(
      Number(obj.paraffinThicknessCm ?? fallback.paraffinThicknessCm),
      PARAFFIN_MODERATOR_SPEC.min,
      PARAFFIN_MODERATOR_SPEC.max,
    ),
    controlRodInsertionPct: clampParameter(
      Number(obj.controlRodInsertionPct ?? fallback.controlRodInsertionPct),
      CONTROL_ROD_INSERTION_SPEC.min,
      CONTROL_ROD_INSERTION_SPEC.max,
    ),
    observedModerationContrast: Boolean(obj.observedModerationContrast),
    observedCriticalityRegimes: regimes,
  };
}
