/**
 * Core types & deterministic numerical utilities for apparatus-first 3D & 2D Dual-Modality simulations (V3)
 * Pure TypeScript contracts — no Three.js, no React
 */

/** Dual-Modality Lab view modes: 3D Apparatus, 2D Pedagogical Schematic, or Split Side-by-Side */
export type ApparatusViewModality = "3d" | "2d" | "split";

export function normalizeViewModality(raw?: string | null): ApparatusViewModality {
  if (!raw) return "3d";
  const v = raw.trim().toLowerCase();
  if (v === "2d" || v === "schematic" || v === "so-do") return "2d";
  if (v === "split" || v === "both" || v === "song-song") return "split";
  return "3d";
}

/** Camera preset modes for apparatus viewing */
export type CameraMode =
  | "orbit"          // Free rotation / overview around apparatus
  | "front"          // Front view
  | "back"           // Back view
  | "left"           // Left side
  | "right"          // Right side
  | "top"            // Top-down view
  | "cutaway"        // Cross-section / chamber interior view
  | "exploded"       // Exploded view with parts separated
  | "instrument"     // Point-of-view from microscope / detector / meter screen
  | "measurement";   // View optimized for reading scales & gauges

/** Camera preset specification for any V3 apparatus */
export interface ApparatusCameraSpec<M extends string = string> {
  readonly mode: M;
  readonly label: string;
  readonly badge: string;
  readonly description: string;
  readonly position: readonly [number, number, number];
  readonly target: readonly [number, number, number];
  readonly fov?: number;
  /** Automatically enable cutaway shell visibility when entering this camera preset */
  readonly autoCutaway?: boolean;
  /** Automatically enable exploded assembly separation when entering this camera preset */
  readonly autoExploded?: boolean;
}

/** Apparatus component & Rutherford-V3 part specification */
export interface ApparatusComponent {
  readonly id: string;
  readonly nameVi: string;
  readonly nameEn: string;
  readonly role: string;          // Function in Vietnamese
  readonly roleEn?: string;       // Function in English (optional)
  readonly category:
    | "source"
    | "collimator"
    | "target"
    | "detector"
    | "structure"
    | "measurement"
    | "control";
  /** Short symbol badge for 3D callout pin, e.g. "R", "(1)", "S₁", "B₀" */
  readonly pinCode?: string;
  /** Short callout label displayed on 3D projected pin */
  readonly pinLabel?: string;
  /** CSS hex color for 3D pin border & dot (avoid purple on dark!) */
  readonly pinAccent?: string;
  /** Base 3D world/root coordinate [x, y, z] for projected pin & camera fly-to */
  readonly anchor3D?: readonly [number, number, number];
  /** Translation vector [dx, dy, dz] applied when Exploded View = 1.0 */
  readonly explodedOffset?: readonly [number, number, number];
  /** Relative camera offset [dx, dy, dz] from anchor3D during close-up part inspection */
  readonly inspectCameraOffset?: readonly [number, number, number];
  /** Real-world engineering material & fabrication description */
  readonly materialVi?: string;
  /** Pedagogical counterfactual: what happens if this component is removed or fails? */
  readonly whatIfRemovedVi?: string;
}

export type ApparatusPartSpec = ApparatusComponent;

/** Registry of all apparatus components */
export interface ComponentRegistry {
  readonly components: readonly ApparatusComponent[];
  getById(id: string): ApparatusComponent | undefined;
  getByCategory(category: ApparatusComponent["category"]): readonly ApparatusComponent[];
}

/** Physics state contract — apparatus-agnostic */
export interface PhysicsState<T = unknown> {
  readonly clock: number;         // Simulation time in appropriate units
  readonly running: boolean;
  readonly data: T;               // Physics-specific state
}

/** Physics engine contract */
export interface PhysicsEngine<TState, TAction> {
  readonly initialState: PhysicsState<TState>;
  step(state: PhysicsState<TState>, deltaTime: number): PhysicsState<TState>;
  dispatch(state: PhysicsState<TState>, action: TAction): PhysicsState<TState>;
  reset(): PhysicsState<TState>;
}

/** Measurement data point */
export interface MeasurementPoint {
  readonly timestamp: number;
  readonly label: string;
  readonly value: number;
  readonly unit: string;
}

/** Histogram bin for angular or energy distribution */
export interface HistogramBin {
  readonly angleDeg: number;      // Bin center angle
  readonly count: number;         // Event count
  readonly binWidthDeg: number;   // Bin width
}

/** Multi-channel analyzer (MCA) energy bin */
export interface McaChannelBin {
  readonly channel: number;
  readonly energyKeV: number;
  readonly counts: number;
}

/** Scientific source citation */
export interface ScientificSource {
  readonly label: string;
  readonly url: string;
  readonly citation?: string;
}

/** Bounded control parameter specification */
export interface ParameterSpec {
  readonly min: number;
  readonly max: number;
  readonly step?: number;
  readonly defaultValue: number;
  readonly unit: string;
  readonly label: string;
}

/** Clamp a numeric value strictly to [min, max] */
export function clampParameter(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  return Math.max(min, Math.min(max, value));
}

/** Snap a numeric value to step increments within [min, max] */
export function snapParameter(value: number, spec: ParameterSpec): number {
  const clamped = clampParameter(value, spec.min, spec.max);
  if (!spec.step || spec.step <= 0) return clamped;
  const steps = Math.round((clamped - spec.min) / spec.step);
  const snapped = spec.min + steps * spec.step;
  return Number(clampParameter(snapped, spec.min, spec.max).toFixed(8));
}

/** Standard real-time integration step clamp (60 FPS stability guarantee) */
export function clampSimulationDt(rawDtSec: number): number {
  if (!Number.isFinite(rawDtSec) || rawDtSec < 0) return 0;
  return Math.min(rawDtSec, 0.033);
}

/** Deterministic Mulberry32 PRNG for reproducible scientific tests & Monte Carlo beams */
export interface SeededRng {
  next(): number;
  range(min: number, max: number): number;
  gaussian(mean?: number, stdDev?: number): number;
  poisson(meanLambda: number): number;
}

export function createSeededRng(seed: number): SeededRng {
  let state = (Math.floor(seed) ^ 0x9e3779b9) >>> 0;
  if (state === 0) state = 0x6d2b79f5;

  const next = (): number => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };

  const range = (min: number, max: number): number => min + (max - min) * next();

  const gaussian = (mean = 0, stdDev = 1): number => {
    const u1 = Math.max(1e-12, next());
    const u2 = next();
    const z0 = Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
    return mean + z0 * stdDev;
  };

  const poisson = (meanLambda: number): number => {
    if (!Number.isFinite(meanLambda) || meanLambda <= 0) return 0;
    if (meanLambda > 45) {
      return Math.max(0, Math.round(gaussian(meanLambda, Math.sqrt(meanLambda))));
    }
    const limit = Math.exp(-meanLambda);
    let k = 0;
    let prod = 1;
    do {
      k += 1;
      prod *= Math.max(1e-12, next());
    } while (prod > limit);
    return k - 1;
  };

  return { next, range, gaussian, poisson };
}
