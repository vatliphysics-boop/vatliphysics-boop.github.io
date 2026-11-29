import * as THREE from "three";
import {
  createBncCable,
  createBoltedFlangeRing,
  createInstancedParticlePool,
  createInstrumentChassis,
  createLabMaterialPalette,
  createLeadCollimatorPig,
  createOpticalBench,
  tagPartGroup,
} from "../../core/hardware-primitives";
import { createSeededRng } from "../../core/types";
import type { BuiltV3Scene } from "../../core/webgl-stage";
import {
  MAX_ELECTRON_SAMPLES,
  sampleTwinChamberAlphaPair,
  type AtomicModelId,
  type ElectronSample3DPoint,
  type TwinChamberAlphaRay,
} from "../../physics/atomic-models-engine";

export interface AtomicModelsSceneLiveConfig {
  activeModel: AtomicModelId;
  compareSideBySide: boolean;
  showPositiveCharge: boolean;
  beamRunning: boolean;
  highlightLatest: boolean;
  cloud3DPoints: readonly ElectronSample3DPoint[];
}

interface TwinBeamParticle {
  active: boolean;
  lane: "thomson" | "rutherford";
  progress: number; // [-2.7 .. +2.25]
  ray: TwinChamberAlphaRay;
}

const LANE_Z_THOMSON = -1.65;
const LANE_Z_RUTHERFORD = 1.65;
const CHAMBER_X = 0.35;
const RING_RADIUS = 1.85;
const CLOUD_SCALE = 0.68; // 1 a0 -> 0.68 world units

