import assert from "node:assert/strict";
import { describe, it } from "node:test";
import * as THREE from "three";

import {
  halfActivityBracket,
  SGK_25_1_HALF_ACTIVITY,
  SGK_TABLE_25_1,
} from "@/lib/sgk-b25-decay";
import { disposeObject3DDeep } from "../src/simulations-v3/core/hardware-primitives";
import type { ApparatusCameraSpec, ApparatusComponent } from "../src/simulations-v3/core/types";

import {
  ALPHA_IONIZATION_CUTOFF_CM,
  computeAbsorberTransmission,
  computeAirIonizationNearKnob,
  createElectroscopeEngine,
  DEFAULT_CHARGED_LEAF_ANGLE_DEG,
} from "../src/simulations-v3/physics/electroscope-engine";
import {
  ELECTROSCOPE_CAMERA_PRESETS,
  ELECTROSCOPE_COMPONENTS,
} from "../src/simulations-v3/apparatus/electroscope-ionization/parts";
import { buildElectroscopeSceneRig } from "../src/simulations-v3/apparatus/electroscope-ionization/geometry";

import {
  analyzeHalfActivityFromRows,
  BA137M_TRUE_HALF_LIFE_SEC,
  computeLnActivityRegression,
  createBa137mScalerEngine,
  SGK_B25_HALF_LIFE_TOLERANCE_SEC,
} from "../src/simulations-v3/physics/ba137m-scaler-engine";
import {
  BA137M_SCALER_CAMERA_PRESETS,
  BA137M_SCALER_COMPONENTS,
} from "../src/simulations-v3/apparatus/ba137m-scaler-logger/parts";
import { buildBa137mScalerSceneRig } from "../src/simulations-v3/apparatus/ba137m-scaler-logger/geometry";

import {
  computeAlphaDecayRecoilKinematics,
  computeMassDefectAndQ,
  computeTwoBodyBreakupKinematics,
  createMcaSpectrumEngine,
  energyMeVToChannel,
  MCA_REACTION_CASES,
  MEV_PER_U,
  verifyReactionConservation,
  type McaReactionCaseId,
} from "../src/simulations-v3/physics/mca-spectrum-engine";
import {
  MCA_SPECTRUM_CAMERA_PRESETS,
  MCA_SPECTRUM_COMPONENTS,
} from "../src/simulations-v3/apparatus/mca-spectrum-station/parts";
import { buildMcaSpectrumSceneRig } from "../src/simulations-v3/apparatus/mca-spectrum-station/geometry";

const PURPLE_HEX_RE = /^#(8b5cf6|a855f7|c084fc|9333ea|7e22ce|6d28d9)/i;

