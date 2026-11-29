/**
 * Component registry, camera presets, and persisted state schema for the 3D Radiation Field
 * Deflection & Cloud Chamber Apparatus (Bài 23, SGK Vật lí 12 KNTT tr. 105–107).
 */

import type { ApparatusCameraSpec, ApparatusComponent } from "../../core/types";
import type {
  AbsorberMaterial,
  FieldPolarity,
  FieldRegionMode,
  RadiationSpecies,
} from "../../physics/radiation-field-engine";

export type RadiationFieldCameraMode =
  | "overview"
  | "collimator"
  | "field_chamber"
  | "phosphor_screen";

export const RADIATION_FIELD_CAMERA_PRESETS: readonly ApparatusCameraSpec<RadiationFieldCameraMode>[] = [
  {
    mode: "overview",
    label: "Toàn cảnh 3D",
    badge: "360°",
    description:
      "Góc nhìn toàn cảnh buồng chì chuẩn trực, hộp chân không khung đồng, vùng trường E/B, cổng chắn và màn huỳnh quang ZnS khắc vạch mm",
    position: [0.15, 2.95, 11.8],
    target: [0.15, -0.1, 0],
    fov: 40,
  },
  {
    mode: "collimator",
    label: "Cận buồng chì",
    badge: "Nguồn ☢",
    description: "Cận cảnh mặt cắt khối chì khoan sâu chuẩn trực chứa nguồn hỗn hợp và cầu dao đảo cực cơ khí",
    position: [-3.55, 1.45, 5.6],
    target: [-4.35, -0.35, 0.3],
    fov: 38,
    autoCutaway: true,
  },
  {
    mode: "field_chamber",
    label: "Vùng trường E / B",
    badge: "Lực F",
    description: "Trực diện bản tụ phẳng ±U hoặc nam châm điện chữ U quấn dây đồng để đối chiếu nhánh tách α, β⁻, β⁺, γ",
    position: [0.0, 0.65, 8.6],
    target: [0.0, 0.0, 0],
    fov: 40,
  },
  {
    mode: "phosphor_screen",
    label: "Cổng chắn & Màn thu",
    badge: "ZnS mm",
    description: "Cận cảnh cổng trượt Giấy / Nhôm / Chì và dải vết sáng tán sắc trên màn huỳnh quang ZnS khắc vạch mm",
    position: [3.25, 1.55, 6.3],
    target: [4.25, 0.0, 0],
    fov: 39,
  },
] as const;

