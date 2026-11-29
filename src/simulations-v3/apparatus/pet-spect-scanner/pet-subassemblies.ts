import * as THREE from "three";
import {
  createGraduatedLinearRail,
  type createLabMaterialPalette,
} from "../../core/hardware-primitives";

export function buildGammaCameraHead(
  palette: ReturnType<typeof createLabMaterialPalette>,
): THREE.Group {
  const head = new THREE.Group();
  const casing = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.2, 0.56), palette.stainlessSteel);
  casing.position.set(0, 0.16, 0);
  head.add(casing);

  const naiCrystal = new THREE.Mesh(
    new THREE.BoxGeometry(0.82, 0.045, 0.5),
    new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0284c7,
      emissiveIntensity: 0.35,
      roughness: 0.18,
    }),
  );
  naiCrystal.position.set(0, 0.04, 0);
  head.add(naiCrystal);

  const leadFrame = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.11, 0.52), palette.leadShield);
  leadFrame.position.set(0, -0.04, 0);
  head.add(leadFrame);

  const hexHoleGeo = new THREE.CylinderGeometry(0.028, 0.028, 0.125, 6);
  const boreDarkMat = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    roughness: 0.85,
    metalness: 0.35,
  });
  for (let row = -2; row <= 2; row++) {
    const zPos = row * 0.095;
    const xShift = Math.abs(row) % 2 === 1 ? 0.036 : 0;
    for (let col = -4; col <= 4; col++) {
      const xPos = col * 0.074 + xShift;
      if (Math.abs(xPos) > 0.36) continue;
      const cell = new THREE.Mesh(hexHoleGeo, boreDarkMat);
      cell.position.set(xPos, -0.042, zPos);
      head.add(cell);
    }
  }
  return head;
}

export function buildHydraulicPatientCouch(
  palette: ReturnType<typeof createLabMaterialPalette>,
): {
  readonly couchGroup: THREE.Group;
  readonly slidingBedGroup: THREE.Group;
} {
  const couchGroup = new THREE.Group();
  const basePlinth = new THREE.Mesh(
    new THREE.BoxGeometry(0.76, 0.14, 1.85),
    palette.stainlessSteel,
  );
  basePlinth.position.set(0, 0.07, 2.05);
  couchGroup.add(basePlinth);

  const armGeo = new THREE.BoxGeometry(0.055, 0.07, 1.28);
  for (const sideX of [-0.26, 0.26]) {
    const armA = new THREE.Mesh(armGeo, palette.stainlessSteel);
    armA.position.set(sideX, 0.52, 2.05);
    armA.rotation.x = 0.66;
    const armB = new THREE.Mesh(armGeo, palette.stainlessSteel);
    armB.position.set(sideX, 0.52, 2.05);
    armB.rotation.x = -0.66;
    couchGroup.add(armA, armB);
  }
  const hydroCyl = new THREE.Mesh(
    new THREE.CylinderGeometry(0.065, 0.065, 0.62, 16),
    palette.superconductorBlue,
  );
  hydroCyl.position.set(0, 0.36, 2.25);
  hydroCyl.rotation.x = -0.58;
  const hydroRod = new THREE.Mesh(
    new THREE.CylinderGeometry(0.036, 0.036, 0.52, 14),
    palette.stainlessSteel,
  );
  hydroRod.position.set(0, 0.66, 1.98);
  hydroRod.rotation.x = -0.58;
  couchGroup.add(hydroCyl, hydroRod);

  const couchRail = createGraduatedLinearRail(1.82, 0.4, 0.1);
  couchRail.rotation.y = Math.PI / 2;
  couchRail.position.set(0, 0.88, 2.05);
  couchGroup.add(couchRail);

  const slidingBedGroup = new THREE.Group();
  const carbonBed = new THREE.Mesh(
    new THREE.BoxGeometry(0.66, 0.065, 3.38),
    new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.36, metalness: 0.45 }),
  );
  carbonBed.position.set(0, 1.04, 1.05);
  const headrest = new THREE.Mesh(
    new THREE.BoxGeometry(0.36, 0.05, 0.34),
    new THREE.MeshStandardMaterial({ color: 0x0ea5e9, roughness: 0.55 }),
  );
  headrest.position.set(0, 1.09, -0.42);
  slidingBedGroup.add(carbonBed, headrest);
  couchGroup.add(slidingBedGroup);

  return { couchGroup, slidingBedGroup };
}

export function buildAnatomicalPhantomRig(
  lesionSceneX: number,
  lesionSceneY: number,
): {
  readonly phantomGroup: THREE.Group;
  readonly phantomSlideGroup: THREE.Group;
  readonly lesionMat: THREE.MeshStandardMaterial;
  readonly annihilationFlash: THREE.Mesh;
  readonly annihilationFlashMat: THREE.MeshBasicMaterial;
} {
  const phantomGroup = new THREE.Group();
  const phantomSlideGroup = new THREE.Group();
  const phantomMat = new THREE.MeshPhysicalMaterial({
    color: 0xbae6fd,
    transparent: true,
    opacity: 0.32,
    roughness: 0.16,
    metalness: 0.02,
    depthWrite: false,
  });
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.26, 1.18, 24), phantomMat);
  torso.rotation.x = Math.PI / 2;
  torso.scale.set(1.22, 1, 0.82);
  torso.position.set(0, 1.33, 0.35);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.16, 20, 16), phantomMat);
  head.position.set(0, 1.35, -0.38);
  const spineRef = new THREE.Mesh(
    new THREE.CylinderGeometry(0.032, 0.032, 1.08, 10),
    new THREE.MeshBasicMaterial({ color: 0xe2e8f0, transparent: true, opacity: 0.38 }),
  );
  spineRef.rotation.x = Math.PI / 2;
  spineRef.position.set(0, 1.2, 0.35);
  phantomSlideGroup.add(torso, head, spineRef);

  const lesionMat = new THREE.MeshStandardMaterial({
    color: 0xf97316,
    emissive: 0xf59e0b,
    emissiveIntensity: 1.1,
    roughness: 0.22,
  });
  const lesionSphere = new THREE.Mesh(new THREE.SphereGeometry(0.085, 18, 14), lesionMat);
  lesionSphere.position.set(lesionSceneX, lesionSceneY, 0);

  const annihilationFlashMat = new THREE.MeshBasicMaterial({
    color: 0xfef08a,
    transparent: true,
    opacity: 0.72,
    depthWrite: false,
  });
  const annihilationFlash = new THREE.Mesh(
    new THREE.SphereGeometry(0.14, 16, 12),
    annihilationFlashMat,
  );
  annihilationFlash.position.set(lesionSceneX, lesionSceneY, 0);
  phantomSlideGroup.add(lesionSphere, annihilationFlash);
  phantomGroup.add(phantomSlideGroup);

  return {
    phantomGroup,
    phantomSlideGroup,
    lesionMat,
    annihilationFlash,
    annihilationFlashMat,
  };
}
