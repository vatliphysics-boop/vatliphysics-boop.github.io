/**
 * Pure physics engine for B22 Binding Energy & Mass Defect Experimental Station:
 *   Mode 1: Ultra-High-Precision Penning Trap Mass Spectrometer (f_c = qB / 2πm -> m_X -> Δm, E_lk, E_lkr)
 *   Mode 2: Chadwick & Goldhaber Direct Deuteron Binding Energy via ¹₁H(n, γ)²₁H (E_γ = 2.2246 MeV)
 *
 * Scientific & Pedagogical References:
 *   - SGK Vật lí 12 Kết nối tri thức với cuộc sống, Bài 22 (trang 98–100):
 *       m_p = 1.00728 u, m_n = 1.00866 u, 1 u·c² = 931.5 MeV.
 *   - J. Chadwick & M. Goldhaber (1934, Nature 134, 237–238; 1935, Proc. R. Soc. A 151):
 *       Nuclear photoelectric / radiative capture ¹₁H(n, γ)²₁H establishing deuteron binding energy 2.2246 MeV.
 *   - K. Blaum (2006, Physics Reports 425, 1–78) & AME2020 nuclear mass evaluation:
 *       High-precision Penning trap cyclotron resonance mass spectrometry (δm ~ 10⁻⁸ u).
 */

import {
  clampParameter,
  createSeededRng,
  type McaChannelBin,
  type ParameterSpec,
} from "../core/types";

export const PENNING_MP_U = 1.00728;
export const PENNING_MN_U = 1.00866;
export const PENNING_MEV_PER_U = 931.5;
export const PENNING_ELEMENTARY_CHARGE_C = 1.602176634e-19;
export const PENNING_ATOMIC_MASS_UNIT_KG = 1.6605390666e-27;
export const DEUTERON_CAPTURE_GAMMA_MEV = 2.2246;
export const DEUTERON_CAPTURE_GAMMA_KEV = 2224.6;

export type PenningStationMode = "penning_trap" | "neutron_capture_gamma";
export type GammaDetectorType = "HPGe" | "NaI(Tl)";

export type PenningNuclideId =
  | "H2"
  | "He4"
  | "C12"
  | "O16"
  | "Fe56"
  | "Ni62"
  | "U235"
  | "U238";

export interface PenningTargetNuclideSpec {
  readonly id: PenningNuclideId;
  readonly symbol: string;
  readonly ionLabel: string;
  readonly nameVi: string;
  readonly a: number;
  readonly z: number;
  readonly n: number;
  /** Bare nuclear mass m_X in atomic mass units (u), stripped of Z electrons */
  readonly trueNuclearMassU: number;
  readonly stabilityNoteVi: string;
}

export const PENNING_MAGNETIC_FIELD_SPEC: ParameterSpec = {
  min: 5.0,
  max: 9.0,
  step: 0.1,
  defaultValue: 7.0,
  unit: "T",
  label: "Cảm ứng từ cuộn siêu dẫn B",
};

export const GAMMA_NEUTRON_FLUX_SPEC: ParameterSpec = {
  min: 0.2,
  max: 2.0,
  step: 0.1,
  defaultValue: 1.0,
  unit: "×10⁶ n/(cm²·s)",
  label: "Thông lượng chùm neutron nhiệt",
};

export const GAMMA_ACQUISITION_TIME_SPEC: ParameterSpec = {
  min: 5,
  max: 120,
  step: 5,
  defaultValue: 40,
  unit: "s",
  label: "Thời gian thu phổ gamma",
};

