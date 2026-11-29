import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { disposeObject3DDeep } from "../src/simulations-v3/core/hardware-primitives";
import {
  COBALT_CAMERA_PRESETS,
  COBALT_IRRADIATOR_REGISTRY,
} from "../src/simulations-v3/apparatus/cobalt-irradiator/parts";
import { createCobaltIrradiatorMeshes } from "../src/simulations-v3/apparatus/cobalt-irradiator/geometry";
import {
  PET_SPECT_CAMERA_PRESETS,
  PET_SPECT_REGISTRY,
} from "../src/simulations-v3/apparatus/pet-spect-scanner/parts";
import { createPetSpectMeshes } from "../src/simulations-v3/apparatus/pet-spect-scanner/geometry";
import {
  PWR_CAMERA_PRESETS,
  PWR_PLANT_REGISTRY,
} from "../src/simulations-v3/apparatus/pwr-plant/parts";
import { createPwrPlantMeshes } from "../src/simulations-v3/apparatus/pwr-plant/geometry";
import {
  COBALT60_GAMMA_ENERGIES_MEV,
  computeDosimeterHexColor,
  computeProductResidualActivityBq,
  computeWaterPoolShieldingDoseUsvH,
  createCobaltIrradiatorEngine,
  IRRADIATION_PRODUCT_SPECS,
} from "../src/simulations-v3/physics/cobalt-irradiator-engine";
import {
  computeIsotopeRemainingActivityMbq,
  computePetCoincidenceLor,
  createPetSpectEngine,
  evaluateSpectCollimatorRay,
  PET_BORE_RADIUS_M,
  PET_COINCIDENCE_WINDOW_NS,
  PET_RING_MODULE_COUNT,
} from "../src/simulations-v3/physics/pet-spect-engine";
import {
  computePwrReactivity,
  computeWaterSaturationTempC,
  createPwrPlantEngine,
} from "../src/simulations-v3/physics/pwr-plant-engine";

describe("B24 V3 Suite — 1. PWR Nuclear Power Plant Engine (b24_energy_chain & b24_reactor_control)", () => {
  it("models control rod reactivity, critical k_eff = 1.000, and negative temperature feedback", () => {
    const crit = computePwrReactivity(50, 307.5);
    assert.ok(Math.abs(crit.kEff - 1.0) < 1e-4, `Expected critical kEff ~ 1.0, got ${crit.kEff}`);

    const superCrit = computePwrReactivity(0, 307.5);
    assert.ok(superCrit.kEff > 1.05, `Expected withdrawn rods to be supercritical, got ${superCrit.kEff}`);

    const subCrit = computePwrReactivity(100, 307.5);
    assert.ok(subCrit.kEff < 0.9, `Expected full insertion to be deep subcritical, got ${subCrit.kEff}`);

    const hotterCore = computePwrReactivity(50, 325.0);
    assert.ok(
      hotterCore.kEff < crit.kEff,
      "Negative Doppler/moderator temperature feedback must lower k_eff as core heats up",
    );
  });

  it("executes emergency SCRAM rod drop from 0% to 100% in < 2.0 seconds while retaining cooling & decay heat", () => {
    const engine = createPwrPlantEngine();
    let state = engine.dispatch(engine.initialState, { type: "SET_ROD_INSERTION", value: 0 });
    // Let rods withdraw completely to 0% first
    for (let i = 0; i < 120; i++) {
      state = engine.step(state, 0.033);
    }
    assert.equal(state.data.rodInsertionPct, 0);

    // Trigger emergency SCRAM
    state = engine.dispatch(state, { type: "TRIGGER_SCRAM" });
    let steps = 0;
    while (state.data.rodInsertionPct < 100 && steps < 100) {
      state = engine.step(state, 0.025);
      steps += 1;
    }

    assert.equal(state.data.rodInsertionPct, 100);
    assert.ok(
      state.data.scramDropDurationSec > 0 && state.data.scramDropDurationSec < 2.0,
      `SCRAM drop must complete in < 2.0 s, got ${state.data.scramDropDurationSec} s`,
    );

    // Advance 4 more seconds after SCRAM: neutron flux collapses, decay heat remains > 0
    for (let i = 0; i < 140; i++) {
      state = engine.step(state, 0.03);
    }
    assert.ok(state.data.kEff < 0.9, `Expected shutdown kEff < 0.9, got ${state.data.kEff}`);
    assert.ok(state.data.neutronFluxNorm < 0.05, `Expected collapsed neutron flux, got ${state.data.neutronFluxNorm}`);
    assert.ok(state.data.decayHeatFrac > 0.004, "Fission product decay heat must remain positive after SCRAM");
  });

  it("maintains Primary Loop 1 subcooled liquid at ~15.5 MPa and enforces strict 3-loop radiological isolation", () => {
    const engine = createPwrPlantEngine();
    let state = engine.dispatch(engine.initialState, { type: "SET_GRID_DEMAND", value: 850 });
    for (let i = 0; i < 90; i++) {
      state = engine.step(state, 0.033);
    }

    const d = state.data;
    assert.equal(d.loop1Phase, "liquid");
    assert.ok(d.pressurizerMpa >= 15.0 && d.pressurizerMpa <= 16.2);
    assert.ok(computeWaterSaturationTempC(15.5) > 344);
    assert.ok(d.loop1HotLegC < d.saturationTempC, "Primary water must never boil inside the core");
    assert.ok(d.subcoolingMarginC >= 4.0);
    assert.ok(d.loopIsolation.loop1RadioactiveBqPerMl > 0);
    assert.equal(d.loopIsolation.loop2RadioactiveBqPerMl, 0);
    assert.equal(d.loopIsolation.loop3RadioactiveBqPerMl, 0);
  });
});

