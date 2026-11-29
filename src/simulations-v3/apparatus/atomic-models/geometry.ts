import * as THREE from "three";
import {
  createBoltedFlangeRing,
  createCoaxialCable,
  createCollimatorBarrel,
  createExplodedRigController,
  createGraduatedLinearRail,
  createGraduatedScaleArc,
  createHandwheelActuator,
  createInstancedParticlePool,
  createInstrumentChassis,
  createLabMaterialPalette,
  createOpticalBench,
  createViewPortWindow,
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
import { ATOMIC_MODELS_COMPONENTS } from "./parts";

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

  // 1. Heavy Optical Stone/Metal Bench & Dual NIM Pulse Counter Unit
  const benchGroup = new THREE.Group();
  benchGroup.add(createOpticalBench(9.4, 6.0, 0));

  for (const zRail of [LANE_Z_THOMSON, LANE_Z_RUTHERFORD]) {
    const rail = createGraduatedLinearRail(5.8, 0.5, 0.1);
    rail.position.set(-0.65, 0.01, zRail);
    benchGroup.add(rail);
  }

  const chassis = createInstrumentChassis(1.6, 1.1, 1.08, 0x062c1e);
  chassis.position.set(3.5, 0, 0);
  chassis.rotation.y = -Math.PI / 2;
  benchGroup.add(chassis);

  // Coaxial BNC cables from both chambers' detectors to pulse counters
  benchGroup.add(
    createCoaxialCable(
      [
        [CHAMBER_X + RING_RADIUS, 0.92, LANE_Z_THOMSON],
        [2.68, 0.28, -1.05],
        [2.96, 0.52, -0.36],
      ],
      0.028,
      0x0f172a,
    ),
  );
  benchGroup.add(
    createCoaxialCable(
      [
        [CHAMBER_X + RING_RADIUS, 0.92, LANE_Z_RUTHERFORD],
        [2.68, 0.28, 1.05],
        [2.96, 0.52, 0.36],
      ],
      0.028,
      0x1e3a8a,
    ),
  );
  tagPartGroup(benchGroup, "readout-bench");
  root.add(benchGroup);

  // Twin Scattering Stage container (visible in Thomson / Rutherford / Twin compare modes)
  const twinStageGroup = new THREE.Group();
  root.add(twinStageGroup);

  // 2. Twin Precision Collimated Alpha Barrels (-X shooting toward +X)
  const gunsGroup = new THREE.Group();
  const gunHandwheels = [
    createHandwheelActuator(0.18, 4),
    createHandwheelActuator(0.18, 4),
  ];
  [LANE_Z_THOMSON, LANE_Z_RUTHERFORD].forEach((zLane, idx) => {
    const barrel = createCollimatorBarrel(1.22, 0.34, 0.065);
    barrel.position.set(-2.68, 1.05, zLane);
    gunsGroup.add(barrel);

    const stand = new THREE.Mesh(
      new THREE.CylinderGeometry(0.14, 0.22, 0.74, 18),
      palette.darkAnodized,
    );
    stand.position.set(-2.68, 0.38, zLane);
    gunsGroup.add(stand);

    const flange = createBoltedFlangeRing(0.35, 0.14, 0.08, 10);
    flange.rotation.y = Math.PI / 2;
    flange.position.set(-1.86, 1.05, zLane);
    gunsGroup.add(flange);

    const hw = gunHandwheels[idx];
    hw.group.position.set(-2.68, 1.05, zLane + (idx === 0 ? -0.44 : 0.44));
    if (idx === 0) hw.group.rotation.y = Math.PI;
    hw.setNormalized(0.35);
    gunsGroup.add(hw.group);
  });
  tagPartGroup(gunsGroup, "twin-alpha-guns");
  twinStageGroup.add(gunsGroup);

  // Outer vacuum dome covers & top viewport lids (hidden when cutaway = true)
  const cutawayCovers: THREE.Object3D[] = [];

  // Helper to build precision vacuum chamber housing with bolted ConFlat ring & top quartz viewport
  function buildVacuumChamberShell(frameHex: number): {
    pedestal: THREE.Group;
    domeAssembly: THREE.Group;
  } {
    const pedestal = new THREE.Group();
    const basePlate = new THREE.Mesh(
      new THREE.CylinderGeometry(1.98, 2.04, 0.14, 52),
      palette.darkAnodized,
    );
    basePlate.position.y = -0.98;
    pedestal.add(basePlate);

    const bottomFlange = createBoltedFlangeRing(2.04, 1.88, 0.08, 18);
    bottomFlange.rotation.x = Math.PI / 2;
    bottomFlange.position.y = -0.9;
    pedestal.add(bottomFlange);

    // Side quartz observation port facing front/outer side
    const sidePort = createViewPortWindow(0.36, 0.07, 8, frameHex);
    sidePort.position.set(0, -0.08, frameHex === 0xd4a44c ? 1.96 : -1.96);
    if (frameHex !== 0xd4a44c) sidePort.rotation.y = Math.PI;

    const domeAssembly = new THREE.Group();
    const cylWall = new THREE.Mesh(
      new THREE.CylinderGeometry(1.94, 1.94, 1.66, 52, 1, true),
      palette.borosilicateGlass,
    );
    cylWall.position.y = -0.08;
    domeAssembly.add(cylWall);
    domeAssembly.add(sidePort);

    const topFlange = createBoltedFlangeRing(2.02, 1.84, 0.08, 18);
    topFlange.rotation.x = Math.PI / 2;
    topFlange.position.y = 0.76;
    domeAssembly.add(topFlange);

    const topViewport = createViewPortWindow(0.92, 0.08, 12, frameHex);
    topViewport.rotation.x = Math.PI / 2;
    topViewport.position.y = 0.82;
    domeAssembly.add(topViewport);

    return { pedestal, domeAssembly };
  }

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

  // Target mount post for Chamber A
  const thomsonPost = new THREE.Mesh(
    new THREE.CylinderGeometry(0.05, 0.07, 0.85, 14),
    palette.brass,
  );
  thomsonPost.position.y = -0.56;
  thomsonGroup.add(thomsonPost);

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

  const thomsonShell = buildVacuumChamberShell(0x94a3b8);
  thomsonGroup.add(thomsonShell.pedestal);
  thomsonGroup.add(thomsonShell.domeAssembly);
  cutawayCovers.push(thomsonShell.domeAssembly);

  tagPartGroup(thomsonGroup, "chamber-thomson");
  twinStageGroup.add(thomsonGroup);

  // 4. Chamber B: Rutherford Concentrated Nucleus + Gold Foil Frame + Planetary Orbits
  const rutherfordGroup = new THREE.Group();
  rutherfordGroup.position.set(CHAMBER_X, 1.05, LANE_Z_RUTHERFORD);

  // Thin translucent gold foil frame holding the nuclear target
  const foilFrame = new THREE.Mesh(
    new THREE.BoxGeometry(0.03, 0.68, 0.68),
    new THREE.MeshPhysicalMaterial({
      color: 0xfacc15,
      emissive: 0x854d0e,
      emissiveIntensity: 0.22,
      transparent: true,
      opacity: 0.24,
      roughness: 0.2,
      metalness: 0.6,
      depthWrite: false,
    }),
  );
  rutherfordGroup.add(foilFrame);

  const rutherfordPost = new THREE.Mesh(
    new THREE.CylinderGeometry(0.05, 0.07, 0.85, 14),
    palette.brass,
  );
  rutherfordPost.position.y = -0.56;
  rutherfordGroup.add(rutherfordPost);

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

  const rutherfordShell = buildVacuumChamberShell(0xd4a44c);
  rutherfordGroup.add(rutherfordShell.pedestal);
  rutherfordGroup.add(rutherfordShell.domeAssembly);
  cutawayCovers.push(rutherfordShell.domeAssembly);

  tagPartGroup(rutherfordGroup, "chamber-rutherford");
  twinStageGroup.add(rutherfordGroup);

  // 5. Comparative Surround ZnS Scintillation Rings + Brass Graduated Protractor Arcs
  const znsGroup = new THREE.Group();
  const znsMat = new THREE.MeshStandardMaterial({
    color: 0x86efac,
    emissive: 0x15803d,
    emissiveIntensity: 0.48,
    transparent: true,
    opacity: 0.8,
    side: THREE.DoubleSide,
  });
  for (const zLane of [LANE_Z_THOMSON, LANE_Z_RUTHERFORD]) {
    const band = new THREE.Mesh(
      new THREE.CylinderGeometry(
        RING_RADIUS,
        RING_RADIUS,
        0.48,
        64,
        1,
        true,
        -Math.PI * 0.42,
        Math.PI * 1.84,
      ),
      znsMat,
    );
    band.position.set(CHAMBER_X, 1.05, zLane);
    znsGroup.add(band);

    const scaleArc = createGraduatedScaleArc(RING_RADIUS - 0.08, -155, 155, 30, 5);
    scaleArc.rotation.x = -Math.PI / 2;
    scaleArc.position.set(CHAMBER_X, 0.2, zLane);
    znsGroup.add(scaleArc);
  }
  tagPartGroup(znsGroup, "zns-twin-rings");
  twinStageGroup.add(znsGroup);

  // 6. InstancedMesh Twin Collimated Alpha Beams (340 continuous α particles across both chambers)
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

  // 7. Mode 3: 3D Hydrogen 1s Quantum Probability Cloud Chamber
  const cloudStageGroup = new THREE.Group();
  cloudStageGroup.position.set(0, 1.45, 0);

  const protonCore = new THREE.Mesh(new THREE.SphereGeometry(0.095, 20, 20), nucleusMat);
  cloudStageGroup.add(protonCore);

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

  const cloudTopViewport = createViewPortWindow(1.15, 0.08, 12, 0x38bdf8);
  cloudTopViewport.rotation.x = Math.PI / 2;
  cloudTopViewport.position.y = 1.42;
  cloudStageGroup.add(cloudTopViewport);
  cutawayCovers.push(cloudTopViewport);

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

  // 8. Exploded View Rig Controller with 3D Dashed Guide Lines
  const explodedRig = createExplodedRigController(
    root,
    {
      "twin-alpha-guns": gunsGroup,
      "chamber-thomson": thomsonGroup,
      "chamber-rutherford": rutherfordGroup,
      "zns-twin-rings": znsGroup,
      "quantum-cloud-chamber": cloudStageGroup,
      "readout-bench": benchGroup,
    },
    ATOMIC_MODELS_COMPONENTS,
  );

  const colInner1s = new THREE.Color(0x38bdf8);
  const colOuter1s = new THREE.Color(0x93c5fd);
  let lastCloudCount = -1;
  let lastCloudFirstId = -1;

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
    setExploded(amount) {
      explodedRig.setExploded(amount);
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
        selectIndicator.position.set(-2.68, 0.16, 0);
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

      thomsonSphereMat.opacity = cfg.showPositiveCharge ? 0.38 : 0.08;
      thomsonSphereMat.emissiveIntensity = cfg.showPositiveCharge ? 0.34 : 0.04;
      coulombGlow.visible = cfg.showPositiveCharge;
      rutherfordNucleus.scale.setScalar(cfg.showPositiveCharge ? 1.15 : 0.72);
      protonCore.scale.setScalar(cfg.showPositiveCharge ? 1.1 : 0.7);

      if (!isCloudMode) {
        orbitElectrons.forEach((el, idx) => {
          const ang = elapsedSec * (idx === 0 ? 2.4 : -1.9) + idx * 1.7;
          el.position.set(Math.cos(ang) * 0.84, 0, Math.sin(ang) * 0.84);
        });

        const speed = cfg.beamRunning ? 4.4 : 0;
        const expAmt = explodedRig.getAmount();
        let outIdx = 0;

        for (const p of beamParticles) {
          if (speed > 0) {
            p.progress += speed * dt;
            if (p.progress > RING_RADIUS) {
              p.progress = -2.55;
              p.ray = sampleTwinChamberAlphaPair(() => rng.next());
            }
          }

          const laneZ =
            p.lane === "thomson"
              ? LANE_Z_THOMSON - 0.85 * expAmt
              : LANE_Z_RUTHERFORD + 0.85 * expAmt;
          const chamberY = 1.05 + 1.35 * expAmt;
          const yOff = p.ray.yOffsetNorm * 0.24;
          const zOff = p.ray.zOffsetNorm * 0.24;

          let wx: number;
          let wy: number;
          let wz: number;
          let pCol = p.lane === "thomson" ? colThomson : colStraight;
          let pScale = 1.0;

          if (p.progress <= 0) {
            wx = CHAMBER_X + p.progress;
            wy = chamberY + yOff;
            wz = laneZ + zOff;
          } else if (p.lane === "thomson") {
            const rad = (p.ray.thomsonSignedDeg * Math.PI) / 180;
            wx = CHAMBER_X + p.progress * Math.cos(rad);
            wy = chamberY + yOff;
            wz = laneZ + zOff + p.progress * Math.sin(rad);
          } else {
            const rad = (p.ray.rutherfordSignedDeg * Math.PI) / 180;
            const blend = Math.min(1, p.progress / 0.28);
            const effRad = rad * blend;
            wx = CHAMBER_X + p.progress * Math.cos(effRad);
            wy = chamberY + yOff * (1 + 0.15 * p.progress);
            wz = laneZ + zOff * (1 - 0.5 * blend) + p.progress * Math.sin(effRad);

            if (p.ray.category === "backscatter") {
              pCol = colBack;
              pScale = 1.45;
            } else if (p.ray.category === "wide") {
              pCol = colWide;
              pScale = 1.25;
            }
          }

          if (!cfg.compareSideBySide && cfg.activeModel !== p.lane) {
            pScale *= 0.65;
          }

          alphaPool.setParticle(outIdx, wx, wy, wz, pScale, pCol);
          outIdx += 1;
        }
        alphaPool.commit(outIdx);
      } else {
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
