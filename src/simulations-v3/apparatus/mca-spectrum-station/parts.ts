import type {
  ApparatusCameraSpec,
  ApparatusComponent,
  ComponentRegistry,
} from "../../core/types";

export type McaSpectrumCameraMode = "overview" | "cutaway" | "exploded" | "instrument";

export const MCA_SPECTRUM_CAMERA_PRESETS: readonly ApparatusCameraSpec<McaSpectrumCameraMode>[] = [
  {
    mode: "overview",
    label: "Toàn cảnh buồng chân không & trạm MCA",
    badge: "Toàn cảnh",
    description:
      "Toàn cảnh buồng chân không nhôm CNC mặt bích ConFlat, bình lạnh LN₂ cho đầu dò HPGe, khung khuếch đại NIM và phổ kế đa kênh MCA.",
    position: [0.28, 3.35, 6.4],
    target: [0.15, 1.15, 0],
    fov: 40,
    autoCutaway: false,
    autoExploded: false,
  },
  {
    mode: "cutaway",
    label: "Mặt cắt đầu dò PIPS mặt vàng & HPGe",
    badge: "Mặt cắt động học",
    description:
      "Mở mặt cắt buồng chân không quan sát lá nguồn siêu mỏng, hạt nhẹ bay vào PIPS (+X) và hạt nhân con giật lùi / phôtôn γ (−X).",
    position: [-0.95, 2.05, 2.85],
    target: [-0.95, 1.18, 0],
    fov: 36,
    autoCutaway: true,
    autoExploded: false,
  },
  {
    mode: "exploded",
    label: "Tách rời buồng đo, đầu dò & khung NIM",
    badge: "Tách rời 3D",
    description:
      "Tách rời nắp mặt bích cửa kính ConFlat, thân buồng nhôm CNC, lá nguồn mỏng, đầu dò PIPS mặt vàng, nhánh HPGe LN₂ và tủ NIM – MCA.",
    position: [0.18, 3.6, 7.25],
    target: [0.1, 1.25, 0],
    fov: 41,
    autoCutaway: false,
    autoExploded: true,
  },
  {
    mode: "instrument",
    label: "Màn hình Phổ kế Đa kênh MCA",
    badge: "Phổ kế MCA",
    description:
      "Góc nhìn trực diện khung khuếch đại định dạng NIM và màn hình máy phân tích phổ đa kênh MCA hiển thị trực tiếp các đỉnh K_α, E_γ.",
    position: [2.18, 1.15, 2.6],
    target: [2.05, 0.72, 0.05],
    fov: 34,
    autoCutaway: false,
    autoExploded: false,
  },
];