describe("B24 V3 Suite — 2. PET-CT & SPECT Nuclear Medicine Engine (b24_medicine)", () => {
  it("computes exact 180-deg 511 keV e+e- coincidence LOR geometry within < 5 ns TOF window", () => {
    const source: readonly [number, number] = [0.068, 0.048];
    const lor = computePetCoincidenceLor(source, Math.PI / 5, PET_BORE_RADIUS_M);

    assert.equal(lor.energyKeV, 511);
    assert.equal(lor.openingAngleDeg, 180);

    // Opposite unit vectors dot product = -1
    const dot = lor.dirA[0] * lor.dirB[0] + lor.dirA[1] * lor.dirB[1];
    assert.ok(Math.abs(dot + 1) < 1e-9);

    // Both hits lie strictly on the 28-module LYSO detector ring circumference
    const rA = Math.hypot(lor.hitA[0], lor.hitA[1]);
    const rB = Math.hypot(lor.hitB[0], lor.hitB[1]);
    assert.ok(Math.abs(rA - PET_BORE_RADIUS_M) < 1e-6);
    assert.ok(Math.abs(rB - PET_BORE_RADIUS_M) < 1e-6);
    assert.ok(lor.moduleA >= 0 && lor.moduleA < PET_RING_MODULE_COUNT);
    assert.ok(lor.moduleB >= 0 && lor.moduleB < PET_RING_MODULE_COUNT);
    assert.notEqual(lor.moduleA, lor.moduleB);

    // Cross product check: sourceXY is collinear with chord hitA -> hitB
    const cross =
      (lor.hitA[0] - source[0]) * (lor.hitB[1] - source[1]) -
      (lor.hitA[1] - source[1]) * (lor.hitB[0] - source[0]);
    assert.ok(Math.abs(cross) < 1e-9, "LOR chord must pass directly through annihilation vertex");
    assert.ok(lor.deltaTimeNs < PET_COINCIDENCE_WINDOW_NS);
    assert.equal(lor.isTrueCoincidence, true);
  });

  it("accurately follows exponential half-life decay for F-18 (110 min) and Tc-99m (6 h)", () => {
    const f18OneHalfLife = computeIsotopeRemainingActivityMbq(400, 110, "F18");
    const f18TwoHalfLives = computeIsotopeRemainingActivityMbq(400, 220, "F18");
    assert.ok(Math.abs(f18OneHalfLife - 200) < 1e-6);
    assert.ok(Math.abs(f18TwoHalfLives - 100) < 1e-6);

    const tcOneHalfLife = computeIsotopeRemainingActivityMbq(300, 360, "Tc99m");
    assert.ok(Math.abs(tcOneHalfLife - 150) < 1e-6);
  });

  it("enforces SPECT parallel-hole lead collimator acceptance and localized radionuclide therapy sparing", () => {
    const camNormal = Math.PI / 3;
    const parallelRay = evaluateSpectCollimatorRay(camNormal + (2.5 * Math.PI) / 180, camNormal, 4.5);
    const obliqueRay = evaluateSpectCollimatorRay(camNormal + (18.0 * Math.PI) / 180, camNormal, 4.5);
    assert.equal(parallelRay.accepted, true);
    assert.equal(obliqueRay.accepted, false);

    // Verify deterministic seeded PET reconstruction & Mode 3 tumor-sparing ratio
    const engA = createPetSpectEngine(991122);
    const engB = createPetSpectEngine(991122);
    let sA = engA.initialState;
    let sB = engB.initialState;
    for (let i = 0; i < 45; i++) {
      sA = engA.step(sA, 0.033);
      sB = engB.step(sB, 0.033);
    }
    assert.equal(sA.data.coincidenceCount, sB.data.coincidenceCount);
    assert.ok(sA.data.coincidenceCount > 0);
    assert.deepEqual(sA.data.reconGrid, sB.data.reconGrid);

    let therapy = engA.dispatch(sA, { type: "SET_MODE", mode: "targeted_therapy" });
    therapy = engA.dispatch(therapy, { type: "SET_ISOTOPE", isotopeId: "Ra223" });
    for (let i = 0; i < 30; i++) {
      therapy = engA.step(therapy, 0.033);
    }
    assert.ok(therapy.data.tumorDoseGy > therapy.data.healthyTissueDoseGy * 25);
  });
});

