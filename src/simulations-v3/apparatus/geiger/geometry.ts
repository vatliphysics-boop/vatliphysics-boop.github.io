/**
 * Three.js 3D geometry orchestrator for the Geiger–Müller counter apparatus (Hình 23.2 SGK Vật lí 12, trang 105).
 * Supports cutaway toggle and full Exploded View (`setExploded`) separating protective mesh cap,
 * thin mica end-window, cylindrical cathode shell, central tungsten anode wire, BNC coaxial cable,
 * and electronic scaler counter.
 */

import * as THREE from "three";
import { createExplodedRigController } from "../../core/hardware-primitives";
import type { ApparatusComponent } from "../../core/types";
import type { GeigerMeasurementStatus } from "./parts";
import {
  createGeigerCounterScreen,
  createGeigerTimerScreen,
  type GeigerScreenDrawState,
} from "./geiger-screens";
import {
  addHitBox,
  addPos,
  buildGmTube,
  buildOpticalBenchBase,
  buildSampleHolder,
  buildSignalCable,
  buildSignalConnectors,
  stdMat,
} from "./geiger-subassemblies";

export interface BuiltGeigerComponent {
  readonly id: string;
  readonly mesh: THREE.Group;
  readonly originalPosition: THREE.Vector3;
}

export interface GeigerLiveVisualHandles {
  readonly components: Map<string, BuiltGeigerComponent>;
  readonly benchBase: THREE.Group;
  readonly cableCurve: THREE.CatmullRomCurve3;
  readonly ionizationGlow: THREE.Mesh;
  readonly signalPulseBead: THREE.Mesh;
  readonly counterLedMesh: THREE.Mesh;
  readonly upperCathodeCover: THREE.Mesh;
  setCutaway: (cutaway: boolean) => void;
  setExploded: (amount: number) => void;
  getExploded: () => number;
  updateReadoutScreens: (params: {
    pulses: number;
    elapsedSec: number;
    durationSec: number;
    status: GeigerMeasurementStatus;
    pulseProgress: number | null;
  }) => void;
  disposeLiveTextures: () => void;
}

