/**
 * Component registry, camera presets, and persisted state schema for the 3D Accelerator Mass
 * Spectrometer (AMS) Radiocarbon (¹⁴C) Dating Apparatus (`b23_carbon14`, SGK tr. 108–109).
 */

import { clampParameter, type ApparatusCameraSpec, type ApparatusComponent } from "../../core/types";
import {
  AMS_FRACTION_MODERN_SPEC,
  AMS_TERMINAL_VOLTAGE_MV_SPEC,
  type AmsSampleId,
} from "../../physics/ams-carbon14-engine";

export type AmsCarbon14CameraMode =
  | "overview"
  | "ion_source"
  | "tandem_stripper"
  | "magnet_detector";

export const AMS_CARBON14_CAMERA_PRESETS: readonly ApparatusCameraSpec<AmsCarbon14CameraMode>[] = [
  {
    mode: "overview",
    label: "Toàn tuyến AMS 3D",
    badge: "AMS",
    description: "Toàn cảnh mâm mẫu khảo cổ, nguồn phun Cs⁺, máy gia tốc Tandem +3 MV, nam châm phân tích và đầu dò ¹⁴C",
    position: [0.1, 3.85, 11.4],
    target: [0.0, -0.1, 0],
    fov: 40,
  },
  {
    mode: "ion_source",
    label: "Mâm mẫu & Nguồn Cs⁺",
    badge: "C⁻",
    description: "Cận cảnh mâm xoay mẫu khảo cổ graphit hóa và chùm ion Cs⁺ bắn phá tạo chùm âm C⁻",
    position: [-4.55, 1.55, 4.8],
    target: [-5.1, -0.1, 0],
    fov: 38,
  },
  {
    mode: "tandem_stripper",
    label: "Mặt cắt Gia tốc Tandem +3 MV",
    badge: "C⁻→C³⁺",
    description: "Cận cảnh cực cao áp +3 MV và kênh bóc electron phá hủy hoàn toàn phân tử nhiễu ¹³CH / ¹²CH₂",
    position: [-1.85, 1.65, 5.2],
    target: [-1.95, 0.0, 0],
    fov: 38,
    autoCutaway: true,
  },
  {
    mode: "magnet_detector",
    label: "Nam châm tách ¹²C / ¹³C / ¹⁴C",
    badge: "¹⁴C³⁺",
    description: "Cận cảnh nam châm lưỡng cực tách ¹²C³⁺, ¹³C³⁺ vào cốc Faraday lệch trục và dẫn ¹⁴C³⁺ vào buồng ion hóa khí",
    position: [2.85, 2.55, 5.6],
    target: [2.75, -0.1, 0],
    fov: 39,
    autoCutaway: true,
  },
] as const;

export const AMS_CARBON14_COMPONENTS: readonly ApparatusComponent[] = [
  {
    id: "sample-wheel-source",
    nameVi: "Mâm xoay mẫu khảo cổ & Nguồn phún xạ Cs⁺",
    nameEn: "Archaeological Sample Wheel & Cs⁺ Sputter Source",
    category: "source",
    role: "Chứa các bia than hóa từ mẫu gỗ tươi, vải cổ, than hang động, xương hóa thạch; chùm Cs⁺ bắn phá tạo ion âm C⁻ (loại bỏ ¹⁴N ngay từ đầu vì ¹⁴N⁻ không bền).",
  },
  {
    id: "tandem-accelerator",
    nameVi: "Máy gia tốc tĩnh điện đôi Tandem (+3 MV)",
    nameEn: "High-Voltage Tandem Electrostatic Accelerator",
    category: "collimator",
    role: "Hút chùm âm C⁻ về cực dương +3 MV ở giữa, sau khi đổi điện tích thành C³⁺ lại đẩy tiếp lần 2 lên tổng động năng E = (1 + 3)·e·V_T = 12 MeV.",
  },
  {
    id: "stripper-canal",
    nameVi: "Kênh khí / màng bóc electron & Phá phân tử nhiễu",
    nameEn: "Central Electron Stripper & Molecular Dissociator",
    category: "target",
    role: "Bóc 4 electron biến C⁻ thành C³⁺, đồng thời làm nổ Coulomb phá vỡ sạch các phân tử đồng khối lượng ¹³CH và ¹²CH₂ để không lẫn vào kênh khối 14.",
  },
  {
    id: "analyzing-magnet",
    nameVi: "Nam châm lưỡng cực phân tích tỉ số khối",
    nameEn: "High-Energy Analyzing Dipole Magnet",
    category: "collimator",
    role: "Dùng lực Lorentz bẻ cong chùm C³⁺ theo bán kính r ∝ √A: ¹²C³⁺ nhẹ hơn uốn gắt nhất, ¹³C³⁺ uốn vừa, còn ¹⁴C³⁺ đi đúng khe chuẩn trực vào đầu dò.",
  },
  {
    id: "faraday-cups",
    nameVi: "Cặp cốc Faraday lệch trục thu dòng ¹²C³⁺ & ¹³C³⁺",
    nameEn: "Off-Axis ¹²C & ¹³C Faraday Cups",
    category: "measurement",
    role: "Đo dòng điện cường độ lớn (µA, nA) của các đồng vị bền ¹²C³⁺ và ¹³C³⁺ làm mẫu số chuẩn xác cho tỉ số ¹⁴C / ¹²C.",
  },
  {
    id: "gas-ionization-detector",
    nameVi: "Đầu dò ion hóa khí đếm từng hạt ¹⁴C³⁺ & Trạm định tuổi",
    nameEn: "Gas Ionization ΔE–E Detector & Dating Workstation",
    category: "detector",
    role: "Đếm trực tiếp từng hạt nhân ¹⁴C³⁺ hiếm hoi (không cần đợi nó phân rã!) và khớp tuổi khảo cổ t = −5 730·log₂(N/N₀).",
  },
] as const;

