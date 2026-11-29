import type {
  ApparatusCameraSpec,
  ApparatusComponent,
  ComponentRegistry,
} from "../../core/types";

export type McaSpectrumCameraMode = "overview" | "cutaway" | "instrument";

export const MCA_SPECTRUM_CAMERA_PRESETS: readonly ApparatusCameraSpec<McaSpectrumCameraMode>[] = [
  {
    mode: "overview",
    label: "Toàn cảnh buồng đo chân không PIPS/HPGe & tủ MCA",
    badge: "Toàn cảnh",
    description:
      "Toàn cảnh buồng phổ kế chân không, bình lạnh LN₂ cho đầu dò HPGe, bộ tiền khuếch đại/ADC và máy phân tích đa kênh MCA.",
    position: [0.25, 3.35, 6.25],
    target: [0.15, 1.15, 0],
    fov: 40,
    autoCutaway: false,
  },
  {
    mode: "cutaway",
    label: "Mặt cắt đầu dò bán dẫn Silicon & phản ứng giật lùi",
    badge: "Mặt cắt động học",
    description:
      "Mở nắp buồng chân không quan sát lá nguồn siêu mỏng, hạt nhẹ bay vào PIPS (+X) và hạt nhân con giật lùi ngược chiều (−X).",
    position: [-0.95, 2.05, 2.85],
    target: [-0.95, 1.18, 0],
    fov: 36,
    autoCutaway: true,
  },
  {
    mode: "instrument",
    label: "Màn hình phổ năng lượng MCA",
    badge: "Màn hình MCA",
    description:
      "Góc nhìn trực diện khối tiền khuếch đại – ADC và màn hình máy phân tích biên độ xung đa kênh MCA.",
    position: [2.05, 1.15, 2.55],
    target: [1.95, 0.72, 0],
    fov: 34,
    autoCutaway: false,
  },
];

export const MCA_SPECTRUM_COMPONENTS: readonly ApparatusComponent[] = [
  {
    id: "vacuum_chamber",
    nameVi: "Buồng đo chân không cao mặt bích ConFlat",
    nameEn: "High-Vacuum ConFlat Spectroscopy Chamber",
    role: "Duy trì áp suất ~10⁻⁵ mbar để hạt α và hạt nhân con giật lùi (²⁰⁶Pb, ²²²Rn, ⁷Li) không bị mất động năng trong không khí.",
    category: "structure",
  },
  {
    id: "thin_reaction_foil",
    nameVi: "Lá nguồn / bia phản ứng siêu mỏng (~20 µg/cm²)",
    nameEn: "Ultra-Thin Source / Reaction Target Foil",
    role: "Giữ các hạt nhân mẹ (²¹⁰Po, ²²⁶Ra, ¹⁰B, ⁶⁰Co) đủ mỏng để cả hai mảnh sản phẩm thoát ra ngược chiều mà không tự hấp thụ.",
    category: "target",
  },
  {
    id: "silicon_pips_detector",
    nameVi: "Đầu dò bán dẫn Silicon PIPS đo hạt mang điện",
    nameEn: "Passivated Implanted Planar Silicon (PIPS) Detector",
    role: "Tạo số cặp điện tử – lỗ trống tỉ lệ bậc nhất với động năng K của hạt α, β⁻ và ⁷Li với độ phân giải năng lượng cao.",
    category: "detector",
  },
  {
    id: "hpge_recoil_arm",
    nameVi: "Đầu dò bán dẫn HPGe làm lạnh LN₂ & PIPS giật lùi",
    nameEn: "LN₂-Cooled Coaxial HPGe & Recoil Detector",
    role: "Thu nhận đồng thời hạt nhân con giật lùi năng lượng thấp (~100 keV) và các vạch phôtôn γ sắc nét (1,173 & 1,332 MeV).",
    category: "detector",
  },
  {
    id: "preamp_adc_chain",
    nameVi: "Bộ tiền khuếch đại nhạy điện tích, ADC & cáp BNC",
    nameEn: "Charge-Sensitive Preamplifier, Shaping ADC & BNC",
    role: "Khuếch đại xung điện tích siêu nhỏ từ đầu dò bán dẫn và số hóa biên độ xung thành số thứ tự kênh năng lượng.",
    category: "control",
  },
  {
    id: "mca_console",
    nameVi: "Máy phân tích phổ biên độ đa kênh (MCA)",
    nameEn: "Benchtop Multi-Channel Analyzer",
    role: "Cộng dồn số xung theo từng kênh năng lượng E để hiển thị trực tiếp các đỉnh phổ K₁, K₂ phục vụ kiểm chứng bảo toàn năng lượng – động lượng.",
    category: "measurement",
  },
];

export const MCA_SPECTRUM_REGISTRY: ComponentRegistry = {
  components: MCA_SPECTRUM_COMPONENTS,
  getById(id: string) {
    return MCA_SPECTRUM_COMPONENTS.find((c) => c.id === id);
  },
  getByCategory(category) {
    return MCA_SPECTRUM_COMPONENTS.filter((c) => c.category === category);
  },
};