describe("B24 V3 Suite — 3. Industrial Co-60 Gamma Irradiator Engine (b24_bio_food)", () => {
  it("enforces hardwired safety interlock: prevents hoist when open and drops rack into pool if opened", () => {
    const engine = createCobaltIrradiatorEngine(424242);
    // Open interlock door first, then try raising hoist -> must refuse and latch alarm
    let state = engine.dispatch(engine.initialState, { type: "SET_INTERLOCK_CLOSED", closed: false });
    state = engine.dispatch(state, { type: "SET_HOIST_COMMAND_UP", up: true });
    assert.equal(state.data.hoistCommandUp, false);
    assert.equal(state.data.interlockAlarmLatched, true);
    state = engine.step(state, 0.033);
    assert.equal(state.data.sourceHoistPct, 0);

    // Close interlock door and raise source rack to 100%
    state = engine.dispatch(state, { type: "SET_INTERLOCK_CLOSED", closed: true });
    state = engine.dispatch(state, { type: "SET_HOIST_COMMAND_UP", up: true });
    for (let i = 0; i < 90; i++) {
      state = engine.step(state, 0.033);
    }
    assert.equal(state.data.sourceHoistPct, 100);

    // Open interlock door mid-irradiation -> must immediately release clutch and drop to 0% in < 1.0 s
    state = engine.dispatch(state, { type: "SET_INTERLOCK_CLOSED", closed: false });
    assert.equal(state.data.hoistCommandUp, false);
    assert.equal(state.data.interlockAlarmLatched, true);
    for (let i = 0; i < 30; i++) {
      state = engine.step(state, 0.03); // 0.90 s total
    }
    assert.equal(state.data.sourceHoistPct, 0);
  });

  it("verifies deionized Cherenkov water shielding, kGy dose accumulation, dosimeter color, and 0 Bq residual activity", () => {
    assert.deepEqual(COBALT60_GAMMA_ENERGIES_MEV, [1.17, 1.33]);
    assert.equal(IRRADIATION_PRODUCT_SPECS.sprout_seed.targetDoseKgy, 0.15);
    assert.equal(IRRADIATION_PRODUCT_SPECS.dragon_fruit.targetDoseKgy, 0.6);
    assert.equal(IRRADIATION_PRODUCT_SPECS.surgical_kit.targetDoseKgy, 25.0);

    // 5.2 m water column shields 800 kCi source down to ~0.12 uSv/h background
    const surfaceSafeDose = computeWaterPoolShieldingDoseUsvH(800, 5.2);
    const shallowUnsafeDose = computeWaterPoolShieldingDoseUsvH(800, 0.5);
    assert.ok(surfaceSafeDose < 0.2, `Expected safe pool surface dose < 0.2 uSv/h, got ${surfaceSafeDose}`);
    assert.ok(shallowUnsafeDose > 1e5);

    // Radiochromic dosimeter color shifts smoothly from Yellow (#facc15) -> Orange (#f97316) -> Red (#dc2626)
    assert.equal(computeDosimeterHexColor(0, 0.6), "#facc15");
    assert.equal(computeDosimeterHexColor(0.3, 0.6), "#f97316");
    assert.equal(computeDosimeterHexColor(0.6, 0.6), "#dc2626");

    // Accumulate full pass dose for medical surgical sterilization (25 kGy) and confirm 0 Bq residual
    const eng1 = createCobaltIrradiatorEngine(777);
    const eng2 = createCobaltIrradiatorEngine(777);
    let s1 = eng1.dispatch(eng1.initialState, { type: "SET_PRODUCT", productId: "surgical_kit" });
    s1 = eng1.dispatch(s1, { type: "SET_HOIST_COMMAND_UP", up: true });
    let s2 = eng2.dispatch(eng2.initialState, { type: "SET_PRODUCT", productId: "surgical_kit" });
    s2 = eng2.dispatch(s2, { type: "SET_HOIST_COMMAND_UP", up: true });

    let peakDoseKgy = 0;
    for (let i = 0; i < 360; i++) {
      s1 = eng1.step(s1, 0.033);
      s2 = eng2.step(s2, 0.033);
      if (s1.data.absorbedDoseKgy > peakDoseKgy) {
        peakDoseKgy = s1.data.absorbedDoseKgy;
      }
      assert.equal(s1.data.residualActivityBq, 0);
    }

    assert.ok(peakDoseKgy >= 22.0, `Expected surgical kit pass to accumulate ~25 kGy, got ${peakDoseKgy}`);
    assert.equal(computeProductResidualActivityBq(peakDoseKgy, 1.33), 0);
    assert.equal(s1.data.gmPortalBackgroundCps, s2.data.gmPortalBackgroundCps);
  });
});

