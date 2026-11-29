import { createComponentRegistry } from "../../core/ComponentRegistry";
import type { ApparatusCameraSpec, ApparatusComponent } from "../../core/types";

export type AtomicCameraMode =
  | "twin_overview"
  | "thomson_focus"
  | "rutherford_focus"
  | "cloud_3d"
  | "cutaway";

export const ATOMIC_MODELS_COMPONENTS: readonly ApparatusComponent[] = [
  {
    id: "twin-alpha-guns",
    nameVi: "Nguồn chùm hạt α chuẩn trực kép",
    nameEn: "Twin Collimated Alpha Guns",
    role: "Phát hai chùm hạt α chuẩn trực song song có cùng động năng bắn đồng thời vào Buồng A (Thomson) và Buồng B (Rutherford) để đối chứng trực tiếp.",
    category: "source",
  },
  {
    id: "chamber-thomson",
    nameVi: "Buồng A · Mô hình Thomson (1904)",
    nameEn: "Chamber A · Thomson Diffuse Sphere Target",
    role: "Điện tích dương trải đều khắp hình cầu nguyên tử (~10⁻¹⁰ m) có các electron nằm rải rác bên trong; điện trường ở mọi nơi đều yếu nên toàn bộ chùm α đi xuyên thẳng với góc lệch θ < 0,1°.",
    category: "target",
  },
  {
    id: "chamber-rutherford",
    nameVi: "Buồng B · Mô hình hạt nhân Rutherford (1911)",
    nameEn: "Chamber B · Rutherford Concentrated Nucleus",
    role: "Toàn bộ điện tích dương tập trung tại hạt nhân cực nhỏ (~10⁻¹⁵ m) ở tâm: > 99% hạt α đi thẳng qua khoảng trống, nhưng các tia đi sát tâm bị đẩy Coulomb lệch góc lớn và bật ngược > 90°.",
    category: "target",
  },
  {
    id: "zns-twin-rings",
    nameVi: "Vành màn huỳnh quang ZnS đối chứng",
    nameEn: "Comparative ZnS Scintillation Rings",
    role: "Ghi nhận vị trí chạm của hạt α: Buồng A chỉ sáng tập trung ở đúng 0°, trong khi Buồng B xuất hiện thêm các đốm lóe ở góc lệch rộng và góc phản xạ ngược > 90°.",
    category: "detector",
  },
  {
    id: "quantum-cloud-chamber",
    nameVi: "Buồng lượng tử 3D · Đám mây Hydrogen 1s",
    nameEn: "3D Hydrogen 1s Quantum Probability Cloud Stage",
    role: "Biểu diễn hạt nhân +1e ở tâm và tập hợp các phép đo vị trí electron 3D theo mật độ xác suất |ψ₁ₛ(r)|² ∝ exp(−2r/a₀) (dày đặc trong vùng r ≤ 1 a₀, thưa dần khi ra xa).",
    category: "measurement",
  },
  {
    id: "readout-bench",
    nameVi: "Bàn quang học & Khối đếm xung đối chứng",
    nameEn: "Optical Breadboard & Dual Counter Unit",
    role: "Cố định hai buồng chân không song song và thu nhận tín hiệu đếm góc lệch qua cáp đồng trục BNC.",
    category: "structure",
  },
] as const;

export const atomicModelsRegistry = createComponentRegistry(ATOMIC_MODELS_COMPONENTS);

export const ATOMIC_CAMERA_PRESETS: readonly ApparatusCameraSpec<AtomicCameraMode>[] = [
  {
    mode: "twin_overview",
    label: "Song song 2 buồng (A & B)",
    badge: "Đối chứng Thomson – Rutherford",
    description: "Quan sát đồng thời hai chùm hạt α bắn qua Buồng A (Thomson) và Buồng B (Rutherford)",
    position: [-0.8, 6.2, 8.6],
    target: [0.2, 0.9, 0],
    fov: 42,
    autoCutaway: false,
  },
  {
    mode: "thomson_focus",
    label: "Buồng A · Thomson",
    badge: "θ < 0,1°",
    description: "Cận cảnh khối cầu tích điện dương phân bố đều Thomson — chùm α đi thẳng gần như tuyệt đối",
    position: [-0.4, 3.3, 3.6],
    target: [0.2, 1.0, -1.65],
    fov: 38,
  },
  {
    mode: "rutherford_focus",
    label: "Buồng B · Rutherford",
    badge: "Tán xạ Coulomb & >90°",
    description: "Cận cảnh hạt nhân tập trung Rutherford — thấy rõ các tia lệch hyperbol góc lớn & dội ngược",
    position: [-0.4, 3.3, 6.6],
    target: [0.2, 1.0, 1.65],
    fov: 38,
  },
  {
    mode: "cloud_3d",
    label: "Đám mây 3D (1s)",
    badge: "Lượng tử |ψ₁ₛ|²",
    description: "Quan sát 3D đám mây xác suất electron nguyên tử Hydrogen trạng thái cơ bản 1s",
    position: [3.8, 3.1, 4.6],
    target: [0, 1.35, 0],
    fov: 40,
  },
  {
    mode: "cutaway",
    label: "Mặt cắt buồng",
    badge: "Mở nắp kính",
    description: "Mở vỏ che buồng chân không nhìn trực diện vào tâm tán xạ từ trên cao",
    position: [0, 8.2, 2.4],
    target: [0.1, 0.9, 0],
    fov: 40,
    autoCutaway: true,
  },
] as const;
