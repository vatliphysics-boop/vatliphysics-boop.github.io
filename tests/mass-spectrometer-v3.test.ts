import test from "node:test";
import assert from "node:assert/strict";
import {
  ATOMIC_MASS_UNIT_KG,
  ELEMENTARY_CHARGE_C,
  MASS_SPEC_ELEMENTS,
  MASS_SPEC_LIMITS,
  NUCLEAR_R0_FM,
  buildSgkTable211Rows,
  computeMagneticRadiusMeters,
  computeNuclearRadiusFm,
  computeNuclearRadiusMeters,
  computeNuclideComposition,
  computeWienVelocity,
  simulateMassSpectrometer,
} from "../src/simulations-v3/physics/mass-spectrometer-engine";
import {
  MASS_SPEC_CAMERA_PRESETS,
  MASS_SPEC_COMPONENTS,
  MASS_SPECTROMETER_COMPONENTS,
  getMassSpecComponent,
  massSpecRegistry,
} from "../src/simulations-v3/apparatus/mass-spectrometer/parts";
import {
  buildMassSpectrometerScene,
  radiusMetersToWorldUnits,
} from "../src/simulations-v3/apparatus/mass-spectrometer/geometry";
import {
  ATOMIC_CAMERA_PRESETS,
  ATOMIC_MODELS_COMPONENTS,
  atomicModelsRegistry,
} from "../src/simulations-v3/apparatus/atomic-models/parts";
import { buildAtomicModelsScene } from "../src/simulations-v3/apparatus/atomic-models/geometry";
import {
  computePhosphorDecay,
  sampleExperimentalBeamRay,
  ZNS_PHOSPHOR_TAU_SEC,
} from "../src/simulations-v3/physics/rutherford-engine";
import {
  buildHydrogen1s3DCloud,
  computeThomsonDeflectionDeg,
} from "../src/simulations-v3/physics/atomic-models-engine";
import { createSeededRng } from "../src/simulations-v3/core/types";