function assertRutherfordV3StationUpgrade(
  stationLabel: string,
  presets: readonly ApparatusCameraSpec<string>[],
  components: readonly ApparatusComponent[],
  root: THREE.Group,
  setExploded: (amount: number) => void,
): void {
  assert.ok(presets.length >= 4, `${stationLabel}: expected >= 4 camera presets`);
  const explodedPreset = presets.find((p) => p.mode === "exploded");
  assert.ok(explodedPreset, `${stationLabel}: missing "exploded" camera preset`);
  assert.equal(explodedPreset.autoExploded, true);

  let nonZeroExplodedParts = 0;
  const topPartObjects = new Map<string, THREE.Object3D>();
  for (const child of root.children) {
    const pid = child.userData?.partId;
    if (typeof pid === "string" && !topPartObjects.has(pid)) {
      topPartObjects.set(pid, child);
    }
  }

  for (const comp of components) {
    assert.ok(comp.pinCode && comp.pinCode.length > 0, `${stationLabel}/${comp.id}: missing pinCode`);
    assert.ok(comp.pinLabel && comp.pinLabel.length > 0, `${stationLabel}/${comp.id}: missing pinLabel`);
    assert.ok(comp.pinAccent && !PURPLE_HEX_RE.test(comp.pinAccent), `${stationLabel}/${comp.id}: invalid pinAccent`);
    assert.ok(comp.materialVi && comp.materialVi.length > 15, `${stationLabel}/${comp.id}: missing materialVi`);
    assert.ok(comp.whatIfRemovedVi && comp.whatIfRemovedVi.length > 15, `${stationLabel}/${comp.id}: missing whatIfRemovedVi`);

    assert.ok(comp.anchor3D && comp.anchor3D.length === 3, `${stationLabel}/${comp.id}: missing anchor3D`);
    comp.anchor3D.forEach((v) => assert.ok(Number.isFinite(v)));

    assert.ok(comp.explodedOffset && comp.explodedOffset.length === 3, `${stationLabel}/${comp.id}: missing explodedOffset`);
    comp.explodedOffset.forEach((v) => assert.ok(Number.isFinite(v)));

    assert.ok(
      comp.inspectCameraOffset && comp.inspectCameraOffset.length === 3,
      `${stationLabel}/${comp.id}: missing inspectCameraOffset`,
    );

    const mag = Math.hypot(comp.explodedOffset[0], comp.explodedOffset[1], comp.explodedOffset[2]);
    if (mag > 0.05) nonZeroExplodedParts += 1;
  }

  assert.ok(
    nonZeroExplodedParts >= 5,
    `${stationLabel}: expected >= 5 parts with non-zero explodedOffset, got ${nonZeroExplodedParts}`,
  );

  // Record base positions at setExploded(0)
  setExploded(0);
  const basePositions = new Map<string, THREE.Vector3>();
  for (const [pid, obj] of topPartObjects.entries()) {
    basePositions.set(pid, obj.position.clone());
  }

  // Trigger full exploded separation setExploded(1)
  setExploded(1);
  let movedGroups = 0;
  for (const comp of components) {
    const obj = topPartObjects.get(comp.id);
    const base = basePositions.get(comp.id);
    const off = comp.explodedOffset;
    if (!obj || !base || !off) continue;
    const expectedMag = Math.hypot(off[0], off[1], off[2]);
    if (expectedMag > 0.01) {
      const dx = obj.position.x - base.x;
      const dy = obj.position.y - base.y;
      const dz = obj.position.z - base.z;
      assert.ok(Math.abs(dx - off[0]) < 1e-6, `${stationLabel}/${comp.id}: dx mismatch`);
      assert.ok(Math.abs(dy - off[1]) < 1e-6, `${stationLabel}/${comp.id}: dy mismatch`);
      assert.ok(Math.abs(dz - off[2]) < 1e-6, `${stationLabel}/${comp.id}: dz mismatch`);
      movedGroups += 1;
    }
  }
  assert.ok(movedGroups >= 5, `${stationLabel}: setExploded(1) must separate >= 5 part groups`);

  let hasVisibleGuideLines = false;
  root.traverse((obj) => {
    if (obj instanceof THREE.LineSegments && obj.visible) {
      hasVisibleGuideLines = true;
    }
  });
  assert.equal(hasVisibleGuideLines, true, `${stationLabel}: expected visible exploded guide lines`);

  // Restore assembled state setExploded(0)
  setExploded(0);
  for (const [pid, obj] of topPartObjects.entries()) {
    const base = basePositions.get(pid)!;
    assert.ok(obj.position.distanceTo(base) < 1e-6, `${stationLabel}/${pid}: failed to restore base position`);
  }
}

