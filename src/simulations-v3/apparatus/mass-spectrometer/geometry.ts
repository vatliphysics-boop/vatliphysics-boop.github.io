import * as THREE from "three";
import {
  createBoltedFlangeRing,
  createCoaxialCable,
  createExplodedRigController,
  createGraduatedLinearRail,
  createHandwheelActuator,
  createInstancedParticlePool,
  createInstrumentChassis,
  createLabMaterialPalette,
  createOpticalBench,
  createViewPortWindow,
  disposeObject3DDeep,
  tagPartGroup,
} from "../../core/hardware-primitives";
import { createSeededRng } from "../../core/types";
import type { BuiltV3Scene } from "../../core/webgl-stage";
import type { MassSpectrometerSimulationResult } from "../../physics/mass-spectrometer-engine";
import { MASS_SPECTROMETER_COMPONENTS } from "./parts";

export interface MassSpecLiveSceneConfig {
  simResult: MassSpectrometerSimulationResult;
  beamRunning: boolean;
  highlightedA: number | null;
}

interface IonParticle {
  progress: number; // [0 .. 1] along trajectory
  speedRelOffset: number; // |offset| <= 0.045 passes slit S2
  peakIdx: number;
  yJitter: number;
}

const SLIT_S2_X = -0.55;
const BEAM_Z = -1.25;
const BEAM_Y = 1.02;

/** Convert physical magnetic radius R (m) into 3D chamber radius units [0.32 .. 1.68] */
export function radiusMetersToWorldUnits(radiusM: number): number {
  return Math.max(0.32, Math.min(1.68, radiusM * 6.5));
}

const ISOTOPE_PALETTE_HEX = [0x38bdf8, 0x4ade80, 0xfbbf24, 0xfb7185] as const;

