/**
 * Three.js 3D scene & continuous InstancedMesh multi-particle dispersion beam builder
 * for the Radiation Field Deflection & Cloud Chamber Apparatus (< 420 lines).
 */

import * as THREE from "three";
import {
  createInstancedParticlePool,
  createOpticalBench,
  disposeObject3DDeep,
  tagPartGroup,
} from "../../core/hardware-primitives";
import type { BuiltV3Scene } from "../../core/webgl-stage";
import {
  computePhosphorScreenX,
  computeRadiationFieldTrajectory,
  getRadiationSpeciesMeta,
  getTransmissionFactor,
  RADIATION_ABSORBER_X,
  sampleDispersionBeamParticle,
  type AbsorberMaterial,
  type FieldPolarity,
  type FieldRegionMode,
  type RadiationSpecies,
} from "../../physics/radiation-field-engine";
import type { BeamSelectionMode } from "./parts";

export interface RadiationFieldSceneSyncState {
  readonly beamSelection: BeamSelectionMode;
  readonly fieldMode: FieldRegionMode;
  readonly polarity: FieldPolarity;
  readonly absorber: AbsorberMaterial;
  readonly showCondensation: boolean;
  readonly showExplanatoryModel: boolean;
}

export interface RadiationFieldSceneRig {
  readonly built: BuiltV3Scene;
  readonly syncState: (next: RadiationFieldSceneSyncState) => void;
}

const SPECIES_COLORS: Readonly<Record<RadiationSpecies, THREE.Color>> = {
  alpha: new THREE.Color(0xfb923c),
  beta_minus: new THREE.Color(0x38bdf8),
  beta_plus: new THREE.Color(0xfb7185),
  gamma: new THREE.Color(0x4ade80),
};
const DROPLET_WHITE = new THREE.Color(0xe2e8f0);
const DROPLET_GAMMA = new THREE.Color(0xbbf7d0);

function addAt(parent: THREE.Object3D, mesh: THREE.Object3D, x: number, y: number, z: number) {
  mesh.position.set(x, y, z);
  parent.add(mesh);
  return mesh;
}

