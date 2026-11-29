import * as THREE from "three";
import {
  createBncCable,
  createBoltedFlangeRing,
  createInstancedParticlePool,
  createInstrumentChassis,
  createLabMaterialPalette,
  createOpticalBench,
  disposeObject3DDeep,
  tagPartGroup,
} from "../../core/hardware-primitives";
import { createSeededRng } from "../../core/types";
import type { BuiltV3Scene } from "../../core/webgl-stage";
import type { MassSpectrometerSimulationResult } from "../../physics/mass-spectrometer-engine";

export interface MassSpecLiveSceneConfig {
  simResult: MassSpectrometerSimulationResult;
  beamRunning: boolean;
  highlightedA: number | null;
}

interface IonParticle {
  progress: number; // [0 .. 1] along trajectory
  speedRelOffset: number; // e.g. -0.22 .. +0.22 around v_wien; |offset| <= 0.045 passes slit S2!
  peakIdx: number;
  yJitter: number;
}

const SLIT_S2_X = -0.55;
const BEAM_Z = -1.25;
const BEAM_Y = 1.02;

/** Convert physical magnetic radius R (m) into 3D chamber radius units [0.42 .. 1.62] */
export function radiusMetersToWorldUnits(radiusM: number): number {
  // 0.15 m (15 cm) maps to ~0.98 world units inside the D-sector chamber
  return Math.max(0.32, Math.min(1.68, radiusM * 6.5));
}

const ISOTOPE_PALETTE_HEX = [0x38bdf8, 0x4ade80, 0xfbbf24, 0xfb7185] as const;

