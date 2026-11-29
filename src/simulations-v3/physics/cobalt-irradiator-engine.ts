import {
  clampParameter,
  clampSimulationDt,
  createSeededRng,
  type PhysicsEngine,
  type PhysicsState,
  type SeededRng,
} from "../core/types";

export type IrradiationProductId = "sprout_seed" | "dragon_fruit" | "surgical_kit";

export interface IrradiationProductSpec {
  readonly id: IrradiationProductId;
  readonly nameVi: string;
  readonly targetDoseKgy: number;
  readonly doseRangeLabelVi: string;
  readonly biologicalGoalVi: string;
}

export const COBALT60_GAMMA_ENERGIES_MEV: readonly [1.17, 1.33] = [1.17, 1.33];
export const COBALT60_HALF_LIFE_YEARS = 5.27;
export const PHOTONUCLEAR_THRESHOLD_MIN_MEV = 2.22; // 2H(gamma,n)1H lowest threshold; C/N/O > 10 MeV

export const IRRADIATION_PRODUCT_SPECS: Readonly<Record<IrradiationProductId, IrradiationProductSpec>> = {
  sprout_seed: {
    id: "sprout_seed",
    nameVi: "Khoai tây, hành tỏi & Hạt giống đột biến",
    targetDoseKgy: 0.15,
    doseRangeLabelVi: "0,15 kGy",
    biologicalGoalVi: "Ức chế phân bào mầm củ bảo quản dài ngày & tạo biến dị chọn giống cây trồng",
  },
  dragon_fruit: {
    id: "dragon_fruit",
    nameVi: "Thanh long & Vải thiều xuất khẩu",
    targetDoseKgy: 0.6,
    doseRangeLabelVi: "0,60 kGy",
    biologicalGoalVi: "Triệt sản ấu trùng ruồi đục quả đạt chuẩn kiểm dịch thực vật mà không làm chín nhiệt",
  },
  surgical_kit: {
    id: "surgical_kit",
    nameVi: "Bộ phẫu thuật & Bơm kim tiêm y tế kín",
    targetDoseKgy: 25.0,
    doseRangeLabelVi: "25,0 kGy",
    biologicalGoalVi: "Phá hủy ADN vi khuẩn, virus & bào tử xuyên qua thùng carton và túi tiệt trùng kín",
  },
};

export interface GammaFieldSample {
  readonly dirXYZ: readonly [number, number, number];
  readonly energyMev: 1.17 | 1.33;
  readonly rangeNorm: number;
}

export interface CobaltIrradiatorData {
  readonly productId: IrradiationProductId;
  readonly targetDoseKgy: number;
  readonly interlockClosed: boolean;
  readonly hoistCommandUp: boolean;
  readonly interlockAlarmLatched: boolean;
  readonly sourceHoistPct: number; // 0% = bottom of 5.5m water pool, 100% = raised in chamber
  readonly sourceActivityKci: number;
  readonly conveyorSpeedPct: number;
  readonly conveyorRunning: boolean;
  readonly conveyorPhase: number; // [0, 1] along monorail loop
  readonly absorbedDoseKgy: number;
  readonly dosimeterRatio: number;
  readonly dosimeterHex: string;
  readonly completedBatches: number;
  readonly waterCoverDepthM: number;
  readonly poolSurfaceDoseUsvH: number;
  readonly chamberDoseRateKgyPerHour: number;
  readonly exteriorCorridorDoseUsvH: number;
  readonly cherenkovGlowNorm: number;
  readonly residualActivityBq: 0;
  readonly gmPortalBackgroundCps: number;
  readonly gammaSamples: readonly GammaFieldSample[];
}

export type CobaltIrradiatorAction =
  | { readonly type: "SET_PRODUCT"; readonly productId: IrradiationProductId }
  | { readonly type: "SET_INTERLOCK_CLOSED"; readonly closed: boolean }
  | { readonly type: "SET_HOIST_COMMAND_UP"; readonly up: boolean }
  | { readonly type: "SET_SOURCE_ACTIVITY_KCI"; readonly activityKci: number }
  | { readonly type: "SET_CONVEYOR_SPEED_PCT"; readonly speedPct: number }
  | { readonly type: "SET_CONVEYOR_RUNNING"; readonly running: boolean }
  | { readonly type: "RESET_BATCH_DOSE" }
  | { readonly type: "RESET" };

