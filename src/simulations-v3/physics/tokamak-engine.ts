/**
 * Pure physics engine for B22 Thermonuclear Fusion 3D Tokamak (JET / ITER Cutaway):
 *   - Toroidal + Poloidal helical magnetic confinement (B = 1.0–5.3 T)
 *   - NBI + ICRH auxiliary plasma heating (P_heat = 5–60 MW) -> T = 10⁷ – 1.5·10⁸ K
 *   - Lawson triple product n·τ_E·T, magnetic plasma pinch, thermal fusion power P_fus & gain Q = P_fus / P_heat
 *   - Reaction channel comparison:
 *       1) D + T → ⁴₂He (3.5 MeV) + ¹₀n (14.1 MeV), Q = 17.6 MeV
 *       2) D + D → ³₂He + ¹₀n (~4.0 MeV SGK Vật lí 12 KNTT tr. 102 / 3.27 MeV CODATA & AME2020)
 */

import {
  clampParameter,
  clampSimulationDt,
  createSeededRng,
  type ParameterSpec,
} from "../core/types";

export const TOKAMAK_PLASMA_ION_COUNT = 1200;
export const TOKAMAK_NEUTRON_POOL_COUNT = 220;
export const TOKAMAK_MAJOR_RADIUS = 2.05;
export const TOKAMAK_VESSEL_MINOR_RADIUS = 0.72;
export const KELVIN_PER_KEV = 1.1604518e7;
export const LAWSON_BREAKEVEN_KEV_S_M3 = 1.0e21;
export const LAWSON_ITER_IGNITION_KEV_S_M3 = 3.5e21;

export type TokamakReactionChannel = "D_T" | "D_D";

export interface TokamakChannelSpec {
  readonly id: TokamakReactionChannel;
  readonly labelVi: string;
  readonly equationText: string;
  readonly reactants: { readonly a1: number; readonly z1: number; readonly a2: number; readonly z2: number; readonly sumA: number; readonly sumZ: number };
  readonly products: { readonly a1: number; readonly z1: number; readonly a2: number; readonly z2: number; readonly sumA: number; readonly sumZ: number };
  readonly sgkEnergyMeV: number;
  readonly codataEnergyMeV: number;
  readonly neutronEnergyMeV: number;
  readonly chargedProductEnergyMeV: number;
  readonly scientificComparisonVi: string;
}

export const TOKAMAK_REACTION_CHANNELS: Record<TokamakReactionChannel, TokamakChannelSpec> = {
  D_T: {
    id: "D_T",
    labelVi: "Kênh D–T · ²₁H + ³₁H → ⁴₂He + ¹₀n (17,6 MeV)",
    equationText: "²₁H + ³₁H → ⁴₂He + ¹₀n",
    reactants: { a1: 2, z1: 1, a2: 3, z2: 1, sumA: 5, sumZ: 2 },
    products: { a1: 4, z1: 2, a2: 1, z2: 0, sumA: 5, sumZ: 2 },
    sgkEnergyMeV: 17.6,
    codataEnergyMeV: 17.59,
    neutronEnergyMeV: 14.1,
    chargedProductEnergyMeV: 3.5,
    scientificComparisonVi:
      "Phản ứng D–T tỏa 17,6 MeV (hạt α giữ 3,5 MeV tự sưởi plasma; neutron mang 14,1 MeV bay thẳng ra tấm chăn Lithium tái tạo Tritium và sinh nhiệt phát điện).",
  },
  D_D: {
    id: "D_D",
    labelVi: "Kênh D–D · ²₁H + ²₁H → ³₂He + ¹₀n (~4,0 MeV SGK / 3,27 MeV CODATA)",
    equationText: "²₁H + ²₁H → ³₂He + ¹₀n",
    reactants: { a1: 2, z1: 1, a2: 2, z2: 1, sumA: 4, sumZ: 2 },
    products: { a1: 3, z1: 2, a2: 1, z2: 0, sumA: 4, sumZ: 2 },
    sgkEnergyMeV: 4.0,
    codataEnergyMeV: 3.27,
    neutronEnergyMeV: 2.45,
    chargedProductEnergyMeV: 0.82,
    scientificComparisonVi:
      "Đối chiếu khoa học: SGK Vật lí 12 KNTT (tr. 102) ghi xấp xỉ ~4,0 MeV; theo khối lượng hạt nhân chuẩn CODATA/AME2020, nhánh ²₁H + ²₁H → ³₂He + n tỏa 3,27 MeV (nhánh song song ³₁H + p tỏa 4,03 MeV) và có tiết diện nhỏ hơn kênh D–T hàng chục lần ở 10⁸ K.",
  },
};