export const PENNING_TARGET_NUCLIDES: readonly PenningTargetNuclideSpec[] = [
  {
    id: "H2",
    symbol: "²₁H",
    ionLabel: "²H⁺",
    nameVi: "Deuteron (²₁H)",
    a: 2,
    z: 1,
    n: 1,
    trueNuclearMassU: 2.01355181,
    stabilityNoteVi: "Hạt nhân nhẹ liên kết yếu (E_lkr ≈ 1,11 MeV/nucleon) — thuận lợi cho tổng hợp hạt nhân.",
  },
  {
    id: "He4",
    symbol: "⁴₂He",
    ionLabel: "⁴He²⁺",
    nameVi: "Helium-4 / Hạt α (⁴₂He)",
    a: 4,
    z: 2,
    n: 2,
    trueNuclearMassU: 4.00150618,
    stabilityNoteVi: "Cấu hình số thần kì kép (Z=2, N=2) tạo đỉnh cục bộ rất bền ở vùng hạt nhân nhẹ (~7,07 MeV/nucleon).",
  },
  {
    id: "C12",
    symbol: "¹²₆C",
    ionLabel: "¹²C⁶⁺",
    nameVi: "Carbon-12 trần (¹²₆C)",
    a: 12,
    z: 6,
    n: 6,
    trueNuclearMassU: 11.99670852,
    stabilityNoteVi: "Chuẩn khối lượng nguyên tử (m_nguyên_tử = 12 u; trừ 6 electron còn khối lượng hạt nhân trần 11,99670852 u).",
  },
  {
    id: "O16",
    symbol: "¹⁶₈O",
    ionLabel: "¹⁶O⁸⁺",
    nameVi: "Oxygen-16 trần (¹⁶₈O)",
    a: 16,
    z: 8,
    n: 8,
    trueNuclearMassU: 15.99052598,
    stabilityNoteVi: "Hạt nhân trung bình nhẹ bền vững (Z=8, N=8; E_lkr ≈ 7,98 MeV/nucleon).",
  },
  {
    id: "Fe56",
    symbol: "⁵⁶₂₆Fe",
    ionLabel: "⁵⁶Fe²⁶⁺",
    nameVi: "Sắt-56 (⁵⁶₂₆Fe)",
    a: 56,
    z: 26,
    n: 30,
    trueNuclearMassU: 55.92067325,
    stabilityNoteVi: "Nằm ngay vùng đỉnh bền vững cực đại của đường cong E_lkr (~8,79 MeV/nucleon, SGK tr. 100).",
  },
  {
    id: "Ni62",
    symbol: "⁶²₂₈Ni",
    ionLabel: "⁶²Ni²⁸⁺",
    nameVi: "Nickel-62 (⁶²₂₈Ni)",
    a: 62,
    z: 28,
    n: 34,
    trueNuclearMassU: 61.91298513,
    stabilityNoteVi: "Đạt cực đại năng lượng liên kết riêng thực nghiệm (~8,794 MeV/nucleon) trong vùng A ≈ 50–70.",
  },
  {
    id: "U235",
    symbol: "²³⁵₉₂U",
    ionLabel: "²³⁵U⁹²⁺",
    nameVi: "Uranium-235 (²³⁵₉₂U)",
    a: 235,
    z: 92,
    n: 143,
    trueNuclearMassU: 234.99346054,
    stabilityNoteVi: "Hạt nhân rất nặng chịu lực đẩy Coulomb lớn nên E_lkr giảm còn ~7,59 MeV/nucleon — dễ phân hạch tỏa năng lượng.",
  },
  {
    id: "U238",
    symbol: "²³⁸₉₂U",
    ionLabel: "²³⁸U⁹²⁺",
    nameVi: "Uranium-238 (²³⁸₉₂U)",
    a: 238,
    z: 92,
    n: 146,
    trueNuclearMassU: 238.00031884,
    stabilityNoteVi: "Đồng vị phổ biến của Uranium (E_lkr ≈ 7,57 MeV/nucleon), kém bền hơn các mảnh trung bình sau phân hạch.",
  },
] as const;

export interface BindingCurveReferencePoint {
  readonly symbol: string;
  readonly a: number;
  readonly bindingPerNucleonMeV: number;
  readonly nuclideId?: PenningNuclideId;
}

