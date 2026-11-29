import { createComponentRegistry } from "../../core/ComponentRegistry";
import type { ApparatusCameraSpec, ApparatusComponent } from "../../core/types";

export type MassSpecCameraMode =
  | "overview"
  | "cutaway"
  | "instrument"
  | "top"
  | "exploded";

export const MASS_SPECTROMETER_COMPONENTS: readonly ApparatusComponent[] = [
  {
    id: "ion-source",
    nameVi: "Buồng nguồn ion & Khe tăng tốc S₁",
    nameEn: "Ionization Source & Accelerating Slit S₁",
    role: "Hóa hơi và ion hóa mẫu nguyên tố tự nhiên (H, C, O, Ne, Si, Fe, Au, U) thành ion dương +q, điều tiết qua van kim nạp khí và tăng tốc qua hiệu điện thế U_acc (1,0 – 5,0 kV).",
    category: "source",
    pinCode: "S₁",
    pinLabel: "Nguồn ion & Khe S₁",
    pinAccent: "#38bdf8",
    anchor3D: [-3.45, 1.32, -1.25],
    explodedOffset: [-1.45, 0.35, 0],
    inspectCameraOffset: [-1.65, 1.4, 2.55],
    materialVi: "Buồng phóng điện hồ quang thép không gỉ 316L, ống dẫn nạp khí van kim đồng thau tay quay và sứ cao áp Al₂O₃ (1 – 5 kV).",
    whatIfRemovedVi: "Nếu thiếu buồng ion hóa và khe tăng tốc S₁, các nguyên tử trung hòa điện không chịu tác dụng của lực điện và lực từ Lorentz nên không thể tăng tốc hay phân tách.",
  },
  {
    id: "wien-filter",
    nameVi: "Bộ lọc vận tốc Wien (E ⊥ B₀)",
    nameEn: "Wien Crossed-Field Velocity Selector",
    role: "Gồm hai bản tụ điện phẳng cao áp (điện trường E) đặt vuông góc với từ trường đều B₀: chỉ các ion có vận tốc đúng bằng v = E / B₀ mới cân bằng lực điện và lực từ (F⃗_đ = −F⃗_t) để bay thẳng.",
    category: "collimator",
    pinCode: "W",
    pinLabel: "Bộ lọc vận tốc Wien",
    pinAccent: "#fbbf24",
    anchor3D: [-1.78, 1.35, -1.25],
    explodedOffset: [-0.55, 1.35, -0.75],
    inspectCameraOffset: [-0.85, 1.55, 2.55],
    materialVi: "Hai bản tụ điện phẳng hợp kim đồng mạ vàng nối cọc cao áp đỏ/đen kết hợp cặp cực từ phụ B₀ quấn dây đồng tráng men.",
    whatIfRemovedVi: "Nếu bỏ bộ lọc vận tốc Wien, các ion cùng số khối A nhưng có vận tốc nhiệt nhanh chậm khác nhau sẽ vạch nhiều bán kính R chồng chéo, làm phổ khối bị nhòe không đọc được vạch đồng vị.",
  },
  {
    id: "collimator-slit-s2",
    nameVi: "Khe chuẩn trực chọn vận tốc S₂",
    nameEn: "Velocity-Selecting Slit S₂",
    role: "Chặn toàn bộ các ion nhiệt nhanh hơn hoặc chậm hơn v = E / B₀ (bị bẻ lệch vào mép khe), chỉ cho chùm ion đơn tốc đi vào buồng từ trường phân tích B.",
    category: "collimator",
    pinCode: "S₂",
    pinLabel: "Khe lọc đơn tốc S₂",
    pinAccent: "#eab308",
    anchor3D: [-0.55, 1.32, -1.25],
    explodedOffset: [0, 1.65, -0.45],
    inspectCameraOffset: [-1.15, 1.35, 2.35],
    materialVi: "Cặp hàm chắn tantalum – đồng thau gia công khe chuẩn xác 0,2 mm ghép mặt bích chân không ConFlat.",
    whatIfRemovedVi: "Nếu mở rộng hoặc tháo bỏ khe S₂, các ion sai vận tốc đã bị bộ lọc Wien làm lệch vẫn bay tràn vào buồng từ trường B, phá hỏng điều kiện đơn tốc v = E / B₀.",
  },
  {
    id: "analyzing-magnet",
    nameVi: "Nam châm điện phân tích từ trường đều B",
    nameEn: "Uniform Analyzing Magnetic Sector (B)",
    role: "Tạo từ trường đều B (0,05 – 1,20 T) vuông góc với mặt phẳng bay: lực Lorentz uốn chùm ion thành các cung tròn bán nguyệt bán kính R = m·v / (q·B) tỉ lệ thuận với số khối A.",
    category: "target",
    pinCode: "B",
    pinLabel: "Nam châm phân tích B",
    pinAccent: "#f97316",
    anchor3D: [1.15, 1.25, 0.45],
    explodedOffset: [1.35, 1.55, 0.45],
    inspectCameraOffset: [1.95, 1.85, 2.95],
    materialVi: "Gông từ thép kĩ thuật non chữ C khổng lồ, cuộn dây đồng điện phân tiết diện lớn và buồng chân không hình chữ D gắn cửa sổ thạch anh quan sát quỹ đạo.",
    whatIfRemovedVi: "Nếu ngắt dòng hoặc tháo nam châm phân tích B, lực Lorentz bằng 0 nên mọi đồng vị đều bay thẳng cùng một đường, không thể tách vạch theo tỉ số khối lượng m/q.",
  },
  {
    id: "faraday-detector",
    nameVi: "Dải cốc thu ion Faraday & Bản kính ảnh",
    nameEn: "Linear Faraday Cup Collector & Photographic Plate",
    role: "Đặt tại mặt phẳng hội tụ 180° (cách khe S₂ đoạn D = 2R): thu nhận riêng rẽ từng vạch đồng vị theo khoảng tách Δx = 2·Δm·v / (q·B) và đếm cường độ dòng ion tự nhiên.",
    category: "detector",
    pinCode: "F",
    pinLabel: "Dải cốc Faraday (D=2R)",
    pinAccent: "#4ade80",
    anchor3D: [-0.68, 1.22, 0.82],
    explodedOffset: [-1.1, 0.95, 0.95],
    inspectCameraOffset: [-2.15, 1.45, 2.45],
    materialVi: "Dải cốc góp ion đồng không oxy (OFHC) đặt dọc thước chia vạch milimét kèm bản kính ảnh huỳnh quang đối chứng kiểu Aston.",
    whatIfRemovedVi: "Nếu thiếu dải cốc thu Faraday và bản kính ảnh tại mặt phẳng D = 2R, ta không đo được khoảng cách Δx giữa các vạch đồng vị cũng như tỉ lệ phần trăm tự nhiên của chúng.",
  },
  {
    id: "readout-rack",
    nameVi: "Teslameter số & Máy ghi phổ khối lượng",
    nameEn: "Digital Teslameter & Mass Spectrum Analyzer",
    role: "Đo cảm ứng từ B qua đầu dò Hall, xử lý tín hiệu pA từ cáp đồng trục BNC để hiển thị phổ khối lượng đồng vị và suy ra cấu trúc hạt nhân ᴬᶻX.",
    category: "measurement",
    pinCode: "MCA",
    pinLabel: "Teslameter & Máy ghi phổ",
    pinAccent: "#22d3ee",
    anchor3D: [-3.15, 0.98, 1.35],
    explodedOffset: [-1.2, -0.35, 0.85],
    inspectCameraOffset: [-1.85, 1.45, 2.55],
    materialVi: "Khung máy phân tích phổ đa kênh tích hợp điện kế nhạy cao (picoammeter), đầu dò Hall Teslameter và cáp đồng trục chống nhiễu BNC.",
    whatIfRemovedVi: "Nếu thiếu Teslameter chuẩn xác và bộ khuếch đại ghi phổ, dòng điện ion cực yếu (~10⁻¹² A) từ cốc Faraday không thể chuyển đổi thành phổ khối lượng định lượng.",
  },
] as const;