export const MCA_SPECTRUM_COMPONENTS: readonly ApparatusComponent[] = [
  {
    id: "vacuum_chamber",
    nameVi: "Buồng chân không nhôm CNC mặt bích ConFlat & cửa kính",
    nameEn: "CNC Aluminum High-Vacuum ConFlat Chamber",
    role: "Duy trì chân không cao (~10⁻⁵ mbar) để hạt α và hạt nhân con giật lùi (²⁰⁶Pb, ²²²Rn, ⁷Li) bay tới đầu dò không bị mất năng lượng trong khí.",
    category: "structure",
    pinCode: "VC",
    pinLabel: "Buồng chân không nhôm CNC",
    pinAccent: "#38bdf8",
    anchor3D: [-0.95, 1.68, 0.45],
    explodedOffset: [0, 0.65, -0.48],
    inspectCameraOffset: [1.45, 0.95, 2.35],
    materialVi:
      "Thân buồng phay CNC từ phôi hợp kim nhôm 6061-T6 nguyên khối, lắp mặt bích thép không gỉ ConFlat siết bu-lông lục giác và cửa sổ quan sát kính borosilicate.",
    whatIfRemovedVi:
      "Ở áp suất khí quyển, hạt nhân con giật lùi (~100 keV) dừng hẳn sau vài chục nanomet không khí, còn đỉnh phổ hạt α bị dịch và nhòe rộng.",
  },
  {
    id: "thin_reaction_foil",
    nameVi: "Lá nguồn / bia phản ứng siêu mỏng (~20 µg/cm²)",
    nameEn: "Ultra-Thin Source / Reaction Target Foil",
    role: "Giữ lớp đồng vị khảo sát (²¹⁰Po, ²²⁶Ra, ¹⁰B, ⁶⁰Co) cực mỏng ở tâm buồng để hai mảnh sản phẩm thoát ra ngược chiều không tự hấp thụ.",
    category: "target",
    pinCode: "F",
    pinLabel: "Lá nguồn mỏng ~20 µg/cm²",
    pinAccent: "#fde047",
    anchor3D: [-0.95, 1.18, 0],
    explodedOffset: [0, 0.96, 0.36],
    inspectCameraOffset: [0.95, 0.55, 1.75],
    materialVi:
      "Màng nền carbon siêu mỏng (~20 µg/cm²) phủ đơn lớp đồng vị hạt nhân, căng trên vòng gá đồng thau định tâm chính xác.",
    whatIfRemovedVi:
      "Nếu dùng nguồn dày thông thường, các hạt nhân con giật lùi nặng bị giữ lại hoàn toàn trong lòng nguồn, làm biến mất đỉnh K₂ trên phổ MCA.",
  },
  {
    id: "silicon_pips_detector",
    nameVi: "Đầu dò bán dẫn Silicon PIPS mặt phủ vàng",
    nameEn: "Gold-Faced Passivated Implanted Planar Silicon (PIPS)",
    role: "Biến toàn bộ động năng K của hạt mang điện (α, β⁻, ⁷Li) thành số cặp e⁻–lỗ trống tỉ lệ tuyến tính với độ phân giải cao (~25–38 keV).",
    category: "detector",
    pinCode: "Si",
    pinLabel: "Đầu dò Silicon PIPS mặt vàng",
    pinAccent: "#fbbf24",
    anchor3D: [-0.33, 1.18, 0],
    explodedOffset: [0.7, 0.22, 0.38],
    inspectCameraOffset: [1.05, 0.65, 1.85],
    materialVi:
      "Tinh thể Silicon siêu tinh khiết cấy ion phẳng thụ động hóa, cửa sổ vào phủ lớp tiếp xúc vàng ròng mỏng ~50 nm chống nhiễu ánh sáng.",
    whatIfRemovedVi:
      "Không thu nhận và phân giải được phổ năng lượng vạch sắc nét của các hạt tích điện nặng như hạt α và mảnh ⁷Li.",
  },
  {
    id: "hpge_recoil_arm",
    nameVi: "Đầu dò HPGe làm lạnh Nitơ lỏng LN₂ & PIPS lùi",
    nameEn: "LN₂-Cooled Coaxial HPGe & Recoil Detector Arm",
    role: "Đo đồng thời mảnh giật lùi năng lượng thấp (~86–103 keV) và phân giải sắc nét các vạch phôtôn γ nối tiếp (1,173 & 1,332 MeV của ⁶⁰Co).",
    category: "detector",
    pinCode: "Ge",
    pinLabel: "Đầu dò HPGe lạnh LN₂ (77 K)",
    pinAccent: "#22d3ee",
    anchor3D: [-2.05, 1.18, 0],
    explodedOffset: [-0.9, 0.15, 0],
    inspectCameraOffset: [1.35, 0.85, 2.35],
    materialVi:
      "Tinh thể Germanium siêu tinh khiết (HPGe) gắn trên thanh dẫn lạnh đồng OFHC nhúng trong bình chân không Dewar chứa Nitơ lỏng 77 K.",
    whatIfRemovedVi:
      "Ở nhiệt độ phòng, dòng rò nhiệt làm nhiễu loạn hoàn toàn tinh thể Ge; không thể tách riêng hai đỉnh γ 1,173 MeV và 1,332 MeV.",
  },
  {
    id: "preamp_adc_chain",
    nameVi: "Tiền khuếch đại nhạy điện tích & Khung định dạng NIM",
    nameEn: "Charge-Sensitive Preamplifier & NIM Shaping Crate",
    role: "Tích phân xung điện tích femtocoulomb từ đầu dò, lọc nhiễu định dạng xung Gaussian và số hóa biên độ thành địa chỉ kênh.",
    category: "control",
    pinCode: "NIM",
    pinLabel: "Tiền khuếch đại & Tủ NIM",
    pinAccent: "#4ade80",
    anchor3D: [0.55, 0.56, -0.22],
    explodedOffset: [0.16, 0.55, -0.52],
    inspectCameraOffset: [1.25, 0.78, 2.15],
    materialVi:
      "Hộp tiền khuếch đại nhôm đúc chắn nhiễu RF nối cáp đồng trục BNC tới khung nguồn chuẩn NIM chứa module Shaping Amplifier & Wilkinson ADC.",
    whatIfRemovedVi:
      "Xung điện tích cực nhỏ từ đầu dò bán dẫn bị suy hao trên cáp và méo dạng, làm hỏng tính tuyến tính giữa năng lượng E và số kênh.",
  },
  {
    id: "mca_console",
    nameVi: "Trạm phân tích phổ biên độ đa kênh (MCA)",
    nameEn: "Multi-Channel Analyzer (MCA) Spectrum Workstation",
    role: "Xây dựng biểu đồ tần suất N(E) theo thời gian thực qua hàng nghìn sự kiện để đọc đỉnh K₁, K₂ và kiểm chứng Q = (m_trước − m_sau)c².",
    category: "measurement",
    pinCode: "MCA",
    pinLabel: "Trạm Phổ kế Đa kênh MCA",
    pinAccent: "#34d399",
    anchor3D: [2.22, 0.75, 0.42],
    explodedOffset: [0.8, 0, 0.28],
    inspectCameraOffset: [1.15, 0.68, 2.15],
    materialVi:
      "Máy phân tích phổ kỹ thuật số 300 kênh (20 keV/kênh) kèm màn hình đồ thị độ phân giải cao, bộ nhớ tích lũy histogram và con trỏ đọc đỉnh ROI.",
    whatIfRemovedVi:
      "Không thể tập hợp hàng nghìn xung ngẫu nhiên thành phổ năng lượng trực quan để xác định động năng sản phẩm phản ứng hạt nhân.",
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
