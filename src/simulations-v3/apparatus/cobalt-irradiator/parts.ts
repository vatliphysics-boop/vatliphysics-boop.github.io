import type {
  ApparatusCameraSpec,
  ApparatusComponent,
  ComponentRegistry,
} from "../../core/types";

export type CobaltCameraMode = "overview" | "cutaway" | "instrument";

export const COBALT_CAMERA_PRESETS: readonly ApparatusCameraSpec<CobaltCameraMode>[] = [
  {
    mode: "overview",
    label: "Mặt cắt nhà chiếu xạ mê cung bê tông",
    badge: "Mê cung",
    description: "Toàn cảnh mặt cắt buồng bê tông sinh học dày 1,8 m, bể sâu dưới sàn, băng tải treo và cổng đo GM",
    position: [0.15, 3.65, 9.8],
    target: [0, 0.35, 0],
    fov: 42,
  },
  {
    mode: "cutaway",
    label: "Cận cảnh bể nước Cherenkov & nguồn ⁶⁰Co",
    badge: "Cherenkov",
    description: "Góc nhìn cận cảnh bể nước khử ion phát sáng xanh Cherenkov, khung bút chì ⁶⁰Co và tời cáp nâng nguồn",
    position: [-0.15, 0.85, 5.1],
    target: [0, -0.35, 0],
    fov: 38,
    autoCutaway: true,
  },
  {
    mode: "instrument",
    label: "Cửa ra băng tải & Đầu dò kiểm chứng GM",
    badge: "0 Bq dư",
    description: "Cận cảnh thùng nông sản/dụng cụ y tế đổi màu nhãn liều kế Radiochromic đi qua cổng kiểm chứng 0 Bq dư",
    position: [3.85, 1.85, 4.65],
    target: [2.85, 0.95, 0.15],
    fov: 39,
  },
];

export const COBALT_IRRADIATOR_COMPONENTS: readonly ApparatusComponent[] = [
  {
    id: "concrete-labyrinth",
    nameVi: "Tường bê tông sinh học & Hành lang mê cung",
    nameEn: "Biological Concrete Shield & Chicane Labyrinth",
    role: "Tường bê tông nặng dày ~1,8 m kết hợp vách ngoặt chữ Z triệt tiêu tia γ tán xạ, giữ suất liều bên ngoài < 0,25 µSv/h.",
    category: "structure",
  },
  {
    id: "deionized-pool",
    nameVi: "Bể nước khử ion sâu 5,5 m (Hiệu ứng Cherenkov)",
    nameEn: "Deep Deionized Water Storage Pool",
    role: "Lớp nước tinh khiết dày > 5 m hấp thụ hoàn toàn tia γ khi cất giữ nguồn; electron Compton siêu vượt tốc phát ánh sáng xanh Cherenkov.",
    category: "structure",
  },
  {
    id: "co60-source-rack",
    nameVi: "Khung nguồn bút chì ⁶⁰Co vỏ thép không gỉ kép",
    nameEn: "Double-Encapsulated ⁶⁰Co Pencil Source Rack",
    role: "Phát đồng thời 2 photon γ 1,17 MeV và 1,33 MeV đâm xuyên cao để diệt khuẩn/ức chế mầm mà không gây kích hoạt hạt nhân.",
    category: "source",
  },
  {
    id: "cable-hoist",
    nameVi: "Tời cáp nâng hạ nguồn & Chốt nhả trọng lực",
    nameEn: "Pneumatic/Cable Hoist & Fail-Safe Gravity Clutch",
    role: "Nâng khung nguồn ⁶⁰Co lên buồng chiếu khi vận hành; tự động nhả rơi tự do xuống đáy bể nước trong < 1 giây nếu mất an toàn.",
    category: "control",
  },
  {
    id: "interlock-door",
    nameVi: "Cửa chắn liên động an toàn (Safety Interlock)",
    nameEn: "Hardwired Radiation Safety Interlock Door",
    role: "Khóa liên động cơ-điện cứng: chỉ cho phép nâng nguồn khi cửa đóng kín; mở cửa lập tức ngắt chốt hạ nguồn xuống bể.",
    category: "control",
  },
  {
    id: "monorail-conveyor",
    nameVi: "Băng tải treo Monorail & Nhãn liều kế đổi màu",
    nameEn: "Overhead Monorail Tote Conveyor & Radiochromic Dosimeter",
    role: "Đưa thùng thanh long, hạt giống hoặc dụng cụ y tế lượn quanh nguồn; nhãn Radiochromic chuyển từ Vàng sang Đỏ khi đủ liều kGy.",
    category: "target",
  },
  {
    id: "gm-exit-portal",
    nameVi: "Cổng đo kiểm chứng phóng xạ dư Geiger-Müller",
    nameEn: "Exit Portal GM Contamination Monitor",
    role: "Xác nhận thực nghiệm sản phẩm sau chiếu xạ γ có hoạt độ phóng xạ cảm ứng bằng 0 Bq (an toàn tuyệt đối cho người tiêu dùng).",
    category: "detector",
  },
];

export const COBALT_IRRADIATOR_REGISTRY: ComponentRegistry = {
  components: COBALT_IRRADIATOR_COMPONENTS,
  getById(id: string) {
    return COBALT_IRRADIATOR_COMPONENTS.find((c) => c.id === id);
  },
  getByCategory(category: ApparatusComponent["category"]) {
    return COBALT_IRRADIATOR_COMPONENTS.filter((c) => c.category === category);
  },
};
