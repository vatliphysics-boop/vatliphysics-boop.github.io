import * as THREE from "three";

/**
 * Deeply disposes all geometries, materials, and textures in a Three.js Object3D subtree.
 * Deduplicates shared resources so shared geometries/materials are never double-disposed.
 */
export function disposeObject3DDeep(root: THREE.Object3D): void {
  const geometries = new Set<THREE.BufferGeometry>();
  const materials = new Set<THREE.Material>();
  const textures = new Set<THREE.Texture>();

  root.traverse((obj) => {
    if (
      obj instanceof THREE.Mesh ||
      obj instanceof THREE.Line ||
      obj instanceof THREE.Points ||
      obj instanceof THREE.Sprite
    ) {
      if (obj.geometry && !geometries.has(obj.geometry)) {
        geometries.add(obj.geometry);
        obj.geometry.dispose();
      }
      const matList = Array.isArray(obj.material) ? obj.material : [obj.material];
      for (const mat of matList) {
        if (!mat || materials.has(mat)) continue;
        materials.add(mat);
        const rec = mat as unknown as Record<string, unknown>;
        for (const val of Object.values(rec)) {
          if (val instanceof THREE.Texture && !textures.has(val)) {
            textures.add(val);
            val.dispose();
          }
        }
        mat.dispose();
      }
    }
  });
}

/** Factory for standard laboratory & industrial materials (each call returns fresh disposable instances) */
export function createLabMaterialPalette() {
  return {
    benchTop: new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      roughness: 0.58,
      metalness: 0.35,
    }),
    benchRail: new THREE.MeshStandardMaterial({
      color: 0x94a3b8,
      roughness: 0.32,
      metalness: 0.78,
    }),
    stainlessSteel: new THREE.MeshStandardMaterial({
      color: 0xcbd5e1,
      roughness: 0.26,
      metalness: 0.86,
    }),
    darkAnodized: new THREE.MeshStandardMaterial({
      color: 0x111827,
      roughness: 0.44,
      metalness: 0.62,
    }),
    leadShield: new THREE.MeshStandardMaterial({
      color: 0x475569,
      roughness: 0.68,
      metalness: 0.52,
    }),
    copperCoil: new THREE.MeshStandardMaterial({
      color: 0xc26a2d,
      roughness: 0.28,
      metalness: 0.84,
    }),
    superconductorBlue: new THREE.MeshStandardMaterial({
      color: 0x1d4ed8,
      roughness: 0.34,
      metalness: 0.72,
    }),
    brass: new THREE.MeshStandardMaterial({
      color: 0xd4a44c,
      roughness: 0.3,
      metalness: 0.82,
    }),
    borosilicateGlass: new THREE.MeshPhysicalMaterial({
      color: 0xe0f2fe,
      transparent: true,
      opacity: 0.26,
      roughness: 0.08,
      metalness: 0.02,
      depthWrite: false,
    }),
    amberInsulator: new THREE.MeshStandardMaterial({
      color: 0xd97706,
      roughness: 0.35,
      metalness: 0.08,
    }),
    paraffinWax: new THREE.MeshPhysicalMaterial({
      color: 0xfef3c7,
      transparent: true,
      opacity: 0.86,
      roughness: 0.42,
      metalness: 0.02,
    }),
    concreteShield: new THREE.MeshStandardMaterial({
      color: 0x64748b,
      roughness: 0.85,
      metalness: 0.08,
    }),
    warningYellow: new THREE.MeshStandardMaterial({
      color: 0xfacc15,
      roughness: 0.4,
      metalness: 0.15,
    }),
  };
}

/** Tag every mesh in a group with `userData.partId` for raycast selection */
export function tagPartGroup(group: THREE.Object3D, partId: string): THREE.Object3D {
  group.userData.partId = partId;
  group.traverse((child) => {
    child.userData.partId = partId;
  });
  return group;
}

/** Builds a laboratory optical/nuclear breadboard bench with M6 rail grooves and feet */
export function createOpticalBench(width = 8.4, depth = 4.6, ySurface = 0): THREE.Group {
  const group = new THREE.Group();
  const topThickness = 0.22;
  const topMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.56,
    metalness: 0.38,
  });
  const trimMat = new THREE.MeshStandardMaterial({
    color: 0x64748b,
    roughness: 0.36,
    metalness: 0.72,
  });

  const slab = new THREE.Mesh(
    new THREE.BoxGeometry(width, topThickness, depth),
    topMat,
  );
  slab.position.set(0, ySurface - topThickness / 2, 0);
  slab.receiveShadow = true;
  group.add(slab);

  // Brushed aluminum perimeter trim
  const frontTrim = new THREE.Mesh(
    new THREE.BoxGeometry(width + 0.04, topThickness * 0.85, 0.05),
    trimMat,
  );
  frontTrim.position.set(0, ySurface - topThickness / 2, depth / 2 + 0.01);
  group.add(frontTrim);

  // Longitudinal T-slot guide rails
  for (const zOff of [-depth * 0.32, 0, depth * 0.32]) {
    const groove = new THREE.Mesh(
      new THREE.BoxGeometry(width - 0.3, 0.016, 0.045),
      trimMat,
    );
    groove.position.set(0, ySurface + 0.004, zOff);
    group.add(groove);
  }

  // Vibration-isolated leveling feet
  const footGeo = new THREE.CylinderGeometry(0.18, 0.22, 0.36, 18);
  const xHalf = width * 0.42;
  const zHalf = depth * 0.4;
  for (const [fx, fz] of [
    [-xHalf, -zHalf],
    [xHalf, -zHalf],
    [-xHalf, zHalf],
    [xHalf, zHalf],
  ]) {
    const foot = new THREE.Mesh(footGeo, trimMat);
    foot.position.set(fx, ySurface - topThickness - 0.18, fz);
    group.add(foot);
  }

  return group;
}

