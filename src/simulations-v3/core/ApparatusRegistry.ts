import type { CanonicalActivityKey, NuclearPhysicsLessonCode } from "@/lib/curriculum";

export interface ApparatusStationEntry {
  readonly stationId: string;
  readonly lessonCode: NuclearPhysicsLessonCode;
  readonly sectionIds: readonly string[];
  readonly activityKeys: readonly CanonicalActivityKey[];
  readonly titleVi: string;
  readonly apparatusPath: string;
  readonly enginePath: string;
}

export const V3_APPARATUS_STATION_CATALOG: readonly ApparatusStationEntry[] = [
  {
    stationId: "rutherford",
    lessonCode: "B21",
    sectionIds: ["b21-pre-setup", "b21-rutherford-v3"],
    activityKeys: ["rutherford_alpha_scattering"],
    titleVi: "Hệ Tán xạ Hạt Alpha Chân không Rutherford–Geiger–Marsden V3",
    apparatusPath: "src/simulations-v3/apparatus/rutherford/RutherfordApparatusV3.tsx",
    enginePath: "src/simulations-v3/physics/rutherford-engine.ts",
  },
  {
    stationId: "atomic-models",
    lessonCode: "B21",
    sectionIds: ["b21-atomic-models"],
    activityKeys: [],
    titleVi: "Bàn Đối chứng Hai Buồng Bắn phá Thomson – Rutherford & Đám mây 1s 3D",
    apparatusPath: "src/simulations-v3/apparatus/atomic-models/AtomicModelsApparatusV3.tsx",
    enginePath: "src/simulations-v3/physics/atomic-models-engine.ts",
  },
  {
    stationId: "mass-spectrometer",
    lessonCode: "B21",
    sectionIds: ["b21-structure-size", "b21-symbol-isotopes"],
    activityKeys: ["nuclear_structure_builder", "isotope_and_nuclear_size"],
    titleVi: "Khối Phổ Kế Bainbridge – Aston 3D (Bộ lọc Wien & Phổ Đồng vị IUPAC)",
    apparatusPath: "src/simulations-v3/apparatus/mass-spectrometer/MassSpectrometerApparatusV3.tsx",
    enginePath: "src/simulations-v3/physics/mass-spectrometer-engine.ts",
  },
  {
    stationId: "blackett",
    lessonCode: "B22",
    sectionIds: ["b22-blackett-track", "b22-conservation"],
    activityKeys: ["nuclear_reaction_balancer"],
    titleVi: "Buồng Sương Giãn nở Đoạn nhiệt Wilson – Blackett 1925 3D",
    apparatusPath: "src/simulations-v3/apparatus/blackett/BlackettApparatusV3.tsx",
    enginePath: "src/simulations-v3/physics/blackett-engine.ts",
  },
  {
    stationId: "penning-gamma-spectrometer",
    lessonCode: "B22",
    sectionIds: ["b22-binding-energy"],
    activityKeys: ["binding_energy_lab"],
    titleVi: "Khối Phổ Kế Bẫy Penning Siêu dẫn & Phổ Kế Gamma Bắt Neutron ¹H(n,γ)²H",
    apparatusPath: "src/simulations-v3/apparatus/penning-gamma-spectrometer/PenningGammaApparatusV3.tsx",
    enginePath: "src/simulations-v3/physics/penning-gamma-engine.ts",
  },
  {
    stationId: "fission-chamber",
    lessonCode: "B22",
    sectionIds: ["b22-fission"],
    activityKeys: ["nuclear_fission"],
    titleVi: "Buồng Ion hóa Phân hạch Hahn – Frisch (Sáp Paraffin) & Bó Nhiên liệu Dây chuyền",
    apparatusPath: "src/simulations-v3/apparatus/fission-chamber/FissionChamberApparatusV3.tsx",
    enginePath: "src/simulations-v3/physics/fission-chamber-engine.ts",
  },
  {
    stationId: "tokamak",
    lessonCode: "B22",
    sectionIds: ["b22-fusion"],
    activityKeys: ["nuclear_fusion"],
    titleVi: "Buồng Giam giữ Từ trường Hình xuyến Tokamak 3D (JET / ITER)",
    apparatusPath: "src/simulations-v3/apparatus/tokamak/TokamakApparatusV3.tsx",
    enginePath: "src/simulations-v3/physics/tokamak-engine.ts",
  },
  {
    stationId: "geiger",
    lessonCode: "B23",
    sectionIds: ["b23-cloud-geiger"],
    activityKeys: ["geiger_random_decay"],
    titleVi: "Bộ Đếm Xung Phóng xạ Geiger – Müller 3D (Bảng 23.1 SGK)",
    apparatusPath: "src/simulations-v3/apparatus/geiger/GeigerApparatusV3.tsx",
    enginePath: "src/simulations-v3/physics/geiger-engine.ts",
  },
  {
    stationId: "radiation-field",
    lessonCode: "B23",
    sectionIds: ["b23-radiation-types"],
    activityKeys: ["radiation_properties"],
    titleVi: "Hệ Chuẩn trực Chì & Vùng Trường Điện – Từ Tách Chùm Tia α, β⁻, β⁺, γ 3D",
    apparatusPath: "src/simulations-v3/apparatus/radiation-field/RadiationFieldApparatusV3.tsx",
    enginePath: "src/simulations-v3/physics/radiation-field-engine.ts",
  },
  {
    stationId: "half-life",
    lessonCode: "B23",
    sectionIds: ["b23-half-life"],
    activityKeys: ["radioactive_decay_half_life"],
    titleVi: "Tháp Chì Mẫu Tinh thể Phóng xạ 3D Đồng bộ Scaler N(t) & H(t)",
    apparatusPath: "src/simulations-v3/apparatus/half-life/HalfLifeApparatusV3.tsx",
    enginePath: "src/simulations-v3/physics/half-life-engine.ts",
  },
  {
    stationId: "shielding-bench",
    lessonCode: "B23",
    sectionIds: ["b23-safety"],
    activityKeys: ["radiation_safety"],
    titleVi: "Bàn Quang – Hạt nhân Khảo sát Che chắn & Khoảng cách An toàn Bức xạ 3D",
    apparatusPath: "src/simulations-v3/apparatus/shielding-bench/ShieldingBenchApparatusV3.tsx",
    enginePath: "src/simulations-v3/physics/shielding-bench-engine.ts",
  },
  {
    stationId: "ams-carbon14",
    lessonCode: "B23",
    sectionIds: ["b23-carbon14"],
    activityKeys: ["carbon14_dating"],
    titleVi: "Hệ Khối Phổ Kế Gia tốc Tandem AMS Định tuổi ¹⁴C Khảo cổ 3D",
    apparatusPath: "src/simulations-v3/apparatus/ams-carbon14/AmsCarbon14ApparatusV3.tsx",
    enginePath: "src/simulations-v3/physics/ams-carbon14-engine.ts",
  },
  {
    stationId: "pwr-plant",
    lessonCode: "B24",
    sectionIds: ["b24-energy-chain", "b24-reactor-control"],
    activityKeys: ["nuclear_power_energy_flow", "reactor_control_concept"],
    titleVi: "Tổ hợp Nhà máy Điện Hạt nhân Lò Nước Áp lực PWR 3D Cắt bổ & Bảng SCADA",
    apparatusPath: "src/simulations-v3/apparatus/pwr-plant/PwrPlantApparatusV3.tsx",
    enginePath: "src/simulations-v3/physics/pwr-plant-engine.ts",
  },
  {
    stationId: "pet-spect-scanner",
    lessonCode: "B24",
    sectionIds: ["b24-medicine"],
    activityKeys: ["nuclear_medicine"],
    titleVi: "Hệ thống Chụp Cắt lớp Y học Hạt nhân PET-CT & Gamma Camera SPECT 3D",
    apparatusPath: "src/simulations-v3/apparatus/pet-spect-scanner/PetSpectApparatusV3.tsx",
    enginePath: "src/simulations-v3/physics/pet-spect-engine.ts",
  },
  {
    stationId: "cobalt-irradiator",
    lessonCode: "B24",
    sectionIds: ["b24-bio-food"],
    activityKeys: ["radiation_applications"],
    titleVi: "Buồng Chiếu xạ Công nghiệp ⁶⁰Co Bể Cherenkov & Khóa Liên động 3D",
    apparatusPath: "src/simulations-v3/apparatus/cobalt-irradiator/CobaltIrradiatorApparatusV3.tsx",
    enginePath: "src/simulations-v3/physics/cobalt-irradiator-engine.ts",
  },
  {
    stationId: "electroscope-ionization",
    lessonCode: "B25",
    sectionIds: ["b25-electroscope"],
    activityKeys: [],
    titleVi: "Thí nghiệm Tĩnh điện kế Lá vàng Khảo sát Ion hóa Không khí 3D",
    apparatusPath: "src/simulations-v3/apparatus/electroscope-ionization/ElectroscopeApparatusV3.tsx",
    enginePath: "src/simulations-v3/physics/electroscope-engine.ts",
  },
  {
    stationId: "ba137m-scaler-logger",
    lessonCode: "B25",
    sectionIds: ["b25-table-25-1"],
    activityKeys: ["nuclear_physics_practice_lab"],
    titleVi: "Trạm Bộ sinh Đồng vị ¹³⁷ᵐBa, Tháp Chì GM & Scaler-Timer Bảng 25.1 3D",
    apparatusPath: "src/simulations-v3/apparatus/ba137m-scaler-logger/Ba137mScalerApparatusV3.tsx",
    enginePath: "src/simulations-v3/physics/ba137m-scaler-engine.ts",
  },
  {
    stationId: "mca-spectrum-station",
    lessonCode: "B25",
    sectionIds: ["b25-equations-energy"],
    activityKeys: [],
    titleVi: "Trạm Phân tích Phổ Năng lượng Đa kênh MCA & Động học Giật lùi 3D",
    apparatusPath: "src/simulations-v3/apparatus/mca-spectrum-station/McaSpectrumApparatusV3.tsx",
    enginePath: "src/simulations-v3/physics/mca-spectrum-engine.ts",
  },
] as const;

export function getStationByActivityKey(key: CanonicalActivityKey): ApparatusStationEntry | undefined {
  return V3_APPARATUS_STATION_CATALOG.find((s) => s.activityKeys.includes(key));
}