/**
 * Computes radiological dose rate (µSv/h) right above the deionized storage pool
 * using exponential attenuation + buildup of 1.25 MeV Co-60 gamma photons in water.
 */
export function computeWaterPoolShieldingDoseUsvH(
  sourceActivityKci: number,
  waterCoverDepthM: number,
): number {
  const act = Math.max(0, sourceActivityKci);
  const depth = Math.max(0, waterCoverDepthM);
  const muWaterPerM = 6.32; // HVL ~ 11 cm for 1.25 MeV gamma in pure H2O
  const muD = muWaterPerM * depth;
  const buildup = 1 + 0.85 * muD;
  const unshieldedAtSurfaceUsvH = (act * 1.3e7) / Math.max(1, (depth + 0.6) * (depth + 0.6));
  const transmitted = unshieldedAtSurfaceUsvH * buildup * Math.exp(-muD);
  // Natural cosmic/terrestrial background floor ~ 0.12 µSv/h
  return Number((0.12 + transmitted).toFixed(3));
}

/** Smooth Radiochromic PMMA/Gafchromic dosimeter color interpolation: Yellow (#facc15) -> Orange (#f97316) -> Red (#dc2626) */
export function computeDosimeterHexColor(
  absorbedDoseKgy: number,
  targetDoseKgy: number,
): string {
  const ratio = clampParameter(absorbedDoseKgy / Math.max(0.01, targetDoseKgy), 0, 1);
  const lerpByte = (a: number, b: number, t: number) => Math.round(a + (b - a) * t);
  let r: number;
  let g: number;
  let b: number;
  if (ratio <= 0.5) {
    const t = ratio / 0.5;
    r = lerpByte(0xfa, 0xf9, t);
    g = lerpByte(0xcc, 0x73, t);
    b = lerpByte(0x15, 0x16, t);
  } else {
    const t = (ratio - 0.5) / 0.5;
    r = lerpByte(0xf9, 0xdc, t);
    g = lerpByte(0x73, 0x26, t);
    b = lerpByte(0x16, 0x26, t);
  }
  const hex = (n: number) => n.toString(16).padStart(2, "0");
  return `#${hex(r)}${hex(g)}${hex(b)}`;
}

/** Co-60 photons (1.17 & 1.33 MeV) are strictly below photonuclear activation thresholds -> 0 Bq induced activity */
export function computeProductResidualActivityBq(
  _absorbedDoseKgy: number,
  maxPhotonEnergyMev = 1.33,
): 0 {
  if (maxPhotonEnergyMev < PHOTONUCLEAR_THRESHOLD_MIN_MEV) {
    return 0;
  }
  return 0;
}

export function createInitialCobaltIrradiatorData(): CobaltIrradiatorData {
  const productId: IrradiationProductId = "dragon_fruit";
  const targetDoseKgy = IRRADIATION_PRODUCT_SPECS[productId].targetDoseKgy;
  const sourceActivityKci = 800;
  const waterCoverDepthM = 5.2;
  return {
    productId,
    targetDoseKgy,
    interlockClosed: true,
    hoistCommandUp: false,
    interlockAlarmLatched: false,
    sourceHoistPct: 0,
    sourceActivityKci,
    conveyorSpeedPct: 100,
    conveyorRunning: true,
    conveyorPhase: 0.08,
    absorbedDoseKgy: 0,
    dosimeterRatio: 0,
    dosimeterHex: computeDosimeterHexColor(0, targetDoseKgy),
    completedBatches: 0,
    waterCoverDepthM,
    poolSurfaceDoseUsvH: computeWaterPoolShieldingDoseUsvH(sourceActivityKci, waterCoverDepthM),
    chamberDoseRateKgyPerHour: 0,
    exteriorCorridorDoseUsvH: 0.12,
    cherenkovGlowNorm: 0.92,
    residualActivityBq: 0,
    gmPortalBackgroundCps: 2,
    gammaSamples: [],
  };
}

