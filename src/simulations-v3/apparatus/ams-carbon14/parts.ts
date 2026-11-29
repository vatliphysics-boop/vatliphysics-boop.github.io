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
    description:
      "Toàn cảnh bệ phòng sạch, mâm mẫu khảo cổ, súng Cs⁺, nam châm tiêm, bình gia tốc Tandem +3 MV, nam châm phân tích và buồng đếm ΔE–E",
    position: [0.1, 3.85, 11.4],
    target: [0.0, -0.1, 0],
    fov: 40,
  },
  {
    mode: "ion_source",
    label: "Mâm mẫu & Súng Cs⁺",
    badge: "C⁻",
    description: "Cận cảnh mâm xoay mẫu khảo cổ graphit hóa, súng Cs⁺ và nam châm tiêm sơ cấp loại bỏ ¹⁴N",
    position: [-4.55, 1.55, 4.8],
    target: [-5.1, -0.1, 0],
    fov: 38,
  },
  {
    mode: "tandem_stripper",
    label: "Mặt cắt Gia tốc Tandem +3 MV",
    badge: "C⁻→C³⁺",
    description: "Cận cảnh bình cao áp mặt cắt có vòng đẳng thế và kênh khí Argon bóc electron phá hủy phân tử ¹³CH / ¹²CH₂",
    position: [-1.85, 1.65, 5.2],
    target: [-1.95, 0.0, 0],
    fov: 38,
    autoCutaway: true,
  },
  {
    mode: "magnet_detector",
    label: "Nam châm & Buồng ΔE–E",
    badge: "¹⁴C³⁺",
    description: "Cận cảnh nam châm lưỡng cực tách ¹²C³⁺, ¹³C³⁺ vào cốc Faraday và dẫn ¹⁴C³⁺ vào buồng ion hóa đa anode ΔE–E",
    position: [2.85, 2.55, 5.6],
    target: [2.75, -0.1, 0],
    fov: 39,
    autoCutaway: true,
  },
] as const;

