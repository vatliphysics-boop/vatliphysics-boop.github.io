import {
  clampParameter,
  clampSimulationDt,
  createSeededRng,
  type ParameterSpec,
  type PhysicsEngine,
  type PhysicsState,
  type SeededRng,
} from "../core/types";

export type ElectroscopeSourceId = "po210_alpha" | "sr90_beta" | "co60_gamma";
export type AbsorberSheetId = "none" | "paper_01mm" | "aluminum_3mm";
export type KnobPolarity = "negative" | "positive";

export interface RadiationSourceMeta {
  readonly id: ElectroscopeSourceId;
  readonly symbol: string;
  readonly nameVi: string;
  readonly radiationLabel: string;
  readonly energyLabel: string;
  readonly rangeAirLabel: string;
  readonly specificIonizationLabel: string;
}

export const ELECTROSCOPE_SOURCES: Readonly<Record<ElectroscopeSourceId, RadiationSourceMeta>> = {
  po210_alpha: {
    id: "po210_alpha",
    symbol: "²¹⁰Po / ²⁴¹Am",
    nameVi: "Nguồn phát tia α (Poloni-210)",
    radiationLabel: "Hạt α (⁴₂He²⁺)",
    energyLabel: "5,30 MeV",
    rangeAirLabel: "≈ 3,9 – 5,0 cm trong không khí",
    specificIonizationLabel: "≈ 35 000 cặp ion/cm (rất mạnh)",
  },
  sr90_beta: {
    id: "sr90_beta",
    symbol: "⁹⁰Sr / ⁹⁰Y",
    nameVi: "Nguồn phát tia β⁻ (Stronti-90)",
    radiationLabel: "Tia β⁻ (e⁻ nhanh)",
    energyLabel: "0,55 – 2,28 MeV",
    rangeAirLabel: "Vài mét trong không khí",
    specificIonizationLabel: "≈ 120 cặp ion/cm (trung bình)",
  },
  co60_gamma: {
    id: "co60_gamma",
    symbol: "⁶⁰Co",
    nameVi: "Nguồn phát tia γ (Cobalt-60)",
    radiationLabel: "Phôtôn γ",
    energyLabel: "1,17 & 1,33 MeV",
    rangeAirLabel: "Hàng chục mét trong không khí",
    specificIonizationLabel: "≈ 1,5 cặp ion/cm (rất yếu)",
  },
};

export interface AbsorberMeta {
  readonly id: AbsorberSheetId;
  readonly label: string;
  readonly thicknessLabel: string;
}

export const ELECTROSCOPE_ABSORBERS: Readonly<Record<AbsorberSheetId, AbsorberMeta>> = {
  none: { id: "none", label: "Không tấm chắn", thicknessLabel: "0 mm (Không khí)" },
  paper_01mm: { id: "paper_01mm", label: "Tờ giấy mỏng", thicknessLabel: "0,1 mm xenlulô" },
  aluminum_3mm: { id: "aluminum_3mm", label: "Tấm nhôm dày", thicknessLabel: "3,0 mm Al" },
};

export const ELECTROSCOPE_DISTANCE_SPEC: ParameterSpec = {
  min: 2.0,
  max: 14.0,
  step: 0.5,
  defaultValue: 3.5,
  unit: "cm",
  label: "Khoảng cách nguồn – núm đồng d",
};

export const MAX_LEAF_ANGLE_DEG = 45.0;
export const DEFAULT_CHARGED_LEAF_ANGLE_DEG = 42.0;
/** Natural background/insulator leakage strictly < 0.02 deg/s */
export const NATURAL_AIR_LEAKAGE_DEG_PER_S = 0.008;
/** Effective cutoff distance (cm) beyond which Po-210 alpha ions cannot reach the knob field */
export const ALPHA_IONIZATION_CUTOFF_CM = 5.5;
export const ALPHA_NOMINAL_RANGE_CM = 5.0;

