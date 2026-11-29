/**
 * Pure physics engine for the 3D Optical–Nuclear Radiation Shielding & Safety Bench (`b23_safety`)
 * (Bài 23 — Hiện tượng phóng xạ, SGK Vật lí 12 KNTT, trang 109–110: Quy tắc an toàn phóng xạ).
 *
 * Models all 3 fundamental radiation protection principles (ALARA):
 *   1. Thời gian (Time):       Accumulated dose D = Ḑ · Δt
 *   2. Khoảng cách (Distance): Inverse-square law I(d) ∝ (d₀ / d)² + finite Bragg air range of α
 *   3. Che chắn (Shielding):   Beer–Lambert attenuation I(x) = I₀ · e^(−μ·x) & α/β/γ selectivity
 */

import {
  clampParameter,
  createSeededRng,
  type ParameterSpec,
} from "../core/types";

export type ShieldingSourceId = "am241_alpha" | "sr90_beta" | "cs137_gamma";
export type ShieldingAbsorberType = "none" | "paper" | "aluminum" | "lead";

export interface ShieldingSourceMeta {
  readonly id: ShieldingSourceId;
  readonly nuclide: string;
  readonly raySymbol: "α" | "β⁻" | "γ";
  readonly nameVi: string;
  readonly energyLabel: string;
  readonly colorHex: string;
  /** Dose rate (µSv/h) at reference distance d₀ = 10 cm with no absorber (excluding α air cutoff) */
  readonly refDoseRateAt10CmUsvPerH: number;
  /** Net GM count rate (CPS) at reference distance d₀ = 10 cm with no absorber (excluding α air cutoff) */
  readonly refCpsAt10Cm: number;
  readonly recommendedShieldVi: string;
}

export const SHIELDING_SOURCES: readonly ShieldingSourceMeta[] = [
  {
    id: "am241_alpha",
    nuclide: "²⁴¹Am",
    raySymbol: "α",
    nameVi: "Nguồn kín ²⁴¹Am (phát tia α · 5,49 MeV)",
    energyLabel: "5,49 MeV",
    colorHex: "#fb923c",
    refDoseRateAt10CmUsvPerH: 48,
    refCpsAt10Cm: 190,
    recommendedShieldVi: "Tờ giấy mỏng ~0,1 mm hoặc khoảng cách không khí > 8,5 cm đã chặn hết tia α bên ngoài.",
  },
  {
    id: "sr90_beta",
    nuclide: "⁹⁰Sr",
    raySymbol: "β⁻",
    nameVi: "Nguồn kín ⁹⁰Sr (phát tia β⁻ · tới 2,28 MeV)",
    energyLabel: "≤ 2,28 MeV",
    colorHex: "#38bdf8",
    refDoseRateAt10CmUsvPerH: 180,
    refCpsAt10Cm: 420,
    recommendedShieldVi: "Tấm nhôm dày ≥ 3 mm (hoặc tấm nhựa dày) chặn hoàn toàn chùm electron β⁻.",
  },
  {
    id: "cs137_gamma",
    nuclide: "¹³⁷Cs",
    raySymbol: "γ",
    nameVi: "Nguồn kín ¹³⁷Cs (phát tia γ · 662 keV)",
    energyLabel: "662 keV",
    colorHex: "#4ade80",
    refDoseRateAt10CmUsvPerH: 320,
    refCpsAt10Cm: 560,
    recommendedShieldVi: "Khối chì dày 10–50 mm kết hợp tăng khoảng cách d và rút ngắn thời gian Δt.",
  },
] as const;

export const SHIELDING_DISTANCE_CM_SPEC: ParameterSpec = {
  min: 5,
  max: 100,
  step: 1,
  defaultValue: 20,
  unit: "cm",
  label: "Khoảng cách nguồn – đầu dò d",
};

export const SHIELDING_EXPOSURE_MIN_SPEC: ParameterSpec = {
  min: 1,
  max: 120,
  step: 1,
  defaultValue: 30,
  unit: "phút",
  label: "Thời gian thao tác Δt",
};

export const SHIELDING_THICKNESS_MM_SPECS: Readonly<Record<ShieldingAbsorberType, ParameterSpec>> = {
  none: {
    min: 0,
    max: 0,
    step: 0,
    defaultValue: 0,
    unit: "mm",
    label: "Không đặt tấm chắn",
  },
  paper: {
    min: 0.05,
    max: 1.0,
    step: 0.05,
    defaultValue: 0.1,
    unit: "mm",
    label: "Bề dày tờ giấy x",
  },
  aluminum: {
    min: 0.5,
    max: 10.0,
    step: 0.5,
    defaultValue: 3.0,
    unit: "mm",
    label: "Bề dày tấm nhôm Al x",
  },
  lead: {
    min: 10,
    max: 50,
    step: 2,
    defaultValue: 20,
    unit: "mm",
    label: "Bề dày gạch chì Pb x",
  },
};

