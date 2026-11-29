/**
 * Modular 3D PBR hardware sub-assemblies for the Optical–Nuclear Radiation Shielding & Safety Bench:
 * Crisp 0–100 cm graduated aluminum rail (`createGraduatedLinearRail`), sealed source holder,
 * ISO 21482 warning placard, 4-position mechanical rotary absorber turret (Paper / Al / Pb),
 * brass-thumbscrew sliding GM carriage, and coiled coaxial BNC cable (`createCoaxialCable`).
 */

import * as THREE from "three";
import {
  createCoaxialCable,
  createGraduatedLinearRail,
  tagPartGroup,
} from "../../core/hardware-primitives";

export const SOURCE_APERTURE_X = -4.55;
export const FILTER_TRAY_X = -3.95;

export function distanceCmToWorldX(distanceCm: number): number {
  return -3.8 + (Math.max(0, Math.min(100, distanceCm)) / 100) * 5.8;
}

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

export function makeCanvasMat(
  w: number,
  h: number,
  fallbackHex: number,
  draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void,
): { material: THREE.Material; refresh: () => void; dispose: () => void } {
  if (typeof document === "undefined") {
    return { material: new THREE.MeshBasicMaterial({ color: fallbackHex }), refresh: () => {}, dispose: () => {} };
  }
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    return { material: new THREE.MeshBasicMaterial({ color: fallbackHex }), refresh: () => {}, dispose: () => {} };
  }
  draw(ctx, w, h);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return {
    material: new THREE.MeshBasicMaterial({ map: tex }),
    refresh: () => {
      draw(ctx, w, h);
      tex.needsUpdate = true;
    },
    dispose: () => tex.dispose(),
  };
}

