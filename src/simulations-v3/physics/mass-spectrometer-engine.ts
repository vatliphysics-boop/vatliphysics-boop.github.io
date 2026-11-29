/**
 * Bainbridge–Aston Mass Spectrometer & Nuclear Structure/Size Engine (Bài 21 — Vật lí 12)
 * Pure TypeScript, deterministic with createSeededRng — zero React or Three.js dependencies.
 *
 * Physics modeled:
 * 1) Ion Source & Accelerating Slit S₁: q · U_acc ≈ ½ m v₀²  (U_acc ∈ [1.0, 5.0] kV)
 * 2) Wien Velocity Filter (E ⊥ B₀): Lorentz force F = q(E + v × B₀) = 0  ⇒  v = E / B₀
 *    Only ions with speed v = E / B₀ pass straight through collimator slit S₂; slower/faster ions deflect into S₂ jaws.
 * 3) Uniform Analyzing Magnetic Sector B (0.05 – 1.20 T): q v B = m v² / R  ⇒  R = (m · v) / (q · B) ∝ A
 *    Ions strike the Faraday cup collector plane at distance D = 2R from slit S₂, separating isotopes by mass number A.
 * 4) Nuclear composition & size (SGK Vật lí 12 KNTT Bài 21, tr. 93–95 & Bảng 21.1):
 *    Nuclide ᴬᶻX has Z protons, N = A − Z neutrons, and nuclear radius R_nuc = 1,2·10⁻¹⁵ · A^(1/3) m (r₀ = 1,2 fm).
 */

import { clampParameter, createSeededRng, type ParameterSpec } from "../core/types";

export const ELEMENTARY_CHARGE_C = 1.602176634e-19;
export const ATOMIC_MASS_UNIT_KG = 1.66053906892e-27;
export const NUCLEAR_R0_FM = 1.2;
export const NUCLEAR_R0_METERS = 1.2e-15;

export type MassSpecElementSymbol = "H" | "C" | "O" | "Ne" | "Si" | "Fe" | "Au" | "U";

export const MASS_SPEC_LIMITS = {
  acceleratingVoltageKV: {
    min: 1.0,
    max: 5.0,
    step: 0.1,
    defaultValue: 2.5,
    unit: "kV",
    label: "Điện áp tăng tốc U_acc",
  } satisfies ParameterSpec,
  electricFieldKVPerM: {
    min: 10,
    max: 120,
    step: 1,
    defaultValue: 46,
    unit: "kV/m",
    label: "Điện trường bộ lọc Wien E",
  } satisfies ParameterSpec,
  wienMagneticT: {
    min: 0.05,
    max: 0.80,
    step: 0.01,
    defaultValue: 0.30,
    unit: "T",
    label: "Từ trường bộ lọc Wien B₀",
  } satisfies ParameterSpec,
  analyzingMagneticT: {
    min: 0.05,
    max: 1.20,
    step: 0.01,
    defaultValue: 0.22,
    unit: "T",
    label: "Từ trường buồng phân tích B",
  } satisfies ParameterSpec,
} as const;

export interface IsotopeSpec {
  readonly symbol: MassSpecElementSymbol;
  readonly z: number;
  readonly a: number;
  readonly n: number;
  readonly label: string;
  readonly nameVi?: string;
  readonly massU: number;
  /** Độ phổ biến tự nhiên theo IUPAC (%), tổng các đồng vị bền/tự nhiên của mỗi nguyên tố = 100% */
  readonly abundancePct: number;
  /** Đánh dấu đồng vị vết phóng xạ (như ³H, ¹⁴C) có tỉ lệ tự nhiên ~0% nhưng quan trọng trong SGK */
  readonly isTrace?: boolean;
  readonly note?: string;
}

export interface MassSpecElementProfile {
  readonly symbol: MassSpecElementSymbol;
  readonly nameVi: string;
  readonly nameEn: string;
  readonly z: number;
  readonly representativeA: number;
  /** Bán kính nguyên tử cỡ 10⁻¹⁰ m (đối chiếu Bảng 21.1 SGK) */
  readonly atomicRadiusM: number;
  readonly recommendedPreset: {
    readonly acceleratingVoltageKV: number;
    readonly electricFieldKVPerM: number;
    readonly wienMagneticT: number;
    readonly analyzingMagneticT: number;
  };
  readonly isotopes: readonly IsotopeSpec[];
}

