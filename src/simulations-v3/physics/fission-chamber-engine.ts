/**
 * Pure physics engine for B22 Nuclear Fission & Chain Reaction Experimental Station:
 *   Mode 1: Hahn–Frisch (1939) Parallel-Plate ²³⁵U₃O₈ Fission Ionization Chamber with Mechanical Paraffin Moderator
 *   Mode 2: 5×5 ²³⁵U Fuel Rod Lattice submerged in Water Moderator — Neutron Multiplication Factor k
 *
 * Scientific & Pedagogical References:
 *   - SGK Vật lí 12 Kết nối tri thức với cuộc sống, Bài 22 (trang 100–102):
 *       ²³⁵₉₂U + ¹₀n → ²³⁶₉₂U* → ⁹⁵₃₉Y + ¹³⁸₅₃I + 3¹₀n (Q ≈ 200 MeV; k < 1, k = 1, k > 1).
 *   - O. R. Frisch (1939, Nature 143, 276):
 *       "Physical Evidence for the Division of Heavy Nuclei under Neutron Bombardment" —
 *       giant ionization pulses from ~165–170 MeV fission fragments vs ~4.8 MeV α background,
 *       jumping dramatically when paraffin wax thermalizes neutrons (σ_f: 1.3 b -> 585 b).
 */

import type { OscilloscopePulseSample } from "../core/readouts";
import {
  clampParameter,
  clampSimulationDt,
  createSeededRng,
  type ParameterSpec,
} from "../core/types";

export const FAST_NEUTRON_FISSION_BARN = 1.3;
export const THERMAL_NEUTRON_FISSION_BARN = 585.0;
export const FISSION_TOTAL_Q_MEV = 200.0;
export const FISSION_FRAGMENT_KINETIC_MEV = 168.0;
export const URANIUM_ALPHA_BACKGROUND_MEV = 4.8;

export type FissionStationMode = "hahn_frisch_chamber" | "fuel_lattice_k";
export type ChainRegime = "subcritical" | "critical" | "supercritical";

export const PARAFFIN_MODERATOR_SPEC: ParameterSpec = {
  min: 0,
  max: 12,
  step: 0.5,
  defaultValue: 9.0,
  unit: "cm",
  label: "Bề dày khối sáp Paraffin làm chậm neutron",
};

export const CONTROL_ROD_INSERTION_SPEC: ParameterSpec = {
  min: 0,
  max: 100,
  step: 1,
  defaultValue: 50,
  unit: "%",
  label: "Độ hạ thanh điều khiển Boron/Cadmium hấp thụ neutron",
};

export interface U235FissionConservation {
  readonly reactants: { readonly sumA: 236; readonly sumZ: 92 };
  readonly compoundNucleus: { readonly symbol: "²³⁶₉₂U*"; readonly a: 236; readonly z: 92 };
  readonly products: {
    readonly fragmentLight: { readonly symbol: "⁹⁵₃₉Y"; readonly a: 95; readonly z: 39 };
    readonly fragmentHeavy: { readonly symbol: "¹³⁸₅₃I"; readonly a: 138; readonly z: 53 };
    readonly promptNeutrons: 3;
    readonly sumA: 236;
    readonly sumZ: 92;
  };
  readonly conservedA: true;
  readonly conservedZ: true;
}

export function verifyU235FissionConservation(): U235FissionConservation {
  const leftA = 235 + 1;
  const leftZ = 92 + 0;
  const rightA = 95 + 138 + 3 * 1;
  const rightZ = 39 + 53 + 3 * 0;
  if (leftA !== 236 || rightA !== 236 || leftZ !== 92 || rightZ !== 92) {
    throw new Error("²³⁵U fission conservation invariant violated");
  }
  return {
    reactants: { sumA: 236, sumZ: 92 },
    compoundNucleus: { symbol: "²³⁶₉₂U*", a: 236, z: 92 },
    products: {
      fragmentLight: { symbol: "⁹⁵₃₉Y", a: 95, z: 39 },
      fragmentHeavy: { symbol: "¹³⁸₅₃I", a: 138, z: 53 },
      promptNeutrons: 3,
      sumA: 236,
      sumZ: 92,
    },
    conservedA: true,
    conservedZ: true,
  };
}

export interface HahnFrischChamberResponse {
  readonly paraffinThicknessCm: number;
  readonly thermalFraction: number;
  readonly meanNeutronEnergyEv: number;
  readonly effectiveCrossSectionBarn: number;
  readonly fissionRateCps: number;
  readonly alphaRippleMv: number;
  readonly fissionSpikePeakMv: number;
  readonly spikeCountInSweep: number;
  readonly oscilloscopeSamples: readonly OscilloscopePulseSample[];
}