export function verifyTokamakChannelConservation(channel: TokamakReactionChannel): {
  readonly spec: TokamakChannelSpec;
  readonly conservedA: true;
  readonly conservedZ: true;
} {
  const spec = TOKAMAK_REACTION_CHANNELS[channel];
  const leftA = spec.reactants.a1 + spec.reactants.a2;
  const rightA = spec.products.a1 + spec.products.a2;
  const leftZ = spec.reactants.z1 + spec.reactants.z2;
  const rightZ = spec.products.z1 + spec.products.z2;
  if (
    leftA !== spec.reactants.sumA ||
    rightA !== spec.products.sumA ||
    leftA !== rightA ||
    leftZ !== spec.reactants.sumZ ||
    rightZ !== spec.products.sumZ ||
    leftZ !== rightZ
  ) {
    throw new Error(`Tokamak conservation violated for ${channel}`);
  }
  return { spec, conservedA: true, conservedZ: true };
}

export const TOKAMAK_MAGNETIC_FIELD_SPEC: ParameterSpec = {
  min: 1.0,
  max: 5.3,
  step: 0.1,
  defaultValue: 5.3,
  unit: "T",
  label: "Cảm ứng từ giam giữ hình xuyến B",
};

export const TOKAMAK_HEATING_POWER_SPEC: ParameterSpec = {
  min: 5,
  max: 60,
  step: 1,
  defaultValue: 50,
  unit: "MW",
  label: "Công suất đốt nóng NBI + sóng cao tần ICRH P_heat",
};

export const TOKAMAK_DENSITY_SPEC: ParameterSpec = {
  min: 0.4,
  max: 1.5,
  step: 0.05,
  defaultValue: 1.0,
  unit: "×10²⁰ m⁻³",
  label: "Mật độ hạt nhân nhiên liệu n",
};

export interface TokamakEquilibriumResult {
  readonly channel: TokamakReactionChannel;
  readonly magneticFieldT: number;
  readonly heatingPowerMW: number;
  readonly density20: number;
  readonly confinementTimeSec: number;
  readonly temperatureK: number;
  readonly temperatureMK: number;
  readonly temperatureKeV: number;
  /** Fraction of vessel minor radius occupied by pinched plasma core [0.56 .. 0.92] */
  readonly pinchRadiusNorm: number;
  readonly wallDetached: boolean;
  /** Lawson triple product n · τ_E · T in (m⁻³ · s · keV) */
  readonly lawsonTripleKeVSM3: number;
  readonly lawsonSatisfied: boolean;
  readonly fusionPowerMW: number;
  readonly neutronWallPowerMW: number;
  readonly alphaSelfHeatingMW: number;
  /** Fusion energy gain factor Q = P_fus / P_heat */
  readonly qGain: number;
}

function gamowTunnelingFactorDT(tempKeV: number): number {
  const t = Math.max(0.2, tempKeV);
  return Math.pow(t, -2 / 3) * Math.exp(-19.94 / Math.pow(t, 1 / 3));
}

const GAMOW_REF_12_75_KEV = gamowTunnelingFactorDT(12.7536);

/**
 * Evaluates tokamak magnetic confinement, core temperature T (10⁷–1.5·10⁸ K),
 * Lawson criterion n·τ_E·T, thermal fusion power P_fus, and fusion gain Q = P_fus / P_heat.
 */