export const MASS_SPEC_ELEMENTS: readonly MassSpecElementProfile[] = [
  {
    symbol: "H",
    nameVi: "Hydrogen",
    nameEn: "Hydrogen",
    z: 1,
    representativeA: 1,
    atomicRadiusM: 0.53e-10,
    recommendedPreset: {
      acceleratingVoltageKV: 1.8,
      electricFieldKVPerM: 48,
      wienMagneticT: 0.09,
      analyzingMagneticT: 0.08,
    },
    isotopes: [
      { symbol: "H", z: 1, a: 1, n: 0, label: "¹H", nameVi: "Protium", massU: 1.007825, abundancePct: 99.9885 },
      { symbol: "H", z: 1, a: 2, n: 1, label: "²H", nameVi: "Deuterium", massU: 2.014102, abundancePct: 0.0115 },
      {
        symbol: "H",
        z: 1,
        a: 3,
        n: 2,
        label: "³H",
        nameVi: "Tritium (vết)",
        massU: 3.016049,
        abundancePct: 0,
        isTrace: true,
        note: "Đồng vị phóng xạ vết (~10⁻¹⁸), bộ ba đồng vị Hydrogen SGK: ¹₁H, ²₁H, ³₁H",
      },
    ],
  },
  {
    symbol: "C",
    nameVi: "Carbon",
    nameEn: "Carbon",
    z: 6,
    representativeA: 12,
    atomicRadiusM: 0.70e-10,
    recommendedPreset: {
      acceleratingVoltageKV: 2.4,
      electricFieldKVPerM: 50,
      wienMagneticT: 0.25,
      analyzingMagneticT: 0.18,
    },
    isotopes: [
      { symbol: "C", z: 6, a: 12, n: 6, label: "¹²C", massU: 12.0, abundancePct: 98.93, note: "Chuẩn đơn vị khối lượng nguyên tử (1 u = 1/12 khối lượng ¹²C)" },
      { symbol: "C", z: 6, a: 13, n: 7, label: "¹³C", massU: 13.003355, abundancePct: 1.07 },
      {
        symbol: "C",
        z: 6,
        a: 14,
        n: 8,
        label: "¹⁴C",
        massU: 14.003242,
        abundancePct: 0,
        isTrace: true,
        note: "Đồng vị phóng xạ vết (~10⁻¹²), dùng định tuổi khảo cổ",
      },
    ],
  },
  {
    symbol: "O",
    nameVi: "Oxygen",
    nameEn: "Oxygen",
    z: 8,
    representativeA: 16,
    atomicRadiusM: 0.60e-10,
    recommendedPreset: {
      acceleratingVoltageKV: 2.5,
      electricFieldKVPerM: 52,
      wienMagneticT: 0.30,
      analyzingMagneticT: 0.20,
    },
    isotopes: [
      { symbol: "O", z: 8, a: 16, n: 8, label: "¹⁶O", massU: 15.994915, abundancePct: 99.757 },
      { symbol: "O", z: 8, a: 17, n: 9, label: "¹⁷O", massU: 16.999132, abundancePct: 0.038 },
      { symbol: "O", z: 8, a: 18, n: 10, label: "¹⁸O", massU: 17.99916, abundancePct: 0.205 },
    ],
  },
  {
    symbol: "Ne",
    nameVi: "Neon",
    nameEn: "Neon",
    z: 10,
    representativeA: 20,
    atomicRadiusM: 0.69e-10,
    recommendedPreset: {
      acceleratingVoltageKV: 2.5,
      electricFieldKVPerM: 46,
      wienMagneticT: 0.30,
      analyzingMagneticT: 0.22,
    },
    isotopes: [
      { symbol: "Ne", z: 10, a: 20, n: 10, label: "²⁰Ne", massU: 19.99244, abundancePct: 90.48, note: "Vạch phổ chính trong thí nghiệm lịch sử của F. W. Aston (1919)" },
      { symbol: "Ne", z: 10, a: 21, n: 11, label: "²¹Ne", massU: 20.993847, abundancePct: 0.27 },
      { symbol: "Ne", z: 10, a: 22, n: 12, label: "²²Ne", massU: 21.991385, abundancePct: 9.25, note: "Vạch đồng vị thứ hai giúp Aston chứng minh khí Neon tự nhiên gồm nhiều đồng vị" },
    ],
  },
  {
    symbol: "Si",
    nameVi: "Silicon",
    nameEn: "Silicon",
    z: 14,
    representativeA: 28,
    atomicRadiusM: 1.11e-10,
    recommendedPreset: {
      acceleratingVoltageKV: 2.6,
      electricFieldKVPerM: 42,
      wienMagneticT: 0.32,
      analyzingMagneticT: 0.26,
    },
    isotopes: [
      { symbol: "Si", z: 14, a: 28, n: 14, label: "²⁸Si", massU: 27.976927, abundancePct: 92.22 },
      { symbol: "Si", z: 14, a: 29, n: 15, label: "²⁹Si", massU: 28.976495, abundancePct: 4.69 },
      { symbol: "Si", z: 14, a: 30, n: 16, label: "³⁰Si", massU: 29.97377, abundancePct: 3.09 },
    ],
  },
  {
    symbol: "Fe",
    nameVi: "Iron (Sắt)",
    nameEn: "Iron",
    z: 26,
    representativeA: 56,
    atomicRadiusM: 1.26e-10,
    recommendedPreset: {
      acceleratingVoltageKV: 2.8,
      electricFieldKVPerM: 36,
      wienMagneticT: 0.38,
      analyzingMagneticT: 0.38,
    },
    isotopes: [
      { symbol: "Fe", z: 26, a: 54, n: 28, label: "⁵⁴Fe", massU: 53.93961, abundancePct: 5.85 },
      { symbol: "Fe", z: 26, a: 56, n: 30, label: "⁵⁶Fe", massU: 55.934937, abundancePct: 91.75, note: "Hạt nhân có độ bền liên kết riêng rất cao" },
      { symbol: "Fe", z: 26, a: 57, n: 31, label: "⁵⁷Fe", massU: 56.935394, abundancePct: 2.12 },
      { symbol: "Fe", z: 26, a: 58, n: 32, label: "⁵⁸Fe", massU: 57.933275, abundancePct: 0.28 },
    ],
  },
  {
    symbol: "Au",
    nameVi: "Gold (Vàng)",
    nameEn: "Gold",
    z: 79,
    representativeA: 197,
    atomicRadiusM: 1.44e-10,
    recommendedPreset: {
      acceleratingVoltageKV: 3.0,
      electricFieldKVPerM: 28,
      wienMagneticT: 0.52,
      analyzingMagneticT: 0.75,
    },
    isotopes: [
      { symbol: "Au", z: 79, a: 197, n: 118, label: "¹⁹⁷Au", massU: 196.966569, abundancePct: 100.0, note: "Nguyên tố đơn đồng vị bền trong tự nhiên (dùng làm lá vàng thí nghiệm Rutherford)" },
    ],
  },
  {
    symbol: "U",
    nameVi: "Uranium",
    nameEn: "Uranium",
    z: 92,
    representativeA: 238,
    atomicRadiusM: 1.56e-10,
    recommendedPreset: {
      acceleratingVoltageKV: 3.2,
      electricFieldKVPerM: 26,
      wienMagneticT: 0.55,
      analyzingMagneticT: 0.80,
    },
    isotopes: [
      { symbol: "U", z: 92, a: 234, n: 142, label: "²³⁴U", massU: 234.040952, abundancePct: 0.01 },
      { symbol: "U", z: 92, a: 235, n: 143, label: "²³⁵U", massU: 235.04393, abundancePct: 0.72, note: "Đồng vị phân hạch dùng trong nhiên liệu hạt nhân" },
      { symbol: "U", z: 92, a: 238, n: 146, label: "²³⁸U", massU: 238.050788, abundancePct: 99.27 },
    ],
  },
] as const;

