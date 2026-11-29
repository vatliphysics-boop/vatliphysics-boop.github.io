import * as THREE from "three";
import {
  createCoaxialCable,
  createExplodedRigController,
  createInstancedParticlePool,
  createLabMaterialPalette,
  createLeadShieldCastle,
  createOpticalBench,
  tagPartGroup,
} from "../../core/hardware-primitives";
import {
  LEAD_CASTLE_POS_3D,
  type Ba137mScalerStateData,
} from "../../physics/ba137m-scaler-engine";
import { BA137M_SCALER_COMPONENTS } from "./parts";

export interface Ba137mScalerRigHandle {
  readonly root: THREE.Group;
  updateFromState(data: Ba137mScalerStateData, elapsedSec: number): void;
  setCutaway(enabled: boolean): void;
  setExploded(amount: number): void;
  setSelectedPart(partId: string | null): void;
}

export function buildBa137mScalerSceneRig(): Ba137mScalerRigHandle {
  const root = new THREE.Group();
  const palette = createLabMaterialPalette();

  // University / Specialized-High-School Nuclear Lab Bench
  const bench = createOpticalBench(8.4, 4.2, 0);
  root.add(bench);

  // 1. ¹³⁷Cs -> ¹³⁷ᵐBa Isotope Cow Eluting Column + Syringe + Prep Planchet Dish
  const cowGroup = new THREE.Group();
  const cowBase = new THREE.Mesh(
    new THREE.BoxGeometry(1.26, 0.14, 1.02),
    palette.darkAnodized,
  );
  cowBase.position.set(-2.18, 0.07, 0);
  cowGroup.add(cowBase);

  for (const px of [-2.58, -1.78]) {
    const rod = new THREE.Mesh(
      new THREE.CylinderGeometry(0.042, 0.046, 1.48, 16),
      palette.stainlessSteel,
    );
    rod.position.set(px, 0.81, -0.22);
    cowGroup.add(rod);
  }

  const clampBridge = new THREE.Mesh(
    new THREE.BoxGeometry(0.92, 0.08, 0.34),
    palette.stainlessSteel,
  );
  clampBridge.position.set(-2.18, 1.24, -0.11);
  cowGroup.add(clampBridge);

  // Lead-jacketed ion-exchange generator column
  const cowColumn = new THREE.Mesh(
    new THREE.CylinderGeometry(0.27, 0.27, 0.74, 28),
    palette.leadShield,
  );
  cowColumn.position.set(-2.18, 1.22, 0);
  cowGroup.add(cowColumn);

  const warningBand = new THREE.Mesh(
    new THREE.CylinderGeometry(0.282, 0.282, 0.13, 28),
    palette.warningYellow,
  );
  warningBand.position.set(-2.18, 1.24, 0);
  cowGroup.add(warningBand);

  const luerTip = new THREE.Mesh(
    new THREE.ConeGeometry(0.055, 0.16, 16),
    palette.stainlessSteel,
  );
  luerTip.rotation.x = Math.PI;
  luerTip.position.set(-2.18, 0.78, 0);
  cowGroup.add(luerTip);

  // Receiving aluminum prep dish directly under eluter tip
  const prepDish = new THREE.Mesh(
    new THREE.CylinderGeometry(0.17, 0.15, 0.04, 24),
    palette.stainlessSteel,
  );
  prepDish.position.set(-2.18, 0.16, 0);
  cowGroup.add(prepDish);

  // Top Luer-lock glass eluent syringe & graduated plunger
  const syringeBarrel = new THREE.Mesh(
    new THREE.CylinderGeometry(0.095, 0.095, 0.56, 22),
    palette.borosilicateGlass,
  );
  syringeBarrel.position.set(-2.18, 1.9, 0);
  cowGroup.add(syringeBarrel);

  const syringeFlange = new THREE.Mesh(
    new THREE.BoxGeometry(0.28, 0.025, 0.14),
    palette.stainlessSteel,
  );
  syringeFlange.position.set(-2.18, 2.18, 0);
  cowGroup.add(syringeFlange);

  const syringePlunger = new THREE.Group();
  const plungerShaft = new THREE.Mesh(
    new THREE.CylinderGeometry(0.055, 0.055, 0.48, 16),
    palette.stainlessSteel,
  );
  const plungerThumb = new THREE.Mesh(
    new THREE.CylinderGeometry(0.11, 0.11, 0.03, 18),
    palette.brass,
  );
  plungerThumb.position.y = 0.24;
  syringePlunger.add(plungerShaft, plungerThumb);
  syringePlunger.position.set(-2.18, 2.24, 0);
  cowGroup.add(syringePlunger);

  // Eluent saline bottle beside stand
  const salineBottle = new THREE.Mesh(
    new THREE.CylinderGeometry(0.15, 0.17, 0.5, 22),
    palette.borosilicateGlass,
  );
  salineBottle.position.set(-2.62, 0.39, 0.34);
  cowGroup.add(salineBottle);
  const bottleCap = new THREE.Mesh(
    new THREE.CylinderGeometry(0.075, 0.075, 0.09, 16),
    new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.4 }),
  );
  bottleCap.position.set(-2.62, 0.67, 0.34);
  cowGroup.add(bottleCap);

  // Animated eluate droplet dripping into dish
  const dropMesh = new THREE.Mesh(
    new THREE.SphereGeometry(0.045, 14, 12),
    new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0284c7,
      emissiveIntensity: 0.55,
      roughness: 0.15,
    }),
  );
  dropMesh.position.set(-2.18, 0.68, 0);
  dropMesh.visible = false;
  cowGroup.add(dropMesh);

  tagPartGroup(cowGroup, "isotope_cow_eluter");
  root.add(cowGroup);

  // 2. Interlocking Lead Shield Castle (createLeadShieldCastle)
  const cx = LEAD_CASTLE_POS_3D.x;
  const castleGroup = new THREE.Group();

  const castleBase = new THREE.Mesh(
    new THREE.CylinderGeometry(0.68, 0.72, 0.22, 32),
    palette.leadShield,
  );
  castleBase.position.set(cx, 0.11, 0);
  castleGroup.add(castleBase);

  const fullCastleRings = createLeadShieldCastle(0.4, 1.56, 5, false);
  fullCastleRings.position.set(cx, 0.22, 0);
  castleGroup.add(fullCastleRings);

  const cutawayCastleRings = createLeadShieldCastle(0.4, 1.56, 5, true);
  cutawayCastleRings.position.set(cx, 0.22, 0);
  cutawayCastleRings.visible = false;
  castleGroup.add(cutawayCastleRings);

  const fullChildBaseY = fullCastleRings.children.map((c) => c.position.y);
  const cutChildBaseY = cutawayCastleRings.children.map((c) => c.position.y);

  const castleCapBaseY = 1.87;
  const castleCap = new THREE.Mesh(
    new THREE.CylinderGeometry(0.66, 0.66, 0.16, 32),
    palette.leadShield,
  );
  castleCap.position.set(cx, castleCapBaseY, 0);
  castleGroup.add(castleCap);

  tagPartGroup(castleGroup, "lead_shield_castle");
  root.add(castleGroup);

  // 3. 3-Shelf Sliding Sample Rack & Aluminum Planchet Dish beneath GM Window
  const planchetGroup = new THREE.Group();

  // Vertical side rails with 3 precision shelf grooves
  for (const sx of [-0.28, 0.28]) {
    const sideWall = new THREE.Mesh(
      new THREE.BoxGeometry(0.036, 0.56, 0.5),
      palette.darkAnodized,
    );
    sideWall.position.set(cx + sx, 0.5, 0);
    planchetGroup.add(sideWall);

    for (const shelfY of [0.28, 0.42, 0.56]) {
      const ledge = new THREE.Mesh(
        new THREE.BoxGeometry(0.025, 0.018, 0.52),
        palette.stainlessSteel,
      );
      ledge.position.set(cx + sx * 0.9, shelfY - 0.028, 0);
      planchetGroup.add(ledge);
    }
  }

  // Active sliding tray inserted at middle shelf (planchetY = 0.42)
  const slidingTray = new THREE.Mesh(
    new THREE.BoxGeometry(0.52, 0.028, 0.56),
    new THREE.MeshPhysicalMaterial({
      color: 0xcbd5e1,
      transparent: true,
      opacity: 0.72,
      roughness: 0.25,
    }),
  );
  slidingTray.position.set(cx, LEAD_CASTLE_POS_3D.planchetY - 0.024, 0.04);
  planchetGroup.add(slidingTray);

  const trayPullHandle = new THREE.Mesh(
    new THREE.BoxGeometry(0.22, 0.05, 0.05),
    palette.brass,
  );
  trayPullHandle.position.set(cx, LEAD_CASTLE_POS_3D.planchetY - 0.01, 0.34);
  planchetGroup.add(trayPullHandle);

  const planchetDish = new THREE.Mesh(
    new THREE.CylinderGeometry(0.185, 0.165, 0.045, 28),
    palette.stainlessSteel,
  );
  planchetDish.position.set(cx, LEAD_CASTLE_POS_3D.planchetY, 0);
  planchetGroup.add(planchetDish);

  const sampleLiquidMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x0284c7,
    emissiveIntensity: 0.65,
    roughness: 0.18,
  });
  const sampleLiquid = new THREE.Mesh(
    new THREE.CylinderGeometry(0.145, 0.145, 0.016, 24),
    sampleLiquidMat,
  );
  sampleLiquid.position.set(cx, LEAD_CASTLE_POS_3D.planchetY + 0.022, 0);
  planchetGroup.add(sampleLiquid);

  tagPartGroup(planchetGroup, "sample_planchet");
  root.add(planchetGroup);

  // 4. End-Window GM Detector Tube suspended inside Lead Castle
  const gmGroup = new THREE.Group();
  const gmBody = new THREE.Mesh(
    new THREE.CylinderGeometry(0.19, 0.19, 0.68, 28),
    palette.stainlessSteel,
  );
  gmBody.position.set(cx, LEAD_CASTLE_POS_3D.gmWindowY + 0.34, 0);
  gmGroup.add(gmBody);

  for (const ry of [0.16, 0.34, 0.52]) {
    const gripRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.194, 0.012, 8, 28),
      palette.darkAnodized,
    );
    gripRing.rotation.x = Math.PI / 2;
    gripRing.position.set(cx, LEAD_CASTLE_POS_3D.gmWindowY + ry, 0);
    gmGroup.add(gripRing);
  }

  // Thin ruby-amber mica end-window facing sample planchet
  const micaWindow = new THREE.Mesh(
    new THREE.CylinderGeometry(0.175, 0.175, 0.022, 26),
    palette.amberInsulator,
  );
  micaWindow.position.set(cx, LEAD_CASTLE_POS_3D.gmWindowY, 0);
  gmGroup.add(micaWindow);

  const gmTopFeedthrough = new THREE.Mesh(
    new THREE.CylinderGeometry(0.055, 0.08, 0.28, 18),
    palette.brass,
  );
  gmTopFeedthrough.position.set(cx, 2.08, 0);
  gmGroup.add(gmTopFeedthrough);

  tagPartGroup(gmGroup, "gm_end_window_tube");
  root.add(gmGroup);

  // 5. Coaxial BNC HV/Signal Cable from GM Tube to 7-Segment LED Scaler-Timer
  const bncCable = createCoaxialCable(
    [
      [cx, 2.2, 0],
      [0.36, 2.38, -0.18],
      [0.88, 1.56, -0.22],
      [1.15, 0.42, 0.56],
    ],
    0.028,
    0x0f172a,
  );
  tagPartGroup(bncCable, "bnc_coax_link");
  root.add(bncCable);

  // 6. 7-Segment Red LED Scaler-Timer Unit + Laptop Data Logger Workstation
  const scalerGroup = new THREE.Group();

  // 6a. Scaler-Timer benchtop chassis at x = 1.62
  const stWidth = 1.48;
  const stHeight = 1.05;
  const stDepth = 1.04;
  const scalerCase = new THREE.Mesh(
    new THREE.BoxGeometry(stWidth, stHeight, stDepth),
    new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.44, metalness: 0.56 }),
  );
  scalerCase.position.set(1.62, stHeight / 2, 0.02);
  scalerGroup.add(scalerCase);

  // Dark ruby filter bezel for 7-segment red LED counter
  const ledFilterWindow = new THREE.Mesh(
    new THREE.BoxGeometry(0.92, 0.34, 0.035),
    new THREE.MeshStandardMaterial({ color: 0x260505, roughness: 0.2, metalness: 0.25 }),
  );
  ledFilterWindow.position.set(1.48, 0.72, stDepth / 2 + 0.025);
  scalerGroup.add(ledFilterWindow);

  // Glowing 6-digit red 7-segment blocks
  const redDigitMat = new THREE.MeshStandardMaterial({
    color: 0xef4444,
    emissive: 0xef4444,
    emissiveIntensity: 1.35,
    roughness: 0.15,
  });
  for (let d = 0; d < 6; d++) {
    const dx = 1.12 + d * 0.14;
    const digitBlock = new THREE.Mesh(new THREE.BoxGeometry(0.092, 0.19, 0.012), redDigitMat);
    digitBlock.position.set(dx, 0.72, stDepth / 2 + 0.045);
    scalerGroup.add(digitBlock);
  }

  // HV rotary dial & Gate switches on Scaler front panel
  const hvDial = new THREE.Mesh(
    new THREE.CylinderGeometry(0.075, 0.085, 0.07, 20),
    palette.brass,
  );
  hvDial.rotation.x = Math.PI / 2;
  hvDial.position.set(2.14, 0.68, stDepth / 2 + 0.04);
  scalerGroup.add(hvDial);

  for (const [bx, col] of [
    [1.22, 0x22c55e],
    [1.42, 0xf59e0b],
    [1.62, 0xef4444],
  ] as const) {
    const pushBtn = new THREE.Mesh(
      new THREE.BoxGeometry(0.11, 0.07, 0.04),
      new THREE.MeshStandardMaterial({ color: col, roughness: 0.35 }),
    );
    pushBtn.position.set(bx, 0.34, stDepth / 2 + 0.035);
    scalerGroup.add(pushBtn);
  }

  const pulseLedMat = new THREE.MeshStandardMaterial({
    color: 0x22c55e,
    emissive: 0x4ade80,
    emissiveIntensity: 0.25,
    roughness: 0.18,
  });
  const pulseLed = new THREE.Mesh(new THREE.SphereGeometry(0.038, 14, 12), pulseLedMat);
  pulseLed.position.set(2.14, 0.9, stDepth / 2 + 0.035);
  scalerGroup.add(pulseLed);

  // 6b. USB Data Cable + Angled Laptop Data Logger Screen at x = 3.05
  const usbLink = createCoaxialCable(
    [
      [2.36, 0.28, 0.12],
      [2.56, 0.12, 0.26],
      [2.74, 0.09, 0.28],
    ],
    0.018,
    0x0284c7,
  );
  scalerGroup.add(usbLink);

  const laptopPivot = new THREE.Group();
  laptopPivot.position.set(3.08, 0.02, 0.24);
  laptopPivot.rotation.y = -0.32;

  const laptopBase = new THREE.Mesh(
    new THREE.BoxGeometry(1.06, 0.045, 0.74),
    palette.stainlessSteel,
  );
  laptopBase.position.y = 0.025;
  laptopPivot.add(laptopBase);

  const keyboardPad = new THREE.Mesh(
    new THREE.BoxGeometry(0.88, 0.012, 0.38),
    palette.darkAnodized,
  );
  keyboardPad.position.set(0, 0.05, -0.04);
  laptopPivot.add(keyboardPad);

  const lidGroup = new THREE.Group();
  lidGroup.position.set(0, 0.045, -0.35);
  lidGroup.rotation.x = -0.28;

  const lidChassis = new THREE.Mesh(
    new THREE.BoxGeometry(1.06, 0.7, 0.032),
    palette.darkAnodized,
  );
  lidChassis.position.y = 0.35;
  lidGroup.add(lidChassis);

  const loggerScreenMat = new THREE.MeshStandardMaterial({
    color: 0x082f49,
    emissive: 0x0ea5e9,
    emissiveIntensity: 0.72,
    roughness: 0.16,
  });
  const loggerScreen = new THREE.Mesh(new THREE.PlaneGeometry(0.96, 0.6), loggerScreenMat);
  loggerScreen.position.set(0, 0.35, 0.019);
  lidGroup.add(loggerScreen);

  laptopPivot.add(lidGroup);
  scalerGroup.add(laptopPivot);

  tagPartGroup(scalerGroup, "scaler_timer_unit");
  root.add(scalerGroup);

  // 7. InstancedMesh Particle Pool for Sample Gammas/IC-Electrons & Cosmic Rays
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

  const explodedController = createExplodedRigController(
    root,
    partGroups,
    BA137M_SCALER_COMPONENTS,
  );

  return {
    root,

    updateFromState(data) {
      // Syringe plunger & elution droplet animation into receiving dish
      const eluting = data.elutionAnimSec > 0;
      syringePlunger.position.y = eluting
        ? 2.06 + 0.18 * (data.elutionAnimSec / 0.9)
        : 2.24;
      dropMesh.visible = eluting;
      if (eluting) {
        const frac = 1 - data.elutionAnimSec / 0.9;
        dropMesh.position.set(-2.18, 0.72 - frac * 0.52, 0);
      }

      // Sample planchet activity glow
      sampleLiquid.visible = data.samplePlaced;
      sampleLiquidMat.emissiveIntensity = Math.min(
        1.15,
        0.18 + (data.currentNetBq / 180) * 0.78,
      );

      // Scaler pulse LED & 7-segment intensity flash
      pulseLedMat.emissiveIntensity = data.pulseFlashSec > 0 ? 1.85 : 0.2;
      redDigitMat.emissiveIntensity = data.pulseFlashSec > 0 ? 1.65 : 1.25;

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

    setExploded(amount) {
      explodedController.setExploded(amount);
      const amt = explodedController.getAmount();
      // Fan out interlocking V-joint lead castle rings vertically
      fullCastleRings.children.forEach((child, idx) => {
        const ringIdx = Math.floor(idx / 2);
        child.position.y = fullChildBaseY[idx] + ringIdx * 0.14 * amt;
      });
      cutawayCastleRings.children.forEach((child, idx) => {
        const ringIdx = Math.floor(idx / 2);
        child.position.y = cutChildBaseY[idx] + ringIdx * 0.14 * amt;
      });
      castleCap.position.y = castleCapBaseY + 0.72 * amt;
    },

    setSelectedPart(partId) {
      for (const [id, grp] of Object.entries(partGroups)) {
        const selected = id === partId;
        grp.traverse((obj) => {
          if (obj instanceof THREE.Mesh && obj.material instanceof THREE.MeshStandardMaterial) {
            if (
              obj === sampleLiquid ||
              obj === pulseLed ||
              obj === dropMesh ||
              obj === loggerScreen ||
              obj.material === redDigitMat
            ) {
              return;
            }
            obj.material.emissive.setHex(selected ? 0x075985 : 0x000000);
            obj.material.emissiveIntensity = selected ? 0.55 : 0;
          }
        });
      }
    },
  };
}
