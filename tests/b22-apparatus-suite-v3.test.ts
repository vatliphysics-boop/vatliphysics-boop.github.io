import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { disposeObject3DDeep } from "../src/simulations-v3/core/hardware-primitives";
import type { ApparatusComponent } from "../src/simulations-v3/core/types";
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
  PENNING_GAMMA_COMPONENTS,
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
  FISSION_CHAMBER_COMPONENTS,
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
  TOKAMAK_COMPONENTS,
  parseTokamakState,
} from "../src/simulations-v3/apparatus/tokamak/parts";
import { buildTokamakScene } from "../src/simulations-v3/apparatus/tokamak/geometry";

const PURPLE_HEX_REGEX = /#(a855f7|8b5cf6|c084fc|7c3aed|9333ea|6d28d9)/i;

function assertRutherfordV3Metadata(
  stationName: string,
  components: readonly ApparatusComponent[],
): void {
  assert.ok(components.length >= 6, `${stationName} must register >= 6 Rutherford-V3 components`);
  let nonZeroExplodedCount = 0;
  for (const comp of components) {
    assert.ok(comp.pinCode && comp.pinCode.length > 0, `${stationName}:${comp.id} missing pinCode`);
    assert.ok(comp.pinLabel && comp.pinLabel.length > 0, `${stationName}:${comp.id} missing pinLabel`);
    assert.ok(
      comp.pinAccent && !PURPLE_HEX_REGEX.test(comp.pinAccent),
      `${stationName}:${comp.id} must have non-purple pinAccent`,
    );
    assert.ok(
      Array.isArray(comp.anchor3D) &&
        comp.anchor3D.length === 3 &&
        comp.anchor3D.every((v) => Number.isFinite(v)),
      `${stationName}:${comp.id} missing valid 3D anchor3D`,
    );
    assert.ok(
      Array.isArray(comp.explodedOffset) &&
        comp.explodedOffset.length === 3 &&
        comp.explodedOffset.every((v) => Number.isFinite(v)),
      `${stationName}:${comp.id} missing valid 3D explodedOffset`,
    );
    if (comp.explodedOffset.some((v) => Math.abs(v) > 0.01)) {
      nonZeroExplodedCount += 1;
    }
    assert.ok(comp.materialVi && comp.materialVi.length > 10, `${stationName}:${comp.id} missing materialVi`);
    assert.ok(
      comp.whatIfRemovedVi && comp.whatIfRemovedVi.length > 10,
      `${stationName}:${comp.id} missing whatIfRemovedVi`,
    );
  }
  assert.ok(
    nonZeroExplodedCount >= 5,
    `${stationName} must have >= 5 subassemblies with non-zero explodedOffset`,
  );
}