export function buildMassSpectrometerScene(
  liveConfigRef: { current: MassSpecLiveSceneConfig },
): BuiltV3Scene {
  const root = new THREE.Group();
  const palette = createLabMaterialPalette();
  const cutawayParts: THREE.Object3D[] = [];

  // 1. Optical breadboard bench & Readout Electronics Rack
  const rackGroup = new THREE.Group();
  rackGroup.add(createOpticalBench(9.4, 5.6, 0));

  const analyzerChassis = createInstrumentChassis(1.65, 1.15, 1.1, 0x062e22);
  analyzerChassis.position.set(-3.15, 0, 1.35);
  analyzerChassis.rotation.y = Math.PI * 0.18;
  rackGroup.add(analyzerChassis);

  // BNC cables from Faraday detector & Hall probe to readout rack
  rackGroup.add(
    createBncCable([
      [SLIT_S2_X - 0.22, 0.95, 0.65],
      [-1.65, 0.28, 1.15],
      [-2.45, 0.52, 1.25],
    ]),
  );
  rackGroup.add(
    createBncCable([
      [1.15, 0.55, 0.45],
      [-0.4, 0.18, 1.85],
      [-2.55, 0.38, 1.55],
    ], 0.026, 0x1e3a8a),
  );
  tagPartGroup(rackGroup, "readout-rack");
  root.add(rackGroup);

  // 2. Ion Source Chamber & Accelerating Slit S1 (-3.85 .. -2.75)
  const sourceGroup = new THREE.Group();
  const sourceCylGeo = new THREE.CylinderGeometry(0.42, 0.42, 1.05, 28);
  sourceCylGeo.rotateZ(Math.PI / 2);
  const sourceChamber = new THREE.Mesh(sourceCylGeo, palette.stainlessSteel);
  sourceChamber.position.set(-3.45, BEAM_Y, BEAM_Z);
  sourceGroup.add(sourceChamber);

  const plasmaGlow = new THREE.Mesh(
    new THREE.SphereGeometry(0.22, 18, 18),
    new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.85 }),
  );
  plasmaGlow.position.set(-3.45, BEAM_Y + 0.26, BEAM_Z);
  sourceGroup.add(plasmaGlow);

  const sourcePost = new THREE.Mesh(
    new THREE.CylinderGeometry(0.14, 0.2, 0.65, 16),
    palette.darkAnodized,
  );
  sourcePost.position.set(-3.45, 0.32, BEAM_Z);
  sourceGroup.add(sourcePost);

  const flangeS1 = createBoltedFlangeRing(0.46, 0.16, 0.09, 10);
  flangeS1.rotation.y = Math.PI / 2;
  flangeS1.position.set(-2.88, BEAM_Y, BEAM_Z);
  sourceGroup.add(flangeS1);

  // High-voltage amber insulator feedthroughs for U_acc
  for (const zOff of [-0.26, 0.26]) {
    const hvIns = new THREE.Mesh(
      new THREE.CylinderGeometry(0.06, 0.08, 0.28, 12),
      palette.amberInsulator,
    );
    hvIns.position.set(-3.65, BEAM_Y + 0.48, BEAM_Z + zOff);
    sourceGroup.add(hvIns);
  }
  tagPartGroup(sourceGroup, "ion-source");
  root.add(sourceGroup);

  // 3. Wien Velocity Filter (E ⊥ B0): x = -2.8 .. -0.75 along z = BEAM_Z
  const wienGroup = new THREE.Group();
  const wienHousingBottom = new THREE.Mesh(
    new THREE.BoxGeometry(2.05, 0.12, 0.96),
    palette.darkAnodized,
  );
  wienHousingBottom.position.set(-1.78, BEAM_Y - 0.42, BEAM_Z);
  wienGroup.add(wienHousingBottom);

  // Parallel capacitor plates (+E at z - 0.28, -E at z + 0.28)
  const platePos = new THREE.Mesh(
    new THREE.BoxGeometry(1.75, 0.46, 0.05),
    new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.28, metalness: 0.8 }),
  );
  platePos.position.set(-1.78, BEAM_Y, BEAM_Z - 0.28);
  wienGroup.add(platePos);

  const plateNeg = new THREE.Mesh(
    new THREE.BoxGeometry(1.75, 0.46, 0.05),
    new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.28, metalness: 0.8 }),
  );
  plateNeg.position.set(-1.78, BEAM_Y, BEAM_Z + 0.28);
  wienGroup.add(plateNeg);

  // Crossed B0 magnet poles (bottom pole always visible, top pole hidden on cutaway)
  const b0BottomPole = new THREE.Mesh(
    new THREE.BoxGeometry(1.55, 0.16, 0.44),
    palette.copperCoil,
  );
  b0BottomPole.position.set(-1.78, BEAM_Y - 0.3, BEAM_Z);
  wienGroup.add(b0BottomPole);

  const b0TopCover = new THREE.Group();
  const b0TopPole = new THREE.Mesh(
    new THREE.BoxGeometry(1.55, 0.18, 0.48),
    palette.copperCoil,
  );
  b0TopPole.position.set(-1.78, BEAM_Y + 0.34, BEAM_Z);
  b0TopCover.add(b0TopPole);
  const wienGlassLid = new THREE.Mesh(
    new THREE.BoxGeometry(2.05, 0.76, 0.94),
    palette.borosilicateGlass,
  );
  wienGlassLid.position.set(-1.78, BEAM_Y + 0.02, BEAM_Z);
  b0TopCover.add(wienGlassLid);
  wienGroup.add(b0TopCover);
  cutawayParts.push(b0TopCover);

  tagPartGroup(wienGroup, "wien-filter");
  root.add(wienGroup);

  // 4. Collimator Velocity-Selecting Slit S2 at x = SLIT_S2_X (-0.55)
  const slitS2Group = new THREE.Group();
  for (const zJaw of [BEAM_Z - 0.26, BEAM_Z + 0.26]) {
    const jaw = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.62, 0.34), palette.brass);
    jaw.position.set(SLIT_S2_X, BEAM_Y, zJaw);
    slitS2Group.add(jaw);
  }
  const flangeS2 = createBoltedFlangeRing(0.5, 0.2, 0.09, 12);
  flangeS2.rotation.y = Math.PI / 2;
  flangeS2.position.set(SLIT_S2_X - 0.12, BEAM_Y, BEAM_Z);
  slitS2Group.add(flangeS2);
  tagPartGroup(slitS2Group, "collimator-slit-s2");
  root.add(slitS2Group);

  // 5. Uniform Analyzing Magnetic Sector B (D-shaped vacuum chamber + Helmholtz/C-frame copper coils)
  const magnetGroup = new THREE.Group();
  const sectorCenterX = SLIT_S2_X;
  const sectorCenterZ = 0.45;

  // Lower copper Helmholtz coil & steel vacuum baseplate
  const lowerCoil = new THREE.Mesh(
    new THREE.CylinderGeometry(2.25, 2.25, 0.28, 56),
    palette.copperCoil,
  );
  lowerCoil.position.set(sectorCenterX + 1.05, 0.42, sectorCenterZ);
  magnetGroup.add(lowerCoil);

  const sectorFloor = new THREE.Mesh(
    new THREE.BoxGeometry(3.85, 0.14, 3.95),
    palette.darkAnodized,
  );
  sectorFloor.position.set(sectorCenterX + 1.35, BEAM_Y - 0.32, sectorCenterZ);
  magnetGroup.add(sectorFloor);

  // Iron C-yoke spine on the right side (+X)
  const yokeSpine = new THREE.Mesh(
    new THREE.BoxGeometry(0.48, 1.55, 2.2),
    palette.leadShield,
  );
  yokeSpine.position.set(sectorCenterX + 3.35, BEAM_Y + 0.05, sectorCenterZ);
  magnetGroup.add(yokeSpine);

  // Upper copper coil & glass chamber cover (hidden when cutaway = true!)
  const upperMagnetAssembly = new THREE.Group();
  const upperCoil = new THREE.Mesh(
    new THREE.CylinderGeometry(2.25, 2.25, 0.26, 56),
    palette.copperCoil,
  );
  upperCoil.position.set(sectorCenterX + 1.05, BEAM_Y + 0.56, sectorCenterZ);
  upperMagnetAssembly.add(upperCoil);

  const chamberTopGlass = new THREE.Mesh(
    new THREE.BoxGeometry(3.75, 0.62, 3.85),
    palette.borosilicateGlass,
  );
  chamberTopGlass.position.set(sectorCenterX + 1.35, BEAM_Y + 0.06, sectorCenterZ);
  upperMagnetAssembly.add(chamberTopGlass);
  magnetGroup.add(upperMagnetAssembly);
  cutawayParts.push(upperMagnetAssembly);

  tagPartGroup(magnetGroup, "analyzing-magnet");
  root.add(magnetGroup);

  // 6. Linear Faraday Cup Collector Array along x = SLIT_S2_X, z = -0.6 .. +2.25
  const faradayGroup = new THREE.Group();
  const railBar = new THREE.Mesh(
    new THREE.BoxGeometry(0.24, 0.52, 2.95),
    palette.stainlessSteel,
  );
  railBar.position.set(SLIT_S2_X - 0.16, BEAM_Y, 0.82);
  faradayGroup.add(railBar);

  for (let i = 0; i < 12; i++) {
    const cup = new THREE.Mesh(
      new THREE.BoxGeometry(0.16, 0.24, 0.16),
      palette.brass,
    );
    cup.position.set(SLIT_S2_X - 0.04, BEAM_Y, -0.45 + i * 0.23);
    faradayGroup.add(cup);
  }

  const impactMarkersGroup = new THREE.Group();
  faradayGroup.add(impactMarkersGroup);
  tagPartGroup(faradayGroup, "faraday-detector");
  root.add(faradayGroup);

  // Analytic semicircular reference curves group (updated when simResult changes)
  const guideArcsGroup = new THREE.Group();
  root.add(guideArcsGroup);

  // 7. InstancedMesh Ion Beam (320 continuous ions in flight!)
  const ionPool = createInstancedParticlePool(320, 0.044, 0x38bdf8, 8);
  root.add(ionPool.mesh);

  const rng = createSeededRng(20260821);
  const ions: IonParticle[] = Array.from({ length: 320 }, (_, i) => ({
    progress: (i / 320) % 1,
    // ~72% match Wien velocity window, ~28% are faster/slower thermal ions deflected into slit S2 jaws!
    speedRelOffset: i % 4 === 0 ? (i % 8 === 0 ? 0.16 : -0.16) : rng.range(-0.025, 0.025),
    peakIdx: 0,
    yJitter: rng.range(-0.06, 0.06),
  }));

  const colorOffSpeed = new THREE.Color(0x94a3b8);
  const peakColors = ISOTOPE_PALETTE_HEX.map((hex) => new THREE.Color(hex));

  let lastArcSignature = "";

  function pickWeightedPeakIndex(res: MassSpectrometerSimulationResult): number {
    const peaks = res.peaks;
    if (peaks.length <= 1) return 0;
    // Ensure minor isotopes still have visible rays (minimum visual weight 8%) while major isotopes dominate
    const weights = peaks.map((pk) => Math.max(8, pk.expectedIntensityPct));
    const sum = weights.reduce((a, b) => a + b, 0);
    let r = rng.next() * sum;
    for (let i = 0; i < weights.length; i++) {
      r -= weights[i];
      if (r <= 0) return i;
    }
    return 0;
  }

  function rebuildGuideArcs(res: MassSpectrometerSimulationResult, highlightedA: number | null) {
    disposeObject3DDeep(guideArcsGroup);
    guideArcsGroup.clear();
    disposeObject3DDeep(impactMarkersGroup);
    impactMarkersGroup.clear();

    res.peaks.forEach((pk, idx) => {
      const rWorld = radiusMetersToWorldUnits(pk.radiusM);
      const isHi = highlightedA === null || highlightedA === pk.isotope.a;
      const colHex = ISOTOPE_PALETTE_HEX[idx % ISOTOPE_PALETTE_HEX.length];

      const pts: THREE.Vector3[] = [];
      const steps = 44;
      for (let s = 0; s <= steps; s++) {
        const theta = (Math.PI * s) / steps; // 0 .. PI
        const x = SLIT_S2_X + rWorld * Math.sin(theta);
        const z = BEAM_Z + rWorld * (1 - Math.cos(theta));
        pts.push(new THREE.Vector3(x, BEAM_Y, z));
      }

      const line = new THREE.Line(
        new THREE.BufferGeometry().setFromPoints(pts),
        new THREE.LineBasicMaterial({
          color: colHex,
          transparent: true,
          opacity: isHi ? 0.82 : 0.25,
        }),
      );
      guideArcsGroup.add(line);

      // Glowing collector spot at z = BEAM_Z + 2 * rWorld on Faraday array
      const marker = new THREE.Mesh(
        new THREE.SphereGeometry(isHi ? 0.085 : 0.055, 14, 14),
        new THREE.MeshBasicMaterial({ color: colHex }),
      );
      marker.position.set(SLIT_S2_X + 0.02, BEAM_Y, BEAM_Z + 2 * rWorld);
      impactMarkersGroup.add(marker);
    });
  }

  const selectRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.85, 0.04, 10, 48),
    new THREE.MeshBasicMaterial({ color: 0x38bdf8 }),
  );
  selectRing.rotation.x = Math.PI / 2;
  selectRing.visible = false;
  root.add(selectRing);

  return {
    root,
    setCutaway(enabled) {
      for (const p of cutawayParts) p.visible = !enabled;
    },
    setSelectedPart(partId) {
      if (!partId) {
        selectRing.visible = false;
        return;
      }
      selectRing.visible = true;
      const posMap: Record<string, [number, number, number]> = {
        "ion-source": [-3.4, 0.18, BEAM_Z],
        "wien-filter": [-1.78, 0.18, BEAM_Z],
        "collimator-slit-s2": [SLIT_S2_X, 0.18, BEAM_Z],
        "analyzing-magnet": [1.05, 0.18, 0.45],
        "faraday-detector": [SLIT_S2_X - 0.1, 0.18, 0.85],
        "readout-rack": [-3.15, 0.18, 1.35],
      };
      const target = posMap[partId] ?? [0, 0.18, 0];
      selectRing.position.set(...target);
    },
    onFrame(dt) {
      const { simResult, beamRunning, highlightedA } = liveConfigRef.current;
      const sig = `${simResult.element.symbol}:${simResult.selectedVelocityMPerS.toFixed(1)}:${simResult.analyzingMagneticT.toFixed(3)}:${simResult.peaks.length}:${highlightedA ?? "all"}`;
      if (sig !== lastArcSignature) {
        lastArcSignature = sig;
        rebuildGuideArcs(simResult, highlightedA);
      }

      const advance = beamRunning ? dt * 0.56 : 0;
      let activeCount = 0;

      for (const ion of ions) {
        if (advance > 0) {
          ion.progress += advance;
          if (ion.progress >= 1) {
            ion.progress -= 1;
            ion.peakIdx = pickWeightedPeakIndex(simResult);
          }
        }
        const pkIdx = Math.min(simResult.peaks.length - 1, ion.peakIdx);
        const pk = simResult.peaks[Math.max(0, pkIdx)];
        if (!pk) continue;

        const passesS2 = Math.abs(ion.speedRelOffset) <= 0.045;

        let wx: number;
        let wy = BEAM_Y + ion.yJitter;
        let wz = BEAM_Z;
        let col = peakColors[pkIdx % peakColors.length];
        let scale = 1.0;

        if (!passesS2) {
          // Off-velocity ion: travels from source (-3.35) through Wien filter (-2.8..-0.55) and curves into S2 jaws!
          const tLocal = (ion.progress * 2.1) % 1; // Faster recycle since it stops at S2
          wx = -3.35 + tLocal * (SLIT_S2_X - -3.35);
          const inWien = Math.max(0, (wx - -2.75) / 2.2);
          wz = BEAM_Z + Math.sign(ion.speedRelOffset) * inWien * inWien * 0.23;
          col = colorOffSpeed;
          scale = 0.78;
        } else if (ion.progress < 0.36) {
          // Selected velocity v = E / B0: flies straight through Wien filter & slit S2!
          const u = ion.progress / 0.36;
          wx = -3.35 + u * (SLIT_S2_X - -3.35);
          wz = BEAM_Z;
        } else {
          // Uniform Magnetic Sector B: exact 180° circular arc of radius rWorld(A)
          const uArc = (ion.progress - 0.36) / 0.64;
          const theta = uArc * Math.PI;
          const rWorld = radiusMetersToWorldUnits(pk.radiusM);
          wx = SLIT_S2_X + rWorld * Math.sin(theta);
          wz = BEAM_Z + rWorld * (1 - Math.cos(theta));
          wy = BEAM_Y + ion.yJitter * (1 - 0.5 * uArc);
          if (highlightedA !== null && pk.isotope.a !== highlightedA) {
            scale = 0.65;
          } else {
            scale = 1.15;
          }
        }

        ionPool.setParticle(activeCount, wx, wy, wz, scale, col);
        activeCount += 1;
      }
      ionPool.commit(activeCount);
    },
    disposeExtra() {
      disposeObject3DDeep(guideArcsGroup);
      disposeObject3DDeep(impactMarkersGroup);
    },
  };
}
