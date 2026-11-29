import type {
  ApparatusCameraSpec,
  ApparatusComponent,
  ComponentRegistry,
} from "../../core/types";

export type PetSpectCameraMode = "overview" | "cutaway" | "exploded" | "instrument";

export const PET_SPECT_CAMERA_PRESETS: readonly ApparatusCameraSpec<PetSpectCameraMode>[] = [
  {
    mode: "overview",
    label: "Toàn cảnh phòng chụp PET-SPECT",
    badge: "Toàn cảnh",
    description:
      "Toàn cảnh khung Gantry y tế, bàn bệnh nhân nâng cắt kéo thủy lực sợi carbon và trạm bác sĩ chẩn đoán",
    position: [3.65, 2.75, 5.65],
    target: [-0.15, 1.25, 0.25],
    fov: 42,
    autoExploded: false,
  },
  {
    mode: "cutaway",
    label: "Mặt cắt vòng LYSO & SPECT kép",
    badge: "28 LYSO + SiPM",
    description:
      "Góc nhìn trục khoang máy quan sát 28 khối tinh thể LYSO+SiPM, trùng phùng 180° 511 keV và cặp đầu dò SPECT tổ ong chì",
    position: [0.05, 1.52, 4.45],
    target: [0, 1.42, 0],
    fov: 38,
    autoCutaway: true,
    autoExploded: false,
  },
  {
    mode: "exploded",
    label: "Tách rời vỏ Gantry, vòng LYSO & bàn",
    badge: "Exploded",
    description:
      "Tách rời vỏ che Gantry y tế, vòng 28 mô-đun LYSO+SiPM, cặp đầu thu SPECT tổ ong chì và bàn trượt sợi carbon",
    position: [3.95, 3.35, 6.85],
    target: [0, 1.55, 0.2],
    fov: 42,
    autoCutaway: true,
    autoExploded: true,
  },
  {
    mode: "instrument",
    label: "Trạm Bác sĩ: Sinogram & Axial",
    badge: "Trạm bác sĩ",
    description:
      "Góc nhìn từ trạm máy tính Y học hạt nhân theo dõi Sinogram (r, θ) và lát cắt tái tạo Axial trực tuyến",
    position: [-2.75, 2.05, 4.25],
    target: [-0.35, 1.25, 0.1],
    fov: 40,
    autoExploded: false,
  },
];