export function buildGeigerApparatus(
  registry: readonly ApparatusComponent[],
): GeigerLiveVisualHandles {
  const components = new Map<string, BuiltGeigerComponent>();
  const benchBase = buildOpticalBenchBase();

  let screenState: GeigerScreenDrawState = {
    pulses: 0,
    elapsedSec: 0,
    durationSec: 5,
    status: "idle",
    pulseFlashing: false,
  };

  const counterScreen = createGeigerCounterScreen(() => screenState);
  const timerScreen = createGeigerTimerScreen(() => screenState);

  const counterGroup = new THREE.Group();
  counterGroup.position.set(3.45, -0.08, 0);
  const frontPanelMat = stdMat(0x1e293b, 0.42, 0.46);
  counterGroup.add(new THREE.Mesh(new THREE.BoxGeometry(4.6, 2.35, 2.75), stdMat(0x7f1d1d, 0.35, 0.4)));
  addPos(counterGroup, new THREE.Mesh(new THREE.BoxGeometry(4.32, 2.05, 0.08), frontPanelMat), 0, 0, 1.38);
  addPos(counterGroup, new THREE.Mesh(new THREE.PlaneGeometry(2.68, 1.34), counterScreen.material), -0.62, 0.14, 1.44);
  addPos(counterGroup, new THREE.Mesh(new THREE.BoxGeometry(1.12, 1.28, 0.06), stdMat(0xe2e8f0, 0.55, 0.32)), 1.46, 0.16, 1.43);

  const hvDial = addPos(counterGroup, new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.18, 0.14, 20), stdMat(0xd4a44c, 0.85, 0.24)), 0.98, -0.68, 1.45);
  hvDial.rotation.x = Math.PI / 2;

  const slotMat = new THREE.MeshBasicMaterial({ color: 0x0f172a });
  for (let row = -2; row <= 2; row++) {
    addPos(counterGroup, new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.08, 0.08), slotMat), 1.46, 0.16 + row * 0.2, 1.44);
  }

  const counterLedMesh = addPos(
    counterGroup,
    new THREE.Mesh(
      new THREE.SphereGeometry(0.11, 16, 16),
      new THREE.MeshStandardMaterial({ color: 0x22c55e, emissive: 0x14532d, emissiveIntensity: 0.25, roughness: 0.2 }),
    ),
    1.68,
    -0.68,
    1.44,
  );

  for (const fx of [-1.9, 1.9]) {
    for (const fz of [-1.05, 1.05]) {
      addPos(counterGroup, new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.22, 0.18, 16), frontPanelMat), fx, -1.25, fz);
    }
  }
  addHitBox(counterGroup, [4.8, 2.55, 2.95]);

  const timerGroup = new THREE.Group();
  timerGroup.position.set(3.45, 1.68, -0.08);
  timerGroup.add(new THREE.Mesh(new THREE.BoxGeometry(3.15, 1.05, 1.75), stdMat(0x0f172a, 0.52, 0.34)));
  const bridgeMat = stdMat(0xd4a44c, 0.82, 0.24);
  for (const bx of [-0.9, 0.9]) {
    addPos(timerGroup, new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.28, 18), bridgeMat), bx, -0.56, 0.25);
  }
  addPos(timerGroup, new THREE.Mesh(new THREE.PlaneGeometry(2.75, 0.84), timerScreen.material), 0, 0.02, 0.89);
  addHitBox(timerGroup, [3.35, 1.25, 1.95]);

  const sampleHolderGroup = buildSampleHolder();
  const gmBuilt = buildGmTube();
  const connectorsGroup = buildSignalConnectors();
  const cableBuilt = buildSignalCable();

  const rawMap: Record<string, THREE.Group> = {
    "sample-holder": sampleHolderGroup,
    "gm-tube": gmBuilt.group,
    "signal-connectors": connectorsGroup,
    "signal-cable": cableBuilt.group,
    "counter-display": counterGroup,
    "timer-unit": timerGroup,
  };

  for (const comp of registry) {
    const mesh = rawMap[comp.id] ?? new THREE.Group();
    mesh.name = comp.id;
    components.set(comp.id, { id: comp.id, mesh, originalPosition: mesh.position.clone() });
  }

  const explodedRig = createExplodedRigController(benchBase, rawMap, registry);

  return {
    components,
    benchBase,
    cableCurve: cableBuilt.curve,
    ionizationGlow: gmBuilt.ionizationGlow,
    signalPulseBead: cableBuilt.pulseBead,
    counterLedMesh,
    upperCathodeCover: gmBuilt.upperCathodeCover,
    setCutaway: (cutaway: boolean) => {
      gmBuilt.upperCathodeCover.visible = !cutaway;
    },
    setExploded: (amount: number) => {
      const a = Math.max(0, Math.min(1, Number.isFinite(amount) ? amount : 0));
      explodedRig.setExploded(a);
      gmBuilt.protectiveMeshCap.position.set(-1.66 - 1.18 * a, 0, 0);
      gmBuilt.micaEndWindow.position.set(-1.53 - 0.65 * a, 0, 0);
      gmBuilt.cathodeShellGroup.position.set(0, 0.44 * a, -0.32 * a);
      gmBuilt.tungstenAnodeGroup.position.set(0.92 * a, -0.06 * a, 0.32 * a);
    },
    getExploded: () => explodedRig.getAmount(),
    updateReadoutScreens: ({ pulses, elapsedSec, durationSec, status, pulseProgress }) => {
      const pulseFlashing = pulseProgress !== null;
      if (
        screenState.pulses !== pulses ||
        Math.abs(screenState.elapsedSec - elapsedSec) >= 0.04 ||
        screenState.durationSec !== durationSec ||
        screenState.status !== status ||
        screenState.pulseFlashing !== pulseFlashing
      ) {
        screenState = { pulses, elapsedSec, durationSec, status, pulseFlashing };
        counterScreen.refresh();
        timerScreen.refresh();
      }

      const glowMat = gmBuilt.ionizationGlow.material as THREE.MeshBasicMaterial;
      const beadMat = cableBuilt.pulseBead.material as THREE.MeshBasicMaterial;
      const ledMat = counterLedMesh.material as THREE.MeshStandardMaterial;

      if (pulseProgress !== null) {
        const fade = Math.max(0, 1 - pulseProgress);
        glowMat.opacity = 0.55 * fade;
        gmBuilt.avalancheCones.traverse((obj) => {
          if (obj instanceof THREE.Mesh && obj.material instanceof THREE.MeshBasicMaterial) {
            obj.material.opacity = 0.72 * fade;
          }
        });
        beadMat.opacity = 0.95;
        cableBuilt.pulseBead.position.copy(
          cableBuilt.curve.getPoint(Math.min(1, Math.max(0, pulseProgress))),
        );
        ledMat.emissive.setHex(0x4ade80);
        ledMat.emissiveIntensity = 1.4 * fade + 0.3;
      } else {
        glowMat.opacity = 0;
        gmBuilt.avalancheCones.traverse((obj) => {
          if (obj instanceof THREE.Mesh && obj.material instanceof THREE.MeshBasicMaterial) {
            obj.material.opacity = 0;
          }
        });
        beadMat.opacity = 0;
        ledMat.emissive.setHex(0x14532d);
        ledMat.emissiveIntensity = 0.25;
      }
    },
    disposeLiveTextures: () => {
      counterScreen.dispose();
      timerScreen.dispose();
    },
  };
}