export const RADIATION_FIELD_COMPONENTS: readonly ApparatusComponent[] = [
  {
    id: "lead-collimator-pig",
    nameVi: "Khối chì khoan sâu chuẩn trực nguồn hỗn hợp",
    nameEn: "Deep-Drilled Lead Collimator Block & Source",
    category: "collimator",
    pinCode: "R₀",
    pinLabel: "Khối chì chuẩn trực ☢",
    pinAccent: "#fb923c",
    anchor3D: [-5.25, 0.78, 0],
    explodedOffset: [-1.55, 0.2, 0],
    inspectCameraOffset: [1.8, 1.15, 3.3],
    materialVi:
      "Khối hợp kim chì–antimon tỉ trọng 11,34 g/cm³ khoan kênh chuẩn trực sâu kèm ống lót đồng thau định tâm.",
    role: "Hấp thụ các tia phóng xạ phát lệch hướng, chỉ cho một chùm tia mảnh song song theo trục +X đi vào vùng điện – từ trường.",
    whatIfRemovedVi:
      "Chùm α, β⁻, β⁺, γ phát đẳng hướng ra 4π sr làm các dải sáng trên màn ZnS chồng lấp hoàn toàn, không phân biệt được góc lệch.",
  },
  {
    id: "hv-capacitor-plates",
    nameVi: "Cặp bản tụ phẳng cao áp (±U) & cọc đấu Đỏ/Đen",
    nameEn: "HV Parallel Capacitor Plates & Red/Black Binding Posts",
    category: "control",
    pinCode: "±U",
    pinLabel: "Bản tụ điện phẳng ±U",
    pinAccent: "#38bdf8",
    anchor3D: [-0.4, 2.55, 0.5],
    explodedOffset: [0, 1.35, 0],
    inspectCameraOffset: [1.6, 1.1, 4.2],
    materialVi:
      "Hai bản đồng mạ niken phẳng song song gắn trên trụ sứ cách điện cao áp, nối ra cặp cọc đấu dây Đỏ (+) và Đen (−).",
    role: "Tạo điện trường đều E⃗ thẳng đứng giữa hai bản cực; tác dụng lực điện F⃗_E = qE⃗ kéo α, β⁺ về bản âm và β⁻ về bản dương.",
    whatIfRemovedVi:
      "Ở chế độ khảo sát điện trường sẽ không có E⃗ đều, mọi tia đều bay thẳng như nhau và không xác định được dấu điện tích.",
  },
  {
    id: "electromagnet-poles",
    nameVi: "Nam châm điện chữ U quấn dây đồng (Cực N–S)",
    nameEn: "Copper-Wound U-Shaped Electromagnet Poles",
    category: "control",
    pinCode: "B⃗",
    pinLabel: "Nam châm điện chữ U (N–S)",
    pinAccent: "#f59e0b",
    anchor3D: [0.4, -0.45, -1.85],
    explodedOffset: [0, 0.35, -1.65],
    inspectCameraOffset: [1.9, 1.25, 4.4],
    materialVi:
      "Gông từ thép kĩ thuật non hình chữ U ghép hai cuộn dây đồng tráng men nhiều vòng tạo từ trường đều B⃗ giữa hai má cực.",
    role: "Tạo từ trường đều B⃗ vuông góc mặt phẳng bay; tác dụng lực Lorentz F⃗_B = q(v⃗ × B⃗) theo quy tắc bàn tay trái làm cong quỹ đạo các hạt mang điện.",
    whatIfRemovedVi:
      "Không có lực Lorentz từ trường B⃗ để uốn cong quỹ đạo tròn R = mv/(|q|B) nhằm so sánh độ cứng từ của tia α và tia β.",
  },
  {
    id: "polarity-reversal-switch",
    nameVi: "Cầu dao đảo cực cơ khí hai ngả (DPDT)",
    nameEn: "Mechanical DPDT Polarity-Reversal Knife Switch",
    category: "control",
    pinCode: "⇄",
    pinLabel: "Cầu dao đảo cực DPDT",
    pinAccent: "#fbbf24",
    anchor3D: [-3.4, -2.35, 1.95],
    explodedOffset: [-0.85, -0.55, 1.15],
    inspectCameraOffset: [1.3, 1.1, 2.7],
    materialVi:
      "Đế bakelit cách điện gắn 6 má kẹp đồng lá đàn hồi và tay gạt cầu dao đảo chéo cực tính nguồn DC.",
    role: "Đảo chiều điện áp ±U trên cọc Đỏ/Đen hoặc đảo chiều dòng kích từ N↔S, làm đảo ngược đồng thời chiều lệch của α, β⁻, β⁺ trong khi tia γ vẫn truyền thẳng.",
    whatIfRemovedVi:
      "Không thể kiểm chứng đối chứng rằng độ lệch là do lực điện từ phụ thuộc chiều trường chứ không phải do lệch cơ học của khe chuẩn trực.",
  },
  {
    id: "sliding-absorber-gate",
    nameVi: "Cổng trượt vật chắn Giấy / Nhôm / Chì",
    nameEn: "Sliding Paper / Al / Pb Absorber Gate",
    category: "target",
    pinCode: "Chắn",
    pinLabel: "Cổng chắn Giấy/Al/Pb",
    pinAccent: "#22d3ee",
    anchor3D: [3.65, 1.65, 0],
    explodedOffset: [0.85, 0.95, 0.75],
    inspectCameraOffset: [1.5, 1.1, 3.5],
    materialVi:
      "Khung dẫn hướng nhôm định hình giữ các tấm chuẩn: giấy xenlulô (~0,1 mm), nhôm Al (3 mm) và chì Pb (25 mm).",
    role: "Đưa lần lượt tờ giấy, tấm nhôm hoặc khối chì vào chùm tia đã tách nhánh để kiểm chứng khả năng đâm xuyên khác biệt rõ rệt của α, β, γ (Hình 23.4 SGK).",
    whatIfRemovedVi:
      "Không thể phân biệt trực tiếp khả năng đâm xuyên của ba loại tia qua từng lớp vật liệu chuẩn ngay trước màn huỳnh quang.",
  },
  {
    id: "curved-phosphor-screen",
    nameVi: "Màn huỳnh quang ZnS khắc vạch mm",
    nameEn: "Millimeter-Graduated Curved ZnS Phosphor Screen",
    category: "detector",
    pinCode: "ZnS",
    pinLabel: "Màn ZnS khắc vạch mm",
    pinAccent: "#4ade80",
    anchor3D: [4.95, 0.0, 0],
    explodedOffset: [1.55, 0.15, 0],
    inspectCameraOffset: [-1.4, 0.95, 3.4],
    materialVi:
      "Dải kính cong phủ lớp tinh thể kẽm sunfua pha bạc ZnS(Ag) ghép khung thước đồng khắc vạch chia milimét từ −50 mm đến +50 mm.",
    role: "Phát sáng tại vị trí các nhánh tia chạm tới và cho phép đọc độ lệch y (mm): vệt α lệch nhẹ, quạt tán sắc vận tốc β⁻/β⁺ lệch mạnh đối xứng và điểm γ ở 0 mm.",
    whatIfRemovedVi:
      "Tia phóng xạ không nhìn thấy bằng mắt thường nên học sinh không đọc được vị trí đốm sáng và dải tán sắc sau khi ra khỏi vùng trường.",
  },
] as const;

export const B23_RADIATION_FIELD_STORAGE_KEY = "b23-radiation-field-v3-v1";

export type BeamSelectionMode = "all" | RadiationSpecies;