/** 3D scene anchor coordinates (world units on optical bench) */
export const KNOB_POS_3D = { x: 0.85, y: 2.28, z: 0 } as const;
export const ABSORBER_SLOT_X_3D = 0.22;

export function distanceCmToSourceNozzleX(distanceCm: number): number {
  // 1 scene unit = 4.0 cm along the calibrated rail
  return KNOB_POS_3D.x - clampParameter(distanceCm, 2.0, 14.0) * 0.25;
}

export interface AirIonParticle {
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly vx: number;
  readonly vy: number;
  readonly vz: number;
  readonly chargeSign: 1 | -1;
  readonly nearKnob: boolean;
  readonly lifeRatio: number;
}

export interface PrimaryTrackParticle {
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly vx: number;
  readonly vy: number;
  readonly vz: number;
  readonly maxX: number;
  readonly source: ElectroscopeSourceId;
}

export interface ElectroscopeTrialLog {
  readonly id: number;
  readonly source: ElectroscopeSourceId;
  readonly distanceCm: number;
  readonly absorber: AbsorberSheetId;
  readonly shutterOpen: boolean;
  readonly leafAngleDeg: number;
  readonly dischargeRateDegPerSec: number;
  readonly stopwatchSec: number;
}

export interface IonizationDiagnostics {
  readonly transmission: number;
  readonly ionPairRatePerSec: number;
  readonly ionizationCurrentPa: number;
  readonly dischargeRateDegPerSec: number;
  readonly reachesKnob: boolean;
  readonly blockedByAbsorber: boolean;
  readonly outOfAirRange: boolean;
}

export interface ElectroscopeStateData {
  readonly source: ElectroscopeSourceId;
  readonly distanceCm: number;
  readonly absorber: AbsorberSheetId;
  readonly shutterOpen: boolean;
  readonly polarity: KnobPolarity;
  readonly leafAngleDeg: number;
  readonly chargeNc: number;
  readonly chargingPulseSec: number;
  readonly stopwatchSec: number;
  readonly stopwatchRunning: boolean;
  readonly diagnostics: IonizationDiagnostics;
  readonly airIons: readonly AirIonParticle[];
  readonly primaryTracks: readonly PrimaryTrackParticle[];
  readonly trialLogs: readonly ElectroscopeTrialLog[];
}

export type ElectroscopeAction =
  | { readonly type: "charge_knob"; readonly angleDeg?: number }
  | { readonly type: "set_polarity"; readonly polarity: KnobPolarity }
  | { readonly type: "set_source"; readonly source: ElectroscopeSourceId }
  | { readonly type: "set_distance_cm"; readonly distanceCm: number }
  | { readonly type: "set_absorber"; readonly absorber: AbsorberSheetId }
  | { readonly type: "set_shutter"; readonly open: boolean }
  | { readonly type: "toggle_stopwatch" }
  | { readonly type: "reset_stopwatch" }
  | { readonly type: "record_trial" }
  | { readonly type: "reset_all" };

export function computeAbsorberTransmission(
  source: ElectroscopeSourceId,
  absorber: AbsorberSheetId,
): number {
  if (absorber === "none") return 1.0;
  if (source === "po210_alpha") {
    // 0.1 mm paper (~8 mg/cm^2) or 3 mm Al stops 5.3 MeV alpha 100%
    return 0.0;
  }
  if (source === "sr90_beta") {
    return absorber === "paper_01mm" ? 0.9 : 0.0;
  }
  // 1.17 & 1.33 MeV Co-60 gamma rays penetrate thin paper and 3 mm Al easily
  return absorber === "paper_01mm" ? 0.998 : 0.955;
}

