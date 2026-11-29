import type {
  ApparatusCameraSpec,
  ApparatusComponent,
  ComponentRegistry,
} from "../../core/types";

export type PwrCameraMode = "overview" | "cutaway" | "instrument";

export const PWR_CAMERA_PRESETS: readonly ApparatusCameraSpec<PwrCameraMode>[] = [
  {
    mode: "overview",
    label: "Toàn cảnh 3 vòng tuần hoàn",
    badge: "3 Vòng",
    description: "Toàn cảnh Nhà lò giam hãm (Vòng 1), Gian tua-bin – máy phát (Vòng 2) và Tháp giải nhiệt (Vòng 3)",
    position: [0.3, 5.2, 11.6],
    target: [0.1, 1.35, 0],
    fov: 42,
  },
  {
    mode: "cutaway",
    label: "Mặt cắt Thùng áp lực & Sinh hơi",
    badge: "Lõi lò",
    description: "Cận cảnh mặt cắt Thùng áp lực RPV, thanh điều khiển B₄C/Cd, Bình điều áp 15,5 MPa và ống chữ U",
    position: [-2.85, 2.55, 5.9],
    target: [-2.85, 1.45, 0],
    fov: 38,
    autoCutaway: true,
  },
  {
    mode: "instrument",
    label: "Cận cảnh Tua-bin & Bảng SCADA",
    badge: "SCADA",
    description: "Góc nhìn cụm Tua-bin đa tầng – Máy phát xoay chiều 3 pha và Bàn điều khiển kỹ sư SCADA",
    position: [2.75, 2.65, 6.2],
    target: [2.35, 1.15, 0.35],
    fov: 39,
  },
];

export const PWR_PLANT_COMPONENTS: readonly ApparatusComponent[] = [
  {
    id: "containment-dome",
    nameVi: "Nhà giam hãm bê tông dự ứng lực",
    nameEn: "Containment Building Dome",
    role: "Vỏ bê tông cốt thép dày > 1,2 m lót thép kín khí, cô lập hoàn toàn Vòng tuần hoàn 1 có phóng xạ với môi trường ngoài.",
    category: "structure",
  },
  {
    id: "rpv-core",
    nameVi: "Thùng áp lực lò & Bó nhiên liệu UO₂",
    nameEn: "Reactor Pressure Vessel & UO₂ Fuel Core",
    role: "Chứa các bó thanh nhiên liệu UO₂ làm giàu nhẹ (~3,5–5% ²³⁵U), nơi xảy ra phản ứng phân hạch dây chuyền tỏa nhiệt.",
    category: "source",
  },
  {
    id: "crdm-rods",
    nameVi: "Chùm thanh điều khiển B₄C / Cd & Cơ cấu CRDM",
    nameEn: "Control Rod Cluster & CRDM",
    role: "Hấp thụ mạnh neutron nhiệt để điều chỉnh hệ số nhân k_eff quanh 1,000; rơi khẩn cấp 100% trong < 2 giây khi bấm SCRAM.",
    category: "control",
  },
  {
    id: "pressurizer",
    nameVi: "Bình điều áp Vòng 1 (~15,5 MPa)",
    nameEn: "Primary Loop Pressurizer",
    role: "Duy trì áp suất ~15,5 MPa (nhiệt độ sôi ~345 °C) để nước Vòng 1 ở 290–325 °C luôn ở thể lỏng, không sôi trong vùng hoạt.",
    category: "control",
  },
  {
    id: "coolant-pump",
    nameVi: "Bơm tuần hoàn chính Vòng 1",
    nameEn: "Main Coolant Pump (MCP)",
    role: "Cưỡng bức dòng nước áp lực cao tuần hoàn qua tâm lò và tiếp tục tải nhiệt phân rã ngay cả sau khi dừng lò khẩn cấp.",
    category: "control",
  },
  {
    id: "steam-generator",
    nameVi: "Bình sinh hơi bó ống chữ U",
    nameEn: "U-Tube Steam Generator",
    role: "Truyền nhiệt qua vách kim loại hàng nghìn ống chữ U để đun sôi nước sạch Vòng 2 thành hơi áp suất cao mà không trộn lẫn phóng xạ.",
    category: "target",
  },
  {
    id: "steam-turbine",
    nameVi: "Tua-bin hơi nước đa tầng",
    nameEn: "Multi-Stage Steam Turbine",
    role: "Biến đổi nội năng dòng hơi áp suất cao (~6,8 MPa) thành cơ năng quay trục đồng bộ tốc độ 1500 vòng/phút.",
    category: "target",
  },
  {
    id: "ac-generator",
    nameVi: "Máy phát điện 3 pha & Máy biến áp nâng áp",
    nameEn: "3-Phase AC Generator & Step-Up Transformer",
    role: "Chuyển cơ năng trục tua-bin thành điện năng xoay chiều 3 pha (~1000 MWₑ) và nâng áp đưa lên lưới truyền tải quốc gia.",
    category: "measurement",
  },
  {
    id: "condenser-cooling",
    nameVi: "Bình ngưng tụ & Tháp giải nhiệt Vòng 3",
    nameEn: "Surface Condenser & Cooling Tower (Loop 3)",
    role: "Ngưng tụ hơi kiệt sau tua-bin thành nước cấp tuần hoàn lại Bình sinh hơi; giải nhiệt thừa ra tháp làm mát hoặc nước biển.",
    category: "structure",
  },
  {
    id: "scada-console",
    nameVi: "Bàn vận hành kỹ sư SCADA & Nút SCRAM",
    nameEn: "Reactor SCADA Control Console",
    role: "Giám sát thông lượng neutron, k_eff, áp suất, nhiệt độ 3 vòng và điều khiển thanh hấp thụ hoặc dừng lò khẩn cấp SCRAM.",
    category: "measurement",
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
