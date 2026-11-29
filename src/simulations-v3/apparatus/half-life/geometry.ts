/**
 * Three.js 3D laboratory setup for Radioactive Half-Life & Activity H(t) (< 390 lines):
 * Interlocking Lead Shield Castle (`createLeadShieldCastle`) + Leaded Viewport (`createViewPortWindow`) +
 * InstancedMesh 3D Sample Crystal Lattice + Vertical End-Window GM Tube + Coaxial BNC (`createCoaxialCable`) +
 * Digital Scaler-Timer & Real-Time N(t)/H(t) (Bq) Recorder + Exploded View (`createExplodedRigController`).
 */

import * as THREE from "three";
import {
  createCoaxialCable,
  createExplodedRigController,
  createInstancedParticlePool,
  createLeadShieldCastle,
  createOpticalBench,
  createViewPortWindow,
  tagPartGroup,
} from "../../core/hardware-primitives";
import type { BuiltV3Scene } from "../../core/webgl-stage";
import {
  evaluateHalfLifeAtTime,
  getRecentDecayedParticles,
  type HalfLifeEnsemble,
} from "../../physics/half-life-engine";
import { HALF_LIFE_COMPONENTS, type HalfLifeChartMode } from "./parts";

export interface HalfLifeSceneSyncState {
  readonly ensemble: HalfLifeEnsemble;
  readonly timeSec: number;
  readonly trackedIndex: number;
  readonly chartMode: HalfLifeChartMode;
}

export interface HalfLifeSceneRig {
  readonly built: BuiltV3Scene;
  readonly syncState: (next: HalfLifeSceneSyncState) => void;
}

const COLOR_PARENT = new THREE.Color(0xf97316);
const COLOR_FLASH = new THREE.Color(0x34d399);
const COLOR_DAUGHTER = new THREE.Color(0x475569);
const COLOR_RAY = new THREE.Color(0xfde047);

function addAt<T extends THREE.Object3D>(
  parent: THREE.Object3D,
  mesh: T,
  x: number,
  y: number,
  z: number,
): T {
  mesh.position.set(x, y, z);
  parent.add(mesh);
  return mesh;
}

