import type {
  ApparatusCameraSpec,
  ApparatusComponent,
  ComponentRegistry,
} from "../../core/types";

export type ElectroscopeCameraMode = "overview" | "cutaway" | "exploded" | "instrument";

export const ELECTROSCOPE_CAMERA_PRESETS: readonly ApparatusCameraSpec<ElectroscopeCameraMode>[] = [
  {
    mode: "overview",
    label: "Toàn cảnh bàn tĩnh điện kế",
    badge: "Toàn cảnh",
    description:
      "Toàn cảnh ray trượt khắc vạch nguồn phóng xạ, khe gài tấm chắn, tĩnh điện kế lá vàng cửa kính bu-lông và đồng hồ bấm giây.",
    position: [-0.35, 3.35, 6.25],
    target: [-0.05, 1.42, 0],
    fov: 40,
    autoCutaway: false,
    autoExploded: false,
  },
  {
    mode: "cutaway",
    label: "Mặt cắt trụ đồng – hổ phách – ion",
    badge: "Mặt cắt ion hóa",
    description:
      "Cận cảnh quả cầu đồng đánh bóng, cổ cách điện hổ phách, khe tấm chắn và đám mây ion dương/âm trôi về trung hòa điện tích.",
    position: [0.05, 2.52, 3.15],
    target: [0.22, 2.04, 0],
    fov: 36,
    autoCutaway: true,
    autoExploded: false,
  },
  {
    mode: "exploded",
    label: "Tách rời cấu tạo cơ khí",
    badge: "Tách rời 3D",
    description:
      "Tách rời vành cửa kính bu-lông mặt trước, vỏ trụ sơn tĩnh điện, cụm nút hổ phách – lá vàng và xe trượt nguồn chì.",
    position: [-0.25, 3.35, 6.95],
    target: [0.05, 1.48, 0],
    fov: 41,
    autoCutaway: false,
    autoExploded: true,
  },
  {
    mode: "instrument",
    label: "Thị kính đọc vạch góc φ(t)",
    badge: "Thước góc φ",
    description:
      "Nhìn thẳng vuông góc qua cửa kính borosilicate mặt trước để đọc chính xác góc xòe lá vàng φ(t) (0°–45°, ±0,5°).",
    position: [0.85, 1.15, 2.55],
    target: [0.85, 1.12, 0],
    fov: 31,
    autoCutaway: false,
    autoExploded: false,
  },
];

