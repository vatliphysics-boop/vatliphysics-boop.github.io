import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import * as THREE from "three";
import {
  clampParameter,
  clampSimulationDt,
  createSeededRng,
  normalizeViewModality,
  snapParameter,
  type ParameterSpec,
} from "@/simulations-v3/core/types";
import { createComponentRegistry } from "@/simulations-v3/core/ComponentRegistry";
import {
  V3_APPARATUS_STATION_CATALOG,
  buildStationStudioUrl,
  getStationByActivityKey,
  getStationById,
} from "@/simulations-v3/core/ApparatusRegistry";
import { decollideScreenPins } from "@/simulations-v3/core/pin-projection";
import {
  createCoaxialCable,
  createCollimatorBarrel,
  createControlRodDrive,
  createExplodedRigController,
  createGraduatedLinearRail,
  createGraduatedScaleArc,
  createHandwheelActuator,
  createLeadShieldCastle,
  createViewPortWindow,
} from "@/simulations-v3/core/hardware-primitives";
import { CANONICAL_PHASE2_ACTIVITY_KEYS } from "@/lib/curriculum";
import { CANONICAL_SYSTEM_MATERIALS } from "@/lib/material-bank";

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

  await t.test("normalizeViewModality parses 3d, 2d, split and defaults safely to 3d", () => {
    assert.strictEqual(normalizeViewModality("3d"), "3d");
    assert.strictEqual(normalizeViewModality("2d"), "2d");
    assert.strictEqual(normalizeViewModality("2D"), "2d");
    assert.strictEqual(normalizeViewModality("schematic"), "2d");
    assert.strictEqual(normalizeViewModality("split"), "split");
    assert.strictEqual(normalizeViewModality("song-song"), "split");
    assert.strictEqual(normalizeViewModality(undefined), "3d");
    assert.strictEqual(normalizeViewModality("unknown"), "3d");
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

  await t.test("decollideScreenPins resolves overlapping 3D callout labels with zero AABB collisions", () => {
    const rawPins = [
      { id: "p1", code: "R", label: "Nguồn phát Alpha", accent: "#38bdf8", anchorX: 400, anchorY: 250, visible: true },
      { id: "p2", code: "D", label: "Lá vàng mỏng Au", accent: "#facc15", anchorX: 402, anchorY: 252, visible: true },
      { id: "p3", code: "S", label: "Màn huỳnh quang ZnS", accent: "#4ade80", anchorX: 398, anchorY: 249, visible: true },
      { id: "p4", code: "M", label: "Kính hiển vi xoay", accent: "#fb7185", anchorX: 405, anchorY: 251, visible: true },
    ];
    const placed = decollideScreenPins(rawPins, 800, 500);
    assert.strictEqual(placed.length, 4);
    for (let i = 0; i < placed.length; i++) {
      for (let j = i + 1; j < placed.length; j++) {
        const a = placed[i]!;
        const b = placed[j]!;
        const overlapX = Math.abs(a.boxX - b.boxX) < (a.width + b.width) * 0.5 - 1;
        const overlapY = Math.abs(a.boxY - b.boxY) < (a.height + b.height) * 0.5 - 1;
        assert.ok(!(overlapX && overlapY), `Pins ${a.id} and ${b.id} must not overlap`);
      }
    }
  });

  await t.test("createExplodedRigController interpolates explodedOffset and guide visibility", () => {
    const root = new THREE.Group();
    const partA = new THREE.Group();
    partA.position.set(1, 2, 3);
    root.add(partA);

    const rig = createExplodedRigController(
      root,
      { partA },
      [
        {
          id: "partA",
          nameVi: "Chi tiết A",
          nameEn: "Part A",
          role: "Thử nghiệm tách rời",
          category: "structure",
          anchor3D: [1, 2, 3],
          explodedOffset: [0.5, 1.0, -0.5],
        },
      ],
    );
    rig.setExploded(0);
    assert.strictEqual(rig.getAmount(), 0);
    assert.ok(Math.abs(partA.position.x - 1) < 1e-6);

    rig.setExploded(1);
    assert.strictEqual(rig.getAmount(), 1);
    assert.ok(Math.abs(partA.position.x - 1.5) < 1e-6);
    assert.ok(Math.abs(partA.position.y - 3.0) < 1e-6);
    assert.ok(Math.abs(partA.position.z - 2.5) < 1e-6);
  });

  await t.test("Precision mechanical builders construct valid Three.js assemblies", () => {
    const cable = createCoaxialCable([
      [0, 0, 0],
      [0.3, -0.1, 0.2],
      [0.6, 0.05, 0],
    ]);
    const arc = createGraduatedScaleArc(1.2);
    const rail = createGraduatedLinearRail(2.4);
    const port = createViewPortWindow(0.45);
    const castle = createLeadShieldCastle(0.45, 1.4, 4, true);
    const collimator = createCollimatorBarrel(1.1, 0.35, 0.06);
    const wheel = createHandwheelActuator(0.24, 4);
    wheel.setNormalized(0.5);
    const rod = createControlRodDrive(1.2, 5);
    rod.setInsertionFraction(0.4);

    for (const g of [cable, arc, rail, port, castle, collimator, wheel.group, rod.group]) {
      assert.ok(g instanceof THREE.Group && g.children.length > 0);
    }
  });

  await t.test("V3_APPARATUS_STATION_CATALOG registers all 18 stations + 36 Dual-Modality resources", () => {
    assert.strictEqual(V3_APPARATUS_STATION_CATALOG.length, 18);
    const rootDir = process.cwd();
    for (const station of V3_APPARATUS_STATION_CATALOG) {
      const absApparatus = path.join(rootDir, station.apparatusPath);
      const absSchematic = path.join(rootDir, station.schematicPath);
      const absEngine = path.join(rootDir, station.enginePath);
      assert.ok(fs.existsSync(absApparatus), `Missing apparatus file: ${station.apparatusPath}`);
      assert.ok(fs.existsSync(absSchematic), `Missing 2D schematic file: ${station.schematicPath}`);
      assert.ok(fs.existsSync(absEngine), `Missing engine file: ${station.enginePath}`);
      assert.strictEqual(getStationById(station.stationId)?.stationId, station.stationId);
      assert.ok(buildStationStudioUrl(station, "3d").includes("view=3d"));
      assert.ok(buildStationStudioUrl(station, "2d").includes("view=2d"));
      assert.ok(buildStationStudioUrl(station, "split").includes("view=split"));
    }

    const cards3d = CANONICAL_SYSTEM_MATERIALS.filter((m) => m.metadata?.simulationModality === "3d");
    const cards2d = CANONICAL_SYSTEM_MATERIALS.filter((m) => m.metadata?.simulationModality === "2d");
    assert.strictEqual(cards3d.length, 18);
    assert.strictEqual(cards2d.length, 18);

    assert.strictEqual(CANONICAL_PHASE2_ACTIVITY_KEYS.length, 17);
    for (const key of CANONICAL_PHASE2_ACTIVITY_KEYS) {
      const station = getStationByActivityKey(key);
      assert.ok(station, `Canonical activity key ${key} must resolve to a V3 station`);
    }
  });
});
