import test from "node:test";
import assert from "node:assert/strict";
import * as THREE from "three";
import { disposeObject3DDeep } from "../src/simulations-v3/core/hardware-primitives";
import { GEIGER_COMPONENTS } from "../src/simulations-v3/apparatus/geiger/parts";
import { buildGeigerApparatus } from "../src/simulations-v3/apparatus/geiger/geometry";
import {
  RADIATION_SPECIES_LIST,
  sampleDispersionBeamParticle,
} from "../src/simulations-v3/physics/radiation-field-engine";
import {
  INITIAL_RADIATION_FIELD_STATE,
  parseRadiationFieldState,
  RADIATION_FIELD_CAMERA_PRESETS,
  RADIATION_FIELD_COMPONENTS,
} from "../src/simulations-v3/apparatus/radiation-field/parts";
import { createRadiationFieldSceneRig } from "../src/simulations-v3/apparatus/radiation-field/geometry";
import {
  createHalfLifeEnsemble,
  getRecentDecayedParticles,
} from "../src/simulations-v3/physics/half-life-engine";
import {
  HALF_LIFE_CAMERA_PRESETS,
  HALF_LIFE_COMPONENTS,
  INITIAL_HALF_LIFE_V3_STATE,
  parseHalfLifeV3State,
} from "../src/simulations-v3/apparatus/half-life/parts";
import { createHalfLifeSceneRig } from "../src/simulations-v3/apparatus/half-life/geometry";
import {
  ALPHA_AIR_BRAGG_CUTOFF_CM,
  computeAbsorberTransmission,
  computeAlphaAirRangeFactor,
  computeBeerLambertFactor,
  computeInverseSquareFactor,
  evaluateShieldingBench,
  getLinearAttenuationPerMm,
  NATURAL_BACKGROUND_DOSE_USV_PER_H,
  sampleShieldingCpmReading,
  SHIELDING_DISTANCE_CM_SPEC,
  SHIELDING_EXPOSURE_MIN_SPEC,
  SHIELDING_THICKNESS_MM_SPECS,
} from "../src/simulations-v3/physics/shielding-bench-engine";
import {
  INITIAL_SHIELDING_BENCH_STATE,
  parseShieldingBenchState,
  SHIELDING_BENCH_CAMERA_PRESETS,
  SHIELDING_BENCH_COMPONENTS,
} from "../src/simulations-v3/apparatus/shielding-bench/parts";
import {
  createShieldingBenchSceneRig,
  distanceCmToWorldX,
} from "../src/simulations-v3/apparatus/shielding-bench/geometry";
import {
  AMS_FRACTION_MODERN_SPEC,
  AMS_TERMINAL_VOLTAGE_MV_SPEC,
  CARBON14_HALF_LIFE_YEARS,
  computeAgeFromIsotopicRatio,
  computeCarbonIsotopeRadiusRatio,
  computeFractionModernFromAge,
  computeRadiocarbonAgeYears,
  computeTandemExitEnergyMeV,
  evaluateAmsCarbon14,
  MODERN_C14_TO_C12_RATIO,
  QUANT_DATING_EXACT_YEARS,
  sampleAmsC14DetectorCounts,
  verifyQuantitativeDatingAnswer,
} from "../src/simulations-v3/physics/ams-carbon14-engine";
import {
  AMS_CARBON14_CAMERA_PRESETS,
  AMS_CARBON14_COMPONENTS,
  INITIAL_AMS_CARBON14_STATE,
  parseAmsCarbon14State,
} from "../src/simulations-v3/apparatus/ams-carbon14/parts";
import { createAmsCarbon14SceneRig } from "../src/simulations-v3/apparatus/ams-carbon14/geometry";

function countInstancedMeshes(root: THREE.Object3D): number {
  let count = 0;
  root.traverse((obj) => {
    if (obj instanceof THREE.InstancedMesh) {
      count += 1;
    }
  });
  return count;
}

