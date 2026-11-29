/**
 * Three.js 3D beamline & InstancedMesh multi-isotope trajectory builder for the
 * Accelerator Mass Spectrometer (AMS) ¹⁴C Dating Apparatus (`b23_carbon14`, < 340 lines).
 */

import * as THREE from "three";
import {
  createBncCable,
  createBoltedFlangeRing,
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

function addAt(parent: THREE.Object3D, mesh: THREE.Object3D, x: number, y: number, z: number) {
  mesh.position.set(x, y, z);
  parent.add(mesh);
  return mesh;
}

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

  root.add(createOpticalBench(13.2, 5.4, -1.65));

  // 1. Archaeological Sample Wheel & Cs+ Sputter Ion Source (x = -5.25)
  const sourceGroup = new THREE.Group();
  sourceGroup.position.set(-5.25, 0, 0);
  const sourceChamber = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 0.95, 24), new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.72, roughness: 0.32 }));
  sourceChamber.rotation.z = Math.PI / 2;
  sourceGroup.add(sourceChamber);

  const sampleWheel = new THREE.Group();
  sampleWheel.position.set(-0.36, 0, 0);
  const wheelDisc = new THREE.Mesh(new THREE.CylinderGeometry(0.52, 0.52, 0.1, 28), new THREE.MeshStandardMaterial({ color: 0xd4a44c, metalness: 0.82, roughness: 0.25 }));
  wheelDisc.rotation.z = Math.PI / 2;
  sampleWheel.add(wheelDisc);

  const slotColors = [0x22c55e, 0xfacc15, 0x94a3b8, 0xe2e8f0, 0x38bdf8];
  for (let i = 0; i < 5; i++) {
    const ang = (i / 5) * Math.PI * 2;
    const cathode = addAt(sampleWheel, new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.14, 14), new THREE.MeshStandardMaterial({ color: slotColors[i], roughness: 0.35 })), 0.02, Math.cos(ang) * 0.33, Math.sin(ang) * 0.33);
    cathode.rotation.z = Math.PI / 2;
  }
  sourceGroup.add(sampleWheel);

  const csGun = addAt(sourceGroup, new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 0.85, 18), new THREE.MeshStandardMaterial({ color: 0xd97706, metalness: 0.78, roughness: 0.26 })), -0.1, 0.68, 0.42);
  csGun.rotation.set(-0.45, 0, -0.55);
  addAt(sourceGroup, new THREE.Mesh(new THREE.BoxGeometry(0.76, 1.1, 0.76), new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.5, metalness: 0.55 })), 0, -1.08, 0);
  tagPartGroup(sourceGroup, "sample-wheel-source");
  root.add(sourceGroup);

  const pipeMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.86, roughness: 0.24 });
  const lowEnergyPipe = addAt(root, new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 1.1, 18), pipeMat), -4.25, 0, 0);
  lowEnergyPipe.rotation.z = Math.PI / 2;

  // 2. High-Voltage Tandem Electrostatic Accelerator (+3 MV) centered at x = -1.95
  const tandemGroup = new THREE.Group();
  tandemGroup.position.set(-1.95, 0, 0);
  const tankBlueMat = new THREE.MeshStandardMaterial({ color: 0x1d4ed8, metalness: 0.68, roughness: 0.34, side: THREE.DoubleSide });
  const tankLower = new THREE.Mesh(new THREE.CylinderGeometry(0.96, 0.96, 3.55, 32, 1, false, Math.PI * 0.16, Math.PI * 1.68), tankBlueMat);
  tankLower.rotation.z = Math.PI / 2;
  tandemGroup.add(tankLower);

  const tankUpperCover = new THREE.Mesh(new THREE.CylinderGeometry(0.965, 0.965, 3.55, 22, 1, false, -Math.PI * 0.16, Math.PI * 0.32), tankBlueMat.clone());
  tankUpperCover.rotation.z = Math.PI / 2;
  tandemGroup.add(tankUpperCover);

  const ringMat = new THREE.MeshStandardMaterial({ color: 0xd4a44c, metalness: 0.85, roughness: 0.22 });
  for (const rx of [-1.42, -1.12, -0.82, 0.82, 1.12, 1.42]) {
    const gRing = addAt(tandemGroup, new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.038, 10, 28), ringMat), rx, 0, 0);
    gRing.rotation.y = Math.PI / 2;
  }

  const hvTerminal = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.58, 0.92, 26, 1, true, Math.PI * 0.22, Math.PI * 1.56), new THREE.MeshStandardMaterial({ color: 0xc26a2d, metalness: 0.86, roughness: 0.22, side: THREE.DoubleSide }));
  hvTerminal.rotation.z = Math.PI / 2;
  tandemGroup.add(hvTerminal);

  for (const fx of [-1.78, 1.78]) {
    const fl = addAt(tandemGroup, createBoltedFlangeRing(0.98, 0.2, 0.1, 12), fx, 0, 0);
    fl.rotation.y = Math.PI / 2;
  }
  for (const sx of [-1.15, 1.15]) {
    addAt(tandemGroup, new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.95, 0.95), new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.6, roughness: 0.45 })), sx, -1.2, 0);
  }
  tagPartGroup(tandemGroup, "tandem-accelerator");
  root.add(tandemGroup);

  // 3. Central Argon/Carbon Foil Electron Stripper Canal
  const stripperGroup = new THREE.Group();
  stripperGroup.position.set(-1.95, 0, 0);
  const stripperTube = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.62, 20), new THREE.MeshStandardMaterial({ color: 0x22d3ee, emissive: 0x0891b2, emissiveIntensity: 0.68, transparent: true, opacity: 0.85 }));
  stripperTube.rotation.z = Math.PI / 2;
  stripperGroup.add(stripperTube);
  const stripperFoil = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.03, 22), new THREE.MeshBasicMaterial({ color: 0xfef08a }));
  stripperFoil.rotation.z = Math.PI / 2;
  stripperGroup.add(stripperFoil);
  tagPartGroup(stripperGroup, "stripper-canal");
  root.add(stripperGroup);

  const hePipe = addAt(root, new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 1.25, 18), pipeMat), 0.45, 0, 0);
  hePipe.rotation.z = Math.PI / 2;

  // 4. Analyzing Dipole Magnet (x = +1.75)
  const magnetGroup = new THREE.Group();
  magnetGroup.position.set(1.75, 0, 0.15);
  const yokeMat = new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.42, metalness: 0.52 });
  addAt(magnetGroup, new THREE.Mesh(new THREE.CylinderGeometry(1.12, 1.18, 0.42, 28), yokeMat), 0, -0.36, 0);
  const lowerCoil = addAt(magnetGroup, new THREE.Mesh(new THREE.TorusGeometry(1.06, 0.13, 12, 36), new THREE.MeshStandardMaterial({ color: 0xc26a2d, metalness: 0.82, roughness: 0.26 })), 0, -0.15, 0);
  lowerCoil.rotation.x = Math.PI / 2;

  const magnetUpperPole = new THREE.Group();
  addAt(magnetUpperPole, new THREE.Mesh(new THREE.CylinderGeometry(1.12, 1.12, 0.42, 28), yokeMat.clone()), 0, 0.38, 0);
  magnetGroup.add(magnetUpperPole);
  addAt(magnetGroup, new THREE.Mesh(new THREE.BoxGeometry(1.35, 1.1, 1.35), new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.5, metalness: 0.58 })), 0, -1.1, 0);
  tagPartGroup(magnetGroup, "analyzing-magnet");
  root.add(magnetGroup);

  // 5. Off-Axis ¹²C³⁺ & ¹³C³⁺ Faraday Cups
  const cupsGroup = new THREE.Group();
  const cup12 = addAt(cupsGroup, new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 0.48, 18), new THREE.MeshStandardMaterial({ color: 0x0284c7, metalness: 0.72, roughness: 0.28 })), 3.32, 0, 1.05);
  cup12.rotation.set(0, -0.45, Math.PI / 2);
  const cup13 = addAt(cupsGroup, new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 0.46, 18), new THREE.MeshStandardMaterial({ color: 0x059669, metalness: 0.72, roughness: 0.28 })), 3.55, 0, 0.62);
  cup13.rotation.set(0, -0.32, Math.PI / 2);
  tagPartGroup(cupsGroup, "faraday-cups");
  root.add(cupsGroup);

  // 6. Gas Ionization ΔE–E Detector & AMS Dating Workstation Console
  const workstationScreen = createWorkstationScreen((ctx, w, h) => {
    ctx.fillStyle = "#06111e";
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = "#38bdf8";
    ctx.lineWidth = 5;
    ctx.strokeRect(6, 6, w - 12, h - 12);
    ctx.fillStyle = "#94a3b8";
    ctx.font = "bold 18px system-ui, sans-serif";
    ctx.fillText("TRẠM KHỐI PHỔ GIA TỐC AMS · ĐỊNH TUỔI ¹⁴C", 18, 34);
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
    ctx.fillText(`T₁/₂ = 5 730 năm · E(C³⁺) = ${currentEval.exitEnergyMeV.toFixed(1)} MeV · Phân tử ¹³CH đã phá sạch`, 18, 224);
  });

  const detectorGroup = new THREE.Group();
  const ionChamber = addAt(detectorGroup, new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, 1.15, 24), new THREE.MeshStandardMaterial({ color: 0x0f172a, metalness: 0.76, roughness: 0.28 })), 4.55, 0, 0.16);
  ionChamber.rotation.set(0, -0.18, Math.PI / 2);
  addAt(detectorGroup, new THREE.Mesh(new THREE.BoxGeometry(2.35, 1.48, 1.1), new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.44, metalness: 0.55 })), 4.35, -0.88, -1.28);
  addAt(detectorGroup, new THREE.Mesh(new THREE.PlaneGeometry(2.08, 1.1), workstationScreen.material), 4.35, -0.86, -0.71);
  detectorGroup.add(createBncCable([[4.55, -0.35, 0.16], [4.48, -0.85, -0.25], [4.38, -0.88, -0.72]], 0.032, 0x0ea5e9));
  tagPartGroup(detectorGroup, "gas-ionization-detector");
  root.add(detectorGroup);

  const ionPool = createInstancedParticlePool(260, 0.048, 0x38bdf8, 10);
  root.add(ionPool.mesh);

  let targetWheelAngle = 0;

  function syncBeamline() {
    currentEval = evaluateAmsCarbon14(current);
    targetWheelAngle = -(getAmsSamplePreset(current.sampleId).wheelSlot / 5) * Math.PI * 2;
    workstationScreen.refresh();
  }

  function applyHighlight(partId: string | null) {
    selectedPartId = partId;
    const list: readonly [string, THREE.Object3D][] = [
      ["sample-wheel-source", sourceGroup],
      ["tandem-accelerator", tandemGroup],
      ["stripper-canal", stripperGroup],
      ["analyzing-magnet", magnetGroup],
      ["faraday-cups", cupsGroup],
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
        tankUpperCover.visible = !enabled;
        magnetUpperPole.visible = !enabled;
      },
      setSelectedPart: applyHighlight,
      onFrame: (dt: number, elapsedSec: number) => {
        sampleWheel.rotation.x = THREE.MathUtils.lerp(sampleWheel.rotation.x, targetWheelAngle, 1 - Math.exp(-8 * Math.max(dt, 0.008)));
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
