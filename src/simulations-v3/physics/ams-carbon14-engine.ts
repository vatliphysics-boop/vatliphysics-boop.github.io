/**
 * Pure physics & isotopic mass-spectrometry engine for the 3D Accelerator Mass Spectrometer (AMS)
 * Radiocarbon (¹⁴C) Archaeological Dating Apparatus (`b23_carbon14`, SGK Vật lí 12 KNTT tr. 108–109).
 *
 * Key physical relations:
 *   - ¹⁴C half-life: T₁/₂ = 5 730 years, λ = ln(2) / 5 730 yr⁻¹
 *   - Modern living biosphere reference ratio: R₀ = (¹⁴C / ¹²C)₀ = 1.20 × 10⁻¹²
 *   - Fraction modern carbon: f_M = N(t)/N₀ = H(t)/H₀ = R / R₀ = 2^(−t / T₁/₂)
 *   - Radiocarbon age formula: t = −T₁/₂ · log₂(f_M) = −5 730 · log₂(H / H₀)
 *   - Tandem electrostatic acceleration (C⁻ -> stripper -> C^(q+)): E_kin = (1 + q) · e · V_terminal
 *   - Magnetic rigidity separation at constant E_kin and charge q: r_A / r_14 = √(A / 14)
 */

import {
  clampParameter,
  createSeededRng,
  type ParameterSpec,
} from "../core/types";

export const CARBON14_HALF_LIFE_YEARS = 5730;
export const CARBON14_LAMBDA_PER_YEAR = Math.LN2 / CARBON14_HALF_LIFE_YEARS;
export const MODERN_C14_TO_C12_RATIO = 1.2e-12;
export const STABLE_C13_TO_C12_RATIO = 0.0111;
export const AMS_STRIPPED_CHARGE_STATE = 3; // C³⁺ after central stripper

export type AmsSampleId =
  | "living_wood"
  | "ancient_linen"
  | "cave_charcoal"
  | "fossil_bone"
  | "custom";

export interface AmsSamplePreset {
  readonly id: AmsSampleId;
  readonly wheelSlot: number;
  readonly nameVi: string;
  readonly contextVi: string;
  /** Fraction modern f_M = N/N₀ = H/H₀ in (0, 1] */
  readonly defaultFractionModern: number;
  readonly nominalAgeYears: number;
}

export const AMS_SAMPLE_PRESETS: readonly AmsSamplePreset[] = [
  {
    id: "living_wood",
    wheelSlot: 0,
    nameVi: "Gỗ tươi đối chứng (Chuẩn hiện đại)",
    contextVi: "Cây đang sống trao đổi CO₂ cân bằng với khí quyển: H/H₀ = 1,0000 → t = 0 năm.",
    defaultFractionModern: 1.0,
    nominalAgeYears: 0,
  },
  {
    id: "ancient_linen",
    wheelSlot: 1,
    nameVi: "Mảnh vải lanh cổ (~2 100 năm)",
    contextVi: "Di vật sợi thực vật trong mộ cổ: tỉ số ¹⁴C/¹²C còn khoảng 77,56% so với chuẩn sống.",
    defaultFractionModern: Number(Math.pow(2, -2100 / CARBON14_HALF_LIFE_YEARS).toFixed(6)),
    nominalAgeYears: 2100,
  },
  {
    id: "cave_charcoal",
    wheelSlot: 2,
    nameVi: "Than củi bếp hang động (11 460 năm)",
    contextVi: "Trải qua đúng 2 chu kì bán rã (2 T₁/₂): tỉ số H/H₀ = 1/4 = 0,2500.",
    defaultFractionModern: 0.25,
    nominalAgeYears: 11460,
  },
  {
    id: "fossil_bone",
    wheelSlot: 3,
    nameVi: "Xương hóa thạch Kỷ Đệ Tứ (22 920 năm)",
    contextVi: "Trải qua đúng 4 chu kì bán rã (4 T₁/₂): tỉ số H/H₀ = 1/16 = 0,0625.",
    defaultFractionModern: 0.0625,
    nominalAgeYears: 22920,
  },
  {
    id: "custom",
    wheelSlot: 4,
    nameVi: "Mẫu khảo cổ tùy chỉnh tỉ số H/H₀",
    contextVi: "Tự điều chỉnh tỉ số N/N₀ = H/H₀ đo được để máy AMS khớp tuổi khảo cổ t.",
    defaultFractionModern: 0.35,
    nominalAgeYears: 8679,
  },
] as const;