export const AMS_CARBON14_COMPONENTS: readonly ApparatusComponent[] = [
  {
    id: "sample-wheel-source",
    nameVi: "Mâm xoay mẫu graphit, Súng Cs⁺ & Nam châm tiêm",
    nameEn: "Graphite Sample Wheel, Cs⁺ Sputter Gun & Injection Magnet",
    category: "source",
    pinCode: "C⁻",
    pinLabel: "Mâm mẫu & Súng Cs⁺",
    pinAccent: "#facc15",
    anchor3D: [-5.25, 0.72, 0],
    explodedOffset: [-1.45, 0.35, 0],
    inspectCameraOffset: [1.55, 1.05, 3.2],
    materialVi:
      "Mâm xoay đồng thau 40 vị trí chứa mẫu khảo cổ graphit hóa tinh khiết, súng phún xạ ion Xêzi Cs⁺ và nam châm tiêm năng lượng thấp.",
    role: "Bắn phá mẫu bằng Cs⁺ để tạo chùm ion âm C⁻ đi qua nam châm tiêm; loại bỏ tuyệt đối nhiễu đồng khối lượng ¹⁴N ngay từ nguồn vì ion âm ¹⁴N⁻ không bền.",
    whatIfRemovedVi:
      "Nếu tạo ion dương ngay từ đầu, khí nitơ ¹⁴N trong mẫu và không khí sẽ ngập tràn kênh khối 14 (nhiều gấp ~10¹² lần ¹⁴C) làm phép đo hoàn toàn bất khả thi.",
  },
  {
    id: "tandem-accelerator",
    nameVi: "Bình cao áp Máy gia tốc đôi Tandem (+3 MV)",
    nameEn: "Cutaway +3 MV Tandem Electrostatic Accelerator Vessel",
    category: "collimator",
    pinCode: "+3MV",
    pinLabel: "Gia tốc đôi Tandem",
    pinAccent: "#38bdf8",
    anchor3D: [-1.95, 1.05, 0],
    explodedOffset: [-0.25, 1.15, -0.65],
    inspectCameraOffset: [0.65, 1.25, 4.3],
    materialVi:
      "Bình chịu áp thép không gỉ nạp khí cách điện SF₆ ghép mặt bích ConFlat, cửa sổ quan sát và dãy vòng chia thế đẳng thế đồng thau.",
    role: "Hút chùm âm C⁻ về cực dương +3 MV ở tâm rồi đẩy chùm dương C³⁺ ra ngoài lần 2, cấp tổng động năng lớn E = (1 + 3)·e·V_T = 12 MeV.",
    whatIfRemovedVi:
      "Ion không đủ động năng hàng chục MeV để bóc lên trạng thái điện tích cao C³⁺ và không thể phân biệt đồng vị bằng phổ ΔE–E.",
  },
  {
    id: "stripper-canal",
    nameVi: "Kênh khí Argon bóc electron & Phá phân tử ¹²CH₂/¹³CH",
    nameEn: "Central Gas Stripper Canal & Molecular Isobar Destroyer",
    category: "target",
    pinCode: "C³⁺",
    pinLabel: "Kênh bóc e⁻ & phá ¹³CH",
    pinAccent: "#22d3ee",
    anchor3D: [-1.95, -0.15, 0.25],
    explodedOffset: [-0.25, 1.65, 0.65],
    inspectCameraOffset: [0.45, 0.85, 2.9],
    materialVi:
      "Ống kênh khí Argon áp suất thấp (hoặc màng cacbon siêu mỏng ~3 µg/cm²) đặt chính giữa cực cao áp +3 MV.",
    role: "Bóc 4 electron biến C⁻ thành C³⁺, đồng thời gây nổ đẩy tĩnh điện Coulomb phá vỡ 100% các phân tử đồng khối lượng ¹³CH và ¹²CH₂ (khối 14).",
    whatIfRemovedVi:
      "Các phân tử bền ¹³CH⁻ và ¹²CH₂⁻ có cùng số khối A = 14 sẽ lọt sang đầu dò giả làm hạt nhân ¹⁴C, gây sai lệch hàng chục nghìn năm tuổi.",
  },
  {
    id: "analyzing-magnet",
    nameVi: "Nam châm lưỡng cực phân tích năng lượng cao",
    nameEn: "High-Energy Analyzing Dipole Magnet",
    category: "collimator",
    pinCode: "r∝√A",
    pinLabel: "Nam châm tách ¹²C/¹³C/¹⁴C",
    pinAccent: "#fb923c",
    anchor3D: [1.75, 0.82, 0.15],
    explodedOffset: [0.45, 0.95, -0.55],
    inspectCameraOffset: [0.85, 1.35, 3.8],
    materialVi:
      "Lõi thép từ tính độ đồng nhất cao 10⁻⁴ ghép cặp cuộn dây đồng làm mát bằng nước khử khoáng.",
    role: "Uốn cong quỹ đạo các ion cùng điện tích +3e và động năng 12 MeV theo bán kính r = √(2mE)/(qB) ∝ √A: tách rạch ròi ¹²C³⁺, ¹³C³⁺ và ¹⁴C³⁺.",
    whatIfRemovedVi:
      "Ba chùm đồng vị ¹²C³⁺, ¹³C³⁺ và ¹⁴C³⁺ đi chung một trục làm đầu dò đếm hạt lập tức bị bão hòa và cháy hỏng bởi dòng ¹²C cực lớn.",
  },
  {
    id: "faraday-cups",
    nameVi: "Cặp cốc Faraday lệch trục thu dòng ¹²C³⁺ & ¹³C³⁺",
    nameEn: "Off-Axis ¹²C & ¹³C Faraday Cups with Coax Leads",
    category: "measurement",
    pinCode: "¹²C/¹³C",
    pinLabel: "Cốc Faraday ¹²C & ¹³C",
    pinAccent: "#34d399",
    anchor3D: [3.42, 0.28, 0.85],
    explodedOffset: [1.05, 0.35, 1.05],
    inspectCameraOffset: [0.75, 1.05, 2.9],
    materialVi:
      "Cốc thu đồng không oxy lót đáy than chì chống phát xạ electron thứ cấp, nối cáp đồng trục BNC về tĩnh điện kế.",
    role: "Đo chính xác dòng điện đồng vị bền ¹²C³⁺ (µA) và ¹³C³⁺ (nA) để lấy tỉ số chuẩn hóa R = ¹⁴C / ¹²C và hiệu chỉnh phân đoạn đồng vị.",
    whatIfRemovedVi:
      "Chỉ đếm riêng số hạt ¹⁴C mà không biết tổng lượng cacbon ¹²C đã phun ra từ mẫu nên không tính được tỉ số đồng vị R/R₀.",
  },
  {
    id: "gas-ionization-detector",
    nameVi: "Buồng đếm ion hóa khí đa anode ΔE–E (Đếm từng hạt ¹⁴C)",
    nameEn: "Multi-Anode ΔE–E Gas Ionization Detector & Workstation",
    category: "detector",
    pinCode: "ΔE–E",
    pinLabel: "Buồng đếm đa anode ¹⁴C",
    pinAccent: "#fb7185",
    anchor3D: [4.55, 0.45, 0.16],
    explodedOffset: [1.55, 0.35, 0.15],
    inspectCameraOffset: [-0.85, 1.05, 3.4],
    materialVi:
      "Buồng khí isobutane áp suất thấp cửa sổ silicon nitride mỏng 100 nm chứa dãy bản cực đa anode mạ vàng phân giải năng lượng dừng ΔE₁, ΔE₂ và E_dư.",
    role: "Nhận diện theo số hiệu nguyên tử Z = 6 và đếm trực tiếp từng ion ¹⁴C³⁺ riêng lẻ (chỉ cần vài miligam mẫu, không phải chờ ¹⁴C phân rã!) để tính tuổi t = −5 730·log₂(R/R₀).",
    whatIfRemovedVi:
      "Phải quay về phương pháp đếm phân rã β⁻ truyền thống tốn hàng gam mẫu quý và mất nhiều ngày đo cho một di vật khảo cổ.",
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
