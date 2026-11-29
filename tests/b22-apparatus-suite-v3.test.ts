import test from "node:test";
import assert from "node:assert/strict";
import { disposeObject3DDeep } from "../src/simulations-v3/core/hardware-primitives";
import { computeBlackettAdiabaticStroke } from "../src/simulations-v3/physics/blackett-engine";
import {
  BLACKETT_COMPONENTS,
  decollideProjectedPins,
} from "../src/simulations-v3/apparatus/blackett/parts";
import { buildBlackettApparatus } from "../src/simulations-v3/apparatus/blackett/geometry";
import {
  DEUTERON_CAPTURE_GAMMA_MEV,
  PENNING_MEV_PER_U,
  PENNING_TARGET_NUCLIDES,
  measurePenningIon,
  simulateDeuteronCaptureGammaSpectrum,
  verifyDeuteronCaptureConservation,
} from "../src/simulations-v3/physics/penning-gamma-engine";
import {
  PENNING_GAMMA_CAMERA_PRESETS,
  parsePenningGammaState,
} from "../src/simulations-v3/apparatus/penning-gamma-spectrometer/parts";
import { buildPenningGammaScene } from "../src/simulations-v3/apparatus/penning-gamma-spectrometer/geometry";
import {
  FAST_NEUTRON_FISSION_BARN,
  computeHahnFrischChamberResponse,
  computeMultiplicationFactorK,
  createInitialFissionLatticeState,
  stepFissionLatticeState,
  verifyU235FissionConservation,
} from "../src/simulations-v3/physics/fission-chamber-engine";
import {
  FISSION_CHAMBER_CAMERA_PRESETS,
  parseFissionChamberState,
} from "../src/simulations-v3/apparatus/fission-chamber/parts";
import { buildFissionChamberScene } from "../src/simulations-v3/apparatus/fission-chamber/geometry";
import {
  TOKAMAK_PLASMA_ION_COUNT,
  TOKAMAK_REACTION_CHANNELS,
  computeTokamakEquilibrium,
  createInitialTokamakParticleState,
  stepTokamakParticles,
  verifyTokamakChannelConservation,
} from "../src/simulations-v3/physics/tokamak-engine";
import {
  TOKAMAK_CAMERA_PRESETS,
  parseTokamakState,
} from "../src/simulations-v3/apparatus/tokamak/parts";
import { buildTokamakScene } from "../src/simulations-v3/apparatus/tokamak/geometry";