test("B23 Upgraded Geiger, Radiation-Field & Half-Life V3 Registries, Dispersion & 3D Builders", async (t) => {
  await t.test("Geiger 3D apparatus supports explicit GM tube cutaway toggle cleanly", () => {
    const handles = buildGeigerApparatus(GEIGER_COMPONENTS);
    handles.setCutaway(true);
    assert.strictEqual(handles.upperCathodeCover.visible, false);
    handles.setCutaway(false);
    assert.strictEqual(handles.upperCathodeCover.visible, true);
    handles.disposeLiveTextures();
    for (const [, built] of handles.components) {
      disposeObject3DDeep(built.mesh);
    }
    disposeObject3DDeep(handles.benchBase);
  });

  await t.test("Radiation-field parts, zero-purple palette, β velocity dispersion fan & 3D InstancedMesh rig", () => {
    assert.ok(RADIATION_FIELD_CAMERA_PRESETS.length >= 3);
    assert.strictEqual(RADIATION_FIELD_COMPONENTS.length, 6);
    for (const sp of RADIATION_SPECIES_LIST) {
      assert.notStrictEqual(sp.colorHex.toLowerCase(), "#c084fc");
    }

    // Lower-energy β⁻ deflects further than higher-energy β⁻ in electric/magnetic field
    const slowBeta = sampleDispersionBeamParticle({
      species: "beta_minus",
      fieldMode: "magnetic",
      polarity: "normal",
      absorber: "none",
      progress: 0.9,
      energyFactor: 0.75,
    });
    const fastBeta = sampleDispersionBeamParticle({
      species: "beta_minus",
      fieldMode: "magnetic",
      polarity: "normal",
      absorber: "none",
      progress: 0.9,
      energyFactor: 1.35,
    });
    const gammaPt = sampleDispersionBeamParticle({
      species: "gamma",
      fieldMode: "magnetic",
      polarity: "normal",
      absorber: "none",
      progress: 0.9,
      energyFactor: 1.0,
    });
    assert.ok(Math.abs(slowBeta.y) > Math.abs(fastBeta.y));
    assert.strictEqual(gammaPt.y, 0);

    const parsed = parseRadiationFieldState({
      cameraMode: "collimator",
      cutaway: false,
      fieldMode: "magnetic",
      polarity: "reversed",
      beamSelection: "beta_plus",
      absorber: "aluminum",
    });
    assert.strictEqual(parsed.cameraMode, "collimator");
    assert.strictEqual(parsed.cutaway, false);
    assert.strictEqual(parsed.testedMagnetic, true);
    assert.strictEqual(parsed.testedPolarityFlip, true);
    assert.deepStrictEqual(parseRadiationFieldState(null), INITIAL_RADIATION_FIELD_STATE);

    const rig = createRadiationFieldSceneRig({
      beamSelection: "all",
      fieldMode: "electric",
      polarity: "normal",
      absorber: "none",
      showCondensation: true,
      showExplanatoryModel: true,
    });
    assert.ok(countInstancedMeshes(rig.built.root) >= 2);
    rig.built.setCutaway?.(true);
    rig.built.setSelectedPart?.("polarity-reversal-switch");
    rig.built.onFrame?.(0.016, 0.5);
    rig.syncState({
      beamSelection: "gamma",
      fieldMode: "magnetic",
      polarity: "reversed",
      absorber: "lead",
      showCondensation: false,
      showExplanatoryModel: true,
    });
    rig.built.onFrame?.(0.016, 1.0);
    rig.built.disposeExtra?.();
    disposeObject3DDeep(rig.built.root);
  });

  await t.test("Half-life parts, recent-decay window, 343-nucleus lattice & 3D Lead Castle rig", () => {
    assert.ok(HALF_LIFE_CAMERA_PRESETS.length >= 3);
    assert.strictEqual(HALF_LIFE_COMPONENTS.length, 6);

    const ens = createHalfLifeEnsemble(343, 10, 42);
    assert.strictEqual(ens.particles.length, 343);
    const recentAt5s = getRecentDecayedParticles(ens, 5.0, 1.2);
    assert.ok(recentAt5s.every((p) => p.decayTimeSec > 3.8 && p.decayTimeSec <= 5.0));

    const clamped = parseHalfLifeV3State({
      initialCount: 343,
      halfLifeSec: 999, // Clamps to max 20
      trackedIndex: 999, // Clamps to 342
      savedTimeSec: 500, // Clamps to 4*T = 80
    });
    assert.strictEqual(clamped.initialCount, 343);
    assert.strictEqual(clamped.halfLifeSec, 20);
    assert.strictEqual(clamped.trackedIndex, 342);
    assert.strictEqual(clamped.savedTimeSec, 80);
    assert.deepStrictEqual(parseHalfLifeV3State("invalid"), INITIAL_HALF_LIFE_V3_STATE);

    const rig = createHalfLifeSceneRig({
      ensemble: ens,
      timeSec: 5.0,
      trackedIndex: 10,
      chartMode: "H",
    });
    assert.ok(countInstancedMeshes(rig.built.root) >= 2);
    rig.built.setCutaway?.(false);
    rig.built.setCutaway?.(true);
    rig.built.setSelectedPart?.("lead-castle");
    rig.built.onFrame?.(0.016, 1.2);
    rig.built.disposeExtra?.();
    disposeObject3DDeep(rig.built.root);
  });
});

