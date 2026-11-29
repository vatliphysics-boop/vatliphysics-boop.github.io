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
      "Quan sát toàn bộ bàn thực nghiệm phân hạch: Buồng ion hóa ConFlat Hahn–Frisch bên trái và bình nước làm chậm chứa bó 5×5 thanh nhiên liệu ²³⁵U kèm bộ truyền động thanh điều khiển bên phải.",
    position: [0.1, 4.3, 7.9],
    target: [0.0, 0.85, -0.05],
    fov: 42,
    autoCutaway: true,
  },
  {
    mode: "hahn_frisch",
    label: "Cận Buồng Hahn–Frisch",
    badge: "Bản cực ²³⁵U₃O₈, vết mảnh ngược chiều & CRT",
    description:
      "Mở mặt cắt buồng ion hóa mặt bích ConFlat để quan sát bản cực đồng phủ mỏng ²³⁵U₃O₈ phát hai mảnh phân hạch văng ngược chiều (~168 MeV) nối cáp BNC về dao động ký CRT.",
    position: [-1.75, 2.15, 3.55],
    target: [-1.55, 0.86, 0.1],
    fov: 39,
    autoCutaway: true,
  },
  {
    mode: "paraffin_rail",
    label: "Ray trượt & Tay quay Paraffin",
    badge: "Làm chậm neutron nhanh 2 MeV → 0,025 eV",
    description:
      "Quan sát cơ cấu tay quay trục vít trượt khối sáp Paraffin trên thước ray chia vạch giữa nguồn Am–Be và buồng đo làm tiết diện σ_f tăng vọt từ 1,3 b lên 585 b.",
    position: [-2.1, 2.45, 2.85],
    target: [-2.05, 0.82, 0.0],
    fov: 40,
  },
  {
    mode: "fuel_lattice",
    label: "Bó nhiên liệu 5×5 (Hệ số k)",
    badge: "Mạng 25 thanh ²³⁵U, nước làm chậm & CRDM",
    description:
      "Quan sát hàng trăm neutron đa thế hệ vận động giữa 25 thanh nhiên liệu ²³⁵U và cơ cấu dẫn động thanh hấp thụ Boron điều chỉnh k < 1, k = 1, k > 1.",
    position: [2.15, 2.85, 3.85],
    target: [2.05, 0.88, 0.15],
    fov: 40,
    autoCutaway: true,
  },
] as const;