export const PET_SPECT_COMPONENTS: readonly ApparatusComponent[] = [
  {
    id: "scanner-gantry",
    nameVi: "Vỏ khung Gantry PET-CT y tế chắn bức xạ",
    nameEn: "Curved Medical-White Shielded Gantry Cowling",
    role: "Khung cơ khí đồng tâm khoang chụp 84 cm tích hợp chắn chì bên trong, tia laser định vị và vỏ composite trắng y tế.",
    category: "structure",
    pinCode: "GTR",
    pinLabel: "Vỏ Gantry 84 cm",
    pinAccent: "#94a3b8",
    anchor3D: [0, 2.95, -0.25],
    explodedOffset: [0, 1.35, -1.25],
    inspectCameraOffset: [2.2, 1.2, 3.2],
    materialVi:
      "Khung hợp kim nhôm đúc độ cứng vững cao lót tấm chắn chì dày 18 mm ngoài rìa trường nhìn, vỏ ngoài nhựa ABS kháng khuẩn sơn trắng y tế.",
    whatIfRemovedVi:
      "Vòng đầu dò mất khung định tâm cứng vững (sai lệch vài mm làm nhòe đường LOR) và bức xạ tán xạ ngoài trường nhìn chiếu thẳng vào tinh thể.",
  },
  {
    id: "lyso-detector-ring",
    nameVi: "Vòng 28 khối tinh thể nhấp nháy LYSO + SiPM",
    nameEn: "28-Block LYSO Scintillation Crystal + SiPM Ring",
    role: "Ghi nhận đồng thời cặp photon hủy cặp 511 keV phát ngược chiều 180° (chuẩn trực điện tử, không cần tấm chuẩn trực chì).",
    category: "detector",
    pinCode: "LYSO",
    pinLabel: "Vòng 28 LYSO + SiPM",
    pinAccent: "#38bdf8",
    anchor3D: [1.38, 1.42, 0],
    explodedOffset: [0, 0.52, -0.52],
    inspectCameraOffset: [1.6, 0.9, 2.6],
    materialVi:
      "Tinh thể đơn Lutetium-Yttrium Oxyorthosilicate pha Cerium (LYSO:Ce, khối lượng riêng 7,1 g/cm³, thời gian tắt 40 ns) ghép quang học với mảng SiPM.",
    whatIfRemovedVi:
      "Các cặp photon 511 keV đi xuyên qua khoang máy mà không tạo chớp sáng nhấp nháy hay xung điện tử, không thể xác định dây đáp ứng LOR.",
  },
  {
    id: "spect-gamma-head",
    nameVi: "Cặp đầu thu Gamma Camera SPECT & Chuẩn trực chì tổ ong",
    nameEn: "Dual-Head SPECT Gamma Camera & Honeycomb Lead Collimator",
    role: "Tấm chì tổ ong đa lỗ song song hấp thụ tia γ xiên góc, chỉ cho tia γ 140 keV (⁹⁹ᵐTc) bay vuông góc đi vào tinh thể NaI(Tl).",
    category: "collimator",
    pinCode: "SPC",
    pinLabel: "Đầu SPECT tổ ong chì",
    pinAccent: "#facc15",
    anchor3D: [0, 2.38, 0],
    explodedOffset: [0, 0.92, 0.58],
    inspectCameraOffset: [1.5, 0.95, 2.4],
    materialVi:
      "Tấm chuẩn trực hợp kim chì–antimon đúc vách ngăn tổ ong lục giác dày 0,2 mm cao 35 mm đặt sát trước bản tinh thể NaI(Tl) và dàn ống nhân quang.",
    whatIfRemovedVi:
      "Vì SPECT chỉ phát 1 photon đơn lẻ (không có cặp 180° như PET), nếu bỏ chuẩn trực chì mọi vị trí trên tinh thể đều nhận tia từ mọi hướng → ảnh nhòe trắng vô nghĩa.",
  },
  {
    id: "patient-couch",
    nameVi: "Bàn trượt sợi carbon & Cơ cấu nâng cắt kéo thủy lực",
    nameEn: "Hydraulic Scissor-Lift Carbon-Fiber Patient Couch",
    role: "Cơ cấu thanh chéo thủy lực nâng hạ êm và mặt bàn sợi carbon hấp thụ tia γ cực thấp dịch chuyển tổn thương đúng tâm FOV.",
    category: "control",
    pinCode: "BED",
    pinLabel: "Bàn sợi carbon thủy lực",
    pinAccent: "#22d3ee",
    anchor3D: [0, 0.95, 1.85],
    explodedOffset: [0, -0.35, 1.45],
    inspectCameraOffset: [1.9, 1.1, 2.6],
    materialVi:
      "Mặt bàn composite sợi carbon lõi bọt Rohacell (hệ số suy giảm tuyến tính μ cực nhỏ với tia 140–511 keV), khung nâng chữ X bằng thép không gỉ & xi-lanh thủy lực.",
    whatIfRemovedVi:
      "Nếu thay bằng mặt bàn kim loại thép/nhôm dày, chùm photon γ hướng xuống bị hấp thụ và tán xạ Compton mạnh gây nhiễu giả ảnh nghiêm trọng.",
  },
  {
    id: "anatomical-phantom",
    nameVi: "Mô hình giải phẫu & Ổ tập trung dược chất phóng xạ",
    nameEn: "Anatomical Phantom & Radiotracer Uptake Lesion",
    role: "Mô phỏng cơ thể người trung tính và khối tổn thương tăng chuyển hóa bắt giữ chọn lọc ¹⁸F-FDG, ⁹⁹ᵐTc hoặc ¹³¹I / ²²³Ra.",
    category: "source",
    pinCode: "SRC",
    pinLabel: "Ổ dược chất phóng xạ",
    pinAccent: "#f97316",
    anchor3D: [0.22, 1.58, 0.12],
    explodedOffset: [0, 0.42, 1.45],
    inspectCameraOffset: [1.4, 0.85, 2.2],
    materialVi:
      "Phantom nhựa acrylic PMMA tương đương mô mềm sinh học (ρ ≈ 1,04 g/cm³) chứa khoang dung dịch đồng vị phóng xạ y học chu kì bán rã ngắn.",
    whatIfRemovedVi:
      "Không có nguồn phát bức xạ bên trong khoang chụp; hệ thống chỉ đếm ngẫu nhiên vài xung phông vũ trụ rời rạc.",
  },
  {
    id: "coincidence-electronics",
    nameVi: "Tủ mạch trùng phùng nhanh TOF (< 5 ns) & Cáp đồng trục",
    nameEn: "Fast TOF Coincidence Electronics & Coaxial Harness",
    role: "So sánh thời gian đến Δt < 5 ns giữa hai khối LYSO đối diện để lọc sự kiện hủy cặp thực và ghi dữ liệu Sinogram.",
    category: "measurement",
    pinCode: "TOF",
    pinLabel: "Mạch trùng phùng <5 ns",
    pinAccent: "#2dd4bf",
    anchor3D: [2.38, 0.95, -0.45],
    explodedOffset: [0.95, 0.15, -0.55],
    inspectCameraOffset: [1.6, 1.0, 2.4],
    materialVi:
      "Mạch phân biệt thời gian độ phân giải picosecond (TDC/FPGA), cửa sổ năng lượng 435–585 keV và bó cáp đồng trục BNC trở kháng chuẩn 50 Ω.",
    whatIfRemovedVi:
      "Hàng triệu photon tán xạ đơn lẻ và bức xạ phông lọt hết vào bộ nhớ khiến tỷ số tín hiệu trên nhiễu (SNR) sụp đổ, không thể dựng Sinogram.",
  },
  {
    id: "radiologist-workstation",
    nameVi: "Trạm Bác sĩ tái tạo Sinogram & Cắt lớp Axial",
    nameEn: "Diagnostic Workstation (Sinogram & Axial Slice)",
    role: "Biến đổi dữ liệu chiếu Sinogram (r, θ) thành ảnh cắt lớp Axial 2D định vị ổ bệnh và tính liều hấp thụ Gy xạ trị đích.",
    category: "measurement",
    pinCode: "WKS",
    pinLabel: "Trạm Sinogram & Axial",
    pinAccent: "#4ade80",
    anchor3D: [-2.25, 0.95, 1.75],
    explodedOffset: [-0.95, 0.15, 0.85],
    inspectCameraOffset: [1.6, 1.0, 2.3],
    materialVi:
      "Trạm máy tính xử lý song song GPU chạy thuật toán chiếu ngược có lọc (FBP) / lặp cực đại hợp lý (OSEM) hiển thị thang nhiệt SUV.",
    whatIfRemovedVi:
      "Dữ liệu xung điện thô từ hàng chục mô-đun tinh thể không được giải mã ngược thành tọa độ không gian giải phẫu cho bác sĩ chẩn đoán.",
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