export function computeTokamakEquilibrium(params: {
  readonly channel: TokamakReactionChannel;
  readonly magneticFieldT: number;
  readonly heatingPowerMW: number;
  readonly density20?: number;
}): TokamakEquilibriumResult {
  const b = clampParameter(
    params.magneticFieldT,
    TOKAMAK_MAGNETIC_FIELD_SPEC.min,
    TOKAMAK_MAGNETIC_FIELD_SPEC.max,
  );
  const pHeat = clampParameter(
    params.heatingPowerMW,
    TOKAMAK_HEATING_POWER_SPEC.min,
    TOKAMAK_HEATING_POWER_SPEC.max,
  );
  const n20 = clampParameter(
    params.density20 ?? TOKAMAK_DENSITY_SPEC.defaultValue,
    TOKAMAK_DENSITY_SPEC.min,
    TOKAMAK_DENSITY_SPEC.max,
  );

  // Magnetic pressure pinches plasma column away from first wall as B rises from 1.0 -> 5.3 T
  const pinchRadiusNorm = Number((0.92 - 0.36 * ((b - 1.0) / 4.3)).toFixed(4));
  const wallDetached = b >= 2.8;

  // ITER IPB98(y,2)-inspired energy confinement scaling τ_E
  const confinementTimeSec = Number(
    (
      3.75 *
      Math.pow(b / 5.3, 1.45) *
      Math.pow(50 / Math.max(12, pHeat), 0.32) *
      Math.pow(n20, 0.25)
    ).toFixed(3),
  );

  // Core ion temperature T bounded in [1.0e7, 1.5e8] K
  const rawTempK =
    1.48e8 *
    Math.pow(b / 5.3, 1.15) *
    Math.pow(pHeat / 50, 0.65) *
    Math.pow(1.0 / n20, 0.35);
  const temperatureK = clampParameter(rawTempK, 1.0e7, 1.5e8);
  const temperatureMK = Number((temperatureK / 1e6).toFixed(2));
  const temperatureKeV = Number((temperatureK / KELVIN_PER_KEV).toFixed(4));

  const lawsonTripleKeVSM3 = n20 * 1e20 * confinementTimeSec * temperatureKeV;

  // Gamow thermonuclear reactivity & wall-quenching penalty if B is too weak to detach plasma from wall
  const wallQuenchFactor = wallDetached ? 1.0 : Math.pow((b - 0.8) / 2.0, 2);
  const reactivityRatio = gamowTunnelingFactorDT(temperatureKeV) / GAMOW_REF_12_75_KEV;
  const channelFactor = params.channel === "D_T" ? 1.0 : 1 / 68;

  const rawPFus = 500.0 * n20 * n20 * reactivityRatio * wallQuenchFactor * channelFactor;
  const fusionPowerMW = Number(Math.max(0, rawPFus).toFixed(2));
  const neutronFraction = params.channel === "D_T" ? 14.1 / 17.6 : 2.45 / 3.27;
  const neutronWallPowerMW = Number((fusionPowerMW * neutronFraction).toFixed(2));
  const alphaSelfHeatingMW = Number((fusionPowerMW * (1 - neutronFraction)).toFixed(2));
  const qGain = Number((fusionPowerMW / pHeat).toFixed(3));
  const lawsonSatisfied = lawsonTripleKeVSM3 >= LAWSON_BREAKEVEN_KEV_S_M3 && qGain >= 1.0;

  return {
    channel: params.channel,
    magneticFieldT: b,
    heatingPowerMW: pHeat,
    density20: n20,
    confinementTimeSec,
    temperatureK,
    temperatureMK,
    temperatureKeV,
    pinchRadiusNorm,
    wallDetached,
    lawsonTripleKeVSM3,
    lawsonSatisfied,
    fusionPowerMW,
    neutronWallPowerMW,
    alphaSelfHeatingMW,
    qGain,
  };
}

export interface HelicalIonState {
  phi: number;
  theta: number;
  rhoNorm: number;
  speedScale: number;
  safetyFactorQ: number;
  gyroPhase: number;
  isSecondSpecies: boolean;
}

export interface BallisticFusionNeutron {
  active: boolean;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  age: number;
}

export interface TokamakParticleState {
  readonly ions: HelicalIonState[];
  readonly neutrons: BallisticFusionNeutron[];
  readonly rngState: number;
}

export function createInitialTokamakParticleState(
  ionCount = TOKAMAK_PLASMA_ION_COUNT,
  neutronCount = TOKAMAK_NEUTRON_POOL_COUNT,
  seed = 20261760,
): TokamakParticleState {
  const rng = createSeededRng(seed);
  const ions: HelicalIonState[] = [];
  for (let i = 0; i < ionCount; i++) {
    const u = Math.sqrt(rng.range(0.03, 1.0));
    ions.push({
      phi: rng.range(0, Math.PI * 2),
      theta: rng.range(0, Math.PI * 2),
      rhoNorm: u,
      speedScale: rng.range(0.78, 1.28),
      // Tokamak safety factor q(r) ~ 1.2 in core to 3.1 near edge -> authentic helical twist!
      safetyFactorQ: 1.2 + 1.9 * u * u,
      gyroPhase: rng.range(0, Math.PI * 2),
      isSecondSpecies: i % 2 === 1,
    });
  }

  const neutrons: BallisticFusionNeutron[] = [];
  for (let j = 0; j < neutronCount; j++) {
    neutrons.push({
      active: false,
      x: 0,
      y: 0,
      z: 0,
      vx: 0,
      vy: 0,
      vz: 0,
      age: 0,
    });
  }

  return { ions, neutrons, rngState: seed + 17 };
}