describe("B25 V3 Suite — 1. Gold-Leaf Electroscope Air Ionization (SGK Hình 25.1)", () => {
  it("preserves gold-leaf deflection when source shutter is closed (< 0.02 deg/s leakage)", () => {
    const engine = createElectroscopeEngine(101);
    let state = engine.initialState;
    assert.equal(state.data.shutterOpen, false);
    assert.equal(state.data.leafAngleDeg, DEFAULT_CHARGED_LEAF_ANGLE_DEG);

    for (let i = 0; i < 600; i++) {
      state = engine.step(state, 1 / 60);
    }
    const dropDeg = DEFAULT_CHARGED_LEAF_ANGLE_DEG - state.data.leafAngleDeg;
    assert.ok(dropDeg >= 0 && dropDeg < 0.2, `Expected < 0.2° drop in 10 s, got ${dropDeg}`);
    assert.equal(state.data.diagnostics.ionizationCurrentPa, 0);
  });

  it("rapidly discharges leaf with close Po-210 alpha source (d = 3.5 cm) and halts immediately when 0.1 mm paper is inserted", () => {
    const engine = createElectroscopeEngine(202);
    let state = engine.dispatch(engine.initialState, { type: "set_shutter", open: true });
    assert.equal(state.data.source, "po210_alpha");
    assert.equal(state.data.distanceCm, 3.5);
    assert.ok(state.data.diagnostics.reachesKnob);
    assert.ok(state.data.diagnostics.dischargeRateDegPerSec > 5.0);

    for (let i = 0; i < 120; i++) {
      state = engine.step(state, 1 / 60);
    }
    const angleAfterAlpha = state.data.leafAngleDeg;
    assert.ok(angleAfterAlpha < 30, `Expected rapid alpha collapse < 30°, got ${angleAfterAlpha}`);
    assert.ok(state.data.airIons.length > 10, "Expected dense (+/-) air ion cloud");

    state = engine.dispatch(state, { type: "set_absorber", absorber: "paper_01mm" });
    assert.equal(state.data.diagnostics.blockedByAbsorber, true);
    assert.equal(state.data.diagnostics.reachesKnob, false);
    assert.equal(state.data.diagnostics.ionizationCurrentPa, 0);
    assert.ok(state.data.diagnostics.dischargeRateDegPerSec < 0.02);

    for (let i = 0; i < 120; i++) {
      state = engine.step(state, 1 / 60);
    }
    const postPaperDrop = angleAfterAlpha - state.data.leafAngleDeg;
    assert.ok(
      postPaperDrop < 0.04,
      `Paper must halt alpha collapse immediately, got drop ${postPaperDrop}`,
    );
  });

  it("cuts off alpha ionization when source is pulled beyond d > 5.5 cm in air, while beta penetrates paper and stops at 3 mm Al", () => {
    const engine = createElectroscopeEngine(303);
    let state = engine.dispatch(engine.initialState, { type: "set_shutter", open: true });
    state = engine.dispatch(state, {
      type: "set_distance_cm",
      distanceCm: ALPHA_IONIZATION_CUTOFF_CM + 1.0,
    });

    assert.equal(state.data.diagnostics.outOfAirRange, true);
    assert.equal(state.data.diagnostics.reachesKnob, false);
    assert.equal(state.data.diagnostics.ionizationCurrentPa, 0);
    assert.ok(state.data.diagnostics.dischargeRateDegPerSec < 0.02);

    assert.equal(computeAbsorberTransmission("sr90_beta", "paper_01mm"), 0.9);
    assert.equal(computeAbsorberTransmission("sr90_beta", "aluminum_3mm"), 0);

    const betaPaperDiag = computeAirIonizationNearKnob({
      source: "sr90_beta",
      distanceCm: 3.5,
      absorber: "paper_01mm",
      shutterOpen: true,
      leafAngleDeg: 40,
    });
    const betaAlDiag = computeAirIonizationNearKnob({
      source: "sr90_beta",
      distanceCm: 3.5,
      absorber: "aluminum_3mm",
      shutterOpen: true,
      leafAngleDeg: 40,
    });
    const gammaDiag = computeAirIonizationNearKnob({
      source: "co60_gamma",
      distanceCm: 3.5,
      absorber: "aluminum_3mm",
      shutterOpen: true,
      leafAngleDeg: 40,
    });

    assert.ok(betaPaperDiag.dischargeRateDegPerSec > 1.0);
    assert.ok(betaAlDiag.dischargeRateDegPerSec < 0.02);
    assert.ok(
      gammaDiag.dischargeRateDegPerSec > 0.05 &&
        gammaDiag.dischargeRateDegPerSec < betaPaperDiag.dischargeRateDegPerSec,
    );
  });

  it("builds Rutherford-V3 Electroscope 3D rig with anchor3D, explodedOffset, setExploded(1), dynamic anchors, and clean disposal", () => {
    assert.ok(ELECTROSCOPE_COMPONENTS.length >= 7);

    const engine = createElectroscopeEngine(404);
    let state = engine.dispatch(engine.initialState, { type: "set_shutter", open: true });
    state = engine.step(state, 0.02);

    const rig = buildElectroscopeSceneRig();
    rig.updateFromState(state.data, state.clock);
    rig.setCutaway(true);
    rig.setSelectedPart("brass_knob_rod");

    assertRutherfordV3StationUpgrade(
      "Electroscope",
      ELECTROSCOPE_CAMERA_PRESETS,
      ELECTROSCOPE_COMPONENTS,
      rig.root,
      (amt) => rig.setExploded(amt),
    );

    const dyn0 = rig.getDynamicAnchors();
    assert.ok(dyn0.source_clamp_rail && dyn0.absorber_slot);
    rig.setExploded(1);
    const dynExp = rig.getDynamicAnchors();
    assert.ok(dynExp.source_clamp_rail![0] < dyn0.source_clamp_rail![0] - 0.5);
    rig.setExploded(0);

    let instancedCount = 0;
    const seenParts = new Set<string>();
    rig.root.traverse((obj) => {
      if (obj instanceof THREE.InstancedMesh) instancedCount += 1;
      if (typeof obj.userData?.partId === "string") seenParts.add(obj.userData.partId);
    });

    assert.ok(instancedCount >= 2, "Expected InstancedMesh pools for tracks & air ions");
    for (const comp of ELECTROSCOPE_COMPONENTS) {
      assert.ok(seenParts.has(comp.id), `Missing 3D tagged partId: ${comp.id}`);
    }

    rig.setCutaway(false);
    rig.setSelectedPart(null);
    disposeObject3DDeep(rig.root);
  });
});

