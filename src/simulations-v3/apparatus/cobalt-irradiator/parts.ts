import type {
  ApparatusCameraSpec,
  ApparatusComponent,
  ComponentRegistry,
} from "../../core/types";

export type CobaltCameraMode = "overview" | "cutaway" | "exploded" | "instrument";

export const COBALT_CAMERA_PRESETS: readonly ApparatusCameraSpec<CobaltCameraMode>[] = [
  {
    mode: "overview",
    label: "Mặt cắt nhà chiếu xạ mê cung bê tông",
    badge: "Mê cung",
    description:
      "Toàn cảnh mặt cắt buồng bê tông sinh học dày 1,8 m, bể sâu 6 m dưới sàn, băng tải treo khép kín và cổng đo GM",
    position: [0.15, 3.85, 10.2],
    target: [0, 0.35, 0],
    fov: 42,
    autoExploded: false,
  },
  {
    mode: "cutaway",
    label: "Cận cảnh bể nước Cherenkov & nguồn ⁶⁰Co",
    badge: "Cherenkov",
    description:
      "Góc nhìn cận cảnh bể nước khử ion sâu 6 m phát sáng xanh Cherenkov, khung bút chì ⁶⁰Co vỏ kép và ròng rọc tời cáp",
    position: [-0.15, 0.85, 5.2],
    target: [0, -0.35, 0],
    fov: 38,
    autoCutaway: true,
    autoExploded: false,
  },
  {
    mode: "exploded",
    label: "Tách rời mê cung, bể nguồn & băng tải",
    badge: "Exploded",
    description:
      "Tách rời tường mê cung bê tông 1,8 m, bể nước Cherenkov, khung nguồn ⁶⁰Co, cụm ròng rọc tời cáp và ray băng tải treo",
    position: [0.45, 4.95, 11.8],
    target: [0, 0.65, 0],
    fov: 42,
    autoCutaway: true,
    autoExploded: true,
  },
  {
    mode: "instrument",
    label: "Cổng ra GM & Camera Liều kế kGy",
    badge: "0 Bq dư",
    description:
      "Cận cảnh kiện thanh long / bộ y tế đổi màu nhãn liều kế Radiochromic đi qua cổng kiểm chứng Geiger-Müller 0 Bq dư",
    position: [3.85, 1.85, 4.75],
    target: [2.85, 0.95, 0.15],
    fov: 39,
    autoExploded: false,
  },
];