export function computeAirIonizationNearKnob(params: {
  readonly source: ElectroscopeSourceId;
  readonly distanceCm: number;
  readonly absorber: AbsorberSheetId;
  readonly shutterOpen: boolean;
  readonly leafAngleDeg: number;
}): IonizationDiagnostics {
  const d = clampParameter(params.distanceCm, ELECTROSCOPE_DISTANCE_SPEC.min, ELECTROSCOPE_DISTANCE_SPEC.max);
  const transmission = computeAbsorberTransmission(params.source, params.absorber);
  const baseLeakage = params.leafAngleDeg > 0 ? NATURAL_AIR_LEAKAGE_DEG_PER_S : 0;

  if (!params.shutterOpen) {
    return {
      transmission,
      ionPairRatePerSec: 0,
      ionizationCurrentPa: 0,
      dischargeRateDegPerSec: baseLeakage,
      reachesKnob: false,
      blockedByAbsorber: false,
      outOfAirRange: false,
    };
  }

  if (transmission <= 0) {
    return {
      transmission: 0,
      ionPairRatePerSec: 0,
      ionizationCurrentPa: 0,
      dischargeRateDegPerSec: baseLeakage,
      reachesKnob: false,
      blockedByAbsorber: true,
      outOfAirRange: false,
    };
  }

  const fieldCaptureFactor =
    params.leafAngleDeg <= 0
      ? 0
      : 0.36 + 0.64 * clampParameter(params.leafAngleDeg / DEFAULT_CHARGED_LEAF_ANGLE_DEG, 0, 1.08);

  if (params.source === "po210_alpha") {
    if (d > ALPHA_IONIZATION_CUTOFF_CM) {
      return {
        transmission,
        ionPairRatePerSec: 0,
        ionizationCurrentPa: 0,
        dischargeRateDegPerSec: baseLeakage,
        reachesKnob: false,
        blockedByAbsorber: false,
        outOfAirRange: true,
      };
    }
    const rangeOverlap =
      d <= 4.4
        ? 1.15 - 0.06 * (d - 2.0)
        : Math.max(0, (ALPHA_IONIZATION_CUTOFF_CM - d) / (ALPHA_IONIZATION_CUTOFF_CM - 4.4));
    const ionPairRatePerSec = 1.48e9 * rangeOverlap * transmission;
    const ionizationCurrentPa =
      params.leafAngleDeg > 0 ? Number((474 * rangeOverlap * fieldCaptureFactor).toFixed(2)) : 0;
    const radDischarge =
      params.leafAngleDeg > 0 ? 7.85 * rangeOverlap * fieldCaptureFactor : 0;
    return {
      transmission,
      ionPairRatePerSec,
      ionizationCurrentPa,
      dischargeRateDegPerSec: baseLeakage + radDischarge,
      reachesKnob: rangeOverlap > 0,
      blockedByAbsorber: false,
      outOfAirRange: false,
    };
  }

  if (params.source === "sr90_beta") {
    const geomFactor = 1 / (1 + ((d - 2.0) / 5.6) ** 2);
    const ionPairRatePerSec = 3.6e8 * geomFactor * transmission;
    const ionizationCurrentPa =
      params.leafAngleDeg > 0
        ? Number((112 * geomFactor * transmission * fieldCaptureFactor).toFixed(2))
        : 0;
    const radDischarge =
      params.leafAngleDeg > 0 ? 1.88 * geomFactor * transmission * fieldCaptureFactor : 0;
    return {
      transmission,
      ionPairRatePerSec,
      ionizationCurrentPa,
      dischargeRateDegPerSec: baseLeakage + radDischarge,
      reachesKnob: true,
      blockedByAbsorber: false,
      outOfAirRange: false,
    };
  }

  // co60_gamma: very low linear energy transfer in standard-pressure air
  const geomFactor = 1 / (1 + ((d - 2.0) / 7.5) ** 2);
  const ionPairRatePerSec = 3.2e7 * geomFactor * transmission;
  const ionizationCurrentPa =
    params.leafAngleDeg > 0
      ? Number((9.8 * geomFactor * transmission * fieldCaptureFactor).toFixed(2))
      : 0;
  const radDischarge =
    params.leafAngleDeg > 0 ? 0.16 * geomFactor * transmission * fieldCaptureFactor : 0;

  return {
    transmission,
    ionPairRatePerSec,
    ionizationCurrentPa,
    dischargeRateDegPerSec: baseLeakage + radDischarge,
    reachesKnob: true,
    blockedByAbsorber: false,
    outOfAirRange: false,
  };
}

