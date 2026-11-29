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
      "Quan sát tổng thể lồng sườn Cryostat, 16 cuộn từ trường chữ D có gân chịu lực, 2 ống tiêm tiếp tuyến NBI và cột plasma xoắn ốc đa lớp.",
    position: [4.8, 3.7, 5.4],
    target: [0, 0.98, 0],
    fov: 42,
    autoCutaway: true,
  },
  {
    mode: "poloidal_section",
    label: "Mặt cắt Poloidal & Divertor",
    badge: "Tiết diện chữ D, vách Beryllium, chăn Li & Divertor",
    description:
      "Nhìn trực diện tiết diện cắt đứng để thấy cột plasma thắt từ rời khỏi vách gạch Beryllium, máng Divertor Tungsten ở đáy và neutron 14,1 MeV đập vào chăn Lithium.",
    position: [2.95, 1.48, 3.75],
    target: [1.35, 0.95, 0.45],
    fov: 38,
    autoCutaway: true,
  },
  {
    mode: "top_toroidal",
    label: "Nhìn từ đỉnh (16 cuộn TF)",
    badge: "Đối xứng hình xuyến & 2 ống tiêm tiếp tuyến NBI",
    description:
      "Góc nhìn từ trên cao xuống trục Solenoid phân đoạn trung tâm, 16 cuộn TF chữ D, hai ống tiêm NBI tiếp tuyến và quỹ đạo xoắn ốc > 1 000 ion D⁺ / T⁺.",
    position: [0.15, 7.4, 1.4],
    target: [0, 0.98, 0],
    fov: 42,
  },
  {
    mode: "nbi_injector",
    label: "Cặp ống tiêm NBI & Cửa sổ",
    badge: "Gia nhiệt tiếp tuyến 100–150 triệu K",
    description:
      "Cận cảnh 2 ống tiêm chùm nguyên tử trung hòa (NBI) gắn mặt bích ConFlat, cửa sổ quan sát thạch anh và cổng sóng cao tần ICRH.",
    position: [-4.6, 2.35, 4.1],
    target: [-1.85, 0.98, 0.35],
    fov: 40,
  },
] as const;