export function createRadiationFieldSceneRig(
  initial: RadiationFieldSceneSyncState,
): RadiationFieldSceneRig {
  const root = new THREE.Group();
  let current = initial;
  let selectedPartId: string | null = null;

  root.add(createOpticalBench(12.8, 5.2, -2.85));

  addAt(
    root,
    new THREE.Mesh(
      new THREE.BoxGeometry(9.2, 0.16, 3.3),
      new THREE.MeshStandardMaterial({ color: 0x0b1324, roughness: 0.68, metalness: 0.22 }),
    ),
    0.35,
    -2.74,
    0,
  );

  const chamberHood = addAt(
    root,
    new THREE.Mesh(
      new THREE.BoxGeometry(9.2, 5.3, 3.3),
      new THREE.MeshPhysicalMaterial({ color: 0xbae6fd, transparent: true, opacity: 0.14, roughness: 0.08, depthWrite: false }),
    ),
    0.35,
    -0.05,
    0,
  );
  addAt(
    root,
    new THREE.LineSegments(
      new THREE.EdgesGeometry(new THREE.BoxGeometry(9.22, 5.32, 3.32)),
      new THREE.LineBasicMaterial({ color: 0x334155 }),
    ),
    0.35,
    -0.05,
    0,
  );

  // 1. Cutaway Lead Collimator Pig
  const pigGroup = new THREE.Group();
  pigGroup.position.set(-5.25, 0, 0);
  const leadLowerMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.62, metalness: 0.56, side: THREE.DoubleSide });
  const pigLower = new THREE.Mesh(new THREE.CylinderGeometry(0.72, 0.72, 1.55, 28, 1, false, Math.PI * 0.15, Math.PI * 1.7), leadLowerMat);
  pigLower.rotation.z = Math.PI / 2;
  pigGroup.add(pigLower);

  const pigUpperCutaway = new THREE.Mesh(new THREE.CylinderGeometry(0.725, 0.725, 1.55, 20, 1, false, -Math.PI * 0.15, Math.PI * 0.3), leadLowerMat.clone());
  pigUpperCutaway.rotation.z = Math.PI / 2;
  pigGroup.add(pigUpperCutaway);

  const sourceCapsule = addAt(
    pigGroup,
    new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.34, 18), new THREE.MeshStandardMaterial({ color: 0xf97316, emissive: 0xc2410c, emissiveIntensity: 0.75 })),
    -0.22,
    0,
    0,
  );
  sourceCapsule.rotation.z = Math.PI / 2;

  const boreChannel = addAt(pigGroup, new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.92, 16), new THREE.MeshBasicMaterial({ color: 0xfef08a })), 0.36, 0, 0);
  boreChannel.rotation.z = Math.PI / 2;
  addAt(pigGroup, new THREE.Mesh(new THREE.BoxGeometry(1.1, 2.15, 1.15), new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.5, metalness: 0.6 })), 0, -1.75, 0);
  tagPartGroup(pigGroup, "lead-collimator-pig");
  root.add(pigGroup);

  // 2. HV Parallel Capacitor Plates (±U)
  const capGroup = new THREE.Group();
  const topPlateMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, metalness: 0.48, roughness: 0.3 });
  const botPlateMat = new THREE.MeshStandardMaterial({ color: 0x2563eb, metalness: 0.48, roughness: 0.3 });
  addAt(capGroup, new THREE.Mesh(new THREE.BoxGeometry(6.2, 0.2, 2.75), topPlateMat), 0, 2.48, 0);
  addAt(capGroup, new THREE.Mesh(new THREE.BoxGeometry(6.2, 0.2, 2.75), botPlateMat), 0, -2.48, 0);
  const standoffMat = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.34, metalness: 0.2 });
  for (const sx of [-2.4, 2.4]) {
    addAt(capGroup, new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.48, 14), standoffMat), sx, 2.8, 0);
    addAt(capGroup, new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.36, 14), standoffMat), sx, -2.72, 0);
  }
  tagPartGroup(capGroup, "hv-capacitor-plates");
  root.add(capGroup);

  // 3. Helmholtz Electromagnet Poles (N/S)
  const magGroup = new THREE.Group();
  const frontPoleMat = new THREE.MeshStandardMaterial({ color: 0xb91c1c, transparent: true, opacity: 0.58, metalness: 0.42, roughness: 0.3 });
  const backPoleMat = new THREE.MeshStandardMaterial({ color: 0x1d4ed8, transparent: true, opacity: 0.68, metalness: 0.42, roughness: 0.3 });
  const coilMat = new THREE.MeshStandardMaterial({ color: 0xc26a2d, metalness: 0.8, roughness: 0.28 });

  const backPole = addAt(magGroup, new THREE.Mesh(new THREE.CylinderGeometry(2.25, 2.25, 0.44, 36), backPoleMat), 0, 0, -1.9);
  backPole.rotation.x = Math.PI / 2;
  addAt(magGroup, new THREE.Mesh(new THREE.TorusGeometry(2.35, 0.17, 14, 48), coilMat), 0, 0, -1.9);
  addAt(magGroup, new THREE.Mesh(new THREE.TorusGeometry(2.35, 0.17, 14, 48), coilMat), 0, 0, 1.9);
  addAt(magGroup, new THREE.Mesh(new THREE.TorusGeometry(2.12, 0.13, 12, 48), frontPoleMat), 0, 0, 1.82);
  tagPartGroup(magGroup, "electromagnet-poles");
  root.add(magGroup);

  // 4. Mechanical DPDT Polarity-Reversal Knife Switch
  const switchGroup = new THREE.Group();
  switchGroup.position.set(-3.4, -2.72, 1.95);
  switchGroup.add(new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.18, 0.92), new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.55, metalness: 0.3 })));
  const copperContactMat = new THREE.MeshStandardMaterial({ color: 0xd97706, metalness: 0.85, roughness: 0.22 });
  for (const cx of [-0.42, 0, 0.42]) {
    for (const cz of [-0.24, 0.24]) {
      addAt(switchGroup, new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.22, 0.12), copperContactMat), cx, 0.16, cz);
    }
  }
  const switchLeverPivot = new THREE.Group();
  switchLeverPivot.position.set(0, 0.2, 0);
  for (const cz of [-0.24, 0.24]) {
    addAt(switchLeverPivot, new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.05, 0.06), copperContactMat), 0.22, 0.12, cz);
  }
  const handleBar = addAt(switchLeverPivot, new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 0.68, 14), new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.35 })), 0.48, 0.18, 0);
  handleBar.rotation.x = Math.PI / 2;
  switchGroup.add(switchLeverPivot);
  tagPartGroup(switchGroup, "polarity-reversal-switch");
  root.add(switchGroup);

  // 5. Sliding Absorber Gate at x = 3.65
  const gateGroup = new THREE.Group();
  gateGroup.position.set(RADIATION_ABSORBER_X, 0, 0);
  const frameRailMat = new THREE.MeshStandardMaterial({ color: 0x64748b, metalness: 0.72, roughness: 0.34 });
  for (const gz of [-1.42, 1.42]) {
    addAt(gateGroup, new THREE.Mesh(new THREE.BoxGeometry(0.22, 5.2, 0.16), frameRailMat), 0, -0.1, gz);
  }
  const absorberSlabMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.4, metalness: 0.5 });
  const absorberSlab = new THREE.Mesh(new THREE.BoxGeometry(0.18, 4.4, 2.55), absorberSlabMat);
  gateGroup.add(absorberSlab);
  tagPartGroup(gateGroup, "sliding-absorber-gate");
  root.add(gateGroup);

  // 6. Curved ZnS Phosphor Detector Screen
  const screenGroup = new THREE.Group();
  const arcPts: THREE.Vector3[] = [];
  for (let i = 0; i <= 32; i++) {
    const y = -2.45 + (4.9 * i) / 32;
    arcPts.push(new THREE.Vector3(computePhosphorScreenX(y), y, 0));
  }
  const screenGeo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(arcPts), 36, 0.11, 12, false);
  screenGeo.scale(0.55, 1, 10.5);
  screenGroup.add(
    new THREE.Mesh(screenGeo, new THREE.MeshStandardMaterial({ color: 0x064e3b, emissive: 0x052e16, emissiveIntensity: 0.55, roughness: 0.35 })),
  );

  const spotAlpha = new THREE.Mesh(new THREE.SphereGeometry(0.16, 14, 14), new THREE.MeshBasicMaterial({ color: 0xfb923c, transparent: true, opacity: 0.9 }));
  const spotBetaMinus = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.82, 0.42), new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.72 }));
  const spotBetaPlus = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.82, 0.42), new THREE.MeshBasicMaterial({ color: 0xfb7185, transparent: true, opacity: 0.72 }));
  const spotGamma = new THREE.Mesh(new THREE.SphereGeometry(0.14, 14, 14), new THREE.MeshBasicMaterial({ color: 0x4ade80, transparent: true, opacity: 0.9 }));
  screenGroup.add(spotAlpha, spotBetaMinus, spotBetaPlus, spotGamma);
  tagPartGroup(screenGroup, "curved-phosphor-screen");
  root.add(screenGroup);

  // 7. Continuous InstancedMesh Beam + Droplets + Ideal Curves
  const beamPool = createInstancedParticlePool(240, 0.056, 0x38bdf8, 10);
  const dropletPool = createInstancedParticlePool(220, 0.055, 0xe2e8f0, 8);
  const idealOverlayGroup = new THREE.Group();
  root.add(beamPool.mesh, dropletPool.mesh, idealOverlayGroup);

  let targetLeverAngle = 0.44;
  let currentLeverAngle = 0.44;

  function zLane(sp: RadiationSpecies, mode: BeamSelectionMode): number {
    if (mode !== "all") return 0;
    return sp === "alpha" ? 0.26 : sp === "beta_minus" ? 0.09 : sp === "beta_plus" ? -0.09 : -0.26;
  }

  function rebuildStaticOverlays() {
    while (idealOverlayGroup.children.length > 0) {
      const ch = idealOverlayGroup.children[0];
      idealOverlayGroup.remove(ch);
      disposeObject3DDeep(ch);
    }

    const { beamSelection, fieldMode, polarity, absorber, showCondensation, showExplanatoryModel } = current;
    capGroup.visible = fieldMode === "electric";
    magGroup.visible = fieldMode === "magnetic";

    const topPos = polarity === "normal";
    topPlateMat.color.setHex(topPos ? 0xdc2626 : 0x2563eb);
    botPlateMat.color.setHex(topPos ? 0x2563eb : 0xdc2626);
    frontPoleMat.color.setHex(topPos ? 0xb91c1c : 0x1d4ed8);
    backPoleMat.color.setHex(topPos ? 0x1d4ed8 : 0xb91c1c);
    targetLeverAngle = topPos ? 0.44 : -0.44;

    if (absorber === "none") {
      absorberSlab.visible = false;
    } else {
      absorberSlab.visible = true;
      absorberSlab.scale.set(absorber === "paper" ? 0.35 : absorber === "aluminum" ? 0.95 : 2.6, 1, 1);
      absorberSlabMat.color.setHex(absorber === "paper" ? 0xf8fafc : absorber === "aluminum" ? 0x94a3b8 : 0x334155);
      absorberSlabMat.metalness = absorber === "paper" ? 0.05 : 0.68;
      absorberSlabMat.roughness = absorber === "paper" ? 0.88 : 0.34;
    }

    const activeSpecies: readonly RadiationSpecies[] =
      beamSelection === "all" ? (["alpha", "beta_minus", "beta_plus", "gamma"] as const) : [beamSelection];

    let dropIdx = 0;
    const spotVis: Record<RadiationSpecies, { visible: boolean; y: number; opacity: number }> = {
      alpha: { visible: false, y: 0, opacity: 0 },
      beta_minus: { visible: false, y: 0, opacity: 0 },
      beta_plus: { visible: false, y: 0, opacity: 0 },
      gamma: { visible: false, y: 0, opacity: 0 },
    };

    for (const sp of activeSpecies) {
      const traj = computeRadiationFieldTrajectory(sp, fieldMode, polarity, absorber);
      const meta = getRadiationSpeciesMeta(sp);
      const trans = getTransmissionFactor(sp, absorber);
      const zOff = zLane(sp, beamSelection);

      const endPt = traj.explanatoryPoints[traj.explanatoryPoints.length - 1];
      if (endPt && trans > 0 && !(sp === "alpha" && fieldMode === "none")) {
        spotVis[sp] = { visible: true, y: endPt.y, opacity: trans < 1 ? 0.45 : 0.86 };
      }

      if (showCondensation) {
        for (const d of traj.condensationDroplets) {
          if (dropIdx >= dropletPool.capacity) break;
          dropletPool.setParticle(dropIdx++, d.x, d.y, d.z + zOff, d.radius / 0.055, sp === "gamma" ? DROPLET_GAMMA : DROPLET_WHITE);
        }
      }

      if (showExplanatoryModel && traj.explanatoryPoints.length >= 2) {
        const pts = traj.explanatoryPoints.map((p) => new THREE.Vector3(p.x, p.y, p.z + zOff));
        idealOverlayGroup.add(
          new THREE.Mesh(
            new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 44, sp === "alpha" ? 0.062 : 0.042, 8, false),
            new THREE.MeshBasicMaterial({ color: new THREE.Color(meta.colorHex), transparent: true, opacity: trans === 0.22 ? 0.55 : 0.78 }),
          ),
        );
      }
    }

    dropletPool.hideFrom(dropIdx);
    dropletPool.commit(dropIdx);

    const placeSpot = (mesh: THREE.Mesh, spec: { visible: boolean; y: number; opacity: number }, sp: RadiationSpecies) => {
      mesh.visible = spec.visible;
      if (spec.visible) {
        mesh.position.set(computePhosphorScreenX(spec.y) - 0.05, spec.y, zLane(sp, beamSelection));
        (mesh.material as THREE.MeshBasicMaterial).opacity = spec.opacity;
      }
    };
    placeSpot(spotAlpha, spotVis.alpha, "alpha");
    placeSpot(spotBetaMinus, spotVis.beta_minus, "beta_minus");
    placeSpot(spotBetaPlus, spotVis.beta_plus, "beta_plus");
    placeSpot(spotGamma, spotVis.gamma, "gamma");
  }

  function applySelectionHighlight(partId: string | null) {
    selectedPartId = partId;
    const partGroups: readonly [string, THREE.Group][] = [
      ["lead-collimator-pig", pigGroup],
      ["hv-capacitor-plates", capGroup],
      ["electromagnet-poles", magGroup],
      ["polarity-reversal-switch", switchGroup],
      ["sliding-absorber-gate", gateGroup],
      ["curved-phosphor-screen", screenGroup],
    ];
    for (const [id, grp] of partGroups) {
      const isSel = id === selectedPartId;
      grp.traverse((obj) => {
        if (!(obj instanceof THREE.Mesh) || !(obj.material instanceof THREE.MeshStandardMaterial)) return;
        const mat = obj.material;
        if (mat.userData.baseEmissive === undefined) {
          mat.userData.baseEmissive = mat.emissive.getHex();
          mat.userData.baseIntensity = mat.emissiveIntensity;
        }
        mat.emissive.setHex(isSel ? 0x0ea5e9 : (mat.userData.baseEmissive as number));
        mat.emissiveIntensity = isSel ? 0.45 : (mat.userData.baseIntensity as number);
      });
    }
  }

  rebuildStaticOverlays();

  const built: BuiltV3Scene = {
    root,
    setCutaway: (enabled: boolean) => {
      pigUpperCutaway.visible = !enabled;
      chamberHood.visible = !enabled;
    },
    setSelectedPart: applySelectionHighlight,
    onFrame: (dt: number, elapsedSec: number) => {
      currentLeverAngle = THREE.MathUtils.lerp(currentLeverAngle, targetLeverAngle, 1 - Math.exp(-10 * Math.max(dt, 0.008)));
      switchLeverPivot.rotation.z = currentLeverAngle;

      const activeSpecies: readonly RadiationSpecies[] =
        current.beamSelection === "all" ? (["alpha", "beta_minus", "beta_plus", "gamma"] as const) : [current.beamSelection];

      const perSpecies = Math.floor(beamPool.capacity / activeSpecies.length);
      let idx = 0;

      for (let sIdx = 0; sIdx < activeSpecies.length; sIdx++) {
        const sp = activeSpecies[sIdx];
        const speed = sp === "alpha" ? 0.44 : sp === "gamma" ? 0.92 : 0.72;
        const baseZ = zLane(sp, current.beamSelection);
        const pScale = sp === "alpha" ? 1.38 : sp === "gamma" ? 0.85 : 0.96;

        for (let k = 0; k < perSpecies; k++) {
          const phase = (k / perSpecies + elapsedSec * speed + sIdx * 0.17) % 1;
          const fanUnit = (k % 9) / 8;
          const energyFactor = sp === "beta_minus" || sp === "beta_plus" ? 0.74 + fanUnit * 0.62 : 0.97 + fanUnit * 0.06;
          const pt = sampleDispersionBeamParticle({
            species: sp,
            fieldMode: current.fieldMode,
            polarity: current.polarity,
            absorber: current.absorber,
            progress: phase,
            energyFactor,
            transmissionRoll: ((k * 37 + 11) % 100) / 100,
            zOffset: baseZ + ((k % 5) - 2) * 0.032,
          });
          beamPool.setParticle(idx++, pt.x, pt.y, pt.z, pScale, SPECIES_COLORS[sp]);
        }
      }

      beamPool.hideFrom(idx);
      beamPool.commit(idx);
    },
  };

  return {
    built,
    syncState: (next: RadiationFieldSceneSyncState) => {
      current = next;
      rebuildStaticOverlays();
    },
  };
}