test("B22 V3 Experimental Apparatus Suite: Blackett upgrades, Penning-Gamma, Fission Chamber & Tokamak", async (t) => {
  await t.test("Blackett adiabatic piston stroke, InstancedMesh tracks, cutaway toggle & zero-collision 3D pins", () => {
    const startStroke = computeBlackettAdiabaticStroke(0);
    const expandedStroke = computeBlackettAdiabaticStroke(0.2);
    assert.ok(startStroke.pistonOffsetY > 0.1, "Piston starts elevated before adiabatic snap");
    assert.strictEqual(expandedStroke.pistonOffsetY, 0);
    assert.ok(expandedStroke.expansionRatio > 1.3);
    assert.ok(expandedStroke.gasTempK < startStroke.gasTempK - 25);
    assert.ok(expandedStroke.supersaturation > 4.0);

    // Even completely coincident 3D labels must separate cleanly without overlapping
    const overlapping = [
      { id: "part:chamber-body", xPct: 50, yPct: 50, visible: true },
      { id: "part:vapor-tracks", xPct: 50, yPct: 50, visible: true },
      { id: "seg:1", xPct: 50, yPct: 50, visible: true },
      { id: "seg:2", xPct: 50, yPct: 50, visible: true },
    ];
    const resolved = decollideProjectedPins(overlapping, 18, 8.5);
    for (let i = 0; i < resolved.length; i++) {
      assert.ok(resolved[i].xPct >= 9 && resolved[i].xPct <= 91);
      assert.ok(resolved[i].yPct >= 15.5 && resolved[i].yPct <= 87.5);
      for (let j = i + 1; j < resolved.length; j++) {
        const dx = Math.abs(resolved[i].xPct - resolved[j].xPct);
        const dy = Math.abs(resolved[i].yPct - resolved[j].yPct);
        assert.ok(dx >= 17.5 || dy >= 8.2, `Pins ${i} and ${j} must never overlap`);
      }
    }

    const handles = buildBlackettApparatus(BLACKETT_COMPONENTS);
    assert.ok(handles.dropletInstancedMesh.count > 150);
    handles.setCutaway(true);
    handles.setCutaway(false);
    handles.disposeExtra();
    disposeObject3DDeep(handles.root);
  });

  await t.test("Penning Trap Mass Spectrometer (10⁻⁸ u precision) & ¹₁H(n, γ)²₁H Gamma Spectroscopy", () => {
    assert.strictEqual(PENNING_TARGET_NUCLIDES.length, 8);
    assert.ok(PENNING_GAMMA_CAMERA_PRESETS.length >= 3);

    const fe56At7T = measurePenningIon({ nuclideId: "Fe56", magneticFieldT: 7.0, seed: 42 });
    const fe56At9T = measurePenningIon({ nuclideId: "Fe56", magneticFieldT: 9.0, seed: 42 });
    assert.ok(
      Math.abs(fe56At7T.measuredMassU - fe56At7T.nuclide.trueNuclearMassU) <= 1e-8,
      "Penning trap mass measurement must achieve <= 10⁻⁸ u precision",
    );
    assert.ok(
      Math.abs(fe56At9T.trueCyclotronFreqHz / fe56At7T.trueCyclotronFreqHz - 9.0 / 7.0) < 1e-9,
      "Cyclotron frequency f_c = qB/(2πm) must scale strictly linearly with B",
    );

    const h2 = measurePenningIon({ nuclideId: "H2", magneticFieldT: 7.0, seed: 42 });
    const ni62 = measurePenningIon({ nuclideId: "Ni62", magneticFieldT: 7.0, seed: 42 });
    const u235 = measurePenningIon({ nuclideId: "U235", magneticFieldT: 7.0, seed: 42 });

    // Verify canonical nuclear binding energy per nucleon curve hierarchy
    assert.ok(Math.abs(fe56At7T.bindingEnergyPerNucleonMeV - 8.79) < 0.02);
    assert.ok(ni62.bindingEnergyPerNucleonMeV >= fe56At7T.bindingEnergyPerNucleonMeV);
    assert.ok(Math.abs(u235.bindingEnergyPerNucleonMeV - 7.59) < 0.02);
    assert.ok(
      fe56At7T.bindingEnergyPerNucleonMeV > u235.bindingEnergyPerNucleonMeV &&
        u235.bindingEnergyPerNucleonMeV > h2.bindingEnergyPerNucleonMeV,
    );

    // Mode 2: Chadwick & Goldhaber ¹₁H(n, γ)²₁H direct deuteron binding energy
    const cons = verifyDeuteronCaptureConservation();
    assert.strictEqual(cons.reactants.sumA, 2);
    assert.strictEqual(cons.products.sumZ, 1);

    const specA = simulateDeuteronCaptureGammaSpectrum({
      detectorType: "HPGe",
      neutronFluxScale: 1.5,
      acquisitionSec: 60,
      seed: 99,
    });
    const specB = simulateDeuteronCaptureGammaSpectrum({
      detectorType: "HPGe",
      neutronFluxScale: 1.5,
      acquisitionSec: 60,
      seed: 99,
    });
    assert.deepStrictEqual(specA.bins, specB.bins, "Deterministic seeded Poisson MCA spectrum");
    assert.ok(Math.abs(specA.photopeakEnergyMeV - DEUTERON_CAPTURE_GAMMA_MEV) < 0.015);
    assert.ok(
      Math.abs(specA.deducedMassDefectU - DEUTERON_CAPTURE_GAMMA_MEV / PENNING_MEV_PER_U) < 3e-5,
    );
    assert.ok(Math.abs(specA.deducedMassDefectU - h2.massDefectU) < 3e-5);

    // Bounds & 3D scene verification
    const clampedState = parsePenningGammaState({ magneticFieldT: 999, neutronFluxScale: -5 });
    assert.strictEqual(clampedState.magneticFieldT, 9.0);
    assert.strictEqual(clampedState.neutronFluxScale, 0.2);

    const scene = buildPenningGammaScene();
    scene.onFrame?.(0.016, 0.5);
    scene.setCutaway?.(false);
    scene.setSelectedPart?.("hyperbolic-electrodes");
    disposeObject3DDeep(scene.root);
  });

  await t.test("Hahn–Frisch Fission Chamber Paraffin moderation jump & 5×5 Fuel Lattice k regimes", () => {
    const cons = verifyU235FissionConservation();
    assert.strictEqual(cons.reactants.sumA, 236);
    assert.strictEqual(cons.products.sumA, 236);
    assert.strictEqual(cons.reactants.sumZ, 92);
    assert.strictEqual(cons.products.sumZ, 92);

    // Without paraffin (0 cm): fast ~2 MeV neutrons -> σ_f = 1.3 b -> zero fission spikes, only ~5 mV alpha ripple
    const noParaffin = computeHahnFrischChamberResponse({
      paraffinThicknessCm: 0,
      sweepIndex: 1,
      seed: 1939,
    });
    assert.strictEqual(noParaffin.effectiveCrossSectionBarn, FAST_NEUTRON_FISSION_BARN);
    assert.strictEqual(noParaffin.meanNeutronEnergyEv, 2.0e6);
    assert.strictEqual(noParaffin.spikeCountInSweep, 0);
    assert.ok(noParaffin.oscilloscopeSamples.every((s) => s.mv < 12));

    // Sliding 10 cm paraffin moderator in: thermalizes neutrons -> σ_f > 570 b -> huge ~100 mV fission spikes!
    const withParaffin = computeHahnFrischChamberResponse({
      paraffinThicknessCm: 10,
      sweepIndex: 2,
      seed: 1939,
    });
    assert.ok(withParaffin.effectiveCrossSectionBarn > 570);
    assert.ok(withParaffin.fissionRateCps > noParaffin.fissionRateCps * 300);
    assert.ok(withParaffin.spikeCountInSweep >= 1);
    const maxMv = Math.max(...withParaffin.oscilloscopeSamples.map((s) => s.mv));
    assert.ok(maxMv > 90, "Fission fragment spikes (~100 mV) must tower ~20x over ~5 mV α ripple");

    // Mode 2: 5×5 Fuel Rod Lattice neutron multiplication across k < 1, k = 1, k > 1
    assert.strictEqual(computeMultiplicationFactorK(85).regime, "subcritical");
    assert.strictEqual(computeMultiplicationFactorK(50).regime, "critical");
    assert.strictEqual(computeMultiplicationFactorK(50).kEffective, 1.0);
    assert.strictEqual(computeMultiplicationFactorK(15).regime, "supercritical");

    let subState = createInitialFissionLatticeState(77);
    let supState = createInitialFissionLatticeState(77);
    for (let step = 0; step < 90; step++) {
      // Pass oversized rawDt = 0.25 to verify internal dt <= 0.033 clamp stability
      subState = stepFissionLatticeState(subState, 0.25, 92, 320);
      supState = stepFissionLatticeState(supState, 0.25, 10, 320);
    }
    assert.ok(
      supState.neutrons.length > subState.neutrons.length * 2.5,
      "Supercritical lattice (k > 1) must sustain vastly more neutrons than subcritical (k < 1)",
    );

    assert.ok(FISSION_CHAMBER_CAMERA_PRESETS.length >= 3);
    const parsed = parseFissionChamberState({ paraffinThicknessCm: 45, controlRodInsertionPct: -20 });
    assert.strictEqual(parsed.paraffinThicknessCm, 12);
    assert.strictEqual(parsed.controlRodInsertionPct, 0);

    const scene = buildFissionChamberScene();
    scene.setParaffinThickness(0);
    scene.setParaffinThickness(10);
    scene.setControlRodInsertion(25);
    scene.onFrame?.(0.016, 0.4);
    assert.ok(scene.latticeNeutronPool.count > 0);
    disposeObject3DDeep(scene.root);
  });

  await t.test("3D Cutaway Tokamak helical plasma (>= 1,000 ions), Lawson criterion, Q gain & D-T vs D-D comparison", () => {
    const dtCons = verifyTokamakChannelConservation("D_T");
    const ddCons = verifyTokamakChannelConservation("D_D");
    assert.strictEqual(dtCons.conservedA, true);
    assert.strictEqual(ddCons.conservedZ, true);
    assert.strictEqual(TOKAMAK_REACTION_CHANNELS.D_T.sgkEnergyMeV, 17.6);
    assert.strictEqual(TOKAMAK_REACTION_CHANNELS.D_D.sgkEnergyMeV, 4.0);
    assert.strictEqual(TOKAMAK_REACTION_CHANNELS.D_D.codataEnergyMeV, 3.27);

    const lowField = computeTokamakEquilibrium({
      channel: "D_T",
      magneticFieldT: 1.0,
      heatingPowerMW: 5,
      density20: 0.8,
    });
    const iterBurning = computeTokamakEquilibrium({
      channel: "D_T",
      magneticFieldT: 5.3,
      heatingPowerMW: 50,
      density20: 1.0,
    });
    const ddSameCond = computeTokamakEquilibrium({
      channel: "D_D",
      magneticFieldT: 5.3,
      heatingPowerMW: 50,
      density20: 1.0,
    });

    assert.ok(iterBurning.pinchRadiusNorm < lowField.pinchRadiusNorm - 0.3, "High B pinches plasma inward");
    assert.strictEqual(lowField.wallDetached, false);
    assert.strictEqual(iterBurning.wallDetached, true);
    assert.ok(lowField.temperatureK >= 1.0e7 && iterBurning.temperatureK <= 1.5e8);
    assert.ok(lowField.qGain < 0.05);
    assert.ok(iterBurning.lawsonSatisfied);
    assert.ok(iterBurning.qGain >= 9.5, `Expected ITER nominal Q ≈ 10, got ${iterBurning.qGain}`);
    assert.ok(iterBurning.fusionPowerMW > ddSameCond.fusionPowerMW * 40);

    // Deterministic helical particle stepper
    const p1 = createInitialTokamakParticleState(1200, 100, 12345);
    const p2 = createInitialTokamakParticleState(1200, 100, 12345);
    const coords1 = new Float32Array(1200 * 3);
    const coords2 = new Float32Array(1200 * 3);
    stepTokamakParticles(p1, 0.02, iterBurning, coords1);
    stepTokamakParticles(p2, 0.02, iterBurning, coords2);
    assert.deepStrictEqual(coords1, coords2);

    assert.ok(TOKAMAK_CAMERA_PRESETS.length >= 3);
    const parsed = parseTokamakState({ magneticFieldT: -2, heatingPowerMW: 500 });
    assert.strictEqual(parsed.magneticFieldT, 1.0);
    assert.strictEqual(parsed.heatingPowerMW, 60);

    const scene = buildTokamakScene();
    assert.ok(
      scene.plasmaIonMesh.count >= 1000 && TOKAMAK_PLASMA_ION_COUNT >= 1000,
      "Tokamak must instantiate >= 1,000 helical plasma ions",
    );
    scene.onFrame?.(0.016, 0.5);
    scene.setCutaway?.(false);
    scene.setCutaway?.(true);
    disposeObject3DDeep(scene.root);
  });
});
