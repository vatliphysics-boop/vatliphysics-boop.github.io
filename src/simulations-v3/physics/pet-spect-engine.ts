import {
  clampParameter,
  clampSimulationDt,
  createSeededRng,
  type PhysicsEngine,
  type PhysicsState,
  type SeededRng,
} from "../core/types";

export type NuclearMedicineMode = "pet_coincidence" | "spect_collimator" | "targeted_therapy";
export type MedicalIsotopeId = "F18" | "Tc99m" | "I131" | "Ra223";

export interface MedicalIsotopeSpec {
  readonly id: MedicalIsotopeId;
  readonly symbolVi: string;
  readonly tracerNameVi: string;
  readonly halfLifeMinutes: number;
  readonly halfLifeDisplayVi: string;
  readonly primaryEnergyKeV: number;
  readonly emissionLabelVi: string;
  readonly tissueRangeMm: number;
}

export const PET_RING_MODULE_COUNT = 28;
export const PET_BORE_RADIUS_M = 0.42; // 84 cm clinical PET detector ring diameter
export const PET_COINCIDENCE_WINDOW_NS = 5.0;
export const SPECT_COLLIMATOR_HALF_ANGLE_DEG = 4.5;
export const RECON_GRID_DIM = 12;

export const MEDICAL_ISOTOPE_SPECS: Readonly<Record<MedicalIsotopeId, MedicalIsotopeSpec>> = {
  F18: {
    id: "F18",
    symbolVi: "¹⁸F",
    tracerNameVi: "¹⁸F-FDG (Fluorodeoxyglucose)",
    halfLifeMinutes: 110,
    halfLifeDisplayVi: "110 phút",
    primaryEnergyKeV: 511,
    emissionLabelVi: "β⁺ hủy cặp e⁻ → 2γ × 511 keV (180°)",
    tissueRangeMm: 1.1,
  },
  Tc99m: {
    id: "Tc99m",
    symbolVi: "⁹⁹ᵐTc",
    tracerNameVi: "⁹⁹ᵐTc-Pertechnetate / MDP",
    halfLifeMinutes: 360,
    halfLifeDisplayVi: "6,0 giờ",
    primaryEnergyKeV: 140,
    emissionLabelVi: "Đồng phân γ đơn năng 140 keV (không phát β⁻)",
    tissueRangeMm: 85.0,
  },
  I131: {
    id: "I131",
    symbolVi: "¹³¹I",
    tracerNameVi: "Natri Iodide ¹³¹I (Tuyến giáp)",
    halfLifeMinutes: 8.02 * 1440,
    halfLifeDisplayVi: "8,02 ngày",
    primaryEnergyKeV: 606,
    emissionLabelVi: "Hạt β⁻ hủy mô đích (~1–2 mm) + γ 364 keV",
    tissueRangeMm: 1.5,
  },
  Ra223: {
    id: "Ra223",
    symbolVi: "²²³Ra",
    tracerNameVi: "²²³RaCl₂ (Xạ trị đích di căn xương)",
    halfLifeMinutes: 11.43 * 1440,
    halfLifeDisplayVi: "11,43 ngày",
    primaryEnergyKeV: 5780,
    emissionLabelVi: "Hạt α năng lượng cao, quãng chạy < 0,1 mm (2–10 tế bào)",
    tissueRangeMm: 0.07,
  },
};

export interface PetCoincidenceLorEvent {
  readonly sourceXY: readonly [number, number];
  readonly hitA: readonly [number, number];
  readonly hitB: readonly [number, number];
  readonly dirA: readonly [number, number];
  readonly dirB: readonly [number, number];
  readonly moduleA: number;
  readonly moduleB: number;
  readonly deltaTimeNs: number;
  readonly isTrueCoincidence: boolean;
  readonly energyKeV: 511;
  readonly openingAngleDeg: 180;
}

export interface SpectRaySample {
  readonly originXY: readonly [number, number];
  readonly endXY: readonly [number, number];
  readonly accepted: boolean;
  readonly angularDeviationDeg: number;
}

