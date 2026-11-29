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
      "Quan sát tổng thể trạm thực nghiệm kép: Bẫy Penning siêu dẫn bên trái và hệ phổ kế gamma bắt neutron ¹₁H(n, γ)²₁H bên phải.",
    position: [0.2, 4.1, 7.6],
    target: [0.1, 0.85, -0.15],
    fov: 42,
    autoCutaway: false,
  },
  {
    mode: "penning_trap",
    label: "Cận Bẫy Penning (Mặt cắt)",
    badge: "Điện cực hyperbol & quỹ đạo cyclotron f_c",
    description:
      "Mở mặt cắt buồng chân không UHV và cuộn dây siêu dẫn để quan sát bó ion hạt nhân trần chuyển động tròn với tần số f_c = qB/(2πm).",
    position: [-1.95, 2.15, 3.45],
    target: [-1.95, 1.02, 0],
    fov: 38,
    autoCutaway: true,
  },
  {
    mode: "gamma_station",
    label: "Cận Trạm ¹H(n, γ)²H",
    badge: "Bia giàu Hydrogen & đầu dò NaI(Tl)/HPGe",
    description:
      "Quan sát chùm neutron nhiệt bắn vào bia giàu प्रोटॉन (paraffin/nước), phát tia γ 2,2246 MeV đi vào đầu dò nhấp nháy bọc chì.",
    position: [1.85, 2.25, 3.65],
    target: [1.85, 0.92, 0.3],
    fov: 39,
    autoCutaway: true,
  },
  {
    mode: "instruments",
    label: "Tủ đo tần số & MCA",
    badge: "Máy đếm tần số f_c & Phổ kế đa kênh",
    description:
      "Nhìn trực diện hai khối điện tử NIM: Máy đếm tần số cộng hưởng Cyclotron độ chính xác 10⁻⁸ u và Phổ kế biên độ đa kênh MCA.",
    position: [0.0, 2.35, 3.9],
    target: [0.0, 0.65, -1.55],
    fov: 40,
  },
] as const;

export const PENNING_GAMMA_COMPONENTS: readonly ApparatusComponent[] = [
  {
    id: "superconducting-solenoid",
    nameVi: "Nam châm solenoid siêu dẫn & buồng UHV",
    nameEn: "Superconducting Solenoid & UHV Chamber",
    category: "structure",
    role: "Tạo từ trường đều siêu mạnh B = 5,0–9,0 T trong chân không siêu cao (10⁻¹⁰ mbar) để bẫy ion hạt nhân trần không va chạm với khí dư.",
  },
  {
    id: "hyperbolic-electrodes",
    nameVi: "Hệ điện cực vòng & nắp hyperbol tứ cực",
    nameEn: "Hyperbolic Ring & Endcap Quadrupole Electrodes",
    category: "target",
    role: "Tạo thế tĩnh điện tứ cực giam giữ ion theo trục, kết hợp từ trường B giữ bó ion ᴬᶻX quay trên quỹ đạo cyclotron.",
  },
  {
    id: "cyclotron-counter",
    nameVi: "Đầu thu ảnh điện & Máy đếm tần số Cyclotron",
    nameEn: "Image-Current Pickup & FT-ICR Frequency Counter",
    category: "measurement",
    role: "Thu dòng ảnh cảm ứng qua cáp đồng trục BNC để đo tần số f_c = qB/(2πm), suy ra khối lượng hạt nhân m_X tới độ chính xác 10⁻⁸ u.",
  },
  {
    id: "thermal-neutron-collimator",
    nameVi: "Ống chuẩn trực chùm neutron nhiệt",
    nameEn: "Collimated Thermal Neutron Port",
    category: "source",
    role: "Dẫn chùm neutron chậm định hướng bắn vào bia giàu nguyên tử Hydrogen ở Chế độ 2 (thí nghiệm Chadwick–Goldhaber).",
  },
  {
    id: "hydrogen-target",
    nameVi: "Bia giàu Hydrogen (Paraffin / Nước tinh khiết)",
    nameEn: "Hydrogen-Rich Paraffin/Water Target",
    category: "target",
    role: "Proton ¹₁H bắt neutron chậm tạo hạt nhân Deuteron ²₁H và phát ra photon gamma đơn sắc E_γ = 2,2246 MeV đúng bằng năng lượng liên kết E_lk(²H).",
  },
  {
    id: "shielded-gamma-detector",
    nameVi: "Đầu dò NaI(Tl) / HPGe bọc chì & PMT → MCA",
    nameEn: "Lead-Shielded Scintillation/HPGe Detector & PMT",
    category: "detector",
    role: "Hấp thụ tia γ 2,2246 MeV, khuếch đại xung qua ống nhân quang PMT truyền về phổ kế đa kênh MCA hiển thị đỉnh quang điện sắc nét.",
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