/**
 * Integrates >= 1,000 helical plasma ions along B_tor + B_pol flux surfaces and
 * spawns straight-flying 14.1 MeV fusion neutrons into the Lithium blanket (clamped dt <= 0.033).
 */
export function stepTokamakParticles(
  state: TokamakParticleState,
  rawDtSec: number,
  eq: TokamakEquilibriumResult,
  ionCoordsOut?: Float32Array,
): void {
  const dt = clampSimulationDt(rawDtSec);
  const rng = createSeededRng(state.rngState);
  (state as { rngState: number }).rngState = (state.rngState + 6151) >>> 0;

  const thermalOmega = 1.65 + (eq.temperatureMK / 150) * 3.1;
  const gyroAmp = 0.034 * (5.3 / eq.magneticFieldT);
  const plasmaMinorR = TOKAMAK_VESSEL_MINOR_RADIUS * eq.pinchRadiusNorm;

  for (let i = 0; i < state.ions.length; i++) {
    const ion = state.ions[i];
    if (dt > 0) {
      const dPhi = thermalOmega * ion.speedScale * dt;
      ion.phi = (ion.phi + dPhi) % (Math.PI * 2);
      // Helical pitch dθ = dφ / q(r) from combined toroidal + poloidal magnetic fields
      ion.theta = (ion.theta + dPhi / ion.safetyFactorQ) % (Math.PI * 2);
      ion.gyroPhase = (ion.gyroPhase + dt * 9.5 * (eq.magneticFieldT / 3.0)) % (Math.PI * 2);
    }

    if (ionCoordsOut && i * 3 + 2 < ionCoordsOut.length) {
      const rLocal = plasmaMinorR * ion.rhoNorm + Math.sin(ion.gyroPhase) * gyroAmp;
      // Slight ITER D-shaped elongation kappa = 1.28
      const rMajor = TOKAMAK_MAJOR_RADIUS + rLocal * Math.cos(ion.theta);
      const x = rMajor * Math.cos(ion.phi);
      const z = rMajor * Math.sin(ion.phi);
      const y = 0.98 + rLocal * 1.26 * Math.sin(ion.theta);
      ionCoordsOut[i * 3] = x;
      ionCoordsOut[i * 3 + 1] = y;
      ionCoordsOut[i * 3 + 2] = z;
    }
  }

  if (dt <= 0) return;

  // Spawn & advance straight ballistic 14.1 MeV neutrons escaping magnetic field into Li blanket
  const desiredSpawnProb = Math.min(0.85, (eq.fusionPowerMW / 180) * dt * 14);
  for (let j = 0; j < state.neutrons.length; j++) {
    const n = state.neutrons[j];
    if (n.active) {
      n.x += n.vx * dt;
      n.y += n.vy * dt;
      n.z += n.vz * dt;
      n.age += dt;
      // Absorbed upon reaching Lithium breeding blanket wall
      const rhoMajor = Math.hypot(n.x, n.z) - TOKAMAK_MAJOR_RADIUS;
      const distFromAxis = Math.hypot(rhoMajor, (n.y - 0.98) / 1.26);
      if (distFromAxis >= TOKAMAK_VESSEL_MINOR_RADIUS * 1.06 || n.age > 0.35) {
        n.active = false;
      }
    } else if (eq.fusionPowerMW >= 0.5 && rng.next() < desiredSpawnProb) {
      const phi = rng.range(0, Math.PI * 2);
      const dirTheta = rng.range(0, Math.PI * 2);
      const speed = 3.4;
      const cx = TOKAMAK_MAJOR_RADIUS * Math.cos(phi);
      const cz = TOKAMAK_MAJOR_RADIUS * Math.sin(phi);
      const outRad = Math.cos(dirTheta) * speed;
      n.active = true;
      n.x = cx;
      n.y = 0.98;
      n.z = cz;
      n.vx = Math.cos(phi) * outRad;
      n.vy = Math.sin(dirTheta) * speed;
      n.vz = Math.sin(phi) * outRad;
      n.age = 0;
    }
  }
}