/**
 * Computes Hahn–Frisch parallel-plate ionization chamber physics & DSO waveform
 * as a function of the mechanical Paraffin Moderator block thickness (0–12 cm).
 */
export function computeHahnFrischChamberResponse(params: {
  readonly paraffinThicknessCm: number;
  readonly sweepIndex?: number;
  readonly seed?: number;
}): HahnFrischChamberResponse {
  const x = clampParameter(
    params.paraffinThicknessCm,
    PARAFFIN_MODERATOR_SPEC.min,
    PARAFFIN_MODERATOR_SPEC.max,
  );
  const sweep = Math.max(0, Math.floor(params.sweepIndex ?? 0));
  const rng = createSeededRng((params.seed ?? 19390211) + Math.round(x * 20) * 97 + sweep * 13);

  // Elastic scattering on ¹H in paraffin (C_n H_{2n+2}) thermalizes ~2 MeV fast neutrons
  const thermalFraction = x <= 0 ? 0 : Number((1 - Math.exp(-x / 2.35)).toFixed(5));
  const meanNeutronEnergyEv =
    x <= 0
      ? 2.0e6
      : Number(
          ((1 - thermalFraction) * 2.0e6 * Math.exp(-x * 0.95) + thermalFraction * 0.025).toFixed(4),
        );

  const effectiveCrossSectionBarn = Number(
    (
      (1 - thermalFraction) * FAST_NEUTRON_FISSION_BARN +
      thermalFraction * THERMAL_NEUTRON_FISSION_BARN
    ).toFixed(2),
  );

  // Slight radiative capture loss inside very thick paraffin
  const transmission = Math.exp(-x / 38);
  const fissionRateCps = Number(
    (0.04 * (effectiveCrossSectionBarn / FAST_NEUTRON_FISSION_BARN) * transmission).toFixed(3),
  );

  // DSO triggered sweep: when paraffin thermalizes neutrons (fissionRateCps >= 2 cps), trigger captures >= 1 spike
  const expectedSweepSpikes = x < 0.4 ? 0 : fissionRateCps * 0.22;
  const rawPoisson = x < 0.4 ? 0 : rng.poisson(expectedSweepSpikes);
  const spikeCountInSweep =
    x < 0.4 ? 0 : Math.min(4, fissionRateCps >= 2.0 ? Math.max(1, rawPoisson) : rawPoisson);
  const spikeCenters: { pos: number; ampMv: number }[] = [];
  for (let s = 0; s < spikeCountInSweep; s++) {
    const basePos = (s + 0.5) / Math.max(1, spikeCountInSweep);
    const pos = clampParameter(basePos + rng.range(-0.07, 0.07), 0.1, 0.9);
    // ~165–170 MeV fission fragment pulse -> ~98–108 mV (~20x taller than ~5 mV alpha ripple)
    const ampMv = rng.range(98, 108);
    spikeCenters.push({ pos, ampMv });
  }

  // Generate 96-sample oscilloscope trace with continuous ~5 mV α background ripple + giant fission spikes
  const sampleCount = 96;
  const samples: OscilloscopePulseSample[] = [];
  let maxSpikeMv = 0;

  for (let i = 0; i < sampleCount; i++) {
    const xNorm = i / (sampleCount - 1);
    // Natural U-235/U-234 ~4.8 MeV alpha decay ripple (~4.2 - 5.6 mV)
    const alphaPulse =
      3.8 * Math.pow(Math.max(0, Math.sin(xNorm * Math.PI * 11 + sweep * 0.7)), 6) +
      1.3 * Math.abs(Math.sin(xNorm * 29 + sweep));

    let fissionMv = 0;
    for (const sp of spikeCenters) {
      const dx = xNorm - sp.pos;
      if (dx >= -0.012 && dx <= 0.065) {
        // Fast ionization rise, RC preamplifier exponential tail
        const shape =
          dx < 0
            ? Math.exp(-Math.pow(dx / 0.006, 2))
            : Math.exp(-dx / 0.018);
        fissionMv += sp.ampMv * shape;
      }
    }
    if (fissionMv > maxSpikeMv) maxSpikeMv = fissionMv;

    samples.push({
      xNorm: Number(xNorm.toFixed(4)),
      mv: Number(Math.min(118, alphaPulse + fissionMv).toFixed(2)),
    });
  }

  return {
    paraffinThicknessCm: x,
    thermalFraction,
    meanNeutronEnergyEv,
    effectiveCrossSectionBarn,
    fissionRateCps,
    alphaRippleMv: 5.0,
    fissionSpikePeakMv: Number((maxSpikeMv > 25 ? maxSpikeMv : 102.0).toFixed(1)),
    spikeCountInSweep,
    oscilloscopeSamples: samples,
  };
}