export const B23_AMS_CARBON14_STORAGE_KEY = "b23-ams-carbon14-v3-v1";

export interface PersistedAmsCarbon14State {
  readonly cameraMode: AmsCarbon14CameraMode;
  readonly cutaway: boolean;
  readonly selectedPartId: string | null;
  readonly sampleId: AmsSampleId;
  readonly customFractionModern: number;
  readonly terminalVoltageMv: number;
  readonly testedPresetsCount: number;
  readonly answerInput: string;
  readonly answerSubmitted: boolean;
}

export const INITIAL_AMS_CARBON14_STATE: PersistedAmsCarbon14State = {
  cameraMode: "overview",
  cutaway: true,
  selectedPartId: null,
  sampleId: "cave_charcoal",
  customFractionModern: 0.35,
  terminalVoltageMv: 3.0,
  testedPresetsCount: 1,
  answerInput: "",
  answerSubmitted: false,
};

export function parseAmsCarbon14State(
  raw: unknown,
  fallback: PersistedAmsCarbon14State = INITIAL_AMS_CARBON14_STATE,
): PersistedAmsCarbon14State {
  if (!raw || typeof raw !== "object") return fallback;
  const o = raw as Record<string, unknown>;
  const cameraMode: AmsCarbon14CameraMode =
    o.cameraMode === "overview" ||
    o.cameraMode === "ion_source" ||
    o.cameraMode === "tandem_stripper" ||
    o.cameraMode === "magnet_detector"
      ? o.cameraMode
      : fallback.cameraMode;
  const selectedPartId =
    typeof o.selectedPartId === "string" &&
    AMS_CARBON14_COMPONENTS.some((c) => c.id === o.selectedPartId)
      ? o.selectedPartId
      : null;
  const sampleId: AmsSampleId =
    o.sampleId === "living_wood" ||
    o.sampleId === "ancient_linen" ||
    o.sampleId === "cave_charcoal" ||
    o.sampleId === "fossil_bone" ||
    o.sampleId === "custom"
      ? o.sampleId
      : fallback.sampleId;
  const customFractionModern =
    typeof o.customFractionModern === "number"
      ? clampParameter(
          o.customFractionModern,
          AMS_FRACTION_MODERN_SPEC.min,
          AMS_FRACTION_MODERN_SPEC.max,
        )
      : fallback.customFractionModern;
  const terminalVoltageMv =
    typeof o.terminalVoltageMv === "number"
      ? clampParameter(
          o.terminalVoltageMv,
          AMS_TERMINAL_VOLTAGE_MV_SPEC.min,
          AMS_TERMINAL_VOLTAGE_MV_SPEC.max,
        )
      : fallback.terminalVoltageMv;
  const testedPresetsCount =
    typeof o.testedPresetsCount === "number" && Number.isFinite(o.testedPresetsCount)
      ? Math.max(1, Math.floor(o.testedPresetsCount))
      : fallback.testedPresetsCount;

  return {
    cameraMode,
    cutaway: typeof o.cutaway === "boolean" ? o.cutaway : fallback.cutaway,
    selectedPartId,
    sampleId,
    customFractionModern,
    terminalVoltageMv,
    testedPresetsCount,
    answerInput: typeof o.answerInput === "string" ? o.answerInput.slice(0, 24) : "",
    answerSubmitted: Boolean(o.answerSubmitted),
  };
}