export interface PetSpectData {
  readonly mode: NuclearMedicineMode;
  readonly isotopeId: MedicalIsotopeId;
  readonly couchOffsetMm: number; // [-260, +260], 0 mm aligns lesion inside detector plane
  readonly injectedActivityMbq: number;
  readonly elapsedMinutes: number;
  readonly remainingActivityMbq: number;
  readonly gantryAngleDeg: number;
  readonly coincidenceCount: number;
  readonly lastDeltaTimeNs: number;
  readonly activeModules: readonly [number, number] | null;
  readonly recentLors: readonly PetCoincidenceLorEvent[];
  readonly spectAcceptedCount: number;
  readonly spectRejectedObliqueCount: number;
  readonly recentSpectRays: readonly SpectRaySample[];
  readonly tumorDoseGy: number;
  readonly healthyTissueDoseGy: number;
  readonly reconGrid: readonly number[]; // 12 x 12 normalized/accumulated clinical slice
  readonly contrastSnr: number;
}

export type PetSpectAction =
  | { readonly type: "SET_MODE"; readonly mode: NuclearMedicineMode }
  | { readonly type: "SET_ISOTOPE"; readonly isotopeId: MedicalIsotopeId }
  | { readonly type: "SET_COUCH_OFFSET_MM"; readonly offsetMm: number }
  | { readonly type: "SET_INJECTED_ACTIVITY_MBQ"; readonly activityMbq: number }
  | { readonly type: "SET_ELAPSED_MINUTES"; readonly minutes: number }
  | { readonly type: "CLEAR_ACQUISITION" }
  | { readonly type: "RESET" };

/** Exact exponential radioactive decay A(t) = A0 * 2^(-t / T_1/2) */
export function computeIsotopeRemainingActivityMbq(
  initialMbq: number,
  elapsedMinutes: number,
  isotopeId: MedicalIsotopeId,
): number {
  const a0 = Math.max(0, initialMbq);
  const t = Math.max(0, elapsedMinutes);
  const halfLife = MEDICAL_ISOTOPE_SPECS[isotopeId].halfLifeMinutes;
  return a0 * Math.pow(2, -t / halfLife);
}

/** Exact 180° back-to-back 511 keV e+e- annihilation ray-ring intersection & TOF Δt */
export function computePetCoincidenceLor(
  sourceXY: readonly [number, number],
  phiRad: number,
  ringRadiusM = PET_BORE_RADIUS_M,
): PetCoincidenceLorEvent {
  const maxR = ringRadiusM * 0.88;
  const r0 = Math.hypot(sourceXY[0], sourceXY[1]);
  const scale = r0 > maxR && r0 > 0 ? maxR / r0 : 1;
  const sx = sourceXY[0] * scale;
  const sy = sourceXY[1] * scale;

  const ux = Math.cos(phiRad);
  const uy = Math.sin(phiRad);

  const b = sx * ux + sy * uy;
  const c = sx * sx + sy * sy - ringRadiusM * ringRadiusM;
  const disc = Math.max(0, b * b - c);
  const root = Math.sqrt(disc);

  const distA = Math.max(0, -b + root);
  const distB = Math.max(0, b + root);

  const hitAX = sx + distA * ux;
  const hitAY = sy + distA * uy;
  const hitBX = sx - distB * ux;
  const hitBY = sy - distB * uy;

  const angleToModule = (x: number, y: number): number => {
    const ang = Math.atan2(y, x);
    const norm = ang < 0 ? ang + Math.PI * 2 : ang;
    return Math.floor((norm / (Math.PI * 2)) * PET_RING_MODULE_COUNT) % PET_RING_MODULE_COUNT;
  };

  // Speed of light in vacuum/air c = 0.299792458 m/ns
  const deltaTimeNs = Math.abs(distA - distB) / 0.299792458;

  return {
    sourceXY: [sx, sy],
    hitA: [hitAX, hitAY],
    hitB: [hitBX, hitBY],
    dirA: [ux, uy],
    dirB: [-ux, -uy],
    moduleA: angleToModule(hitAX, hitAY),
    moduleB: angleToModule(hitBX, hitBY),
    deltaTimeNs: Number(deltaTimeNs.toFixed(3)),
    isTrueCoincidence: deltaTimeNs < PET_COINCIDENCE_WINDOW_NS,
    energyKeV: 511,
    openingAngleDeg: 180,
  };
}

