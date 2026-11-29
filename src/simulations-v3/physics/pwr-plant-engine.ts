import {
  clampParameter,
  clampSimulationDt,
  type ParameterSpec,
  type PhysicsEngine,
  type PhysicsState,
} from "../core/types";

export type PwrFocusMode = "energy_chain" | "reactor_control";

export interface PwrLoopIsolationMetrics {
  readonly loop1RadioactiveBqPerMl: number;
  readonly loop2RadioactiveBqPerMl: 0;
  readonly loop3RadioactiveBqPerMl: 0;
}

export interface PwrPlantData {
  readonly commandedRodPct: number;
  readonly rodInsertionPct: number;
  readonly coolantPumpPct: number;
  readonly gridDemandMw: number;
  readonly autoRegulate: boolean;
  readonly scramActive: boolean;
  readonly scramDropDurationSec: number;
  readonly kEff: number;
  readonly reactivityPcm: number;
  readonly neutronFluxNorm: number;
  readonly decayHeatFrac: number;
  readonly coreTempC: number;
  readonly loop1ColdLegC: number;
  readonly loop1HotLegC: number;
  readonly pressurizerMpa: number;
  readonly saturationTempC: number;
  readonly subcoolingMarginC: number;
  readonly loop1Phase: "liquid";
  readonly loop2SteamMpa: number;
  readonly loop2SteamTempC: number;
  readonly turbineRpm: number;
  readonly nuclearPowerMw: number;
  readonly thermalTransferMw: number;
  readonly mechanicalShaftMw: number;
  readonly electricalOutputMw: number;
  readonly rejectedHeatMw: number;
  readonly loop3InletC: number;
  readonly loop3OutletC: number;
  readonly loopIsolation: PwrLoopIsolationMetrics;
}

export type PwrPlantAction =
  | { readonly type: "SET_ROD_INSERTION"; readonly value: number }
  | { readonly type: "SET_COOLANT_PUMP"; readonly value: number }
  | { readonly type: "SET_GRID_DEMAND"; readonly value: number }
  | { readonly type: "SET_AUTO_REGULATE"; readonly enabled: boolean }
  | { readonly type: "TRIGGER_SCRAM" }
  | { readonly type: "RESET_SCRAM" }
  | { readonly type: "SET_RUNNING"; readonly running: boolean }
  | { readonly type: "RESET" };

export const PWR_PARAM_SPECS: Readonly<Record<"rodInsertionPct" | "coolantPumpPct" | "gridDemandMw", ParameterSpec>> = {
  rodInsertionPct: {
    min: 0,
    max: 100,
    step: 1,
    defaultValue: 50,
    unit: "%",
    label: "Độ hạ thanh điều khiển B₄C / Cd",
  },
  coolantPumpPct: {
    min: 50,
    max: 120,
    step: 5,
    defaultValue: 100,
    unit: "%",
    label: "Lưu lượng bơm tuần hoàn Vòng 1",
  },
  gridDemandMw: {
    min: 300,
    max: 1100,
    step: 50,
    defaultValue: 1000,
    unit: "MWₑ",
    label: "Phụ tải lưới điện yêu cầu",
  },
};

/** Saturation temperature of water (°C) near 15.5 MPa (IAPWS-IF97 linearized around 14–17 MPa) */
export function computeWaterSaturationTempC(pressureMpa: number): number {
  const p = clampParameter(pressureMpa, 12.0, 17.5);
  return 344.79 + 4.92 * (p - 15.5);
}

/** Control rod + negative Doppler/moderator temperature feedback reactivity (Δk/k) */
export function computePwrReactivity(rodInsertionPct: number, coreTempC: number): {
  readonly rho: number;
  readonly kEff: number;
  readonly reactivityPcm: number;
} {
  const rod = clampParameter(rodInsertionPct, 0, 100);
  // S-curve / differential worth: symmetric around 50% critical bank, deep shutdown worth above 50%
  const deltaRod = 50 - rod;
  const rodSlope = deltaRod >= 0 ? 0.00145 : 0.00275;
  const rodRho = deltaRod * rodSlope;
  // Negative fuel Doppler + moderator density feedback stabilizes core
  const tempRho = -0.00024 * (coreTempC - 307.5);
  const rho = clampParameter(rodRho + tempRho, -0.18, 0.085);
  const kEff = clampParameter(1 / (1 - rho), 0.84, 1.09);
  const reactivityPcm = Math.round(((kEff - 1) / kEff) * 100000);
  return { rho, kEff, reactivityPcm };
}

