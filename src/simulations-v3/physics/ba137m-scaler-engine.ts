import {
  activityAt,
  halfActivityBracket,
  SGK_25_1_HALF_ACTIVITY,
  SGK_TABLE_25_1,
} from "@/lib/sgk-b25-decay";
import {
  clampSimulationDt,
  createSeededRng,
  type PhysicsEngine,
  type PhysicsState,
  type SeededRng,
} from "../core/types";

export type ScalerSampleMode = "sgk_25_1" | "ba137m_lab";

export const SCALER_TIMESTAMPS_SEC: readonly number[] = SGK_TABLE_25_1.map((r) => r.t);
export const SGK_B25_HALF_LIFE_TOLERANCE_SEC = { min: 38.0, max: 46.0 } as const;
export const BA137M_TRUE_HALF_LIFE_SEC = 153.0;
export const BA137M_INITIAL_ACTIVITY_BQ = 320.0;
export const DEFAULT_GATE_TIME_SEC = 10.0;
export const DEFAULT_BACKGROUND_BQ = 2.0;

export interface ScalerMeasurementRow {
  readonly index: number;
  readonly t: number;
  readonly gateSec: number;
  readonly grossCounts: number;
  readonly backgroundCounts: number;
  readonly poissonSigmaCounts: number;
  readonly netActivityBq: number;
  readonly grossActivityBq: number;
  readonly displayedActivityBq: number;
  readonly sigmaActivityBq: number;
  readonly lnDisplayedH: number;
}

export interface HalfActivityAnalysis {
  readonly initialActivityBq: number;
  readonly halfActivityBq: number;
  readonly bracketFromSec: number;
  readonly bracketToSec: number;
  readonly linearHalfLifeSec: number;
  readonly logInterpolatedHalfLifeSec: number;
  readonly withinSgkTolerance: boolean;
}

export interface LnRegressionPoint {
  readonly t: number;
  readonly lnH: number;
  readonly fittedLnH: number;
}

export interface LnRegressionResult {
  readonly slopePerSec: number;
  readonly interceptLnH: number;
  readonly decayConstantLambda: number;
  readonly fittedInitialBq: number;
  readonly fittedHalfLifeSec: number;
  readonly rSquared: number;
  readonly points: readonly LnRegressionPoint[];
}

export interface CastleParticle {
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly vx: number;
  readonly vy: number;
  readonly vz: number;
  readonly maxY: number;
  readonly minY: number;
  readonly kind: "sample_gamma" | "cosmic_bg";
}

export interface Ba137mScalerStateData {
  readonly mode: ScalerSampleMode;
  readonly gateSec: number;
  readonly backgroundMeasured: boolean;
  readonly backgroundBq: number;
  readonly backgroundCounts: number;
  readonly subtractBackground: boolean;
  readonly samplePlaced: boolean;
  readonly elutionAnimSec: number;
  readonly sampleElapsedSec: number;
  readonly liveClockRunning: boolean;
  readonly nextStepIndex: number;
  readonly currentNetBq: number;
  readonly pulseFlashSec: number;
  readonly rows: readonly ScalerMeasurementRow[];
  readonly particles: readonly CastleParticle[];
}

export type Ba137mScalerAction =
  | { readonly type: "set_mode"; readonly mode: ScalerSampleMode }
  | { readonly type: "measure_background" }
  | { readonly type: "elute_and_place_sample" }
  | { readonly type: "step_next_timestamp" }
  | { readonly type: "acquire_all_timestamps" }
  | { readonly type: "toggle_subtract_background" }
  | { readonly type: "toggle_live_clock" }
  | { readonly type: "reset_all" };