export function getMassSpecElement(symbol: MassSpecElementSymbol): MassSpecElementProfile {
  return MASS_SPEC_ELEMENTS.find((e) => e.symbol === symbol) ?? MASS_SPEC_ELEMENTS[3]; // default Ne
}

/**
 * Vận tốc chọn lọc qua bộ lọc vận tốc Wien (E ⊥ B₀): F_điện = F_từ  ⇔  qE = qvB₀  ⇒  v = E / B₀ (m/s)
 */
export function computeWienVelocity(electricFieldVPerM: number, wienMagneticT: number): number {
  if (!Number.isFinite(electricFieldVPerM) || electricFieldVPerM < 0) {
    throw new RangeError("Cường độ điện trường E phải không âm và hữu hạn.");
  }
  if (!Number.isFinite(wienMagneticT) || wienMagneticT <= 0) {
    throw new RangeError("Cảm ứng từ bộ lọc Wien B₀ phải dương.");
  }
  return electricFieldVPerM / wienMagneticT;
}

/**
 * Vận tốc trung bình của ion bước ra từ khe tăng tốc S₁ dưới hiệu điện thế U_acc (kV):
 * q · U_acc = ½ m v²  ⇒  v = √(2 q U_acc / m)
 */
export function computeAcceleratedSpeedMPerS(
  acceleratingVoltageKV: number,
  massU: number,
  chargeNumber = 1,
): number {
  const uClamped = clampParameter(
    acceleratingVoltageKV,
    MASS_SPEC_LIMITS.acceleratingVoltageKV.min,
    MASS_SPEC_LIMITS.acceleratingVoltageKV.max,
  );
  const q = Math.max(1, chargeNumber) * ELEMENTARY_CHARGE_C;
  const m = Math.max(0.5, massU) * ATOMIC_MASS_UNIT_KG;
  return Math.sqrt((2 * q * uClamped * 1000) / m);
}

