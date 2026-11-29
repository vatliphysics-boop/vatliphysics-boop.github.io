import * as THREE from "three";
import {
  createCoaxialCable,
  createInstrumentChassis,
  type createLabMaterialPalette,
} from "../../core/hardware-primitives";

export function buildPwrPipeMesh(
  points: readonly [number, number, number][],
  radius: number,
  colorHex: number,
): THREE.Mesh {
  const curve = new THREE.CatmullRomCurve3(
    points.map(([x, y, z]) => new THREE.Vector3(x, y, z)),
  );
  const geo = new THREE.TubeGeometry(curve, 36, radius, 12, false);
  const mat = new THREE.MeshStandardMaterial({
    color: colorHex,
    roughness: 0.3,
    metalness: 0.76,
  });
  return new THREE.Mesh(geo, mat);
}

export function buildSteamGeneratorAssembly(
  palette: ReturnType<typeof createLabMaterialPalette>,
): {
  readonly sgGroup: THREE.Group;
  readonly sgUpperShellGroup: THREE.Group;
} {
  const sgGroup = new THREE.Group();
  sgGroup.position.set(-1.68, 0, 0);

  const sgTubeSheet = new THREE.Mesh(
    new THREE.CylinderGeometry(0.58, 0.58, 0.16, 26),
    palette.leadShield,
  );
  sgTubeSheet.position.y = 0.62;
  const sgPlenum = new THREE.Mesh(
    new THREE.SphereGeometry(0.56, 24, 12, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2),
    palette.stainlessSteel,
  );
  sgPlenum.position.y = 0.54;
  sgGroup.add(sgTubeSheet, sgPlenum);

  for (const [zOff, hTop] of [
    [-0.2, 2.22],
    [-0.07, 2.42],
    [0.07, 2.52],
    [0.2, 2.26],
  ]) {
    sgGroup.add(
      buildPwrPipeMesh(
        [
          [-0.27, 0.68, zOff],
          [-0.27, hTop - 0.35, zOff],
          [0, hTop, zOff],
          [0.27, hTop - 0.35, zOff],
          [0.27, 0.68, zOff],
        ],
        0.036,
        0xfb923c,
      ),
    );
  }

  const sgUpperShellGroup = new THREE.Group();
  const sgBackShell = new THREE.Mesh(
    new THREE.CylinderGeometry(0.66, 0.58, 2.85, 30, 1, false, Math.PI * 0.32, Math.PI * 1.36),
    new THREE.MeshStandardMaterial({
      color: 0xcbd5e1,
      roughness: 0.28,
      metalness: 0.84,
      side: THREE.DoubleSide,
    }),
  );
  sgBackShell.position.y = 1.98;
  const sgTopDome = new THREE.Mesh(
    new THREE.SphereGeometry(0.66, 26, 14, 0, Math.PI * 2, 0, Math.PI / 2),
    palette.stainlessSteel,
  );
  sgTopDome.position.y = 3.4;
  const steamDryer = new THREE.Mesh(
    new THREE.CylinderGeometry(0.46, 0.46, 0.24, 18),
    palette.brass,
  );
  steamDryer.position.y = 3.05;
  sgUpperShellGroup.add(sgBackShell, sgTopDome, steamDryer);
  sgGroup.add(sgUpperShellGroup);

  return { sgGroup, sgUpperShellGroup };
}

