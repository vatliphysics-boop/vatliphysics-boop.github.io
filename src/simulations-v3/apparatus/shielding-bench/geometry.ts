/**
 * Three.js 3D hardware & InstancedMesh radiation attenuation/divergence scene builder
 * for the Optical–Nuclear Radiation Shielding & Safety Bench (`b23_safety`, < 390 lines).
 */

import * as THREE from "three";
import {
  createBncCable,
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

const SOURCE_APERTURE_X = -4.55;
const FILTER_TRAY_X = -3.95;

export function distanceCmToWorldX(distanceCm: number): number {
  return -3.8 + (Math.max(5, Math.min(100, distanceCm)) / 100) * 5.8;
}

const SOURCE_COLORS: Readonly<Record<ShieldingSourceId, THREE.Color>> = {
  am241_alpha: new THREE.Color(0xfb923c),
  sr90_beta: new THREE.Color(0x38bdf8),
  cs137_gamma: new THREE.Color(0x4ade80),
};

function addAt(parent: THREE.Object3D, mesh: THREE.Object3D, x: number, y: number, z: number) {
  mesh.position.set(x, y, z);
  parent.add(mesh);
  return mesh;
}

function makeCanvasMat(
  w: number,
  h: number,
  fallbackHex: number,
  draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void,
): { material: THREE.Material; refresh: () => void; dispose: () => void } {
  if (typeof document === "undefined") {
    return { material: new THREE.MeshBasicMaterial({ color: fallbackHex }), refresh: () => {}, dispose: () => {} };
  }
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    return { material: new THREE.MeshBasicMaterial({ color: fallbackHex }), refresh: () => {}, dispose: () => {} };
  }
  draw(ctx, w, h);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return {
    material: new THREE.MeshBasicMaterial({ map: tex }),
    refresh: () => {
      draw(ctx, w, h);
      tex.needsUpdate = true;
    },
    dispose: () => tex.dispose(),
  };
}