/**
 * Bán kính quỹ đạo tròn trong từ trường đều phân tích B:
 * R = (m · v) / (q · B) (đơn vị: mét)
 */
export function computeMagneticRadiusMeters(params: {
  readonly massU?: number;
  readonly massNumberA?: number;
  readonly velocityMPerS: number;
  readonly analyzingMagneticT: number;
  readonly chargeNumber?: number;
}): number {
  const { massU, massNumberA, velocityMPerS, analyzingMagneticT, chargeNumber = 1 } = params;
  const effectiveMassU = massU ?? massNumberA;
  if (effectiveMassU === undefined || !Number.isFinite(effectiveMassU) || effectiveMassU <= 0) {
    throw new RangeError("Khối lượng ion (massU hoặc massNumberA) phải dương.");
  }
  if (!Number.isFinite(velocityMPerS) || velocityMPerS < 0) {
    throw new RangeError("Vận tốc v phải không âm.");
  }
  if (!Number.isFinite(analyzingMagneticT) || analyzingMagneticT <= 0) {
    throw new RangeError("Cảm ứng từ phân tích B phải dương.");
  }
  const q = Math.max(1, chargeNumber) * ELEMENTARY_CHARGE_C;
  const m = effectiveMassU * ATOMIC_MASS_UNIT_KG;
  return (m * velocityMPerS) / (q * analyzingMagneticT);
}

/**
 * Bán kính hạt nhân theo công thức thực nghiệm SGK Vật lí 12 Bài 21 (tr. 94):
 * R = 1,2 · A^(1/3) (fm), với 1 fm = 10⁻¹⁵ m.
 */
export function computeNuclearRadiusFm(massNumberA: number): number {
  if (!Number.isFinite(massNumberA) || massNumberA <= 0) {
    throw new RangeError("Số khối A phải dương.");
  }
  return NUCLEAR_R0_FM * Math.cbrt(massNumberA);
}

export function computeNuclearRadiusMeters(massNumberA: number): number {
  return computeNuclearRadiusFm(massNumberA) * 1e-15;
}

export function computeNuclideComposition(z: number, a: number) {
  if (!Number.isInteger(z) || z < 1 || !Number.isInteger(a) || a < z) {
    throw new RangeError("Số hiệu nguyên tử Z và số khối A không hợp lệ.");
  }
  return {
    protons: z,
    neutrons: a - z,
    nucleons: a,
  };
}

export interface SgkTable211Row {
  readonly symbol: MassSpecElementSymbol;
  readonly nameVi: string;
  readonly z: number;
  readonly a: number;
  readonly n: number;
  readonly atomicRadiusM: number;
  readonly nuclearRadiusM: number;
  readonly nuclearRadiusFm: number;
  readonly atomToNucleusRatio: number;
}

/** Bảng đối chiếu kích thước nguyên tử (~10⁻¹⁰ m) và hạt nhân (~10⁻¹⁵ m) cho đủ 8 nguyên tố Bảng 21.1 SGK */
export function buildSgkTable211Rows(): readonly SgkTable211Row[] {
  return MASS_SPEC_ELEMENTS.map((el) => {
    const nuclearRadiusFm = computeNuclearRadiusFm(el.representativeA);
    const nuclearRadiusM = nuclearRadiusFm * 1e-15;
    return {
      symbol: el.symbol,
      nameVi: el.nameVi,
      z: el.z,
      a: el.representativeA,
      n: el.representativeA - el.z,
      atomicRadiusM: el.atomicRadiusM,
      nuclearRadiusM,
      nuclearRadiusFm,
      atomToNucleusRatio: Math.round(el.atomicRadiusM / nuclearRadiusM),
    };
  });
}

export interface IsotopeSpectrumPeak {
  readonly isotope: IsotopeSpec;
  readonly mOverZ: number;
  readonly radiusM: number;
  readonly collectorPositionCm: number;
  readonly nuclearRadiusFm: number;
  readonly expectedIntensityPct: number;
  readonly faradayCounts: number;
}

