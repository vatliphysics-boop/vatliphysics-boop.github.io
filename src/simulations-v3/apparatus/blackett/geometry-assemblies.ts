import * as THREE from "three";
import {
  createCoaxialCable,
  createCollimatorBarrel,
} from "../../core/hardware-primitives";
import { BLACKETT_CHAMBER_Y } from "../../physics/blackett-engine";

export function tagSubtreePartId(group: THREE.Object3D, partId: string): void {
  group.userData.partId = partId;
  group.traverse((child) => {
    child.userData.partId = partId;
  });
}

function buildStereoCameraUnit(tiltSign: -1 | 1): THREE.Group {
  const unit = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.42, metalness: 0.66 });
  const brassMat = new THREE.MeshStandardMaterial({ color: 0xd4a44c, roughness: 0.26, metalness: 0.86 });
  const lensGlassMat = new THREE.MeshPhysicalMaterial({
    color: 0x7dd3fc,
    transparent: true,
    opacity: 0.55,
    roughness: 0.06,
    metalness: 0.1,
  });

  const magazine = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.34, 0.44), bodyMat);
  magazine.position.set(0, 0.24, 0);
  unit.add(magazine);

  for (const rx of [-0.15, 0.15]) {
    const spool = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.08, 18), brassMat);
    spool.rotation.x = Math.PI / 2;
    spool.position.set(rx, 0.44, 0);
    unit.add(spool);
  }

  const bellows = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.14, 0.22, 4), bodyMat);
  bellows.rotation.y = Math.PI / 4;
  bellows.position.set(0, 0.02, 0);
  unit.add(bellows);

  const lensBarrel = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.125, 0.22, 24), brassMat);
  lensBarrel.position.set(0, -0.14, 0);
  unit.add(lensBarrel);

  const frontElement = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.095, 0.02, 20), lensGlassMat);
  frontElement.position.set(0, -0.25, 0);
  unit.add(frontElement);

  unit.position.set(tiltSign * 0.92, 2.38, -1.02);
  unit.lookAt(0, 0.48, 0);
  unit.rotateX(-Math.PI / 2);
  return unit;
}