export const TOKAMAK_COMPONENTS: readonly ApparatusComponent[] = [
  {
    id: "tf-pf-coils",
    nameVi: "Lồng sườn Cryostat, 16 cuộn chữ D (TF) & 6 vòng PF",
    nameEn: "Cryostat Rib Cage, 16 Finned D-Coils (TF) & 6 PF Rings",
    category: "control",
    pinCode: "TF",
    pinLabel: "16 Cuộn TF & PF",
    pinAccent: "#38bdf8",
    anchor3D: [0.0, 2.38, -2.15],
    explodedOffset: [0, 1.48, 0],
    inspectCameraOffset: [2.8, 1.8, 3.6],
    materialVi: "Dây siêu dẫn Nb₃Sn / NbTi làm lạnh 4,5 K đặt trong vỏ thép chịu lực gân tăng cứng và khung sườn Cryostat chân không.",
    whatIfRemovedVi: "Mất từ trường giam giữ hình xuyến B_toroidal, plasma 100 triệu độ K nở bung chạm vách ngay tức khắc, dập tắt phản ứng nhiệt hạch.",
    role: "Tạo từ trường hình xuyến cực mạnh B_tor (đến 5,3 T) kết hợp 6 vòng PF định hình và thắt cột plasma lơ lửng không chạm vách.",
  },
  {
    id: "central-solenoid",
    nameVi: "Cuộn cảm ứng Solenoid trung tâm phân đoạn (CS)",
    nameEn: "Segmented Central Transformer Solenoid",
    category: "source",
    pinCode: "CS",
    pinLabel: "Solenoid Trung tâm",
    pinAccent: "#fbbf24",
    anchor3D: [0.0, 2.42, 0.0],
    explodedOffset: [0, 2.18, 0],
    inspectCameraOffset: [1.85, 1.25, 2.85],
    materialVi: "6 khối cuộn siêu dẫn Nb₃Sn xếp chồng đồng trục siết thanh giằng chịu lực dọc ở tâm hình xuyến.",
    whatIfRemovedVi: "Không cảm ứng được dòng điện plasma I_p → mất thành phần từ trường B_poloidal → hạt mang điện trôi dạt phân cực đập vào thành trên/dưới.",
    role: "Biến thiên từ thông cảm ứng dòng điện plasma ~15 MA, tạo từ trường Poloidal B_pol tổng hợp với B_tor thành đường sức từ xoắn ốc bền vững.",
  },
  {
    id: "vacuum-vessel-diverter",
    nameVi: "Buồng chân không vách Beryllium & Cassette Divertor đáy",
    nameEn: "Beryllium First-Wall Vessel & Tungsten Divertor Cassette",
    category: "structure",
    pinCode: "DIV",
    pinLabel: "Vách Be & Divertor",
    pinAccent: "#94a3b8",
    anchor3D: [2.05, 0.22, 0.65],
    explodedOffset: [0, -0.78, 0],
    inspectCameraOffset: [1.95, 1.15, 2.55],
    materialVi: "Vỏ kép thép không gỉ 316L(N)-IG lót gạch vách đầu Beryllium (Z=4 thấp) và máng Divertor bọc Tungsten chịu nhiệt > 3 000 °C ở đáy.",
    whatIfRemovedVi: "Tạp chất khí quyển và tro Helium (⁴₂He) tích tụ làm bức xạ hãm tăng vọt gây nguội tắt lõi plasma chỉ sau vài mili-giây.",
    role: "Duy trì chân không siêu sạch và dẫn luồng tro ⁴₂He cùng nhiệt thừa ở biên plasma xuống máng Divertor bơm hút ra ngoài.",
  },
  {
    id: "lithium-blanket",
    nameVi: "Tấm chăn tái tạo Tritium chứa Lithium (Breeding Blanket)",
    nameEn: "Lithium Tritium-Breeding & Thermal Blanket",
    category: "target",
    pinCode: "⁶Li",
    pinLabel: "Tấm chăn Lithium",
    pinAccent: "#f59e0b",
    anchor3D: [2.05, 1.42, -0.65],
    explodedOffset: [0.78, 0.54, 0],
    inspectCameraOffset: [1.85, 1.15, 2.45],
    materialVi: "Các mô-đun gốm Li₄SiO₄ / Li₂TiO₃ kết hợp chất nhân neutron Beryllium và kênh nước áp lực cao thu nhiệt.",
    whatIfRemovedVi: "Neutron 14,1 MeV (mang 80% năng lượng D–T) xuyên thẳng phá hủy cuộn dây siêu dẫn và không thu hồi được nhiệt năng cũng như nhiên liệu ³₁H.",
    role: "Hấp thụ động năng neutron 14,1 MeV để sinh điện năng, đồng thời tái tạo nhiên liệu Tritium qua phản ứng ⁶₃Li + ¹₀n → ⁴₂He + ³₁H.",
  },
  {
    id: "nbi-rf-heating",
    nameVi: "Cặp ống tiêm tiếp tuyến NBI & Cổng cao tần ICRH",
    nameEn: "Twin Tangential NBI Ducts & ICRH RF Port",
    category: "collimator",
    pinCode: "NBI",
    pinLabel: "2 Ống tiêm NBI",
    pinAccent: "#22d3ee",
    anchor3D: [-3.25, 1.22, 0.65],
    explodedOffset: [-1.25, 0.16, 0.35],
    inspectCameraOffset: [-2.15, 1.25, 2.65],
    materialVi: "Hai buồng trung hòa chùm Deuterium 1 MeV nối ống dẫn chân không mặt bích ConFlat, cửa sổ thạch anh và ăng-ten sóng ICRH.",
    whatIfRemovedVi: "Đốt nóng thuần trở Ohmic bão hòa ở ~20 triệu độ K, không đủ động năng để hạt nhân xuyên hầm qua rào thế đẩy Coulomb.",
    role: "Tiêm tiếp tuyến chùm nguyên tử trung hòa công suất P_heat = 5–60 MW nâng nhiệt độ plasma lên 100–150 triệu độ K.",
  },
  {
    id: "helical-plasma",
    nameVi: "Cột plasma D⁺/T⁺ đa lớp xoắn ốc & Neutron 14,1 MeV",
    nameEn: "Multi-Shell Helical D–T Plasma & 14.1 MeV Neutrons",
    category: "detector",
    pinCode: "D–T",
    pinLabel: "Plasma xoắn ốc",
    pinAccent: "#4ade80",
    anchor3D: [1.92, 1.05, 0.72],
    explodedOffset: [0, 0.32, 0],
    inspectCameraOffset: [1.8, 1.15, 2.35],
    materialVi: "Khí Deuterium – Tritium ion hóa hoàn toàn mật độ ~10²⁰ m⁻³ chuyển động xoắn dọc mặt từ B⃗_toroidal + B⃗_poloidal.",
    whatIfRemovedVi: "Không có nhiên liệu hạt nhân nhẹ ở trạng thái plasma nhiệt độ siêu cao thì không thể xảy ra phản ứng tổng hợp hạt nhân.",
    role: "Khi đạt tiêu chuẩn Lawson n·τ_E·T, các hạt nhân xuyên hầm Coulomb tổng hợp mạnh phát công suất nhiệt hạch P_fus = Q · P_heat.",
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