export function stepCobaltIrradiatorData(
  prev: CobaltIrradiatorData,
  rawDtSec: number,
  rng: SeededRng,
): CobaltIrradiatorData {
  const dt = clampSimulationDt(rawDtSec);
  if (dt <= 0) return prev;

  // Hardwired fail-safe interlock enforcement: source CANNOT stay up or rise if door is open!
  let hoistCommandUp = prev.hoistCommandUp;
  let interlockAlarmLatched = prev.interlockAlarmLatched;
  let sourceHoistPct = prev.sourceHoistPct;

  if (!prev.interlockClosed) {
    if (hoistCommandUp || sourceHoistPct > 0) {
      interlockAlarmLatched = true;
    }
    hoistCommandUp = false;
    // Gravity free-drop into deionized pool (< 0.8 s from 100% to 0%)
    sourceHoistPct = Math.max(0, sourceHoistPct - 145 * dt);
  } else if (hoistCommandUp) {
    sourceHoistPct = Math.min(100, sourceHoistPct + 48 * dt);
  } else {
    sourceHoistPct = Math.max(0, sourceHoistPct - 65 * dt);
  }

  const hoistFrac = sourceHoistPct / 100;
  const waterCoverDepthM = Number((5.2 * (1 - hoistFrac)).toFixed(2));
  const poolSurfaceDoseUsvH = computeWaterPoolShieldingDoseUsvH(
    prev.sourceActivityKci,
    Math.max(0.2, waterCoverDepthM),
  );

  // Chamber gamma dose rate when Co-60 rack emerges from pool
  const exposedFrac = Math.max(0, (sourceHoistPct - 18) / 82);
  const chamberDoseRateKgyPerHour = Number(
    ((prev.sourceActivityKci / 800) * 14.5 * exposedFrac).toFixed(2),
  );
  // 1.8 m high-density biological concrete + multi-bend labyrinth keeps outside corridor < 0.25 µSv/h
  const exteriorCorridorDoseUsvH = Number((0.12 + 0.09 * exposedFrac).toFixed(2));

  // Cherenkov blue glow in deionized water is strongest when Co-60 pencils are submerged in H2O
  const cherenkovGlowNorm = Number(
    ((0.18 + 0.82 * (1 - exposedFrac * 0.75)) * (prev.sourceActivityKci / 800)).toFixed(3),
  );

  // Overhead monorail conveyor motion & absorbed dose integration around source pass [0.22, 0.74]
  let conveyorPhase = prev.conveyorPhase;
  let absorbedDoseKgy = prev.absorbedDoseKgy;
  let completedBatches = prev.completedBatches;

  if (prev.conveyorRunning) {
    const cycleRatePerSec = 0.068 * (prev.conveyorSpeedPct / 100);
    const nextPhase = conveyorPhase + cycleRatePerSec * dt;

    if (conveyorPhase >= 0.2 && conveyorPhase <= 0.76 && exposedFrac > 0.01) {
      // Inverse-square proximity weighting around central source rack (peak at phase 0.48)
      const distNorm = 0.36 + Math.abs(conveyorPhase - 0.48) * 1.45;
      const geoFactor = 0.24 / (distNorm * distNorm);
      // Calibrated so 800 kCi at 100% conveyor speed delivers ~100% of selected preset's targetDoseKgy per pass
      const presetScale = prev.targetDoseKgy / 0.6;
      const doseRatePerSec =
        0.079 * (prev.sourceActivityKci / 800) * exposedFrac * geoFactor * presetScale;
      absorbedDoseKgy = Number((absorbedDoseKgy + doseRatePerSec * dt).toFixed(4));
    }

    if (nextPhase >= 1.0) {
      conveyorPhase = nextPhase % 1.0;
      completedBatches += 1;
      // Start fresh incoming carton at loading dock while keeping previous carton readout until new carton enters maze
      absorbedDoseKgy = 0;
    } else {
      conveyorPhase = Number(nextPhase.toFixed(4));
    }
  }

  const dosimeterRatio = Number(
    clampParameter(absorbedDoseKgy / Math.max(0.01, prev.targetDoseKgy), 0, 1.5).toFixed(3),
  );
  const dosimeterHex = computeDosimeterHexColor(absorbedDoseKgy, prev.targetDoseKgy);
  const residualActivityBq = computeProductResidualActivityBq(absorbedDoseKgy, 1.33);
  const gmPortalBackgroundCps = rng.poisson(2.4);

  // Deterministic isotropic 1.17 & 1.33 MeV gamma ray directions
  const sampleCount = exposedFrac > 0.05 ? 12 : 4;
  const gammaSamples: GammaFieldSample[] = [];
  for (let i = 0; i < sampleCount; i++) {
    const z = rng.range(-0.85, 0.85);
    const phi = rng.range(0, Math.PI * 2);
    const rXY = Math.sqrt(Math.max(0, 1 - z * z));
    gammaSamples.push({
      dirXYZ: [rXY * Math.cos(phi), z, rXY * Math.sin(phi)],
      energyMev: i % 2 === 0 ? 1.17 : 1.33,
      rangeNorm: exposedFrac > 0.05 ? rng.range(0.45, 1.0) : rng.range(0.12, 0.26),
    });
  }

  return {
    ...prev,
    hoistCommandUp,
    interlockAlarmLatched,
    sourceHoistPct: Number(sourceHoistPct.toFixed(2)),
    conveyorPhase,
    absorbedDoseKgy,
    dosimeterRatio,
    dosimeterHex,
    completedBatches,
    waterCoverDepthM,
    poolSurfaceDoseUsvH,
    chamberDoseRateKgyPerHour,
    exteriorCorridorDoseUsvH,
    cherenkovGlowNorm,
    residualActivityBq,
    gmPortalBackgroundCps,
    gammaSamples,
  };
}