function createDynamicCanvasMaterial(
  w: number,
  h: number,
  fallbackHex: number,
  draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void,
): { material: THREE.Material; refresh: () => void; dispose: () => void } {
  if (typeof document === "undefined") {
    return {
      material: new THREE.MeshBasicMaterial({ color: fallbackHex }),
      refresh: () => {},
      dispose: () => {},
    };
  }
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    return {
      material: new THREE.MeshBasicMaterial({ color: fallbackHex }),
      refresh: () => {},
      dispose: () => {},
    };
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

export function createHalfLifeSceneRig(initial: HalfLifeSceneSyncState): HalfLifeSceneRig {
  const root = new THREE.Group();
  let current = initial;
  let selectedPartId: string | null = null;

  root.add(createOpticalBench(9.6, 4.9, -1.72));

  // 1. Interlocking V-joint Lead Shield Castle (`createLeadShieldCastle` + `createViewPortWindow`)
  const castleGroup = new THREE.Group();
  castleGroup.position.set(-2.05, 0, 0);
  const leadMat = new THREE.MeshStandardMaterial({
    color: 0x475569,
    roughness: 0.64,
    metalness: 0.58,
    side: THREE.DoubleSide,
  });
  addAt(castleGroup, new THREE.Mesh(new THREE.CylinderGeometry(1.38, 1.46, 0.34, 32), leadMat), 0, -1.55, 0);

  // Rear/side cutaway castle rings via `createLeadShieldCastle`
  const castleCutawayRings = createLeadShieldCastle(0.98, 2.16, 5, true);
  castleCutawayRings.position.set(0, -1.38, 0);
  castleCutawayRings.rotation.y = Math.PI * 0.18;
  castleGroup.add(castleCutawayRings);

  // Full closed castle shell + leaded quartz viewport window when cutaway is OFF
  const castleFrontDoor = new THREE.Group();
  const fullCastleRings = createLeadShieldCastle(0.985, 2.16, 5, false);
  fullCastleRings.position.set(0, -1.38, 0);
  castleFrontDoor.add(fullCastleRings);
  const leadedViewport = createViewPortWindow(0.42, 0.08, 8, 0xd4a44c);
  addAt(castleFrontDoor, leadedViewport, 0, -0.35, 1.24);
  addAt(
    castleFrontDoor,
    new THREE.Mesh(
      new THREE.CylinderGeometry(1.26, 1.26, 0.08, 32),
      new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.4 }),
    ),
    0,
    0.76,
    0,
  );
  castleGroup.add(castleFrontDoor);
  addAt(
    castleGroup,
    new THREE.Mesh(
      new THREE.CylinderGeometry(0.95, 0.95, 0.12, 28),
      new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.5 }),
    ),
    0,
    -1.32,
    0,
  );
  tagPartGroup(castleGroup, "lead-castle");
  root.add(castleGroup);

  // 2. 3D Isotope Sample Crystal Lattice on Brass Planchet Holder
  const crystalGroup = new THREE.Group();
  crystalGroup.position.set(-2.05, -0.58, 0);
  const brassMat = new THREE.MeshStandardMaterial({ color: 0xd4a44c, roughness: 0.28, metalness: 0.84 });
  addAt(crystalGroup, new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.24, 0.28, 20), brassMat), 0, -0.62, 0);
  addAt(crystalGroup, new THREE.Mesh(new THREE.CylinderGeometry(0.76, 0.72, 0.08, 28), brassMat), 0, -0.46, 0);

  const crystalPool = createInstancedParticlePool(343, 0.062, 0xf97316, 10);
  const trackedRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.115, 0.022, 10, 28),
    new THREE.MeshBasicMaterial({ color: 0x22d3ee }),
  );
  const decayRayPool = createInstancedParticlePool(36, 0.035, 0xfde047, 8);
  crystalGroup.add(crystalPool.mesh, trackedRing, decayRayPool.mesh);
  tagPartGroup(crystalGroup, "sample-crystal");
  root.add(crystalGroup);

  // 3. Vertical End-Window GM Detector Probe
  const gmGroup = new THREE.Group();
  gmGroup.position.set(-2.05, 0.92, 0);
  const gmCathodeMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    metalness: 0.86,
    roughness: 0.24,
    side: THREE.DoubleSide,
  });
  gmGroup.add(
    new THREE.Mesh(
      new THREE.CylinderGeometry(0.42, 0.42, 1.42, 24, 1, true, Math.PI * 0.35, Math.PI * 1.3),
      gmCathodeMat,
    ),
  );

  const gmFrontCover = new THREE.Mesh(
    new THREE.CylinderGeometry(0.422, 0.422, 1.42, 18, 1, true, -Math.PI * 0.35, Math.PI * 0.7),
    gmCathodeMat.clone(),
  );
  gmGroup.add(gmFrontCover);
  gmGroup.add(
    new THREE.Mesh(
      new THREE.CylinderGeometry(0.4, 0.4, 1.34, 24),
      new THREE.MeshPhysicalMaterial({
        color: 0x38bdf8,
        transparent: true,
        opacity: 0.24,
        roughness: 0.1,
        depthWrite: false,
      }),
    ),
  );
  addAt(
    gmGroup,
    new THREE.Mesh(
      new THREE.CylinderGeometry(0.41, 0.41, 0.04, 24),
      new THREE.MeshStandardMaterial({ color: 0xf59e0b, transparent: true, opacity: 0.82 }),
    ),
    0,
    -0.7,
    0,
  );
  gmGroup.add(
    new THREE.Mesh(
      new THREE.CylinderGeometry(0.025, 0.025, 1.28, 12),
      new THREE.MeshStandardMaterial({ color: 0xf97316, emissive: 0x9a3412, emissiveIntensity: 0.45 }),
    ),
  );
  addAt(gmGroup, new THREE.Mesh(new THREE.CylinderGeometry(0.43, 0.43, 0.14, 24), gmCathodeMat), 0, 0.74, 0);

  const gmIonGlow = new THREE.Mesh(
    new THREE.CylinderGeometry(0.32, 0.32, 1.22, 18),
    new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0, depthWrite: false }),
  );
  gmGroup.add(gmIonGlow);
  tagPartGroup(gmGroup, "end-window-gm");
  root.add(gmGroup);

  // 4. Coaxial BNC Cable (`createCoaxialCable`) to Real-Time Scaler-Timer
  const cableGroup = createCoaxialCable(
    [
      [-2.05, 1.74, 0],
      [-1.55, 2.15, 0.25],
      [-0.55, 1.35, 0.65],
      [0.25, -0.65, 0.92],
      [0.82, -0.82, 0.95],
    ],
    0.04,
    0x0f172a,
  );
  tagPartGroup(cableGroup, "bnc-signal-link");
  root.add(cableGroup);

  // 5. Real-Time Digital Scaler-Timer & Bq Activity Meter
  const scalerScreen = createDynamicCanvasMaterial(420, 240, 0x051824, (ctx, w, h) => {
    const snap = evaluateHalfLifeAtTime(current.ensemble, current.timeSec);
    ctx.fillStyle = "#06111e";
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = "#38bdf8";
    ctx.lineWidth = 5;
    ctx.strokeRect(6, 6, w - 12, h - 12);
    ctx.fillStyle = "#94a3b8";
    ctx.font = "bold 19px system-ui, sans-serif";
    ctx.fillText("SCALER-TIMER · N(t) & HOẠT ĐỘ H(t)", 20, 34);
    ctx.fillStyle = "#fde047";
    ctx.font = "bold 24px monospace";
    ctx.fillText(`t = ${snap.timeSec.toFixed(1)} s  (${snap.elapsedHalfLives.toFixed(2)} T)`, 20, 74);
    ctx.fillStyle = "#34d399";
    ctx.font = "bold 40px monospace";
    ctx.fillText(`H = ${snap.simActivityBq.toFixed(2)} Bq`, 20, 134);
    ctx.fillStyle = "#fdba74";
    ctx.font = "bold 26px monospace";
    ctx.fillText(`N_mẫu = ${snap.remainingSimCount} / ${current.ensemble.initialCount} hạt`, 20, 184);
    ctx.fillStyle = "#7dd3fc";
    ctx.font = "bold 17px system-ui, sans-serif";
    ctx.fillText(`Lý thuyết H(t) = ${snap.expectedActivityBq.toFixed(2)} Bq · T = ${snap.halfLifeSec}s`, 20, 218);
  });

  const scalerGroup = new THREE.Group();
  scalerGroup.position.set(1.42, -0.95, 0.15);
  const chassisMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.44, metalness: 0.56 });
  addAt(scalerGroup, new THREE.Mesh(new THREE.BoxGeometry(2.05, 1.45, 1.5), chassisMat), 0, 0.72, 0);
  addAt(scalerGroup, new THREE.Mesh(new THREE.PlaneGeometry(1.78, 1.04), scalerScreen.material), 0, 0.78, 0.76);
  tagPartGroup(scalerGroup, "digital-scaler");
  root.add(scalerGroup);

  // 6. Real-Time N(t) / H(t) Chart Recorder
  const recorderScreen = createDynamicCanvasMaterial(420, 240, 0x041a14, (ctx, w, h) => {
    const ens = current.ensemble;
    const maxT = ens.halfLifeSec * 4;
    const maxVal = current.chartMode === "N" ? ens.initialCount : ens.initialActivityBq;
    ctx.fillStyle = "#04120e";
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = "#10b981";
    ctx.lineWidth = 4;
    ctx.strokeRect(6, 6, w - 12, h - 12);
    ctx.fillStyle = "#6ee7b7";
    ctx.font = "bold 18px system-ui, sans-serif";
    ctx.fillText(
      current.chartMode === "N"
        ? "BĂNG GHI N(t) = N₀·2^(−t/T)"
        : "BĂNG GHI H(t) = H₀·2^(−t/T) (Bq)",
      18,
      32,
    );

    const pL = 32,
      pT = 48,
      pw = w - 50,
      ph = h - 76;
    ctx.strokeStyle = "#1e293b";
    ctx.lineWidth = 1.5;
    ctx.strokeRect(pL, pT, pw, ph);

    ctx.strokeStyle = "#38bdf8";
    ctx.lineWidth = 2.5;
    ctx.setLineDash([6, 4]);
    ctx.beginPath();
    for (let i = 0; i <= 40; i++) {
      const tx = (maxT * i) / 40;
      const cx = pL + (tx / maxT) * pw;
      const cy = pT + ph * (1 - Math.pow(2, -tx / ens.halfLifeSec));
      if (i === 0) ctx.moveTo(cx, cy);
      else ctx.lineTo(cx, cy);
    }
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.strokeStyle = "#4ade80";
    ctx.lineWidth = 3;
    ctx.beginPath();
    for (let i = 0; i <= 36; i++) {
      const tx = (current.timeSec * i) / 36;
      const snap = evaluateHalfLifeAtTime(ens, tx);
      const val = current.chartMode === "N" ? snap.remainingSimCount : snap.simActivityBq;
      const cx = pL + (tx / Math.max(0.1, maxT)) * pw;
      const cy = pT + ph * (1 - val / Math.max(1e-6, maxVal));
      if (i === 0) ctx.moveTo(cx, cy);
      else ctx.lineTo(cx, cy);
    }
    ctx.stroke();
  });

  const recorderGroup = new THREE.Group();
  recorderGroup.position.set(2.95, 0.35, -0.05);
  addAt(recorderGroup, new THREE.Mesh(new THREE.BoxGeometry(2.15, 1.42, 1.35), chassisMat.clone()), 0, 0.35, 0);
  addAt(
    recorderGroup,
    new THREE.Mesh(new THREE.PlaneGeometry(1.88, 1.08), recorderScreen.material),
    0,
    0.38,
    0.69,
  );
  tagPartGroup(recorderGroup, "nt-ht-recorder");
  root.add(recorderGroup);

  const explodedRig = createExplodedRigController(
    root,
    {
      "sample-crystal": crystalGroup,
      "lead-castle": castleGroup,
      "end-window-gm": gmGroup,
      "bnc-signal-link": cableGroup,
      "digital-scaler": scalerGroup,
      "nt-ht-recorder": recorderGroup,
    },
    HALF_LIFE_COMPONENTS,
  );

  function syncLatticeAndScreens() {
    const { ensemble, timeSec, trackedIndex } = current;
    const spread = 0.46;
    const baseScale = ensemble.initialCount <= 64 ? 1.25 : ensemble.initialCount <= 125 ? 1.05 : 0.88;
    const safeTracked = Math.min(ensemble.particles.length - 1, Math.max(0, trackedIndex));

    for (let i = 0; i < ensemble.particles.length; i++) {
      const p = ensemble.particles[i];
      const px = p.gx * spread,
        py = p.gy * spread * 0.78,
        pz = p.gz * spread;
      const undecayed = p.decayTimeSec > timeSec;
      const flashing = !undecayed && timeSec - p.decayTimeSec <= 0.36;
      crystalPool.setParticle(
        i,
        px,
        py,
        pz,
        flashing ? baseScale * 1.32 : undecayed ? baseScale : baseScale * 0.84,
        flashing ? COLOR_FLASH : undecayed ? COLOR_PARENT : COLOR_DAUGHTER,
      );
      if (i === safeTracked) trackedRing.position.set(px, py, pz);
    }
    crystalPool.hideFrom(ensemble.particles.length);
    crystalPool.commit(ensemble.particles.length);

    const recent = getRecentDecayedParticles(ensemble, timeSec, 0.36);
    let rayCount = 0;
    for (const p of recent) {
      if (rayCount >= decayRayPool.capacity) break;
      const prog = Math.min(1, Math.max(0, (timeSec - p.decayTimeSec) / 0.36));
      decayRayPool.setParticle(
        rayCount++,
        p.gx * spread * (1 - prog * 0.45),
        p.gy * spread * 0.78 + prog * 1.25,
        p.gz * spread * (1 - prog * 0.45),
        1.15,
        COLOR_RAY,
      );
    }
    decayRayPool.hideFrom(rayCount);
    decayRayPool.commit(rayCount);

    (gmIonGlow.material as THREE.MeshBasicMaterial).opacity =
      recent.length > 0 ? Math.min(0.62, 0.22 + recent.length * 0.12) : 0;
    scalerScreen.refresh();
    recorderScreen.refresh();
  }

  function applyHighlight(partId: string | null) {
    selectedPartId = partId;
    const map: readonly [string, THREE.Object3D][] = [
      ["lead-castle", castleGroup],
      ["sample-crystal", crystalGroup],
      ["end-window-gm", gmGroup],
      ["bnc-signal-link", cableGroup],
      ["digital-scaler", scalerGroup],
      ["nt-ht-recorder", recorderGroup],
    ];
    for (const [id, grp] of map) {
      const active = id === selectedPartId;
      grp.traverse((obj) => {
        if (!(obj instanceof THREE.Mesh) || !(obj.material instanceof THREE.MeshStandardMaterial)) return;
        const mat = obj.material;
        if (mat.userData.origEmissive === undefined) {
          mat.userData.origEmissive = mat.emissive.getHex();
          mat.userData.origIntensity = mat.emissiveIntensity;
        }
        mat.emissive.setHex(active ? 0x0ea5e9 : (mat.userData.origEmissive as number));
        mat.emissiveIntensity = active ? 0.42 : (mat.userData.origIntensity as number);
      });
    }
  }

  syncLatticeAndScreens();

  return {
    built: {
      root,
      setCutaway: (enabled: boolean) => {
        castleFrontDoor.visible = !enabled;
        castleCutawayRings.visible = enabled;
        gmFrontCover.visible = !enabled;
      },
      setExploded: (amount: number) => {
        explodedRig.setExploded(amount);
      },
      setSelectedPart: applyHighlight,
      onFrame: (_dt: number, elapsedSec: number) => {
        trackedRing.rotation.y = elapsedSec * 1.8;
      },
      disposeExtra: () => {
        scalerScreen.dispose();
        recorderScreen.dispose();
      },
    },
    syncState: (next: HalfLifeSceneSyncState) => {
      current = next;
      syncLatticeAndScreens();
    },
  };
}