export const COBALT_IRRADIATOR_COMPONENTS: readonly ApparatusComponent[] = [
  {
    id: "concrete-labyrinth",
    nameVi: "Tường bê tông sinh học 1,8 m & Hành lang mê cung chữ Z",
    nameEn: "1.8 m Biological Concrete Shield & Zig-Zag Radiation Maze",
    role: "Tường bê tông nặng dày 1,8 m kết hợp vách ngoặt chữ Z bắt buộc tia γ phản xạ – tán xạ nhiều lần và suy giảm hết trước khi tới cửa.",
    category: "structure",
    pinCode: "MAZ",
    pinLabel: "Mê cung bê tông 1,8m",
    pinAccent: "#94a3b8",
    anchor3D: [-2.25, 1.85, -0.35],
    explodedOffset: [0, 1.45, -1.05],
    inspectCameraOffset: [2.4, 1.5, 3.8],
    materialVi:
      "Bê tông cốt thép tỷ trọng cao (ρ ≈ 2,35–3,2 g/cm³ pha quặng barit/magnetit) dày 1,8 m — tương đương ~30 lớp suy giảm một nửa (HVL) đối với tia γ 1,33 MeV.",
    whatIfRemovedVi:
      "Nếu dùng tường gạch thường hoặc hành lang thẳng không gấp khúc, chùm tia γ cường độ hàng trăm kCi truyền thẳng ra ngoài gây liều chiếu tử vong.",
  },
  {
    id: "deionized-pool",
    nameVi: "Bể nước khử ion sâu 6 m lót thép không gỉ (Cherenkov)",
    nameEn: "6 m Stainless-Lined Deionized Water Pool",
    role: "Cột nước siêu tinh khiết sâu ~6 m che chắn tuyệt đối tia γ khi hạ nguồn (< 0,2 µSv/h trên mặt bể) và phát quầng sáng xanh Cherenkov.",
    category: "structure",
    pinCode: "H2O",
    pinLabel: "Bể nước 6m Cherenkov",
    pinAccent: "#38bdf8",
    anchor3D: [0, -1.25, 0],
    explodedOffset: [0, -0.95, 0],
    inspectCameraOffset: [1.8, 1.1, 2.9],
    materialVi:
      "Bể ngầm sâu 6 m lót tấm thép không gỉ SUS304L hàn kín hai lớp chống thấm, chứa nước khử khoáng liên tục lọc nhựa trao đổi ion (độ dẫn < 1 µS/cm).",
    whatIfRemovedVi:
      "Không thể vào buồng bảo trì băng tải vì nguồn đồng vị ⁶⁰Co phân rã tự phát liên tục không thể 'tắt điện' như đèn phát tia X.",
  },
  {
    id: "co60-source-rack",
    nameVi: "Khung nguồn bút chì ⁶⁰Co vỏ thép không gỉ kép",
    nameEn: "Double-Encapsulated ⁶⁰Co Pencil Source Rack",
    role: "Phát đồng thời 2 photon γ 1,17 MeV và 1,33 MeV đâm xuyên qua thùng hàng để diệt vi sinh vật mà không làm sản phẩm nhiễm phóng xạ.",
    category: "source",
    pinCode: "Co60",
    pinLabel: "Khung bút chì ⁶⁰Co",
    pinAccent: "#22d3ee",
    anchor3D: [0, -0.2, 0],
    explodedOffset: [0, 0.75, 0.65],
    inspectCameraOffset: [1.5, 0.9, 2.5],
    materialVi:
      "Các viên Cobalt-60 kim loại mạ niken đóng kín trong 2 lớp vỏ ống thép không gỉ SUS316L hàn TIG chịu ăn mòn, lắp trên khung phẳng dẫn hướng.",
    whatIfRemovedVi:
      "Không có trường bức xạ photon γ năng lượng cao để bẻ gãy ADN vi khuẩn, bào tử hay ức chế tế bào mầm nông sản.",
  },
  {
    id: "cable-hoist",
    nameVi: "Tời cáp & Cụm ròng rọc nâng nguồn nhả trọng lực",
    nameEn: "Overhead Cable Hoist, Pulley Sheaves & Gravity Clutch",
    role: "Dẫn cáp thép qua ròng rọc nâng khung ⁶⁰Co lên vị trí chiếu; nhả ly hợp điện từ cho nguồn rơi tự do xuống đáy bể trong < 1 s khi mất điện/mở cửa.",
    category: "control",
    pinCode: "HST",
    pinLabel: "Tời cáp & Ròng rọc",
    pinAccent: "#f59e0b",
    anchor3D: [0, 3.28, 0],
    explodedOffset: [0, 1.35, 0],
    inspectCameraOffset: [1.7, 0.95, 2.6],
    materialVi:
      "Tang tời khí nén/điện kết hợp cặp ròng rọc thép rèn rãnh chữ V, cáp lụa inox SUS316 chống mỏi và van điện từ thường mở an toàn thụ động (fail-safe).",
    whatIfRemovedVi:
      "Không thể điều khiển từ xa việc đưa nguồn từ đáy bể 6 m lên buồng chiếu hoặc thu hồi nguồn khẩn cấp khi xảy ra sự cố kẹt băng tải.",
  },
  {
    id: "interlock-door",
    nameVi: "Cửa chắn liên động an toàn cứng (Safety Interlock)",
    nameEn: "Hardwired Radiation Safety Interlock Door",
    role: "Khóa liên động cơ – điện đa cấp: ngăn tuyệt đối lệnh nâng nguồn khi cửa chưa đóng và tự động cắt chốt hạ nguồn tức thì nếu cửa hé mở.",
    category: "control",
    pinCode: "ILK",
    pinLabel: "Cửa khóa Interlock",
    pinAccent: "#facc15",
    anchor3D: [-3.85, 1.15, 1.15],
    explodedOffset: [-1.15, 0.25, 0.65],
    inspectCameraOffset: [1.7, 1.0, 2.4],
    materialVi:
      "Cửa thép bọc chì nối công tắc hành trình cơ khí kép, cảm biến từ và khóa chìa trao tay gắn liền trên bảng điều khiển trung tâm.",
    whatIfRemovedVi:
      "Nguy cơ con người đi nhầm vào hành lang mê cung đúng lúc khung nguồn ⁶⁰Co đang ở trên cao — tai nạn bức xạ nghiêm trọng nhất trong công nghiệp.",
  },
  {
    id: "monorail-conveyor",
    nameVi: "Băng tải treo khép kín & Kiện hàng gắn nhãn liều kế kGy",
    nameEn: "Closed-Loop Overhead Monorail & Dosimeter Cartons",
    role: "Đưa thùng thanh long xuất khẩu / bộ dụng cụ phẫu thuật lượn hai mặt quanh khung ⁶⁰Co; nhãn Radiochromic chuyển Vàng → Cam → Đỏ theo liều kGy.",
    category: "target",
    pinCode: "CVY",
    pinLabel: "Băng tải & Nhãn kGy",
    pinAccent: "#fb923c",
    anchor3D: [0.85, 1.45, 0.62],
    explodedOffset: [0, 0.92, 0.55],
    inspectCameraOffset: [1.8, 1.0, 2.6],
    materialVi:
      "Ray thép chữ I khép kín vòng qua mê cung, móc treo xoay hai mặt đồng đều liều và màng liều kế полиme Radiochromic PMMA đổi màu định lượng.",
    whatIfRemovedVi:
      "Kiện hàng không đi qua vùng trường γ đồng đều hai phía (chỗ quá liều làm hỏng chất lượng quả, chỗ thiếu liều còn sót vi khuẩn sống).",
  },
  {
    id: "gm-exit-portal",
    nameVi: "Cổng kiểm chứng phóng xạ dư Geiger-Müller & Cáp BNC",
    nameEn: "Exit GM Portal Monitor & Coaxial Readout",
    role: "Đo kiểm tra từng kiện hàng ra khỏi mê cung, chứng minh thực nghiệm hoạt độ phóng xạ cảm ứng bằng 0 Bq (chỉ có phông tự nhiên ~2 cps).",
    category: "detector",
    pinCode: "GM0",
    pinLabel: "Cổng GM (0 Bq dư)",
    pinAccent: "#4ade80",
    anchor3D: [3.75, 1.35, 0.95],
    explodedOffset: [1.15, 0.2, 0.55],
    inspectCameraOffset: [1.7, 1.0, 2.4],
    materialVi:
      "Hai cột đầu dò ống đếm khí Geiger-Müller diện tích lớn nối cáp đồng trục cao áp BNC tới bộ đếm xung hiển thị suất liều và cảnh báo ngưỡng.",
    whatIfRemovedVi:
      "Thiếu chốt kiểm tra độc lập cuối dây chuyền để phát hiện rò rỉ bẩn phóng xạ bề mặt hiếm gặp và xác nhận chứng chỉ an toàn 0 Bq dư.",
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