export function createCobaltIrradiatorEngine(
  seed = 2026060,
): PhysicsEngine<CobaltIrradiatorData, CobaltIrradiatorAction> {
  let rng = createSeededRng(seed);
  const initialState: PhysicsState<CobaltIrradiatorData> = {
    clock: 0,
    running: true,
    data: createInitialCobaltIrradiatorData(),
  };

  return {
    initialState,
    step(state, deltaTime) {
      if (!state.running) return state;
      const dt = clampSimulationDt(deltaTime);
      if (dt <= 0) return state;
      return {
        clock: Number((state.clock + dt).toFixed(4)),
        running: state.running,
        data: stepCobaltIrradiatorData(state.data, dt, rng),
      };
    },
    dispatch(state, action) {
      switch (action.type) {
        case "SET_PRODUCT": {
          const targetDoseKgy = IRRADIATION_PRODUCT_SPECS[action.productId].targetDoseKgy;
          return {
            ...state,
            data: {
              ...state.data,
              productId: action.productId,
              targetDoseKgy,
              absorbedDoseKgy: 0,
              dosimeterRatio: 0,
              dosimeterHex: computeDosimeterHexColor(0, targetDoseKgy),
            },
          };
        }
        case "SET_INTERLOCK_CLOSED": {
          const dropping = !action.closed && (state.data.hoistCommandUp || state.data.sourceHoistPct > 0);
          return {
            ...state,
            data: {
              ...state.data,
              interlockClosed: action.closed,
              hoistCommandUp: action.closed ? state.data.hoistCommandUp : false,
              interlockAlarmLatched: dropping ? true : action.closed ? false : state.data.interlockAlarmLatched,
            },
          };
        }
        case "SET_HOIST_COMMAND_UP": {
          if (action.up && !state.data.interlockClosed) {
            return {
              ...state,
              data: {
                ...state.data,
                hoistCommandUp: false,
                interlockAlarmLatched: true,
              },
            };
          }
          return {
            ...state,
            data: {
              ...state.data,
              hoistCommandUp: action.up,
              interlockAlarmLatched: false,
            },
          };
        }
        case "SET_SOURCE_ACTIVITY_KCI": {
          const act = clampParameter(action.activityKci, 200, 1500);
          return {
            ...state,
            data: {
              ...state.data,
              sourceActivityKci: act,
              poolSurfaceDoseUsvH: computeWaterPoolShieldingDoseUsvH(act, state.data.waterCoverDepthM),
            },
          };
        }
        case "SET_CONVEYOR_SPEED_PCT":
          return {
            ...state,
            data: {
              ...state.data,
              conveyorSpeedPct: clampParameter(action.speedPct, 30, 160),
            },
          };
        case "SET_CONVEYOR_RUNNING":
          return {
            ...state,
            data: { ...state.data, conveyorRunning: action.running },
          };
        case "RESET_BATCH_DOSE":
          return {
            ...state,
            data: {
              ...state.data,
              conveyorPhase: 0.06,
              absorbedDoseKgy: 0,
              dosimeterRatio: 0,
              dosimeterHex: computeDosimeterHexColor(0, state.data.targetDoseKgy),
            },
          };
        case "RESET":
          rng = createSeededRng(seed);
          return {
            clock: 0,
            running: true,
            data: createInitialCobaltIrradiatorData(),
          };
      }
    },
    reset() {
      rng = createSeededRng(seed);
      return {
        clock: 0,
        running: true,
        data: createInitialCobaltIrradiatorData(),
      };
    },
  };
}
