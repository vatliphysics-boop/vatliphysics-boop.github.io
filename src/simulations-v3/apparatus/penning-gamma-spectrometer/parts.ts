import type { ApparatusCameraSpec, ApparatusComponent } from "../../core/types";
import {
  GAMMA_ACQUISITION_TIME_SPEC,
  GAMMA_NEUTRON_FLUX_SPEC,
  PENNING_MAGNETIC_FIELD_SPEC,
  PENNING_TARGET_NUCLIDES,
  clampParameterForPenning,
  type GammaDetectorType,
  type PenningNuclideId,
  type PenningStationMode,
} from "./part-helpers";

export { clampParameterForPenning };

export type PenningGammaCameraMode =
  | "overview"
  | "penning_trap"
  | "gamma_station"
  | "instruments";

export const PENNING_GAMMA_CAMERA_PRESETS: readonly ApparatusCameraSpec<PenningGammaCameraMode>[] = [
  {
    mode: "overview",
    label: "Toàn cảnh trạm đo",
    badge: "Bàn quang học đo khối phổ & phổ gamma",
    description:
      "Quan sát tổng thể trạm thực nghiệm kép: Bẫy Penning siêu dẫn bên trái và hệ phổ kế gamma HPGe làm lạnh LN₂ bên phải.",
    position: [0.2, 4.1, 7.6],
    target: [0.1, 0.85, -0.15],
    fov: 42,
    autoCutaway: false,
  },
  {
    mode: "penning_trap",
    label: "Cận Bẫy Penning (Mặt cắt)",
    badge: "3 điện cực hyperbol mạ vàng & quỹ đạo epicycloid",
    description:
      "Mở mặt cắt buồng chân không UHV và bình lạnh siêu dẫn để quan sát 3 điện cực hyperbol mạ vàng giam giữ đám mây ion quay epicycloid với f_c = qB/(2πm).",
    position: [-1.95, 2.15, 3.45],
    target: [-1.95, 1.02, 0],
    fov: 38,
    autoCutaway: true,
  },
  {
    mode: "gamma_station",
    label: "Cận Trạm ¹H(n, γ)²H",
    badge: "Bia Hydrogen & Đầu dò HPGe bọc lâu đài chì",
    description:
      "Quan sát chùm neutron nhiệt bắn vào bia giàu proton, phát tia γ 2,2246 MeV đi vào đầu dò HPGe làm lạnh bằng bình Dewar LN₂ trong lâu đài gạch chì.",
    position: [1.85, 2.25, 3.65],
    target: [1.85, 0.92, 0.3],
    fov: 39,
    autoCutaway: true,
  },
  {
    mode: "instruments",
    label: "Tủ đo tần số & MCA",
    badge: "Khối điện tử NIM/FT-ICR & Phổ kế đa kênh",
    description:
      "Nhìn trực diện hai khối điện tử NIM/MCA nối cáp đồng trục BNC: Máy đếm tần số cộng hưởng Cyclotron (10⁻⁸ u) và Phổ kế biên độ đa kênh.",
    position: [0.0, 2.35, 3.9],
    target: [0.0, 0.65, -1.55],
    fov: 40,
  },
] as const;