describe("B25 V3 Suite — 2. Ba-137m Scaler-Logger & SGK Table 25.1 Metrology", () => {
  it("reproduces the exact 8 rows of SGK Table 25.1, H0/2 = 75.5 Bq, 30–60 s bracket, and T ≈ 39.5 s", () => {
    const engine = createBa137mScalerEngine(2026);
    const fullState = engine.dispatch(engine.initialState, {
      type: "acquire_all_timestamps",
    });

    const expectedPairs: readonly [number, number][] = [
      [0, 151],
      [30, 85],
      [60, 55],
      [120, 31],
      [180, 22],
      [240, 15],
      [300, 11],
      [360, 9],
    ];

    assert.equal(fullState.data.rows.length, 8);
    assert.equal(SGK_TABLE_25_1.length, 8);
    fullState.data.rows.forEach((row, idx) => {
      assert.equal(row.t, expectedPairs[idx][0]);
      assert.equal(row.displayedActivityBq, expectedPairs[idx][1]);
      assert.equal(row.netActivityBq, SGK_TABLE_25_1[idx].h);
      assert.ok(row.poissonSigmaCounts > 0);
      assert.ok(row.sigmaActivityBq > 0);
    });

    const analysis = analyzeHalfActivityFromRows(
      fullState.data.rows.map((r) => ({ t: r.t, h: r.displayedActivityBq })),
    );
    const sgkBracket = halfActivityBracket();

    assert.ok(analysis !== null);
    assert.equal(analysis.halfActivityBq, 75.5);
    assert.equal(analysis.halfActivityBq, SGK_25_1_HALF_ACTIVITY);
    assert.equal(analysis.bracketFromSec, 30);
    assert.equal(analysis.bracketToSec, 60);
    assert.ok(Math.abs(analysis.linearHalfLifeSec - 39.5) < 1e-9);
    assert.ok(Math.abs(analysis.linearHalfLifeSec - sgkBracket.linearEstimateSeconds) < 1e-9);
    assert.equal(analysis.withinSgkTolerance, true);
    assert.ok(
      analysis.linearHalfLifeSec >= SGK_B25_HALF_LIFE_TOLERANCE_SEC.min &&
        analysis.linearHalfLifeSec <= SGK_B25_HALF_LIFE_TOLERANCE_SEC.max,
    );
  });

  it("handles natural background subtraction & linearizes ln H(t) accurately for Ba-137m (T = 153 s)", () => {
    const engine = createBa137mScalerEngine(5150);
    let state = engine.dispatch(engine.initialState, { type: "acquire_all_timestamps" });
    assert.equal(state.data.subtractBackground, true);
    assert.equal(state.data.rows[0].displayedActivityBq, 151);

    state = engine.dispatch(state, { type: "toggle_subtract_background" });
    assert.equal(state.data.subtractBackground, false);
    assert.equal(
      state.data.rows[0].displayedActivityBq,
      151 + state.data.backgroundBq,
    );

    let baState = engine.dispatch(state, { type: "set_mode", mode: "ba137m_lab" });
    baState = engine.dispatch(baState, { type: "acquire_all_timestamps" });
    const reg = computeLnActivityRegression(
      baState.data.rows.map((r) => ({ t: r.t, h: r.netActivityBq })),
    );
    assert.ok(reg !== null);
    assert.ok(reg.slopePerSec < 0);
    assert.ok(reg.rSquared > 0.985, `Expected high linear fit R² > 0.985, got ${reg.rSquared}`);
    assert.ok(
      Math.abs(reg.fittedHalfLifeSec - BA137M_TRUE_HALF_LIFE_SEC) < 12,
      `Expected fitted T near 153 s, got ${reg.fittedHalfLifeSec}`,
    );
  });

  it("builds Rutherford-V3 Ba-137m Scaler-Logger 3D rig with anchor3D, explodedOffset, setExploded(1), and InstancedMesh", () => {
    const engine = createBa137mScalerEngine(777);
    let state = engine.initialState;
    for (let i = 0; i < 15; i++) {
      state = engine.step(state, 0.03);
    }

    const rig = buildBa137mScalerSceneRig();
    rig.updateFromState(state.data, state.clock);
    rig.setCutaway(true);
    rig.setSelectedPart("lead_shield_castle");

    assertRutherfordV3StationUpgrade(
      "Ba137mScaler",
      BA137M_SCALER_CAMERA_PRESETS,
      BA137M_SCALER_COMPONENTS,
      rig.root,
      (amt) => rig.setExploded(amt),
    );

    const seenParts = new Set<string>();
    let hasInstanced = false;
    rig.root.traverse((obj) => {
      if (obj instanceof THREE.InstancedMesh) hasInstanced = true;
      if (typeof obj.userData?.partId === "string") seenParts.add(obj.userData.partId);
    });

    assert.equal(hasInstanced, true);
    for (const comp of BA137M_SCALER_COMPONENTS) {
      assert.ok(seenParts.has(comp.id), `Missing 3D tagged partId: ${comp.id}`);
    }
    disposeObject3DDeep(rig.root);
  });
});

