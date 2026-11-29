import {
  clampParameter,
  type ApparatusCameraSpec,
  type ApparatusComponent,
} from "../../core/types";
import {
  TOKAMAK_DENSITY_SPEC,
  TOKAMAK_HEATING_POWER_SPEC,
  TOKAMAK_MAGNETIC_FIELD_SPEC,
  type TokamakReactionChannel,
} from "../../physics/tokamak-engine";

export type TokamakCameraMode =
  | "cutaway_overview"
  | "poloidal_section"
  | "top_toroidal"
  | "nbi_injector";

export const TOKAMAK_CAMERA_PRESETS: readonly ApparatusCameraSpec<TokamakCameraMode>[] = [
  {
    mode: "cutaway_overview",
    label: "Mặt cắt 270° ITER/JET",
    badge: "Toàn cảnh buồng xuyến Tokamak cắt góc 270°",
    description:
      "Quan sát tổng thể buồng chân không hình xuyến cắt mở 270°, 16 cuộn dây từ trường chữ D, ống phóng chùm hạt trung hòa NBI và dòng plasma xoắn ốc.",
    position: [4.6, 3.6, 5.2],
    target: [0, 0.95, 0],
    fov: 42,
    autoCutaway: true,
  },
  {
    mode: "poloidal_section",
    label: "Mặt cắt Poloidal & Diverter",
    badge: "Cận tiết diện plasma thắt từ, tấm chăn Li & Diverter",
    description:
      "Nhìn trực diện tiết diện cắt đứng để thấy cột plasma co thắt rời khỏi vách kim loại khi tăng B và neutron 14,1 MeV đập vào tấm chăn Lithium.",
    position: [2.85, 1.45, 3.65],
    target: [1.35, 0.95, 0.45],
    fov: 38,
    autoCutaway: true,
  },
  {
    mode: "top_toroidal",
    label: "Nhìn từ đỉnh (16 cuộn TF)",
    badge: "Đối xứng hình xuyến & đường sức xoắn B_tor + B_pol",
    description:
      "Góc nhìn từ trên cao xuống trục Solenoid trung tâm, 16 cuộn từ trường Toroidal chữ D và quỹ đạo xoắn ốc của > 1 000 ion D⁺ / T⁺.",
    position: [0.15, 7.2, 1.4],
    target: [0, 0.95, 0],
    fov: 42,
  },
  {
    mode: "nbi_injector",
    label: "Ống đốt nóng NBI & Anten RF",
    badge: " Hệ thống gia nhiệt plasma lên 100–150 triệu độ K",
    description:
      "Cận cảnh ống tiêm chùm nguyên tử trung hòa năng lượng cao (NBI) và cổng sóng cao tần cộng hưởng cyclotron ion (ICRH).",
    position: [-4.4, 2.25, 3.9],
    target: [-1.85, 0.98, 0.35],
    fov: 40,
  },
] as const;