/** Builds a stainless steel ConFlat (CF) vacuum flange ring with hex bolts */
export function createBoltedFlangeRing(
  outerRadius: number,
  innerRadius: number,
  thickness = 0.12,
  boltCount = 12,
): THREE.Group {
  const group = new THREE.Group();
  const steelMat = new THREE.MeshStandardMaterial({
    color: 0xdbeafe,
    roughness: 0.24,
    metalness: 0.88,
  });
  const boltMat = new THREE.MeshStandardMaterial({
    color: 0x94a3b8,
    roughness: 0.35,
    metalness: 0.85,
  });

  const shape = new THREE.Shape();
  shape.absarc(0, 0, outerRadius, 0, Math.PI * 2, false);
  const hole = new THREE.Path();
  hole.absarc(0, 0, innerRadius, 0, Math.PI * 2, true);
  shape.holes.push(hole);

  const extrude = new THREE.ExtrudeGeometry(shape, {
    depth: thickness,
    bevelEnabled: true,
    bevelSegments: 2,
    steps: 1,
    bevelSize: 0.012,
    bevelThickness: 0.012,
    curveSegments: 32,
  });
  extrude.center();
  const ring = new THREE.Mesh(extrude, steelMat);
  group.add(ring);

  const boltGeo = new THREE.CylinderGeometry(0.032, 0.032, thickness + 0.05, 6);
  boltGeo.rotateX(Math.PI / 2);
  const pitchR = (outerRadius + innerRadius) * 0.52;
  for (let i = 0; i < boltCount; i++) {
    const a = (i / boltCount) * Math.PI * 2;
    const bolt = new THREE.Mesh(boltGeo, boltMat);
    bolt.position.set(Math.cos(a) * pitchR, Math.sin(a) * pitchR, 0);
    group.add(bolt);
  }
  return group;
}

/** Builds a lead shielding pig with collimated aperture bore along +X */
export function createLeadCollimatorPig(
  length = 1.1,
  outerRadius = 0.42,
  boreRadius = 0.075,
): THREE.Group {
  const group = new THREE.Group();
  const leadMat = new THREE.MeshStandardMaterial({
    color: 0x475569,
    roughness: 0.66,
    metalness: 0.56,
  });
  const collarMat = new THREE.MeshStandardMaterial({
    color: 0xfacc15,
    roughness: 0.4,
    metalness: 0.2,
  });

  const bodyGeo = new THREE.CylinderGeometry(outerRadius, outerRadius, length, 24);
  bodyGeo.rotateZ(Math.PI / 2);
  const body = new THREE.Mesh(bodyGeo, leadMat);
  group.add(body);

  const bandGeo = new THREE.CylinderGeometry(outerRadius + 0.012, outerRadius + 0.012, 0.12, 24);
  bandGeo.rotateZ(Math.PI / 2);
  const band = new THREE.Mesh(bandGeo, collarMat);
  band.position.set(-length * 0.22, 0, 0);
  group.add(band);

  const nozzleGeo = new THREE.CylinderGeometry(boreRadius * 1.7, boreRadius * 1.7, 0.22, 20);
  nozzleGeo.rotateZ(Math.PI / 2);
  const nozzle = new THREE.Mesh(
    nozzleGeo,
    new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.28, metalness: 0.85 }),
  );
  nozzle.position.set(length / 2 + 0.09, 0, 0);
  group.add(nozzle);

  const boreDark = new THREE.Mesh(
    new THREE.CircleGeometry(boreRadius, 16),
    new THREE.MeshBasicMaterial({ color: 0x020617 }),
  );
  boreDark.rotation.y = Math.PI / 2;
  boreDark.position.set(length / 2 + 0.205, 0, 0);
  group.add(boreDark);

  return group;
}