test("B23 Shielding & Safety Bench V3 (`b23_safety`) Physics, Selectivity, Bounds & 3D Rig", async (t) => {
  await t.test("Inverse-square law 1/d² holds strictly for ¹³⁷Cs γ net dose rate and CPS", () => {
    assert.strictEqual(computeInverseSquareFactor(10, 10), 1);
    assert.strictEqual(computeInverseSquareFactor(20, 10), 0.25);
    assert.ok(Math.abs(computeInverseSquareFactor(30, 10) - 1 / 9) < 1e-12);

    const d10 = evaluateShieldingBench({
      sourceId: "cs137_gamma",
      distanceCm: 10,
      absorber: "none",
      thicknessMm: 0,
      exposureMinutes: 60,
    });
    const d20 = evaluateShieldingBench({
      sourceId: "cs137_gamma",
      distanceCm: 20,
      absorber: "none",
      thicknessMm: 0,
      exposureMinutes: 60,
    });
    const d50 = evaluateShieldingBench({
      sourceId: "cs137_gamma",
      distanceCm: 50,
      absorber: "none",
      thicknessMm: 0,
      exposureMinutes: 60,
    });

    assert.ok(Math.abs(d20.netDoseRateUsvPerH / d10.netDoseRateUsvPerH - 0.25) < 1e-12);
    assert.ok(Math.abs(d50.netDoseRateUsvPerH / d10.netDoseRateUsvPerH - 0.04) < 1e-12);
    assert.ok(
      Math.abs(d20.totalDoseRateUsvPerH - (NATURAL_BACKGROUND_DOSE_USV_PER_H + d20.netDoseRateUsvPerH)) < 1e-12,
    );
  });

  await t.test("Beer–Lambert exponential law e^(−μx), α air-range cutoff, and α/β/γ absorber selectivity", () => {
    // Alpha Bragg cutoff in air
    assert.strictEqual(computeAlphaAirRangeFactor(5), 1);
    assert.strictEqual(computeAlphaAirRangeFactor(ALPHA_AIR_BRAGG_CUTOFF_CM + 1), 0);

    const alphaNear = evaluateShieldingBench({
      sourceId: "am241_alpha",
      distanceCm: 5,
      absorber: "none",
      thicknessMm: 0,
      exposureMinutes: 30,
    });
    const alphaFar = evaluateShieldingBench({
      sourceId: "am241_alpha",
      distanceCm: 15,
      absorber: "none",
      thicknessMm: 0,
      exposureMinutes: 30,
    });
    assert.ok(alphaNear.netCps > 100);
    assert.strictEqual(alphaFar.netCps, 0);

    // Paper 0.1 mm stops α completely, transmits >98% β⁻ and >99.9% γ
    assert.strictEqual(computeAbsorberTransmission("am241_alpha", "paper", 0.1), 0);
    assert.ok(computeAbsorberTransmission("sr90_beta", "paper", 0.1) > 0.98);
    assert.ok(computeAbsorberTransmission("cs137_gamma", "paper", 0.1) > 0.999);

    // Aluminum 3 mm blocks α and reduces β⁻ to < 0.05%, while γ transmits > 93%
    assert.strictEqual(computeAbsorberTransmission("am241_alpha", "aluminum", 3.0), 0);
    assert.ok(computeAbsorberTransmission("sr90_beta", "aluminum", 3.0) < 0.0005);
    assert.strictEqual(computeAbsorberTransmission("sr90_beta", "aluminum", 5.0), 0);
    assert.ok(computeAbsorberTransmission("cs137_gamma", "aluminum", 3.0) > 0.93);

    // Lead 10–50 mm obeys exact Beer–Lambert e^(−μx) for ¹³⁷Cs γ
    const muPb = getLinearAttenuationPerMm("cs137_gamma", "lead");
    for (const xMm of [10, 20, 35, 50]) {
      const expected = computeBeerLambertFactor(muPb, xMm);
      const actual = computeAbsorberTransmission("cs137_gamma", "lead", xMm);
      assert.ok(Math.abs(actual - expected) < 1e-12);
    }
  });

  await t.test("Accumulated dose D = Ḑ·Δt, parameter clamping, deterministic seed CPM, and 3D rig", () => {
    const eval30m = evaluateShieldingBench({
      sourceId: "cs137_gamma",
      distanceCm: 25,
      absorber: "lead",
      thicknessMm: 20,
      exposureMinutes: 30,
    });
    const eval60m = evaluateShieldingBench({
      sourceId: "cs137_gamma",
      distanceCm: 25,
      absorber: "lead",
      thicknessMm: 20,
      exposureMinutes: 60,
    });
    assert.ok(Math.abs(eval60m.accumulatedDoseUsv - 2 * eval30m.accumulatedDoseUsv) < 1e-12);

    // Out-of-bounds clamping
    const clampedEval = evaluateShieldingBench({
      sourceId: "cs137_gamma",
      distanceCm: -20,
      absorber: "lead",
      thicknessMm: 999,
      exposureMinutes: 999,
    });
    assert.strictEqual(clampedEval.distanceCm, SHIELDING_DISTANCE_CM_SPEC.min);
    assert.strictEqual(clampedEval.thicknessMm, SHIELDING_THICKNESS_MM_SPECS.lead.max);
    assert.strictEqual(clampedEval.exposureMinutes, SHIELDING_EXPOSURE_MIN_SPEC.max);

    // Deterministic seed behavior
    const cpmA1 = sampleShieldingCpmReading(eval30m, 707);
    const cpmA2 = sampleShieldingCpmReading(eval30m, 707);
    assert.strictEqual(cpmA1, cpmA2);

    assert.ok(SHIELDING_BENCH_CAMERA_PRESETS.length >= 3);
    assert.strictEqual(SHIELDING_BENCH_COMPONENTS.length, 6);
    const parsed = parseShieldingBenchState({
      distanceCm: 500,
      absorber: "lead",
      thicknessMm: 2,
      audioEnabled: true, // Restores muted-by-default false
    });
    assert.strictEqual(parsed.distanceCm, 100);
    assert.strictEqual(parsed.thicknessMm, 10);
    assert.strictEqual(parsed.audioEnabled, false);
    assert.deepStrictEqual(parseShieldingBenchState(undefined), INITIAL_SHIELDING_BENCH_STATE);
    assert.ok(distanceCmToWorldX(100) > distanceCmToWorldX(5));

    const rig = createShieldingBenchSceneRig({
      sourceId: "cs137_gamma",
      distanceCm: 20,
      absorber: "lead",
      thicknessMm: 20,
      exposureMinutes: 30,
    });
    assert.ok(countInstancedMeshes(rig.built.root) >= 1);
    rig.built.setCutaway?.(true);
    rig.built.setSelectedPart?.("warning-signs-placard");
    rig.built.onFrame?.(0.016, 0.8);
    rig.built.disposeExtra?.();
    disposeObject3DDeep(rig.built.root);
  });
});