test("Bainbridge–Aston Mass Spectrometer V3 Physics Engine", async (t) => {
  await t.test("Wien velocity filter computes exact v = E / B0 and validates inputs", () => {
    assert.strictEqual(computeWienVelocity(48000, 0.24), 200000);
    assert.strictEqual(computeWienVelocity(60000, 0.3), 200000);
    assert.strictEqual(computeWienVelocity(0, 0.25), 0);
    assert.throws(() => computeWienVelocity(-100, 0.2), RangeError);
    assert.throws(() => computeWienVelocity(40000, 0), RangeError);
    assert.throws(() => computeWienVelocity(40000, -0.1), RangeError);
  });

  await t.test("Magnetic sector radius scales strictly as R ∝ A at fixed (v, q, B)", () => {
    const v = 1.8e5;
    const b = 0.25;
    const r1 = computeMagneticRadiusMeters({
      massNumberA: 1,
      velocityMPerS: v,
      analyzingMagneticT: b,
      chargeNumber: 1,
    });
    const r20 = computeMagneticRadiusMeters({
      massNumberA: 20,
      velocityMPerS: v,
      analyzingMagneticT: b,
      chargeNumber: 1,
    });
    const r22 = computeMagneticRadiusMeters({
      massNumberA: 22,
      velocityMPerS: v,
      analyzingMagneticT: b,
      chargeNumber: 1,
    });

    const expectedR1 = (1 * ATOMIC_MASS_UNIT_KG * v) / (ELEMENTARY_CHARGE_C * b);
    assert.ok(Math.abs(r1 - expectedR1) < 1e-12);
    assert.ok(Math.abs(r20 / r1 - 20) < 1e-12);
    assert.ok(Math.abs(r22 / r20 - 22 / 20) < 1e-12);
  });

  await t.test("Magnetic sector radius R decreases inversely when analyzing field B increases", () => {
    const rLowB = computeMagneticRadiusMeters({
      massU: 19.99244,
      velocityMPerS: 1.5e5,
      analyzingMagneticT: 0.2,
    });
    const rMidB = computeMagneticRadiusMeters({
      massU: 19.99244,
      velocityMPerS: 1.5e5,
      analyzingMagneticT: 0.4,
    });
    const rHighB = computeMagneticRadiusMeters({
      massU: 19.99244,
      velocityMPerS: 1.5e5,
      analyzingMagneticT: 0.8,
    });

    assert.ok(rLowB > rMidB && rMidB > rHighB);
    assert.ok(Math.abs(rLowB / rMidB - 2) < 1e-12);
    assert.ok(Math.abs(rMidB / rHighB - 2) < 1e-12);
  });

  await t.test("IUPAC isotopic abundances sum to 100% and N = A - Z holds across all 8 SGK elements", () => {
    const symbols = MASS_SPEC_ELEMENTS.map((e) => e.symbol);
    assert.deepStrictEqual(symbols, ["H", "C", "O", "Ne", "Si", "Fe", "Au", "U"]);

    for (const el of MASS_SPEC_ELEMENTS) {
      const naturalSum = el.isotopes
        .filter((iso) => !iso.isTrace)
        .reduce((acc, iso) => acc + iso.abundancePct, 0);
      assert.ok(
        Math.abs(naturalSum - 100) < 1e-6,
        `Expected natural abundances of ${el.symbol} to sum to 100%, got ${naturalSum}`,
      );

      for (const iso of el.isotopes) {
        const comp = computeNuclideComposition(iso.z, iso.a);
        assert.strictEqual(iso.z, el.z);
        assert.strictEqual(iso.n, comp.neutrons);
        assert.strictEqual(comp.protons + comp.neutrons, iso.a);
      }
    }

    // Check Hydrogen trace ³H and Carbon trace ¹⁴C inclusion toggle
    const hNatural = simulateMassSpectrometer({
      symbol: "H",
      acceleratingVoltageKV: 1.8,
      electricFieldKVPerM: 48,
      wienMagneticT: 0.09,
      analyzingMagneticT: 0.08,
      includeTraceIsotopes: false,
    });
    const hWithTrace = simulateMassSpectrometer({
      symbol: "H",
      acceleratingVoltageKV: 1.8,
      electricFieldKVPerM: 48,
      wienMagneticT: 0.09,
      analyzingMagneticT: 0.08,
      includeTraceIsotopes: true,
    });
    assert.strictEqual(hNatural.peaks.length, 2);
    assert.strictEqual(hWithTrace.peaks.length, 3);
  });

  await t.test("Nuclear radius R = 1.2 * A^(1/3) fm & SGK Table 21.1 scale comparison", () => {
    assert.strictEqual(NUCLEAR_R0_FM, 1.2);
    assert.ok(Math.abs(computeNuclearRadiusFm(1) - 1.2) < 1e-12);
    assert.ok(Math.abs(computeNuclearRadiusFm(8) - 2.4) < 1e-12);
    assert.ok(Math.abs(computeNuclearRadiusFm(27) - 3.6) < 1e-12);
    assert.ok(Math.abs(computeNuclearRadiusFm(64) - 4.8) < 1e-12);
    assert.ok(Math.abs(computeNuclearRadiusMeters(238) - 1.2e-15 * Math.cbrt(238)) < 1e-26);

    const rows = buildSgkTable211Rows();
    assert.strictEqual(rows.length, 8);
    for (const row of rows) {
      // Atomic radius ~ 10^-10 m, Nuclear radius ~ 10^-15 m => ratio ~ 10^4 .. 2*10^5
      assert.ok(row.atomicRadiusM >= 0.4e-10 && row.atomicRadiusM <= 2.5e-10);
      assert.ok(row.nuclearRadiusM >= 1.0e-15 && row.nuclearRadiusM <= 9.0e-15);
      assert.ok(row.atomToNucleusRatio >= 10000 && row.atomToNucleusRatio <= 100000);
    }
  });

  await t.test("Parameter bounds clamp out-of-range inputs safely", () => {
    assert.strictEqual(MASS_SPEC_LIMITS.acceleratingVoltageKV.min, 1.0);
    assert.strictEqual(MASS_SPEC_LIMITS.acceleratingVoltageKV.max, 5.0);
    assert.strictEqual(MASS_SPEC_LIMITS.analyzingMagneticT.min, 0.05);
    assert.strictEqual(MASS_SPEC_LIMITS.analyzingMagneticT.max, 1.20);

    const clampedRun = simulateMassSpectrometer({
      symbol: "Ne",
      acceleratingVoltageKV: 99,
      electricFieldKVPerM: -20,
      wienMagneticT: 5.0,
      analyzingMagneticT: 9.5,
      seed: 77,
    });
    assert.strictEqual(clampedRun.acceleratingVoltageKV, 5.0);
    assert.strictEqual(clampedRun.electricFieldKVPerM, 10);
    assert.strictEqual(clampedRun.wienMagneticT, 0.80);
    assert.strictEqual(clampedRun.analyzingMagneticT, 1.20);
  });

  await t.test("Deterministic seed behavior reproduces exact Poisson Faraday counts", () => {
    const runA = simulateMassSpectrometer({
      symbol: "Ne",
      acceleratingVoltageKV: 2.5,
      electricFieldKVPerM: 46,
      wienMagneticT: 0.30,
      analyzingMagneticT: 0.22,
      seed: 12345,
    });
    const runB = simulateMassSpectrometer({
      symbol: "Ne",
      acceleratingVoltageKV: 2.5,
      electricFieldKVPerM: 46,
      wienMagneticT: 0.30,
      analyzingMagneticT: 0.22,
      seed: 12345,
    });
    const runC = simulateMassSpectrometer({
      symbol: "Ne",
      acceleratingVoltageKV: 2.5,
      electricFieldKVPerM: 46,
      wienMagneticT: 0.30,
      analyzingMagneticT: 0.22,
      seed: 67890,
    });

    assert.deepStrictEqual(
      runA.peaks.map((p) => p.faradayCounts),
      runB.peaks.map((p) => p.faradayCounts),
    );
    assert.notDeepStrictEqual(
      runA.peaks.map((p) => p.faradayCounts),
      runC.peaks.map((p) => p.faradayCounts),
    );
    // Abundance order for Neon: 20Ne (90.48%) > 22Ne (9.25%) > 21Ne (0.27%)
    const [ne20, ne21, ne22] = runA.peaks;
    assert.ok(ne20.faradayCounts > ne22.faradayCounts);
    assert.ok(ne22.faradayCounts > ne21.faradayCounts);
  });
});

