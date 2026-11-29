import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import {
  clampParameter,
  clampSimulationDt,
  createSeededRng,
  snapParameter,
  type ParameterSpec,
} from "@/simulations-v3/core/types";
import { createComponentRegistry } from "@/simulations-v3/core/ComponentRegistry";
import {
  V3_APPARATUS_STATION_CATALOG,
  getStationByActivityKey,
} from "@/simulations-v3/core/ApparatusRegistry";
import { CANONICAL_PHASE2_ACTIVITY_KEYS } from "@/lib/curriculum";

test("V3 Core utilities: clampParameter, snapParameter, clampSimulationDt, SeededRng, ComponentRegistry", async (t) => {
  await t.test("clampParameter & snapParameter enforce bounds and step increments", () => {
    assert.strictEqual(clampParameter(-5, 0, 100), 0);
    assert.strictEqual(clampParameter(250, 0, 100), 100);
    assert.strictEqual(clampParameter(42.5, 0, 100), 42.5);
    assert.strictEqual(clampParameter(Number.NaN, 10, 20), 10);

    const spec: ParameterSpec = {
      min: 0.1,
      max: 1.2,
      step: 0.05,
      defaultValue: 0.5,
      unit: "T",
      label: "Từ trường B",
    };
    assert.strictEqual(snapParameter(0.476, spec), 0.5);
    assert.strictEqual(snapParameter(0.01, spec), 0.1);
    assert.strictEqual(snapParameter(9.9, spec), 1.2);
  });

  await t.test("clampSimulationDt caps frame dt at 0.033s for 60 FPS integration stability", () => {
    assert.strictEqual(clampSimulationDt(-0.1), 0);
    assert.strictEqual(clampSimulationDt(0.016), 0.016);
    assert.strictEqual(clampSimulationDt(0.5), 0.033);
  });

  await t.test("createSeededRng produces deterministic sequences and accurate Poisson statistics", () => {
    const r1 = createSeededRng(2026);
    const r2 = createSeededRng(2026);
    assert.strictEqual(r1.next(), r2.next());
    assert.strictEqual(r1.gaussian(10, 2), r2.gaussian(10, 2));
    assert.strictEqual(r1.poisson(4.5), r2.poisson(4.5));

    let sum = 0;
    const n = 2000;
    for (let i = 0; i < n; i++) {
      sum += r1.poisson(6);
    }
    const mean = sum / n;
    assert.ok(mean > 5.5 && mean < 6.5, `Expected Poisson mean near 6, got ${mean}`);
  });

  await t.test("createComponentRegistry indexes components by ID and category", () => {
    const reg = createComponentRegistry([
      {
        id: "src",
        nameVi: "Nguồn phát",
        nameEn: "Source",
        role: "Phát chùm hạt",
        category: "source",
      },
      {
        id: "det",
        nameVi: "Đầu dò",
        nameEn: "Detector",
        role: "Ghi nhận xung",
        category: "detector",
      },
    ]);
    assert.strictEqual(reg.getById("src")?.nameVi, "Nguồn phát");
    assert.strictEqual(reg.getByCategory("detector").length, 1);
    assert.strictEqual(reg.getByCategory("collimator").length, 0);
  });

  await t.test("V3_APPARATUS_STATION_CATALOG registers all 18 B21-B25 stations and all 17 canonical activities", () => {
    assert.strictEqual(V3_APPARATUS_STATION_CATALOG.length, 18);
    const rootDir = process.cwd();
    for (const station of V3_APPARATUS_STATION_CATALOG) {
      const absApparatus = path.join(rootDir, station.apparatusPath);
      const absEngine = path.join(rootDir, station.enginePath);
      assert.ok(fs.existsSync(absApparatus), `Missing apparatus file: ${station.apparatusPath}`);
      assert.ok(fs.existsSync(absEngine), `Missing engine file: ${station.enginePath}`);
    }

    assert.strictEqual(CANONICAL_PHASE2_ACTIVITY_KEYS.length, 17);
    for (const key of CANONICAL_PHASE2_ACTIVITY_KEYS) {
      const station = getStationByActivityKey(key);
      assert.ok(station, `Canonical activity key ${key} must resolve to a V3 station`);
    }
  });
});