export const BINDING_ENERGY_CURVE_POINTS: readonly BindingCurveReferencePoint[] = [
  { symbol: "²H", a: 2, bindingPerNucleonMeV: 1.1123, nuclideId: "H2" },
  { symbol: "³He", a: 3, bindingPerNucleonMeV: 2.573 },
  { symbol: "⁴He", a: 4, bindingPerNucleonMeV: 7.073, nuclideId: "He4" },
  { symbol: "⁶Li", a: 6, bindingPerNucleonMeV: 5.332 },
  { symbol: "¹²C", a: 12, bindingPerNucleonMeV: 7.68, nuclideId: "C12" },
  { symbol: "¹⁶O", a: 16, bindingPerNucleonMeV: 7.976, nuclideId: "O16" },
  { symbol: "²⁷Al", a: 27, bindingPerNucleonMeV: 8.332 },
  { symbol: "⁴⁰Ca", a: 40, bindingPerNucleonMeV: 8.551 },
  { symbol: "⁵⁶Fe", a: 56, bindingPerNucleonMeV: 8.79, nuclideId: "Fe56" },
  { symbol: "⁶²Ni", a: 62, bindingPerNucleonMeV: 8.794, nuclideId: "Ni62" },
  { symbol: "⁸⁹Y", a: 89, bindingPerNucleonMeV: 8.714 },
  { symbol: "¹²⁰Sn", a: 120, bindingPerNucleonMeV: 8.505 },
  { symbol: "¹³⁸Ba", a: 138, bindingPerNucleonMeV: 8.393 },
  { symbol: "¹⁹⁷Au", a: 197, bindingPerNucleonMeV: 7.916 },
  { symbol: "²⁰⁸Pb", a: 208, bindingPerNucleonMeV: 7.867 },
  { symbol: "²³⁵U", a: 235, bindingPerNucleonMeV: 7.59, nuclideId: "U235" },
  { symbol: "²³⁸U", a: 238, bindingPerNucleonMeV: 7.569, nuclideId: "U238" },
] as const;

export interface PenningMeasurementResult {
  readonly nuclide: PenningTargetNuclideSpec;
  readonly magneticFieldT: number;
  readonly trueCyclotronFreqHz: number;
  readonly measuredCyclotronFreqHz: number;
  readonly measuredCyclotronFreqMHz: number;
  readonly measuredMassU: number;
  readonly uncertaintyU: number;
  readonly freeNucleonMassU: number;
  readonly massDefectU: number;
  readonly bindingEnergyMeV: number;
  readonly bindingEnergyPerNucleonMeV: number;
}

export function getPenningNuclideSpec(id: PenningNuclideId): PenningTargetNuclideSpec {
  return PENNING_TARGET_NUCLIDES.find((n) => n.id === id) ?? PENNING_TARGET_NUCLIDES[0];
}

/**
 * Computes Penning Trap FT-ICR cyclotron frequency measurement f_c = qB / (2πm)
 * with <= 10⁻⁸ u experimental precision, deducing m_X, Δm, E_lk, and E_lkr = E_lk / A.
 */
export function measurePenningIon(params: {
  readonly nuclideId: PenningNuclideId;
  readonly magneticFieldT: number;
  readonly gateTimeSec?: number;
  readonly seed?: number;
}): PenningMeasurementResult {
  const nuclide = getPenningNuclideSpec(params.nuclideId);
  const magneticFieldT = clampParameter(
    params.magneticFieldT,
    PENNING_MAGNETIC_FIELD_SPEC.min,
    PENNING_MAGNETIC_FIELD_SPEC.max,
  );
  const gateSec = clampParameter(params.gateTimeSec ?? 2.0, 0.5, 20);
  const rng = createSeededRng((params.seed ?? 20260422) + nuclide.a * 131 + Math.round(magneticFieldT * 10));

  const chargeC = nuclide.z * PENNING_ELEMENTARY_CHARGE_C;
  const trueMassKg = nuclide.trueNuclearMassU * PENNING_ATOMIC_MASS_UNIT_KG;
  const trueCyclotronFreqHz = (chargeC * magneticFieldT) / (2 * Math.PI * trueMassKg);

  // Sub-10⁻⁸ u Ramsey cyclotron resonance uncertainty
  const sigmaMassU = 0.35e-8 / Math.sqrt(gateSec);
  const jitterU = clampParameter(rng.gaussian(0, sigmaMassU), -0.95e-8, 0.95e-8);
  const measuredMassU = Number((nuclide.trueNuclearMassU + jitterU).toFixed(8));
  const measuredMassKg = measuredMassU * PENNING_ATOMIC_MASS_UNIT_KG;
  const measuredCyclotronFreqHz = (chargeC * magneticFieldT) / (2 * Math.PI * measuredMassKg);

  const freeNucleonMassU = Number(
    (nuclide.z * PENNING_MP_U + nuclide.n * PENNING_MN_U).toFixed(8),
  );
  const massDefectU = Number((freeNucleonMassU - measuredMassU).toFixed(8));
  const bindingEnergyMeV = Number((massDefectU * PENNING_MEV_PER_U).toFixed(4));
  const bindingEnergyPerNucleonMeV = Number((bindingEnergyMeV / nuclide.a).toFixed(4));

  return {
    nuclide,
    magneticFieldT,
    trueCyclotronFreqHz,
    measuredCyclotronFreqHz,
    measuredCyclotronFreqMHz: Number((measuredCyclotronFreqHz / 1e6).toFixed(6)),
    measuredMassU,
    uncertaintyU: 1e-8,
    freeNucleonMassU,
    massDefectU,
    bindingEnergyMeV,
    bindingEnergyPerNucleonMeV,
  };
}

