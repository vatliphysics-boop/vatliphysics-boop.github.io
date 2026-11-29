import type {
  ApparatusCameraSpec,
  ApparatusComponent,
  ComponentRegistry,
} from "../../core/types";

export type PwrCameraMode = "overview" | "cutaway" | "exploded" | "instrument";

export const PWR_CAMERA_PRESETS: readonly ApparatusCameraSpec<PwrCameraMode>[] = [
  {
    mode: "overview",
    label: "Toàn cảnh 3 vòng tuần hoàn",
    badge: "3 Vòng",
    description:
      "Toàn cảnh Nhà lò giam hãm (Vòng 1), Gian tua-bin – máy phát (Vòng 2) và Tháp giải nhiệt (Vòng 3)",
    position: [0.35, 5.25, 11.8],
    target: [0.15, 1.4, 0],
    fov: 42,
    autoExploded: false,
  },
  {
    mode: "cutaway",
    label: "Mặt cắt Thùng áp lực & Sinh hơi",
    badge: "Lõi lò",
    description:
      "Cận cảnh mặt cắt 120° nhà lò, Thùng áp lực RPV phát sáng Cherenkov, thanh điều khiển CRDM, Bình điều áp 155 bar và bó ống chữ U",
    position: [-2.85, 2.65, 6.1],
    target: [-2.85, 1.5, 0],
    fov: 38,
    autoCutaway: true,
    autoExploded: false,
  },
  {
    mode: "exploded",
    label: "Tách rời cụm lò & tua-bin",
    badge: "Exploded",
    description:
      "Tách rời vòm bê tông dự ứng lực, cụm truyền động CRDM, vỏ bình sinh hơi và nắp vỏ tua-bin hơi đa tầng",
    position: [0.45, 6.35, 13.4],
    target: [0.1, 2.05, 0],
    fov: 42,
    autoCutaway: true,
    autoExploded: true,
  },
  {
    mode: "instrument",
    label: "Phòng điều khiển SCADA & Tua-bin",
    badge: "SCADA",
    description:
      "Góc nhìn cụm Tua-bin đa tầng – Máy phát xoay chiều 3 pha và Màn hình SCADA điều vận lò PWR",
    position: [2.75, 2.65, 6.2],
    target: [2.35, 1.15, 0.35],
    fov: 39,
    autoExploded: false,
  },
];