describe("B25 V3 Suite — 3. Multi-Channel Analyzer (MCA) & Nuclear Reaction Kinematics", () => {
  it("verifies nucleon A and charge Z conservation plus Q = Δm * 931.5 MeV across all 4 curated reactions", () => {
    const caseIds = Object.keys(MCA_REACTION_CASES) as McaReactionCaseId[];
    assert.ok(caseIds.length >= 4);

    for (const id of caseIds) {
      const rxn = MCA_REACTION_CASES[id];
      const cons = verifyReactionConservation(rxn);
      assert.equal(cons.conservedA, true, `A conservation failed for ${id}`);
      assert.equal(cons.conservedZ, true, `Z conservation failed for ${id}`);

      const massCalc = computeMassDefectAndQ(
        rxn.reactants.map((r) => r.massU),
        rxn.products.map((p) => p.massU),
      );
      assert.ok(massCalc.deltaMU > 0);
      assert.ok(Math.abs(massCalc.qMeV - massCalc.deltaMU * MEV_PER_U) < 1e-5);
      assert.ok(Math.abs(rxn.qMeV - massCalc.qMeV) < 0.002);
    }
  });

  it("computes exact two-body recoil kinematics K_alpha = Q*(A-4)/A and K_daughter = Q*4/A for Po-210, Ra-226, and B-10(n,alpha)", () => {
    const po210 = MCA_REACTION_CASES.po210_alpha;
    assert.ok(Math.abs(po210.qMeV - 5.407) < 0.002);
    assert.ok(Math.abs(po210.primaryPeakMeV - 5.304) < 0.002);
    assert.ok(Math.abs(po210.secondaryPeakMeV - 0.103) < 0.002);

    const kinPo = computeAlphaDecayRecoilKinematics(po210.qMeV, 210);
    assert.ok(Math.abs(kinPo.kAlphaMeV - (po210.qMeV * 206) / 210) < 1e-12);
    assert.ok(Math.abs(kinPo.kDaughterMeV - (po210.qMeV * 4) / 210) < 1e-12);
    assert.ok(Math.abs(kinPo.sumKMeV - po210.qMeV) < 1e-12);
    assert.ok(kinPo.momentumBalanceResidual < 1e-11);

    const b10Kin = computeTwoBodyBreakupKinematics(MCA_REACTION_CASES.b10_neutron_alpha.qMeV, 4, 7);
    assert.ok(b10Kin.momentumResidual < 1e-11);
    assert.ok(Math.abs(b10Kin.k1MeV - 1.776) < 0.003);
    assert.ok(Math.abs(b10Kin.k2MeV - 1.015) < 0.003);
  });

  it("produces deterministic MCA spectral peaks and builds Rutherford-V3 3D vacuum chamber rig with setExploded(1)", () => {
    const engA = createMcaSpectrumEngine(9001);
    const engB = createMcaSpectrumEngine(9001);

    let stateA = engA.dispatch(engA.initialState, { type: "burst_events", count: 800 });
    let stateB = engB.dispatch(engB.initialState, { type: "burst_events", count: 800 });
    stateA = engA.step(stateA, 0.025);
    stateB = engB.step(stateB, 0.025);

    assert.deepEqual(
      stateA.data.bins.map((b) => b.counts),
      stateB.data.bins.map((b) => b.counts),
    );

    const alphaCh = energyMeVToChannel(5.304);
    const recoilCh = energyMeVToChannel(0.103);
    const nearAlphaCounts =
      stateA.data.bins[alphaCh - 1].counts +
      stateA.data.bins[alphaCh].counts +
      stateA.data.bins[alphaCh + 1].counts;
    const nearRecoilCounts =
      stateA.data.bins[recoilCh - 1].counts +
      stateA.data.bins[recoilCh].counts +
      stateA.data.bins[recoilCh + 1].counts;

    assert.ok(nearAlphaCounts > 200, `Expected strong K_alpha peak, got ${nearAlphaCounts}`);
    assert.ok(nearRecoilCounts > 80, `Expected distinct Pb-206 recoil peak, got ${nearRecoilCounts}`);

    const rig = buildMcaSpectrumSceneRig();
    rig.updateFromState(stateA.data, stateA.clock);
    rig.setCutaway(true);
    rig.setSelectedPart("silicon_pips_detector");

    assertRutherfordV3StationUpgrade(
      "McaSpectrum",
      MCA_SPECTRUM_CAMERA_PRESETS,
      MCA_SPECTRUM_COMPONENTS,
      rig.root,
      (amt) => rig.setExploded(amt),
    );

    const seenParts = new Set<string>();
    let instancedCount = 0;
    rig.root.traverse((obj) => {
      if (obj instanceof THREE.InstancedMesh) instancedCount += 1;
      if (typeof obj.userData?.partId === "string") seenParts.add(obj.userData.partId);
    });
    assert.ok(instancedCount >= 2, "Expected InstancedMesh for chamber tracks & live 3D MCA histogram");
    for (const comp of MCA_SPECTRUM_COMPONENTS) {
      assert.ok(seenParts.has(comp.id), `Missing 3D tagged partId: ${comp.id}`);
    }
    disposeObject3DDeep(rig.root);
  });
});