export function buildBlackettPeripheralAssemblies(
  baseFlangeMat: THREE.Material,
  brassMat: THREE.Material,
): {
  readonly gasketGroup: THREE.Group;
  readonly windowGroup: THREE.Group;
  readonly glassMat: THREE.MeshPhysicalMaterial;
  readonly portGroup: THREE.Group;
  readonly zoneGroup: THREE.Group;
  readonly slitBeamMat: THREE.MeshBasicMaterial;
  readonly mistMat: THREE.MeshBasicMaterial;
  readonly stereoCamerasGroup: THREE.Group;
} {
  // Rubber Vacuum Gasket Ring
  const gasketGroup = new THREE.Group();
  const mainGasket = new THREE.Mesh(
    new THREE.TorusGeometry(2.26, 0.052, 16, 64),
    new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.88, metalness: 0.06 }),
  );
  mainGasket.rotation.x = Math.PI / 2;
  mainGasket.position.set(0, 0.99, 0);
  gasketGroup.add(mainGasket);

  const innerLipRing = new THREE.Mesh(
    new THREE.TorusGeometry(2.18, 0.018, 10, 56),
    new THREE.MeshStandardMaterial({ color: 0x10b981, roughness: 0.52, metalness: 0.18 }),
  );
  innerLipRing.rotation.x = Math.PI / 2;
  innerLipRing.position.set(0, 0.995, 0);
  gasketGroup.add(innerLipRing);
  tagSubtreePartId(gasketGroup, "rubber-gasket");

  // Top Observation Glass Lid
  const windowGroup = new THREE.Group();
  const bezelTorus = new THREE.Mesh(
    new THREE.TorusGeometry(2.28, 0.088, 18, 64),
    new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.26, metalness: 0.86 }),
  );
  bezelTorus.rotation.x = Math.PI / 2;
  bezelTorus.position.set(0, 1.05, 0);
  windowGroup.add(bezelTorus);

  const boltGeo = new THREE.CylinderGeometry(0.05, 0.05, 0.09, 6);
  const boltMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.26, metalness: 0.88 });
  for (let i = 0; i < 12; i++) {
    const ang = (i * Math.PI) / 6;
    const bolt = new THREE.Mesh(boltGeo, boltMat);
    bolt.position.set(Math.cos(ang) * 2.28, 1.11, Math.sin(ang) * 2.28);
    windowGroup.add(bolt);
  }

  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0xbae6fd,
    transparent: true,
    opacity: 0.16,
    roughness: 0.05,
    metalness: 0.04,
    depthWrite: false,
  });
  const glassDisc = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.2, 0.04, 56), glassMat);
  glassDisc.position.set(0, 1.05, 0);
  windowGroup.add(glassDisc);
  tagSubtreePartId(windowGroup, "observation-window");

  // Collimated Alpha Source Entry Port
  const portGroup = new THREE.Group();
  const collimator = createCollimatorBarrel(0.92, 0.26, 0.065);
  collimator.position.set(-2.62, 0.48, 0.06);
  portGroup.add(collimator);

  const sourceCap = new THREE.Mesh(
    new THREE.CylinderGeometry(0.29, 0.29, 0.16, 24),
    new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.35, metalness: 0.45, emissive: 0x450a0a }),
  );
  sourceCap.rotation.z = Math.PI / 2;
  sourceCap.position.set(-3.16, 0.48, 0.06);
  portGroup.add(sourceCap);

  const portStand = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.12, 0.96, 16), baseFlangeMat);
  portStand.position.set(-2.72, -0.02, 0.06);
  portGroup.add(portStand);
  tagSubtreePartId(portGroup, "alpha-entry-port");

  // Mercury Slit Lamp & Supersaturated N2 Zone
  const zoneGroup = new THREE.Group();
  const lampBox = new THREE.Mesh(
    new THREE.BoxGeometry(1.48, 0.48, 0.62),
    new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.38, metalness: 0.72 }),
  );
  lampBox.position.set(0, 0.5, -2.62);
  zoneGroup.add(lampBox);

  for (const fx of [-0.52, -0.26, 0, 0.26, 0.52]) {
    const fin = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.56, 0.68), brassMat);
    fin.position.set(fx, 0.5, -2.64);
    zoneGroup.add(fin);
  }

  const lampSlitLens = new THREE.Mesh(
    new THREE.BoxGeometry(1.24, 0.14, 0.1),
    new THREE.MeshStandardMaterial({ color: 0xe0f2fe, emissive: 0x38bdf8, emissiveIntensity: 0.95, roughness: 0.12 }),
  );
  lampSlitLens.position.set(0, BLACKETT_CHAMBER_Y, -2.28);
  zoneGroup.add(lampSlitLens);

  zoneGroup.add(
    createCoaxialCable(
      [
        [0.74, 0.48, -2.65],
        [1.45, 0.12, -2.62],
        [2.15, -0.36, -2.25],
      ],
      0.026,
      0x0f172a,
    ),
  );

  const slitBeamMat = new THREE.MeshBasicMaterial({
    color: 0xfef9c3,
    transparent: true,
    opacity: 0.085,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const slitBeamSheet = new THREE.Mesh(new THREE.BoxGeometry(3.55, 0.09, 4.1), slitBeamMat);
  slitBeamSheet.position.set(0, BLACKETT_CHAMBER_Y, -0.15);
  zoneGroup.add(slitBeamSheet);

  const mistMat = new THREE.MeshBasicMaterial({
    color: 0x7dd3fc,
    transparent: true,
    opacity: 0.09,
    depthWrite: false,
  });
  const mistDisc = new THREE.Mesh(new THREE.CylinderGeometry(2.06, 2.06, 0.06, 48), mistMat);
  mistDisc.position.set(0, 0.4, 0);
  zoneGroup.add(mistDisc);
  tagSubtreePartId(zoneGroup, "observation-zone");

  // Twin Stereoscopic Overhead Cameras on Gantry Bridge
  const stereoCamerasGroup = new THREE.Group();
  const gantryMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.36, metalness: 0.78 });
  for (const gx of [-2.85, 2.85]) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.085, 2.95, 16), gantryMat);
    leg.position.set(gx, 1.02, -1.22);
    stereoCamerasGroup.add(leg);
  }
  const crossbar = new THREE.Mesh(new THREE.BoxGeometry(5.9, 0.11, 0.14), gantryMat);
  crossbar.position.set(0, 2.48, -1.22);
  stereoCamerasGroup.add(crossbar);

  stereoCamerasGroup.add(buildStereoCameraUnit(-1));
  stereoCamerasGroup.add(buildStereoCameraUnit(1));
  stereoCamerasGroup.add(
    createCoaxialCable(
      [
        [-0.92, 2.52, -1.12],
        [0, 2.66, -1.22],
        [0.92, 2.52, -1.12],
      ],
      0.018,
      0x0284c7,
    ),
  );
  tagSubtreePartId(stereoCamerasGroup, "stereo-cameras");

  return {
    gasketGroup,
    windowGroup,
    glassMat,
    portGroup,
    zoneGroup,
    slitBeamMat,
    mistMat,
    stereoCamerasGroup,
  };
}