export function createInitialPwrPlantData(): PwrPlantData {
  const pressurizerMpa = 15.5;
  const saturationTempC = computeWaterSaturationTempC(pressurizerMpa);
  const loop1ColdLegC = 290.0;
  const loop1HotLegC = 325.0;
  const coreTempC = 307.5;
  const { kEff, reactivityPcm } = computePwrReactivity(50, coreTempC);
  return {
    commandedRodPct: 50,
    rodInsertionPct: 50,
    coolantPumpPct: 100,
    gridDemandMw: 1000,
    autoRegulate: true,
    scramActive: false,
    scramDropDurationSec: 0,
    kEff,
    reactivityPcm,
    neutronFluxNorm: 1.0,
    decayHeatFrac: 0.065,
    coreTempC,
    loop1ColdLegC,
    loop1HotLegC,
    pressurizerMpa,
    saturationTempC,
    subcoolingMarginC: Number((saturationTempC - loop1HotLegC).toFixed(2)),
    loop1Phase: "liquid",
    loop2SteamMpa: 6.8,
    loop2SteamTempC: 283.8,
    turbineRpm: 1500,
    nuclearPowerMw: 3000,
    thermalTransferMw: 3000,
    mechanicalShaftMw: 1030,
    electricalOutputMw: 1000,
    rejectedHeatMw: 1970,
    loop3InletC: 24.0,
    loop3OutletC: 33.8,
    loopIsolation: {
      loop1RadioactiveBqPerMl: 42000,
      loop2RadioactiveBqPerMl: 0,
      loop3RadioactiveBqPerMl: 0,
    },
  };
}