/** Lead parallel-hole collimator acceptance filter for 140 keV 99mTc gamma camera */
export function evaluateSpectCollimatorRay(
  photonAngleRad: number,
  cameraNormalRad: number,
  acceptanceHalfAngleDeg = SPECT_COLLIMATOR_HALF_ANGLE_DEG,
): { readonly accepted: boolean; readonly angularDeviationDeg: number } {
  let diff = photonAngleRad - cameraNormalRad;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  const angularDeviationDeg = Math.abs((diff * 180) / Math.PI);
  return {
    accepted: angularDeviationDeg <= acceptanceHalfAngleDeg,
    angularDeviationDeg: Number(angularDeviationDeg.toFixed(2)),
  };
}

function accumulateLineIntoGrid(
  grid: number[],
  p0: readonly [number, number],
  p1: readonly [number, number],
  ringRadiusM: number,
  weight: number,
): void {
  const fovHalf = ringRadiusM * 0.62;
  const steps = 20;
  for (let s = 0; s <= steps; s++) {
    const u = s / steps;
    const x = p0[0] + (p1[0] - p0[0]) * u;
    const y = p0[1] + (p1[1] - p0[1]) * u;
    const gx = Math.floor(((x + fovHalf) / (2 * fovHalf)) * RECON_GRID_DIM);
    const gy = Math.floor(((y + fovHalf) / (2 * fovHalf)) * RECON_GRID_DIM);
    if (gx >= 0 && gx < RECON_GRID_DIM && gy >= 0 && gy < RECON_GRID_DIM) {
      grid[gy * RECON_GRID_DIM + gx] += weight;
    }
  }
}

function computeGridSnr(grid: readonly number[]): number {
  let maxVal = 0;
  let sum = 0;
  for (const v of grid) {
    if (v > maxVal) maxVal = v;
    sum += v;
  }
  const mean = sum / Math.max(1, grid.length);
  if (mean <= 1e-6) return 0;
  return Number((maxVal / Math.sqrt(mean + 1)).toFixed(2));
}

export function createInitialPetSpectData(): PetSpectData {
  const isotopeId: MedicalIsotopeId = "F18";
  const injectedActivityMbq = 360;
  const elapsedMinutes = 30;
  return {
    mode: "pet_coincidence",
    isotopeId,
    couchOffsetMm: 0,
    injectedActivityMbq,
    elapsedMinutes,
    remainingActivityMbq: Number(
      computeIsotopeRemainingActivityMbq(injectedActivityMbq, elapsedMinutes, isotopeId).toFixed(1),
    ),
    gantryAngleDeg: 35,
    coincidenceCount: 0,
    lastDeltaTimeNs: 0.42,
    activeModules: null,
    recentLors: [],
    spectAcceptedCount: 0,
    spectRejectedObliqueCount: 0,
    recentSpectRays: [],
    tumorDoseGy: 0,
    healthyTissueDoseGy: 0,
    reconGrid: new Array<number>(RECON_GRID_DIM * RECON_GRID_DIM).fill(0),
    contrastSnr: 0,
  };
}