function buildInitialData(): ElectroscopeStateData {
  const diagnostics = computeAirIonizationNearKnob({
    source: "po210_alpha",
    distanceCm: ELECTROSCOPE_DISTANCE_SPEC.defaultValue,
    absorber: "none",
    shutterOpen: false,
    leafAngleDeg: DEFAULT_CHARGED_LEAF_ANGLE_DEG,
  });

  return {
    source: "po210_alpha",
    distanceCm: ELECTROSCOPE_DISTANCE_SPEC.defaultValue,
    absorber: "none",
    shutterOpen: false,
    polarity: "negative",
    leafAngleDeg: DEFAULT_CHARGED_LEAF_ANGLE_DEG,
    chargeNc: 11.2,
    chargingPulseSec: 0,
    stopwatchSec: 0,
    stopwatchRunning: false,
    diagnostics,
    airIons: [],
    primaryTracks: [],
    trialLogs: [],
  };
}

function computeTrackStopX(
  source: ElectroscopeSourceId,
  nozzleX: number,
  absorber: AbsorberSheetId,
): number {
  const hasSheet = absorber !== "none";
  const slotX = Math.max(nozzleX + 0.16, ABSORBER_SLOT_X_3D);
  if (hasSheet && computeAbsorberTransmission(source, absorber) <= 0) {
    return slotX;
  }
  if (source === "po210_alpha") {
    return nozzleX + ALPHA_NOMINAL_RANGE_CM * 0.25;
  }
  return KNOB_POS_3D.x + 0.65;
}