export function buildPowerConversionIslands(
  palette: ReturnType<typeof createLabMaterialPalette>,
): {
  readonly turbineGroup: THREE.Group;
  readonly turbineRotorGroup: THREE.Group;
  readonly turbineCasingGroup: THREE.Group;
  readonly genGroup: THREE.Group;
  readonly coolingGroup: THREE.Group;
  readonly scadaGroup: THREE.Group;
  readonly scramBeaconMat: THREE.MeshStandardMaterial;
} {
  // Multi-Stage Steam Turbine Rotor + Separable Upper Turbine Casing
  const turbineGroup = new THREE.Group();
  const shaft = new THREE.Mesh(
    new THREE.CylinderGeometry(0.082, 0.082, 3.3, 18),
    palette.stainlessSteel,
  );
  shaft.rotation.z = Math.PI / 2;
  shaft.position.set(1.88, 1.55, 0);
  turbineGroup.add(shaft);

  const turbineRotorGroup = new THREE.Group();
  turbineRotorGroup.position.set(1.15, 1.55, 0);
  for (const [dx, rad] of [
    [-0.58, 0.34],
    [-0.3, 0.43],
    [0.02, 0.55],
    [0.36, 0.68],
  ] as const) {
    const disc = new THREE.Mesh(
      new THREE.CylinderGeometry(rad, rad * 0.92, 0.1, 22),
      palette.stainlessSteel,
    );
    disc.rotation.z = Math.PI / 2;
    disc.position.x = dx;
    turbineRotorGroup.add(disc);
    for (let b = 0; b < 10; b++) {
      const ang = (b / 10) * Math.PI * 2;
      const fin = new THREE.Mesh(new THREE.BoxGeometry(0.045, rad * 0.38, 0.11), palette.brass);
      fin.position.set(dx, Math.cos(ang) * (rad + 0.07), Math.sin(ang) * (rad + 0.07));
      fin.rotation.x = ang;
      turbineRotorGroup.add(fin);
    }
  }
  turbineGroup.add(turbineRotorGroup);

  const turbineCasingGroup = new THREE.Group();
  const upperHoodGeo = new THREE.CylinderGeometry(0.82, 0.52, 1.42, 26, 1, false, 0, Math.PI);
  upperHoodGeo.rotateZ(Math.PI / 2);
  upperHoodGeo.rotateX(-Math.PI / 2);
  const upperHood = new THREE.Mesh(
    upperHoodGeo,
    new THREE.MeshPhysicalMaterial({
      color: 0x64748b,
      transparent: true,
      opacity: 0.52,
      roughness: 0.36,
      metalness: 0.65,
      side: THREE.DoubleSide,
    }),
  );
  upperHood.position.set(1.12, 1.58, 0);
  turbineCasingGroup.add(upperHood);

  turbineGroup.add(
    turbineCasingGroup,
    buildPwrPipeMesh(
      [
        [-1.68, 3.72, 0],
        [-0.35, 3.72, 0],
        [0.56, 2.15, 0],
      ],
      0.082,
      0xe2e8f0,
    ),
    buildPwrPipeMesh(
      [
        [1.15, 0.38, 0.35],
        [-0.45, 0.38, 0.42],
        [-1.35, 1.25, 0.25],
      ],
      0.066,
      0x38bdf8,
    ),
  );

  // 3-Phase AC Generator & Step-up Transformer
  const genGroup = new THREE.Group();
  const stator = new THREE.Mesh(
    new THREE.CylinderGeometry(0.56, 0.56, 1.18, 26),
    palette.superconductorBlue,
  );
  stator.rotation.z = Math.PI / 2;
  stator.position.set(2.65, 1.55, 0);
  const genPedestal = new THREE.Mesh(new THREE.BoxGeometry(1.25, 1.05, 1.1), palette.leadShield);
  genPedestal.position.set(2.65, 0.52, 0);
  const xfmrTank = new THREE.Mesh(new THREE.BoxGeometry(0.96, 1.14, 0.96), palette.darkAnodized);
  xfmrTank.position.set(3.85, 0.57, 0.55);
  genGroup.add(stator, genPedestal, xfmrTank);

  for (const bz of [0.28, 0.55, 0.82]) {
    const bushing = new THREE.Mesh(
      new THREE.CylinderGeometry(0.048, 0.068, 0.56, 12),
      palette.amberInsulator,
    );
    bushing.position.set(3.85, 1.4, bz);
    genGroup.add(bushing);
  }
  genGroup.add(
    createCoaxialCable(
      [
        [3.18, 1.55, 0.12],
        [3.52, 1.68, 0.35],
        [3.85, 1.64, 0.55],
      ],
      0.032,
      0x0f172a,
    ),
  );

  // Surface Condenser & Hyperbolic Cooling Tower (Loop 3)
  const coolingGroup = new THREE.Group();
  const condenser = new THREE.Mesh(
    new THREE.BoxGeometry(1.48, 0.78, 1.16),
    new THREE.MeshStandardMaterial({ color: 0x0f766e, roughness: 0.44, metalness: 0.56 }),
  );
  condenser.position.set(1.15, 0.42, 0);
  coolingGroup.add(condenser);

  const towerPts: THREE.Vector2[] = [];
  for (let i = 0; i <= 16; i++) {
    const t = i / 16;
    const u = (t - 0.68) * 2.1;
    towerPts.push(new THREE.Vector2(0.68 * Math.sqrt(1 + u * u * 0.65), t * 3.45));
  }
  const towerMesh = new THREE.Mesh(new THREE.LatheGeometry(towerPts, 30), palette.concreteShield);
  towerMesh.position.set(4.95, 0.14, -0.75);
  coolingGroup.add(
    towerMesh,
    buildPwrPipeMesh(
      [
        [1.88, 0.48, -0.25],
        [3.45, 0.48, -0.55],
        [4.55, 0.55, -0.75],
      ],
      0.072,
      0x14b8a6,
    ),
    buildPwrPipeMesh(
      [
        [4.55, 0.24, -0.52],
        [3.35, 0.24, -0.22],
        [1.88, 0.28, 0.12],
      ],
      0.072,
      0x0ea5e9,
    ),
  );

  // SCADA Console + Coaxial Instrumentation Harness + SCRAM Beacon
  const scadaGroup = new THREE.Group();
  const desk = createInstrumentChassis(1.58, 0.98, 0.88, 0x064e3b);
  desk.position.set(2.35, 0, 1.72);
  desk.rotation.y = -0.22;
  scadaGroup.add(
    desk,
    createCoaxialCable(
      [
        [1.75, 0.35, 1.65],
        [0.15, 0.12, 1.45],
        [-1.65, 0.22, 0.88],
      ],
      0.024,
      0x1e293b,
    ),
  );

  const scramBeaconMat = new THREE.MeshStandardMaterial({
    color: 0x22c55e,
    emissive: 0x22c55e,
    emissiveIntensity: 0.75,
    roughness: 0.25,
  });
  const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.09, 14, 12), scramBeaconMat);
  beacon.position.set(2.82, 1.08, 1.65);
  scadaGroup.add(beacon);

  return {
    turbineGroup,
    turbineRotorGroup,
    turbineCasingGroup,
    genGroup,
    coolingGroup,
    scadaGroup,
    scramBeaconMat,
  };
}