export function createShieldingBenchSceneRig(
  initial: ShieldingBenchSceneSyncState,
): ShieldingBenchSceneRig {
  const root = new THREE.Group();
  let current = initial;
  let currentEval: ShieldingSafetyEvaluation = evaluateShieldingBench(initial);
  let selectedPartId: string | null = null;

  root.add(createOpticalBench(11.4, 4.9, -1.62));

  // 1. Graduated Aluminum Rail (5 cm to 100 cm)
  const railGroup = new THREE.Group();
  addAt(railGroup, new THREE.Mesh(new THREE.BoxGeometry(7.6, 0.22, 0.72), new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.3, metalness: 0.78 })), -1.1, -1.48, 0);
  const tickMajorMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
  const tickMinorMat = new THREE.MeshBasicMaterial({ color: 0x1e293b });
  for (let d = 5; d <= 100; d += 5) {
    const isMajor = d % 10 === 0;
    addAt(railGroup, new THREE.Mesh(new THREE.BoxGeometry(isMajor ? 0.032 : 0.018, 0.025, isMajor ? 0.28 : 0.16), isMajor ? tickMajorMat : tickMinorMat), distanceCmToWorldX(d), -1.36, 0.22);
  }
  tagPartGroup(railGroup, "optical-nuclear-rail");
  root.add(railGroup);

  // 2. Sealed Source Holder (²⁴¹Am / ⁹⁰Sr / ¹³⁷Cs)
  const sourceGroup = new THREE.Group();
  sourceGroup.position.set(-4.95, -0.25, 0);
  const leadDrumMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.62, metalness: 0.58, side: THREE.DoubleSide });
  const drumLower = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.56, 0.84, 26, 1, false, Math.PI * 0.18, Math.PI * 1.64), leadDrumMat);
  drumLower.rotation.z = Math.PI / 2;
  sourceGroup.add(drumLower);

  const drumUpperCover = new THREE.Mesh(new THREE.CylinderGeometry(0.565, 0.565, 0.84, 18, 1, false, -Math.PI * 0.18, Math.PI * 0.36), leadDrumMat.clone());
  drumUpperCover.rotation.z = Math.PI / 2;
  sourceGroup.add(drumUpperCover);

  const activeCapsuleMat = new THREE.MeshStandardMaterial({ color: 0x4ade80, emissive: 0x166534, emissiveIntensity: 0.75, roughness: 0.25 });
  const activeCapsule = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.32, 18), activeCapsuleMat);
  activeCapsule.rotation.z = Math.PI / 2;
  sourceGroup.add(activeCapsule);
  addAt(sourceGroup, new THREE.Mesh(new THREE.BoxGeometry(0.54, 1.05, 0.58), new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.45, metalness: 0.65 })), 0, -0.82, 0);
  tagPartGroup(sourceGroup, "sealed-source-holder");
  root.add(sourceGroup);

  // 3. Dual SGK Radiation Warning Signs Placard (Yellow Trefoil + ISO 21482 Red Sign)
  const warningScreen = makeCanvasMat(420, 210, 0x78350f, (ctx, w, h) => {
    ctx.fillStyle = "#0f172a";
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = "#facc15";
    ctx.lineWidth = 4;
    ctx.strokeRect(5, 5, w - 10, h - 10);

    const drawTri = (cx: number, fill: string) => {
      ctx.fillStyle = fill;
      ctx.strokeStyle = "#0f172a";
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(cx, 24);
      ctx.lineTo(cx + 82, 162);
      ctx.lineTo(cx - 82, 162);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    };
    drawTri(108, "#facc15");
    ctx.fillStyle = "#0f172a";
    ctx.font = "bold 54px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("☢", 108, 142);
    ctx.fillStyle = "#fde047";
    ctx.font = "bold 15px system-ui, sans-serif";
    ctx.fillText("CẢNH BÁO BỨC XẠ", 108, 190);

    drawTri(312, "#dc2626");
    ctx.fillStyle = "#0f172a";
    ctx.font = "bold 34px sans-serif";
    ctx.fillText("☢", 312, 86);
    ctx.font = "bold 28px sans-serif";
    ctx.fillText("☠", 278, 146);
    ctx.fillText("🏃→", 342, 146);
    ctx.fillStyle = "#fca5a5";
    ctx.font = "bold 15px system-ui, sans-serif";
    ctx.fillText("NGUỒN NGUY HIỂM (ISO 21482)", 312, 190);
  });

  const placardGroup = new THREE.Group();
  placardGroup.position.set(-4.35, 0.88, -1.15);
  placardGroup.add(new THREE.Mesh(new THREE.BoxGeometry(1.95, 1.0, 0.08), new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.45, metalness: 0.5 })));
  addAt(placardGroup, new THREE.Mesh(new THREE.PlaneGeometry(1.86, 0.92), warningScreen.material), 0, 0, 0.045);
  addAt(placardGroup, new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 2.1, 14), new THREE.MeshStandardMaterial({ color: 0x64748b, metalness: 0.72, roughness: 0.32 })), 0, -1.45, -0.02);
  tagPartGroup(placardGroup, "warning-signs-placard");
  root.add(placardGroup);

  // 4. Micrometer-Measured Sliding Filter Tray
  const filterGroup = new THREE.Group();
  filterGroup.position.set(FILTER_TRAY_X, -0.25, 0);
  addAt(filterGroup, new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.92, 0.88), new THREE.MeshStandardMaterial({ color: 0x64748b, metalness: 0.75, roughness: 0.32 })), 0, -0.82, 0);
  const microBarrel = addAt(filterGroup, new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.52, 18), new THREE.MeshStandardMaterial({ color: 0xd4a44c, metalness: 0.84, roughness: 0.24 })), 0, -0.35, 0.62);
  microBarrel.rotation.x = Math.PI / 2;
  const absorberMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.45, metalness: 0.6 });
  const absorberPlate = addAt(filterGroup, new THREE.Mesh(new THREE.BoxGeometry(1, 1.18, 1.05), absorberMat), 0, 0.04, 0);
  tagPartGroup(filterGroup, "micrometer-filter-tray");
  root.add(filterGroup);

  // 5. Sliding GM Tube Carriage
  const gmCarriageGroup = new THREE.Group();
  gmCarriageGroup.position.set(distanceCmToWorldX(initial.distanceCm), -0.25, 0);
  const saddleMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.72, roughness: 0.34 });
  addAt(gmCarriageGroup, new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.32, 0.92), saddleMat), 0, -1.12, 0);
  const pointerArrow = addAt(gmCarriageGroup, new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.18, 12), new THREE.MeshBasicMaterial({ color: 0xfacc15 })), -0.32, -1.04, 0.42);
  pointerArrow.rotation.x = Math.PI;
  addAt(gmCarriageGroup, new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, 0.88, 16), saddleMat), 0, -0.58, 0);

  const gmLowerShell = addAt(gmCarriageGroup, new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 1.35, 24, 1, true, Math.PI * 0.2, Math.PI * 1.6), new THREE.MeshStandardMaterial({ color: 0x0f172a, metalness: 0.84, roughness: 0.26, side: THREE.DoubleSide })), 0.35, 0, 0);
  gmLowerShell.rotation.z = Math.PI / 2;

  const gmUpperCover = addAt(gmCarriageGroup, new THREE.Mesh(new THREE.CylinderGeometry(0.323, 0.323, 1.35, 18, 1, true, -Math.PI * 0.2, Math.PI * 0.4), new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.84, roughness: 0.26, side: THREE.DoubleSide })), 0.35, 0, 0);
  gmUpperCover.rotation.z = Math.PI / 2;

  const gmMica = addAt(gmCarriageGroup, new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.035, 22), new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.24 })), -0.32, 0, 0);
  gmMica.rotation.z = Math.PI / 2;
  const gmAnode = addAt(gmCarriageGroup, new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 1.25, 10), new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0x991b1b, emissiveIntensity: 0.4 })), 0.35, 0, 0);
  gmAnode.rotation.z = Math.PI / 2;
  tagPartGroup(gmCarriageGroup, "gm-carriage-probe");
  root.add(gmCarriageGroup);

  const bncLink = createBncCable([[2.55, -1.42, 0.25], [2.85, -1.45, 0.65], [3.15, -1.15, 0.82]], 0.036, 0x0f172a);
  tagPartGroup(bncLink, "gm-carriage-probe");
  root.add(bncLink);

  // 6. Benchtop Dose-Rate Survey Meter (µSv/h) & CPM Counter
  const meterScreen = makeCanvasMat(460, 260, 0x061524, (ctx, w, h) => {
    ctx.fillStyle = "#06111e";
    ctx.fillRect(0, 0, w, h);
    const borderCol = currentEval.safetyLevel === "safe" ? "#22c55e" : currentEval.safetyLevel === "caution" ? "#f59e0b" : "#ef4444";
    ctx.strokeStyle = borderCol;
    ctx.lineWidth = 6;
    ctx.strokeRect(6, 6, w - 12, h - 12);
    ctx.fillStyle = "#94a3b8";
    ctx.font = "bold 18px system-ui, sans-serif";
    ctx.fillText("SURVEY METER · SUẤT LIỀU & TỐC ĐỘ ĐẾM", 20, 34);
    ctx.fillStyle = "#38bdf8";
    ctx.font = "bold 42px monospace";
    ctx.fillText(`Ḑ = ${currentEval.totalDoseRateUsvPerH.toFixed(2)} µSv/h`, 20, 88);
    ctx.fillStyle = "#fde047";
    ctx.font = "bold 28px monospace";
    ctx.fillText(`CPM ≈ ${Math.round(currentEval.meanCpm)} xung/phút  (d = ${currentEval.distanceCm} cm)`, 20, 136);
    ctx.fillStyle = "#6ee7b7";
    ctx.font = "bold 26px monospace";
    ctx.fillText(`Liều D(Δt=${currentEval.exposureMinutes}p) = ${currentEval.accumulatedDoseUsv.toFixed(2)} µSv`, 20, 184);
    ctx.fillStyle = borderCol;
    ctx.font = "bold 18px system-ui, sans-serif";
    ctx.fillText(currentEval.safetyLevel === "safe" ? "✓ AN TOÀN (ĐẠT NGUYÊN TẮC ALARA)" : currentEval.safetyLevel === "caution" ? "▲ CẢNH BÁO — TĂNG d / GIẢM Δt / CHE CHẮN" : "⚠ NGUY HIỂM — SUẤT LIỀU CAO!", 20, 232);
  });

  const meterGroup = new THREE.Group();
  meterGroup.position.set(3.55, -1.62, 0.32);
  addAt(meterGroup, new THREE.Mesh(new THREE.BoxGeometry(2.15, 1.52, 1.38), new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.44, metalness: 0.56 })), 0, 0.76, 0);
  addAt(meterGroup, new THREE.Mesh(new THREE.PlaneGeometry(1.88, 1.12), meterScreen.material), 0, 0.8, 0.7);
  tagPartGroup(meterGroup, "survey-meter-unit");
  root.add(meterGroup);

  const streamPool = createInstancedParticlePool(220, 0.044, 0x4ade80, 9);
  root.add(streamPool.mesh);

  let targetCarriageX = distanceCmToWorldX(initial.distanceCm);

  function syncHardwareVisuals() {
    currentEval = evaluateShieldingBench(current);
    const meta = getShieldingSourceMeta(current.sourceId);
    activeCapsuleMat.color.set(meta.colorHex);
    activeCapsuleMat.emissive.set(meta.colorHex);
    activeCapsuleMat.emissiveIntensity = 0.48;
    targetCarriageX = distanceCmToWorldX(currentEval.distanceCm);

    if (currentEval.absorber === "none") {
      absorberPlate.visible = false;
    } else {
      absorberPlate.visible = true;
      const worldThick = currentEval.absorber === "paper" ? 0.035 : currentEval.absorber === "aluminum" ? 0.06 + currentEval.thicknessMm * 0.012 : 0.09 + currentEval.thicknessMm * 0.0055;
      absorberPlate.scale.set(worldThick, 1, 1);
      absorberMat.color.setHex(currentEval.absorber === "paper" ? 0xf8fafc : currentEval.absorber === "aluminum" ? 0xcbd5e1 : 0x334155);
      absorberMat.metalness = currentEval.absorber === "paper" ? 0.05 : 0.68;
      absorberMat.roughness = currentEval.absorber === "paper" ? 0.9 : 0.36;
    }
    meterScreen.refresh();
  }

  function applyHighlight(partId: string | null) {
    selectedPartId = partId;
    const entries: readonly [string, THREE.Object3D][] = [
      ["optical-nuclear-rail", railGroup],
      ["sealed-source-holder", sourceGroup],
      ["warning-signs-placard", placardGroup],
      ["micrometer-filter-tray", filterGroup],
      ["gm-carriage-probe", gmCarriageGroup],
      ["survey-meter-unit", meterGroup],
    ];
    for (const [id, obj] of entries) {
      const isSel = id === selectedPartId;
      obj.traverse((ch) => {
        if (!(ch instanceof THREE.Mesh) || !(ch.material instanceof THREE.MeshStandardMaterial)) return;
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
        drumUpperCover.visible = !enabled;
        gmUpperCover.visible = !enabled;
      },
      setSelectedPart: applyHighlight,
      onFrame: (dt: number, elapsedSec: number) => {
        gmCarriageGroup.position.x = THREE.MathUtils.lerp(gmCarriageGroup.position.x, targetCarriageX, 1 - Math.exp(-10 * Math.max(dt, 0.008)));
        const speed = current.sourceId === "am241_alpha" ? 0.48 : current.sourceId === "sr90_beta" ? 0.72 : 0.95;
        const col = SOURCE_COLORS[current.sourceId];
        const pScale = current.sourceId === "am241_alpha" ? 1.35 : 0.92;
        const trans = currentEval.absorberTransmissionFactor;
        const alphaCutoffWorldX = distanceCmToWorldX(ALPHA_AIR_BRAGG_CUTOFF_CM);
        const gmFrontX = gmCarriageGroup.position.x - 0.32;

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
        warningScreen.dispose();
        meterScreen.dispose();
      },
    },
    syncState: (next: ShieldingBenchSceneSyncState) => {
      current = next;
      syncHardwareVisuals();
    },
  };
}