test("B23 AMS Carbon-14 Dating Apparatus V3 (`b23_carbon14`) Physics, Tandem/Magnet & 3D Rig", async (t) => {
  await t.test("Radiocarbon dating formula t = -5730 * log2(R/R0) and forward/inverse exactness", () => {
    assert.strictEqual(CARBON14_HALF_LIFE_YEARS, 5730);
    assert.strictEqual(computeRadiocarbonAgeYears(1.0), 0);
    assert.ok(Math.abs(computeRadiocarbonAgeYears(0.5) - 5730) < 1e-9);
    assert.ok(Math.abs(computeRadiocarbonAgeYears(0.25) - 11460) < 1e-9);
    assert.ok(Math.abs(computeRadiocarbonAgeYears(0.0625) - 22920) < 1e-9);

    const ageFromRatio = computeAgeFromIsotopicRatio(0.25 * MODERN_C14_TO_C12_RATIO);
    assert.ok(Math.abs(ageFromRatio - 11460) < 1e-9);

    for (const testAge of [850, 2100, 8679, 17190]) {
      const fm = computeFractionModernFromAge(testAge);
      const recovered = computeRadiocarbonAgeYears(fm);
      assert.ok(Math.abs(recovered - testAge) < 1e-7);
    }
  });

  await t.test("Tandem +3 MV acceleration E=(1+q)V_T, isotope separation r ∝ √A, bounds, seed & quant verifier", () => {
    assert.strictEqual(computeTandemExitEnergyMeV(3.0, 3), 12.0);
    const r12 = computeCarbonIsotopeRadiusRatio(12);
    const r13 = computeCarbonIsotopeRadiusRatio(13);
    const r14 = computeCarbonIsotopeRadiusRatio(14);
    assert.ok(r12 < r13 && r13 < r14 && r14 === 1);

    const charcoal = evaluateAmsCarbon14({
      sampleId: "cave_charcoal",
      terminalVoltageMv: 3.0,
      stripperActive: true,
    });
    assert.strictEqual(charcoal.exitEnergyMeV, 12.0);
    assert.strictEqual(charcoal.molecularInterferenceCleared, true);
    assert.ok(Math.abs(charcoal.fittedAgeYears - 11460) < 1e-9);

    // Bounds clamping on custom sample & terminal voltage
    const clamped = evaluateAmsCarbon14({
      sampleId: "custom",
      customFractionModern: -5,
      terminalVoltageMv: 99,
    });
    assert.strictEqual(clamped.fractionModern, AMS_FRACTION_MODERN_SPEC.min);
    assert.strictEqual(clamped.terminalVoltageMv, AMS_TERMINAL_VOLTAGE_MV_SPEC.max);

    // Deterministic seed counting
    const c1 = sampleAmsC14DetectorCounts(charcoal, 909, 5);
    const c2 = sampleAmsC14DetectorCounts(charcoal, 909, 5);
    assert.strictEqual(c1, c2);
    assert.ok(c1 > 0);

    // Quantitative archaeological dating verifier (H/H₀ = 0.35 -> ~8678.5 yr)
    assert.strictEqual(verifyQuantitativeDatingAnswer(Math.round(QUANT_DATING_EXACT_YEARS)).correct, true);
    assert.strictEqual(verifyQuantitativeDatingAnswer(5730).correct, false);

    assert.ok(AMS_CARBON14_CAMERA_PRESETS.length >= 3);
    assert.strictEqual(AMS_CARBON14_COMPONENTS.length, 6);
    const parsed = parseAmsCarbon14State({
      cameraMode: "tandem_stripper",
      sampleId: "fossil_bone",
      customFractionModern: 5,
      terminalVoltageMv: 0.1,
    });
    assert.strictEqual(parsed.cameraMode, "tandem_stripper");
    assert.strictEqual(parsed.customFractionModern, 1.0);
    assert.strictEqual(parsed.terminalVoltageMv, 1.5);
    assert.deepStrictEqual(parseAmsCarbon14State(null), INITIAL_AMS_CARBON14_STATE);

    const rig = createAmsCarbon14SceneRig({
      sampleId: "cave_charcoal",
      customFractionModern: 0.35,
      terminalVoltageMv: 3.0,
    });
    assert.ok(countInstancedMeshes(rig.built.root) >= 1);
    rig.built.setCutaway?.(true);
    rig.built.setSelectedPart?.("stripper-canal");
    rig.built.onFrame?.(0.016, 1.5);
    rig.built.disposeExtra?.();
    disposeObject3DDeep(rig.built.root);
  });
});