export function stepPwrPlantData(prev: PwrPlantData, rawDtSec: number): PwrPlantData {
  const dt = clampSimulationDt(rawDtSec);
  if (dt <= 0) return prev;

  let commandedRodPct = prev.commandedRodPct;
  let rodInsertionPct = prev.rodInsertionPct;
  let scramDropDurationSec = prev.scramDropDurationSec;

  if (prev.scramActive) {
    commandedRodPct = 100;
    if (rodInsertionPct < 100) {
      // Gravity + spring assist latch release: full 0 -> 100% insertion in ~1.25 s (< 2.0 s safety spec)
      rodInsertionPct = Math.min(100, rodInsertionPct + 82 * dt);
      scramDropDurationSec = Number((scramDropDurationSec + dt).toFixed(4));
    }
  } else {
    if (prev.autoRegulate) {
      const targetFlux = clampParameter(prev.gridDemandMw / 1000, 0.25, 1.12);
      const fluxErr = prev.neutronFluxNorm - targetFlux;
      const kErr = prev.kEff - 1.0;
      const rodRatePctPerSec = clampParameter(fluxErr * 22 + kErr * 340, -18, 18);
      commandedRodPct = clampParameter(commandedRodPct + rodRatePctPerSec * dt, 8, 88);
    }
    const diff = commandedRodPct - rodInsertionPct;
    const maxStep = 30 * dt;
    rodInsertionPct =
      Math.abs(diff) <= maxStep ? commandedRodPct : rodInsertionPct + Math.sign(diff) * maxStep;
  }

  const { kEff, reactivityPcm } = computePwrReactivity(rodInsertionPct, prev.coreTempC);

  // Point-kinetics neutron flux evolution (prompt+delayed effective response)
  let neutronFluxNorm = prev.neutronFluxNorm;
  if (kEff >= 1.0) {
    const rate = (kEff - 1.0) / 0.65;
    neutronFluxNorm = clampParameter(
      neutronFluxNorm + rate * Math.max(0.025, neutronFluxNorm) * dt,
      0.0002,
      1.38,
    );
  } else {
    const shutdownTau = prev.scramActive ? 0.11 : 0.48;
    const decayFactor = Math.exp(((kEff - 1.0) / shutdownTau) * dt);
    neutronFluxNorm = clampParameter(neutronFluxNorm * decayFactor, 0.0001, 1.38);
  }

  // Fission-product beta/gamma decay heat (~6.5% nominal, cools gradually via pumps after SCRAM)
  const targetDecayFrac = 0.006 + 0.059 * neutronFluxNorm;
  const decayTau = prev.scramActive ? 14.0 : 8.0;
  const decayHeatFrac = clampParameter(
    prev.decayHeatFrac + (targetDecayFrac - prev.decayHeatFrac) * (1 - Math.exp(-dt / decayTau)),
    0.004,
    0.085,
  );

  const nuclearPowerMw = 3000 * (0.935 * neutronFluxNorm + decayHeatFrac);
  const flowNorm = clampParameter(prev.coolantPumpPct / 100, 0.5, 1.2);

  // Primary Loop 1 thermodynamics (strictly subcooled pressurized liquid)
  const alphaTherm = 1 - Math.exp(-dt * 1.45);
  const targetColdLegC = 276.0 + 14.0 * clampParameter(nuclearPowerMw / 3000, 0, 1.25);
  const loop1ColdLegC = prev.loop1ColdLegC + (targetColdLegC - prev.loop1ColdLegC) * alphaTherm;

  const rawDeltaT = (35.0 * (nuclearPowerMw / 3000)) / flowNorm;
  const pressurizerMpa = clampParameter(
    15.5 + 0.024 * (prev.coreTempC - 307.5),
    15.0,
    16.2,
  );
  const saturationTempC = computeWaterSaturationTempC(pressurizerMpa);
  const targetHotLegC = Math.min(saturationTempC - 7.5, loop1ColdLegC + clampParameter(rawDeltaT, 0.6, 46));
  const loop1HotLegC = prev.loop1HotLegC + (targetHotLegC - prev.loop1HotLegC) * alphaTherm;
  const coreTempC = 0.5 * (loop1ColdLegC + loop1HotLegC);
  const subcoolingMarginC = Math.max(4.0, saturationTempC - loop1HotLegC);

  // Heat transfer across Steam Generator U-tubes to clean Secondary Loop 2
  const sgEfficiency = clampParameter(0.96 + 0.04 * Math.min(1, flowNorm), 0.9, 1.0);
  const targetSgMw = nuclearPowerMw * sgEfficiency;
  const thermalTransferMw =
    prev.thermalTransferMw + (targetSgMw - prev.thermalTransferMw) * (1 - Math.exp(-dt * 1.2));

  const steamLoadNorm = clampParameter(thermalTransferMw / 3000, 0, 1.35);
  const loop2SteamMpa = clampParameter(5.4 + 1.4 * steamLoadNorm, 5.2, 7.3);
  const loop2SteamTempC = 268.5 + 15.3 * steamLoadNorm;

  // Rankine Steam Turbine + 3-Phase Generator + Loop 3 Condenser
  const rankineEff = steamLoadNorm > 0.04 ? 0.343 : 0.12 * (steamLoadNorm / 0.04);
  const mechanicalShaftMw = thermalTransferMw * rankineEff;
  const rawElecMw = mechanicalShaftMw * 0.971;
  const electricalOutputMw = Math.max(0, rawElecMw);
  const rejectedHeatMw = Math.max(0, thermalTransferMw - mechanicalShaftMw);

  const targetRpm = electricalOutputMw > 35 ? 1500 : (electricalOutputMw / 35) * 1500;
  const turbineRpm = prev.turbineRpm + (targetRpm - prev.turbineRpm) * (1 - Math.exp(-dt * 1.8));

  const loop3InletC = 24.0;
  const loop3OutletC = loop3InletC + 9.8 * clampParameter(rejectedHeatMw / 1970, 0.02, 1.4);

  const loop1Bq = Math.round(14000 + 28000 * clampParameter(neutronFluxNorm, 0, 1.4));

  return {
    ...prev,
    commandedRodPct: Number(commandedRodPct.toFixed(2)),
    rodInsertionPct: Number(rodInsertionPct.toFixed(2)),
    scramDropDurationSec,
    kEff: Number(kEff.toFixed(4)),
    reactivityPcm,
    neutronFluxNorm: Number(neutronFluxNorm.toFixed(4)),
    decayHeatFrac: Number(decayHeatFrac.toFixed(4)),
    coreTempC: Number(coreTempC.toFixed(2)),
    loop1ColdLegC: Number(loop1ColdLegC.toFixed(2)),
    loop1HotLegC: Number(loop1HotLegC.toFixed(2)),
    pressurizerMpa: Number(pressurizerMpa.toFixed(2)),
    saturationTempC: Number(saturationTempC.toFixed(2)),
    subcoolingMarginC: Number(subcoolingMarginC.toFixed(2)),
    loop1Phase: "liquid",
    loop2SteamMpa: Number(loop2SteamMpa.toFixed(2)),
    loop2SteamTempC: Number(loop2SteamTempC.toFixed(1)),
    turbineRpm: Number(turbineRpm.toFixed(0)),
    nuclearPowerMw: Number(nuclearPowerMw.toFixed(1)),
    thermalTransferMw: Number(thermalTransferMw.toFixed(1)),
    mechanicalShaftMw: Number(mechanicalShaftMw.toFixed(1)),
    electricalOutputMw: Number(electricalOutputMw.toFixed(1)),
    rejectedHeatMw: Number(rejectedHeatMw.toFixed(1)),
    loop3InletC,
    loop3OutletC: Number(loop3OutletC.toFixed(1)),
    loopIsolation: {
      loop1RadioactiveBqPerMl: loop1Bq,
      loop2RadioactiveBqPerMl: 0,
      loop3RadioactiveBqPerMl: 0,
    },
  };
}

