/**
 * Three.js 3D scene & continuous InstancedMesh multi-particle dispersion beam orchestrator
 * for the Radiation Field Deflection & Cloud Chamber Apparatus (< 260 lines).
 */

import * as THREE from "three";
import {
  createExplodedRigController,
  createInstancedParticlePool,
  createOpticalBench,
  disposeObject3DDeep,
} from "../../core/hardware-primitives";
import type { BuiltV3Scene } from "../../core/webgl-stage";
import {
  computePhosphorScreenX,
  computeRadiationFieldTrajectory,
  getRadiationSpeciesMeta,
  getTransmissionFactor,
  sampleDispersionBeamParticle,
  type AbsorberMaterial,
  type FieldPolarity,
  type FieldRegionMode,
  type RadiationSpecies,
} from "../../physics/radiation-field-engine";
import { RADIATION_FIELD_COMPONENTS, type BeamSelectionMode } from "./parts";
import { buildRadiationFieldHardware } from "./radiation-field-subassemblies";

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

export function createRadiationFieldSceneRig(
  initial: RadiationFieldSceneSyncState,
): RadiationFieldSceneRig {
  const root = new THREE.Group();
  let current = initial;
  let selectedPartId: string | null = null;

  root.add(createOpticalBench(13.2, 5.4, -2.85));
  const hw = buildRadiationFieldHardware(root);

  const beamPool = createInstancedParticlePool(240, 0.056, 0x38bdf8, 10);
  const dropletPool = createInstancedParticlePool(220, 0.055, 0xe2e8f0, 8);
  const idealOverlayGroup = new THREE.Group();
  root.add(beamPool.mesh, dropletPool.mesh, idealOverlayGroup);

  const explodedRig = createExplodedRigController(
    root,
    {
      "lead-collimator-pig": hw.pigGroup,
      "hv-capacitor-plates": hw.capGroup,
      "electromagnet-poles": hw.magGroup,
      "polarity-reversal-switch": hw.switchGroup,
      "sliding-absorber-gate": hw.gateGroup,
      "curved-phosphor-screen": hw.screenGroup,
    },
    RADIATION_FIELD_COMPONENTS,
  );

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
    hw.capGroup.visible = fieldMode === "electric";
    hw.magGroup.visible = fieldMode === "magnetic";

    const topPos = polarity === "normal";
    hw.topPlateMat.color.setHex(topPos ? 0xdc2626 : 0x2563eb);
    hw.botPlateMat.color.setHex(topPos ? 0x2563eb : 0xdc2626);
    hw.redPostMat.color.setHex(topPos ? 0xef4444 : 0x0f172a);
    hw.blackPostMat.color.setHex(topPos ? 0x0f172a : 0xef4444);
    hw.frontPoleMat.color.setHex(topPos ? 0xb91c1c : 0x1d4ed8);
    hw.backPoleMat.color.setHex(topPos ? 0x1d4ed8 : 0xb91c1c);
    targetLeverAngle = topPos ? 0.44 : -0.44;

    if (absorber === "none") {
      hw.absorberSlab.visible = false;
    } else {
      hw.absorberSlab.visible = true;
      hw.absorberSlab.scale.set(absorber === "paper" ? 0.35 : absorber === "aluminum" ? 0.95 : 2.6, 1, 1);
      hw.absorberSlabMat.color.setHex(absorber === "paper" ? 0xf8fafc : absorber === "aluminum" ? 0xcbd5e1 : 0x334155);
      hw.absorberSlabMat.metalness = absorber === "paper" ? 0.04 : absorber === "aluminum" ? 0.85 : 0.56;
      hw.absorberSlabMat.roughness = absorber === "paper" ? 0.9 : absorber === "aluminum" ? 0.28 : 0.62;
    }

    const activeSpecies: readonly RadiationSpecies[] =
      beamSelection === "all"
        ? (["alpha", "beta_minus", "beta_plus", "gamma"] as const)
        : [beamSelection];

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
        spotVis[sp] = { visible: true, y: endPt.y, opacity: trans < 1 ? 0.45 : 0.88 };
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
    placeSpot(hw.spotAlpha, spotVis.alpha, "alpha");
    placeSpot(hw.spotBetaMinus, spotVis.beta_minus, "beta_minus");
    placeSpot(hw.spotBetaPlus, spotVis.beta_plus, "beta_plus");
    placeSpot(hw.spotGamma, spotVis.gamma, "gamma");
  }

  function applySelectionHighlight(partId: string | null) {
    selectedPartId = partId;
    const partGroups: readonly [string, THREE.Group][] = [
      ["lead-collimator-pig", hw.pigGroup],
      ["hv-capacitor-plates", hw.capGroup],
      ["electromagnet-poles", hw.magGroup],
      ["polarity-reversal-switch", hw.switchGroup],
      ["sliding-absorber-gate", hw.gateGroup],
      ["curved-phosphor-screen", hw.screenGroup],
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
      hw.pigUpperCutaway.visible = !enabled;
      hw.chamberHoodGroup.visible = !enabled;
    },
    setExploded: (amount: number) => {
      explodedRig.setExploded(amount);
    },
    setSelectedPart: applySelectionHighlight,
    onFrame: (dt: number, elapsedSec: number) => {
      currentLeverAngle = THREE.MathUtils.lerp(
        currentLeverAngle,
        targetLeverAngle,
        1 - Math.exp(-10 * Math.max(dt, 0.008)),
      );
      hw.switchLeverPivot.rotation.z = currentLeverAngle;

      const activeSpecies: readonly RadiationSpecies[] =
        current.beamSelection === "all"
          ? (["alpha", "beta_minus", "beta_plus", "gamma"] as const)
          : [current.beamSelection];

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
          const energyFactor =
            sp === "beta_minus" || sp === "beta_plus"
              ? 0.74 + fanUnit * 0.62
              : 0.97 + fanUnit * 0.06;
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