export const FISSION_CHAMBER_COMPONENTS: readonly ApparatusComponent[] = [
  {
    id: "am-be-source",
    nameVi: "Nòng nguồn neutron nhanh Am–Be bọc thép–chì",
    nameEn: "Collimated Steel-Clad Am–Be Neutron Barrel",
    category: "source",
    pinCode: "S_n",
    pinLabel: "Nguồn Am–Be",
    pinAccent: "#fbbf24",
    anchor3D: [-3.35, 1.18, 0.28],
    explodedOffset: [-0.95, 0.26, 0],
    inspectCameraOffset: [-1.45, 1.2, 2.35],
    materialVi: "Hỗn hợp đồng vị ²⁴¹Am và ⁹Be đóng kín kép trong nòng thép không gỉ bọc chì chuẩn trực gân đồng thau.",
    whatIfRemovedVi: "Không có chùm neutron sơ cấp bắn vào lớp ²³⁵U₃O₈; dao động ký chỉ còn xuất hiện gợn nhiễu hạt α tự nhiên ~5 mV.",
    role: "Phát chùm neutron nhanh (~2 MeV) qua phản ứng ⁹₄Be(α, n)¹²₆C hướng dọc trục vào vùng làm chậm và buồng ion hóa.",
  },
  {
    id: "paraffin-moderator",
    nameVi: "Khối sáp Paraffin trên ray chia vạch & Tay quay",
    nameEn: "Graduated Linear Rail & Handwheel Paraffin Moderator",
    category: "collimator",
    pinCode: "CH₂",
    pinLabel: "Sáp Paraffin",
    pinAccent: "#fde047",
    anchor3D: [-2.07, 1.22, 0.28],
    explodedOffset: [0, 0.88, 0.55],
    inspectCameraOffset: [0.85, 1.2, 2.25],
    materialVi: "Sáp Paraffin bán trong suốt giàu proton (CₙH₂ₙ₊₂) đặt trên bàn trượt nhôm khắc thước mm truyền động bằng tay quay đồng thau.",
    whatIfRemovedVi: "Neutron giữ nguyên động năng ~2 MeV có tiết diện phân hạch σ_f = 1,3 barn cực nhỏ, xác suất phân hạch giảm hơn 400 lần.",
    role: "Va chạm đàn hồi liên tiếp với hạt nhân ¹₁H làm chậm neutron xuống mức nhiệt 0,025 eV, đẩy tiết diện phân hạch ²³⁵U vọt lên 585 barn.",
  },
  {
    id: "ionization-chamber",
    nameVi: "Buồng ion hóa ConFlat bản cực đồng phủ ²³⁵U₃O₈",
    nameEn: "ConFlat Parallel-Plate ²³⁵U₃O₈ Fission Chamber",
    category: "detector",
    pinCode: "IC",
    pinLabel: "Buồng U₃O₈",
    pinAccent: "#38bdf8",
    anchor3D: [-0.86, 1.28, 0.28],
    explodedOffset: [0, 1.05, 0],
    inspectCameraOffset: [1.25, 1.15, 2.3],
    materialVi: "Vỏ thép chân không mặt bích ConFlat 12 bu-lông kèm cửa sổ thạch anh, bên trong chứa khí Argon và bản cực đồng thau phủ mỏng ²³⁵U₃O₈.",
    whatIfRemovedVi: "Không thu gom được hàng triệu cặp ion–electron do mảnh phân hạch ~168 MeV sinh ra để biến đổi thành xung điện áp.",
    role: "Ghi nhận hai mảnh phân hạch nặng văng ngược chiều ion hóa khí mãnh liệt, tạo xung ~102 mV cao gấp ~20 lần nền α (~5 mV).",
  },
  {
    id: "preamp-oscilloscope",
    nameVi: "Mạch RC cao áp, Cáp BNC & Dao động ký CRT",
    nameEn: "HV-RC Preamplifier, Coaxial BNC & CRT Oscilloscope",
    category: "measurement",
    pinCode: "CRT",
    pinLabel: "Dao động ký CRT",
    pinAccent: "#4ade80",
    anchor3D: [-2.05, 1.08, -1.35],
    explodedOffset: [-0.68, 0, -0.82],
    inspectCameraOffset: [1.35, 1.15, 2.35],
    materialVi: "Điện trở tải R = 10 MΩ, tụ ghép C = 100 pF cách ly cao áp HV, dây đồng trục BNC chống nhiễu nối tới màn hình huỳnh quang P31 CRT.",
    whatIfRemovedVi: "Xung điện tích ΔQ trên bản cực không được tách khỏi thế một chiều HV và khuếch đại để quan sát trực quan biên độ xung.",
    role: "Biến đổi điện tích thu được thành xung thế ΔV = ΔQ/C hiển thị tức thời trên màn CRT để phân biệt phân hạch với phân rã α.",
  },
  {
    id: "fuel-rod-lattice",
    nameVi: "Bó 5×5 thanh nhiên liệu ²³⁵U ngâm nước làm chậm",
    nameEn: "5×5 Zircaloy-Clad ²³⁵U Fuel Assembly in Water",
    category: "target",
    pinCode: "5×5",
    pinLabel: "Bó 25 thanh ²³⁵U",
    pinAccent: "#22d3ee",
    anchor3D: [2.15, 1.18, 0.1],
    explodedOffset: [0.88, 0.24, 0],
    inspectCameraOffset: [1.65, 1.4, 2.65],
    materialVi: "25 ống hợp kim Zircaloy-4 chứa viên gốm UO₂ làm giàu ²³⁵U cố định bởi lưới định vị trong bồn nước nhẹ H₂O.",
    whatIfRemovedVi: "Không có khối lượng nhiên liệu phân hạch và môi trường nước làm chậm để nhân bội neutron qua các thế hệ dây chuyền.",
    role: "Mỗi phân hạch ²³⁵U giải phóng k trung bình 2–3 neutron nhanh, được nước làm chậm để tiếp tục gây phân hạch thế hệ kế tiếp.",
  },
  {
    id: "control-rod-spider",
    nameVi: "Bộ truyền động CRDM & Cụm thanh hấp thụ Boron",
    nameEn: "Control Rod Drive Mechanism & Boron Absorber Spider",
    category: "control",
    pinCode: "CRDM",
    pinLabel: "Thanh điều khiển",
    pinAccent: "#fb7185",
    anchor3D: [2.15, 2.18, 0.1],
    explodedOffset: [0, 1.38, 0],
    inspectCameraOffset: [1.55, 1.25, 2.55],
    materialVi: "Trục dẫn động từ tính thép không gỉ mang chùm thanh hợp kim B₄C / Ag–In–Cd có tiết diện bắt neutron nhiệt cực lớn.",
    whatIfRemovedVi: "Khi hệ số nhân k > 1 mà không có thanh hấp thụ Boron hạ xuống, mật độ neutron và công suất nhiệt tăng vọt mất kiểm soát.",
    role: "Điều chỉnh độ ngập sâu (0–100%) giữa các thanh nhiên liệu để khống chế hệ số nhân k_eff ở chế độ tới hạn an toàn k = 1.",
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