export const PENNING_GAMMA_COMPONENTS: readonly ApparatusComponent[] = [
  {
    id: "superconducting-solenoid",
    nameVi: "Bình lạnh siêu dẫn LHe & Nam châm Solenoid B₀",
    nameEn: "Cutaway Superconducting Cryostat & Solenoid",
    category: "structure",
    pinCode: "B₀",
    pinLabel: "Cryostat siêu dẫn",
    pinAccent: "#38bdf8",
    anchor3D: [-1.95, 1.86, -0.12],
    explodedOffset: [0, 1.35, 0],
    inspectCameraOffset: [1.85, 1.25, 2.75],
    materialVi: "Vỏ thép không gỉ chân không siêu cao 316LN mặt bích ConFlat, màn chắn bức xạ đồng 77 K và cuộn dây siêu dẫn NbTi ngâm Helium lỏng 4,2 K.",
    whatIfRemovedVi: "Mất từ trường dọc trục B₀ (5–9 T), lực điện xuyên tâm đẩy văng đám mây ion đập vào điện cực vòng ngay lập tức.",
    role: "Tạo từ trường đều siêu ổn định B = 5,0–9,0 T trong chân không 10⁻¹⁰ mbar để giam giữ xuyên tâm ion hạt nhân trần.",
  },
  {
    id: "hyperbolic-electrodes",
    nameVi: "3 Điện cực Hyperbol mạ vàng (2 Nắp + 1 Vòng)",
    nameEn: "Gold-Plated Hyperbolic Endcaps & Ring Electrode",
    category: "target",
    pinCode: "U₀",
    pinLabel: "3 Điện cực Hyperbol",
    pinAccent: "#fbbf24",
    anchor3D: [-1.95, 1.05, 0.16],
    explodedOffset: [0, 0.55, 0.92],
    inspectCameraOffset: [1.35, 0.88, 2.05],
    materialVi: "Đồng không ôxy (OFHC) tiện chính xác mặt hyperbol tròn xoay mạ vàng 24K, định vị trên vòng gốm cách điện sapphire.",
    whatIfRemovedVi: "Không có hố thế tĩnh điện tứ cực U(r, z) dọc trục, các ion trôi tự do dọc đường sức từ B₀ và thất thoát qua hai đầu ống UHV.",
    role: "Hai điện cực nắp (+U₀/2) và một điện cực vòng (−U₀/2) tạo trường tứ cực giữ ion dao động dọc trục kết hợp quỹ đạo epicycloid.",
  },
  {
    id: "cyclotron-counter",
    nameVi: "Cáp BNC thu ảnh điện & Khối NIM đo ω_c",
    nameEn: "Image-Current BNC & FT-ICR Cyclotron Console",
    category: "measurement",
    pinCode: "ω_c",
    pinLabel: "Đo cộng hưởng ω_c",
    pinAccent: "#22d3ee",
    anchor3D: [-2.45, 1.06, -1.35],
    explodedOffset: [-0.82, 0, -0.78],
    inspectCameraOffset: [1.45, 1.15, 2.35],
    materialVi: "Bộ khuếch đại nhiễu cực thấp 4 K nối cáp đồng trục BNC bọc kim tới máy phân tích phổ Fourier FT-ICR chuẩn NIM.",
    whatIfRemovedVi: "Không thu nhận được tín hiệu dòng ảnh pico-ampe từ chuyển động cyclotron nên không suy ra được khối lượng m_X và độ hụt khối Δm.",
    role: "Đo tần số cộng hưởng cyclotron f_c = qB/(2πm) với sai số cỡ 10⁻⁸ u để xác định trực tiếp độ hụt khối Δm = Z·m_p + N·m_n − m_X.",
  },
  {
    id: "thermal-neutron-collimator",
    nameVi: "Ống chuẩn trực chùm neutron nhiệt",
    nameEn: "Collimated Thermal Neutron Barrel",
    category: "source",
    pinCode: "n₀",
    pinLabel: "Nguồn n nhiệt",
    pinAccent: "#4ade80",
    anchor3D: [0.55, 1.18, 0.38],
    explodedOffset: [-0.68, 0.42, 0],
    inspectCameraOffset: [-1.25, 1.15, 2.25],
    materialVi: "Ống chì đúc lót parafin–boron và khẩu độ đồng thau định hướng chùm neutron chậm 0,025 eV.",
    whatIfRemovedVi: "Chùm neutron phát tán đẳng hướng làm giảm mạnh tốc độ phản ứng tại bia Hydrogen và gây nhiễu nền trên đầu dò HPGe.",
    role: "Dẫn chùm neutron nhiệt chuẩn trực bắn chính xác vào bia giàu Hydrogen trong thí nghiệm Chadwick–Goldhaber.",
  },
  {
    id: "hydrogen-target",
    nameVi: "Bia Paraffin giàu nguyên tử Hydrogen (¹₁H)",
    nameEn: "Hydrogen-Rich Paraffin Capture Target",
    category: "target",
    pinCode: "¹H",
    pinLabel: "Bia Paraffin ¹H",
    pinAccent: "#fde047",
    anchor3D: [1.78, 1.22, 0.38],
    explodedOffset: [0, 0.92, 0],
    inspectCameraOffset: [0.85, 1.05, 2.15],
    materialVi: "Khối sáp Paraffin tinh khiết mật độ proton cao đặt trên giá đỡ hợp kim nhôm tiết diện bắt neutron thấp.",
    whatIfRemovedVi: "Không có hạt nhân bia ¹₁H bắt giữ neutron nên vắng mặt hoàn toàn vạch bức xạ gamma 2,2246 MeV của hạt nhân Deuteron.",
    role: "Thực hiện phản ứng bắt bức xạ ¹₁H + ¹₀n → ²₁H + γ phát photon đơn sắc E_γ = 2,2246 MeV đúng bằng W_lk(²₁H).",
  },
  {
    id: "shielded-gamma-detector",
    nameVi: "Đầu dò HPGe làm lạnh LN₂ trong lâu đài chì & MCA",
    nameEn: "LN₂-Cooled HPGe in Lead Castle & NIM/MCA",
    category: "detector",
    pinCode: "γ",
    pinLabel: "HPGe + Lâu đài chì",
    pinAccent: "#fb7185",
    anchor3D: [2.98, 1.32, 0.38],
    explodedOffset: [1.05, 0.44, 0],
    inspectCameraOffset: [1.65, 1.25, 2.45],
    materialVi: "Tinh thể Germanium siêu tinh khiết gắn thanh dẫn lạnh đồng ngâm bình Dewar nitơ lỏng 77 K, bọc gạch chì khớp chữ V và nối cáp BNC tới MCA.",
    whatIfRemovedVi: "Nếu thiếu bình LN₂ thì dòng rò nhiệt làm hỏng phân giải HPGe; nếu bỏ lâu đài chì thì phông gamma môi trường lấn át đỉnh 2,224 MeV.",
    role: "Phân giải sắc nét đỉnh quang điện γ 2,2246 MeV trên phổ kế đa kênh MCA, đối chứng độc lập Δm = W_lk / 931,5 MeV.",
  },
] as const;

