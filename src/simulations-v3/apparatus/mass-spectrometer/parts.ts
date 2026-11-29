import { createComponentRegistry } from "../../core/ComponentRegistry";
import type { ApparatusCameraSpec, ApparatusComponent } from "../../core/types";

export type MassSpecCameraMode = "overview" | "cutaway" | "instrument" | "top";

export const MASS_SPEC_COMPONENTS: readonly ApparatusComponent[] = [
  {
    id: "ion-source",
    nameVi: "Buồng nguồn ion & Khe tăng tốc S₁",
    nameEn: "Ionization Source & Accelerating Slit S₁",
    role: "Hóa hơi và ion hóa mẫu nguyên tố tự nhiên (H, C, O, Ne, Si, Fe, Au, U) thành ion dương +q, sau đó tăng tốc qua hiệu điện thế U_acc (1,0 – 5,0 kV).",
    category: "source",
  },
  {
    id: "wien-filter",
    nameVi: "Bộ lọc vận tốc Wien (E ⊥ B₀)",
    nameEn: "Wien Crossed-Field Velocity Selector",
    role: "Gồm hai bản tụ điện phẳng (điện trường E) đặt vuông góc với từ trường đều B₀: chỉ các ion có vận tốc đúng bằng v = E / B₀ mới cân bằng lực điện và lực từ để bay thẳng.",
    category: "collimator",
  },
  {
    id: "collimator-slit-s2",
    nameVi: "Khe chuẩn trực chọn vận tốc S₂",
    nameEn: "Velocity-Selecting Slit S₂",
    role: "Chặn toàn bộ các ion nhiệt nhanh hơn hoặc chậm hơn v = E / B₀ (bị lệch vào mép khe), chỉ cho chùm ion đơn tốc đi vào buồng từ trường phân tích B.",
    category: "collimator",
  },
  {
    id: "analyzing-magnet",
    nameVi: "Nam châm điện phân tích từ trường đều B",
    nameEn: "Uniform Analyzing Magnetic Sector (B)",
    role: "Tạo từ trường đều B (0,05 – 1,20 T) vuông góc với mặt phẳng bay: lực Lorentz uốn chùm ion thành các cung tròn bán kính R = m·v / (q·B) tỉ lệ thuận với số khối A.",
    category: "target",
  },
  {
    id: "faraday-detector",
    nameVi: "Dải cốc thu ion Faraday (Faraday Cup Array)",
    nameEn: "Linear Faraday Cup Collector Array",
    role: "Đặt tại mặt phẳng hội tụ 180° (cách khe S₂ đoạn D = 2R): thu nhận riêng rẽ từng vạch đồng vị theo tỉ lệ m/z và đếm cường độ dòng ion tự nhiên.",
    category: "detector",
  },
  {
    id: "readout-rack",
    nameVi: "Teslameter số & Máy ghi phổ khối lượng",
    nameEn: "Digital Teslameter & Mass Spectrum Analyzer",
    role: "Đo cảm ứng từ B qua đầu dò Hall, xử lý tín hiệu từ cáp đồng trục BNC để hiển thị phổ khối lượng đồng vị và suy ra cấu trúc hạt nhân ᴬᶻX.",
    category: "measurement",
  },
] as const;

export const massSpecRegistry = createComponentRegistry(MASS_SPEC_COMPONENTS);

export function getMassSpecComponent(id: string): ApparatusComponent | undefined {
  return massSpecRegistry.getById(id);
}

export const MASS_SPEC_CAMERA_PRESETS: readonly ApparatusCameraSpec<MassSpecCameraMode>[] = [
  {
    mode: "overview",
    label: "Toàn cảnh bàn khối phổ",
    badge: "Tổng thể 3D",
    description: "Quan sát trọn vẹn nguồn ion, bộ lọc vận tốc Wien, cuộn nam châm B và tủ đo phổ khối",
    position: [-1.2, 5.4, 7.6],
    target: [0.1, 0.9, 0.1],
    fov: 42,
    autoCutaway: false,
  },
  {
    mode: "cutaway",
    label: "Mặt cắt buồng Wien & từ trường B",
    badge: "Mở nắp từ cực",
    description: "Cắt mở cực nam châm trên và nắp buồng chân không để thấy rõ tia lệch ở khe S₂ và các cung tròn R ∝ A",
    position: [-0.6, 5.8, 5.2],
    target: [0.1, 0.95, 0.15],
    fov: 40,
    autoCutaway: true,
  },
  {
    mode: "instrument",
    label: "Cận cảnh dải đầu dò Faraday & phổ khối",
    badge: " Tách vạch đồng vị",
    description: "Cận cảnh vị trí chạm D = 2R của từng đồng vị trên dải cốc Faraday và màn hình máy ghi phổ",
    position: [-2.6, 2.9, 3.6],
    target: [-0.2, 0.95, 0.75],
    fov: 38,
    autoCutaway: true,
  },
  {
    mode: "top",
    label: "Mặt bằng quỹ đạo (R ∝ A)",
    badge: "Nhìn thẳng 90°",
    description: "Nhìn thẳng góc từ trên cao xuống mặt phẳng quỹ đạo 180° để đối chiếu bán kính R giữa các đồng vị",
    position: [0.1, 8.4, 0.25],
    target: [0.1, 0.9, 0.2],
    fov: 38,
    autoCutaway: true,
  },
] as const;