export function createPwrPlantEngine(): PhysicsEngine<PwrPlantData, PwrPlantAction> {
  const initialState: PhysicsState<PwrPlantData> = {
    clock: 0,
    running: true,
    data: createInitialPwrPlantData(),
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
        data: stepPwrPlantData(state.data, dt),
      };
    },
    dispatch(state, action) {
      switch (action.type) {
        case "SET_ROD_INSERTION": {
          const v = clampParameter(action.value, 0, 100);
          return {
            ...state,
            data: {
              ...state.data,
              autoRegulate: false,
              scramActive: false,
              commandedRodPct: v,
            },
          };
        }
        case "SET_COOLANT_PUMP": {
          const v = clampParameter(action.value, 50, 120);
          return {
            ...state,
            data: { ...state.data, coolantPumpPct: v },
          };
        }
        case "SET_GRID_DEMAND": {
          const v = clampParameter(action.value, 300, 1100);
          return {
            ...state,
            data: { ...state.data, gridDemandMw: v },
          };
        }
        case "SET_AUTO_REGULATE":
          return {
            ...state,
            data: {
              ...state.data,
              autoRegulate: action.enabled && !state.data.scramActive,
            },
          };
        case "TRIGGER_SCRAM":
          return {
            ...state,
            data: {
              ...state.data,
              scramActive: true,
              autoRegulate: false,
              commandedRodPct: 100,
              scramDropDurationSec: 0,
            },
          };
        case "RESET_SCRAM":
          return {
            ...state,
            data: {
              ...state.data,
              scramActive: false,
              commandedRodPct: 52,
              autoRegulate: true,
              scramDropDurationSec: 0,
            },
          };
        case "SET_RUNNING":
          return { ...state, running: action.running };
        case "RESET":
          return {
            clock: 0,
            running: true,
            data: createInitialPwrPlantData(),
          };
      }
    },
    reset() {
      return {
        clock: 0,
        running: true,
        data: createInitialPwrPlantData(),
      };
    },
  };
}
