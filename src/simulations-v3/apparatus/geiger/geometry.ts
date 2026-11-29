/**
 * Three.js 3D geometry builder for the Geiger–Müller counter apparatus (Hình 23.2 SGK Vật lí 12, trang 105).
 */

import * as THREE from "three";
import type { ApparatusComponent } from "../../core/types";
import type { GeigerMeasurementStatus } from "./parts";
import {
  createGeigerCounterScreen,
  createGeigerTimerScreen,
  type GeigerScreenDrawState,
} from "./geiger-screens";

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
  updateReadoutScreens: (params: {
    pulses: number;
    elapsedSec: number;
    durationSec: number;
    status: GeigerMeasurementStatus;
    pulseProgress: number | null;
  }) => void;
  disposeLiveTextures: () => void;
}

function addHitBox(group: THREE.Group, size: [number, number, number], center: [number, number, number] = [0, 0, 0]) {
  const hitMesh = new THREE.Mesh(
    new THREE.BoxGeometry(size[0], size[1], size[2]),
    new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, depthWrite: false }),
  );
  hitMesh.position.set(center[0], center[1], center[2]);
  hitMesh.userData.isHitVolume = true;
  group.add(hitMesh);
}

function stdMat(color: number, metalness = 0.5, roughness = 0.35, side?: THREE.Side) {
  return new THREE.MeshStandardMaterial({ color, metalness, roughness, ...(side ? { side } : {}) });
}

function addPos(group: THREE.Group, mesh: THREE.Mesh, x: number, y: number, z: number): THREE.Mesh {
  mesh.position.set(x, y, z);
  group.add(mesh);
  return mesh;
}

function buildOpticalBenchBase(): THREE.Group {
  const g = new THREE.Group();
  addPos(g, new THREE.Mesh(new THREE.BoxGeometry(16.4, 0.36, 7.2), stdMat(0x111827, 0.15, 0.85)), 0, -1.58, 0);
  addPos(g, new THREE.Mesh(new THREE.BoxGeometry(7.0, 0.24, 1.05), stdMat(0x334155, 0.75, 0.45)), -4.15, -1.28, 0);
  const tickMat = new THREE.MeshBasicMaterial({ color: 0x94a3b8 });
  for (let x = -7.2; x <= -1.0; x += 0.5) {
    addPos(g, new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.02, 0.25), tickMat), x, -1.15, 0.38);
  }
  return g;
}

function buildSampleHolder(): THREE.Group {
  const g = new THREE.Group();
  g.position.set(-6.25, 0, 0);
  const standMat = stdMat(0x475569, 0.72, 0.32);
  const brassMat = stdMat(0xd97706, 0.78, 0.26);

  addPos(g, new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.34, 1.25), standMat), 0, -1.02, 0);
  const screw = addPos(g, new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.26, 16), brassMat), 0, -1.02, 0.72);
  screw.rotation.x = Math.PI / 2;
  addPos(g, new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 1.35, 20), standMat), 0, -0.25, 0);
  addPos(g, new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.76, 0.82), brassMat), 0, 0.38, 0);

  const disc = addPos(g, new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.18, 28), stdMat(0xfacc15, 0.2, 0.4)), 0.31, 0.38, 0);
  disc.rotation.z = Math.PI / 2;

  const activeCore = addPos(
    g,
    new THREE.Mesh(
      new THREE.CylinderGeometry(0.13, 0.13, 0.06, 20),
      new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0x7f1d1d, emissiveIntensity: 0.45, roughness: 0.3 }),
    ),
    0.39,
    0.38,
    0,
  );
  activeCore.rotation.z = Math.PI / 2;
  addHitBox(g, [1.4, 2.3, 1.5], [0.05, -0.2, 0]);
  return g;
}

