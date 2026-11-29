import * as THREE from "three";
import {
  createBoltedFlangeRing,
  createCoaxialCable,
  createExplodedRigController,
  createInstancedParticlePool,
  createInstrumentChassis,
  createLabMaterialPalette,
  createOpticalBench,
  createViewPortWindow,
  tagPartGroup,
} from "../../core/hardware-primitives";
import {
  MCA_CHAMBER_POS_3D,
  type McaSpectrumStateData,
} from "../../physics/mca-spectrum-engine";
import { MCA_SPECTRUM_COMPONENTS } from "./parts";

export interface McaSpectrumRigHandle {
  readonly root: THREE.Group;
  updateFromState(data: McaSpectrumStateData, elapsedSec: number): void;
  setCutaway(enabled: boolean): void;
  setExploded(amount: number): void;
  setSelectedPart(partId: string | null): void;
}

const LIVE_HIST_BARS = 50;

export function buildMcaSpectrumSceneRig(): McaSpectrumRigHandle {
  const root = new THREE.Group();
  const palette = createLabMaterialPalette();

  // Optical / Nuclear Spectroscopy Bench
  const bench = createOpticalBench(8.5, 4.2, 0);
  root.add(bench);

  const cx = MCA_CHAMBER_POS_3D.x;
  const cy = MCA_CHAMBER_POS_3D.y;

  // 1. CNC-Milled Aluminum High-Vacuum Scattering / Decay Chamber
  const chamberGroup = new THREE.Group();
  const chamberRadius = 0.88;
  const chamberHeight = 0.94;

  const cncAluminumMat = new THREE.MeshStandardMaterial({
    color: 0xdbeafe,
    roughness: 0.24,
    metalness: 0.86,
    side: THREE.DoubleSide,
  });

  for (const [sx, sz] of [
    [-0.56, -0.46],
    [0.56, -0.46],
    [-0.56, 0.46],
    [0.56, 0.46],
  ]) {
    const leg = new THREE.Mesh(
      new THREE.CylinderGeometry(0.055, 0.072, 0.72, 16),
      palette.darkAnodized,
    );
    leg.position.set(cx + sx, 0.36, sz);
    chamberGroup.add(leg);
  }

  // Turbo-molecular vacuum pump throat underneath chamber
  const turboPort = new THREE.Mesh(
    new THREE.CylinderGeometry(0.2, 0.24, 0.42, 24),
    palette.stainlessSteel,
  );
  turboPort.position.set(cx, 0.48, 0);
  chamberGroup.add(turboPort);

  const bottomFlange = createBoltedFlangeRing(chamberRadius + 0.06, chamberRadius - 0.18, 0.08, 14);
  bottomFlange.rotation.x = Math.PI / 2;
  bottomFlange.position.set(cx, cy - chamberHeight / 2, 0);
  chamberGroup.add(bottomFlange);

  const bottomBaseDisk = new THREE.Mesh(
    new THREE.CylinderGeometry(chamberRadius, chamberRadius, 0.06, 36),
    cncAluminumMat,
  );
  bottomBaseDisk.position.set(cx, cy - chamberHeight / 2, 0);
  chamberGroup.add(bottomBaseDisk);

  // Full CNC cylindrical wall & cutaway rear-half wall
  const fullWallMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(chamberRadius, chamberRadius, chamberHeight, 44, 1, true),
    cncAluminumMat,
  );
  fullWallMesh.position.set(cx, cy, 0);
  chamberGroup.add(fullWallMesh);

  const cutawayWallMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(
      chamberRadius,
      chamberRadius,
      chamberHeight,
      36,
      1,
      true,
      Math.PI * 0.5,
      Math.PI,
    ),
    cncAluminumMat,
  );
  cutawayWallMesh.position.set(cx, cy, 0);
  cutawayWallMesh.visible = false;
  chamberGroup.add(cutawayWallMesh);

  // Front observation viewport window (createViewPortWindow)
  const frontViewportBaseZ = chamberRadius + 0.02;
  const frontViewport = createViewPortWindow(0.32, 0.065, 10, 0x94a3b8);
  frontViewport.position.set(cx, cy, frontViewportBaseZ);
  chamberGroup.add(frontViewport);

  // Top ConFlat Flange + Top Quartz Viewport Lid (lifts during Exploded View)
  const topLidAssembly = new THREE.Group();
  const topLidBaseY = cy + chamberHeight / 2;
  topLidAssembly.position.set(cx, topLidBaseY, 0);

  const topFlange = createBoltedFlangeRing(chamberRadius + 0.06, chamberRadius - 0.16, 0.08, 16);
  topFlange.rotation.x = Math.PI / 2;
  topLidAssembly.add(topFlange);

  const topViewport = createViewPortWindow(chamberRadius * 0.78, 0.06, 12, 0xcbd5e1);
  topViewport.rotation.x = -Math.PI / 2;
  topViewport.position.y = 0.045;
  topLidAssembly.add(topViewport);

  chamberGroup.add(topLidAssembly);
  tagPartGroup(chamberGroup, "vacuum_chamber");
  root.add(chamberGroup);

  // 2. Central Ultra-Thin Reaction / Decay Foil Holder
  const foilGroup = new THREE.Group();
  const foilPedestal = new THREE.Mesh(
    new THREE.CylinderGeometry(0.026, 0.035, 0.44, 16),
    palette.brass,
  );
  foilPedestal.position.set(cx, cy - 0.24, 0);
  foilGroup.add(foilPedestal);

  const foilRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.19, 0.02, 12, 28),
    palette.brass,
  );
  foilRing.rotation.y = Math.PI / 2;
  foilRing.position.set(cx, cy, 0);
  foilGroup.add(foilRing);

  const foilFilm = new THREE.Mesh(
    new THREE.CircleGeometry(0.18, 28),
    new THREE.MeshStandardMaterial({
      color: 0xfde047,
      emissive: 0x854d0e,
      emissiveIntensity: 0.35,
      roughness: 0.22,
      metalness: 0.78,
      side: THREE.DoubleSide,
    }),
  );
  foilFilm.rotation.y = Math.PI / 2;
  foilFilm.position.set(cx, cy, 0);
  foilGroup.add(foilFilm);

  tagPartGroup(foilGroup, "thin_reaction_foil");
  root.add(foilGroup);

  // 3. Gold-Faced Silicon PIPS Charged-Particle Detector (+X)
  const pipsGroup = new THREE.Group();
  const pipsHousing = new THREE.Mesh(
    new THREE.CylinderGeometry(0.22, 0.22, 0.36, 28),
    palette.stainlessSteel,
  );
  pipsHousing.rotation.z = Math.PI / 2;
  pipsHousing.position.set(cx + 0.62, cy, 0);
  pipsGroup.add(pipsHousing);

  const goldFaceMat = new THREE.MeshStandardMaterial({
    color: 0xffd700,
    roughness: 0.14,
    metalness: 0.95,
  });
  const siGoldWafer = new THREE.Mesh(
    new THREE.CylinderGeometry(0.18, 0.18, 0.026, 28),
    goldFaceMat,
  );
  siGoldWafer.rotation.z = Math.PI / 2;
  siGoldWafer.position.set(cx + 0.44, cy, 0);
  pipsGroup.add(siGoldWafer);

  const pipsPortFlange = createBoltedFlangeRing(0.29, 0.16, 0.075, 10);
  pipsPortFlange.rotation.y = Math.PI / 2;
  pipsPortFlange.position.set(cx + chamberRadius + 0.03, cy, 0);
  pipsGroup.add(pipsPortFlange);

  const pipsFeedthrough = new THREE.Mesh(
    new THREE.CylinderGeometry(0.06, 0.06, 0.18, 16),
    palette.brass,
  );
  pipsFeedthrough.rotation.z = Math.PI / 2;
  pipsFeedthrough.position.set(cx + chamberRadius + 0.14, cy, 0);
  pipsGroup.add(pipsFeedthrough);

  tagPartGroup(pipsGroup, "silicon_pips_detector");
  root.add(pipsGroup);

  // 4. LN2-Cooled Coaxial HPGe Gamma Detector & Recoil PIPS Arm (-X)
  const hpgeGroup = new THREE.Group();
  const hpgeEndcap = new THREE.Mesh(
    new THREE.CylinderGeometry(0.21, 0.21, 0.36, 28),
    palette.copperCoil,
  );
  hpgeEndcap.rotation.z = Math.PI / 2;
  hpgeEndcap.position.set(cx - 0.6, cy, 0);
  hpgeGroup.add(hpgeEndcap);

  const hpgeFlange = createBoltedFlangeRing(0.29, 0.16, 0.075, 10);
  hpgeFlange.rotation.y = Math.PI / 2;
  hpgeFlange.position.set(cx - chamberRadius - 0.03, cy, 0);
  hpgeGroup.add(hpgeFlange);

  const coldFingerArm = new THREE.Mesh(
    new THREE.CylinderGeometry(0.105, 0.105, 0.78, 22),
    palette.stainlessSteel,
  );
  coldFingerArm.rotation.z = Math.PI / 2;
  coldFingerArm.position.set(cx - 1.16, cy, 0);
  hpgeGroup.add(coldFingerArm);

  const ln2Dewar = new THREE.Mesh(
    new THREE.CylinderGeometry(0.44, 0.46, 1.12, 32),
    palette.superconductorBlue,
  );
  ln2Dewar.position.set(cx - 1.62, 0.56, 0);
  hpgeGroup.add(ln2Dewar);

  const dewarNeck = new THREE.Mesh(
    new THREE.CylinderGeometry(0.15, 0.18, 0.24, 22),
    palette.stainlessSteel,
  );
  dewarNeck.position.set(cx - 1.62, 1.22, 0);
  hpgeGroup.add(dewarNeck);

  tagPartGroup(hpgeGroup, "hpge_recoil_arm");
  root.add(hpgeGroup);

  // 5. Charge-Sensitive Preamplifier Box + NIM Shaping Amplifier Crate + Coaxial BNC Harnesses
  const preampGroup = new THREE.Group();

  // Die-cast Charge-Sensitive Preamp box close to PIPS port
  const csaBox = new THREE.Mesh(
    new THREE.BoxGeometry(0.42, 0.28, 0.34),
    palette.brass,
  );
  csaBox.position.set(0.18, 0.16, -0.38);
  preampGroup.add(csaBox);

  // NIM Bin Shaping Amplifier & Wilkinson ADC Crate
  const nimCrate = new THREE.Mesh(
    new THREE.BoxGeometry(0.76, 0.88, 0.68),
    palette.darkAnodized,
  );
  nimCrate.position.set(0.78, 0.44, -0.22);
  preampGroup.add(nimCrate);

  // Plug-in vertical NIM module faceplates & gain knobs
  for (const mx of [0.54, 0.78, 1.02]) {
    const nimFaceplate = new THREE.Mesh(
      new THREE.BoxGeometry(0.2, 0.78, 0.025),
      palette.stainlessSteel,
    );
    nimFaceplate.position.set(mx, 0.45, 0.13);
    preampGroup.add(nimFaceplate);

    const knob = new THREE.Mesh(
      new THREE.CylinderGeometry(0.038, 0.038, 0.04, 14),
      palette.darkAnodized,
    );
    knob.rotation.x = Math.PI / 2;
    knob.position.set(mx, 0.62, 0.155);
    preampGroup.add(knob);
  }

  // Coaxial BNC Cable Harnesses (createCoaxialCable)
  const cablePipsToCsa = createCoaxialCable(
    [
      [cx + chamberRadius + 0.22, cy, 0],
      [0.14, 0.82, -0.24],
      [0.16, 0.3, -0.36],
    ],
    0.024,
    0x0284c7,
  );
  preampGroup.add(cablePipsToCsa);

  const cableHpgeToNim = createCoaxialCable(
    [
      [cx - 1.18, cy + 0.08, -0.1],
      [-0.52, 1.78, -0.46],
      [0.54, 0.28, 0.15],
    ],
    0.024,
    0x059669,
  );
  preampGroup.add(cableHpgeToNim);

  const cableCsaToNim = createCoaxialCable(
    [
      [0.38, 0.18, -0.34],
      [0.52, 0.22, -0.05],
      [0.78, 0.28, 0.15],
    ],
    0.022,
    0xd97706,
  );
  preampGroup.add(cableCsaToNim);

  const cableNimToMca = createCoaxialCable(
    [
      [1.02, 0.28, 0.15],
      [1.24, 0.34, 0.42],
      [1.46, 0.48, 0.56],
    ],
    0.026,
    0x0f172a,
  );
  preampGroup.add(cableNimToMca);

  tagPartGroup(preampGroup, "preamp_adc_chain");
  root.add(preampGroup);

  // 6. Multi-Channel Analyzer (MCA) Console Building Live 3D Energy Histograms
  const mcaGroup = new THREE.Group();
  const mcaW = 1.88;
  const mcaH = 1.24;
  const mcaD = 1.16;
  const mcaChassis = createInstrumentChassis(mcaW, mcaH, mcaD, 0x062038);
  mcaGroup.add(mcaChassis);
  mcaGroup.position.set(2.26, 0, 0);

  const adcLedMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x38bdf8,
    emissiveIntensity: 0.25,
    roughness: 0.2,
  });
  const adcLed = new THREE.Mesh(new THREE.SphereGeometry(0.042, 14, 12), adcLedMat);
  adcLed.position.set(0.58, 0.98, mcaD / 2 + 0.03);
  mcaGroup.add(adcLed);

  // Live 3D Histogram Bars on MCA Screen Plane (x local around -mcaW * 0.12, y around mcaH * 0.56)
  const histBarGeo = new THREE.BoxGeometry(0.016, 1.0, 0.01);
  const histBarMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
  const histInstanced = new THREE.InstancedMesh(histBarGeo, histBarMat, LIVE_HIST_BARS);
  histInstanced.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  histInstanced.frustumCulled = false;
  const barDummy = new THREE.Object3D();
  const cyanBarCol = new THREE.Color(0x38bdf8);
  const goldBarCol = new THREE.Color(0xfbbf24);
  for (let i = 0; i < LIVE_HIST_BARS; i++) {
    barDummy.position.set(-0.68 + i * 0.0185, 0.41, mcaD / 2 + 0.046);
    barDummy.scale.set(1, 0.01, 1);
    barDummy.updateMatrix();
    histInstanced.setMatrixAt(i, barDummy.matrix);
    histInstanced.setColorAt(i, cyanBarCol);
  }
  mcaGroup.add(histInstanced);

  tagPartGroup(mcaGroup, "mca_console");
  root.add(mcaGroup);

  // 7. InstancedMesh Back-to-Back Particle & Recoil Daughter Pool
  const trackPool = createInstancedParticlePool(96, 0.036, 0xfbbf24, 10);
  root.add(trackPool.mesh);

  const ejectileColor = new THREE.Color(0xfbbf24);
  const recoilColor = new THREE.Color(0xfb7185);
  const gammaColor = new THREE.Color(0x4ade80);

  const partGroups: Record<string, THREE.Object3D> = {
    vacuum_chamber: chamberGroup,
    thin_reaction_foil: foilGroup,
    silicon_pips_detector: pipsGroup,
    hpge_recoil_arm: hpgeGroup,
    preamp_adc_chain: preampGroup,
    mca_console: mcaGroup,
  };

  const explodedController = createExplodedRigController(
    root,
    partGroups,
    MCA_SPECTRUM_COMPONENTS,
  );

  return {
    root,

    updateFromState(data) {
      adcLedMat.emissiveIntensity = data.adcPulseSec > 0 ? 1.8 : 0.22;

      // Update live 3D MCA screen histogram bars from 301 energy bins
      const binsPerBar = Math.ceil(data.bins.length / LIVE_HIST_BARS);
      let maxGroupSum = 8;
      const sums: number[] = new Array<number>(LIVE_HIST_BARS).fill(0);
      for (let b = 0; b < LIVE_HIST_BARS; b++) {
        let s = 0;
        const start = b * binsPerBar;
        const end = Math.min(data.bins.length, start + binsPerBar);
        for (let k = start; k < end; k++) {
          s += data.bins[k].counts;
        }
        sums[b] = s;
        if (s > maxGroupSum) maxGroupSum = s;
      }
      const cursorBar = Math.floor(data.cursorChannel / binsPerBar);
      for (let b = 0; b < LIVE_HIST_BARS; b++) {
        const normH = Math.max(0.015, (sums[b] / maxGroupSum) * 0.52);
        barDummy.position.set(-0.68 + b * 0.0185, 0.41 + normH / 2, mcaD / 2 + 0.046);
        barDummy.scale.set(1, normH, 1);
        barDummy.updateMatrix();
        histInstanced.setMatrixAt(b, barDummy.matrix);
        histInstanced.setColorAt(b, Math.abs(b - cursorBar) <= 1 ? goldBarCol : cyanBarCol);
      }
      histInstanced.instanceMatrix.needsUpdate = true;
      if (histInstanced.instanceColor) histInstanced.instanceColor.needsUpdate = true;

      // Update back-to-back reaction flight tracks inside chamber
      const count = Math.min(trackPool.capacity, data.tracks.length);
      for (let i = 0; i < count; i++) {
        const tr = data.tracks[i];
        const col =
          tr.role === "ejectile"
            ? ejectileColor
            : tr.role === "recoil"
              ? recoilColor
              : gammaColor;
        const sc = tr.role === "recoil" ? 1.45 : tr.role === "ejectile" ? 1.0 : 0.82;
        trackPool.setParticle(i, tr.x, tr.y, tr.z, sc, col);
      }
      trackPool.hideFrom(count);
      trackPool.commit(count);
    },

    setCutaway(enabled) {
      fullWallMesh.visible = !enabled;
      cutawayWallMesh.visible = enabled;
      frontViewport.visible = !enabled;
      topLidAssembly.visible = !enabled;
    },

    setExploded(amount) {
      explodedController.setExploded(amount);
      const amt = explodedController.getAmount();
      // Separate top ConFlat flange lid upward and front viewport forward
      topLidAssembly.position.y = topLidBaseY + 0.56 * amt;
      frontViewport.position.z = frontViewportBaseZ + 0.62 * amt;
    },

    setSelectedPart(partId) {
      for (const [id, grp] of Object.entries(partGroups)) {
        const selected = id === partId;
        grp.traverse((obj) => {
          if (obj instanceof THREE.Mesh && obj.material instanceof THREE.MeshStandardMaterial) {
            if (obj === foilFilm || obj === adcLed) return;
            if (obj.material.emissive.getHex() === 0x062038) return;
            obj.material.emissive.setHex(selected ? 0x075985 : 0x000000);
            obj.material.emissiveIntensity = selected ? 0.55 : 0;
          }
        });
      }
    },
  };
}