export const NATURAL_BACKGROUND_DOSE_USV_PER_H = 0.12;
export const NATURAL_BACKGROUND_CPS = 0.35; // ~21 CPM natural cosmic/terrestrial background
export const ALPHA_AIR_BRAGG_FULL_CM = 5.5;
export const ALPHA_AIR_BRAGG_CUTOFF_CM = 8.5;

/** Linear attenuation coefficients μ (mm⁻¹) for Beer–Lambert exponential attenuation I = I₀·e^(−μx) */
const LINEAR_MU_PER_MM: Readonly<
  Record<ShieldingSourceId, Readonly<Record<Exclude<ShieldingAbsorberType, "none">, number>>>
> = {
  am241_alpha: {
    paper: 140.0,
    aluminum: 520.0,
    lead: 980.0,
  },
  sr90_beta: {
    paper: 0.12,
    aluminum: 2.65,
    lead: 14.5,
  },
  cs137_gamma: {
    paper: 0.0008,
    aluminum: 0.0202,
    lead: 0.124, // HVL_Pb = ln(2)/0.124 ≈ 5.59 mm for 662 keV ¹³⁷Cs γ
  },
};

export function getShieldingSourceMeta(sourceId: ShieldingSourceId): ShieldingSourceMeta {
  const found = SHIELDING_SOURCES.find((s) => s.id === sourceId);
  if (!found) {
    throw new RangeError(`Unknown shielding source: ${sourceId}`);
  }
  return found;
}

export function getLinearAttenuationPerMm(
  sourceId: ShieldingSourceId,
  absorber: ShieldingAbsorberType,
): number {
  if (absorber === "none") return 0;
  return LINEAR_MU_PER_MM[sourceId][absorber];
}

/** Exact geometric inverse-square law factor `(refDistanceCm / d)²` */
export function computeInverseSquareFactor(distanceCm: number, refDistanceCm = 10): number {
  const d = clampParameter(distanceCm, SHIELDING_DISTANCE_CM_SPEC.min, SHIELDING_DISTANCE_CM_SPEC.max);
  const ratio = refDistanceCm / d;
  return ratio * ratio;
}

/** Exact Beer–Lambert exponential transmission `e^(−μ·x)` */
export function computeBeerLambertFactor(muPerMm: number, thicknessMm: number): number {
  if (!Number.isFinite(muPerMm) || muPerMm <= 0) return 1;
  if (!Number.isFinite(thicknessMm) || thicknessMm <= 0) return 1;
  return Math.exp(-muPerMm * thicknessMm);
}

/**
 * Finite Bragg range of ~5.5 MeV alpha particles in standard air:
 * 1.0 up to 5.5 cm, smooth Bragg drop-off to 0.0 at 8.5 cm, and strictly 0 beyond 8.5 cm.
 */
export function computeAlphaAirRangeFactor(distanceCm: number): number {
  if (distanceCm <= ALPHA_AIR_BRAGG_FULL_CM) return 1;
  if (distanceCm >= ALPHA_AIR_BRAGG_CUTOFF_CM) return 0;
  const u =
    (distanceCm - ALPHA_AIR_BRAGG_FULL_CM) /
    (ALPHA_AIR_BRAGG_CUTOFF_CM - ALPHA_AIR_BRAGG_FULL_CM);
  return Math.max(0, 1 - u * u * (3 - 2 * u));
}

/**
 * Computes physical transmission factor through the absorber tray [0, 1], combining
 * Beer–Lambert exponential attenuation `e^(−μx)` for photons with charged-particle range cutoffs.
 */
export function computeAbsorberTransmission(
  sourceId: ShieldingSourceId,
  absorber: ShieldingAbsorberType,
  rawThicknessMm: number,
): number {
  if (absorber === "none") return 1;
  const spec = SHIELDING_THICKNESS_MM_SPECS[absorber];
  const xMm = clampParameter(rawThicknessMm, spec.min, spec.max);
  if (xMm <= 0) return 1;

  // Charged particles have finite CSDA stopping range in matter
  if (sourceId === "am241_alpha" && xMm >= 0.05) {
    return 0;
  }
  if (sourceId === "sr90_beta") {
    if (absorber === "lead" && xMm >= 1.0) return 0;
    if (absorber === "aluminum" && xMm >= 4.5) return 0;
  }

  const mu = getLinearAttenuationPerMm(sourceId, absorber);
  return computeBeerLambertFactor(mu, xMm);
}

export interface ShieldingBenchInput {
  readonly sourceId: ShieldingSourceId;
  readonly distanceCm: number;
  readonly absorber: ShieldingAbsorberType;
  readonly thicknessMm: number;
  readonly exposureMinutes: number;
}

