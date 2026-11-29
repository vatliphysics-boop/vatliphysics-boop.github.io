import type {
  ApparatusCameraSpec,
  ApparatusComponent,
  ComponentRegistry,
} from "../../core/types";

export type PetSpectCameraMode = "overview" | "cutaway" | "instrument";

export const PET_SPECT_CAMERA_PRESETS: readonly ApparatusCameraSpec<PetSpectCameraMode>[] = [
  {
    mode: "overview",
    label: "Toàn cảnh phòng chụp PET-SPECT",
    badge: "Toàn cảnh",
    description: "Toàn cảnh khung Gantry, bàn trượt bệnh nhân tự động và trạm chẩn đoán hình ảnh",
    position: [3.65, 2.75, 5.55],
    target: [-0.15, 1.25, 0.25],
    fov: 42,
  },
  {
    mode: "cutaway",
    label: "Mặt cắt vòng LYSO & trùng phùng 180°",
    badge: "Vòng 28 LYSO",
    description: "Góc nhìn trục khoang máy quan sát 28 mô-đun tinh thể LYSO, dây đáp ứng LOR 180° và ống chuẩn trực chì SPECT",
    position: [0.05, 1.52, 4.35],
    target: [0, 1.42, 0],
    fov: 38,
    autoCutaway: true,
  },
  {
    mode: "instrument",
    label: "Góc nhìn Trạm chẩn đoán hình ảnh",
    badge: "Trạm bác sĩ",
    description: "Góc nhìn từ bàn điều khiển kỹ thuật viên Y học hạt nhân qua kính chì vào khoang Gantry",
    position: [-2.75, 2.05, 4.25],
    target: [-0.35, 1.25, 0.1],
    fov: 40,
  },
];

export const PET_SPECT_COMPONENTS: readonly ApparatusComponent[] = [
  {
    id: "scanner-gantry",
    nameVi: "Khung vòng Gantry PET-CT chắn bức xạ",
    nameEn: "Circular Shielded Scanner Gantry",
    role: "Khung cơ khí chính xác cao tích hợp chắn chì khoang chụp đường kính 84 cm và hệ trượt đồng tâm.",
    category: "structure",
  },
  {
    id: "lyso-detector-ring",
    nameVi: "Vòng 28 mô-đun tinh thể nhấp nháy LYSO",
    nameEn: "28-Module LYSO Scintillation PET Detector Ring",
    role: "Hấp thụ cặp photon hủy cặp 511 keV phát ngược chiều 180° trong cửa sổ trùng phùng Δt < 5 ns để định vị đường LOR.",
    category: "detector",
  },
  {
    id: "spect-gamma-head",
    nameVi: "Đầu thu Gamma Camera SPECT & Ống chuẩn trực chì",
    nameEn: "Rotating SPECT Gamma Camera & Parallel Lead Collimator",
    role: "Tấm chì đa lỗ song song hấp thụ các tia γ xiên góc, chỉ cho tia γ 140 keV (⁹⁹ᵐTc) vuông góc đi tới tinh thể NaI(Tl).",
    category: "collimator",
  },
  {
    id: "patient-couch",
    nameVi: "Bàn trượt bệnh nhân sợi carbon tự động",
    nameEn: "Motorized Carbon-Fiber Patient Couch",
    role: "Sợi carbon hấp thụ tia γ cực thấp, dịch chuyển chính xác vùng tổn thương vào tâm trường nhìn (FOV) của vòng đầu dò.",
    category: "control",
  },
  {
    id: "anatomical-phantom",
    nameVi: "Mô hình giải phẫu & Khối hấp thụ dược chất phóng xạ",
    nameEn: "Anatomical Phantom & Radiotracer Lesion Zone",
    role: "Mô phỏng mô lành và khối u/tuyến giáp tập trung chọn lọc dược chất phóng xạ ¹⁸F-FDG, ⁹⁹ᵐTc hoặc ¹³¹I / ²²³Ra.",
    category: "source",
  },
  {
    id: "coincidence-electronics",
    nameVi: "Khối mạch trùng phùng nhanh TOF (< 5 ns)",
    nameEn: "Fast Coincidence Timing & MCA Unit",
    role: "Loại bỏ nhiễu phông đơn lẻ bằng mạch cổng logic trùng phùng 511 keV và giải thuật chiếu ngược tái tạo lát cắt 2D.",
    category: "measurement",
  },
  {
    id: "radiologist-workstation",
    nameVi: "Trạm máy tính tái tạo ảnh Y học hạt nhân",
    nameEn: "Nuclear Medicine Reconstruction Workstation",
    role: "Hiển thị bản đồ nhiệt cắt lớp hấp thụ trao đổi chất PET/SPECT và liều hấp thụ khu trú xạ trị đích theo thời gian thực.",
    category: "measurement",
  },
];

export const PET_SPECT_REGISTRY: ComponentRegistry = {
  components: PET_SPECT_COMPONENTS,
  getById(id: string) {
    return PET_SPECT_COMPONENTS.find((c) => c.id === id);
  },
  getByCategory(category: ApparatusComponent["category"]) {
    return PET_SPECT_COMPONENTS.filter((c) => c.category === category);
  },
};