export function stepPetSpectData(
  prev: PetSpectData,
  rawDtSec: number,
  rng: SeededRng,
): PetSpectData {
  const dt = clampSimulationDt(rawDtSec);
  if (dt <= 0) return prev;

  const remainingActivityMbq = computeIsotopeRemainingActivityMbq(
    prev.injectedActivityMbq,
    prev.elapsedMinutes,
    prev.isotopeId,
  );

  // Axial alignment factor: sensitivity peaks when lesion on sliding couch is centered in gantry bore (|offset| < 90 mm)
  const axialAlignment = Math.exp(-Math.pow(prev.couchOffsetMm / 105, 2));
  const lesionCenterM: readonly [number, number] = [0.068, 0.048];
  const nextGrid = [...prev.reconGrid];

  if (prev.mode === "pet_coincidence") {
    const meanEvents = Math.max(0.2, (remainingActivityMbq / 120) * axialAlignment * 28 * dt);
    const nEvents = Math.min(8, rng.poisson(meanEvents));
    const newLors: PetCoincidenceLorEvent[] = [];
    let coincidenceCount = prev.coincidenceCount;
    let lastDeltaTimeNs = prev.lastDeltaTimeNs;
    let activeModules = prev.activeModules;

    for (let i = 0; i < nEvents; i++) {
      // 82% emissions from FDG-avid hypermetabolic lesion, 18% physiological background torso
      const isLesion = rng.next() < 0.82;
      const sx = isLesion
        ? lesionCenterM[0] + rng.gaussian(0, 0.016)
        : rng.gaussian(0, 0.095);
      const sy = isLesion
        ? lesionCenterM[1] + rng.gaussian(0, 0.016)
        : rng.gaussian(0, 0.075);
      const phi = rng.range(0, Math.PI * 2);
      const lor = computePetCoincidenceLor([sx, sy], phi, PET_BORE_RADIUS_M);
      if (lor.isTrueCoincidence) {
        coincidenceCount += 1;
        lastDeltaTimeNs = lor.deltaTimeNs;
        activeModules = [lor.moduleA, lor.moduleB];
        newLors.push(lor);
        accumulateLineIntoGrid(nextGrid, lor.hitA, lor.hitB, PET_BORE_RADIUS_M, isLesion ? 1.25 : 0.25);
      }
    }

    const mergedLors = [...newLors, ...prev.recentLors].slice(0, 14);
    return {
      ...prev,
      remainingActivityMbq: Number(remainingActivityMbq.toFixed(1)),
      coincidenceCount,
      lastDeltaTimeNs,
      activeModules,
      recentLors: mergedLors,
      reconGrid: nextGrid,
      contrastSnr: computeGridSnr(nextGrid),
    };
  }

  if (prev.mode === "spect_collimator") {
    const gantryAngleDeg = (prev.gantryAngleDeg + 28 * dt) % 360;
    const camRad = (gantryAngleDeg * Math.PI) / 180;
    // Camera head sits at radius 0.34 m looking inward along (-cos(camRad), -sin(camRad)) -> photon must travel outward along +camRad
    const nPhotons = Math.min(14, Math.max(2, rng.poisson((remainingActivityMbq / 75) * axialAlignment * 45 * dt)));
    let accepted = prev.spectAcceptedCount;
    let rejected = prev.spectRejectedObliqueCount;
    const rays: SpectRaySample[] = [];

    for (let i = 0; i < nPhotons; i++) {
      const isOrganUptake = rng.next() < 0.85;
      const ox = isOrganUptake ? lesionCenterM[0] + rng.gaussian(0, 0.02) : rng.gaussian(0, 0.08);
      const oy = isOrganUptake ? lesionCenterM[1] + rng.gaussian(0, 0.02) : rng.gaussian(0, 0.07);
      // Sample rays headed roughly toward the gamma camera hemisphere to illustrate parallel acceptance vs oblique septum absorption
      const photonRad = camRad + rng.range(-0.62, 0.62);
      const check = evaluateSpectCollimatorRay(photonRad, camRad, SPECT_COLLIMATOR_HALF_ANGLE_DEG);
      const hitDist = check.accepted ? 0.36 : 0.27;
      const ex = ox + Math.cos(photonRad) * hitDist;
      const ey = oy + Math.sin(photonRad) * hitDist;
      rays.push({
        originXY: [ox, oy],
        endXY: [ex, ey],
        accepted: check.accepted,
        angularDeviationDeg: check.angularDeviationDeg,
      });
      if (check.accepted) {
        accepted += 1;
        accumulateLineIntoGrid(
          nextGrid,
          [ox - Math.cos(camRad) * 0.16, oy - Math.sin(camRad) * 0.16],
          [ox + Math.cos(camRad) * 0.16, oy + Math.sin(camRad) * 0.16],
          PET_BORE_RADIUS_M,
          1.4,
        );
      } else {
        rejected += 1;
      }
    }

    return {
      ...prev,
      remainingActivityMbq: Number(remainingActivityMbq.toFixed(1)),
      gantryAngleDeg: Number(gantryAngleDeg.toFixed(1)),
      spectAcceptedCount: accepted,
      spectRejectedObliqueCount: rejected,
      recentSpectRays: [...rays, ...prev.recentSpectRays].slice(0, 16),
      reconGrid: nextGrid,
      contrastSnr: computeGridSnr(nextGrid),
    };
  }

  // Mode 3: Targeted Radionuclide Therapy (I-131 beta- or Ra-223 alpha)
  const isAlpha = prev.isotopeId === "Ra223";
  const tumorDoseRateGyPerSec = (remainingActivityMbq / 300) * (isAlpha ? 4.8 : 2.9);
  const healthyLeakRatio = isAlpha ? 0.012 : 0.048; // Short range spares surrounding healthy cells!
  const tumorDoseGy = prev.tumorDoseGy + tumorDoseRateGyPerSec * dt;
  const healthyTissueDoseGy = prev.healthyTissueDoseGy + tumorDoseRateGyPerSec * healthyLeakRatio * dt;

  // Deposit localized dose right into the lesion cell in heatmap
  accumulateLineIntoGrid(
    nextGrid,
    [lesionCenterM[0] - 0.01, lesionCenterM[1] - 0.01],
    [lesionCenterM[0] + 0.01, lesionCenterM[1] + 0.01],
    PET_BORE_RADIUS_M,
    2.2 * dt * 15,
  );

  return {
    ...prev,
    remainingActivityMbq: Number(remainingActivityMbq.toFixed(1)),
    tumorDoseGy: Number(tumorDoseGy.toFixed(2)),
    healthyTissueDoseGy: Number(healthyTissueDoseGy.toFixed(3)),
    reconGrid: nextGrid,
    contrastSnr: computeGridSnr(nextGrid),
  };
}