export function computeLnActivityRegression(
  rows: readonly { readonly t: number; readonly h: number }[],
): LnRegressionResult | null {
  const valid = rows.filter((r) => Number.isFinite(r.t) && Number.isFinite(r.h) && r.h > 0);
  if (valid.length < 2) return null;

  const n = valid.length;
  let sumT = 0;
  let sumY = 0;
  for (const pt of valid) {
    sumT += pt.t;
    sumY += Math.log(pt.h);
  }
  const meanT = sumT / n;
  const meanY = sumY / n;

  let sTT = 0;
  let sTY = 0;
  let sYY = 0;
  for (const pt of valid) {
    const dt = pt.t - meanT;
    const dy = Math.log(pt.h) - meanY;
    sTT += dt * dt;
    sTY += dt * dy;
    sYY += dy * dy;
  }
  if (sTT <= 1e-12) return null;

  const slopePerSec = sTY / sTT;
  const interceptLnH = meanY - slopePerSec * meanT;
  const decayConstantLambda = Math.max(1e-9, -slopePerSec);
  const fittedHalfLifeSec = Math.LN2 / decayConstantLambda;
  const fittedInitialBq = Math.exp(interceptLnH);
  const rSquared = sYY > 1e-12 ? Math.max(0, Math.min(1, (sTY * sTY) / (sTT * sYY))) : 1;

  const points: LnRegressionPoint[] = valid.map((pt) => ({
    t: pt.t,
    lnH: Math.log(pt.h),
    fittedLnH: interceptLnH + slopePerSec * pt.t,
  }));

  return {
    slopePerSec,
    interceptLnH,
    decayConstantLambda,
    fittedInitialBq,
    fittedHalfLifeSec,
    rSquared,
    points,
  };
}

export function analyzeHalfActivityFromRows(
  rows: readonly { readonly t: number; readonly h: number }[],
): HalfActivityAnalysis | null {
  if (rows.length < 2) return null;
  const h0 = rows[0].h;
  if (h0 <= 0) return null;
  const halfH = h0 / 2;

  const upperIdx = rows.findIndex((r) => r.h <= halfH);
  if (upperIdx <= 0) return null;

  const left = rows[upperIdx - 1];
  const right = rows[upperIdx];
  const spanH = left.h - right.h;
  if (spanH <= 0) return null;

  const linearHalfLifeSec =
    left.t + ((left.h - halfH) / spanH) * (right.t - left.t);
  const logInterpolatedHalfLifeSec =
    left.h > 0 && right.h > 0
      ? left.t + (Math.log(left.h / halfH) / Math.log(left.h / right.h)) * (right.t - left.t)
      : linearHalfLifeSec;

  return {
    initialActivityBq: h0,
    halfActivityBq: halfH,
    bracketFromSec: left.t,
    bracketToSec: right.t,
    linearHalfLifeSec,
    logInterpolatedHalfLifeSec,
    withinSgkTolerance:
      linearHalfLifeSec >= SGK_B25_HALF_LIFE_TOLERANCE_SEC.min &&
      linearHalfLifeSec <= SGK_B25_HALF_LIFE_TOLERANCE_SEC.max,
  };
}

function buildRowForTimestamp(params: {
  readonly index: number;
  readonly mode: ScalerSampleMode;
  readonly gateSec: number;
  readonly backgroundBq: number;
  readonly subtractBackground: boolean;
  readonly rng: SeededRng;
}): ScalerMeasurementRow {
  const t = SCALER_TIMESTAMPS_SEC[params.index] ?? 0;
  const bgCounts = Math.round(params.backgroundBq * params.gateSec);

  let netActivityBq: number;
  let grossCounts: number;

  if (params.mode === "sgk_25_1") {
    const sgkRow = SGK_TABLE_25_1[params.index];
    netActivityBq = sgkRow ? sgkRow.h : 0;
    grossCounts = Math.round((netActivityBq + params.backgroundBq) * params.gateSec);
  } else {
    const expectedNetBq = activityAt(t, BA137M_TRUE_HALF_LIFE_SEC, BA137M_INITIAL_ACTIVITY_BQ);
    const expectedGrossCounts = (expectedNetBq + params.backgroundBq) * params.gateSec;
    grossCounts = params.rng.poisson(expectedGrossCounts);
    netActivityBq = Math.max(0.5, Number(((grossCounts - bgCounts) / params.gateSec).toFixed(1)));
  }

  const grossActivityBq = Number((grossCounts / params.gateSec).toFixed(1));
  const displayedActivityBq = params.subtractBackground ? netActivityBq : grossActivityBq;
  const poissonSigmaCounts = Number(Math.sqrt(Math.max(1, grossCounts)).toFixed(2));
  const sigmaActivityBq = Number(
    (
      Math.sqrt(Math.max(1, grossCounts + (params.subtractBackground ? bgCounts : 0))) /
      params.gateSec
    ).toFixed(2),
  );

  return {
    index: params.index,
    t,
    gateSec: params.gateSec,
    grossCounts,
    backgroundCounts: bgCounts,
    poissonSigmaCounts,
    netActivityBq,
    grossActivityBq,
    displayedActivityBq,
    sigmaActivityBq,
    lnDisplayedH: Math.log(Math.max(0.1, displayedActivityBq)),
  };
}