export const ELECTROSCOPE_COMPONENTS: readonly ApparatusComponent[] = [
  {
    id: "metal_case",
    nameVi: "Vỏ trụ kim loại nối đất & cửa kính bu-lông",
    nameEn: "Powder-Coated Grounded Case & Bolted Viewports",
    role: "Chắn gió đối lưu và nhiễu tĩnh điện ngoài; hai mặt trước/sau ép vành cửa sổ kính borosilicate trong suốt để đọc góc lá vàng.",
    category: "structure",
    pinCode: "V",
    pinLabel: "Vỏ trụ nối đất & Cửa kính",
    pinAccent: "#38bdf8",
    anchor3D: [0.85, 1.12, 0.34],
    explodedOffset: [0, -0.16, -0.46],
    inspectCameraOffset: [1.35, 0.85, 2.35],
    materialVi:
      "Thân trụ hợp kim nhôm sơn tĩnh điện xám xanh phòng thí nghiệm, hai mặt trước/sau lắp vành đồng siết bu-lông giữ kính borosilicate dày 4 mm và cọc tiếp địa ⏚.",
    whatIfRemovedVi:
      "Gió đối lưu trong phòng và điện trường nhiễu từ tay người quan sát làm lá vàng rung động hỗn loạn, không đo được tốc độ xẹp thực.",
  },
  {
    id: "brass_knob_rod",
    nameVi: "Quả cầu đồng, trục dẫn & cổ cách điện hổ phách",
    nameEn: "Polished Brass Sphere, Stem & Amber Bushing",
    role: "Cầu đồng thu hút các ion không khí trái dấu tới trung hòa điện tích Q; cổ hổ phách cách điện siêu cao ngăn dòng rò qua vỏ.",
    category: "target",
    pinCode: "Q",
    pinLabel: "Cầu đồng & Cổ hổ phách",
    pinAccent: "#fbbf24",
    anchor3D: [0.85, 2.28, 0],
    explodedOffset: [0, 0.94, 0],
    inspectCameraOffset: [1.15, 0.65, 1.95],
    materialVi:
      "Quả cầu đồng thau tiện CNC đánh bóng gương (Ø38 mm) nối liền thanh dẫn đồng xuyên qua ống lót hổ phách / PTFE (điện trở suất > 10¹⁶ Ω·cm).",
    whatIfRemovedVi:
      "Nếu thiếu nút cách điện hổ phách, toàn bộ điện tích Q truyền thẳng xuống vỏ trụ nối đất ngay lập tức; lá vàng không thể giữ góc lệch.",
  },
  {
    id: "gold_leaf_scale",
    nameVi: "Lá vàng uốn mỏng & cung chia độ φ (0°–45°)",
    nameEn: "Curved 24K Gold Leaf & Graduated Protractor Arc",
    role: "Lá vàng mỏng chịu lực đẩy tĩnh điện Coulomb với thanh đồng cùng dấu nên xòe góc φ(t); xẹp êm khi điện tích bị ion không khí trung hòa.",
    category: "measurement",
    pinCode: "φ",
    pinLabel: "Lá vàng & Thước cung φ",
    pinAccent: "#fde047",
    anchor3D: [0.98, 1.05, 0.05],
    explodedOffset: [0, 0.42, 0.46],
    inspectCameraOffset: [0.78, 0.35, 1.78],
    materialVi:
      "Lá vàng ròng 24K dát mỏng ~0,1 µm uốn cong tự nhiên treo trên khớp bản lề, đặt trước cung thước chia độ khắc vạch trắng sắc nét 0°–45°.",
    whatIfRemovedVi:
      "Không có phần tử chỉ thị cơ–tĩnh điện nhạy micro-newton để chuyển hóa độ giảm điện tích Q(t) thành góc lệch quan sát được.",
  },
  {
    id: "hv_charging_probe",
    nameVi: "Đũa nạp điện Êbônit / Thủy tinh trên tay quay",
    nameEn: "Ebonite / Glass Electrostatic Charging Rod",
    role: "Truyền điện tích chuẩn ban đầu (−Q hoặc +Q) cho quả cầu đồng để lá vàng xòe tới góc chuẩn φ₀ = 42° trước khi mở cửa nguồn.",
    category: "control",
    pinCode: "E",
    pinLabel: "Đũa nạp điện Êbônit",
    pinAccent: "#22d3ee",
    anchor3D: [1.58, 2.22, -0.08],
    explodedOffset: [0.68, 0.36, 0],
    inspectCameraOffset: [1.25, 0.72, 1.95],
    materialVi:
      "Đũa nhựa cứng Êbônit đen bóng bọc nỉ ma sát (hoặc thủy tinh) gắn đầu cầu đồng tiếp xúc trên khớp xoay cách điện cao áp.",
    whatIfRemovedVi:
      "Hệ thanh dẫn – lá vàng trung hòa điện (φ = 0°, E = 0); các ion dương và âm sinh ra trong không khí chỉ tái hợp ngẫu nhiên mà không tạo dòng phóng điện.",
  },
  {
    id: "source_clamp_rail",
    nameVi: "Xe trượt bầu chì chuẩn trực nguồn & ray khắc vạch",
    nameEn: "Collimated Lead Source Carriage & Graduated Rail",
    role: "Giữ nguồn ²¹⁰Po (α), ⁹⁰Sr (β⁻) hoặc ⁶⁰Co (γ) chuẩn trực và điều chỉnh chính xác khoảng cách d = 2,0–14,0 cm tới quả cầu đồng.",
    category: "source",
    pinCode: "S",
    pinLabel: "Bầu nguồn chì & Ray d",
    pinAccent: "#f59e0b",
    anchor3D: [-0.35, 2.28, 0],
    explodedOffset: [-0.88, 0, 0],
    inspectCameraOffset: [1.25, 0.85, 2.25],
    materialVi:
      "Ống chuẩn trực chì dày 25 mm có gân đồng tản nhiệt và cửa trập xoay an toàn, trượt trên thanh ray nhôm khắc vạch chuẩn mm kèm tay quay vi chỉnh.",
    whatIfRemovedVi:
      "Không có bức xạ ion hóa bắn phá phân tử N₂, O₂; không khí khô giữ nguyên tính cách điện tốt nên góc lá vàng gần như không đổi (< 0,02°/s).",
  },
  {
    id: "absorber_slot",
    nameVi: "Khung gài tấm chắn (Giấy 0,1 mm / Nhôm 3,0 mm)",
    nameEn: "Precision Absorber Plate Holder (Paper / Al)",
    role: "Chèn tờ giấy mỏng 0,1 mm (chặn đứng 100% hạt α ngay lập tức) hoặc tấm nhôm dày 3,0 mm (chặn hoàn toàn chùm β⁻).",
    category: "collimator",
    pinCode: "A",
    pinLabel: "Khe tấm chắn 0,1/3 mm",
    pinAccent: "#4ade80",
    anchor3D: [0.22, 2.28, 0],
    explodedOffset: [-0.22, 0.56, 0.38],
    inspectCameraOffset: [1.1, 0.68, 1.85],
    materialVi:
      "Giá kẹp rãnh trượt nhôm anod hóa định tâm trên trục chùm tia, đi kèm tờ giấy xenlulô 0,1 mm (~8 mg/cm²) và bản nhôm tinh khiết 3,0 mm.",
    whatIfRemovedVi:
      "Không thể kiểm chứng thực nghiệm quy luật hấp thụ chọn lọc để phân biệt khả năng đâm xuyên của 3 loại tia α, β⁻ và γ.",
  },
  {
    id: "digital_stopwatch",
    nameVi: "Đồng hồ bấm giây cơ – điện tử bàn thí nghiệm",
    nameEn: "Benchtop Digital-Mechanical Laboratory Stopwatch",
    role: "Đo thời gian phóng điện Δt theo từng khoảng giảm góc Δφ để tính tốc độ xẹp dφ/dt và so sánh cường độ ion hóa tỉ đối.",
    category: "measurement",
    pinCode: "T",
    pinLabel: "Đồng hồ bấm giây cơ–số",
    pinAccent: "#34d399",
    anchor3D: [2.35, 0.36, 1.05],
    explodedOffset: [0.52, 0.16, 0.46],
    inspectCameraOffset: [0.95, 0.78, 1.65],
    materialVi:
      "Thân nghiêng hợp kim nhôm sơn tĩnh điện tích hợp mặt kim giây cơ khí 60 vạch, nút bấm hoàn trả cơ học và màn hình LED xanh độ phân giải 0,1 s.",
    whatIfRemovedVi:
      "Chỉ nhận xét định tính nhanh – chậm bằng mắt thường mà không lập được bảng số liệu định lượng dφ/dt (°/s) theo khoảng cách d.",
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