function buildGmTube(): { group: THREE.Group; ionizationGlow: THREE.Mesh; upperCathodeCover: THREE.Mesh } {
  const g = new THREE.Group();
  g.position.set(-3.05, 0.38, 0);

  const cathodeMat = stdMat(0x1e293b, 0.82, 0.25, THREE.DoubleSide);
  const mountMat = stdMat(0x64748b, 0.68, 0.35);
  const anodeMat = new THREE.MeshStandardMaterial({
    color: 0xef4444,
    emissive: 0x991b1b,
    emissiveIntensity: 0.35,
    metalness: 0.65,
    roughness: 0.2,
  });

  const lowerShell = new THREE.Mesh(
    new THREE.CylinderGeometry(0.56, 0.56, 3.1, 32, 1, true, Math.PI * 0.2, Math.PI * 1.6),
    cathodeMat,
  );
  lowerShell.rotation.z = Math.PI / 2;
  g.add(lowerShell);

  const upperCathodeCover = new THREE.Mesh(
    new THREE.CylinderGeometry(0.562, 0.562, 3.1, 24, 1, true, -Math.PI * 0.2, Math.PI * 0.4),
    cathodeMat.clone(),
  );
  upperCathodeCover.rotation.z = Math.PI / 2;
  upperCathodeCover.visible = false;
  g.add(upperCathodeCover);

  const inspectionGlass = new THREE.Mesh(
    new THREE.CylinderGeometry(0.545, 0.545, 2.9, 28, 1, false),
    new THREE.MeshPhysicalMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.3, roughness: 0.12, depthWrite: false }),
  );
  inspectionGlass.rotation.z = Math.PI / 2;
  g.add(inspectionGlass);

  const frontBezel = addPos(g, new THREE.Mesh(new THREE.TorusGeometry(0.56, 0.065, 14, 32), mountMat), -1.55, 0, 0);
  frontBezel.rotation.y = Math.PI / 2;

  const micaMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, transparent: true, opacity: 0.78, roughness: 0.22 });
  const micaWindow = addPos(g, new THREE.Mesh(new THREE.CylinderGeometry(0.52, 0.52, 0.04, 28), micaMat), -1.53, 0, 0);
  micaWindow.rotation.z = Math.PI / 2;

  const rearCap = addPos(g, new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.52, 0.24, 28), cathodeMat), 1.56, 0, 0);
  rearCap.rotation.z = Math.PI / 2;

  const anodeWire = addPos(g, new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 2.95, 14), anodeMat), 0.02, 0, 0);
  anodeWire.rotation.z = Math.PI / 2;
  addPos(g, new THREE.Mesh(new THREE.SphereGeometry(0.065, 14, 14), anodeMat), -1.42, 0, 0);

  const cradleRing = addPos(g, new THREE.Mesh(new THREE.TorusGeometry(0.6, 0.06, 12, 32), mountMat), -0.15, 0, 0);
  cradleRing.rotation.y = Math.PI / 2;
  addPos(g, new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 1.02, 18), mountMat), -0.15, -0.98, 0);
  addPos(g, new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.3, 1.2), mountMat), -0.15, -1.4, 0);

  const ionizationGlow = new THREE.Mesh(
    new THREE.CylinderGeometry(0.42, 0.42, 2.65, 24),
    new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0, depthWrite: false }),
  );
  ionizationGlow.rotation.z = Math.PI / 2;
  g.add(ionizationGlow);

  addHitBox(g, [3.4, 2.3, 1.4], [0, -0.45, 0]);
  return { group: g, ionizationGlow, upperCathodeCover };
}