export function createElectroscopeEngine(
  seed = 20260251,
): PhysicsEngine<ElectroscopeStateData, ElectroscopeAction> {
  let rng: SeededRng = createSeededRng(seed);

  const initialState: PhysicsState<ElectroscopeStateData> = {
    clock: 0,
    running: true,
    data: buildInitialData(),
  };

  const recomputeDiagnostics = (data: ElectroscopeStateData): ElectroscopeStateData => {
    const diagnostics = computeAirIonizationNearKnob({
      source: data.source,
      distanceCm: data.distanceCm,
      absorber: data.absorber,
      shutterOpen: data.shutterOpen,
      leafAngleDeg: data.leafAngleDeg,
    });
    const clearedIons = diagnostics.reachesKnob
      ? data.airIons
      : data.airIons.filter((ion) => !ion.nearKnob);
    return { ...data, diagnostics, airIons: clearedIons };
  };

  return {
    initialState,

    step(state, deltaTime) {
      const dt = clampSimulationDt(deltaTime);
      if (!state.running || dt <= 0) return state;

      const d = state.data;
      const diag = computeAirIonizationNearKnob({
        source: d.source,
        distanceCm: d.distanceCm,
        absorber: d.absorber,
        shutterOpen: d.shutterOpen,
        leafAngleDeg: d.leafAngleDeg,
      });

      const nextLeafDeg = clampParameter(
        d.leafAngleDeg - diag.dischargeRateDegPerSec * dt,
        0,
        MAX_LEAF_ANGLE_DEG,
      );
      const nextChargeNc = Number(((nextLeafDeg / MAX_LEAF_ANGLE_DEG) * 12.0).toFixed(3));
      const nextChargingPulse = Math.max(0, d.chargingPulseSec - dt);
      const nextStopwatch = d.stopwatchRunning ? d.stopwatchSec + dt : d.stopwatchSec;

      const nozzleX = distanceCmToSourceNozzleX(d.distanceCm);
      const maxX = computeTrackStopX(d.source, nozzleX, d.absorber);

      // Update primary radiation tracks
      const nextTracks: PrimaryTrackParticle[] = [];
      if (d.shutterOpen) {
        for (const tr of d.primaryTracks) {
          const nx = tr.x + tr.vx * dt;
          const ny = tr.y + tr.vy * dt;
          const nz = tr.z + tr.vz * dt;
          if (nx <= tr.maxX) {
            nextTracks.push({ ...tr, x: nx, y: ny, z: nz });
          }
        }
        const spawnCount = d.source === "po210_alpha" ? 4 : d.source === "sr90_beta" ? 3 : 2;
        const speed = d.source === "po210_alpha" ? 2.9 : d.source === "sr90_beta" ? 4.4 : 5.8;
        for (let i = 0; i < spawnCount && nextTracks.length < 48; i++) {
          const spread = d.source === "po210_alpha" ? 0.14 : 0.22;
          nextTracks.push({
            x: nozzleX + rng.range(0, 0.08),
            y: KNOB_POS_3D.y + rng.range(-0.05, 0.05),
            z: rng.range(-0.05, 0.05),
            vx: speed,
            vy: rng.range(-spread, spread),
            vz: rng.range(-spread, spread),
            maxX,
            source: d.source,
          });
        }
      }

      // Update air ion cloud
      const nextIons: AirIonParticle[] = [];
      const attractedSign: 1 | -1 = d.polarity === "negative" ? 1 : -1;
      const hasElectricField = nextLeafDeg > 0.25;

      if (d.shutterOpen && !diag.blockedByAbsorber) {
        for (const ion of d.airIons) {
          if (!diag.reachesKnob && ion.nearKnob) continue;
          const nextLife = ion.lifeRatio - dt * 1.15;
          if (nextLife <= 0) continue;

          let vx = ion.vx;
          let vy = ion.vy;
          let vz = ion.vz;
          if (diag.reachesKnob && hasElectricField) {
            const dx = KNOB_POS_3D.x - ion.x;
            const dy = KNOB_POS_3D.y - ion.y;
            const dz = KNOB_POS_3D.z - ion.z;
            const dist = Math.max(0.08, Math.hypot(dx, dy, dz));
            const dirSign = ion.chargeSign === attractedSign ? 1 : -0.65;
            const pull = (1.65 * dirSign) / dist;
            vx = vx * 0.84 + (dx / dist) * pull * 0.28;
            vy = vy * 0.84 + (dy / dist) * pull * 0.28;
            vz = vz * 0.84 + (dz / dist) * pull * 0.28;
            if (ion.chargeSign === attractedSign && dist < 0.16) {
              // Neutralized right on the brass knob surface
              continue;
            }
          }

          nextIons.push({
            ...ion,
            x: ion.x + vx * dt,
            y: ion.y + vy * dt,
            z: ion.z + vz * dt,
            vx,
            vy,
            vz,
            lifeRatio: nextLife,
          });
        }

        // Spawn fresh (+/-) air ion pairs
        const pairSpawn = diag.reachesKnob
          ? d.source === "po210_alpha"
            ? 7
            : d.source === "sr90_beta"
              ? 3
              : 1
          : d.source === "po210_alpha"
            ? 3
            : 0;

        for (let p = 0; p < pairSpawn && nextIons.length < 156; p++) {
          const zoneMinX = diag.reachesKnob
            ? Math.max(nozzleX + 0.12, KNOB_POS_3D.x - 0.62)
            : nozzleX + 0.1;
          const zoneMaxX = diag.reachesKnob
            ? KNOB_POS_3D.x + 0.14
            : Math.min(maxX, KNOB_POS_3D.x - 0.42);
          if (zoneMaxX <= zoneMinX) break;

          const cx = rng.range(zoneMinX, zoneMaxX);
          const cy = KNOB_POS_3D.y + rng.range(-0.22, 0.22);
          const cz = rng.range(-0.22, 0.22);
          for (const sign of [1, -1] as const) {
            nextIons.push({
              x: cx + rng.range(-0.03, 0.03),
              y: cy + rng.range(-0.03, 0.03),
              z: cz + rng.range(-0.03, 0.03),
              vx: rng.range(-0.18, 0.18),
              vy: rng.range(-0.18, 0.18),
              vz: rng.range(-0.18, 0.18),
              chargeSign: sign,
              nearKnob: diag.reachesKnob,
              lifeRatio: rng.range(0.75, 1.0),
            });
          }
        }
      }

      const nextDiag = computeAirIonizationNearKnob({
        source: d.source,
        distanceCm: d.distanceCm,
        absorber: d.absorber,
        shutterOpen: d.shutterOpen,
        leafAngleDeg: nextLeafDeg,
      });

      return {
        clock: state.clock + dt,
        running: state.running,
        data: {
          ...d,
          leafAngleDeg: nextLeafDeg,
          chargeNc: nextChargeNc,
          chargingPulseSec: nextChargingPulse,
          stopwatchSec: nextStopwatch,
          diagnostics: nextDiag,
          airIons: nextIons,
          primaryTracks: nextTracks,
        },
      };
    },

    dispatch(state, action) {
      const d = state.data;
      switch (action.type) {
        case "charge_knob": {
          const targetDeg = clampParameter(
            action.angleDeg ?? DEFAULT_CHARGED_LEAF_ANGLE_DEG,
            5,
            MAX_LEAF_ANGLE_DEG,
          );
          return {
            ...state,
            data: recomputeDiagnostics({
              ...d,
              leafAngleDeg: targetDeg,
              chargeNc: Number(((targetDeg / MAX_LEAF_ANGLE_DEG) * 12.0).toFixed(3)),
              chargingPulseSec: 0.55,
            }),
          };
        }
        case "set_polarity":
          return { ...state, data: { ...d, polarity: action.polarity } };
        case "set_source":
          return {
            ...state,
            data: recomputeDiagnostics({ ...d, source: action.source, primaryTracks: [] }),
          };
        case "set_distance_cm": {
          const clamped = clampParameter(
            action.distanceCm,
            ELECTROSCOPE_DISTANCE_SPEC.min,
            ELECTROSCOPE_DISTANCE_SPEC.max,
          );
          return {
            ...state,
            data: recomputeDiagnostics({ ...d, distanceCm: clamped }),
          };
        }
        case "set_absorber":
          return {
            ...state,
            data: recomputeDiagnostics({ ...d, absorber: action.absorber }),
          };
        case "set_shutter":
          return {
            ...state,
            data: recomputeDiagnostics({
              ...d,
              shutterOpen: action.open,
              primaryTracks: action.open ? d.primaryTracks : [],
              airIons: action.open ? d.airIons : [],
            }),
          };
        case "toggle_stopwatch":
          return { ...state, data: { ...d, stopwatchRunning: !d.stopwatchRunning } };
        case "reset_stopwatch":
          return { ...state, data: { ...d, stopwatchSec: 0, stopwatchRunning: false } };
        case "record_trial": {
          const entry: ElectroscopeTrialLog = {
            id: d.trialLogs.length + 1,
            source: d.source,
            distanceCm: d.distanceCm,
            absorber: d.absorber,
            shutterOpen: d.shutterOpen,
            leafAngleDeg: Number(d.leafAngleDeg.toFixed(1)),
            dischargeRateDegPerSec: Number(d.diagnostics.dischargeRateDegPerSec.toFixed(3)),
            stopwatchSec: Number(d.stopwatchSec.toFixed(1)),
          };
          return {
            ...state,
            data: { ...d, trialLogs: [entry, ...d.trialLogs].slice(0, 8) },
          };
        }
        case "reset_all":
          rng = createSeededRng(seed);
          return { clock: 0, running: true, data: buildInitialData() };
      }
    },

    reset() {
      rng = createSeededRng(seed);
      return { clock: 0, running: true, data: buildInitialData() };
    },
  };
}