export interface PersistedRadiationFieldState {
  readonly cameraMode: RadiationFieldCameraMode;
  readonly cutaway: boolean;
  readonly selectedPartId: string | null;
  readonly beamSelection: BeamSelectionMode;
  readonly fieldMode: FieldRegionMode;
  readonly polarity: FieldPolarity;
  readonly absorber: AbsorberMaterial;
  readonly showCondensation: boolean;
  readonly showExplanatoryModel: boolean;
  readonly testedElectric: boolean;
  readonly testedMagnetic: boolean;
  readonly testedPolarityFlip: boolean;
  readonly quizChoice: number | null;
  readonly quizSubmitted: boolean;
}

export const INITIAL_RADIATION_FIELD_STATE: PersistedRadiationFieldState = {
  cameraMode: "overview",
  cutaway: true,
  selectedPartId: null,
  beamSelection: "all",
  fieldMode: "electric",
  polarity: "normal",
  absorber: "none",
  showCondensation: true,
  showExplanatoryModel: true,
  testedElectric: true,
  testedMagnetic: false,
  testedPolarityFlip: false,
  quizChoice: null,
  quizSubmitted: false,
};

export function parseRadiationFieldState(
  raw: unknown,
  fallback: PersistedRadiationFieldState = INITIAL_RADIATION_FIELD_STATE,
): PersistedRadiationFieldState {
  if (!raw || typeof raw !== "object") return fallback;
  const o = raw as Record<string, unknown>;
  const cameraMode: RadiationFieldCameraMode =
    o.cameraMode === "overview" ||
    o.cameraMode === "collimator" ||
    o.cameraMode === "field_chamber" ||
    o.cameraMode === "phosphor_screen"
      ? o.cameraMode
      : fallback.cameraMode;
  const selectedPartId =
    typeof o.selectedPartId === "string" &&
    RADIATION_FIELD_COMPONENTS.some((c) => c.id === o.selectedPartId)
      ? o.selectedPartId
      : null;
  const validBeam: BeamSelectionMode =
    o.beamSelection === "all" ||
    o.beamSelection === "alpha" ||
    o.beamSelection === "beta_minus" ||
    o.beamSelection === "beta_plus" ||
    o.beamSelection === "gamma"
      ? o.beamSelection
      : fallback.beamSelection;
  const validField: FieldRegionMode =
    o.fieldMode === "none" || o.fieldMode === "electric" || o.fieldMode === "magnetic"
      ? o.fieldMode
      : fallback.fieldMode;
  const validPolarity: FieldPolarity =
    o.polarity === "normal" || o.polarity === "reversed" ? o.polarity : fallback.polarity;
  const validAbsorber: AbsorberMaterial =
    o.absorber === "none" ||
    o.absorber === "paper" ||
    o.absorber === "aluminum" ||
    o.absorber === "lead"
      ? o.absorber
      : fallback.absorber;

  return {
    cameraMode,
    cutaway: typeof o.cutaway === "boolean" ? o.cutaway : fallback.cutaway,
    selectedPartId,
    beamSelection: validBeam,
    fieldMode: validField,
    polarity: validPolarity,
    absorber: validAbsorber,
    showCondensation:
      typeof o.showCondensation === "boolean" ? o.showCondensation : fallback.showCondensation,
    showExplanatoryModel:
      typeof o.showExplanatoryModel === "boolean"
        ? o.showExplanatoryModel
        : fallback.showExplanatoryModel,
    testedElectric: Boolean(o.testedElectric) || validField === "electric",
    testedMagnetic: Boolean(o.testedMagnetic) || validField === "magnetic",
    testedPolarityFlip: Boolean(o.testedPolarityFlip) || validPolarity === "reversed",
    quizChoice:
      typeof o.quizChoice === "number" && [0, 1, 2, 3].includes(o.quizChoice)
        ? o.quizChoice
        : null,
    quizSubmitted: Boolean(o.quizSubmitted),
  };
}

export const ABSORBER_LABELS: Readonly<Record<AbsorberMaterial, string>> = {
  none: "Không đặt vật chắn",
  paper: "Tờ giấy (~0,1–1 mm)",
  aluminum: "Tấm nhôm (3 mm)",
  lead: "Khối chì dày (25 mm)",
};

export const RADIATION_FIELD_QUIZ_OPTIONS = [
  "Tia α lệch mạnh hơn tia β⁻ vì điện tích +2e có độ lớn gấp đôi −e; tia γ lệch nhẹ về bản dương.",
  "Trong cả điện trường và từ trường, tia β⁻ và β⁺ lệch mạnh theo hai chiều ngược nhau (kèm dải tán sắc vận tốc), tia α lệch cùng chiều với β⁺ nhưng ít cong hơn nhiều (do m_α ≈ 7 300 m_e), còn tia γ đi thẳng không lệch.",
  "Khi đảo cực điện trường hoặc đảo cực từ trường, chiều lệch của α, β⁻, β⁺ giữ nguyên không đổi.",
  "Trong buồng sương, tia γ để lại vệt ngưng tụ dày và đậm nhất vì đâm xuyên mạnh nhất.",
] as const;

export const RADIATION_FIELD_CORRECT_QUIZ_INDEX = 1;