/** Builds a curved coaxial BNC cable with metallic bayonet connectors at both ends */
export function createBncCable(
  controlPoints: readonly [number, number, number][],
  cableRadius = 0.032,
  jacketHex = 0x0f172a,
): THREE.Group {
  const group = new THREE.Group();
  const vecs = controlPoints.map(([x, y, z]) => new THREE.Vector3(x, y, z));
  const curve = new THREE.CatmullRomCurve3(vecs);
  const tubeGeo = new THREE.TubeGeometry(curve, 36, cableRadius, 10, false);
  const jacketMat = new THREE.MeshStandardMaterial({
    color: jacketHex,
    roughness: 0.52,
    metalness: 0.18,
  });
  group.add(new THREE.Mesh(tubeGeo, jacketMat));

  const plugMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    roughness: 0.24,
    metalness: 0.88,
  });
  const plugGeo = new THREE.CylinderGeometry(cableRadius * 1.9, cableRadius * 1.9, 0.14, 14);
  for (const idx of [0, vecs.length - 1]) {
    const pt = vecs[idx];
    const tangent = curve.getTangent(idx === 0 ? 0.01 : 0.99);
    const plug = new THREE.Mesh(plugGeo, plugMat);
    plug.position.copy(pt);
    plug.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), tangent.normalize());
    group.add(plug);
  }
  return group;
}

/** Builds a benchtop NIM / oscilloscope / MCA electronics unit chassis */
export function createInstrumentChassis(
  width = 1.65,
  height = 1.12,
  depth = 1.15,
  screenColorHex = 0x052e16,
): THREE.Group {
  const group = new THREE.Group();
  const caseMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.45,
    metalness: 0.55,
  });
  const bezelMat = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    roughness: 0.35,
    metalness: 0.4,
  });
  const screenMat = new THREE.MeshStandardMaterial({
    color: screenColorHex,
    emissive: screenColorHex,
    emissiveIntensity: 0.85,
    roughness: 0.18,
    metalness: 0.08,
  });
  const knobMat = new THREE.MeshStandardMaterial({
    color: 0xcbd5e1,
    roughness: 0.28,
    metalness: 0.82,
  });

  const box = new THREE.Mesh(new THREE.BoxGeometry(width, height, depth), caseMat);
  box.position.y = height / 2;
  group.add(box);

  const bezel = new THREE.Mesh(
    new THREE.BoxGeometry(width * 0.62, height * 0.62, 0.04),
    bezelMat,
  );
  bezel.position.set(-width * 0.12, height * 0.56, depth / 2 + 0.015);
  group.add(bezel);

  const screen = new THREE.Mesh(
    new THREE.PlaneGeometry(width * 0.56, height * 0.54),
    screenMat,
  );
  screen.position.set(-width * 0.12, height * 0.56, depth / 2 + 0.038);
  group.add(screen);

  const knobGeo = new THREE.CylinderGeometry(0.055, 0.055, 0.06, 16);
  knobGeo.rotateX(Math.PI / 2);
  for (const ky of [0.3, 0.52, 0.74]) {
    const knob = new THREE.Mesh(knobGeo, knobMat);
    knob.position.set(width * 0.32, height * ky, depth / 2 + 0.03);
    group.add(knob);
  }

  return group;
}

export interface InstancedParticlePool {
  readonly mesh: THREE.InstancedMesh;
  readonly capacity: number;
  setParticle(
    index: number,
    x: number,
    y: number,
    z: number,
    scale?: number,
    color?: THREE.Color,
  ): void;
  hideFrom(startIndex: number): void;
  commit(activeCount?: number): void;
}

/** High-density 60 FPS InstancedMesh particle pool for beams, neutrons, ions, and photons */
export function createInstancedParticlePool(
  capacity: number,
  radius = 0.045,
  defaultColorHex = 0x38bdf8,
  segments = 10,
): InstancedParticlePool {
  const geo = new THREE.SphereGeometry(radius, segments, Math.max(6, segments - 2));
  const mat = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0.94,
  });
  const mesh = new THREE.InstancedMesh(geo, mat, capacity);
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  mesh.frustumCulled = false;

  const defaultColor = new THREE.Color(defaultColorHex);
  const dummy = new THREE.Object3D();
  const zeroMatrix = new THREE.Matrix4().makeScale(0, 0, 0);

  for (let i = 0; i < capacity; i++) {
    mesh.setMatrixAt(i, zeroMatrix);
    mesh.setColorAt(i, defaultColor);
  }
  mesh.count = 0;

  return {
    mesh,
    capacity,
    setParticle(index, x, y, z, scale = 1, color) {
      if (index < 0 || index >= capacity) return;
      dummy.position.set(x, y, z);
      dummy.scale.setScalar(scale);
      dummy.updateMatrix();
      mesh.setMatrixAt(index, dummy.matrix);
      if (color) {
        mesh.setColorAt(index, color);
      }
    },
    hideFrom(startIndex) {
      for (let i = Math.max(0, startIndex); i < capacity; i++) {
        mesh.setMatrixAt(i, zeroMatrix);
      }
    },
    commit(activeCount) {
      if (typeof activeCount === "number") {
        mesh.count = Math.max(0, Math.min(capacity, activeCount));
      }
      mesh.instanceMatrix.needsUpdate = true;
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    },
  };
}

export {
  createCoaxialCable,
  createCollimatorBarrel,
  createControlRodDrive,
  createExplodedRigController,
  createGraduatedLinearRail,
  createGraduatedScaleArc,
  createHandwheelActuator,
  createLeadShieldCastle,
  createViewPortWindow,
  type ControlRodDriveHandle,
  type ExplodedRigController,
  type HandwheelActuatorHandle,
} from "./mechanical-assemblies";