export interface DeuteronCaptureConservation {
  readonly reactants: { readonly sumA: 2; readonly sumZ: 1 };
  readonly products: { readonly sumA: 2; readonly sumZ: 1 };
  readonly conservedA: true;
  readonly conservedZ: true;
}

export function verifyDeuteronCaptureConservation(): DeuteronCaptureConservation {
  const sumLeftA = 1 + 1;
  const sumRightA = 2 + 0;
  const sumLeftZ = 1 + 0;
  const sumRightZ = 1 + 0;
  if (sumLeftA !== 2 || sumRightA !== 2 || sumLeftZ !== 1 || sumRightZ !== 1) {
    throw new Error("¹₁H(n, γ)²₁H conservation invariant violated");
  }
  return {
    reactants: { sumA: 2, sumZ: 1 },
    products: { sumA: 2, sumZ: 1 },
    conservedA: true,
    conservedZ: true,
  };
}

export interface DeuteronGammaSpectrumResult {
  readonly detectorType: GammaDetectorType;
  readonly neutronFluxScale: number;
  readonly acquisitionSec: number;
  readonly bins: readonly McaChannelBin[];
  readonly photopeakChannel: number;
  readonly photopeakEnergyKeV: number;
  readonly photopeakEnergyMeV: number;
  readonly comptonEdgeKeV: number;
  readonly totalCounts: number;
  readonly deducedMassDefectU: number;
  readonly deducedDeuteronMassU: number;
  readonly deducedBindingPerNucleonMeV: number;
}

/**
 * Generates deterministic Poisson MCA gamma-ray spectrum for thermal neutron capture
 * on hydrogen ¹₁H(n, γ)²₁H (E_γ = 2.2246 MeV = 2224.6 keV), including Compton edge & continuum.
 */