export function buildShieldingBenchHardware(root: THREE.Group, initialDistanceCm: number) {
  const brassMat = new THREE.MeshStandardMaterial({ color: 0xd4a44c, metalness: 0.86, roughness: 0.24 });

  // 1. Crisp 0–100 cm Graduated Aluminum Rail
  const railGroup = new THREE.Group();
  const baseRail = createGraduatedLinearRail(7.8, 0.58, 0.116);
  baseRail.position.set(-1.05, -1.62, 0);
  railGroup.add(baseRail);
  const tickMajorMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
  for (let d = 0; d <= 100; d += 10) {
    addAt(railGroup, new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.02, 0.22), tickMajorMat), distanceCmToWorldX(d), -1.46, 0.16);
  }
  tagPartGroup(railGroup, "optical-nuclear-rail");
  root.add(railGroup);

  // 2. Sealed Source Holder
  const sourceGroup = new THREE.Group();
  sourceGroup.position.set(-4.95, -0.25, 0);
  const leadDrumMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.62, metalness: 0.58, side: THREE.DoubleSide });
  const drumLower = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.56, 0.84, 26, 1, false, Math.PI * 0.18, Math.PI * 1.64), leadDrumMat);
  drumLower.rotation.z = Math.PI / 2;
  sourceGroup.add(drumLower);

  const drumUpperCover = new THREE.Mesh(new THREE.CylinderGeometry(0.565, 0.565, 0.84, 18, 1, false, -Math.PI * 0.18, Math.PI * 0.36), leadDrumMat.clone());
  drumUpperCover.rotation.z = Math.PI / 2;
  sourceGroup.add(drumUpperCover);

  const activeCapsuleMat = new THREE.MeshStandardMaterial({ color: 0x4ade80, emissive: 0x166534, emissiveIntensity: 0.75, roughness: 0.25 });
  const activeCapsule = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.32, 18), activeCapsuleMat);
  activeCapsule.rotation.z = Math.PI / 2;
  sourceGroup.add(activeCapsule);
  addAt(sourceGroup, new THREE.Mesh(new THREE.BoxGeometry(0.54, 1.05, 0.58), new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.45, metalness: 0.65 })), 0, -0.82, 0);
  tagPartGroup(sourceGroup, "sealed-source-holder");
  root.add(sourceGroup);

  // 3. Dual SGK & ISO 21482 Warning Signs Placard
  const warningScreen = makeCanvasMat(420, 210, 0x78350f, (ctx, w, h) => {
    ctx.fillStyle = "#0f172a";
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = "#facc15";
    ctx.lineWidth = 4;
    ctx.strokeRect(5, 5, w - 10, h - 10);

    const drawTri = (cx: number, fill: string) => {
      ctx.fillStyle = fill;
      ctx.strokeStyle = "#0f172a";
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(cx, 24);
      ctx.lineTo(cx + 82, 162);
      ctx.lineTo(cx - 82, 162);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    };
    drawTri(108, "#facc15");
    ctx.fillStyle = "#0f172a";
    ctx.font = "bold 54px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("☢", 108, 142);
    ctx.fillStyle = "#fde047";
    ctx.font = "bold 15px system-ui, sans-serif";
    ctx.fillText("CẢNH BÁO BỨC XẠ", 108, 190);

    drawTri(312, "#dc2626");
    ctx.fillStyle = "#0f172a";
    ctx.font = "bold 34px sans-serif";
    ctx.fillText("☢", 312, 86);
    ctx.font = "bold 28px sans-serif";
    ctx.fillText("☠", 278, 146);
    ctx.fillText("🏃→", 342, 146);
    ctx.fillStyle = "#fca5a5";
    ctx.font = "bold 15px system-ui, sans-serif";
    ctx.fillText("NGUỒN NGUY HIỂM (ISO 21482)", 312, 190);
  });

  const placardGroup = new THREE.Group();
  placardGroup.position.set(-4.35, 0.88, -1.15);
  placardGroup.add(new THREE.Mesh(new THREE.BoxGeometry(1.95, 1.0, 0.08), new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.45, metalness: 0.5 })));
  addAt(placardGroup, new THREE.Mesh(new THREE.PlaneGeometry(1.86, 0.92), warningScreen.material), 0, 0, 0.045);
  addAt(placardGroup, new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 2.1, 14), new THREE.MeshStandardMaterial({ color: 0x64748b, metalness: 0.72, roughness: 0.32 })), 0, -1.45, -0.02);
  tagPartGroup(placardGroup, "warning-signs-placard");
  root.add(placardGroup);

  // 4. Mechanical 4-Position Rotary Turret / Carousel holding PBR Paper, Aluminum, Lead plates
  const filterGroup = new THREE.Group();
  filterGroup.position.set(FILTER_TRAY_X, -0.25, 0);
  const turretStandMat = new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.76, roughness: 0.32 });
  addAt(filterGroup, new THREE.Mesh(new THREE.BoxGeometry(0.42, 1.18, 0.46), turretStandMat), 0, -0.72, -0.68);
  const microThimble = addAt(filterGroup, new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.48, 18), brassMat), 0, 0.0, -1.08);
  microThimble.rotation.x = Math.PI / 2;

  const turretWheel = new THREE.Group();
  turretWheel.position.set(0, 0, -0.68);
  const hubCyl = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.16, 20), brassMat);
  hubCyl.rotation.z = Math.PI / 2;
  turretWheel.add(hubCyl);
  const wheelRim = new THREE.Mesh(new THREE.TorusGeometry(0.68, 0.036, 10, 36), turretStandMat);
  wheelRim.rotation.y = Math.PI / 2;
  turretWheel.add(wheelRim);

  const openSlot = addAt(turretWheel, new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.026, 10, 24), brassMat), 0, 0, 0.68);
  openSlot.rotation.y = Math.PI / 2;
  addAt(turretWheel, new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.56, 0.56), new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.92, metalness: 0.02 })), 0, 0.68, 0);
  const alPlate = addAt(turretWheel, new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.56, 0.56), new THREE.MeshStandardMaterial({ color: 0xdbeafe, roughness: 0.24, metalness: 0.88 })), 0, 0, -0.68);
  const pbPlate = addAt(turretWheel, new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.58, 0.58), new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.66, metalness: 0.56 })), 0, -0.68, 0);

  filterGroup.add(turretWheel);
  tagPartGroup(filterGroup, "micrometer-filter-tray");
  root.add(filterGroup);

  // 5. Sliding GM Carriage with Brass Thumbscrew + Coiled Coaxial Cable
  const gmAssemblyGroup = new THREE.Group();
  const gmCarriageGroup = new THREE.Group();
  gmCarriageGroup.position.set(distanceCmToWorldX(initialDistanceCm), -0.25, 0);
  const saddleMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.74, roughness: 0.32 });
  addAt(gmCarriageGroup, new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.32, 0.92), saddleMat), 0, -1.14, 0);

  const thumbShaft = addAt(gmCarriageGroup, new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.24, 14), brassMat), 0.16, -1.14, 0.54);
  thumbShaft.rotation.x = Math.PI / 2;
  const thumbHead = addAt(gmCarriageGroup, new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.08, 18), brassMat), 0.16, -1.14, 0.66);
  thumbHead.rotation.x = Math.PI / 2;

  const pointerArrow = addAt(gmCarriageGroup, new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.18, 12), new THREE.MeshBasicMaterial({ color: 0xfacc15 })), -0.32, -1.06, 0.42);
  pointerArrow.rotation.x = Math.PI;
  addAt(gmCarriageGroup, new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, 0.88, 16), saddleMat), 0, -0.58, 0);

  const gmLowerShell = addAt(
    gmCarriageGroup,
    new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 1.35, 24, 1, true, Math.PI * 0.2, Math.PI * 1.6), new THREE.MeshStandardMaterial({ color: 0x0f172a, metalness: 0.86, roughness: 0.24, side: THREE.DoubleSide })),
    0.35,
    0,
    0,
  );
  gmLowerShell.rotation.z = Math.PI / 2;

  const gmUpperCover = addAt(
    gmCarriageGroup,
    new THREE.Mesh(new THREE.CylinderGeometry(0.323, 0.323, 1.35, 18, 1, true, -Math.PI * 0.2, Math.PI * 0.4), new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.86, roughness: 0.24, side: THREE.DoubleSide })),
    0.35,
    0,
    0,
  );
  gmUpperCover.rotation.z = Math.PI / 2;

  const gmMica = addAt(gmCarriageGroup, new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.035, 22), new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.24 })), -0.32, 0, 0);
  gmMica.rotation.z = Math.PI / 2;
  const gmAnode = addAt(gmCarriageGroup, new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 1.25, 10), new THREE.MeshStandardMaterial({ color: 0xf97316, emissive: 0x9a3412, emissiveIntensity: 0.45 })), 0.35, 0, 0);
  gmAnode.rotation.z = Math.PI / 2;
  gmAssemblyGroup.add(gmCarriageGroup);

  const coilPts: [number, number, number][] = [[1.95, -0.95, 0.18]];
  for (let i = 0; i <= 18; i++) {
    const t = i / 18;
    const ang = t * Math.PI * 6;
    coilPts.push([2.1 + t * 0.85, -1.18 + Math.sin(ang) * 0.14, 0.32 + Math.cos(ang) * 0.14]);
  }
  coilPts.push([3.12, -1.08, 0.82]);
  gmAssemblyGroup.add(createCoaxialCable(coilPts, 0.03, 0x0f172a));
  tagPartGroup(gmAssemblyGroup, "gm-carriage-probe");
  root.add(gmAssemblyGroup);

  return {
    brassMat,
    railGroup,
    sourceGroup,
    drumUpperCover,
    activeCapsuleMat,
    warningScreen,
    placardGroup,
    filterGroup,
    turretWheel,
    alPlate,
    pbPlate,
    gmAssemblyGroup,
    gmCarriageGroup,
    gmUpperCover,
  };
}