export function computeMultiplicationFactorK(controlRodInsertionPct: number): {
  readonly kEffective: number;
  readonly regime: ChainRegime;
  readonly regimeLabelVi: string;
} {
  const pct = clampParameter(
    controlRodInsertionPct,
    CONTROL_ROD_INSERTION_SPEC.min,
    CONTROL_ROD_INSERTION_SPEC.max,
  );
  const kEffective = Number((1.4 - 0.008 * pct).toFixed(3));
  if (Math.abs(kEffective - 1.0) <= 0.015) {
    return {
      kEffective,
      regime: "critical",
      regimeLabelVi: "Tới hạn (k = 1) · Phản ứng dây chuyền tự duy trì ổn định",
    };
  }
  if (kEffective < 1.0) {
    return {
      kEffective,
      regime: "subcritical",
      regimeLabelVi: "Dưới tới hạn (k < 1) · Phản ứng dây chuyền tắt dần",
    };
  }
  return {
    kEffective,
    regime: "supercritical",
    regimeLabelVi: "Trên tới hạn (k > 1) · Mật độ neutron tăng vọt theo cấp số nhân",
  };
}

export interface LatticeNeutron3D {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  thermal: boolean;
  generation: number;
  age: number;
}

export interface FissionLatticeState {
  readonly neutrons: LatticeNeutron3D[];
  readonly activePinFlashes: number[]; // length 25 (5x5 pins), [0..1] glow intensity
  readonly generationCounter: number;
  readonly fissionRateEstimate: number;
  readonly rngSeedState: number;
}

export const FUEL_LATTICE_HALF_SPAN = 0.68; // 5x5 pins at -0.68, -0.34, 0, +0.34, +0.68

export function getFuelPinLocalCoords(): readonly { readonly row: number; readonly col: number; readonly x: number; readonly z: number }[] {
  const pins: { row: number; col: number; x: number; z: number }[] = [];
  for (let r = 0; r < 5; r++) {
    for (let c = 0; c < 5; c++) {
      pins.push({
        row: r,
        col: c,
        x: (c - 2) * 0.34,
        z: (r - 2) * 0.34,
      });
    }
  }
  return pins;
}

export function createInitialFissionLatticeState(seed = 235092): FissionLatticeState {
  const rng = createSeededRng(seed);
  const neutrons: LatticeNeutron3D[] = [];
  for (let i = 0; i < 90; i++) {
    const ang = rng.range(0, Math.PI * 2);
    const spd = rng.range(0.85, 1.55);
    neutrons.push({
      x: rng.range(-0.65, 0.65),
      y: rng.range(0.28, 1.28),
      z: rng.range(-0.65, 0.65),
      vx: Math.cos(ang) * spd,
      vy: rng.range(-0.28, 0.28),
      vz: Math.sin(ang) * spd,
      thermal: i % 2 === 0,
      generation: 1,
      age: rng.range(0, 0.35),
    });
  }
  return {
    neutrons,
    activePinFlashes: new Array<number>(25).fill(0),
    generationCounter: 1,
    fissionRateEstimate: 90,
    rngSeedState: seed + 1,
  };
}

/**
 * Advances the 5×5 ²³⁵U water-moderated fuel lattice by clamped dt <= 0.033 s at 60 FPS.
 * Models water moderation (fast -> thermal), control rod absorption, and multi-generation fission!
 */