export function createPetSpectEngine(seed = 20261224): PhysicsEngine<PetSpectData, PetSpectAction> {
  let rng = createSeededRng(seed);
  const initialState: PhysicsState<PetSpectData> = {
    clock: 0,
    running: true,
    data: createInitialPetSpectData(),
  };

  const defaultIsotopeForMode = (mode: NuclearMedicineMode): MedicalIsotopeId => {
    if (mode === "pet_coincidence") return "F18";
    if (mode === "spect_collimator") return "Tc99m";
    return "I131";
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
        data: stepPetSpectData(state.data, dt, rng),
      };
    },
    dispatch(state, action) {
      switch (action.type) {
        case "SET_MODE": {
          const iso = defaultIsotopeForMode(action.mode);
          const rem = computeIsotopeRemainingActivityMbq(
            state.data.injectedActivityMbq,
            state.data.elapsedMinutes,
            iso,
          );
          return {
            ...state,
            data: {
              ...state.data,
              mode: action.mode,
              isotopeId: iso,
              remainingActivityMbq: Number(rem.toFixed(1)),
              reconGrid: new Array<number>(RECON_GRID_DIM * RECON_GRID_DIM).fill(0),
              contrastSnr: 0,
            },
          };
        }
        case "SET_ISOTOPE": {
          const rem = computeIsotopeRemainingActivityMbq(
            state.data.injectedActivityMbq,
            state.data.elapsedMinutes,
            action.isotopeId,
          );
          return {
            ...state,
            data: {
              ...state.data,
              isotopeId: action.isotopeId,
              remainingActivityMbq: Number(rem.toFixed(1)),
            },
          };
        }
        case "SET_COUCH_OFFSET_MM": {
          const v = clampParameter(action.offsetMm, -260, 260);
          return {
            ...state,
            data: { ...state.data, couchOffsetMm: v },
          };
        }
        case "SET_INJECTED_ACTIVITY_MBQ": {
          const v = clampParameter(action.activityMbq, 80, 600);
          const rem = computeIsotopeRemainingActivityMbq(v, state.data.elapsedMinutes, state.data.isotopeId);
          return {
            ...state,
            data: {
              ...state.data,
              injectedActivityMbq: v,
              remainingActivityMbq: Number(rem.toFixed(1)),
            },
          };
        }
        case "SET_ELAPSED_MINUTES": {
          const v = clampParameter(action.minutes, 0, 720);
          const rem = computeIsotopeRemainingActivityMbq(
            state.data.injectedActivityMbq,
            v,
            state.data.isotopeId,
          );
          return {
            ...state,
            data: {
              ...state.data,
              elapsedMinutes: v,
              remainingActivityMbq: Number(rem.toFixed(1)),
            },
          };
        }
        case "CLEAR_ACQUISITION":
          return {
            ...state,
            data: {
              ...state.data,
              coincidenceCount: 0,
              spectAcceptedCount: 0,
              spectRejectedObliqueCount: 0,
              tumorDoseGy: 0,
              healthyTissueDoseGy: 0,
              recentLors: [],
              recentSpectRays: [],
              reconGrid: new Array<number>(RECON_GRID_DIM * RECON_GRID_DIM).fill(0),
              contrastSnr: 0,
            },
          };
        case "RESET":
          rng = createSeededRng(seed);
          return {
            clock: 0,
            running: true,
            data: createInitialPetSpectData(),
          };
      }
    },
    reset() {
      rng = createSeededRng(seed);
      return {
        clock: 0,
        running: true,
        data: createInitialPetSpectData(),
      };
    },
  };
}