test("Mass Spectrometer V3 3D Geometry & Component Registry", async (t) => {
  await t.test("Component registry & camera presets cover full Bainbridge–Aston hardware", () => {
    assert.ok(MASS_SPEC_COMPONENTS.length >= 6);
    assert.ok(getMassSpecComponent("ion-source"));
    assert.ok(getMassSpecComponent("wien-filter"));
    assert.ok(getMassSpecComponent("collimator-slit-s2"));
    assert.ok(getMassSpecComponent("analyzing-magnet"));
    assert.ok(getMassSpecComponent("faraday-detector"));
    assert.ok(getMassSpecComponent("readout-rack"));
    assert.ok(massSpecRegistry.getByCategory("detector").length >= 1);

    const presetModes = MASS_SPEC_CAMERA_PRESETS.map((p) => p.mode);
    assert.ok(presetModes.includes("overview"));
    assert.ok(presetModes.includes("cutaway"));
    assert.ok(presetModes.includes("instrument"));
  });

  await t.test("3D scene builds InstancedMesh beam, toggles cutaway & steps cleanly without DOM", () => {
    const simResult = simulateMassSpectrometer({
      symbol: "Si",
      acceleratingVoltageKV: 2.6,
      electricFieldKVPerM: 42,
      wienMagneticT: 0.32,
      analyzingMagneticT: 0.26,
      seed: 42,
    });
    const liveRef = {
      current: {
        simResult,
        beamRunning: true,
        highlightedA: null as number | null,
      },
    };

    const built = buildMassSpectrometerScene(liveRef);
    assert.ok(built.root.children.length >= 6);
    assert.ok(radiusMetersToWorldUnits(0.15) > radiusMetersToWorldUnits(0.10));

    built.setCutaway?.(true);
    built.setCutaway?.(false);
    built.setSelectedPart?.("wien-filter");
    built.onFrame?.(0.016, 0.5);
    built.setSelectedPart?.(null);
    built.disposeExtra?.();
  });
});