export interface ShieldingSafetyEvaluation {
  readonly sourceId: ShieldingSourceId;
  readonly distanceCm: number;
  readonly absorber: ShieldingAbsorberType;
  readonly thicknessMm: number;
  readonly exposureMinutes: number;
  readonly muPerMm: number;
  readonly halfValueLayerMm: number | null;
  readonly inverseSquareFactor: number;
  readonly airTransmissionFactor: number;
  readonly absorberTransmissionFactor: number;
  /** Net source dose rate (µSv/h) excluding natural background */
  readonly netDoseRateUsvPerH: number;
  /** Total survey meter dose rate (µSv/h) = net + natural background */
  readonly totalDoseRateUsvPerH: number;
  /** Net GM count rate (CPS) from source */
  readonly netCps: number;
  /** Total mean GM count rate (CPS) including background */
  readonly totalMeanCps: number;
  /** Mean counts per minute (CPM) */
  readonly meanCpm: number;
  /** Accumulated dose D = Ḑ_total · (Δt / 60) (µSv) */
  readonly accumulatedDoseUsv: number;
  readonly safetyLevel: "safe" | "caution" | "danger";
  readonly statusVi: string;
}

export function evaluateShieldingBench(input: ShieldingBenchInput): ShieldingSafetyEvaluation {
  const meta = getShieldingSourceMeta(input.sourceId);
  const distanceCm = clampParameter(
    input.distanceCm,
    SHIELDING_DISTANCE_CM_SPEC.min,
    SHIELDING_DISTANCE_CM_SPEC.max,
  );
  const exposureMinutes = clampParameter(
    input.exposureMinutes,
    SHIELDING_EXPOSURE_MIN_SPEC.min,
    SHIELDING_EXPOSURE_MIN_SPEC.max,
  );
  const thickSpec = SHIELDING_THICKNESS_MM_SPECS[input.absorber];
  const thicknessMm =
    input.absorber === "none"
      ? 0
      : clampParameter(input.thicknessMm, thickSpec.min, thickSpec.max);

  const inverseSquareFactor = computeInverseSquareFactor(distanceCm, 10);
  const airTransmissionFactor =
    input.sourceId === "am241_alpha"
      ? computeAlphaAirRangeFactor(distanceCm)
      : input.sourceId === "sr90_beta"
        ? Math.exp(-0.0012 * Math.max(0, distanceCm - 10))
        : 1;

  const absorberTransmissionFactor = computeAbsorberTransmission(
    input.sourceId,
    input.absorber,
    thicknessMm,
  );

  const combinedFactor =
    inverseSquareFactor * airTransmissionFactor * absorberTransmissionFactor;

  const netDoseRateUsvPerH = meta.refDoseRateAt10CmUsvPerH * combinedFactor;
  const totalDoseRateUsvPerH = NATURAL_BACKGROUND_DOSE_USV_PER_H + netDoseRateUsvPerH;

  const netCps = meta.refCpsAt10Cm * combinedFactor;
  const totalMeanCps = NATURAL_BACKGROUND_CPS + netCps;
  const meanCpm = totalMeanCps * 60;

  const accumulatedDoseUsv = totalDoseRateUsvPerH * (exposureMinutes / 60);
  const muPerMm = getLinearAttenuationPerMm(input.sourceId, input.absorber);
  const halfValueLayerMm = muPerMm > 0 ? Math.LN2 / muPerMm : null;

  let safetyLevel: "safe" | "caution" | "danger";
  let statusVi: string;
  if (accumulatedDoseUsv <= 5 && totalDoseRateUsvPerH <= 10) {
    safetyLevel = "safe";
    statusVi = "AN TOÀN (ALARA đạt): Suất liều và liều tích lũy nằm trong ngưỡng kiểm soát.";
  } else if (accumulatedDoseUsv <= 25 && totalDoseRateUsvPerH <= 50) {
    safetyLevel = "caution";
    statusVi = "CẢNH BÁO: Cần tăng khoảng cách d, rút ngắn Δt hoặc tăng bề dày tấm chắn.";
  } else {
    safetyLevel = "danger";
    statusVi = "NGUY HIỂM: Suất liều bức xạ cao! Áp dụng ngay Che chắn – Khoảng cách – Thời gian.";
  }

  return {
    sourceId: input.sourceId,
    distanceCm,
    absorber: input.absorber,
    thicknessMm,
    exposureMinutes,
    muPerMm,
    halfValueLayerMm,
    inverseSquareFactor,
    airTransmissionFactor,
    absorberTransmissionFactor,
    netDoseRateUsvPerH,
    totalDoseRateUsvPerH,
    netCps,
    totalMeanCps,
    meanCpm,
    accumulatedDoseUsv,
    safetyLevel,
    statusVi,
  };
}

/** Deterministic Poisson CPM sample for reproducible meter jitter & unit tests */
export function sampleShieldingCpmReading(
  evaluation: ShieldingSafetyEvaluation,
  seed: number,
  gateSeconds = 2,
): number {
  const rng = createSeededRng(seed);
  const countsInGate = rng.poisson(evaluation.totalMeanCps * Math.max(0.5, gateSeconds));
  return Math.round((countsInGate / Math.max(0.5, gateSeconds)) * 60);
}