export function stepFissionLatticeState(
  prev: FissionLatticeState,
  rawDtSec: number,
  controlRodInsertionPct: number,
  maxCapacity = 320,
): FissionLatticeState {
  const dt = clampSimulationDt(rawDtSec);
  if (dt <= 0) return prev;

  const { kEffective } = computeMultiplicationFactorK(controlRodInsertionPct);
  const rng = createSeededRng(prev.rngSeedState);
  const pins = getFuelPinLocalCoords();

  // Target steady/evolving neutron population governed by neutron generation lifetime l* ≈ 0.22 s
  const targetEquilibrium =
    kEffective < 0.985
      ? Math.max(12, Math.round(22 / Math.max(0.12, 1 - kEffective * 0.82)))
      : Math.abs(kEffective - 1.0) <= 0.015
        ? 96
        : maxCapacity;

  const nextFlashes = prev.activePinFlashes.map((f) => Math.max(0, f - dt * 2.8));
  const nextNeutrons: LatticeNeutron3D[] = [];
  let maxGen = prev.generationCounter;

  for (const n of prev.neutrons) {
    let x = n.x + n.vx * dt;
    let y = n.y + n.vy * dt;
    let z = n.z + n.vz * dt;
    let vx = n.vx;
    let vy = n.vy;
    let vz = n.vz;
    const age = n.age + dt;
    const thermal = n.thermal || age > 0.16;

    // Reflect gently at water reflector tank boundary
    if (Math.abs(x) > 0.86) {
      vx = -vx;
      x = clampParameter(x, -0.85, 0.85);
    }
    if (y < 0.22 || y > 1.38) {
      vy = -vy;
      y = clampParameter(y, 0.23, 1.37);
    }
    if (Math.abs(z) > 0.86) {
      vz = -vz;
      z = clampParameter(z, -0.85, 0.85);
    }

    // Check interaction near closest fuel pin
    if (age > 0.24) {
      let nearestIdx = 12;
      let bestDistSq = 99;
      for (let idx = 0; idx < pins.length; idx++) {
        const dx = x - pins[idx].x;
        const dz = z - pins[idx].z;
        const d2 = dx * dx + dz * dz;
        if (d2 < bestDistSq) {
          bestDistSq = d2;
          nearestIdx = idx;
        }
      }

      if (bestDistSq < 0.022 || age > 0.42) {
        // Generation turnover with effective multiplication factor kEffective
        // Soft safety feedback near maxCapacity prevents browser lockup while showing supercritical surge
        const effectiveK =
          prev.neutrons.length >= maxCapacity && kEffective > 1
            ? 1.0
            : prev.neutrons.length > targetEquilibrium && kEffective <= 1.015
              ? kEffective * 0.94
              : kEffective;

        const baseChildren = Math.floor(effectiveK);
        const extraChild = rng.next() < effectiveK - baseChildren ? 1 : 0;
        const children = Math.min(3, baseChildren + extraChild);

        if (children > 0) {
          nextFlashes[nearestIdx] = 1;
          const childGen = n.generation + 1;
          if (childGen > maxGen) maxGen = childGen;
          for (let c = 0; c < children && nextNeutrons.length < maxCapacity; c++) {
            const ang = rng.range(0, Math.PI * 2);
            const spd = rng.range(1.1, 1.75);
            nextNeutrons.push({
              x: pins[nearestIdx].x + rng.range(-0.03, 0.03),
              y: clampParameter(y + rng.range(-0.06, 0.06), 0.26, 1.32),
              z: pins[nearestIdx].z + rng.range(-0.03, 0.03),
              vx: Math.cos(ang) * spd,
              vy: rng.range(-0.3, 0.3),
              vz: Math.sin(ang) * spd,
              thermal: false,
              generation: childGen,
              age: 0,
            });
          }
        }
        continue;
      }
    }

    if (nextNeutrons.length < maxCapacity) {
      nextNeutrons.push({
        x,
        y,
        z,
        vx: thermal ? vx * 0.985 : vx,
        vy,
        vz: thermal ? vz * 0.985 : vz,
        thermal,
        generation: n.generation,
        age,
      });
    }
  }

  // Startup neutron source maintains minimal subcritical background (~8-14 neutrons)
  const minSubcriticalFloor = kEffective < 1 ? 10 : 35;
  while (nextNeutrons.length < minSubcriticalFloor) {
    const ang = rng.range(0, Math.PI * 2);
    nextNeutrons.push({
      x: rng.range(-0.4, 0.4),
      y: rng.range(0.4, 1.1),
      z: rng.range(-0.4, 0.4),
      vx: Math.cos(ang) * 1.15,
      vy: rng.range(-0.2, 0.2),
      vz: Math.sin(ang) * 1.15,
      thermal: false,
      generation: maxGen,
      age: 0,
    });
  }

  return {
    neutrons: nextNeutrons,
    activePinFlashes: nextFlashes,
    generationCounter: maxGen,
    fissionRateEstimate: Number((nextNeutrons.length * kEffective * 1.4).toFixed(1)),
    rngSeedState: (prev.rngSeedState + 7919) >>> 0,
  };
}