export interface MassSpectrometerSimulationResult {
  readonly element: MassSpecElementProfile;
  readonly acceleratingVoltageKV: number;
  readonly electricFieldKVPerM: number;
  readonly wienMagneticT: number;
  readonly analyzingMagneticT: number;
  readonly selectedVelocityMPerS: number;
  readonly nominalSourceVelocityMPerS: number;
  readonly wienPassFraction: number;
  readonly totalFaradayCounts: number;
  readonly peaks: readonly IsotopeSpectrumPeak[];
}

export interface MassSpectrometerSimParams {
  readonly symbol: MassSpecElementSymbol;
  readonly acceleratingVoltageKV: number;
  readonly electricFieldKVPerM: number;
  readonly wienMagneticT: number;
  readonly analyzingMagneticT: number;
  readonly chargeNumber?: number;
  readonly totalInjectedIons?: number;
  readonly includeTraceIsotopes?: boolean;
  readonly seed?: number;
}

/**
 * Mô phỏng tất định toàn trình Khối phổ kế Bainbridge – Aston từ nguồn ion qua bộ lọc Wien tới dải cốc Faraday.
 */
export function simulateMassSpectrometer(
  params: MassSpectrometerSimParams,
): MassSpectrometerSimulationResult {
  const element = getMassSpecElement(params.symbol);
  const chargeNumber = Math.max(1, Math.floor(params.chargeNumber ?? 1));
  const uKV = clampParameter(
    params.acceleratingVoltageKV,
    MASS_SPEC_LIMITS.acceleratingVoltageKV.min,
    MASS_SPEC_LIMITS.acceleratingVoltageKV.max,
  );
  const eKVPerM = clampParameter(
    params.electricFieldKVPerM,
    MASS_SPEC_LIMITS.electricFieldKVPerM.min,
    MASS_SPEC_LIMITS.electricFieldKVPerM.max,
  );
  const b0 = clampParameter(
    params.wienMagneticT,
    MASS_SPEC_LIMITS.wienMagneticT.min,
    MASS_SPEC_LIMITS.wienMagneticT.max,
  );
  const bAnalyze = clampParameter(
    params.analyzingMagneticT,
    MASS_SPEC_LIMITS.analyzingMagneticT.min,
    MASS_SPEC_LIMITS.analyzingMagneticT.max,
  );

  const selectedVelocityMPerS = computeWienVelocity(eKVPerM * 1000, b0);
  const nominalSourceVelocityMPerS = computeAcceleratedSpeedMPerS(
    uKV,
    element.representativeA,
    chargeNumber,
  );

  // Hệ số truyền qua khe S₂ tùy độ khớp giữa phân bố vận tốc nguồn tăng tốc và v = E / B₀
  const relSpeedDiff =
    Math.abs(selectedVelocityMPerS - nominalSourceVelocityMPerS) /
    Math.max(1, nominalSourceVelocityMPerS);
  const wienPassFraction = Math.max(0.14, Math.exp(-1.8 * relSpeedDiff * relSpeedDiff));

  const totalIons = Math.max(100, Math.floor(params.totalInjectedIons ?? 12000));
  const transmittedTotal = totalIons * wienPassFraction;
  const rng = createSeededRng(params.seed ?? 202621);

  const activeIsotopes = element.isotopes.filter(
    (iso) => !iso.isTrace || Boolean(params.includeTraceIsotopes),
  );

  const peaks: IsotopeSpectrumPeak[] = activeIsotopes.map((iso) => {
    const effAbundancePct = iso.isTrace ? 0.35 : iso.abundancePct;
    const radiusM = computeMagneticRadiusMeters({
      massU: iso.massU,
      velocityMPerS: selectedVelocityMPerS,
      analyzingMagneticT: bAnalyze,
      chargeNumber,
    });
    const meanLambda = transmittedTotal * (effAbundancePct / 100);
    const faradayCounts = rng.poisson(meanLambda);
    return {
      isotope: iso,
      mOverZ: Number((iso.massU / chargeNumber).toFixed(4)),
      radiusM,
      collectorPositionCm: Number((2 * radiusM * 100).toFixed(2)),
      nuclearRadiusFm: Number(computeNuclearRadiusFm(iso.a).toFixed(3)),
      expectedIntensityPct: iso.abundancePct,
      faradayCounts,
    };
  });

  const totalFaradayCounts = peaks.reduce((acc, pk) => acc + pk.faradayCounts, 0);

  return {
    element,
    acceleratingVoltageKV: uKV,
    electricFieldKVPerM: eKVPerM,
    wienMagneticT: b0,
    analyzingMagneticT: bAnalyze,
    selectedVelocityMPerS,
    nominalSourceVelocityMPerS,
    wienPassFraction,
    totalFaradayCounts,
    peaks,
  };
}