function refreshRowsSubtraction(
  rows: readonly ScalerMeasurementRow[],
  subtractBackground: boolean,
): readonly ScalerMeasurementRow[] {
  return rows.map((r) => {
    const displayedActivityBq = subtractBackground ? r.netActivityBq : r.grossActivityBq;
    const sigmaActivityBq = Number(
      (
        Math.sqrt(
          Math.max(1, r.grossCounts + (subtractBackground ? r.backgroundCounts : 0)),
        ) / r.gateSec
      ).toFixed(2),
    );
    return {
      ...r,
      displayedActivityBq,
      sigmaActivityBq,
      lnDisplayedH: Math.log(Math.max(0.1, displayedActivityBq)),
    };
  });
}

function instantaneousNetBq(mode: ScalerSampleMode, tSec: number): number {
  if (mode === "ba137m_lab") {
    return activityAt(Math.max(0, tSec), BA137M_TRUE_HALF_LIFE_SEC, BA137M_INITIAL_ACTIVITY_BQ);
  }
  // Interpolate smoothly along SGK_TABLE_25_1 for visual GM count rate
  if (tSec <= 0) return SGK_TABLE_25_1[0].h;
  const last = SGK_TABLE_25_1[SGK_TABLE_25_1.length - 1];
  if (tSec >= last.t) {
    const bracket = halfActivityBracket();
    return activityAt(tSec, bracket.linearEstimateSeconds, SGK_TABLE_25_1[0].h);
  }
  for (let i = 1; i < SGK_TABLE_25_1.length; i++) {
    const prev = SGK_TABLE_25_1[i - 1];
    const cur = SGK_TABLE_25_1[i];
    if (tSec <= cur.t) {
      const ratio = (tSec - prev.t) / Math.max(1e-6, cur.t - prev.t);
      return prev.h + (cur.h - prev.h) * ratio;
    }
  }
  return SGK_25_1_HALF_ACTIVITY;
}

/** 3D Lead Castle center coordinates on bench */
export const LEAD_CASTLE_POS_3D = { x: -0.15, planchetY: 0.42, gmWindowY: 1.18, z: 0 } as const;

function createInitialStateData(mode: ScalerSampleMode = "sgk_25_1"): Ba137mScalerStateData {
  return {
    mode,
    gateSec: DEFAULT_GATE_TIME_SEC,
    backgroundMeasured: true,
    backgroundBq: DEFAULT_BACKGROUND_BQ,
    backgroundCounts: Math.round(DEFAULT_BACKGROUND_BQ * DEFAULT_GATE_TIME_SEC),
    subtractBackground: true,
    samplePlaced: true,
    elutionAnimSec: 0,
    sampleElapsedSec: 0,
    liveClockRunning: false,
    nextStepIndex: 1,
    currentNetBq: mode === "sgk_25_1" ? SGK_TABLE_25_1[0].h : BA137M_INITIAL_ACTIVITY_BQ,
    pulseFlashSec: 0,
    rows: [],
    particles: [],
  };
}