export const AMS_FRACTION_MODERN_SPEC: ParameterSpec = {
  min: 0.02,
  max: 1.0,
  step: 0.005,
  defaultValue: 0.35,
  unit: "H₀",
  label: "Tỉ số chuẩn hóa H/H₀ = N/N₀",
};

export const AMS_TERMINAL_VOLTAGE_MV_SPEC: ParameterSpec = {
  min: 1.5,
  max: 4.5,
  step: 0.5,
  defaultValue: 3.0,
  unit: "MV",
  label: "Cao áp cực trung tâm Tandem (+V_T)",
};

export function getAmsSamplePreset(id: AmsSampleId): AmsSamplePreset {
  const found = AMS_SAMPLE_PRESETS.find((s) => s.id === id);
  if (!found) {
    throw new RangeError(`Unknown AMS sample preset: ${id}`);
  }
  return found;
}

/** Exact forward decay law: f_M(t) = N(t)/N₀ = H(t)/H₀ = 2^(−t / T₁/₂) */
export function computeFractionModernFromAge(
  ageYears: number,
  halfLifeYears = CARBON14_HALF_LIFE_YEARS,
): number {
  if (!Number.isFinite(ageYears) || ageYears <= 0) return 1;
  return Math.pow(2, -ageYears / halfLifeYears);
}

/** Exact inverse radiocarbon dating formula: t = −T₁/₂ · log₂(N / N₀) = −5730 · log₂(f_M) */
export function computeRadiocarbonAgeYears(
  fractionModern: number,
  halfLifeYears = CARBON14_HALF_LIFE_YEARS,
): number {
  const clamped = clampParameter(fractionModern, 1e-6, 1.0);
  if (clamped >= 1.0) return 0;
  return -halfLifeYears * Math.log2(clamped);
}

/** Computes radiocarbon age directly from measured isotopic ratio R = ¹⁴C/¹²C relative to R₀ */
export function computeAgeFromIsotopicRatio(
  measuredC14ToC12: number,
  modernC14ToC12 = MODERN_C14_TO_C12_RATIO,
  halfLifeYears = CARBON14_HALF_LIFE_YEARS,
): number {
  if (!Number.isFinite(measuredC14ToC12) || measuredC14ToC12 <= 0) {
    throw new RangeError("measuredC14ToC12 must be positive");
  }
  const ratio = Math.min(1, measuredC14ToC12 / modernC14ToC12);
  return computeRadiocarbonAgeYears(ratio, halfLifeYears);
}

/** Total kinetic energy (MeV) of C^(q+) exiting a Tandem accelerator at +V_T (MV): E = (1 + q)·V_T */
export function computeTandemExitEnergyMeV(
  terminalVoltageMv: number,
  strippedChargeState = AMS_STRIPPED_CHARGE_STATE,
): number {
  const vMv = clampParameter(
    terminalVoltageMv,
    AMS_TERMINAL_VOLTAGE_MV_SPEC.min,
    AMS_TERMINAL_VOLTAGE_MV_SPEC.max,
  );
  return (1 + strippedChargeState) * vMv;
}

/** Relative bending radius r_A / r_14 = √(A / 14) in the analyzing dipole magnet for equal E_kin and q */
export function computeCarbonIsotopeRadiusRatio(massNumber: 12 | 13 | 14): number {
  return Math.sqrt(massNumber / 14);
}

export interface AmsMeasurementEvaluation {
  readonly sampleId: AmsSampleId;
  readonly fractionModern: number;
  readonly c14ToC12Ratio: number;
  readonly terminalVoltageMv: number;
  readonly exitEnergyMeV: number;
  readonly stripperActive: boolean;
  /** Molecular isobar background (¹³CH³⁺ / ¹²CH₂) eliminated when stripper is active */
  readonly molecularInterferenceCleared: boolean;
  readonly c12FaradayCurrentMicroAmp: number;
  readonly c13FaradayCurrentNanoAmp: number;
  readonly expectedC14IonRatePerSec: number;
  readonly fittedAgeYears: number;
  readonly elapsedHalfLives: number;
  readonly radiusRatioC12: number;
  readonly radiusRatioC13: number;
  readonly radiusRatioC14: number;
}

