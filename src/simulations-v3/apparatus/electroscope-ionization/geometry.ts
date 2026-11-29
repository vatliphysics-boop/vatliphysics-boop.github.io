import * as THREE from "three";
import {
  createInstancedParticlePool,
  createLabMaterialPalette,
  createLeadCollimatorPig,
  createOpticalBench,
  tagPartGroup,
} from "../../core/hardware-primitives";
import {
  ABSORBER_SLOT_X_3D,
  distanceCmToSourceNozzleX,
  KNOB_POS_3D,
  type ElectroscopeStateData,
} from "../../physics/electroscope-engine";

export interface ElectroscopeRigHandle {
  readonly root: THREE.Group;
  updateFromState(data: ElectroscopeStateData, elapsedSec: number): void;
  setCutaway(enabled: boolean): void;
  setSelectedPart(partId: string | null): void;
}

export function buildElectroscopeSceneRig(): ElectroscopeRigHandle {
  const root = new THREE.Group();
  const palette = createLabMaterialPalette();

  // Optical bench
  const bench = createOpticalBench(7.4, 3.9, 0);
  root.add(bench);

  // 1. Grounded cylindrical metal case + front/rear glass windows (centered at x = KNOB_POS_3D.x, y = 1.12)
  const caseCenterX = KNOB_POS_3D.x;
  const caseCenterY = 1.12;
  const drumRadius = 0.72;
  const drumDepth = 0.52;

  const caseGroup = new THREE.Group();
  const basePedestal = new THREE.Mesh(
    new THREE.BoxGeometry(1.32, 0.2, 0.86),
    palette.darkAnodized,
  );
  basePedestal.position.set(caseCenterX, 0.1, 0);
  caseGroup.add(basePedestal);

  const saddlePost = new THREE.Mesh(
    new THREE.BoxGeometry(0.46, 0.28, 0.48),
    palette.stainlessSteel,
  );
  saddlePost.position.set(caseCenterX, 0.32, 0);
  caseGroup.add(saddlePost);

  // Full cylindrical shell + half cutaway shell
  const fullShellGeo = new THREE.CylinderGeometry(
    drumRadius,
    drumRadius,
    drumDepth,
    40,
    1,
    true,
  );
  fullShellGeo.rotateX(Math.PI / 2);
  const fullShellMesh = new THREE.Mesh(fullShellGeo, palette.darkAnodized);
  fullShellMesh.position.set(caseCenterX, caseCenterY, 0);
  caseGroup.add(fullShellMesh);

  const cutawayShellGeo = new THREE.CylinderGeometry(
    drumRadius,
    drumRadius,
    drumDepth * 0.52,
    40,
    1,
    true,
  );
  cutawayShellGeo.rotateX(Math.PI / 2);
  const cutawayShellMesh = new THREE.Mesh(cutawayShellGeo, palette.darkAnodized);
  cutawayShellMesh.position.set(caseCenterX, caseCenterY, -drumDepth * 0.24);
  cutawayShellMesh.visible = false;
  caseGroup.add(cutawayShellMesh);

  // Front and rear round borosilicate glass windows + brass bezels
  const bezelGeo = new THREE.TorusGeometry(drumRadius, 0.032, 14, 42);
  const frontBezel = new THREE.Mesh(bezelGeo, palette.stainlessSteel);
  frontBezel.position.set(caseCenterX, caseCenterY, drumDepth / 2);
  caseGroup.add(frontBezel);

  const rearBezel = new THREE.Mesh(bezelGeo, palette.stainlessSteel);
  rearBezel.position.set(caseCenterX, caseCenterY, -drumDepth / 2);
  caseGroup.add(rearBezel);

  const glassGeo = new THREE.CircleGeometry(drumRadius - 0.02, 36);
  const frontGlass = new THREE.Mesh(glassGeo, palette.borosilicateGlass);
  frontGlass.position.set(caseCenterX, caseCenterY, drumDepth / 2 + 0.004);
  caseGroup.add(frontGlass);

  const rearGlass = new THREE.Mesh(glassGeo, palette.borosilicateGlass);
  rearGlass.rotation.y = Math.PI;
  rearGlass.position.set(caseCenterX, caseCenterY, -drumDepth / 2 - 0.004);
  caseGroup.add(rearGlass);

  // Grounding terminal with green/yellow earthing lug
  const earthPost = new THREE.Mesh(
    new THREE.CylinderGeometry(0.045, 0.045, 0.16, 14),
    palette.brass,
  );
  earthPost.position.set(caseCenterX + 0.56, 0.24, 0.28);
  caseGroup.add(earthPost);

  tagPartGroup(caseGroup, "metal_case");
  root.add(caseGroup);

  // 2. Amber/Teflon insulator plug, vertical brass stem, and top polished brass knob/disc
  const rodGroup = new THREE.Group();
  const neckCollar = new THREE.Mesh(
    new THREE.CylinderGeometry(0.19, 0.21, 0.14, 24),
    palette.stainlessSteel,
  );
  neckCollar.position.set(caseCenterX, caseCenterY + drumRadius + 0.04, 0);
  rodGroup.add(neckCollar);

  const amberPlug = new THREE.Mesh(
    new THREE.CylinderGeometry(0.135, 0.135, 0.24, 24),
    palette.amberInsulator,
  );
  amberPlug.position.set(caseCenterX, caseCenterY + drumRadius + 0.08, 0);
  rodGroup.add(amberPlug);

  const stemHeight = 1.32;
  const brassStem = new THREE.Mesh(
    new THREE.CylinderGeometry(0.036, 0.036, stemHeight, 20),
    palette.brass,
  );
  brassStem.position.set(caseCenterX, 1.56, 0);
  rodGroup.add(brassStem);

  // Top brass collector sphere/disc knob at KNOB_POS_3D
  const knobDisc = new THREE.Mesh(
    new THREE.CylinderGeometry(0.24, 0.2, 0.09, 32),
    palette.brass,
  );
  knobDisc.position.set(KNOB_POS_3D.x, KNOB_POS_3D.y, KNOB_POS_3D.z);
  rodGroup.add(knobDisc);

  const knobCap = new THREE.Mesh(new THREE.SphereGeometry(0.14, 24, 18), palette.brass);
  knobCap.position.set(KNOB_POS_3D.x, KNOB_POS_3D.y + 0.03, KNOB_POS_3D.z);
  rodGroup.add(knobCap);

  tagPartGroup(rodGroup, "brass_knob_rod");
  root.add(rodGroup);

  // 3. Fixed plate, thin deflecting gold leaf, and engraved circular protractor scale (0°–45°)
  const leafScaleGroup = new THREE.Group();
  const hingeY = 1.36;

  const fixedBlade = new THREE.Mesh(
    new THREE.BoxGeometry(0.024, 0.56, 0.09),
    palette.brass,
  );
  fixedBlade.position.set(caseCenterX - 0.012, hingeY - 0.26, 0);
  leafScaleGroup.add(fixedBlade);

  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xffdf4d,
    emissive: 0x5c4200,
    emissiveIntensity: 0.35,
    roughness: 0.18,
    metalness: 0.92,
    side: THREE.DoubleSide,
  });

  const leafPivot = new THREE.Group();
  leafPivot.position.set(caseCenterX + 0.008, hingeY, 0);
  const goldLeafBlade = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.52, 0.075), goldMat);
  goldLeafBlade.position.set(0.006, -0.26, 0);
  leafPivot.add(goldLeafBlade);
  leafScaleGroup.add(leafPivot);

  // Engraved circular protractor arc (0° vertical down to 50° towards +X)
  const scaleRadius = 0.54;
  const arcGeo = new THREE.RingGeometry(
    scaleRadius - 0.022,
    scaleRadius + 0.022,
    28,
    1,
    -Math.PI / 2,
    (52 * Math.PI) / 180,
  );
  const scaleMat = new THREE.MeshBasicMaterial({
    color: 0xe2e8f0,
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.85,
  });
  const protractorArc = new THREE.Mesh(arcGeo, scaleMat);
  protractorArc.position.set(caseCenterX, hingeY, -0.07);
  leafScaleGroup.add(protractorArc);

  const majorTickMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
  for (let deg = 0; deg <= 45; deg += 5) {
    const rad = -Math.PI / 2 + (deg * Math.PI) / 180;
    const isMajor = deg % 15 === 0;
    const tickLen = isMajor ? 0.068 : 0.038;
    const tick = new THREE.Mesh(
      new THREE.BoxGeometry(tickLen, isMajor ? 0.014 : 0.008, 0.008),
      isMajor ? majorTickMat : scaleMat,
    );
    const rMid = scaleRadius - tickLen * 0.45;
    tick.position.set(
      caseCenterX + Math.cos(rad) * rMid,
      hingeY + Math.sin(rad) * rMid,
      -0.064,
    );
    tick.rotation.z = rad;
    leafScaleGroup.add(tick);
  }

  tagPartGroup(leafScaleGroup, "gold_leaf_scale");
  root.add(leafScaleGroup);

  // 4. HV / Ebonite Charging Contact Arm on right side
  const chargerGroup = new THREE.Group();
  const chargerPost = new THREE.Mesh(
    new THREE.CylinderGeometry(0.065, 0.08, 2.05, 16),
    palette.darkAnodized,
  );
  chargerPost.position.set(2.05, 1.02, -0.25);
  chargerGroup.add(chargerPost);

  const chargingArmPivot = new THREE.Group();
  chargingArmPivot.position.set(2.05, 2.04, -0.25);
  const eboniteRod = new THREE.Mesh(
    new THREE.CylinderGeometry(0.036, 0.036, 1.18, 16),
    new THREE.MeshStandardMaterial({ color: 0x1f2937, roughness: 0.28, metalness: 0.15 }),
  );
  eboniteRod.rotation.z = Math.PI / 2;
  eboniteRod.position.set(-0.52, 0.2, 0.18);
  chargingArmPivot.add(eboniteRod);

  const brassTip = new THREE.Mesh(new THREE.SphereGeometry(0.055, 16, 14), palette.brass);
  brassTip.position.set(-1.12, 0.2, 0.18);
  chargingArmPivot.add(brassTip);
  chargerGroup.add(chargingArmPivot);

  tagPartGroup(chargerGroup, "hv_charging_probe");
  root.add(chargerGroup);

  // 5. Graduated Source Slide Rail + Lead Collimator Pig + Shutter Vane
  const sourceRailGroup = new THREE.Group();
  const railTrack = new THREE.Mesh(
    new THREE.BoxGeometry(3.55, 0.08, 0.26),
    palette.benchRail,
  );
  railTrack.position.set(-1.62, 0.04, 0);
  sourceRailGroup.add(railTrack);

  // Centimeter ruler ticks along rail
  const tickMat = new THREE.MeshBasicMaterial({ color: 0x94a3b8 });
  for (let cm = 2; cm <= 14; cm += 1) {
    const tx = distanceCmToSourceNozzleX(cm);
    const tick = new THREE.Mesh(
      new THREE.BoxGeometry(0.015, 0.015, cm % 2 === 0 ? 0.22 : 0.13),
      tickMat,
    );
    tick.position.set(tx, 0.088, 0);
    sourceRailGroup.add(tick);
  }

  const sourceCarriage = new THREE.Group();
  const carriageBase = new THREE.Mesh(
    new THREE.BoxGeometry(0.55, 0.14, 0.44),
    palette.darkAnodized,
  );
  carriageBase.position.set(-0.45, 0.14, 0);
  sourceCarriage.add(carriageBase);

  const riserPost = new THREE.Mesh(
    new THREE.CylinderGeometry(0.065, 0.075, 2.06, 18),
    palette.stainlessSteel,
  );
  riserPost.position.set(-0.45, 1.18, 0);
  sourceCarriage.add(riserPost);

  const collimatorPig = createLeadCollimatorPig(0.68, 0.24, 0.055);
  collimatorPig.position.set(-0.45, KNOB_POS_3D.y, 0);
  sourceCarriage.add(collimatorPig);

  // Rotary lead shutter vane at collimator exit nozzle
  const shutterMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    roughness: 0.35,
    metalness: 0.45,
  });
  const shutterBlade = new THREE.Mesh(
    new THREE.CylinderGeometry(0.11, 0.11, 0.028, 20),
    shutterMat,
  );
  shutterBlade.rotation.z = Math.PI / 2;
  shutterBlade.position.set(0.02, KNOB_POS_3D.y, 0);
  sourceCarriage.add(shutterBlade);

  sourceRailGroup.add(sourceCarriage);
  tagPartGroup(sourceRailGroup, "source_clamp_rail");
  root.add(sourceRailGroup);

  // 6. Mechanical Absorber Filter Slot (Paper 0.1 mm / Aluminum 3.0 mm)
  const slotGroup = new THREE.Group();
  const slotStand = new THREE.Mesh(
    new THREE.BoxGeometry(0.12, 1.92, 0.56),
    palette.darkAnodized,
  );
  slotStand.position.set(ABSORBER_SLOT_X_3D, 0.96, 0);
  // Carve visual aperture window frame around beam height
  slotStand.scale.set(1, 0.92, 0.22);
  slotStand.position.set(ABSORBER_SLOT_X_3D, 0.88, -0.26);
  slotGroup.add(slotStand);

  const slotStandFront = slotStand.clone();
  slotStandFront.position.set(ABSORBER_SLOT_X_3D, 0.88, 0.26);
  slotGroup.add(slotStandFront);

  const slotFrameRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.32, 0.028, 12, 28),
    palette.stainlessSteel,
  );
  slotFrameRing.rotation.y = Math.PI / 2;
  slotFrameRing.position.set(ABSORBER_SLOT_X_3D, KNOB_POS_3D.y, 0);
  slotGroup.add(slotFrameRing);

  const paperMesh = new THREE.Mesh(
    new THREE.BoxGeometry(0.012, 0.62, 0.56),
    new THREE.MeshStandardMaterial({
      color: 0xf8fafc,
      roughness: 0.85,
      metalness: 0.02,
    }),
  );
  paperMesh.position.set(ABSORBER_SLOT_X_3D, KNOB_POS_3D.y, 0);
  paperMesh.visible = false;
  slotGroup.add(paperMesh);

  const aluminumMesh = new THREE.Mesh(
    new THREE.BoxGeometry(0.055, 0.64, 0.58),
    new THREE.MeshStandardMaterial({
      color: 0xcbd5e1,
      roughness: 0.24,
      metalness: 0.9,
    }),
  );
  aluminumMesh.position.set(ABSORBER_SLOT_X_3D, KNOB_POS_3D.y, 0);
  aluminumMesh.visible = false;
  slotGroup.add(aluminumMesh);

  tagPartGroup(slotGroup, "absorber_slot");
  root.add(slotGroup);

  // 7. Benchtop Digital Stopwatch
  const stopwatchGroup = new THREE.Group();
  const watchBody = new THREE.Mesh(
    new THREE.BoxGeometry(0.82, 0.52, 0.44),
    palette.darkAnodized,
  );
  watchBody.position.set(2.35, 0.26, 1.05);
  watchBody.rotation.y = -0.35;
  stopwatchGroup.add(watchBody);

  const watchScreen = new THREE.Mesh(
    new THREE.PlaneGeometry(0.64, 0.28),
    new THREE.MeshStandardMaterial({
      color: 0x064e3b,
      emissive: 0x10b981,
      emissiveIntensity: 0.65,
      roughness: 0.2,
    }),
  );
  watchScreen.position.set(2.3, 0.3, 1.265);
  watchScreen.rotation.y = -0.35;
  stopwatchGroup.add(watchScreen);

  tagPartGroup(stopwatchGroup, "digital_stopwatch");
  root.add(stopwatchGroup);

  // 8. High-density 60 FPS InstancedMesh pools for radiation tracks & (+/-) air ions
  const trackPool = createInstancedParticlePool(56, 0.032, 0xfbbf24, 10);
  const ionPool = createInstancedParticlePool(160, 0.028, 0x38bdf8, 10);
  root.add(trackPool.mesh);
  root.add(ionPool.mesh);

  const alphaColor = new THREE.Color(0xfbbf24);
  const betaColor = new THREE.Color(0x38bdf8);
  const gammaColor = new THREE.Color(0x4ade80);
  const posIonColor = new THREE.Color(0xfb7185);
  const negIonColor = new THREE.Color(0x38bdf8);

  const partGroups: Record<string, THREE.Object3D> = {
    metal_case: caseGroup,
    brass_knob_rod: rodGroup,
    gold_leaf_scale: leafScaleGroup,
    hv_charging_probe: chargerGroup,
    source_clamp_rail: sourceRailGroup,
    absorber_slot: slotGroup,
    digital_stopwatch: stopwatchGroup,
  };

  return {
    root,

    updateFromState(data) {
      // Gold leaf deflection angle φ (0°–45°)
      leafPivot.rotation.z = (data.leafAngleDeg * Math.PI) / 180;

      // Charging contact swing animation
      const swing = data.chargingPulseSec > 0 ? Math.sin(data.chargingPulseSec * Math.PI) : 0;
      chargingArmPivot.rotation.y = 0.42 * (1 - swing);
      chargingArmPivot.rotation.z = -0.22 * (1 - swing);

      // Source carriage position along calibrated rail
      const nozzleX = distanceCmToSourceNozzleX(data.distanceCm);
      sourceCarriage.position.x = nozzleX;

      // Shutter blade open/closed position
      shutterBlade.position.y = data.shutterOpen
        ? KNOB_POS_3D.y + 0.21
        : KNOB_POS_3D.y;

      // Absorber sheet visibility (also shift slot slightly if source is closer than default slot)
      const effectiveSlotX = Math.min(KNOB_POS_3D.x - 0.26, Math.max(nozzleX + 0.18, ABSORBER_SLOT_X_3D));
      slotGroup.position.x = effectiveSlotX - ABSORBER_SLOT_X_3D;
      paperMesh.visible = data.absorber === "paper_01mm";
      aluminumMesh.visible = data.absorber === "aluminum_3mm";

      // Update primary radiation tracks
      const trackCount = Math.min(trackPool.capacity, data.primaryTracks.length);
      for (let i = 0; i < trackCount; i++) {
        const tr = data.primaryTracks[i];
        const col =
          tr.source === "po210_alpha"
            ? alphaColor
            : tr.source === "sr90_beta"
              ? betaColor
              : gammaColor;
        const sc = tr.source === "po210_alpha" ? 1.25 : tr.source === "sr90_beta" ? 0.85 : 0.72;
        trackPool.setParticle(i, tr.x, tr.y, tr.z, sc, col);
      }
      trackPool.hideFrom(trackCount);
      trackPool.commit(trackCount);

      // Update (+/-) air ion cloud
      const ionCount = Math.min(ionPool.capacity, data.airIons.length);
      for (let i = 0; i < ionCount; i++) {
        const ion = data.airIons[i];
        const col = ion.chargeSign > 0 ? posIonColor : negIonColor;
        const sc = 0.75 + 0.45 * ion.lifeRatio;
        ionPool.setParticle(i, ion.x, ion.y, ion.z, sc, col);
      }
      ionPool.hideFrom(ionCount);
      ionPool.commit(ionCount);
    },

    setCutaway(enabled) {
      fullShellMesh.visible = !enabled;
      cutawayShellMesh.visible = enabled;
      frontGlass.visible = !enabled;
    },

    setSelectedPart(partId) {
      for (const [id, grp] of Object.entries(partGroups)) {
        const selected = id === partId;
        grp.traverse((obj) => {
          if (obj instanceof THREE.Mesh && obj.material instanceof THREE.MeshStandardMaterial) {
            if (obj === watchScreen || obj === goldLeafBlade) return;
            obj.material.emissive.setHex(selected ? 0x075985 : 0x000000);
            obj.material.emissiveIntensity = selected ? 0.55 : 0;
          }
        });
      }
    },
  };
}
