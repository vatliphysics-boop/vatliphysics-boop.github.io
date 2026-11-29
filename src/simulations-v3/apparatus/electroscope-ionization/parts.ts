import type {
  ApparatusCameraSpec,
  ApparatusComponent,
  ComponentRegistry,
} from "../../core/types";

export type ElectroscopeCameraMode = "overview" | "cutaway" | "instrument";

export const ELECTROSCOPE_CAMERA_PRESETS: readonly ApparatusCameraSpec<ElectroscopeCameraMode>[] = [
  {
    mode: "overview",
    label: "Toàn cảnh bàn tĩnh điện kế",
    badge: "Toàn cảnh",
    description:
      "Toàn cảnh ray trượt nguồn phóng xạ, khe gài tấm chắn, tĩnh điện kế lá vàng vỏ trụ kim loại và đồng hồ bấm giây.",
    position: [-0.35, 3.35, 6.2],
    target: [-0.05, 1.45, 0],
    fov: 40,
    autoCutaway: false,
  },
  {
    mode: "cutaway",
    label: "Cận cảnh trụ đồng – nút hổ phách – đám mây ion",
    badge: "Mặt cắt ion hóa",
    description:
      "Cận cảnh núm đồng, nút cách điện hổ phách, khe tấm chắn và đám mây ion dương/âm trôi về núm tích điện.",
    position: [0.05, 2.55, 3.15],
    target: [0.22, 2.08, 0],
    fov: 36,
    autoCutaway: true,
  },
  {
    mode: "instrument",
    label: "Góc đọc thước chia độ góc xòe φ",
    badge: "Thước góc φ",
    description:
      "Nhìn thẳng vuông góc qua cửa sổ kính tròn mặt trước để đọc chính xác góc xòe lá vàng φ (0°–45°).",
    position: [0.85, 1.16, 2.65],
    target: [0.85, 1.12, 0],
    fov: 32,
    autoCutaway: false,
  },
];

export const ELECTROSCOPE_COMPONENTS: readonly ApparatusComponent[] = [
  {
    id: "metal_case",
    nameVi: "Vỏ trụ kim loại nối đất & cửa kính tròn",
    nameEn: "Grounded Cylindrical Case & Glass Windows",
    role: "Chắn gió và nhiễu điện trường ngoài; hai mặt trước/sau lắp kính borosilicate trong suốt để quan sát lá vàng.",
    category: "structure",
  },
  {
    id: "brass_knob_rod",
    nameVi: "Núm cầu đồng, trụ dẫn & nút hổ phách",
    nameEn: "Brass Knob, Conducting Rod & Amber Plug",
    role: "Núm đồng thu nhận các ion trái dấu trong không khí; nút hổ phách (Teflon) cách điện cao giữ điện tích không rò qua vỏ.",
    category: "target",
  },
  {
    id: "gold_leaf_scale",
    nameVi: "Lá vàng mỏng & thước chia độ φ (0°–45°)",
    nameEn: "Thin Gold Leaf & Engraved Protractor Scale",
    role: "Lá vàng cực mỏng bị đẩy lệch góc φ tỉ lệ với điện tích trên trụ đồng; xẹp xuống khi điện tích bị trung hòa bởi ion không khí.",
    category: "measurement",
  },
  {
    id: "hv_charging_probe",
    nameVi: "Cần nạp điện tích (Thanh Êbônit / Cao áp)",
    nameEn: "HV / Ebonite Charging Contact",
    role: "Truyền điện tích ban đầu cho núm đồng làm lá vàng xòe tới góc chuẩn φ ≈ 42° trước khi mở nguồn phóng xạ.",
    category: "control",
  },
  {
    id: "source_clamp_rail",
    nameVi: "Giá trượt nguồn chì & cửa trập (²¹⁰Po, ⁹⁰Sr, ⁶⁰Co)",
    nameEn: "Sliding Lead Source Holder & Shutter",
    role: "Giữ nguồn phóng xạ chuẩn trực và điều chỉnh khoảng cách d = 2,0–14,0 cm tới núm đồng để khảo sát tầm bay trong không khí.",
    category: "source",
  },
  {
    id: "absorber_slot",
    nameVi: "Khe gài tấm chắn (Giấy 0,1 mm / Nhôm 3 mm)",
    nameEn: "Mechanical Absorber Filter Slot",
    role: "Cho phép chèn tờ giấy mỏng 0,1 mm (chặn đứng tia α ngay lập tức) hoặc tấm nhôm 3 mm (chặn tia β⁻).",
    category: "collimator",
  },
  {
    id: "digital_stopwatch",
    nameVi: "Đồng hồ bấm giây hiện số",
    nameEn: "Digital Discharge Stopwatch",
    role: "Đo thời gian xẹp lá vàng để định lượng cường độ tác dụng ion hóa không khí của từng loại tia phóng xạ.",
    category: "measurement",
  },
];

export const ELECTROSCOPE_REGISTRY: ComponentRegistry = {
  components: ELECTROSCOPE_COMPONENTS,
  getById(id: string) {
    return ELECTROSCOPE_COMPONENTS.find((c) => c.id === id);
  },
  getByCategory(category) {
    return ELECTROSCOPE_COMPONENTS.filter((c) => c.category === category);
  },
};