export function createPwrFluidCurves() {
  const loop1Curve = new THREE.CatmullRomCurve3(
    [
      new THREE.Vector3(-4.0, 0.75, 0),
      new THREE.Vector3(-4.0, 1.85, 0),
      new THREE.Vector3(-2.6, 1.92, -0.12),
      new THREE.Vector3(-1.94, 0.68, 0),
      new THREE.Vector3(-1.68, 2.42, 0),
      new THREE.Vector3(-1.42, 0.68, 0.2),
      new THREE.Vector3(-2.85, 0.72, 0.92),
      new THREE.Vector3(-3.62, 1.35, 0.3),
    ],
    true,
  );
  const loop2Curve = new THREE.CatmullRomCurve3(
    [
      new THREE.Vector3(-1.68, 2.65, 0),
      new THREE.Vector3(-1.68, 3.72, 0),
      new THREE.Vector3(-0.35, 3.72, 0),
      new THREE.Vector3(0.65, 1.85, 0),
      new THREE.Vector3(1.52, 1.45, 0),
      new THREE.Vector3(1.15, 0.38, 0.32),
      new THREE.Vector3(-0.45, 0.38, 0.4),
      new THREE.Vector3(-1.45, 1.35, 0.18),
    ],
    true,
  );
  const loop3Curve = new THREE.CatmullRomCurve3(
    [
      new THREE.Vector3(1.5, 0.48, -0.2),
      new THREE.Vector3(3.4, 0.48, -0.52),
      new THREE.Vector3(4.85, 0.65, -0.75),
      new THREE.Vector3(4.65, 0.24, -0.52),
      new THREE.Vector3(2.8, 0.24, -0.1),
    ],
    true,
  );
  return { loop1Curve, loop2Curve, loop3Curve };
}