export function evaluateAmsCarbon14(params: {
  readonly sampleId: AmsSampleId;
  readonly customFractionModern?: number;
  readonly terminalVoltageMv?: number;
  readonly stripperActive?: boolean;
}): AmsMeasurementEvaluation {
  const preset = getAmsSamplePreset(params.sampleId);
  const rawFraction =
    params.sampleId === "custom"
      ? (params.customFractionModern ?? preset.defaultFractionModern)
      : preset.defaultFractionModern;
  const fractionModern =
    params.sampleId === "custom"
      ? clampParameter(rawFraction, AMS_FRACTION_MODERN_SPEC.min, AMS_FRACTION_MODERN_SPEC.max)
      : clampParameter(rawFraction, 0.001, 1.0);

  const terminalVoltageMv = clampParameter(
    params.terminalVoltageMv ?? AMS_TERMINAL_VOLTAGE_MV_SPEC.defaultValue,
    AMS_TERMINAL_VOLTAGE_MV_SPEC.min,
    AMS_TERMINAL_VOLTAGE_MV_SPEC.max,
  );
  const stripperActive = params.stripperActive ?? true;
  const exitEnergyMeV = computeTandemExitEnergyMeV(terminalVoltageMv, AMS_STRIPPED_CHARGE_STATE);

  const c14ToC12Ratio = MODERN_C14_TO_C12_RATIO * fractionModern;
  const fittedAgeYears = computeRadiocarbonAgeYears(fractionModern);
  const elapsedHalfLives = fittedAgeYears / CARBON14_HALF_LIFE_YEARS;

  // Typical modern sample yields ~25 µA of ¹²C³⁺ and ~180 ¹⁴C³⁺ ions/s at +3 MV
  const transmissionBoost = 0.75 + (terminalVoltageMv - 1.5) * 0.1;
  const c12FaradayCurrentMicroAmp = Number((25.0 * transmissionBoost).toFixed(2));
  const c13FaradayCurrentNanoAmp = Number(
    (c12FaradayCurrentMicroAmp * 1000 * STABLE_C13_TO_C12_RATIO).toFixed(1),
  );
  const expectedC14IonRatePerSec = Number((180 * transmissionBoost * fractionModern).toFixed(2));

  return {
    sampleId: params.sampleId,
    fractionModern,
    c14ToC12Ratio,
    terminalVoltageMv,
    exitEnergyMeV,
    stripperActive,
    molecularInterferenceCleared: stripperActive,
    c12FaradayCurrentMicroAmp,
    c13FaradayCurrentNanoAmp,
    expectedC14IonRatePerSec,
    fittedAgeYears,
    elapsedHalfLives,
    radiusRatioC12: computeCarbonIsotopeRadiusRatio(12),
    radiusRatioC13: computeCarbonIsotopeRadiusRatio(13),
    radiusRatioC14: computeCarbonIsotopeRadiusRatio(14),
  };
}

/** Deterministic Poisson rare-isotope ¹⁴C³⁺ count sample in a gate window */
export function sampleAmsC14DetectorCounts(
  evaluation: AmsMeasurementEvaluation,
  seed: number,
  gateSec = 5,
): number {
  const rng = createSeededRng(seed);
  return rng.poisson(evaluation.expectedC14IonRatePerSec * Math.max(1, gateSec));
}

/**
 * Quantitative Archaeological Dating Check:
 * Artifact has H/H₀ = 0.350, T₁/₂ = 5 730 yr => exact age = -5730 * log2(0.35) ≈ 8 678.5 yr.
 */
export const QUANT_DATING_TARGET_RATIO = 0.35;
export const QUANT_DATING_EXACT_YEARS = computeRadiocarbonAgeYears(QUANT_DATING_TARGET_RATIO);

export function verifyQuantitativeDatingAnswer(
  studentYears: number,
  toleranceYears = 120,
): { readonly correct: boolean; readonly exactYears: number; readonly errorYears: number } {
  if (!Number.isFinite(studentYears)) {
    return {
      correct: false,
      exactYears: QUANT_DATING_EXACT_YEARS,
      errorYears: Number.POSITIVE_INFINITY,
    };
  }
  const errorYears = Math.abs(studentYears - QUANT_DATING_EXACT_YEARS);
  return {
    correct: errorYears <= toleranceYears,
    exactYears: QUANT_DATING_EXACT_YEARS,
    errorYears,
  };
}
