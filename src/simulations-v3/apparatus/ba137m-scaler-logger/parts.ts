import type {
  ApparatusCameraSpec,
  ApparatusComponent,
  ComponentRegistry,
} from "../../core/types";

export type Ba137mScalerCameraMode = "overview" | "cutaway" | "instrument";

export const BA137M_SCALER_CAMERA_PRESETS: readonly ApparatusCameraSpec<Ba137mScalerCameraMode>[] = [
  {
    mode: "overview",
    label: "Toàn cảnh bàn rửa giải đồng vị & tháp chì GM",
    badge: "Toàn cảnh",
    description:
      "Toàn cảnh bộ sinh đồng vị ¹³⁷Cs → ¹³⁷ᵐBa, tháp chì giảm phông chứa đầu dò GM và máy đếm xung Scaler-Timer.",
    position: [0.1, 3.45, 6.35],
    target: [0.05, 1.15, 0],
    fov: 40,
    autoCutaway: false,
  },
  {
    mode: "cutaway",
    label: "Mặt cắt tháp chì giảm phông & chén mẫu",
    badge: "Mặt cắt tháp chì",
    description:
      "Mở mặt cắt các vòng chì xếp chồng để quan sát chén mẫu đồng vị, cửa sổ mica đầu dò GM và tia vũ trụ phông nền.",
    position: [-0.15, 1.65, 3.05],
    target: [-0.15, 1.02, 0],
    fov: 36,
    autoCutaway: true,
  },
  {
    mode: "instrument",
    label: "Màn hình Scaler-Timer & Data Logger",
    badge: "Màn hình đếm xung",
    description:
      "Góc nhìn cận cảnh mặt máy đếm xung số Scaler-Timer, ngõ vào đồng trục BNC và đèn báo xung GM.",
    position: [2.05, 1.12, 2.55],
    target: [1.95, 0.72, 0],
    fov: 33,
    autoCutaway: false,
  },
];

export const BA137M_SCALER_COMPONENTS: readonly ApparatusComponent[] = [
  {
    id: "isotope_cow_eluter",
    nameVi: "Bộ sinh đồng vị (¹³⁷Cs → ¹³⁷ᵐBa) & ống tiêm rửa giải",
    nameEn: "Isotope Generator Cow & Elution Syringe",
    role: "Cột trao đổi ion giữ đồng vị mẹ ¹³⁷Cs dài ngày, cho phép rửa giải an toàn đồng vị con ¹³⁷ᵐBa (hoặc mẫu chuẩn Bảng 25.1) ra chén đo.",
    category: "source",
  },
  {
    id: "sample_planchet",
    nameVi: "Chén mẫu kim loại & khay định vị khoảng cách",
    nameEn: "Sample Planchet Dish & Shelf Rack",
    role: "Chứa vài giọt dung dịch đồng vị vừa rửa giải đặt cố định ngay dưới cửa sổ đầu dò để góc khối thu nhận không đổi.",
    category: "target",
  },
  {
    id: "lead_shield_castle",
    nameVi: "Tháp chì xếp vòng giảm phông bức xạ nền",
    nameEn: "Interlocking Lead Shield Castle",
    role: "Vỏ chì dày 3,5 cm chặn phần lớn bức xạ phông môi trường và tia vũ trụ mềm, giúp phép đo H(t) ở cuối chu kì chính xác.",
    category: "collimator",
  },
  {
    id: "gm_end_window_tube",
    nameVi: "Ống đếm Geiger–Müller cửa sổ mica mỏng",
    nameEn: "End-Window GM Radiation Detector",
    role: "Biến mỗi phôtôn γ hoặc electron biến đổi trong đi vào vùng khí trơ thành một xung điện thác lũ đưa ra cáp cao áp.",
    category: "detector",
  },
  {
    id: "bnc_coax_link",
    nameVi: "Cáp đồng trục cao áp / tín hiệu BNC",
    nameEn: "HV / Signal Coaxial BNC Cable",
    role: "Cấp thế cao áp ~450 V cho ống GM và dẫn xung đếm chống nhiễu sang ngõ vào máy đếm Scaler-Timer.",
    category: "structure",
  },
  {
    id: "scaler_timer_unit",
    nameVi: "Máy đếm xung Scaler-Timer & bộ ghi Data Logger",
    nameEn: "Digital Scaler-Timer & Data Logger",
    role: "Đếm tổng số xung N trong cửa sổ Δt, trừ phông nền tự nhiên để hiển thị độ phóng xạ H(t) (Bq) theo thời gian thực.",
    category: "measurement",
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