function buildSignalConnectors(): THREE.Group {
  const g = new THREE.Group();
  const nickelMat = stdMat(0xe2e8f0, 0.88, 0.18);
  const goldPinMat = stdMat(0xfbbf24, 0.85, 0.2);
  const bootMat = stdMat(0x0ea5e9, 0.15, 0.45);

  const outSocket = addPos(g, new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.28, 22), nickelMat), -1.24, 0.38, 0);
  outSocket.rotation.z = Math.PI / 2;
  const outRing = addPos(g, new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.035, 10, 24), goldPinMat), -1.12, 0.38, 0);
  outRing.rotation.y = Math.PI / 2;
  const outBoot = addPos(g, new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.11, 0.32, 18), bootMat), -0.92, 0.38, 0);
  outBoot.rotation.z = Math.PI / 2;

  addPos(g, new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.46, 0.08), goldPinMat), 1.42, -0.35, 1.42);
  const inBarrel = addPos(g, new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.34, 22), nickelMat), 1.42, -0.35, 1.58);
  inBarrel.rotation.x = Math.PI / 2;
  const inBoot = addPos(g, new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, 0.3, 18), bootMat), 1.42, -0.35, 1.84);
  inBoot.rotation.x = Math.PI / 2;

  addHitBox(g, [0.95, 0.75, 0.75], [-1.08, 0.38, 0]);
  addHitBox(g, [0.85, 0.85, 0.9], [1.42, -0.35, 1.65]);
  return g;
}

function buildSignalCable(): { group: THREE.Group; curve: THREE.CatmullRomCurve3; pulseBead: THREE.Mesh } {
  const g = new THREE.Group();
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.78, 0.38, 0),
    new THREE.Vector3(-0.15, 0.32, 0.55),
    new THREE.Vector3(0.35, -0.55, 1.55),
    new THREE.Vector3(0.95, -0.62, 2.08),
    new THREE.Vector3(1.42, -0.35, 1.96),
  ]);

  g.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 56, 0.085, 14, false), stdMat(0x0f172a, 0.35, 0.42)));
  const stripeMat = stdMat(0x38bdf8, 0.5, 0.3);
  for (const t of [0.18, 0.38, 0.58, 0.78]) {
    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.095, 0.02, 8, 18), stripeMat);
    collar.position.copy(curve.getPoint(t));
    collar.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), curve.getTangent(t));
    g.add(collar);
  }

  const hitMesh = new THREE.Mesh(
    new THREE.TubeGeometry(curve, 24, 0.28, 8, false),
    new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false }),
  );
  hitMesh.userData.isHitVolume = true;
  g.add(hitMesh);

  const pulseBead = new THREE.Mesh(
    new THREE.SphereGeometry(0.17, 16, 16),
    new THREE.MeshBasicMaterial({ color: 0x4ade80, transparent: true, opacity: 0 }),
  );
  pulseBead.position.copy(curve.getPoint(0));
  g.add(pulseBead);
  return { group: g, curve, pulseBead };
}

export function buildGeigerApparatus(registry: readonly ApparatusComponent[]): GeigerLiveVisualHandles {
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
  const frontPanelMat = stdMat(0x1e293b, 0.35, 0.5);
  counterGroup.add(new THREE.Mesh(new THREE.BoxGeometry(4.6, 2.35, 2.75), stdMat(0x881b1b, 0.25, 0.42)));
  addPos(counterGroup, new THREE.Mesh(new THREE.BoxGeometry(4.32, 2.05, 0.08), frontPanelMat), 0, 0, 1.38);
  addPos(counterGroup, new THREE.Mesh(new THREE.PlaneGeometry(2.68, 1.34), counterScreen.material), -0.62, 0.14, 1.44);
  addPos(counterGroup, new THREE.Mesh(new THREE.BoxGeometry(1.12, 1.28, 0.06), stdMat(0xe2e8f0, 0.45, 0.38)), 1.46, 0.16, 1.43);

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
    1.46,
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
  timerGroup.add(new THREE.Mesh(new THREE.BoxGeometry(3.15, 1.05, 1.75), stdMat(0x0f172a, 0.48, 0.36)));
  const bridgeMat = stdMat(0xd97706, 0.75, 0.25);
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
        beadMat.opacity = 0.95;
        cableBuilt.pulseBead.position.copy(cableBuilt.curve.getPoint(Math.min(1, Math.max(0, pulseProgress))));
        ledMat.emissive.setHex(0x4ade80);
        ledMat.emissiveIntensity = 1.4 * fade + 0.3;
      } else {
        glowMat.opacity = 0;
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