export function simulateDeuteronCaptureGammaSpectrum(params: {
  readonly detectorType: GammaDetectorType;
  readonly neutronFluxScale: number;
  readonly acquisitionSec: number;
  readonly seed?: number;
}): DeuteronGammaSpectrumResult {
  const flux = clampParameter(
    params.neutronFluxScale,
    GAMMA_NEUTRON_FLUX_SPEC.min,
    GAMMA_NEUTRON_FLUX_SPEC.max,
  );
  const acqSec = clampParameter(
    params.acquisitionSec,
    GAMMA_ACQUISITION_TIME_SPEC.min,
    GAMMA_ACQUISITION_TIME_SPEC.max,
  );
  const rng = createSeededRng(
    (params.seed ?? 19342225) +
      (params.detectorType === "HPGe" ? 17 : 89) +
      Math.round(flux * 10) * 31 +
      Math.round(acqSec),
  );

  const channelCount = 128;
  const keVPerChannel = 20;
  const peakKeV = DEUTERON_CAPTURE_GAMMA_KEV; // 2224.6 keV -> channel 111 (2220 keV)
  const comptonEdgeKeV = Number(
    (peakKeV / (1 + 510.99895 / (2 * peakKeV))).toFixed(1),
  ); // ~1995.4 keV
  const sigmaKeV = params.detectorType === "HPGe" ? 16 : 58;
  const exposureFactor = flux * (acqSec / 40);

  const bins: McaChannelBin[] = [];
  let totalCounts = 0;

  for (let ch = 0; ch < channelCount; ch++) {
    const eKeV = ch * keVPerChannel + 4.6; // Channel 111 aligns cleanly to 2224.6 keV!
    // Photopeak Gaussian
    const zPeak = (eKeV - peakKeV) / sigmaKeV;
    const peakAmp = params.detectorType === "HPGe" ? 420 : 210;
    const photopeakLambda = peakAmp * Math.exp(-0.5 * zPeak * zPeak);

    // Compton continuum with smooth Fermi-step cutoff at Compton edge (~1995.4 keV)
    const comptonStep = 1 / (1 + Math.exp((eKeV - comptonEdgeKeV) / 26));
    const comptonShoulder = 1 + 0.65 * Math.exp(-Math.pow((eKeV - (comptonEdgeKeV - 45)) / 140, 2));
    const comptonLambda = eKeV > 90 ? 28 * comptonStep * comptonShoulder : 14;

    // Lead X-ray / low-energy backscatter tail
    const lowBackscatter = 34 * Math.exp(-eKeV / 280) + 1.8;

    const lambda = Math.max(0.2, (photopeakLambda + comptonLambda + lowBackscatter) * exposureFactor);
    const counts = rng.poisson(lambda);
    totalCounts += counts;
    bins.push({
      channel: ch,
      energyKeV: Number(eKeV.toFixed(1)),
      counts,
    });
  }

  // Locate centroid around photopeak ROI [2100, 2340] keV
  const roiBins = bins.filter((b) => b.energyKeV >= 2100 && b.energyKeV <= 2350);
  let weightedSum = 0;
  let weightTotal = 0;
  let bestBin = bins[111];
  for (const b of roiBins) {
    if (b.counts > bestBin.counts) bestBin = b;
    weightedSum += b.energyKeV * b.counts;
    weightTotal += b.counts;
  }
  const centroidKeV = weightTotal > 0 ? weightedSum / weightTotal : DEUTERON_CAPTURE_GAMMA_KEV;
  const photopeakEnergyKeV = Number(centroidKeV.toFixed(1));
  const photopeakEnergyMeV = Number((centroidKeV / 1000).toFixed(4));
  const deducedMassDefectU = Number((photopeakEnergyMeV / PENNING_MEV_PER_U).toFixed(6));
  const deducedDeuteronMassU = Number(
    (PENNING_MP_U + PENNING_MN_U - deducedMassDefectU).toFixed(6),
  );
  const deducedBindingPerNucleonMeV = Number((photopeakEnergyMeV / 2).toFixed(4));

  return {
    detectorType: params.detectorType,
    neutronFluxScale: flux,
    acquisitionSec: acqSec,
    bins,
    photopeakChannel: bestBin.channel,
    photopeakEnergyKeV,
    photopeakEnergyMeV,
    comptonEdgeKeV,
    totalCounts,
    deducedMassDefectU,
    deducedDeuteronMassU,
    deducedBindingPerNucleonMeV,
  };
}

export interface PenningOrbitPoint3D {
  readonly x: number;
  readonly y: number;
  readonly z: number;
}

/**
 * Computes 3D positions of trapped ions executing Penning-trap superposition of
 * fast cyclotron orbit + slow magnetron drift + axial quadrupole bounce.
 */
export function computePenningIonPacketPositions(
  count: number,
  elapsedSec: number,
  magneticFieldT: number,
  chargeToMassZOverA: number,
  center: { readonly x: number; readonly y: number; readonly z: number } = { x: -1.95, y: 1.05, z: 0 },
): readonly PenningOrbitPoint3D[] {
  const bClamped = clampParameter(magneticFieldT, 5.0, 9.0);
  const omegaC = 5.4 * (bClamped / 7.0) * Math.max(0.32, chargeToMassZOverA * 2);
  const omegaMag = 0.75;
  const omegaAxial = 2.3;
  const rCyclotron = 0.24 * (7.0 / bClamped);
  const rMagnetron = 0.085;

  const pts: PenningOrbitPoint3D[] = [];
  for (let i = 0; i < count; i++) {
    const phase = (i / Math.max(1, count)) * Math.PI * 2;
    const cycAngle = elapsedSec * omegaC + phase;
    const magAngle = elapsedSec * omegaMag + phase * 0.35;
    const axial = Math.sin(elapsedSec * omegaAxial + phase * 2) * 0.11;

    // Trap axis along X inside horizontal solenoid bore (cyclotron in Y-Z plane, axial bounce along X)
    const x = center.x + axial;
    const y = center.y + Math.cos(cycAngle) * rCyclotron + Math.cos(magAngle) * rMagnetron;
    const z = center.z + Math.sin(cycAngle) * rCyclotron + Math.sin(magAngle) * rMagnetron;
    pts.push({ x, y, z });
  }
  return pts;
}
