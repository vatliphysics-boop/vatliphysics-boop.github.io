/**
 * Modular 3D PBR hardware sub-assemblies for the Accelerator Mass Spectrometer (AMS) ¹⁴C apparatus:
 * Cleanroom bedplate, rotary graphite sample wheel + Cs⁺ sputter gun + injection magnet,
 * cutaway +3 MV Tandem pressure vessel (`createBoltedFlangeRing`, `createViewPortWindow`,
 * equipotential grading rings & central gas stripper canal), analyzing dipole magnet,
 * and off-axis ¹²C & ¹³C Faraday cups with `createCoaxialCable`.
 */

import * as THREE from "three";
import {
  createBoltedFlangeRing,
  createCoaxialCable,
  createViewPortWindow,
  tagPartGroup,
} from "../../core/hardware-primitives";

export function addAt<T extends THREE.Object3D>(
  parent: THREE.Object3D,
  mesh: T,
  x: number,
  y: number,
  z: number,
): T {
  mesh.position.set(x, y, z);
  parent.add(mesh);
  return mesh;
}

export function buildAmsBeamlineHardware(root: THREE.Group) {
  const cleanroomTrimMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.88, roughness: 0.22 });
  const ringMat = new THREE.MeshStandardMaterial({ color: 0xd4a44c, metalness: 0.86, roughness: 0.22 });
  const copperMat = new THREE.MeshStandardMaterial({ color: 0xc26a2d, metalness: 0.86, roughness: 0.24 });
  addAt(root, new THREE.Mesh(new THREE.BoxGeometry(12.8, 0.04, 4.8), cleanroomTrimMat), 0, -1.63, 0);

  // 1. Rotary Graphite Sample Wheel + Cs+ Gun + Low-Energy Injection Magnet
  const sourceGroup = new THREE.Group();
  sourceGroup.position.set(-5.25, 0, 0);
  const sourceChamber = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 0.95, 24), new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.78, roughness: 0.28 }));
  sourceChamber.rotation.z = Math.PI / 2;
  sourceGroup.add(sourceChamber);

  const sampleWheel = new THREE.Group();
  sampleWheel.position.set(-0.38, 0, 0);
  const wheelDisc = new THREE.Mesh(new THREE.CylinderGeometry(0.54, 0.54, 0.1, 28), ringMat);
  wheelDisc.rotation.z = Math.PI / 2;
  sampleWheel.add(wheelDisc);

  const slotColors = [0x22c55e, 0xfacc15, 0x94a3b8, 0xe2e8f0, 0x38bdf8];
  for (let i = 0; i < 5; i++) {
    const ang = (i / 5) * Math.PI * 2;
    const cathode = addAt(sampleWheel, new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.15, 14), new THREE.MeshStandardMaterial({ color: slotColors[i], roughness: 0.35 })), 0.02, Math.cos(ang) * 0.34, Math.sin(ang) * 0.34);
    cathode.rotation.z = Math.PI / 2;
  }
  sourceGroup.add(sampleWheel);

  const csGun = addAt(sourceGroup, new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 0.88, 18), new THREE.MeshStandardMaterial({ color: 0xd97706, metalness: 0.82, roughness: 0.24 })), -0.1, 0.7, 0.42);
  csGun.rotation.set(-0.45, 0, -0.55);

  addAt(sourceGroup, new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.68, 0.68), new THREE.MeshStandardMaterial({ color: 0x0284c7, metalness: 0.65, roughness: 0.32 })), 0.92, 0, 0);
  const injCoil = addAt(sourceGroup, new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.055, 10, 24), copperMat), 0.92, 0.36, 0);
  injCoil.rotation.x = Math.PI / 2;
  addAt(sourceGroup, new THREE.Mesh(new THREE.BoxGeometry(0.76, 1.1, 0.76), new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.5, metalness: 0.55 })), 0, -1.08, 0);
  tagPartGroup(sourceGroup, "sample-wheel-source");
  root.add(sourceGroup);

  const lowEnergyPipe = addAt(root, new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.82, 18), cleanroomTrimMat), -4.08, 0, 0);
  lowEnergyPipe.rotation.z = Math.PI / 2;

  // 2. Cutaway +3 MV Tandem Pressure Vessel
  const tandemGroup = new THREE.Group();
  tandemGroup.position.set(-1.95, 0, 0);
  const vesselSteelMat = new THREE.MeshStandardMaterial({ color: 0x1e40af, metalness: 0.78, roughness: 0.28, side: THREE.DoubleSide });
  const tankLower = new THREE.Mesh(new THREE.CylinderGeometry(0.96, 0.96, 3.55, 32, 1, false, Math.PI * 0.16, Math.PI * 1.68), vesselSteelMat);
  tankLower.rotation.z = Math.PI / 2;
  tandemGroup.add(tankLower);

  const tankUpperCover = new THREE.Group();
  const upperShell = new THREE.Mesh(new THREE.CylinderGeometry(0.965, 0.965, 3.55, 22, 1, false, -Math.PI * 0.16, Math.PI * 0.32), vesselSteelMat.clone());
  upperShell.rotation.z = Math.PI / 2;
  tankUpperCover.add(upperShell);
  addAt(tankUpperCover, createViewPortWindow(0.34, 0.07, 8, 0xcbd5e1), -0.65, 0.48, 0.86);
  tandemGroup.add(tankUpperCover);

  for (const rx of [-1.52, -1.28, -1.04, -0.8, 0.8, 1.04, 1.28, 1.52]) {
    const gRing = addAt(tandemGroup, new THREE.Mesh(new THREE.TorusGeometry(0.48, 0.036, 10, 28), ringMat), rx, 0, 0);
    gRing.rotation.y = Math.PI / 2;
  }

  const hvTerminal = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.58, 0.92, 26, 1, true, Math.PI * 0.22, Math.PI * 1.56), new THREE.MeshStandardMaterial({ color: 0xc26a2d, metalness: 0.88, roughness: 0.2, side: THREE.DoubleSide }));
  hvTerminal.rotation.z = Math.PI / 2;
  tandemGroup.add(hvTerminal);

  for (const fx of [-1.78, 1.78]) {
    const fl = addAt(tandemGroup, createBoltedFlangeRing(0.98, 0.2, 0.1, 12), fx, 0, 0);
    fl.rotation.y = Math.PI / 2;
  }
  for (const sx of [-1.15, 1.15]) {
    addAt(tandemGroup, new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.95, 0.95), new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.65, roughness: 0.42 })), sx, -1.2, 0);
  }
  tagPartGroup(tandemGroup, "tandem-accelerator");
  root.add(tandemGroup);

  // 3. Central Gas Stripper Canal
  const stripperGroup = new THREE.Group();
  stripperGroup.position.set(-1.95, 0, 0);
  const stripperTube = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.66, 20), new THREE.MeshStandardMaterial({ color: 0x22d3ee, emissive: 0x0891b2, emissiveIntensity: 0.68, transparent: true, opacity: 0.86 }));
  stripperTube.rotation.z = Math.PI / 2;
  stripperGroup.add(stripperTube);
  const stripperFoil = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.03, 22), new THREE.MeshBasicMaterial({ color: 0xfef08a }));
  stripperFoil.rotation.z = Math.PI / 2;
  stripperGroup.add(stripperFoil);
  addAt(stripperGroup, new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.52, 12), cleanroomTrimMat), 0, -0.34, 0);
  tagPartGroup(stripperGroup, "stripper-canal");
  root.add(stripperGroup);

  const hePipe = addAt(root, new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 1.25, 18), cleanroomTrimMat), 0.45, 0, 0);
  hePipe.rotation.z = Math.PI / 2;

  // 4. High-Energy Analyzing Dipole Magnet
  const magnetGroup = new THREE.Group();
  magnetGroup.position.set(1.75, 0, 0.15);
  const yokeMat = new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.38, metalness: 0.58 });
  addAt(magnetGroup, new THREE.Mesh(new THREE.CylinderGeometry(1.12, 1.18, 0.42, 28), yokeMat), 0, -0.36, 0);
  const lowerCoil = addAt(magnetGroup, new THREE.Mesh(new THREE.TorusGeometry(1.06, 0.13, 12, 36), copperMat), 0, -0.15, 0);
  lowerCoil.rotation.x = Math.PI / 2;

  const magnetUpperPole = new THREE.Group();
  addAt(magnetUpperPole, new THREE.Mesh(new THREE.CylinderGeometry(1.12, 1.12, 0.42, 28), yokeMat.clone()), 0, 0.38, 0);
  const upperCoil = addAt(magnetUpperPole, new THREE.Mesh(new THREE.TorusGeometry(1.06, 0.12, 12, 36), copperMat), 0, 0.16, 0);
  upperCoil.rotation.x = Math.PI / 2;
  magnetGroup.add(magnetUpperPole);
  addAt(magnetGroup, new THREE.Mesh(new THREE.BoxGeometry(1.35, 1.1, 1.35), new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.48, metalness: 0.6 })), 0, -1.1, 0);
  tagPartGroup(magnetGroup, "analyzing-magnet");
  root.add(magnetGroup);

  // 5. Off-Axis ¹²C³⁺ & ¹³C³⁺ Faraday Cups
  const cupsGroup = new THREE.Group();
  const cup12 = addAt(cupsGroup, new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 0.5, 18), new THREE.MeshStandardMaterial({ color: 0x0284c7, metalness: 0.76, roughness: 0.26 })), 3.32, 0, 1.05);
  cup12.rotation.set(0, -0.45, Math.PI / 2);
  const cup13 = addAt(cupsGroup, new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 0.48, 18), new THREE.MeshStandardMaterial({ color: 0x059669, metalness: 0.76, roughness: 0.26 })), 3.55, 0, 0.62);
  cup13.rotation.set(0, -0.32, Math.PI / 2);
  cupsGroup.add(createCoaxialCable([[3.38, -0.18, 1.12], [3.65, -0.95, 0.75], [4.05, -1.05, -0.68]], 0.026, 0x0284c7));
  cupsGroup.add(createCoaxialCable([[3.6, -0.18, 0.68], [3.82, -0.92, 0.35], [4.18, -1.05, -0.68]], 0.026, 0x059669));
  tagPartGroup(cupsGroup, "faraday-cups");
  root.add(cupsGroup);

  return {
    ringMat,
    sourceGroup,
    sampleWheel,
    tandemGroup,
    tankUpperCover,
    stripperGroup,
    magnetGroup,
    magnetUpperPole,
    cupsGroup,
  };
}
