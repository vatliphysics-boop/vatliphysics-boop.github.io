/**
 * Three.js 3D beamline & InstancedMesh multi-isotope trajectory orchestrator for the
 * Accelerator Mass Spectrometer (AMS) ¹⁴C Dating Apparatus (`b23_carbon14`, < 240 lines).
 */

import * as THREE from "three";
import {
  createBoltedFlangeRing,
  createCoaxialCable,
  createExplodedRigController,
  createInstancedParticlePool,
  createOpticalBench,
  tagPartGroup,
} from "../../core/hardware-primitives";
import type { BuiltV3Scene } from "../../core/webgl-stage";
import {
  evaluateAmsCarbon14,
  getAmsSamplePreset,
  type AmsMeasurementEvaluation,
  type AmsSampleId,
} from "../../physics/ams-carbon14-engine";
import { AMS_CARBON14_COMPONENTS } from "./parts";
import { addAt, buildAmsBeamlineHardware } from "./ams-subassemblies";

export interface AmsCarbon14SceneSyncState {
  readonly sampleId: AmsSampleId;
  readonly customFractionModern: number;
  readonly terminalVoltageMv: number;
}

export interface AmsCarbon14SceneRig {
  readonly built: BuiltV3Scene;
  readonly syncState: (next: AmsCarbon14SceneSyncState) => void;
}

const COLOR_CS_PLUS = new THREE.Color(0xf59e0b);
const COLOR_NEG_BEAM = new THREE.Color(0x93c5fd);
const COLOR_MOL_BREAKUP = new THREE.Color(0xfb923c);
const COLOR_C12 = new THREE.Color(0x38bdf8);
const COLOR_C13 = new THREE.Color(0x34d399);
const COLOR_C14 = new THREE.Color(0xfb7185);

function createWorkstationScreen(
  draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void,
): { material: THREE.Material; refresh: () => void; dispose: () => void } {
  if (typeof document === "undefined") {
    return { material: new THREE.MeshBasicMaterial({ color: 0x061524 }), refresh: () => {}, dispose: () => {} };
  }
  const canvas = document.createElement("canvas");
  canvas.width = 480;
  canvas.height = 256;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    return { material: new THREE.MeshBasicMaterial({ color: 0x061524 }), refresh: () => {}, dispose: () => {} };
  }
  draw(ctx, canvas.width, canvas.height);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return {
    material: new THREE.MeshBasicMaterial({ map: tex }),
    refresh: () => {
      draw(ctx, canvas.width, canvas.height);
      tex.needsUpdate = true;
    },
    dispose: () => tex.dispose(),
  };
}