test("B22 V3 Experimental Apparatus Suite: Blackett upgrades, Penning-Gamma, Fission Chamber & Tokamak", async (t) => {
  await t.test("Blackett adiabatic piston stroke, InstancedMesh tracks, cutaway, Exploded View & zero-collision 3D pins", () => {
    assertRutherfordV3Metadata("blackett", BLACKETT_COMPONENTS);

    const startStroke = computeBlackettAdiabaticStroke(0);
    const expandedStroke = computeBlackettAdiabaticStroke(0.2);
    assert.ok(startStroke.pistonOffsetY > 0.1, "Piston starts elevated before adiabatic snap");
    assert.strictEqual(expandedStroke.pistonOffsetY, 0);
    assert.ok(expandedStroke.expansionRatio > 1.3);
    assert.ok(expandedStroke.gasTempK < startStroke.gasTempK - 25);
    assert.ok(expandedStroke.supersaturation > 4.0);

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

    const lidMesh = handles.components.get("observation-window")?.mesh;
    const pistonMesh = handles.components.get("adiabatic-piston")?.mesh;
    const camsMesh = handles.components.get("stereo-cameras")?.mesh;
    assert.ok(lidMesh && pistonMesh && camsMesh);
    const baseLidY = lidMesh.position.y;
    const basePistonY = pistonMesh.position.y;

    handles.setExploded(1);
    assert.strictEqual(handles.getExplodedAmount(), 1);
    assert.ok(lidMesh.position.y > baseLidY + 1.0, "Glass lid must lift upward in Exploded View");
    assert.ok(pistonMesh.position.y < basePistonY - 0.8, "Adiabatic piston base must drop downward in Exploded View");
    assert.ok(camsMesh.position.y > 1.5, "Twin stereoscopic cameras must lift above glass lid in Exploded View");

    handles.setExploded(0);
    assert.ok(Math.abs(lidMesh.position.y - baseLidY) < 1e-6);
    handles.setCutaway(true);
    handles.setCutaway(false);
    handles.disposeExtra();
    disposeObject3DDeep(handles.root);
  });

  await t.test("Penning Trap Mass Spectrometer (10⁻⁸ u precision), ¹₁H(n, γ)²₁H & Exploded View", () => {
    assertRutherfordV3Metadata("penning-gamma", PENNING_GAMMA_COMPONENTS);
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

    assert.ok(Math.abs(fe56At7T.bindingEnergyPerNucleonMeV - 8.79) < 0.02);
    assert.ok(ni62.bindingEnergyPerNucleonMeV >= fe56At7T.bindingEnergyPerNucleonMeV);
    assert.ok(Math.abs(u235.bindingEnergyPerNucleonMeV - 7.59) < 0.02);
    assert.ok(
      fe56At7T.bindingEnergyPerNucleonMeV > u235.bindingEnergyPerNucleonMeV &&
        u235.bindingEnergyPerNucleonMeV > h2.bindingEnergyPerNucleonMeV,
    );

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

    const clampedState = parsePenningGammaState({ magneticFieldT: 999, neutronFluxScale: -5 });
    assert.strictEqual(clampedState.magneticFieldT, 9.0);
    assert.strictEqual(clampedState.neutronFluxScale, 0.2);

    const scene = buildPenningGammaScene();
    assert.strictEqual(typeof scene.setExploded, "function");
    const solenoidGroup = scene.root.children.find((c) => c.userData?.partId === "superconducting-solenoid");
    assert.ok(solenoidGroup);
    const baseY = solenoidGroup.position.y;
    scene.setExploded?.(1);
    assert.ok(solenoidGroup.position.y > baseY + 1.1, "Superconducting cryostat must separate at setExploded(1)");
    scene.setExploded?.(0);
    assert.ok(Math.abs(solenoidGroup.position.y - baseY) < 1e-6);

    scene.onFrame?.(0.016, 0.5);
    scene.setCutaway?.(false);
    scene.setSelectedPart?.("hyperbolic-electrodes");
    disposeObject3DDeep(scene.root);
  });

  await t.test("Hahn–Frisch Fission Chamber Paraffin moderation jump, 5×5 Fuel Lattice k regimes & Exploded View", () => {
    assertRutherfordV3Metadata("fission-chamber", FISSION_CHAMBER_COMPONENTS);

    const cons = verifyU235FissionConservation();
    assert.strictEqual(cons.reactants.sumA, 236);
    assert.strictEqual(cons.products.sumA, 236);
    assert.strictEqual(cons.reactants.sumZ, 92);
    assert.strictEqual(cons.products.sumZ, 92);

    const noParaffin = computeHahnFrischChamberResponse({
      paraffinThicknessCm: 0,
      sweepIndex: 1,
      seed: 1939,
    });
    assert.strictEqual(noParaffin.effectiveCrossSectionBarn, FAST_NEUTRON_FISSION_BARN);
    assert.strictEqual(noParaffin.meanNeutronEnergyEv, 2.0e6);
    assert.strictEqual(noParaffin.spikeCountInSweep, 0);
    assert.ok(noParaffin.oscilloscopeSamples.every((s) => s.mv < 12));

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

    assert.strictEqual(computeMultiplicationFactorK(85).regime, "subcritical");
    assert.strictEqual(computeMultiplicationFactorK(50).regime, "critical");
    assert.strictEqual(computeMultiplicationFactorK(50).kEffective, 1.0);
    assert.strictEqual(computeMultiplicationFactorK(15).regime, "supercritical");

    let subState = createInitialFissionLatticeState(77);
    let supState = createInitialFissionLatticeState(77);
    for (let step = 0; step < 90; step++) {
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
    assert.strictEqual(typeof scene.setExploded, "function");
    const icGroup = scene.root.children.find((c) => c.userData?.partId === "ionization-chamber");
    const crdmGroup = scene.root.children.find((c) => c.userData?.partId === "control-rod-spider");
    assert.ok(icGroup && crdmGroup);
    scene.setExploded?.(1);
    assert.ok(icGroup.position.y > 0.9, "ConFlat ionization chamber must lift at setExploded(1)");
    assert.ok(crdmGroup.position.y > 1.2, "Control rod drive assembly must lift at setExploded(1)");
    scene.setExploded?.(0);

    scene.setParaffinThickness(0);
    scene.setParaffinThickness(10);
    scene.setControlRodInsertion(25);
    scene.onFrame?.(0.016, 0.4);
    assert.ok(scene.latticeNeutronPool.count > 0);
    disposeObject3DDeep(scene.root);
  });

  await t.test("3D Cutaway Tokamak helical plasma (>= 1,000 ions), Lawson criterion, Q gain & Exploded View", () => {
    assertRutherfordV3Metadata("tokamak", TOKAMAK_COMPONENTS);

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
    assert.strictEqual(typeof scene.setExploded, "function");
    const csGroup = scene.root.children.find((c) => c.userData?.partId === "central-solenoid");
    const tfGroup = scene.root.children.find((c) => c.userData?.partId === "tf-pf-coils");
    assert.ok(csGroup && tfGroup);
    scene.setExploded?.(1);
    assert.ok(csGroup.position.y > 2.0, "Central Solenoid must lift high at setExploded(1)");
    assert.ok(tfGroup.position.y > 1.3, "TF/PF/Cryostat assembly must lift upward at setExploded(1)");
    scene.setExploded?.(0);

    scene.onFrame?.(0.016, 0.5);
    scene.setCutaway?.(false);
    scene.setCutaway?.(true);
    disposeObject3DDeep(scene.root);
  });

  await t.test("All 4 B22 2D Pedagogical Schematics enforce viewBox='0 0 980 540' and zero purple colors", () => {
    const diagramPaths = [
      "src/simulations-v3/apparatus/blackett/BlackettFallbackDiagram.tsx",
      "src/simulations-v3/apparatus/penning-gamma-spectrometer/PenningGammaFallbackDiagram.tsx",
      "src/simulations-v3/apparatus/fission-chamber/FissionChamberFallbackDiagram.tsx",
      "src/simulations-v3/apparatus/tokamak/TokamakFallbackDiagram.tsx",
    ];
    for (const rel of diagramPaths) {
      const src = readFileSync(resolve(process.cwd(), rel), "utf8");
      assert.ok(src.includes('viewBox="0 0 980 540"'), `${rel} must use viewBox="0 0 980 540"`);
      assert.ok(!PURPLE_HEX_REGEX.test(src), `${rel} must not contain purple hex colors`);
    }
  });
});
