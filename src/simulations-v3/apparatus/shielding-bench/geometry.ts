/**
 * Three.js 3D hardware & InstancedMesh radiation attenuation/divergence scene orchestrator
 * for the Optical–Nuclear Radiation Shielding & Safety Bench (`b23_safety`, < 245 lines).
 */

import * as THREE from "three";
import {
  createExplodedRigController,
  createInstancedParticlePool,
  createOpticalBench,
  tagPartGroup,
} from "../../core/hardware-primitives";
import type { BuiltV3Scene } from "../../core/webgl-stage";
import {
  ALPHA_AIR_BRAGG_CUTOFF_CM,
  evaluateShieldingBench,
  getShieldingSourceMeta,
  type ShieldingAbsorberType,
  type ShieldingSafetyEvaluation,
  type ShieldingSourceId,
} from "../../physics/shielding-bench-engine";
import { SHIELDING_BENCH_COMPONENTS } from "./parts";
import {
  addAt,
  buildShieldingBenchHardware,
  distanceCmToWorldX,
  FILTER_TRAY_X,
  makeCanvasMat,
  SOURCE_APERTURE_X,
} from "./shielding-subassemblies";

export { distanceCmToWorldX } from "./shielding-subassemblies";

export interface ShieldingBenchSceneSyncState {
  readonly sourceId: ShieldingSourceId;
  readonly distanceCm: number;
  readonly absorber: ShieldingAbsorberType;
  readonly thicknessMm: number;
  readonly exposureMinutes: number;
}

export interface ShieldingBenchSceneRig {
  readonly built: BuiltV3Scene;
  readonly syncState: (next: ShieldingBenchSceneSyncState) => void;
}

const SOURCE_COLORS: Readonly<Record<ShieldingSourceId, THREE.Color>> = {
  am241_alpha: new THREE.Color(0xfb923c),
  sr90_beta: new THREE.Color(0x38bdf8),
  cs137_gamma: new THREE.Color(0x4ade80),
};

const TURRET_SLOT_INDEX: Readonly<Record<ShieldingAbsorberType, number>> = {
  none: 0,
  paper: 1,
  aluminum: 2,
  lead: 3,
};