describe("B24 V3 Suite — 4. 3D Hardware Geometry Builders, Registries & Clean Disposal", () => {
  it("builds PWR 3D plant scene with >= 3 camera presets, cutaway toggle, and CRDM/turbine kinematics", () => {
    assert.ok(PWR_CAMERA_PRESETS.length >= 3);
    assert.ok(PWR_PLANT_REGISTRY.components.length >= 8);

    const pwr = createPwrPlantMeshes();
    const engine = createPwrPlantEngine();
    const y0 = pwr.controlRodAssembly.position.y;
    const rot0 = pwr.turbineRotorGroup.rotation.x;

    let scramState = engine.dispatch(engine.initialState, { type: "TRIGGER_SCRAM" });
    for (let i = 0; i < 45; i++) scramState = engine.step(scramState, 0.033);
    pwr.updateFromState(scramState.data, 0.033, 1.5);

    assert.ok(pwr.controlRodAssembly.position.y < y0, "Control rods must physically drop in 3D on SCRAM");
    assert.ok(pwr.turbineRotorGroup.rotation.x > rot0, "Steam turbine rotor must rotate on shaft");

    pwr.setCutaway(true);
    assert.equal(pwr.cutawayShellGroup.visible, false);
    pwr.setCutaway(false);
    assert.equal(pwr.cutawayShellGroup.visible, true);
    pwr.setSelectedPart("rpv-core");
    pwr.setSelectedPart(null);
    disposeObject3DDeep(pwr.root);
  });

  it("builds PET-SPECT 3D scanner with 28 LYSO crystal modules, motorized couch, and SPECT head rotation", () => {
    assert.ok(PET_SPECT_CAMERA_PRESETS.length >= 3);
    assert.ok(PET_SPECT_REGISTRY.components.length >= 6);

    const scanner = createPetSpectMeshes();
    assert.equal(scanner.lysoModuleMeshes.length, 28);

    const engine = createPetSpectEngine(101);
    let st = engine.dispatch(engine.initialState, { type: "SET_COUCH_OFFSET_MM", offsetMm: 130 });
    st = engine.step(st, 0.033);
    scanner.updateFromState(st.data, 0.033, 0.5);
    assert.ok(scanner.slidingBedGroup.position.z > 0.4);

    scanner.setCutaway(true);
    assert.equal(scanner.cutawayShroudGroup.visible, false);
    scanner.setSelectedPart("lyso-detector-ring");
    disposeObject3DDeep(scanner.root);
  });

  it("builds Co-60 3D irradiator bunker with hoist kinematics, Cherenkov halo, and dosimeter color updates", () => {
    assert.ok(COBALT_CAMERA_PRESETS.length >= 3);
    assert.ok(COBALT_IRRADIATOR_REGISTRY.components.length >= 6);

    const irr = createCobaltIrradiatorMeshes();
    const yPool = irr.sourceRackGroup.position.y;

    const engine = createCobaltIrradiatorEngine(303);
    let st = engine.dispatch(engine.initialState, { type: "SET_HOIST_COMMAND_UP", up: true });
    for (let i = 0; i < 80; i++) st = engine.step(st, 0.033);
    irr.updateFromState(st.data, 0.033, 2.0);

    assert.ok(irr.sourceRackGroup.position.y > yPool + 2.0, "Source rack must hoist out of pool into chamber");
    irr.setCutaway(true);
    assert.equal(irr.cutawayWallGroup.visible, false);
    irr.setSelectedPart("co60-source-rack");
    disposeObject3DDeep(irr.root);
  });
});