export const PWR_PLANT_COMPONENTS: readonly ApparatusComponent[] = [
  {
    id: "containment-dome",
    nameVi: "Nhà giam hãm bê tông dự ứng lực",
    nameEn: "Prestressed Concrete Containment Dome",
    role: "Vỏ bê tông dự ứng lực dày > 1,2 m lót thép kín khí, cô lập tuyệt đối Vòng tuần hoàn 1 có phóng xạ với môi trường ngoài.",
    category: "structure",
    pinCode: "DOM",
    pinLabel: "Vòm giam hãm V1",
    pinAccent: "#94a3b8",
    anchor3D: [-2.95, 4.35, 0],
    explodedOffset: [-0.35, 2.25, -0.95],
    inspectCameraOffset: [2.6, 1.8, 4.2],
    materialVi:
      "Bê tông nặng dự ứng lực dày 1,2–1,4 m căng cáp thép cường độ cao, mặt trong lót thép cacbon kín khí dày 6 mm chịu áp suất sự cố.",
    whatIfRemovedVi:
      "Mất rào cản bảo vệ thứ ba: nếu rò rỉ đường ống Vòng 1, hơi nước và sản phẩm phân hạch phóng xạ sẽ phát tán trực tiếp ra khí quyển.",
  },
  {
    id: "rpv-core",
    nameVi: "Thùng áp lực lò & Bó nhiên liệu UO₂",
    nameEn: "Reactor Pressure Vessel & Cherenkov UO₂ Core",
    role: "Chứa các bó thanh nhiên liệu UO₂ làm giàu nhẹ (~3,5–5% ²³⁵U) phát ánh sáng xanh Cherenkov, nơi xảy ra phân hạch dây chuyền tỏa nhiệt.",
    category: "source",
    pinCode: "RPV",
    pinLabel: "Lõi UO₂ & Thùng RPV",
    pinAccent: "#38bdf8",
    anchor3D: [-4.0, 1.45, 0],
    explodedOffset: [-0.55, -0.18, 0],
    inspectCameraOffset: [1.9, 1.1, 2.9],
    materialVi:
      "Thân thép hợp kim rèn SA-508 dày 220 mm mạ thép không gỉ SUS304L, mặt bích nắp 54 bu-lông chịu 155 bar; viên gốm UO₂ bọc ống Zircaloy-4.",
    whatIfRemovedVi:
      "Không còn vùng hoạt nhiên liệu phân hạch cũng như bình chịu áp lực 155 bar; toàn bộ chuỗi chuyển hóa năng lượng hạt nhân không thể khởi phát.",
  },
  {
    id: "crdm-rods",
    nameVi: "Chùm thanh điều khiển B₄C / Cd & Cơ cấu CRDM",
    nameEn: "Control Rod Cluster & CRDM Drive",
    role: "Hấp thụ mạnh neutron nhiệt để giữ hệ số nhân k_eff = 1,000; nhả chốt từ rơi khẩn cấp 100% trong < 2 giây khi kích hoạt SCRAM.",
    category: "control",
    pinCode: "CRD",
    pinLabel: "Thanh điều khiển CRDM",
    pinAccent: "#22d3ee",
    anchor3D: [-4.0, 3.25, 0],
    explodedOffset: [-0.55, 1.65, 0],
    inspectCameraOffset: [1.8, 1.0, 2.8],
    materialVi:
      "Ống hấp thụ neutron bằng gốm Boron Carbide (B₄C) và hợp kim Ag-In-Cd bọc thép không gỉ, dẫn động bằng cuộn dây chốt từ CRDM trên nắp lò.",
    whatIfRemovedVi:
      "Mất khả năng khống chế độ phản ứng: khi k_eff > 1 công suất neutron tăng theo hàm mũ không thể hãm hoặc dập lò khẩn cấp (SCRAM).",
  },
  {
    id: "pressurizer",
    nameVi: "Bình điều áp Vòng 1 (155 bar / 15,5 MPa)",
    nameEn: "Primary Loop Pressurizer (Heaters & Spray)",
    role: "Dùng cụm điện trở đun và vòi phun sương giữ áp suất ~155 bar (T_sôi ≈ 345 °C) để nước Vòng 1 ở 290–325 °C luôn ở thể lỏng dưới sôi.",
    category: "control",
    pinCode: "PZR",
    pinLabel: "Bình điều áp 155 bar",
    pinAccent: "#f59e0b",
    anchor3D: [-2.95, 2.15, -0.95],
    explodedOffset: [-0.35, 1.05, -0.95],
    inspectCameraOffset: [1.7, 1.0, 2.5],
    materialVi:
      "Bình thép hợp kim chịu áp cao tích hợp giàn thanh nhiệt điện trở ngâm ở đáy và vòi phun nước nhánh lạnh ở đỉnh đệm hơi bão hòa.",
    whatIfRemovedVi:
      "Áp suất Vòng 1 tụt xuống làm nước 320 °C sôi bùng thành bọt hơi ngay trong tâm lò, gây khủng hoảng truyền nhiệt và quá nhiệt vỏ thanh nhiên liệu.",
  },
  {
    id: "coolant-pump",
    nameVi: "Bơm tuần hoàn chính Vòng 1 (MCP)",
    nameEn: "Main Reactor Coolant Pump",
    role: "Cưỡng bức dòng nước áp lực 155 bar tuần hoàn qua tâm lò và tiếp tục tải nhiệt phân rã (~6,5% Q_th) ngay cả sau khi SCRAM.",
    category: "control",
    pinCode: "MCP",
    pinLabel: "Bơm tuần hoàn V1",
    pinAccent: "#0ea5e9",
    anchor3D: [-2.85, 1.15, 0.92],
    explodedOffset: [-0.25, -0.22, 0.95],
    inspectCameraOffset: [1.6, 1.0, 2.4],
    materialVi:
      "Bơm ly tâm trục đứng làm kín cơ khí đa cấp kèm bánh đà quán tính lớn, vỏ thép đúc austenit chịu áp 15,5 MPa và nhiệt độ 290 °C.",
    whatIfRemovedVi:
      "Dòng tải nhiệt qua vùng hoạt ngừng trệ; ngay cả khi đã hạ thanh điều khiển, nhiệt phân rã β⁻/γ của sản phẩm phân hạch vẫn làm nóng chảy tâm lò.",
  },
  {
    id: "steam-generator",
    nameVi: "Bình sinh hơi bó ống chữ U (Cách ly V1–V2)",
    nameEn: "Cutaway U-Tube Steam Generator",
    role: "Truyền nhiệt qua hàng nghìn ống chữ U để đun sôi nước sạch Vòng 2 thành hơi bão hòa (~68 bar) quay tua-bin mà không lọt phóng xạ.",
    category: "target",
    pinCode: "SG",
    pinLabel: "Bình sinh hơi chữ U",
    pinAccent: "#fb923c",
    anchor3D: [-1.68, 2.05, 0],
    explodedOffset: [0.05, 1.25, -0.55],
    inspectCameraOffset: [2.0, 1.2, 3.0],
    materialVi:
      "Hơn 4 000 ống trao đổi nhiệt hợp kim niken Inconel-690 uốn chữ U ngược hàn kín trên mặt sàng dày 550 mm, đỉnh bình lắp bộ tách ẩm cánh xếp.",
    whatIfRemovedVi:
      "Không thể truyền nhiệt sang Vòng 2 một cách cách ly: hoặc mất nguồn hơi quay tua-bin, hoặc đưa trực tiếp hơi nhiễm phóng xạ sang gian máy.",
  },
  {
    id: "steam-turbine",
    nameVi: "Tua-bin hơi nước đa tầng cao – hạ áp",
    nameEn: "Multi-Stage HP/LP Steam Turbine",
    role: "Biến đổi nội năng dòng hơi bão hòa áp suất ~68 bar thành cơ năng quay trục đồng bộ tốc độ 1 500 vòng/phút.",
    category: "target",
    pinCode: "TRB",
    pinLabel: "Tua-bin hơi đa tầng",
    pinAccent: "#facc15",
    anchor3D: [1.15, 1.65, 0],
    explodedOffset: [0.35, 0.85, 0.45],
    inspectCameraOffset: [2.1, 1.2, 3.1],
    materialVi:
      "Rô-to và đĩa cánh tuabin rèn nguyên khối từ thép hợp kim Cr-Mo-V chịu lực ly tâm lớn, đặt trong vỏ thép hai nửa ghép bích kín hơi.",
    whatIfRemovedVi:
      "Nhiệt năng của hơi nước Vòng 2 không thể biến đổi thành cơ năng quay trục; chuỗi chuyển hóa Nhiệt năng → Cơ năng → Điện năng bị đứt gãy.",
  },
  {
    id: "ac-generator",
    nameVi: "Máy phát điện 3 pha & Máy biến áp nâng áp",
    nameEn: "3-Phase Synchronous Generator & Step-Up Transformer",
    role: "Chuyển cơ năng trục tua-bin thành điện năng xoay chiều 3 pha (~1 000 MWₑ, 50 Hz) và nâng áp đưa lên lưới điện quốc gia.",
    category: "measurement",
    pinCode: "GEN",
    pinLabel: "Máy phát 3~ & Biến áp",
    pinAccent: "#4ade80",
    anchor3D: [2.95, 1.45, 0.2],
    explodedOffset: [0.95, 0.45, 0.35],
    inspectCameraOffset: [2.2, 1.3, 3.2],
    materialVi:
      "Stator cuộn dây đồng làm mát bằng nước khử ion/khí H₂, rotor từ trường 4 cực (1 500 vòng/phút → 50 Hz) nối thanh cái bọc kín tới máy biến áp dầu.",
    whatIfRemovedVi:
      "Cơ năng trên trục tua-bin không có tải điện từ hãm lại sẽ gây vượt tốc nguy hiểm và không tạo ra công suất điện MWₑ cấp lên lưới.",
  },
  {
    id: "condenser-cooling",
    nameVi: "Bình ngưng tụ & Tháp giải nhiệt Vòng 3",
    nameEn: "Surface Condenser & Hyperbolic Cooling Tower",
    role: "Ngưng tụ hơi kiệt sau tua-bin thành nước cấp khép kín chu trình nhiệt động Rankine; thải nhiệt thừa qua tháp làm mát tự nhiên.",
    category: "structure",
    pinCode: "CT3",
    pinLabel: "Bình ngưng & Tháp V3",
    pinAccent: "#2dd4bf",
    anchor3D: [4.85, 1.95, -0.75],
    explodedOffset: [1.15, 0.25, -0.65],
    inspectCameraOffset: [2.4, 1.5, 3.6],
    materialVi:
      "Bình ngưng ống titan chịu ăn mòn đặt dưới tầng hạ áp tua-bin kết nối đường ống tuần hoàn Vòng 3 tới tháp bê tông dạng hyperbol đối lưu tự nhiên.",
    whatIfRemovedVi:
      "Áp suất sau tua-bin tăng vọt làm mất độ chênh entanpi giãn nở hơi (theo nguyên lí II nhiệt động lực học không thể vận hành chu trình mà thiếu nguồn lạnh).",
  },
  {
    id: "scada-console",
    nameVi: "Bàn vận hành kỹ sư SCADA & Nút SCRAM",
    nameEn: "SCADA Reactor Control Console",
    role: "Giám sát trực tuyến k_eff, T_nóng/T_lạnh, áp suất 155 bar, công suất MW_th → MWₑ và kích hoạt bảo vệ dừng lò khẩn cấp SCRAM.",
    category: "measurement",
    pinCode: "SCD",
    pinLabel: "Bàn điều vận SCADA",
    pinAccent: "#34d399",
    anchor3D: [2.35, 0.95, 1.72],
    explodedOffset: [0.45, 0.15, 0.95],
    inspectCameraOffset: [1.5, 1.1, 2.2],
    materialVi:
      "Hệ thống đo lường – bảo vệ lò đa kênh độc lập nối cáp đồng trục chống nhiễu tới buồng ion hóa đo thông lượng neutron, cảm biến áp suất và rơ-le SCRAM.",
    whatIfRemovedVi:
      "Kỹ sư mất hoàn toàn thông tin trạng thái tới hạn k_eff, biên độ dưới sôi của Vòng 1 và khả năng điều phối phụ tải hay ngắt lò chủ động.",
  },
];

export const PWR_PLANT_REGISTRY: ComponentRegistry = {
  components: PWR_PLANT_COMPONENTS,
  getById(id: string) {
    return PWR_PLANT_COMPONENTS.find((c) => c.id === id);
  },
  getByCategory(category: ApparatusComponent["category"]) {
    return PWR_PLANT_COMPONENTS.filter((c) => c.category === category);
  },
};
