import * as THREE from "three";
import {
  createBncCable,
  createBoltedFlangeRing,
  createInstancedParticlePool,
  createInstrumentChassis,
  createLabMaterialPalette,
  createOpticalBench,
  tagPartGroup,
} from "../../core/hardware-primitives";
import {
  MCA_CHAMBER_POS_3D,
  type McaSpectrumStateData,
} from "../../physics/mca-spectrum-engine";

export interface McaSpectrumRigHandle {
  readonly root: THREE.Group;
  updateFromState(data: McaSpectrumStateData, elapsedSec: number): void;
  setCutaway(enabled: boolean): void;
  setSelectedPart(partId: string | null): void;
}

export function buildMcaSpectrumSceneRig(): McaSpectrumRigHandle {
  const root = new THREE.Group();
  const palette = createLabMaterialPalette();

  // Optical bench
  const bench = createOpticalBench(8.0, 4.1, 0);
  root.add(bench);

  const cx = MCA_CHAMBER_POS_3D.x;
  const cy = MCA_CHAMBER_POS_3D.y;

  // 1. Stainless-Steel ConFlat Vacuum Chamber
  const chamberGroup = new THREE.Group();
  const chamberRadius = 0.88;
  const chamberHeight = 0.92;

  for (const [sx, sz] of [
    [-0.55, -0.45],
    [0.55, -0.45],
    [-0.55, 0.45],
    [0.55, 0.45],
  ]) {
    const leg = new THREE.Mesh(
      new THREE.CylinderGeometry(0.055, 0.068, 0.72, 16),
      palette.darkAnodized,
    );
    leg.position.set(cx + sx, 0.36, sz);
    chamberGroup.add(leg);
  }

  const bottomPlate = new THREE.Mesh(
    new THREE.CylinderGeometry(chamberRadius + 0.04, chamberRadius + 0.04, 0.09, 36),
    palette.stainlessSteel,
  );
  bottomPlate.position.set(cx, cy - chamberHeight / 2, 0);
  chamberGroup.add(bottomPlate);

  // Full cylindrical vacuum wall & cutaway rear-half wall
  const fullWallMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(chamberRadius, chamberRadius, chamberHeight, 40, 1, true),
    palette.stainlessSteel,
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
    palette.stainlessSteel,
  );
  cutawayWallMesh.position.set(cx, cy, 0);
  cutawayWallMesh.visible = false;
  chamberGroup.add(cutawayWallMesh);

  const topFlange = createBoltedFlangeRing(chamberRadius + 0.06, chamberRadius - 0.14, 0.08, 14);
  topFlange.rotation.x = Math.PI / 2;
  topFlange.position.set(cx, cy + chamberHeight / 2, 0);
  chamberGroup.add(topFlange);

  const topGlassLid = new THREE.Mesh(
    new THREE.CylinderGeometry(chamberRadius - 0.12, chamberRadius - 0.12, 0.04, 32),
    palette.borosilicateGlass,
  );
  topGlassLid.position.set(cx, cy + chamberHeight / 2 + 0.02, 0);
  chamberGroup.add(topGlassLid);

  tagPartGroup(chamberGroup, "vacuum_chamber");
  root.add(chamberGroup);

  // 2. Central Ultra-Thin Reaction / Decay Foil Holder
  const foilGroup = new THREE.Group();
  const foilPost = new THREE.Mesh(
    new THREE.CylinderGeometry(0.024, 0.028, 0.44, 14),
    palette.brass,
  );
  foilPost.position.set(cx, cy - 0.24, 0);
  foilGroup.add(foilPost);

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
      metalness: 0.75,
      side: THREE.DoubleSide,
    }),
  );
  foilFilm.rotation.y = Math.PI / 2;
  foilFilm.position.set(cx, cy, 0);
  foilGroup.add(foilFilm);

  tagPartGroup(foilGroup, "thin_reaction_foil");
  root.add(foilGroup);

  // 3. Cooled Silicon PIPS Charged-Particle Detector facing foil from +X
  const pipsGroup = new THREE.Group();
  const pipsHousing = new THREE.Mesh(
    new THREE.CylinderGeometry(0.22, 0.22, 0.34, 26),
    palette.stainlessSteel,
  );
  pipsHousing.rotation.z = Math.PI / 2;
  pipsHousing.position.set(cx + 0.62, cy, 0);
  pipsGroup.add(pipsHousing);

  // Gold-implanted Silicon PIPS active wafer facing -X
  const siWafer = new THREE.Mesh(
    new THREE.CylinderGeometry(0.175, 0.175, 0.024, 26),
    palette.brass,
  );
  siWafer.rotation.z = Math.PI / 2;
  siWafer.position.set(cx + 0.45, cy, 0);
  pipsGroup.add(siWafer);

  const pipsPortFlange = createBoltedFlangeRing(0.28, 0.16, 0.07, 8);
  pipsPortFlange.rotation.y = Math.PI / 2;
  pipsPortFlange.position.set(cx + chamberRadius + 0.03, cy, 0);
  pipsGroup.add(pipsPortFlange);

  tagPartGroup(pipsGroup, "silicon_pips_detector");
  root.add(pipsGroup);

  // 4. Coaxial HPGe Detector + LN2 Dewar & Recoil PIPS on -X side
  const hpgeGroup = new THREE.Group();
  const recoilSensor = new THREE.Mesh(
    new THREE.CylinderGeometry(0.21, 0.21, 0.32, 26),
    palette.copperCoil,
  );
  recoilSensor.rotation.z = Math.PI / 2;
  recoilSensor.position.set(cx - 0.6, cy, 0);
  hpgeGroup.add(recoilSensor);

  const cryostatArm = new THREE.Mesh(
    new THREE.CylinderGeometry(0.11, 0.11, 0.72, 20),
    palette.stainlessSteel,
  );
  cryostatArm.rotation.z = Math.PI / 2;
  cryostatArm.position.set(cx - 1.12, cy, 0);
  hpgeGroup.add(cryostatArm);

  const ln2Dewar = new THREE.Mesh(
    new THREE.CylinderGeometry(0.42, 0.44, 1.08, 28),
    palette.superconductorBlue,
  );
  ln2Dewar.position.set(cx - 1.56, 0.54, 0);
  hpgeGroup.add(ln2Dewar);

  tagPartGroup(hpgeGroup, "hpge_recoil_arm");
  root.add(hpgeGroup);

  // 5. Preamplifier / Shaping ADC Module & Coaxial BNC Cables
  const preampGroup = new THREE.Group();
  const preampBox = new THREE.Mesh(
    new THREE.BoxGeometry(0.62, 0.46, 0.56),
    palette.darkAnodized,
  );
  preampBox.position.set(0.42, 0.23, -0.36);
  preampGroup.add(preampBox);

  const cablePips = createBncCable(
    [
      [cx + 0.94, cy, 0],
      [0.2, 1.02, -0.25],
      [0.35, 0.46, -0.34],
    ],
    0.025,
    0x0284c7,
  );
  preampGroup.add(cablePips);

  const cableHpge = createBncCable(
    [
      [cx - 1.15, cy + 0.1, -0.1],
      [-0.6, 1.72, -0.45],
      [0.22, 0.46, -0.42],
    ],
    0.025,
    0x059669,
  );
  preampGroup.add(cableHpge);

  const cableAdcToMca = createBncCable(
    [
      [0.72, 0.34, -0.22],
      [1.08, 0.48, 0.15],
      [1.38, 0.52, 0.48],
    ],
    0.028,
    0x0f172a,
  );
  preampGroup.add(cableAdcToMca);

  tagPartGroup(preampGroup, "preamp_adc_chain");
  root.add(preampGroup);

  // 6. Benchtop Multi-Channel Analyzer (MCA) Console at x = 2.15
  const mcaGroup = new THREE.Group();
  const mcaChassis = createInstrumentChassis(1.82, 1.22, 1.16, 0x082f49);
  mcaGroup.add(mcaChassis);
  mcaGroup.position.set(2.15, 0, 0);

  const adcLedMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x38bdf8,
    emissiveIntensity: 0.25,
    roughness: 0.2,
  });
  const adcLed = new THREE.Mesh(new THREE.SphereGeometry(0.042, 14, 12), adcLedMat);
  adcLed.position.set(0.56, 0.98, 0.59);
  mcaGroup.add(adcLed);

  tagPartGroup(mcaGroup, "mca_console");
  root.add(mcaGroup);

  // 7. InstancedMesh Back-to-Back Particle & Recoil Daughter Pool
  const trackPool = createInstancedParticlePool(96, 0.036, 0xfbbf24, 10);
  root.add(trackPool.mesh);

  const ejectileColor = new THREE.Color(0xfbbf24); // Fast alpha / beta-
  const recoilColor = new THREE.Color(0xfb7185);   // Heavy recoiling daughter (Pb-206, Rn-222, Li-7)
  const gammaColor = new THREE.Color(0x4ade80);    // Gamma photons to HPGe

  const partGroups: Record<string, THREE.Object3D> = {
    vacuum_chamber: chamberGroup,
    thin_reaction_foil: foilGroup,
    silicon_pips_detector: pipsGroup,
    hpge_recoil_arm: hpgeGroup,
    preamp_adc_chain: preampGroup,
    mca_console: mcaGroup,
  };

  return {
    root,

    updateFromState(data) {
      adcLedMat.emissiveIntensity = data.adcPulseSec > 0 ? 1.75 : 0.22;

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
      topGlassLid.visible = !enabled;
    },

    setSelectedPart(partId) {
      for (const [id, grp] of Object.entries(partGroups)) {
        const selected = id === partId;
        grp.traverse((obj) => {
          if (obj instanceof THREE.Mesh && obj.material instanceof THREE.MeshStandardMaterial) {
            if (obj === foilFilm || obj === adcLed) return;
            if (obj.material.emissive.getHex() === 0x082f49) return;
            obj.material.emissive.setHex(selected ? 0x075985 : 0x000000);
            obj.material.emissiveIntensity = selected ? 0.55 : 0;
          }
        });
      }
    },
  };
}