export function buildAtomicModelsScene(
  liveConfigRef: { current: AtomicModelsSceneLiveConfig },
): BuiltV3Scene {
  const root = new THREE.Group();
  const palette = createLabMaterialPalette();

  // 1. Optical breadboard bench & dual NIM counter unit
  const benchGroup = new THREE.Group();
  benchGroup.add(createOpticalBench(9.2, 5.8, 0));
  const chassis = createInstrumentChassis(1.55, 1.05, 1.05, 0x062c1e);
  chassis.position.set(3.45, 0, 0);
  chassis.rotation.y = -Math.PI / 2;
  benchGroup.add(chassis);
  benchGroup.add(
    createBncCable([
      [CHAMBER_X + RING_RADIUS, 0.95, LANE_Z_THOMSON],
      [2.65, 0.35, -0.95],
      [2.95, 0.48, -0.35],
    ]),
  );
  benchGroup.add(
    createBncCable([
      [CHAMBER_X + RING_RADIUS, 0.95, LANE_Z_RUTHERFORD],
      [2.65, 0.35, 0.95],
      [2.95, 0.48, 0.35],
    ]),
  );
  tagPartGroup(benchGroup, "readout-bench");
  root.add(benchGroup);

  // Twin Scattering Stage container (visible in Thomson / Rutherford / Twin compare modes)
  const twinStageGroup = new THREE.Group();
  root.add(twinStageGroup);

  // 2. Twin Collimated Alpha Guns (-X shooting toward +X)
  const gunsGroup = new THREE.Group();
  for (const zLane of [LANE_Z_THOMSON, LANE_Z_RUTHERFORD]) {
    const pig = createLeadCollimatorPig(1.15, 0.34, 0.07);
    pig.position.set(-2.65, 1.05, zLane);
    gunsGroup.add(pig);

    const stand = new THREE.Mesh(
      new THREE.CylinderGeometry(0.14, 0.2, 0.72, 16),
      palette.darkAnodized,
    );
    stand.position.set(-2.65, 0.36, zLane);
    gunsGroup.add(stand);

    const flange = createBoltedFlangeRing(0.32, 0.14, 0.08, 8);
    flange.rotation.y = Math.PI / 2;
    flange.position.set(-1.92, 1.05, zLane);
    gunsGroup.add(flange);
  }
  tagPartGroup(gunsGroup, "twin-alpha-guns");
  twinStageGroup.add(gunsGroup);

  // Outer vacuum dome covers (hidden when cutaway = true)
  const cutawayCovers: THREE.Object3D[] = [];

  // 3. Chamber A: Thomson Plum-Pudding Diffuse Positive Sphere
  const thomsonGroup = new THREE.Group();
  thomsonGroup.position.set(CHAMBER_X, 1.05, LANE_Z_THOMSON);

  const thomsonSphereMat = new THREE.MeshPhysicalMaterial({
    color: 0xf87171,
    emissive: 0x991b1b,
    emissiveIntensity: 0.32,
    transparent: true,
    opacity: 0.36,
    roughness: 0.25,
    depthWrite: false,
  });
  const thomsonDiffuseSphere = new THREE.Mesh(
    new THREE.SphereGeometry(0.86, 28, 24),
    thomsonSphereMat,
  );
  thomsonGroup.add(thomsonDiffuseSphere);

  // Embedded stationary electrons inside Thomson plum-pudding sphere
  const elecMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x0284c7,
    emissiveIntensity: 0.7,
  });
  const plumCoords: readonly [number, number, number][] = [
    [-0.36, 0.26, 0.2],
    [0.38, -0.22, -0.24],
    [-0.22, -0.35, -0.18],
    [0.24, 0.34, -0.22],
    [0.04, 0.05, 0.42],
    [-0.08, -0.06, -0.44],
  ];
  for (const [ex, ey, ez] of plumCoords) {
    const eMesh = new THREE.Mesh(new THREE.SphereGeometry(0.065, 12, 12), elecMat);
    eMesh.position.set(ex, ey, ez);
    thomsonGroup.add(eMesh);
  }

  const thomsonPedestal = new THREE.Mesh(
    new THREE.CylinderGeometry(1.92, 1.98, 0.12, 48),
    palette.darkAnodized,
  );
  thomsonPedestal.position.y = -0.98;
  thomsonGroup.add(thomsonPedestal);

  const thomsonDome = new THREE.Mesh(
    new THREE.CylinderGeometry(1.94, 1.94, 1.65, 48, 1, true),
    palette.borosilicateGlass,
  );
  thomsonDome.position.y = -0.12;
  thomsonGroup.add(thomsonDome);
  cutawayCovers.push(thomsonDome);

  tagPartGroup(thomsonGroup, "chamber-thomson");
  twinStageGroup.add(thomsonGroup);

  // 4. Chamber B: Rutherford Concentrated Nucleus + Classical Planetary Orbits
  const rutherfordGroup = new THREE.Group();
  rutherfordGroup.position.set(CHAMBER_X, 1.05, LANE_Z_RUTHERFORD);

  const nucleusMat = new THREE.MeshStandardMaterial({
    color: 0xff4d4f,
    emissive: 0xfef08a,
    emissiveIntensity: 0.95,
    roughness: 0.18,
  });
  const rutherfordNucleus = new THREE.Mesh(new THREE.SphereGeometry(0.11, 20, 20), nucleusMat);
  rutherfordGroup.add(rutherfordNucleus);

  const coulombGlow = new THREE.Mesh(
    new THREE.SphereGeometry(0.24, 18, 18),
    new THREE.MeshBasicMaterial({
      color: 0xfca5a5,
      transparent: true,
      opacity: 0.32,
      depthWrite: false,
    }),
  );
  rutherfordGroup.add(coulombGlow);

  // Classical planetary orbits around tiny nucleus
  const orbitRingMat = new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.42,
    side: THREE.DoubleSide,
  });
  const orbitElectrons: THREE.Mesh[] = [];
  for (const [rx, rz] of [
    [0.42, 0.35],
    [-0.48, -0.28],
  ]) {
    const orbitPivot = new THREE.Group();
    orbitPivot.rotation.set(rx, 0, rz);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.84, 0.014, 8, 56), orbitRingMat);
    ring.rotation.x = Math.PI / 2;
    orbitPivot.add(ring);
    const orbElec = new THREE.Mesh(new THREE.SphereGeometry(0.06, 12, 12), elecMat);
    orbElec.position.set(0.84, 0, 0);
    orbitPivot.add(orbElec);
    orbitElectrons.push(orbElec);
    rutherfordGroup.add(orbitPivot);
  }

  const rutherfordPedestal = new THREE.Mesh(
    new THREE.CylinderGeometry(1.92, 1.98, 0.12, 48),
    palette.darkAnodized,
  );
  rutherfordPedestal.position.y = -0.98;
  rutherfordGroup.add(rutherfordPedestal);

  const rutherfordDome = new THREE.Mesh(
    new THREE.CylinderGeometry(1.94, 1.94, 1.65, 48, 1, true),
    palette.borosilicateGlass,
  );
  rutherfordDome.position.y = -0.12;
  rutherfordGroup.add(rutherfordDome);
  cutawayCovers.push(rutherfordDome);

  tagPartGroup(rutherfordGroup, "chamber-rutherford");
  twinStageGroup.add(rutherfordGroup);

  // 5. Comparative ZnS Scintillation Rings around both chambers
  const znsGroup = new THREE.Group();
  const znsMat = new THREE.MeshStandardMaterial({
    color: 0x86efac,
    emissive: 0x15803d,
    emissiveIntensity: 0.45,
    transparent: true,
    opacity: 0.78,
    side: THREE.DoubleSide,
  });
  for (const zLane of [LANE_Z_THOMSON, LANE_Z_RUTHERFORD]) {
    const band = new THREE.Mesh(
      new THREE.CylinderGeometry(RING_RADIUS, RING_RADIUS, 0.48, 64, 1, true, -Math.PI * 0.42, Math.PI * 1.84),
      znsMat,
    );
    band.position.set(CHAMBER_X, 1.05, zLane);
    znsGroup.add(band);
  }
  tagPartGroup(znsGroup, "zns-twin-rings");
  twinStageGroup.add(znsGroup);

  // 6. InstancedMesh Twin Collimated Alpha Beams (> 300 continuous α particles across both chambers!)
  const alphaPool = createInstancedParticlePool(340, 0.048, 0x7dd3fc, 8);
  twinStageGroup.add(alphaPool.mesh);

  const colStraight = new THREE.Color(0x7dd3fc);
  const colThomson = new THREE.Color(0x38bdf8);
  const colWide = new THREE.Color(0xfbbf24);
  const colBack = new THREE.Color(0xfb7185);

  const rng = createSeededRng(20261911);
  const beamParticles: TwinBeamParticle[] = Array.from({ length: 340 }, (_, i) => ({
    active: true,
    lane: i < 170 ? "thomson" : "rutherford",
    progress: -2.55 + (i % 170) * (4.4 / 170),
    ray: sampleTwinChamberAlphaPair(() => rng.next()),
  }));

  // 7. Mode 3: 3D Hydrogen 1s Quantum Probability Cloud Stage
  const cloudStageGroup = new THREE.Group();
  cloudStageGroup.position.set(0, 1.45, 0);

  const protonCore = new THREE.Mesh(
    new THREE.SphereGeometry(0.095, 20, 20),
    nucleusMat,
  );
  cloudStageGroup.add(protonCore);

  // Reference Bohr shells (1 a0 and 2 a0) + equatorial z = 0 plane ring
  const shell1a0 = new THREE.Mesh(
    new THREE.SphereGeometry(1 * CLOUD_SCALE, 28, 20),
    new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      wireframe: true,
      transparent: true,
      opacity: 0.16,
    }),
  );
  cloudStageGroup.add(shell1a0);

  const eqRing1a0 = new THREE.Mesh(
    new THREE.TorusGeometry(1 * CLOUD_SCALE, 0.015, 8, 64),
    new THREE.MeshBasicMaterial({ color: 0x7dd3fc, transparent: true, opacity: 0.65 }),
  );
  eqRing1a0.rotation.x = Math.PI / 2;
  cloudStageGroup.add(eqRing1a0);

  const eqRing2a0 = new THREE.Mesh(
    new THREE.TorusGeometry(2 * CLOUD_SCALE, 0.012, 8, 64),
    new THREE.MeshBasicMaterial({ color: 0x475569, transparent: true, opacity: 0.55 }),
  );
  eqRing2a0.rotation.x = Math.PI / 2;
  cloudStageGroup.add(eqRing2a0);

  const cloudBase = new THREE.Mesh(
    new THREE.CylinderGeometry(2.35, 2.45, 0.14, 56),
    palette.darkAnodized,
  );
  cloudBase.position.y = -1.38;
  cloudStageGroup.add(cloudBase);

  const cloudPool = createInstancedParticlePool(MAX_ELECTRON_SAMPLES, 0.036, 0x38bdf8, 8);
  cloudStageGroup.add(cloudPool.mesh);

  const latestHalo = new THREE.Mesh(
    new THREE.TorusGeometry(0.11, 0.022, 10, 28),
    new THREE.MeshBasicMaterial({ color: 0xfde047 }),
  );
  latestHalo.visible = false;
  cloudStageGroup.add(latestHalo);

  tagPartGroup(cloudStageGroup, "quantum-cloud-chamber");
  root.add(cloudStageGroup);

  const colInner1s = new THREE.Color(0x38bdf8);
  const colOuter1s = new THREE.Color(0x93c5fd);
  let lastCloudCount = -1;
  let lastCloudFirstId = -1;

  // Highlight ring for selected part
  const selectIndicator = new THREE.Mesh(
    new THREE.TorusGeometry(1.98, 0.045, 10, 64),
    new THREE.MeshBasicMaterial({ color: 0x38bdf8 }),
  );
  selectIndicator.rotation.x = Math.PI / 2;
  selectIndicator.visible = false;
  root.add(selectIndicator);

  return {
    root,
    setCutaway(enabled) {
      for (const cov of cutawayCovers) {
        cov.visible = !enabled;
      }
    },
    setSelectedPart(partId) {
      if (!partId) {
        selectIndicator.visible = false;
        return;
      }
      selectIndicator.visible = true;
      if (partId === "chamber-thomson") {
        selectIndicator.position.set(CHAMBER_X, 0.16, LANE_Z_THOMSON);
      } else if (partId === "chamber-rutherford") {
        selectIndicator.position.set(CHAMBER_X, 0.16, LANE_Z_RUTHERFORD);
      } else if (partId === "twin-alpha-guns") {
        selectIndicator.position.set(-2.65, 0.16, 0);
      } else if (partId === "quantum-cloud-chamber") {
        selectIndicator.position.set(0, 0.16, 0);
      } else {
        selectIndicator.position.set(CHAMBER_X, 0.16, 0);
      }
    },
    onFrame(dt, elapsedSec) {
      const cfg = liveConfigRef.current;
      const isCloudMode = cfg.activeModel === "cloud" && !cfg.compareSideBySide;

      twinStageGroup.visible = !isCloudMode;
      cloudStageGroup.visible = isCloudMode;

      // Positive charge visibility toggle
      thomsonSphereMat.opacity = cfg.showPositiveCharge ? 0.38 : 0.08;
      thomsonSphereMat.emissiveIntensity = cfg.showPositiveCharge ? 0.34 : 0.04;
      coulombGlow.visible = cfg.showPositiveCharge;
      rutherfordNucleus.scale.setScalar(cfg.showPositiveCharge ? 1.15 : 0.72);
      protonCore.scale.setScalar(cfg.showPositiveCharge ? 1.1 : 0.7);

      if (!isCloudMode) {
        // Orbit classical electrons in Chamber B
        orbitElectrons.forEach((el, idx) => {
          const ang = elapsedSec * (idx === 0 ? 2.4 : -1.9) + idx * 1.7;
          el.position.set(Math.cos(ang) * 0.84, 0, Math.sin(ang) * 0.84);
        });

        // Step >300 continuous Twin Chamber α particles
        const speed = cfg.beamRunning ? 4.4 : 0;
        let outIdx = 0;
        for (const p of beamParticles) {
          if (speed > 0) {
            p.progress += speed * dt;
            if (p.progress > RING_RADIUS) {
              p.progress = -2.55;
              p.ray = sampleTwinChamberAlphaPair(() => rng.next());
            }
          }

          const laneZ = p.lane === "thomson" ? LANE_Z_THOMSON : LANE_Z_RUTHERFORD;
          const yOff = p.ray.yOffsetNorm * 0.24;
          const zOff = p.ray.zOffsetNorm * 0.24;

          let wx: number;
          let wy: number;
          let wz: number;
          let pCol = p.lane === "thomson" ? colThomson : colStraight;
          let pScale = 1.0;

          if (p.progress <= 0) {
            // Incoming collimated ray from alpha gun (-2.2) to target center (CHAMBER_X)
            wx = CHAMBER_X + p.progress;
            wy = 1.05 + yOff;
            wz = laneZ + zOff;
          } else if (p.lane === "thomson") {
            // Chamber A (Thomson): entire α beam deflects < 0.1°!
            const rad = (p.ray.thomsonSignedDeg * Math.PI) / 180;
            wx = CHAMBER_X + p.progress * Math.cos(rad);
            wy = 1.05 + yOff;
            wz = laneZ + zOff + p.progress * Math.sin(rad);
          } else {
            // Chamber B (Rutherford): straight (>99%), wide Coulomb curve, or >90° backscatter!
            const rad = (p.ray.rutherfordSignedDeg * Math.PI) / 180;
            // Smooth hyperbolic bend near periapsis (0 .. 0.35)
            const blend = Math.min(1, p.progress / 0.28);
            const effRad = rad * blend;
            wx = CHAMBER_X + p.progress * Math.cos(effRad);
            wy = 1.05 + yOff * (1 + 0.15 * p.progress);
            wz = laneZ + zOff * (1 - 0.5 * blend) + p.progress * Math.sin(effRad);

            if (p.ray.category === "backscatter") {
              pCol = colBack;
              pScale = 1.45;
            } else if (p.ray.category === "wide") {
              pCol = colWide;
              pScale = 1.25;
            }
          }

          // Dim inactive lane slightly if user singled out only Thomson or only Rutherford
          if (!cfg.compareSideBySide && cfg.activeModel !== p.lane) {
            pScale *= 0.65;
          }

          alphaPool.setParticle(outIdx, wx, wy, wz, pScale, pCol);
          outIdx += 1;
        }
        alphaPool.commit(outIdx);
      } else {
        // Mode 3: Sync 3D Hydrogen 1s Quantum Cloud InstancedMesh
        const pts = cfg.cloud3DPoints;
        const firstId = pts.length > 0 ? pts[pts.length - 1].id : 0;
        if (pts.length !== lastCloudCount || firstId !== lastCloudFirstId) {
          lastCloudCount = pts.length;
          lastCloudFirstId = firstId;
          for (let i = 0; i < pts.length; i++) {
            const pt = pts[i];
            cloudPool.setParticle(
              i,
              pt.xA0 * CLOUD_SCALE,
              pt.yA0 * CLOUD_SCALE,
              pt.zA0 * CLOUD_SCALE,
              pt.rA0 <= 1 ? 1.08 : 0.88,
              pt.rA0 <= 1 ? colInner1s : colOuter1s,
            );
          }
          cloudPool.hideFrom(pts.length);
          cloudPool.commit(pts.length);
        }

        if (cfg.highlightLatest && pts.length > 0) {
          const last = pts[pts.length - 1];
          latestHalo.visible = true;
          latestHalo.position.set(
            last.xA0 * CLOUD_SCALE,
            last.yA0 * CLOUD_SCALE,
            last.zA0 * CLOUD_SCALE,
          );
          latestHalo.rotation.y = elapsedSec * 2.5;
        } else {
          latestHalo.visible = false;
        }
      }
    },
  };
}