const VALID_IDS = new Set<string>(PENNING_GAMMA_COMPONENTS.map((c) => c.id));
const VALID_NUCLIDES = new Set<string>(PENNING_TARGET_NUCLIDES.map((n) => n.id));

export const PENNING_GAMMA_STORAGE_KEY = "b22-penning-gamma-v3-state-v1";

export interface PenningGammaPersistedState {
  readonly stationMode: PenningStationMode;
  readonly cameraMode: PenningGammaCameraMode;
  readonly cutaway: boolean;
  readonly selectedPartId: string | null;
  readonly selectedNuclideId: PenningNuclideId;
  readonly magneticFieldT: number;
  readonly measuredNuclides: readonly PenningNuclideId[];
  readonly detectorType: GammaDetectorType;
  readonly neutronFluxScale: number;
  readonly acquisitionSec: number;
  readonly mcaCursorChannel: number;
  readonly gammaMeasured: boolean;
}

export const INITIAL_PENNING_GAMMA_STATE: PenningGammaPersistedState = {
  stationMode: "penning_trap",
  cameraMode: "overview",
  cutaway: true,
  selectedPartId: null,
  selectedNuclideId: "Fe56",
  magneticFieldT: PENNING_MAGNETIC_FIELD_SPEC.defaultValue,
  measuredNuclides: ["H2", "He4", "Fe56", "U235"],
  detectorType: "HPGe",
  neutronFluxScale: GAMMA_NEUTRON_FLUX_SPEC.defaultValue,
  acquisitionSec: GAMMA_ACQUISITION_TIME_SPEC.defaultValue,
  mcaCursorChannel: 111,
  gammaMeasured: false,
};

export function parsePenningGammaState(
  raw: unknown,
  fallback: PenningGammaPersistedState = INITIAL_PENNING_GAMMA_STATE,
): PenningGammaPersistedState {
  if (!raw || typeof raw !== "object") return fallback;
  const obj = raw as Partial<PenningGammaPersistedState>;

  const stationMode: PenningStationMode =
    obj.stationMode === "penning_trap" || obj.stationMode === "neutron_capture_gamma"
      ? obj.stationMode
      : fallback.stationMode;
  const cameraMode: PenningGammaCameraMode =
    obj.cameraMode === "overview" ||
    obj.cameraMode === "penning_trap" ||
    obj.cameraMode === "gamma_station" ||
    obj.cameraMode === "instruments"
      ? obj.cameraMode
      : fallback.cameraMode;
  const selectedNuclideId: PenningNuclideId =
    typeof obj.selectedNuclideId === "string" && VALID_NUCLIDES.has(obj.selectedNuclideId)
      ? (obj.selectedNuclideId as PenningNuclideId)
      : fallback.selectedNuclideId;

  const measuredNuclides = Array.isArray(obj.measuredNuclides)
    ? Array.from(
        new Set(
          obj.measuredNuclides.filter(
            (id): id is PenningNuclideId => typeof id === "string" && VALID_NUCLIDES.has(id),
          ),
        ),
      )
    : fallback.measuredNuclides;

  return {
    stationMode,
    cameraMode,
    cutaway: typeof obj.cutaway === "boolean" ? obj.cutaway : fallback.cutaway,
    selectedPartId:
      typeof obj.selectedPartId === "string" && VALID_IDS.has(obj.selectedPartId)
        ? obj.selectedPartId
        : null,
    selectedNuclideId,
    magneticFieldT: clampParameterForPenning(
      Number(obj.magneticFieldT ?? fallback.magneticFieldT),
      PENNING_MAGNETIC_FIELD_SPEC.min,
      PENNING_MAGNETIC_FIELD_SPEC.max,
    ),
    measuredNuclides: measuredNuclides.length > 0 ? measuredNuclides : fallback.measuredNuclides,
    detectorType: obj.detectorType === "NaI(Tl)" ? "NaI(Tl)" : "HPGe",
    neutronFluxScale: clampParameterForPenning(
      Number(obj.neutronFluxScale ?? fallback.neutronFluxScale),
      GAMMA_NEUTRON_FLUX_SPEC.min,
      GAMMA_NEUTRON_FLUX_SPEC.max,
    ),
    acquisitionSec: clampParameterForPenning(
      Number(obj.acquisitionSec ?? fallback.acquisitionSec),
      GAMMA_ACQUISITION_TIME_SPEC.min,
      GAMMA_ACQUISITION_TIME_SPEC.max,
    ),
    mcaCursorChannel: Math.max(0, Math.min(127, Math.round(Number(obj.mcaCursorChannel ?? 111)))),
    gammaMeasured: Boolean(obj.gammaMeasured),
  };
}