export function createAmsCarbon14SceneRig(initial: AmsCarbon14SceneSyncState): AmsCarbon14SceneRig {
  const root = new THREE.Group();
  let current = initial;
  let currentEval: AmsMeasurementEvaluation = evaluateAmsCarbon14(initial);
  let selectedPartId: string | null = null;

  root.add(createOpticalBench(13.6, 5.6, -1.65));
  const hw = buildAmsBeamlineHardware(root);

  // 6. Multi-Anode ΔE–E Gas Ionization Detector & AMS Dating Workstation Console
  const workstationScreen = createWorkstationScreen((ctx, w, h) => {
    ctx.fillStyle = "#06111e";
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = "#38bdf8";
    ctx.lineWidth = 5;
    ctx.strokeRect(6, 6, w - 12, h - 12);
    ctx.fillStyle = "#94a3b8";
    ctx.font = "bold 18px system-ui, sans-serif";
    ctx.fillText("TRẠM AMS · BUỒNG ĐA ANODE ΔE–E (¹⁴C)", 18, 34);
    ctx.fillStyle = "#38bdf8";
    ctx.font = "bold 23px monospace";
    ctx.fillText(`¹⁴C/¹²C = ${(currentEval.c14ToC12Ratio * 1e12).toFixed(3)} × 10⁻¹²`, 18, 74);
    ctx.fillStyle = "#fde047";
    ctx.font = "bold 24px monospace";
    ctx.fillText(`Tỉ số H/H₀ = N/N₀ = ${(currentEval.fractionModern * 100).toFixed(2)}%`, 18, 114);
    ctx.fillStyle = "#fb7185";
    ctx.font = "bold 36px monospace";
    ctx.fillText(`Tuổi t ≈ ${Math.round(currentEval.fittedAgeYears).toLocaleString("en-US")} năm`, 18, 168);
    ctx.fillStyle = "#6ee7b7";
    ctx.font = "bold 17px system-ui, sans-serif";
    ctx.fillText(
      `T₁/₂ = 5 730 năm · E(C³⁺) = ${currentEval.exitEnergyMeV.toFixed(1)} MeV · ¹³CH/¹²CH₂ đã phá sạch`,
      18,
      224,
    );
  });

  const detectorGroup = new THREE.Group();
  const ionChamber = new THREE.Group();
  ionChamber.position.set(4.55, 0, 0.16);
  ionChamber.rotation.y = -0.18;

  const detShellMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, metalness: 0.78, roughness: 0.26, side: THREE.DoubleSide });
  const detLower = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.4, 1.24, 24, 1, false, Math.PI * 0.2, Math.PI * 1.6), detShellMat);
  detLower.rotation.z = Math.PI / 2;
  ionChamber.add(detLower);

  for (const ax of [-0.36, -0.12, 0.12, 0.36]) {
    addAt(ionChamber, new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.03, 0.48), hw.ringMat), ax, 0.18, 0);
  }
  const entranceFlange = addAt(ionChamber, createBoltedFlangeRing(0.42, 0.14, 0.07, 10), -0.62, 0, 0);
  entranceFlange.rotation.y = Math.PI / 2;
  detectorGroup.add(ionChamber);

  addAt(detectorGroup, new THREE.Mesh(new THREE.BoxGeometry(2.35, 1.48, 1.1), new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.44, metalness: 0.55 })), 4.35, -0.88, -1.28);
  addAt(detectorGroup, new THREE.Mesh(new THREE.PlaneGeometry(2.08, 1.1), workstationScreen.material), 4.35, -0.86, -0.71);
  detectorGroup.add(createCoaxialCable([[4.55, -0.35, 0.16], [4.48, -0.85, -0.25], [4.38, -0.88, -0.72]], 0.032, 0x0ea5e9));
  tagPartGroup(detectorGroup, "gas-ionization-detector");
  root.add(detectorGroup);

  const ionPool = createInstancedParticlePool(260, 0.048, 0x38bdf8, 10);
  root.add(ionPool.mesh);

  const explodedRig = createExplodedRigController(
    root,
    {
      "sample-wheel-source": hw.sourceGroup,
      "tandem-accelerator": hw.tandemGroup,
      "stripper-canal": hw.stripperGroup,
      "analyzing-magnet": hw.magnetGroup,
      "faraday-cups": hw.cupsGroup,
      "gas-ionization-detector": detectorGroup,
    },
    AMS_CARBON14_COMPONENTS,
  );

  let targetWheelAngle = 0;

  function syncBeamline() {
    currentEval = evaluateAmsCarbon14(current);
    targetWheelAngle = -(getAmsSamplePreset(current.sampleId).wheelSlot / 5) * Math.PI * 2;
    workstationScreen.refresh();
  }

  function applyHighlight(partId: string | null) {
    selectedPartId = partId;
    const list: readonly [string, THREE.Object3D][] = [
      ["sample-wheel-source", hw.sourceGroup],
      ["tandem-accelerator", hw.tandemGroup],
      ["stripper-canal", hw.stripperGroup],
      ["analyzing-magnet", hw.magnetGroup],
      ["faraday-cups", hw.cupsGroup],
      ["gas-ionization-detector", detectorGroup],
    ];
    for (const [id, grp] of list) {
      const active = id === selectedPartId;
      grp.traverse((ch) => {
        if (!(ch instanceof THREE.Mesh) || !(ch.material instanceof THREE.MeshStandardMaterial)) return;
        const m = ch.material;
        if (m.userData.origEm === undefined) {
          m.userData.origEm = m.emissive.getHex();
          m.userData.origIn = m.emissiveIntensity;
        }
        m.emissive.setHex(active ? 0x0ea5e9 : (m.userData.origEm as number));
        m.emissiveIntensity = active ? 0.42 : (m.userData.origIn as number);
      });
    }
  }

  syncBeamline();

  return {
    built: {
      root,
      setCutaway: (enabled: boolean) => {
        hw.tankUpperCover.visible = !enabled;
        hw.magnetUpperPole.visible = !enabled;
      },
      setExploded: (amount: number) => {
        explodedRig.setExploded(amount);
      },
      setSelectedPart: applyHighlight,
      onFrame: (dt: number, elapsedSec: number) => {
        hw.sampleWheel.rotation.x = THREE.MathUtils.lerp(
          hw.sampleWheel.rotation.x,
          targetWheelAngle,
          1 - Math.exp(-8 * Math.max(dt, 0.008)),
        );
        let idx = 0;
        for (let i = 0; i < 18; i++) {
          const u = (i / 18 + elapsedSec * 0.9) % 1;
          ionPool.setParticle(idx++, -5.32 - (1 - u) * 0.05, 0.65 * (1 - u), 0.4 * (1 - u), 0.82, COLOR_CS_PLUS);
        }
        for (let i = 0; i < 48; i++) {
          const u = (i / 48 + elapsedSec * 0.65) % 1;
          ionPool.setParticle(idx++, -5.0 + u * 3.05, 0, 0, 0.92, COLOR_NEG_BEAM);
        }
        for (let i = 0; i < 20; i++) {
          const u = (i / 20 + elapsedSec * 1.35) % 1;
          const ang = (i / 20) * Math.PI * 2;
          const r = u * 0.36;
          ionPool.setParticle(idx++, -1.95 + u * 0.25, Math.cos(ang) * r, Math.sin(ang) * r, 0.65 * (1 - u * 0.6), COLOR_MOL_BREAKUP);
        }
        for (let i = 0; i < 44; i++) {
          const u = (i / 44 + elapsedSec * 1.1) % 1;
          ionPool.setParticle(idx++, -1.95 + u * 3.0, 0, 0, 0.95, COLOR_C12);
        }
        for (let i = 0; i < 64; i++) {
          const u = (i / 64 + elapsedSec * 1.05) % 1;
          ionPool.setParticle(idx++, 1.05 + u * 2.27, 0, 1.05 * u * u, 1.05, COLOR_C12);
        }
        for (let i = 0; i < 36; i++) {
          const u = (i / 36 + elapsedSec * 1.02) % 1;
          ionPool.setParticle(idx++, 1.05 + u * 2.5, 0, 0.62 * u * u, 0.9, COLOR_C13);
        }
        const activeC14Dots = Math.max(2, Math.round(28 * currentEval.fractionModern));
        for (let i = 0; i < activeC14Dots && idx < ionPool.capacity; i++) {
          const u = (i / activeC14Dots + elapsedSec * 0.85) % 1;
          ionPool.setParticle(idx++, 1.05 + u * 3.4, 0, 0.16 * u * u, 1.32, COLOR_C14);
        }
        ionPool.hideFrom(idx);
        ionPool.commit(idx);
      },
      disposeExtra: () => workstationScreen.dispose(),
    },
    syncState: (next: AmsCarbon14SceneSyncState) => {
      current = next;
      syncBeamline();
    },
  };
}