export function createShieldingBenchSceneRig(
  initial: ShieldingBenchSceneSyncState,
): ShieldingBenchSceneRig {
  const root = new THREE.Group();
  let current = initial;
  let currentEval: ShieldingSafetyEvaluation = evaluateShieldingBench(initial);
  let selectedPartId: string | null = null;

  root.add(createOpticalBench(11.6, 5.0, -1.62));
  const hw = buildShieldingBenchHardware(root, initial.distanceCm);

  // LCD Dose-Rate Survey Meter (µSv/h & CPM) with Threshold Alarm LED Dome
  const meterScreen = makeCanvasMat(460, 260, 0x061524, (ctx, w, h) => {
    ctx.fillStyle = "#06141f";
    ctx.fillRect(0, 0, w, h);
    const borderCol =
      currentEval.safetyLevel === "safe"
        ? "#22c55e"
        : currentEval.safetyLevel === "caution"
          ? "#f59e0b"
          : "#ef4444";
    ctx.strokeStyle = borderCol;
    ctx.lineWidth = 6;
    ctx.strokeRect(6, 6, w - 12, h - 12);
    ctx.fillStyle = "#94a3b8";
    ctx.font = "bold 18px system-ui, sans-serif";
    ctx.fillText("LCD SURVEY METER · SUẤT LIỀU & CPM", 20, 34);
    ctx.fillStyle = "#38bdf8";
    ctx.font = "bold 42px monospace";
    ctx.fillText(`Ḑ = ${currentEval.totalDoseRateUsvPerH.toFixed(2)} µSv/h`, 20, 88);
    ctx.fillStyle = "#fde047";
    ctx.font = "bold 28px monospace";
    ctx.fillText(`CPM ≈ ${Math.round(currentEval.meanCpm)} xung/phút  (r = ${currentEval.distanceCm} cm)`, 20, 136);
    ctx.fillStyle = "#6ee7b7";
    ctx.font = "bold 26px monospace";
    ctx.fillText(`Liều D(Δt=${currentEval.exposureMinutes}p) = ${currentEval.accumulatedDoseUsv.toFixed(2)} µSv`, 20, 184);
    ctx.fillStyle = borderCol;
    ctx.font = "bold 18px system-ui, sans-serif";
    ctx.fillText(
      currentEval.safetyLevel === "safe"
        ? "✓ AN TOÀN (ĐẠT NGƯỠNG ALARA)"
        : currentEval.safetyLevel === "caution"
          ? "▲ CẢNH BÁO — TĂNG r / GIẢM Δt / CHE CHẮN"
          : "⚠ BÁO ĐỘNG NGƯỠNG LIỀU CAO!",
      20,
      232,
    );
  });

  const meterGroup = new THREE.Group();
  meterGroup.position.set(3.55, -1.62, 0.32);
  addAt(meterGroup, new THREE.Mesh(new THREE.BoxGeometry(2.15, 1.52, 1.38), new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.44, metalness: 0.56 })), 0, 0.76, 0);
  addAt(meterGroup, new THREE.Mesh(new THREE.PlaneGeometry(1.88, 1.12), meterScreen.material), 0, 0.8, 0.7);

  const alarmLedMat = new THREE.MeshStandardMaterial({ color: 0x22c55e, emissive: 0x16a34a, emissiveIntensity: 0.85, roughness: 0.18 });
  addAt(meterGroup, new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 0.08, 18), hw.brassMat), 0.75, 1.56, 0.25);
  addAt(meterGroup, new THREE.Mesh(new THREE.SphereGeometry(0.12, 18, 14), alarmLedMat), 0.75, 1.65, 0.25);
  tagPartGroup(meterGroup, "survey-meter-unit");
  root.add(meterGroup);

  const streamPool = createInstancedParticlePool(220, 0.044, 0x4ade80, 9);
  root.add(streamPool.mesh);

  const explodedRig = createExplodedRigController(
    root,
    {
      "sealed-source-holder": hw.sourceGroup,
      "warning-signs-placard": hw.placardGroup,
      "micrometer-filter-tray": hw.filterGroup,
      "optical-nuclear-rail": hw.railGroup,
      "gm-carriage-probe": hw.gmAssemblyGroup,
      "survey-meter-unit": meterGroup,
    },
    SHIELDING_BENCH_COMPONENTS,
  );

  let targetCarriageX = distanceCmToWorldX(initial.distanceCm);
  let targetTurretAngle = 0;

  function syncHardwareVisuals() {
    currentEval = evaluateShieldingBench(current);
    const meta = getShieldingSourceMeta(current.sourceId);
    hw.activeCapsuleMat.color.set(meta.colorHex);
    hw.activeCapsuleMat.emissive.set(meta.colorHex);
    hw.activeCapsuleMat.emissiveIntensity = 0.48;
    targetCarriageX = distanceCmToWorldX(currentEval.distanceCm);
    targetTurretAngle = TURRET_SLOT_INDEX[currentEval.absorber] * (Math.PI / 2);

    if (currentEval.absorber === "aluminum") {
      hw.alPlate.scale.set(0.6 + currentEval.thicknessMm * 0.12, 1, 1);
    } else if (currentEval.absorber === "lead") {
      hw.pbPlate.scale.set(0.5 + currentEval.thicknessMm * 0.028, 1, 1);
    }

    const alarmHex =
      currentEval.safetyLevel === "safe"
        ? 0x22c55e
        : currentEval.safetyLevel === "caution"
          ? 0xf59e0b
          : 0xef4444;
    alarmLedMat.color.setHex(alarmHex);
    alarmLedMat.emissive.setHex(alarmHex);
    alarmLedMat.emissiveIntensity = currentEval.safetyLevel === "danger" ? 1.35 : 0.75;
    meterScreen.refresh();
  }

  function applyHighlight(partId: string | null) {
    selectedPartId = partId;
    const entries: readonly [string, THREE.Object3D][] = [
      ["optical-nuclear-rail", hw.railGroup],
      ["sealed-source-holder", hw.sourceGroup],
      ["warning-signs-placard", hw.placardGroup],
      ["micrometer-filter-tray", hw.filterGroup],
      ["gm-carriage-probe", hw.gmAssemblyGroup],
      ["survey-meter-unit", meterGroup],
    ];
    for (const [id, obj] of entries) {
      const isSel = id === selectedPartId;
      obj.traverse((ch) => {
        if (!(ch instanceof THREE.Mesh) || !(ch.material instanceof THREE.MeshStandardMaterial)) return;
        if (ch.material === alarmLedMat) return;
        const m = ch.material;
        if (m.userData.baseEm === undefined) {
          m.userData.baseEm = m.emissive.getHex();
          m.userData.baseInt = m.emissiveIntensity;
        }
        m.emissive.setHex(isSel ? 0x0ea5e9 : (m.userData.baseEm as number));
        m.emissiveIntensity = isSel ? 0.42 : (m.userData.baseInt as number);
      });
    }
  }

  syncHardwareVisuals();

  return {
    built: {
      root,
      setCutaway: (enabled: boolean) => {
        hw.drumUpperCover.visible = !enabled;
        hw.gmUpperCover.visible = !enabled;
      },
      setExploded: (amount: number) => {
        explodedRig.setExploded(amount);
      },
      getDynamicAnchors: () => ({
        "gm-carriage-probe": [
          hw.gmCarriageGroup.position.x + hw.gmAssemblyGroup.position.x,
          0.25 + hw.gmAssemblyGroup.position.y,
          hw.gmAssemblyGroup.position.z,
        ],
      }),
      setSelectedPart: applyHighlight,
      onFrame: (dt: number, elapsedSec: number) => {
        const alpha = 1 - Math.exp(-10 * Math.max(dt, 0.008));
        hw.gmCarriageGroup.position.x = THREE.MathUtils.lerp(hw.gmCarriageGroup.position.x, targetCarriageX, alpha);
        hw.turretWheel.rotation.x = THREE.MathUtils.lerp(hw.turretWheel.rotation.x, targetTurretAngle, alpha);

        if (currentEval.safetyLevel === "danger") {
          alarmLedMat.emissiveIntensity = 0.8 + 0.7 * Math.abs(Math.sin(elapsedSec * 7.5));
        }

        const speed = current.sourceId === "am241_alpha" ? 0.48 : current.sourceId === "sr90_beta" ? 0.72 : 0.95;
        const col = SOURCE_COLORS[current.sourceId];
        const pScale = current.sourceId === "am241_alpha" ? 1.35 : 0.92;
        const trans = currentEval.absorberTransmissionFactor;
        const alphaCutoffWorldX = distanceCmToWorldX(ALPHA_AIR_BRAGG_CUTOFF_CM);
        const gmFrontX = hw.gmCarriageGroup.position.x - 0.32;

        for (let i = 0; i < streamPool.capacity; i++) {
          const phase = (i / streamPool.capacity + elapsedSec * speed) % 1;
          const slopeY = (((i * 19) % 29) / 14 - 1) * 0.14;
          const slopeZ = (((i * 31) % 23) / 11 - 1) * 0.14;
          const roll = ((i * 43 + 7) % 100) / 100;

          let maxWorldX = 2.35;
          if (current.absorber !== "none" && roll >= trans) maxWorldX = FILTER_TRAY_X;
          else if (current.sourceId === "am241_alpha") maxWorldX = Math.min(maxWorldX, alphaCutoffWorldX);

          const rawX = SOURCE_APERTURE_X + (maxWorldX - SOURCE_APERTURE_X) * phase;
          const dx = Math.max(0, rawX - SOURCE_APERTURE_X);
          const py = -0.25 + slopeY * dx;
          const pz = slopeZ * dx;

          if (rawX >= gmFrontX && Math.hypot(py + 0.25, pz) <= 0.3 && maxWorldX >= gmFrontX && rawX > gmFrontX + 0.35) {
            streamPool.setParticle(i, 0, -99, 0, 0);
          } else {
            streamPool.setParticle(i, rawX, py, pz, pScale, col);
          }
        }
        streamPool.commit(streamPool.capacity);
      },
      disposeExtra: () => {
        hw.warningScreen.dispose();
        meterScreen.dispose();
      },
    },
    syncState: (next: ShieldingBenchSceneSyncState) => {
      current = next;
      syncHardwareVisuals();
    },
  };
}