/** Alias preserving backward compatibility across imports & unit tests */
export const MASS_SPEC_COMPONENTS = MASS_SPECTROMETER_COMPONENTS;

export const massSpecRegistry = createComponentRegistry(MASS_SPECTROMETER_COMPONENTS);

export function getMassSpecComponent(id: string): ApparatusComponent | undefined {
  return massSpecRegistry.getById(id);
}

export const MASS_SPEC_CAMERA_PRESETS: readonly ApparatusCameraSpec<MassSpecCameraMode>[] = [
  {
    mode: "overview",
    label: "Toàn cảnh bàn khối phổ",
    badge: "Tổng thể 3D",
    description: "Quan sát trọn vẹn nguồn ion, bộ lọc vận tốc Wien, cuộn nam châm chữ C và tủ đo phổ khối",
    position: [-1.2, 5.4, 7.6],
    target: [0.1, 0.9, 0.1],
    fov: 42,
    autoCutaway: false,
    autoExploded: false,
  },
  {
    mode: "cutaway",
    label: "Mặt cắt buồng Wien & từ trường B",
    badge: "Mở nắp từ cực",
    description: "Cắt mở cực nam châm trên để thấy rõ tia lệch ở khe S₂ và 3–4 cung tròn đồng vị R ∝ A",
    position: [-0.6, 5.8, 5.2],
    target: [0.1, 0.95, 0.15],
    fov: 40,
    autoCutaway: true,
    autoExploded: false,
  },
  {
    mode: "instrument",
    label: "Cận cảnh dải đầu dò Faraday & phổ khối",
    badge: "Tách vạch đồng vị",
    description: "Cận cảnh vị trí chạm D = 2R của từng đồng vị trên dải cốc Faraday và bản kính ảnh",
    position: [-2.6, 2.9, 3.6],
    target: [-0.2, 0.95, 0.75],
    fov: 38,
    autoCutaway: true,
    autoExploded: false,
  },
  {
    mode: "top",
    label: "Mặt bằng quỹ đạo (R ∝ A)",
    badge: "Nhìn thẳng 90°",
    description: "Nhìn thẳng góc từ trên cao xuống mặt phẳng quỹ đạo 180° để đối chiếu đường kính D = 2R",
    position: [0.1, 8.4, 0.25],
    target: [0.1, 0.9, 0.2],
    fov: 38,
    autoCutaway: true,
    autoExploded: false,
  },
  {
    mode: "exploded",
    label: "Tách rời 4 tầng khối phổ",
    badge: "Exploded 3D",
    description: "Tách rời nguồn ion S₁, bộ lọc Wien, khe S₂, nam châm chữ C và dải cốc Faraday theo đường gióng",
    position: [-1.6, 6.8, 9.6],
    target: [0.0, 1.35, 0.1],
    fov: 42,
    autoCutaway: true,
    autoExploded: true,
  },
] as const;