export const TOKAMAK_COMPONENTS: readonly ApparatusComponent[] = [
  {
    id: "tf-pf-coils",
    nameVi: "16 cuộn dây siêu dẫn chữ D (TF) & vòng từ Poloidal (PF)",
    nameEn: "16 D-Shaped Superconducting TF Coils & PF Rings",
    category: "control",
    role: "Tạo từ trường hình xuyến cực mạnh B_tor (đến 5,3 T) kết hợp các vòng PF định hình và giữ plasma lơ lửng không chạm vách.",
  },
  {
    id: "central-solenoid",
    nameVi: "Cuộn cảm ứng Solenoid trung tâm (CS)",
    nameEn: "Central Transformer Solenoid",
    category: "source",
    role: "Biến thiên từ thông ở lõi trung tâm để cảm ứng dòng điện plasma hàng chục mega-ampe, sinh ra từ trường Poloidal B_pol uốn xoắn đường sức.",
  },
  {
    id: "vacuum-vessel-diverter",
    nameVi: "Buồng chân không hình xuyến thép không gỉ & Diverter đáy",
    nameEn: "Toroidal Stainless Vacuum Vessel & Tungsten Diverter",
    category: "structure",
    role: "Buồng chân không siêu sạch hình bánh vòng; máng Diverter bằng Tungsten ở đáy hút tro Helium (⁴₂He) và tạp chất ra ngoài.",
  },
  {
    id: "lithium-blanket",
    nameVi: "Tấm chăn tái tạo nhiên liệu Lithium (Breeding Blanket)",
    nameEn: "Lithium Tritium-Breeding & Thermal Blanket",
    category: "target",
    role: "Hấp thụ động năng neutron 14,1 MeV để đun sôi chất tải nhiệt phát điện, đồng thời tái tạo Tritium qua phản ứng ⁶₃Li + n → ⁴₂He + ³₁H.",
  },
  {
    id: "nbi-rf-heating",
    nameVi: "Ống tiêm chùm trung hòa (NBI) & Anten cao tần ICRH",
    nameEn: "Neutral Beam Injector (NBI) & ICRH RF Antenna",
    category: "collimator",
    role: "Bơm công suất đốt nóng phụ trợ P_heat = 5–60 MW nâng nhiệt độ plasma vượt rào thế Coulomb (T ≈ 10⁸ – 1,5·10⁸ K).",
  },
  {
    id: "helical-plasma",
    nameVi: "Cột plasma D⁺ / T⁺ xoắn ốc & chùm neutron 14,1 MeV",
    nameEn: "Helical Confined D–T Plasma & 14.1 MeV Fusion Neutrons",
    category: "detector",
    role: "Hàng nghìn hạt nhân nhẹ xoắn dọc đường sức B_tor + B_pol; khi thỏa tiêu chuẩn Lawson n·τ_E·T sẽ tổng hợp mạnh phát công suất nhiệt P_fus = Q · P_heat.",
  },
] as const;

const VALID_IDS = new Set<string>(TOKAMAK_COMPONENTS.map((c) => c.id));

export const TOKAMAK_STORAGE_KEY = "b22-tokamak-v3-state-v1";

export interface TokamakPersistedState {
  readonly cameraMode: TokamakCameraMode;
  readonly cutaway: boolean;
  readonly selectedPartId: string | null;
  readonly channel: TokamakReactionChannel;
  readonly magneticFieldT: number;
  readonly heatingPowerMW: number;
  readonly density20: number;
  readonly achievedBreakeven: boolean;
  readonly comparedChannels: boolean;
}

export const INITIAL_TOKAMAK_STATE: TokamakPersistedState = {
  cameraMode: "cutaway_overview",
  cutaway: true,
  selectedPartId: null,
  channel: "D_T",
  magneticFieldT: 4.8,
  heatingPowerMW: 45,
  density20: 1.0,
  achievedBreakeven: true,
  comparedChannels: false,
};

export function parseTokamakState(
  raw: unknown,
  fallback: TokamakPersistedState = INITIAL_TOKAMAK_STATE,
): TokamakPersistedState {
  if (!raw || typeof raw !== "object") return fallback;
  const obj = raw as Partial<TokamakPersistedState>;

  const cameraMode: TokamakCameraMode =
    obj.cameraMode === "cutaway_overview" ||
    obj.cameraMode === "poloidal_section" ||
    obj.cameraMode === "top_toroidal" ||
    obj.cameraMode === "nbi_injector"
      ? obj.cameraMode
      : fallback.cameraMode;

  return {
    cameraMode,
    cutaway: typeof obj.cutaway === "boolean" ? obj.cutaway : fallback.cutaway,
    selectedPartId:
      typeof obj.selectedPartId === "string" && VALID_IDS.has(obj.selectedPartId)
        ? obj.selectedPartId
        : null,
    channel: obj.channel === "D_D" ? "D_D" : "D_T",
    magneticFieldT: clampParameter(
      Number(obj.magneticFieldT ?? fallback.magneticFieldT),
      TOKAMAK_MAGNETIC_FIELD_SPEC.min,
      TOKAMAK_MAGNETIC_FIELD_SPEC.max,
    ),
    heatingPowerMW: clampParameter(
      Number(obj.heatingPowerMW ?? fallback.heatingPowerMW),
      TOKAMAK_HEATING_POWER_SPEC.min,
      TOKAMAK_HEATING_POWER_SPEC.max,
    ),
    density20: clampParameter(
      Number(obj.density20 ?? fallback.density20),
      TOKAMAK_DENSITY_SPEC.min,
      TOKAMAK_DENSITY_SPEC.max,
    ),
    achievedBreakeven: Boolean(obj.achievedBreakeven),
    comparedChannels: Boolean(obj.comparedChannels),
  };
}