export function buildMassSpectrometerScene(
  liveConfigRef: { current: MassSpecLiveSceneConfig },
): BuiltV3Scene {
  const root = new THREE.Group();
  const palette = createLabMaterialPalette();
  const cutawayParts: THREE.Object3D[] = [];

  // 1. Optical Breadboard Bench & Readout Electronics Rack ("readout-rack" / MCA)
  const rackGroup = new THREE.Group();
  rackGroup.add(createOpticalBench(9.6, 5.8, 0));

  const analyzerChassis = createInstrumentChassis(1.7, 1.18, 1.12, 0x062e22);
  analyzerChassis.position.set(-3.15, 0, 1.35);
  analyzerChassis.rotation.y = Math.PI * 0.18;
  rackGroup.add(analyzerChassis);

  // Coaxial BNC cables from Faraday collector array & Hall probe to spectrum recorder
  rackGroup.add(
    createCoaxialCable(
      [
        [SLIT_S2_X - 0.24, 0.92, 0.68],
        [-1.68, 0.26, 1.18],
        [-2.42, 0.54, 1.26],
      ],
      0.028,
      0x0f172a,
    ),
  );
  rackGroup.add(
    createCoaxialCable(
      [
        [1.18, 0.54, 0.48],
        [-0.42, 0.18, 1.88],
        [-2.56, 0.38, 1.56],
      ],
      0.026,
      0x1e3a8a,
    ),
  );
  tagPartGroup(rackGroup, "readout-rack");
  root.add(rackGroup);

  // 2. Stage 1: Ionization Discharge Chamber, Gas Inlet Tube, Needle Valve Handwheel & Slit S1
  const sourceGroup = new THREE.Group();
  const sourceCylGeo = new THREE.CylinderGeometry(0.42, 0.42, 1.08, 32);
  sourceCylGeo.rotateZ(Math.PI / 2);
  const sourceChamber = new THREE.Mesh(sourceCylGeo, palette.stainlessSteel);
  sourceChamber.position.set(-3.45, BEAM_Y, BEAM_Z);
  sourceGroup.add(sourceChamber);

  // Glowing discharge plasma viewport on side of ion source
  const plasmaGlow = new THREE.Mesh(
    new THREE.SphereGeometry(0.24, 20, 20),
    new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.88 }),
  );
  plasmaGlow.position.set(-3.45, BEAM_Y + 0.25, BEAM_Z);
  sourceGroup.add(plasmaGlow);

  const sourceViewport = createViewPortWindow(0.22, 0.05, 8, 0xd4a44c);
  sourceViewport.position.set(-3.45, BEAM_Y, BEAM_Z + 0.43);
  sourceGroup.add(sourceViewport);

  // Sample gas inlet stainless steel feed tube + needle valve handwheel actuator
  const gasTubeCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-4.22, 0.22, BEAM_Z - 0.35),
    new THREE.Vector3(-4.22, BEAM_Y, BEAM_Z - 0.12),
    new THREE.Vector3(-3.98, BEAM_Y, BEAM_Z),
  ]);
  const gasTube = new THREE.Mesh(
    new THREE.TubeGeometry(gasTubeCurve, 24, 0.042, 10, false),
    palette.stainlessSteel,
  );
  sourceGroup.add(gasTube);

  const sourceHandwheel = createHandwheelActuator(0.21, 4);
  sourceHandwheel.group.position.set(-4.15, BEAM_Y + 0.22, BEAM_Z + 0.16);
  sourceGroup.add(sourceHandwheel.group);

  const sourcePost = new THREE.Mesh(
    new THREE.CylinderGeometry(0.14, 0.22, 0.65, 18),
    palette.darkAnodized,
  );
  sourcePost.position.set(-3.45, 0.32, BEAM_Z);
  sourceGroup.add(sourcePost);

  const flangeS1 = createBoltedFlangeRing(0.46, 0.16, 0.09, 10);
  flangeS1.rotation.y = Math.PI / 2;
  flangeS1.position.set(-2.88, BEAM_Y, BEAM_Z);
  sourceGroup.add(flangeS1);

  // High-voltage ceramic insulators for U_acc
  for (const zOff of [-0.24, 0.24]) {
    const hvIns = new THREE.Mesh(
      new THREE.CylinderGeometry(0.055, 0.075, 0.28, 14),
      palette.amberInsulator,
    );
    hvIns.position.set(-3.68, BEAM_Y + 0.5, BEAM_Z + zOff);
    sourceGroup.add(hvIns);
  }
  tagPartGroup(sourceGroup, "ion-source");
  root.add(sourceGroup);

  // 3. Stage 2: Wien Velocity Selector (HV Parallel Plates + Red/Black HV Feedthroughs + B0 Poles)
  const wienGroup = new THREE.Group();
  const wienHousingBottom = new THREE.Mesh(
    new THREE.BoxGeometry(2.05, 0.12, 0.98),
    palette.darkAnodized,
  );
  wienHousingBottom.position.set(-1.78, BEAM_Y - 0.42, BEAM_Z);
  wienGroup.add(wienHousingBottom);

  // Parallel capacitor plates (+E at z - 0.28, -E at z + 0.28)
  const platePos = new THREE.Mesh(
    new THREE.BoxGeometry(1.76, 0.46, 0.055),
    new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.26, metalness: 0.84 }),
  );
  platePos.position.set(-1.78, BEAM_Y, BEAM_Z - 0.28);
  wienGroup.add(platePos);

  const plateNeg = new THREE.Mesh(
    new THREE.BoxGeometry(1.76, 0.46, 0.055),
    new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.26, metalness: 0.84 }),
  );
  plateNeg.position.set(-1.78, BEAM_Y, BEAM_Z + 0.28);
  wienGroup.add(plateNeg);

  // Red (+HV) and Black (-HV) high-voltage feedthrough posts on ceramic bushings
  const redPostMat = new THREE.MeshStandardMaterial({
    color: 0xef4444,
    roughness: 0.32,
    metalness: 0.35,
  });
  const blackPostMat = new THREE.MeshStandardMaterial({
    color: 0x111827,
    roughness: 0.38,
    metalness: 0.45,
  });
  const ceramicMat = new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    roughness: 0.3,
    metalness: 0.05,
  });

  for (const [zSide, termMat] of [
    [-0.34, redPostMat],
    [0.34, blackPostMat],
  ] as const) {
    const bushing = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.068, 0.22, 14), ceramicMat);
    bushing.position.set(-2.15, BEAM_Y + 0.46, BEAM_Z + zSide);
    wienGroup.add(bushing);

    const terminal = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.048, 0.18, 14), termMat);
    terminal.position.set(-2.15, BEAM_Y + 0.64, BEAM_Z + zSide);
    wienGroup.add(terminal);
  }

  // Wien fine-adjustment handwheel actuator
  const wienHandwheel = createHandwheelActuator(0.17, 4);
  wienHandwheel.group.position.set(-1.35, BEAM_Y - 0.12, BEAM_Z - 0.56);
  wienHandwheel.group.rotation.y = Math.PI;
  wienGroup.add(wienHandwheel.group);

  // Crossed B0 magnet poles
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

  // 4. Stage 3: Collimator Velocity-Selecting Slit S2 at x = SLIT_S2_X (-0.55)
  const slitS2Group = new THREE.Group();
  for (const zJaw of [BEAM_Z - 0.26, BEAM_Z + 0.26]) {
    const jaw = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.64, 0.35), palette.brass);
    jaw.position.set(SLIT_S2_X, BEAM_Y, zJaw);
    slitS2Group.add(jaw);
  }
  const flangeS2 = createBoltedFlangeRing(0.5, 0.2, 0.09, 12);
  flangeS2.rotation.y = Math.PI / 2;
  flangeS2.position.set(SLIT_S2_X - 0.12, BEAM_Y, BEAM_Z);
  slitS2Group.add(flangeS2);
  tagPartGroup(slitS2Group, "collimator-slit-s2");
  root.add(slitS2Group);

  // 5. Stage 4: Curved Stainless-Steel D-Sector Vacuum Analyzer + C-Frame Electromagnet Coils (B)
  const magnetGroup = new THREE.Group();
  const sectorCenterX = SLIT_S2_X;
  const sectorCenterZ = 0.45;

  // Thick copper-wound lower coil & iron C-yoke base arm
  const lowerCoil = new THREE.Mesh(
    new THREE.CylinderGeometry(2.26, 2.26, 0.32, 60),
    palette.copperCoil,
  );
  lowerCoil.position.set(sectorCenterX + 1.08, 0.42, sectorCenterZ);
  magnetGroup.add(lowerCoil);

  const lowerYokeArm = new THREE.Mesh(
    new THREE.BoxGeometry(2.6, 0.22, 2.2),
    palette.leadShield,
  );
  lowerYokeArm.position.set(sectorCenterX + 2.15, 0.2, sectorCenterZ);
  magnetGroup.add(lowerYokeArm);

  // Curved D-shaped stainless steel vacuum sector chamber wall & baseplate
  const dSectorShape = new THREE.Shape();
  dSectorShape.moveTo(0, -1.95);
  dSectorShape.absarc(0, 0, 1.95, -Math.PI / 2, Math.PI / 2, false);
  dSectorShape.lineTo(0, 1.95);
  dSectorShape.closePath();

  const dSectorBaseGeo = new THREE.ExtrudeGeometry(dSectorShape, {
    depth: 0.14,
    bevelEnabled: true,
    bevelSegments: 2,
    steps: 1,
    bevelSize: 0.015,
    bevelThickness: 0.015,
    curveSegments: 48,
  });
  dSectorBaseGeo.rotateX(Math.PI / 2);
  const sectorFloor = new THREE.Mesh(dSectorBaseGeo, palette.darkAnodized);
  sectorFloor.position.set(sectorCenterX, BEAM_Y - 0.26, sectorCenterZ);
  magnetGroup.add(sectorFloor);

  // Curved stainless steel outer rim wall of the vacuum analyzer sector
  const curvedRimWall = new THREE.Mesh(
    new THREE.CylinderGeometry(1.96, 1.96, 0.56, 52, 1, true, 0, Math.PI),
    palette.stainlessSteel,
  );
  curvedRimWall.position.set(sectorCenterX, BEAM_Y + 0.02, sectorCenterZ);
  magnetGroup.add(curvedRimWall);

  // Heavy Iron C-frame Electromagnet Spine (+X) + Current Regulation Handwheel
  const yokeSpine = new THREE.Mesh(
    new THREE.BoxGeometry(0.56, 1.72, 2.25),
    palette.leadShield,
  );
  yokeSpine.position.set(sectorCenterX + 3.25, BEAM_Y + 0.04, sectorCenterZ);
  magnetGroup.add(yokeSpine);

  const magnetHandwheel = createHandwheelActuator(0.25, 5);
  magnetHandwheel.group.position.set(sectorCenterX + 3.58, BEAM_Y + 0.12, sectorCenterZ + 0.65);
  magnetHandwheel.group.rotation.y = Math.PI / 2;
  magnetGroup.add(magnetHandwheel.group);

  // Upper copper coil ring (hollow ring) + Bolted Quartz Viewport Window looking down onto isotope arcs!
  const upperMagnetAssembly = new THREE.Group();
  const upperCoilRing = new THREE.Mesh(
    new THREE.TorusGeometry(1.62, 0.34, 18, 56),
    palette.copperCoil,
  );
  upperCoilRing.rotation.x = Math.PI / 2;
  upperCoilRing.position.set(sectorCenterX + 1.08, BEAM_Y + 0.58, sectorCenterZ);
  upperMagnetAssembly.add(upperCoilRing);

  const upperYokeArm = new THREE.Mesh(
    new THREE.BoxGeometry(1.9, 0.22, 1.85),
    palette.leadShield,
  );
  upperYokeArm.position.set(sectorCenterX + 2.55, BEAM_Y + 0.78, sectorCenterZ);
  upperMagnetAssembly.add(upperYokeArm);

  // Large bolted quartz observation window looking straight down onto the separated isotope arcs
  const topQuartzViewport = createViewPortWindow(1.02, 0.09, 14, 0xd4a44c);
  topQuartzViewport.rotation.x = Math.PI / 2;
  topQuartzViewport.position.set(sectorCenterX + 0.98, BEAM_Y + 0.36, sectorCenterZ);
  upperMagnetAssembly.add(topQuartzViewport);

  magnetGroup.add(upperMagnetAssembly);
  cutawayParts.push(upperMagnetAssembly);

  tagPartGroup(magnetGroup, "analyzing-magnet");
  root.add(magnetGroup);

  // 6. Linear Faraday Cup Collector Array & Photographic Scale Bar ("faraday-detector")
  const faradayGroup = new THREE.Group();
  const railBar = new THREE.Mesh(
    new THREE.BoxGeometry(0.24, 0.54, 2.98),
    palette.stainlessSteel,
  );
  railBar.position.set(SLIT_S2_X - 0.16, BEAM_Y, 0.82);
  faradayGroup.add(railBar);

  const mmScaleRail = createGraduatedLinearRail(2.9, 0.4, 0.08);
  mmScaleRail.rotation.y = Math.PI / 2;
  mmScaleRail.position.set(SLIT_S2_X - 0.16, BEAM_Y + 0.27, 0.82);
  faradayGroup.add(mmScaleRail);

  for (let i = 0; i < 12; i++) {
    const cup = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.24, 0.16), palette.brass);
    cup.position.set(SLIT_S2_X - 0.04, BEAM_Y, -0.45 + i * 0.23);
    faradayGroup.add(cup);
  }

  const impactMarkersGroup = new THREE.Group();
  faradayGroup.add(impactMarkersGroup);
  tagPartGroup(faradayGroup, "faraday-detector");
  root.add(faradayGroup);

  // Analytic semicircular reference curves group
  const guideArcsGroup = new THREE.Group();
  root.add(guideArcsGroup);

  // 7. InstancedMesh Ion Beam (320 continuous ions in flight separating into 3-4 isotope arcs)
  const ionPool = createInstancedParticlePool(320, 0.045, 0x38bdf8, 8);
  root.add(ionPool.mesh);

  // 8. Exploded View Rig Controller separating all stages with 3D dashed guide lines
  const explodedRig = createExplodedRigController(
    root,
    {
      "ion-source": sourceGroup,
      "wien-filter": wienGroup,
      "collimator-slit-s2": slitS2Group,
      "analyzing-magnet": magnetGroup,
      "faraday-detector": faradayGroup,
      "readout-rack": rackGroup,
    },
    MASS_SPECTROMETER_COMPONENTS,
  );

  const rng = createSeededRng(20260821);
  const ions: IonParticle[] = Array.from({ length: 320 }, (_, i) => ({
    progress: (i / 320) % 1,
    speedRelOffset: i % 4 === 0 ? (i % 8 === 0 ? 0.16 : -0.16) : rng.range(-0.025, 0.025),
    peakIdx: i % 4,
    yJitter: rng.range(-0.055, 0.055),
  }));

  const colorOffSpeed = new THREE.Color(0x94a3b8);
  const peakColors = ISOTOPE_PALETTE_HEX.map((hex) => new THREE.Color(hex));

  let lastArcSignature = "";

  function pickWeightedPeakIndex(res: MassSpectrometerSimulationResult): number {
    const peaks = res.peaks;
    if (peaks.length <= 1) return 0;
    const weights = peaks.map((pk) => Math.max(10, pk.expectedIntensityPct));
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
      const steps = 48;
      for (let s = 0; s <= steps; s++) {
        const theta = (Math.PI * s) / steps;
        const x = SLIT_S2_X + rWorld * Math.sin(theta);
        const z = BEAM_Z + rWorld * (1 - Math.cos(theta));
        pts.push(new THREE.Vector3(x, BEAM_Y, z));
      }

      const line = new THREE.Line(
        new THREE.BufferGeometry().setFromPoints(pts),
        new THREE.LineBasicMaterial({
          color: colHex,
          transparent: true,
          opacity: isHi ? 0.85 : 0.28,
        }),
      );
      guideArcsGroup.add(line);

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
    setExploded(amount) {
      explodedRig.setExploded(amount);
    },
    setSelectedPart(partId) {
      if (!partId) {
        selectRing.visible = false;
        return;
      }
      selectRing.visible = true;
      const posMap: Record<string, [number, number, number]> = {
        "ion-source": [-3.45, 0.18, BEAM_Z],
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

      // Smoothly rotate mechanical handwheels in response to U_acc, E, and B
      sourceHandwheel.setNormalized((simResult.acceleratingVoltageKV - 1.0) / 4.0);
      wienHandwheel.setNormalized((simResult.electricFieldKVPerM - 10) / 110);
      magnetHandwheel.setNormalized((simResult.analyzingMagneticT - 0.05) / 1.15);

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
          const tLocal = (ion.progress * 2.1) % 1;
          wx = -3.35 + tLocal * (SLIT_S2_X - -3.35);
          const inWien = Math.max(0, (wx - -2.75) / 2.2);
          wz = BEAM_Z + Math.sign(ion.speedRelOffset) * inWien * inWien * 0.23;
          col = colorOffSpeed;
          scale = 0.78;
        } else if (ion.progress < 0.36) {
          const u = ion.progress / 0.36;
          wx = -3.35 + u * (SLIT_S2_X - -3.35);
          wz = BEAM_Z;
        } else {
          const uArc = (ion.progress - 0.36) / 0.64;
          const theta = uArc * Math.PI;
          const rWorld = radiusMetersToWorldUnits(pk.radiusM);
          wx = SLIT_S2_X + rWorld * Math.sin(theta);
          wz = BEAM_Z + rWorld * (1 - Math.cos(theta));
          wy = BEAM_Y + ion.yJitter * (1 - 0.5 * uArc);
          scale = highlightedA !== null && pk.isotope.a !== highlightedA ? 0.65 : 1.16;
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