test("Upgraded B21 V3 Continuous Beams & Twin Chamber Physics", async (t) => {
  await t.test("Rutherford continuous beam has >99% forward rays and exponential ZnS decay", () => {
    const rng = createSeededRng(2026);
    let forward = 0;
    const total = 5000;
    for (let i = 0; i < total; i++) {
      const ray = sampleExperimentalBeamRay(() => rng.next(), 8, false);
      if (ray.zone === "position_1") forward += 1;
    }
    assert.ok(forward / total > 0.99, `Expected >99% forward rays, got ${(forward / total) * 100}%`);

    assert.strictEqual(computePhosphorDecay(0, ZNS_PHOSPHOR_TAU_SEC), 1);
    assert.ok(Math.abs(computePhosphorDecay(ZNS_PHOSPHOR_TAU_SEC, ZNS_PHOSPHOR_TAU_SEC) - Math.exp(-1)) < 1e-9);
  });

  await t.test("Thomson deflection is strictly < 0.1° everywhere & 3D 1s cloud preserves count", () => {
    for (const u of [0, 0.25, 0.5, 1.0, 1.5, 2.5]) {
      const deg = computeThomsonDeflectionDeg(u);
      assert.ok(deg >= 0 && deg < 0.1, `Thomson deflection must be < 0.1°, got ${deg}°`);
    }
    const cloud3d = buildHydrogen1s3DCloud(120, 20260421);
    assert.strictEqual(cloud3d.length, 120);
  });
});

