import type {
  ApparatusCameraSpec,
  ApparatusComponent,
  ComponentRegistry,
} from "../../core/types";

export type Ba137mScalerCameraMode = "overview" | "cutaway" | "exploded" | "instrument";

export const BA137M_SCALER_CAMERA_PRESETS: readonly ApparatusCameraSpec<Ba137mScalerCameraMode>[] = [
  {
    mode: "overview",
    label: "Toàn cảnh bàn đồng vị & tháp chì GM",
    badge: "Toàn cảnh",
    description:
      "Toàn cảnh bàn thí nghiệm hạt nhân gồm cột sinh đồng vị ¹³⁷Cs/¹³⁷ᵐBa, tháp chì xếp vòng chứa ống GM, máy đếm LED 7 thanh và Laptop Data Logger.",
    position: [0.22, 3.45, 6.55],
    target: [0.18, 1.12, 0],
    fov: 40,
    autoCutaway: false,
    autoExploded: false,
  },
  {
    mode: "cutaway",
    label: "Mặt cắt tháp chì & khay mẫu 3 tầng",
    badge: "Mặt cắt tháp chì",
    description:
      "Mở mặt cắt các vòng chì khớp chữ V để quan sát khay trượt 3 tầng giữ chén nhôm ngay dưới cửa sổ mica đầu dò GM.",
    position: [-0.2, 1.65, 3.05],
    target: [-0.15, 1.02, 0],
    fov: 36,
    autoCutaway: true,
    autoExploded: false,
  },
  {
    mode: "exploded",
    label: "Tách rời cột đồng vị & tháp chì",
    badge: "Tách rời 3D",
    description:
      "Tách rời cột rửa giải ¹³⁷Cs → ¹³⁷ᵐBa, các tầng gạch chì chắn phông, đầu dò GM cửa sổ mica và khay trượt chén nhôm.",
    position: [0.15, 3.6, 7.25],
    target: [0.12, 1.25, 0],
    fov: 41,
    autoCutaway: false,
    autoExploded: true,
  },
  {
    mode: "instrument",
    label: "Mặt máy đếm LED Scaler-Timer",
    badge: "LED 7 thanh",
    description:
      "Góc nhìn trực diện màn hình LED 7 thanh đỏ của máy đếm xung Scaler-Timer, cáp đồng trục BNC và màn hình Data Logger.",
    position: [2.15, 1.18, 2.65],
    target: [2.12, 0.72, 0.08],
    fov: 34,
    autoCutaway: false,
    autoExploded: false,
  },
];