export function createBa137mScalerEngine(
  seed = 20260252,
): PhysicsEngine<Ba137mScalerStateData, Ba137mScalerAction> {
  let rng: SeededRng = createSeededRng(seed);

  const seedFirstRow = (base: Ba137mScalerStateData): Ba137mScalerStateData => {
    const row0 = buildRowForTimestamp({
      index: 0,
      mode: base.mode,
      gateSec: base.gateSec,
      backgroundBq: base.backgroundBq,
      subtractBackground: base.subtractBackground,
      rng,
    });
    return {
      ...base,
      rows: [row0],
      nextStepIndex: 1,
      currentNetBq: row0.netActivityBq,
    };
  };

  const initialState: PhysicsState<Ba137mScalerStateData> = {
    clock: 0,
    running: true,
    data: seedFirstRow(createInitialStateData("sgk_25_1")),
  };

  return {
    initialState,

    step(state, deltaTime) {
      const dt = clampSimulationDt(deltaTime);
      if (!state.running || dt <= 0) return state;

      const d = state.data;
      let sampleElapsedSec = d.sampleElapsedSec;
      let rows = d.rows;
      let nextStepIndex = d.nextStepIndex;

      // In live clock mode, advance time at 12x laboratory speed to watch 360 s in 30 s
      if (d.liveClockRunning && d.samplePlaced) {
        sampleElapsedSec = Math.min(360, sampleElapsedSec + dt * 12);
        while (
          nextStepIndex < SCALER_TIMESTAMPS_SEC.length &&
          sampleElapsedSec >= SCALER_TIMESTAMPS_SEC[nextStepIndex]
        ) {
          const newRow = buildRowForTimestamp({
            index: nextStepIndex,
            mode: d.mode,
            gateSec: d.gateSec,
            backgroundBq: d.backgroundBq,
            subtractBackground: d.subtractBackground,
            rng,
          });
          rows = [...rows, newRow];
          nextStepIndex += 1;
        }
      }

      const currentNetBq = d.samplePlaced
        ? Number(instantaneousNetBq(d.mode, sampleElapsedSec).toFixed(1))
        : 0;

      // Update sample gamma/IC-electron & cosmic background particles
      const nextParticles: CastleParticle[] = [];
      let gmHitThisFrame = false;

      for (const p of d.particles) {
        const nx = p.x + p.vx * dt;
        const ny = p.y + p.vy * dt;
        const nz = p.z + p.vz * dt;
        if (p.kind === "sample_gamma") {
          if (ny >= p.maxY) {
            gmHitThisFrame = true;
            continue;
          }
          nextParticles.push({ ...p, x: nx, y: ny, z: nz });
        } else {
          if (ny <= p.minY) {
            if (Math.hypot(nx - LEAD_CASTLE_POS_3D.x, nz) < 0.22) {
              gmHitThisFrame = true;
            }
            continue;
          }
          nextParticles.push({ ...p, x: nx, y: ny, z: nz });
        }
      }

      // Spawn upward gamma/electron rays from sample planchet into GM window
      if (d.samplePlaced && currentNetBq > 0) {
        const expectedGammas = Math.min(4.5, (currentNetBq / 45) * dt * 28);
        const spawnGammas = rng.poisson(expectedGammas);
        for (let i = 0; i < spawnGammas && nextParticles.length < 96; i++) {
          nextParticles.push({
            x: LEAD_CASTLE_POS_3D.x + rng.range(-0.14, 0.14),
            y: LEAD_CASTLE_POS_3D.planchetY + 0.04,
            z: rng.range(-0.14, 0.14),
            vx: rng.range(-0.22, 0.22),
            vy: rng.range(1.9, 2.7),
            vz: rng.range(-0.22, 0.22),
            maxY: LEAD_CASTLE_POS_3D.gmWindowY,
            minY: 0,
            kind: "sample_gamma",
          });
        }
      }

      // Spawn natural cosmic-ray tracks from above; most stop on thick lead shield roof
      if (rng.next() < dt * 7.5 && nextParticles.length < 110) {
        const cx = rng.range(-1.35, 1.05);
        const cz = rng.range(-0.85, 0.85);
        const hitsCastleRoof = Math.hypot(cx - LEAD_CASTLE_POS_3D.x, cz) < 0.62;
        const penetratesLead = rng.next() < 0.12;
        const minY =
          hitsCastleRoof && !penetratesLead
            ? 1.95
            : hitsCastleRoof
              ? LEAD_CASTLE_POS_3D.gmWindowY
              : 0.08;
        nextParticles.push({
          x: cx,
          y: 3.15,
          z: cz,
          vx: rng.range(-0.15, 0.15),
          vy: rng.range(-3.4, -2.5),
          vz: rng.range(-0.15, 0.15),
          maxY: 3.2,
          minY,
          kind: "cosmic_bg",
        });
      }

      const nextFlash = gmHitThisFrame ? 0.12 : Math.max(0, d.pulseFlashSec - dt);
      const nextElution = Math.max(0, d.elutionAnimSec - dt);

      return {
        clock: state.clock + dt,
        running: state.running,
        data: {
          ...d,
          sampleElapsedSec,
          liveClockRunning: sampleElapsedSec >= 360 ? false : d.liveClockRunning,
          rows,
          nextStepIndex,
          currentNetBq,
          pulseFlashSec: nextFlash,
          elutionAnimSec: nextElution,
          particles: nextParticles,
        },
      };
    },

    dispatch(state, action) {
      const d = state.data;
      switch (action.type) {
        case "set_mode": {
          rng = createSeededRng(seed);
          return {
            ...state,
            data: seedFirstRow(createInitialStateData(action.mode)),
          };
        }
        case "measure_background": {
          const bgCounts =
            d.mode === "sgk_25_1"
              ? Math.round(DEFAULT_BACKGROUND_BQ * d.gateSec)
              : rng.poisson(DEFAULT_BACKGROUND_BQ * d.gateSec);
          const bgBq = Number((bgCounts / d.gateSec).toFixed(1));
          return {
            ...state,
            data: {
              ...d,
              backgroundMeasured: true,
              backgroundCounts: bgCounts,
              backgroundBq: bgBq,
            },
          };
        }
        case "elute_and_place_sample": {
          rng = createSeededRng(seed);
          const fresh = seedFirstRow({
            ...createInitialStateData(d.mode),
            subtractBackground: d.subtractBackground,
            backgroundBq: d.backgroundBq,
            backgroundCounts: d.backgroundCounts,
            elutionAnimSec: 0.9,
          });
          return { ...state, data: fresh };
        }
        case "step_next_timestamp": {
          if (!d.samplePlaced || d.nextStepIndex >= SCALER_TIMESTAMPS_SEC.length) {
            return state;
          }
          const newRow = buildRowForTimestamp({
            index: d.nextStepIndex,
            mode: d.mode,
            gateSec: d.gateSec,
            backgroundBq: d.backgroundBq,
            subtractBackground: d.subtractBackground,
            rng,
          });
          const nextIdx = d.nextStepIndex + 1;
          return {
            ...state,
            data: {
              ...d,
              rows: [...d.rows, newRow],
              nextStepIndex: nextIdx,
              sampleElapsedSec: newRow.t,
              currentNetBq: newRow.netActivityBq,
              pulseFlashSec: 0.14,
            },
          };
        }
        case "acquire_all_timestamps": {
          rng = createSeededRng(seed);
          const allRows: ScalerMeasurementRow[] = [];
          for (let i = 0; i < SCALER_TIMESTAMPS_SEC.length; i++) {
            allRows.push(
              buildRowForTimestamp({
                index: i,
                mode: d.mode,
                gateSec: d.gateSec,
                backgroundBq: d.backgroundBq,
                subtractBackground: d.subtractBackground,
                rng,
              }),
            );
          }
          const last = allRows[allRows.length - 1];
          return {
            ...state,
            data: {
              ...d,
              samplePlaced: true,
              liveClockRunning: false,
              rows: allRows,
              nextStepIndex: SCALER_TIMESTAMPS_SEC.length,
              sampleElapsedSec: last.t,
              currentNetBq: last.netActivityBq,
            },
          };
        }
        case "toggle_subtract_background": {
          const nextSub = !d.subtractBackground;
          return {
            ...state,
            data: {
              ...d,
              subtractBackground: nextSub,
              rows: refreshRowsSubtraction(d.rows, nextSub),
            },
          };
        }
        case "toggle_live_clock":
          return {
            ...state,
            data: { ...d, liveClockRunning: !d.liveClockRunning },
          };
        case "reset_all":
          rng = createSeededRng(seed);
          return {
            clock: 0,
            running: true,
            data: seedFirstRow(createInitialStateData(d.mode)),
          };
      }
    },

    reset() {
      rng = createSeededRng(seed);
      return {
        clock: 0,
        running: true,
        data: seedFirstRow(createInitialStateData("sgk_25_1")),
      };
    },
  };
}