test("Rutherford-V3 Dual-Modality Standard: anchor3D, explodedOffset & setExploded(1) on B21 Stations", async (t) => {
  await t.test("Mass Spectrometer parts define complete Rutherford-V3 metadata and exploded preset", () => {
    assert.strictEqual(MASS_SPECTROMETER_COMPONENTS, MASS_SPEC_COMPONENTS);
    assert.deepStrictEqual(
      MASS_SPECTROMETER_COMPONENTS.map((c) => c.pinCode),
      ["S₁", "W", "S₂", "B", "F", "MCA"],
    );

    for (const comp of MASS_SPECTROMETER_COMPONENTS) {
      assert.ok(comp.pinLabel && comp.pinLabel.length > 0, `Missing pinLabel on ${comp.id}`);
      assert.ok(comp.pinAccent && comp.pinAccent.startsWith("#"), `Missing pinAccent on ${comp.id}`);
      assert.ok(Array.isArray(comp.anchor3D) && comp.anchor3D.length === 3, `Invalid anchor3D on ${comp.id}`);
      assert.ok(comp.anchor3D.every((v) => Number.isFinite(v)), `Non-finite anchor3D on ${comp.id}`);
      assert.ok(
        Array.isArray(comp.explodedOffset) && comp.explodedOffset.length === 3,
        `Invalid explodedOffset on ${comp.id}`,
      );
      assert.ok(
        comp.explodedOffset.every((v) => Number.isFinite(v)),
        `Non-finite explodedOffset on ${comp.id}`,
      );
      assert.ok(
        Array.isArray(comp.inspectCameraOffset) && comp.inspectCameraOffset.length === 3,
        `Invalid inspectCameraOffset on ${comp.id}`,
      );
      assert.ok(comp.materialVi && comp.materialVi.length >= 15, `Missing materialVi on ${comp.id}`);
      assert.ok(
        comp.whatIfRemovedVi && comp.whatIfRemovedVi.length >= 15,
        `Missing whatIfRemovedVi on ${comp.id}`,
      );
    }

    const explodedPreset = MASS_SPEC_CAMERA_PRESETS.find((p) => p.mode === "exploded");
    assert.ok(explodedPreset, "Expected exploded camera preset in MASS_SPEC_CAMERA_PRESETS");
    assert.strictEqual(explodedPreset.autoExploded, true);
  });

  await t.test("Mass Spectrometer setExploded(1) translates stages by explodedOffset and toggles 3D guide lines", () => {
    const simResult = simulateMassSpectrometer({
      symbol: "Ne",
      acceleratingVoltageKV: 2.5,
      electricFieldKVPerM: 46,
      wienMagneticT: 0.3,
      analyzingMagneticT: 0.22,
      seed: 2026,
    });
    const built = buildMassSpectrometerScene({
      current: { simResult, beamRunning: true, highlightedA: 20 },
    });
    assert.strictEqual(typeof built.setExploded, "function");

    const topGroups = new Map<string, { x: number; y: number; z: number; obj: { position: { x: number; y: number; z: number } } }>();
    for (const child of built.root.children) {
      const pid = child.userData?.partId as string | undefined;
      if (pid && !topGroups.has(pid)) {
        topGroups.set(pid, {
          x: child.position.x,
          y: child.position.y,
          z: child.position.z,
          obj: child,
        });
      }
    }

    built.setExploded?.(1);

    let movedCount = 0;
    for (const comp of MASS_SPECTROMETER_COMPONENTS) {
      const entry = topGroups.get(comp.id);
      assert.ok(entry, `Expected tagged 3D group for ${comp.id}`);
      const [dx, dy, dz] = comp.explodedOffset ?? [0, 0, 0];
      assert.ok(Math.abs(entry.obj.position.x - (entry.x + dx)) < 1e-6);
      assert.ok(Math.abs(entry.obj.position.y - (entry.y + dy)) < 1e-6);
      assert.ok(Math.abs(entry.obj.position.z - (entry.z + dz)) < 1e-6);
      if (Math.hypot(dx, dy, dz) > 0) movedCount += 1;
    }
    assert.ok(movedCount >= 5, "Expected at least 5 mass-spectrometer stages to separate on setExploded(1)");

    built.setExploded?.(0);
    for (const comp of MASS_SPECTROMETER_COMPONENTS) {
      const entry = topGroups.get(comp.id)!;
      assert.ok(Math.abs(entry.obj.position.x - entry.x) < 1e-6);
      assert.ok(Math.abs(entry.obj.position.y - entry.y) < 1e-6);
      assert.ok(Math.abs(entry.obj.position.z - entry.z) < 1e-6);
    }

    built.disposeExtra?.();
  });

  await t.test("Atomic Models parts define complete Rutherford-V3 metadata and exploded preset", () => {
    assert.strictEqual(ATOMIC_MODELS_COMPONENTS.length, 6);
    assert.ok(atomicModelsRegistry.getById("chamber-thomson"));
    assert.ok(atomicModelsRegistry.getById("chamber-rutherford"));

    for (const comp of ATOMIC_MODELS_COMPONENTS) {
      assert.ok(comp.pinCode && comp.pinCode.length > 0, `Missing pinCode on ${comp.id}`);
      assert.ok(comp.pinLabel && comp.pinLabel.length > 0, `Missing pinLabel on ${comp.id}`);
      assert.ok(comp.pinAccent && comp.pinAccent.startsWith("#"), `Missing pinAccent on ${comp.id}`);
      assert.ok(Array.isArray(comp.anchor3D) && comp.anchor3D.length === 3, `Invalid anchor3D on ${comp.id}`);
      assert.ok(comp.anchor3D.every((v) => Number.isFinite(v)), `Non-finite anchor3D on ${comp.id}`);
      assert.ok(
        Array.isArray(comp.explodedOffset) && comp.explodedOffset.length === 3,
        `Invalid explodedOffset on ${comp.id}`,
      );
      assert.ok(
        comp.explodedOffset.every((v) => Number.isFinite(v)),
        `Non-finite explodedOffset on ${comp.id}`,
      );
      assert.ok(
        Array.isArray(comp.inspectCameraOffset) && comp.inspectCameraOffset.length === 3,
        `Invalid inspectCameraOffset on ${comp.id}`,
      );
      assert.ok(comp.materialVi && comp.materialVi.length >= 15, `Missing materialVi on ${comp.id}`);
      assert.ok(
        comp.whatIfRemovedVi && comp.whatIfRemovedVi.length >= 15,
        `Missing whatIfRemovedVi on ${comp.id}`,
      );
    }

    const explodedPreset = ATOMIC_CAMERA_PRESETS.find((p) => p.mode === "exploded");
    assert.ok(explodedPreset, "Expected exploded camera preset in ATOMIC_CAMERA_PRESETS");
    assert.strictEqual(explodedPreset.autoExploded, true);
  });

  await t.test("Atomic Models setExploded(1) lifts chambers/rings by explodedOffset and steps cleanly", () => {
    const cloud3DPoints = buildHydrogen1s3DCloud(40, 20260421);
    const built = buildAtomicModelsScene({
      current: {
        activeModel: "rutherford",
        compareSideBySide: true,
        showPositiveCharge: true,
        beamRunning: true,
        highlightLatest: true,
        cloud3DPoints,
      },
    });
    assert.strictEqual(typeof built.setExploded, "function");

    // Collect tagged root/stage groups (direct children of root or twinStageGroup)
    const partNodes = new Map<string, { x: number; y: number; z: number; obj: { position: { x: number; y: number; z: number } } }>();
    for (const child of built.root.children) {
      const pid = child.userData?.partId as string | undefined;
      if (pid && !partNodes.has(pid)) {
        partNodes.set(pid, {
          x: child.position.x,
          y: child.position.y,
          z: child.position.z,
          obj: child,
        });
      } else if (!pid) {
        for (const sub of child.children) {
          const subPid = sub.userData?.partId as string | undefined;
          if (subPid && !partNodes.has(subPid)) {
            partNodes.set(subPid, {
              x: sub.position.x,
              y: sub.position.y,
              z: sub.position.z,
              obj: sub,
            });
          }
        }
      }
    }

    built.setExploded?.(1);

    let movedCount = 0;
    for (const comp of ATOMIC_MODELS_COMPONENTS) {
      const entry = partNodes.get(comp.id);
      assert.ok(entry, `Expected tagged 3D group for ${comp.id}`);
      const [dx, dy, dz] = comp.explodedOffset ?? [0, 0, 0];
      assert.ok(Math.abs(entry.obj.position.x - (entry.x + dx)) < 1e-6);
      assert.ok(Math.abs(entry.obj.position.y - (entry.y + dy)) < 1e-6);
      assert.ok(Math.abs(entry.obj.position.z - (entry.z + dz)) < 1e-6);
      if (Math.hypot(dx, dy, dz) > 0) movedCount += 1;
    }
    assert.strictEqual(movedCount, 6);

    built.setCutaway?.(true);
    built.onFrame?.(0.016, 0.4);
    built.setExploded?.(0);
    for (const comp of ATOMIC_MODELS_COMPONENTS) {
      const entry = partNodes.get(comp.id)!;
      assert.ok(Math.abs(entry.obj.position.x - entry.x) < 1e-6);
      assert.ok(Math.abs(entry.obj.position.y - entry.y) < 1e-6);
      assert.ok(Math.abs(entry.obj.position.z - entry.z) < 1e-6);
    }
  });
});