export const BA137M_SCALER_COMPONENTS: readonly ApparatusComponent[] = [
  {
    id: "isotope_cow_eluter",
    nameVi: "Bộ sinh đồng vị (¹³⁷Cs → ¹³⁷ᵐBa) & xi-lanh rửa giải",
    nameEn: "Cs-137 / Ba-137m Isotope Cow Generator & Syringe",
    role: "Cột trao đổi ion giữ chặt đồng vị mẹ ¹³⁷Cs dài ngày, cho phép nhỏ dung dịch rửa giải tách riêng đồng vị con ¹³⁷ᵐBa xuống chén nhôm.",
    category: "source",
    pinCode: "G",
    pinLabel: "Cột sinh đồng vị ¹³⁷Cs/¹³⁷ᵐBa",
    pinAccent: "#fbbf24",
    anchor3D: [-2.18, 1.25, 0],
    explodedOffset: [-0.88, 0.36, 0],
    inspectCameraOffset: [1.35, 0.85, 2.25],
    materialVi:
      "Cột nhựa trao đổi ion bọc vỏ chì bảo vệ dày 22 mm kẹp trên giá trụ thép đôi, gắn xi-lanh thủy tinh borosilicate Luer-lock chứa dung dịch NaCl/HCl loãng.",
    whatIfRemovedVi:
      "Không thể chiết xuất mẫu đồng vị con chu kì bán rã ngắn an toàn ngay tại phòng thí nghiệm để khảo sát trực tiếp quy luật H(t).",
  },
  {
    id: "sample_planchet",
    nameVi: "Chén nhôm đựng mẫu & khay trượt định vị 3 tầng",
    nameEn: "Aluminum Sample Planchet & 3-Shelf Sliding Rack",
    role: "Giữ vài giọt dung dịch đồng vị cố định đồng tâm ngay dưới cửa sổ đầu dò GM để góc khối thu nhận Ω hoàn toàn không đổi suốt phép đo.",
    category: "target",
    pinCode: "P",
    pinLabel: "Chén nhôm & Khay 3 tầng",
    pinAccent: "#38bdf8",
    anchor3D: [-0.15, 0.42, 0.2],
    explodedOffset: [0, -0.12, 0.96],
    inspectCameraOffset: [1.15, 0.65, 1.95],
    materialVi:
      "Chén nhôm tinh khiết dập lõm (Ø32 mm) đặt trên khay trượt PMMA lắp vừa khít khung dẫn hướng 3 nấc chiều cao cố định.",
    whatIfRemovedVi:
      "Vị trí nguồn bị xê dịch giữa các lần đo làm hiệu suất hình học thay đổi thất thường, làm sai lệch đường cong phân rã mũ.",
  },
  {
    id: "lead_shield_castle",
    nameVi: "Tháp vòng chì khớp chữ V giảm phông bức xạ nền",
    nameEn: "Interlocking V-Joint Lead Shield Castle",
    role: "Vỏ chì dày 3,5 cm chặn ~88% tia vũ trụ mềm và bức xạ nền phòng học, giúp xác định chính xác H_thực ở các mốc cuối (240–360 s).",
    category: "collimator",
    pinCode: "Pb",
    pinLabel: "Tháp vòng chì giảm phông",
    pinAccent: "#94a3b8",
    anchor3D: [-0.15, 1.15, 0.52],
    explodedOffset: [0, 0.58, -0.58],
    inspectCameraOffset: [1.45, 0.95, 2.35],
    materialVi:
      "5 vòng gạch chì hợp kim Pb–Sb đúc khớp nối âm dương chữ V chống lọt tia qua khe hở, kèm nắp chì đậy kín đỉnh đầu dò.",
    whatIfRemovedVi:
      "Số đếm phông nền N_bg tăng vọt và dao động mạnh, làm nhòe tín hiệu thực của mẫu khi hoạt độ H(t) suy giảm về cuối chu kì.",
  },
  {
    id: "gm_end_window_tube",
    nameVi: "Ống đếm Geiger–Müller cửa sổ mica mỏng",
    nameEn: "Thin Mica End-Window GM Detector Tube",
    role: "Biến mỗi phôtôn γ (662 keV) hoặc electron biến đổi trong đi qua cửa sổ mica thành một xung thác lũ điện tích biên độ chuẩn.",
    category: "detector",
    pinCode: "GM",
    pinLabel: "Ống đếm GM cửa sổ mica",
    pinAccent: "#f59e0b",
    anchor3D: [-0.15, 1.48, 0],
    explodedOffset: [0, 1.08, 0],
    inspectCameraOffset: [1.15, 0.72, 1.95],
    materialVi:
      "Ống trụ thép không gỉ nạp khí Neon–Argon + Halogen tự dập tắt ở áp suất thấp, đáy dán màng mica ruby mỏng ~1,8 mg/cm².",
    whatIfRemovedVi:
      "Các hạt bức xạ phát ra từ chén mẫu không được chuyển đổi thành xung điện rời rạc để máy đếm xung ghi nhận.",
  },
  {
    id: "bnc_coax_link",
    nameVi: "Cáp đồng trục cao áp & xung tín hiệu BNC",
    nameEn: "Shielded HV / Pulse Coaxial BNC Harness",
    role: "Cấp thế cao áp ổn định +450 V cho dây anode ống GM và dẫn xung đếm chống nhiễu điện từ sang ngõ vào Scaler-Timer.",
    category: "structure",
    pinCode: "HV",
    pinLabel: "Cáp đồng trục BNC 450 V",
    pinAccent: "#22d3ee",
    anchor3D: [0.62, 1.82, -0.15],
    explodedOffset: [0.28, 0.46, -0.36],
    inspectCameraOffset: [1.25, 0.75, 2.05],
    materialVi:
      "Cáp đồng trục RG-59 bọc giáp lưới đồng mạ thiếc, hai đầu bấm giắc khóa ngàm xoay BNC cách điện PTFE chịu áp 1 kV.",
    whatIfRemovedVi:
      "Ống GM mất nguồn nuôi vùng plateau (450 V) và đường truyền xung đếm sang máy Scaler-Timer bị hở mạch.",
  },
  {
    id: "scaler_timer_unit",
    nameVi: "Máy đếm xung LED 7 thanh Scaler-Timer & Laptop Logger",
    nameEn: "7-Segment Red LED Scaler-Timer & Data Logger",
    role: "Đếm tổng xung thô N_đo trong cửa sổ Δt = 10 s, trừ phông N_bg và truyền sang phần mềm Data Logger dựng đồng thời đồ thị H(t) & ln H(t).",
    category: "measurement",
    pinCode: "ST",
    pinLabel: "Scaler LED 7 thanh & Logger",
    pinAccent: "#4ade80",
    anchor3D: [2.05, 0.74, 0.38],
    explodedOffset: [0.76, 0, 0.26],
    inspectCameraOffset: [1.25, 0.72, 2.2],
    materialVi:
      "Khối máy đếm xung vỏ thép sơn tĩnh điện dùng dãy đèn LED 7 thanh đỏ siêu sáng, ghép nối cáp dữ liệu sang máy tính trạm Data Logger.",
    whatIfRemovedVi:
      "Không thể tích lũy chính xác số đếm N_đo trong đúng 10,0 s hoặc tự động quy đổi ra độ phóng xạ H(t) chuẩn Bảng 25.1.",
  },
];

export const BA137M_SCALER_REGISTRY: ComponentRegistry = {
  components: BA137M_SCALER_COMPONENTS,
  getById(id: string) {
    return BA137M_SCALER_COMPONENTS.find((c) => c.id === id);
  },
  getByCategory(category) {
    return BA137M_SCALER_COMPONENTS.filter((c) => c.category === category);
  },
};
