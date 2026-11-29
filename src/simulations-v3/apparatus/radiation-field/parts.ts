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
    description: "Góc nhìn toàn cảnh buồng chì chuẩn trực, vùng trường điện/từ, cổng chắn và màn huỳnh quang cong",
    position: [0.15, 2.95, 11.8],
    target: [0.15, -0.1, 0],
    fov: 40,
  },
  {
    mode: "collimator",
    label: "Cận buồng chì",
    badge: "Nguồn ☢",
    description: "Cận cảnh mặt cắt khối chì chuẩn trực chứa nguồn hỗn hợp và cầu dao đảo cực cơ khí",
    position: [-3.55, 1.45, 5.6],
    target: [-4.35, -0.35, 0.3],
    fov: 38,
    autoCutaway: true,
  },
  {
    mode: "field_chamber",
    label: "Vùng trường E / B",
    badge: "Lực F",
    description: "Trực diện bản tụ phẳng ±U hoặc cực nam châm điện N–S để đối chiếu nhánh tách α, β⁻, β⁺, γ",
    position: [0.0, 0.65, 8.6],
    target: [0.0, 0.0, 0],
    fov: 40,
  },
  {
    mode: "phosphor_screen",
    label: "Cổng chắn & Màn thu",
    badge: "ZnS",
    description: "Cận cảnh cổng trượt Giấy / Nhôm / Chì và dải vết sáng tán sắc trên màn huỳnh quang cong",
    position: [3.25, 1.55, 6.3],
    target: [4.25, 0.0, 0],
    fov: 39,
  },
] as const;

export const RADIATION_FIELD_COMPONENTS: readonly ApparatusComponent[] = [
  {
    id: "lead-collimator-pig",
    nameVi: "Buồng chì chuẩn trực chứa nguồn hỗn hợp",
    nameEn: "Lead Collimator Pig & Mixed Source",
    category: "collimator",
    role: "Khối chì dày hấp thụ tia phóng xạ lệch hướng, chỉ cho một chùm hẹp chuẩn trực theo trục +X đi vào vùng trường.",
  },
  {
    id: "hv-capacitor-plates",
    nameVi: "Cặp bản tụ điện phẳng cao áp (±U)",
    nameEn: "HV Parallel Capacitor Plates",
    category: "control",
    role: "Tạo điện trường đều E thẳng đứng giữa hai bản cực; tác dụng lực điện F = qE kéo α, β⁺ về bản âm và β⁻ về bản dương.",
  },
  {
    id: "electromagnet-poles",
    nameVi: "Cặp cực nam châm điện N–S (Helmholtz)",
    nameEn: "Helmholtz Electromagnet Poles (N/S)",
    category: "control",
    role: "Tạo từ trường đều B vuông góc mặt phẳng bay; tác dụng lực Lorentz F = q(v × B) làm cong quỹ đạo các hạt mang điện.",
  },
  {
    id: "polarity-reversal-switch",
    nameVi: "Cầu dao đảo cực cơ khí DPDT",
    nameEn: "Mechanical Polarity-Reversal Knife Switch",
    category: "control",
    role: "Đảo chiều điện áp ±U trên hai bản tụ hoặc đảo chiều dòng điện kích từ N↔S, làm đảo ngược đồng thời chiều lệch của α, β⁻, β⁺.",
  },
  {
    id: "sliding-absorber-gate",
    nameVi: "Cổng trượt vật chắn Giấy / Nhôm / Chì",
    nameEn: "Sliding Paper / Al / Pb Absorber Gate",
    category: "target",
    role: "Đưa lần lượt tờ giấy (~0,1–1 mm), tấm nhôm (vài mm) hoặc khối chì dày vào chùm tia để kiểm chứng độ đâm xuyên Hình 23.4 SGK.",
  },
  {
    id: "curved-phosphor-screen",
    nameVi: "Màn huỳnh quang cong ZnS & dải thu hạt",
    nameEn: "Curved ZnS Phosphor Detector Strip",
    category: "detector",
    role: "Phát sáng tại vị trí các nhánh tia chạm tới: vệt α lệch nhẹ, dải quạt tán sắc vận tốc của β⁻/β⁺ đối diện nhau và điểm γ truyền thẳng ở tâm.",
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