test("B23 Rutherford-V3 Dual-Modality Metadata (anchor3D, explodedOffset) & setExploded(1) Across All 5 Stations", async (t) => {
  const PURPLE_HEXES = new Set(["#c084fc", "#a855f7", "#8b5cf6", "#7c3aed", "#9333ea"]);

  await t.test("All 5 B23 component registries define anchor3D, non-zero explodedOffset, pinCode, materialVi & whatIfRemovedVi", () => {
    const registries = [
      ["geiger", GEIGER_COMPONENTS],
      ["radiation-field", RADIATION_FIELD_COMPONENTS],
      ["half-life", HALF_LIFE_COMPONENTS],
      ["shielding-bench", SHIELDING_BENCH_COMPONENTS],
      ["ams-carbon14", AMS_CARBON14_COMPONENTS],
    ] as const;

    for (const [stationId, list] of registries) {
      assert.strictEqual(list.length, 6, `${stationId} must have 6 components`);
      for (const comp of list) {
        assert.ok(comp.pinCode && comp.pinCode.length > 0, `${stationId}/${comp.id} missing pinCode`);
        assert.ok(comp.pinLabel && comp.pinLabel.length > 0, `${stationId}/${comp.id} missing pinLabel`);
        assert.ok(comp.pinAccent && !PURPLE_HEXES.has(comp.pinAccent.toLowerCase()), `${stationId}/${comp.id} invalid pinAccent`);
        assert.ok(
          Array.isArray(comp.anchor3D) && comp.anchor3D.length === 3 && comp.anchor3D.every(Number.isFinite),
          `${stationId}/${comp.id} missing valid anchor3D`,
        );
        assert.ok(
          Array.isArray(comp.explodedOffset) &&
            comp.explodedOffset.length === 3 &&
            comp.explodedOffset.every(Number.isFinite) &&
            Math.hypot(comp.explodedOffset[0], comp.explodedOffset[1], comp.explodedOffset[2]) > 0.1,
          `${stationId}/${comp.id} missing non-zero explodedOffset`,
        );
        assert.ok(comp.materialVi && comp.materialVi.length > 10, `${stationId}/${comp.id} missing materialVi`);
        assert.ok(comp.whatIfRemovedVi && comp.whatIfRemovedVi.length > 10, `${stationId}/${comp.id} missing whatIfRemovedVi`);
      }
    }
  });

  await t.test("Geiger setExploded(1) separates top-level components & internal GM sub-assemblies and restores at setExploded(0)", () => {
    const handles = buildGeigerApparatus(GEIGER_COMPONENTS);
    handles.setExploded(1);
    assert.strictEqual(handles.getExploded(), 1);
    for (const comp of GEIGER_COMPONENTS) {
      const built = handles.components.get(comp.id);
      assert.ok(built, `Missing ${comp.id}`);
      assert.ok(built.mesh.position.distanceTo(built.originalPosition) > 0.1, `${comp.id} must separate on setExploded(1)`);
    }
    handles.setExploded(0);
    assert.strictEqual(handles.getExploded(), 0);
    for (const [, built] of handles.components) {
      assert.ok(built.mesh.position.distanceTo(built.originalPosition) < 1e-6);
      disposeObject3DDeep(built.mesh);
    }
    handles.disposeLiveTextures();
    disposeObject3DDeep(handles.benchBase);
  });

  await t.test("Radiation-Field, Half-Life, Shielding-Bench & AMS-Carbon14 rigs execute setExploded(1) -> setExploded(0) cleanly", () => {
    const ens = createHalfLifeEnsemble(64, 8, 23);
    const rigs = [
      createRadiationFieldSceneRig({
        beamSelection: "all",
        fieldMode: "magnetic",
        polarity: "normal",
        absorber: "none",
        showCondensation: true,
        showExplanatoryModel: true,
      }).built,
      createHalfLifeSceneRig({ ensemble: ens, timeSec: 4, trackedIndex: 0, chartMode: "H" }).built,
      createShieldingBenchSceneRig({
        sourceId: "cs137_gamma",
        distanceCm: 20,
        absorber: "aluminum",
        thicknessMm: 3,
        exposureMinutes: 30,
      }).built,
      createAmsCarbon14SceneRig({
        sampleId: "cave_charcoal",
        customFractionModern: 0.25,
        terminalVoltageMv: 3.0,
      }).built,
    ];

    for (const built of rigs) {
      assert.strictEqual(typeof built.setExploded, "function");
      const basePositions = new Map<THREE.Object3D, THREE.Vector3>();
      for (const ch of built.root.children) {
        if (typeof ch.userData?.partId === "string") {
          basePositions.set(ch, ch.position.clone());
        }
      }
      assert.ok(basePositions.size >= 5);

      built.setExploded?.(1);
      let movedCount = 0;
      for (const [ch, base] of basePositions.entries()) {
        if (ch.position.distanceTo(base) > 0.1) movedCount += 1;
      }
      assert.strictEqual(movedCount, basePositions.size);

      built.setExploded?.(0);
      for (const [ch, base] of basePositions.entries()) {
        assert.ok(ch.position.distanceTo(base) < 1e-6);
      }
      built.disposeExtra?.();
      disposeObject3DDeep(built.root);
    }
  });
});

