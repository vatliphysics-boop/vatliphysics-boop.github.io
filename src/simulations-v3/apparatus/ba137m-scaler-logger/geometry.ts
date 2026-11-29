import * as THREE from "three";
import {
  createBncCable,
  createInstancedParticlePool,
  createInstrumentChassis,
  createLabMaterialPalette,
  createOpticalBench,
  tagPartGroup,
} from "../../core/hardware-primitives";
import {
  LEAD_CASTLE_POS_3D,
  type Ba137mScalerStateData,
} from "../../physics/ba137m-scaler-engine";

export interface Ba137mScalerRigHandle {
  readonly root: THREE.Group;
  updateFromState(data: Ba137mScalerStateData, elapsedSec: number): void;
  setCutaway(enabled: boolean): void;
  setSelectedPart(partId: string | null): void;
}

export function buildBa137mScalerSceneRig(): Ba137mScalerRigHandle {
  const root = new THREE.Group();
  const palette = createLabMaterialPalette();

  // Optical bench
  const bench = createOpticalBench(7.8, 4.0, 0);
  root.add(bench);

  // 1. Isotope Generator Cow (¹³⁷Cs -> ¹³⁷ᵐBa) + Elution Bottle & Syringe on left (-2.15, y, 0)
  const cowGroup = new THREE.Group();
  const cowStand = new THREE.Mesh(
    new THREE.BoxGeometry(1.18, 0.14, 0.96),
    palette.darkAnodized,
  );
  cowStand.position.set(-2.15, 0.07, 0);
  cowGroup.add(cowStand);

  for (const px of [-2.55, -1.75]) {
    const leg = new THREE.Mesh(
      new THREE.CylinderGeometry(0.045, 0.045, 1.36, 14),
      palette.stainlessSteel,
    );
    leg.position.set(px, 0.75, -0.22);
    cowGroup.add(leg);
  }

  // Lead-shielded Cs-137 / Ba-137m ion-exchange column
  const cowColumn = new THREE.Mesh(
    new THREE.CylinderGeometry(0.28, 0.28, 0.72, 26),
    palette.leadShield,
  );
  cowColumn.position.set(-2.15, 1.18, 0);
  cowGroup.add(cowColumn);

  const warningBand = new THREE.Mesh(
    new THREE.CylinderGeometry(0.292, 0.292, 0.13, 26),
    palette.warningYellow,
  );
  warningBand.position.set(-2.15, 1.2, 0);
  cowGroup.add(warningBand);

  // Eluent syringe Barrel & Plunger above column
  const syringeBarrel = new THREE.Mesh(
    new THREE.CylinderGeometry(0.095, 0.095, 0.56, 20),
    palette.borosilicateGlass,
  );
  syringeBarrel.position.set(-2.15, 1.88, 0);
  cowGroup.add(syringeBarrel);

  const syringePlunger = new THREE.Mesh(
    new THREE.CylinderGeometry(0.072, 0.072, 0.48, 16),
    palette.stainlessSteel,
  );
  syringePlunger.position.set(-2.15, 2.22, 0);
  cowGroup.add(syringePlunger);

  // Eluent reagent bottle beside stand
  const bottle = new THREE.Mesh(
    new THREE.CylinderGeometry(0.16, 0.18, 0.52, 22),
    palette.borosilicateGlass,
  );
  bottle.position.set(-2.62, 0.4, 0.34);
  cowGroup.add(bottle);

  // Elution liquid drop below column tip
  const dropMesh = new THREE.Mesh(
    new THREE.SphereGeometry(0.045, 14, 12),
    new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0284c7,
      emissiveIntensity: 0.5,
      roughness: 0.15,
    }),
  );
  dropMesh.position.set(-2.15, 0.72, 0);
  dropMesh.visible = false;
  cowGroup.add(dropMesh);

  tagPartGroup(cowGroup, "isotope_cow_eluter");
  root.add(cowGroup);

  // 2. Thick Interlocking Lead Shield Castle at LEAD_CASTLE_POS_3D.x = -0.15
  const cx = LEAD_CASTLE_POS_3D.x;
  const castleGroup = new THREE.Group();

  const castleBase = new THREE.Mesh(
    new THREE.CylinderGeometry(0.68, 0.72, 0.22, 32),
    palette.leadShield,
  );
  castleBase.position.set(cx, 0.11, 0);
  castleGroup.add(castleBase);

  const fullCastleRings = new THREE.Group();
  const cutawayCastleRings = new THREE.Group();
  cutawayCastleRings.visible = false;

  // Build 4 stacked interlocking lead rings
  for (let r = 0; r < 4; r++) {
    const ry = 0.42 + r * 0.38;
    const outerR = 0.62;
    const innerR = 0.36;

    // Full closed ring
    const ringShape = new THREE.Shape();
    ringShape.absarc(0, 0, outerR, 0, Math.PI * 2, false);
    const hole = new THREE.Path();
    hole.absarc(0, 0, innerR, 0, Math.PI * 2, true);
    ringShape.holes.push(hole);
    const ringGeo = new THREE.ExtrudeGeometry(ringShape, {
      depth: 0.36,
      bevelEnabled: true,
      bevelSize: 0.01,
      bevelThickness: 0.01,
      bevelSegments: 2,
      curveSegments: 32,
    });
    ringGeo.rotateX(Math.PI / 2);
    const fullMesh = new THREE.Mesh(ringGeo, palette.leadShield);
    fullMesh.position.set(cx, ry + 0.18, 0);
    fullCastleRings.add(fullMesh);

    // Rear half-ring for cutaway mode
    const halfShape = new THREE.Shape();
    halfShape.absarc(0, 0, outerR, 0, Math.PI, false);
    halfShape.absarc(0, 0, innerR, Math.PI, 0, true);
    halfShape.closePath();
    const halfGeo = new THREE.ExtrudeGeometry(halfShape, {
      depth: 0.36,
      bevelEnabled: false,
      curveSegments: 28,
    });
    halfGeo.rotateX(Math.PI / 2);
    const halfMesh = new THREE.Mesh(halfGeo, palette.leadShield);
    halfMesh.position.set(cx, ry + 0.18, 0);
    cutawayCastleRings.add(halfMesh);
  }

  const castleCap = new THREE.Mesh(
    new THREE.CylinderGeometry(0.64, 0.64, 0.18, 32),
    palette.leadShield,
  );
  castleCap.position.set(cx, 1.88, 0);
  castleGroup.add(castleCap);
  castleGroup.add(fullCastleRings);
  castleGroup.add(cutawayCastleRings);

  tagPartGroup(castleGroup, "lead_shield_castle");
  root.add(castleGroup);

  // 3. Sample Planchet Dish & Rack inside Lead Castle
  const planchetGroup = new THREE.Group();
  const rackShelf = new THREE.Mesh(
    new THREE.BoxGeometry(0.56, 0.035, 0.46),
    palette.darkAnodized,
  );
  rackShelf.position.set(cx, LEAD_CASTLE_POS_3D.planchetY - 0.03, 0);
  planchetGroup.add(rackShelf);

  const planchetDish = new THREE.Mesh(
    new THREE.CylinderGeometry(0.18, 0.16, 0.045, 24),
    palette.stainlessSteel,
  );
  planchetDish.position.set(cx, LEAD_CASTLE_POS_3D.planchetY, 0);
  planchetGroup.add(planchetDish);

  const sampleLiquidMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x0284c7,
    emissiveIntensity: 0.65,
    roughness: 0.2,
  });
  const sampleLiquid = new THREE.Mesh(
    new THREE.CylinderGeometry(0.14, 0.14, 0.015, 22),
    sampleLiquidMat,
  );
  sampleLiquid.position.set(cx, LEAD_CASTLE_POS_3D.planchetY + 0.022, 0);
  planchetGroup.add(sampleLiquid);

  tagPartGroup(planchetGroup, "sample_planchet");
  root.add(planchetGroup);

  // 4. End-Window GM Detector suspended inside Lead Castle
  const gmGroup = new THREE.Group();
  const gmBody = new THREE.Mesh(
    new THREE.CylinderGeometry(0.19, 0.19, 0.66, 26),
    palette.stainlessSteel,
  );
  gmBody.position.set(cx, LEAD_CASTLE_POS_3D.gmWindowY + 0.34, 0);
  gmGroup.add(gmBody);

  // Thin ruby/amber mica end-window at bottom of GM tube
  const micaWindow = new THREE.Mesh(
    new THREE.CylinderGeometry(0.175, 0.175, 0.02, 24),
    palette.amberInsulator,
  );
  micaWindow.position.set(cx, LEAD_CASTLE_POS_3D.gmWindowY, 0);
  gmGroup.add(micaWindow);

  const gmTopConnector = new THREE.Mesh(
    new THREE.CylinderGeometry(0.06, 0.08, 0.26, 16),
    palette.brass,
  );
  gmTopConnector.position.set(cx, 2.06, 0);
  gmGroup.add(gmTopConnector);

  tagPartGroup(gmGroup, "gm_end_window_tube");
  root.add(gmGroup);

  // 5. Coaxial HV/Signal BNC Cable from GM top to Digital Scaler-Timer
  const bncCable = createBncCable(
    [
      [cx, 2.18, 0],
      [0.42, 2.38, -0.18],
      [0.98, 1.65, -0.22],
      [1.35, 0.55, 0.48],
    ],
    0.028,
    0x0f172a,
  );
  tagPartGroup(bncCable, "bnc_coax_link");
  root.add(bncCable);

  // 6. Benchtop Digital Scaler-Timer & Data Logger Chassis at x = 2.05
  const scalerGroup = new THREE.Group();
  const chassis = createInstrumentChassis(1.75, 1.18, 1.12, 0x064e3b);
  chassis.position.set(2.05, 0, 0);
  scalerGroup.add(chassis);

  const pulseLedMat = new THREE.MeshStandardMaterial({
    color: 0x22c55e,
    emissive: 0x4ade80,
    emissiveIntensity: 0.2,
    roughness: 0.2,
  });
  const pulseLed = new THREE.Mesh(new THREE.SphereGeometry(0.042, 14, 12), pulseLedMat);
  pulseLed.position.set(2.58, 0.96, 0.58);
  scalerGroup.add(pulseLed);

  tagPartGroup(scalerGroup, "scaler_timer_unit");
  root.add(scalerGroup);

  // 7. InstancedMesh Particle Pool for Sample Gammas/Electrons & Cosmic Rays
  const particlePool = createInstancedParticlePool(120, 0.03, 0x4ade80, 10);
  root.add(particlePool.mesh);

  const gammaColor = new THREE.Color(0x4ade80);
  const cosmicColor = new THREE.Color(0xfbbf24);

  const partGroups: Record<string, THREE.Object3D> = {
    isotope_cow_eluter: cowGroup,
    sample_planchet: planchetGroup,
    lead_shield_castle: castleGroup,
    gm_end_window_tube: gmGroup,
    bnc_coax_link: bncCable,
    scaler_timer_unit: scalerGroup,
  };

  return {
    root,

    updateFromState(data) {
      // Syringe plunger & elution droplet animation
      const eluting = data.elutionAnimSec > 0;
      syringePlunger.position.y = eluting
        ? 2.04 + 0.18 * (data.elutionAnimSec / 0.9)
        : 2.22;
      dropMesh.visible = eluting;
      if (eluting) {
        const frac = 1 - data.elutionAnimSec / 0.9;
        dropMesh.position.set(-2.15, 0.78 - frac * 0.55, 0);
      }

      // Sample glow proportional to instantaneous activity
      sampleLiquid.visible = data.samplePlaced;
      sampleLiquidMat.emissiveIntensity = Math.min(
        1.1,
        0.15 + (data.currentNetBq / 180) * 0.75,
      );

      // Scaler pulse LED flash
      pulseLedMat.emissiveIntensity = data.pulseFlashSec > 0 ? 1.8 : 0.18;

      // Update InstancedMesh gamma & cosmic background rays
      const count = Math.min(particlePool.capacity, data.particles.length);
      for (let i = 0; i < count; i++) {
        const p = data.particles[i];
        const isSample = p.kind === "sample_gamma";
        particlePool.setParticle(
          i,
          p.x,
          p.y,
          p.z,
          isSample ? 0.95 : 0.8,
          isSample ? gammaColor : cosmicColor,
        );
      }
      particlePool.hideFrom(count);
      particlePool.commit(count);
    },

    setCutaway(enabled) {
      fullCastleRings.visible = !enabled;
      cutawayCastleRings.visible = enabled;
    },

    setSelectedPart(partId) {
      for (const [id, grp] of Object.entries(partGroups)) {
        const selected = id === partId;
        grp.traverse((obj) => {
          if (obj instanceof THREE.Mesh && obj.material instanceof THREE.MeshStandardMaterial) {
            if (obj === sampleLiquid || obj === pulseLed || obj === dropMesh) return;
            if (obj.material.emissive.getHex() === 0x064e3b) return;
            obj.material.emissive.setHex(selected ? 0x075985 : 0x000000);
            obj.material.emissiveIntensity = selected ? 0.55 : 0;
          }
        });
      }
    },
  };
}
