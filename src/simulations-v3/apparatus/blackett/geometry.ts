import * as THREE from "three";
import type { ApparatusComponent } from "../../core/types";
import {
  createBoltedFlangeRing,
  createExplodedRigController,
  createOpticalBench,
} from "../../core/hardware-primitives";
import {
  BLACKETT_CHAMBER_Y,
  buildBlackettTrackDataset,
  computeBlackettAdiabaticStroke,
  type BlackettRunMode,
  type BlackettTrackDataset,
} from "../../physics/blackett-engine";
import {
  buildBlackettPeripheralAssemblies,
  tagSubtreePartId,
} from "./geometry-assemblies";

export interface BuiltBlackettPart {
  readonly component: ApparatusComponent;
  readonly mesh: THREE.Group;
  readonly labelAnchorLocal: THREE.Vector3;
}

export interface BlackettSceneHandles {
  readonly root: THREE.Group;
  readonly components: Map<string, BuiltBlackettPart>;
  readonly dropletInstancedMesh: THREE.InstancedMesh;
  readonly updateTracks: (runMode: BlackettRunMode, progress: number) => void;
  readonly setHighlightPart: (partId: string | null) => void;
  readonly setCutaway: (enabled: boolean) => void;
  readonly setExploded: (amount: number) => void;
  readonly getExplodedAmount: () => number;
  readonly disposeExtra: () => void;
}

export function buildBlackettApparatus(
  specs: readonly ApparatusComponent[],
): BlackettSceneHandles {
  const root = new THREE.Group();
  const components = new Map<string, BuiltBlackettPart>();

  root.add(createOpticalBench(8.8, 5.8, -0.46));

  const baseFlangeMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.42, metalness: 0.72 });
  const brassMat = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.28, metalness: 0.85 });

  // 1. N2 Expansion Cylinder Body
  const chamberGroup = new THREE.Group();
  const wallMat = new THREE.MeshStandardMaterial({
    color: 0x334155,
    roughness: 0.34,
    metalness: 0.78,
    side: THREE.DoubleSide,
  });
  const innerWallMat = new THREE.MeshStandardMaterial({
    color: 0x090d16,
    roughness: 0.92,
    metalness: 0.08,
    side: THREE.DoubleSide,
  });

  const outerWallFull = new THREE.Mesh(new THREE.CylinderGeometry(2.34, 2.34, 0.98, 56, 1, true), wallMat);
  outerWallFull.position.set(0, 0.49, 0);
  chamberGroup.add(outerWallFull);

  const innerWallFull = new THREE.Mesh(new THREE.CylinderGeometry(2.22, 2.22, 0.96, 56, 1, true), innerWallMat);
  innerWallFull.position.set(0, 0.49, 0);
  chamberGroup.add(innerWallFull);

  const cutThetaStart = Math.PI * 0.38;
  const cutThetaLen = Math.PI * 1.24;
  const outerWallCut = new THREE.Mesh(
    new THREE.CylinderGeometry(2.34, 2.34, 0.98, 48, 1, true, cutThetaStart, cutThetaLen),
    wallMat,
  );
  outerWallCut.position.set(0, 0.49, 0);
  outerWallCut.visible = false;
  chamberGroup.add(outerWallCut);

  const innerWallCut = new THREE.Mesh(
    new THREE.CylinderGeometry(2.22, 2.22, 0.96, 48, 1, true, cutThetaStart, cutThetaLen),
    innerWallMat,
  );
  innerWallCut.position.set(0, 0.49, 0);
  innerWallCut.visible = false;
  chamberGroup.add(innerWallCut);

  const lowerCollar = createBoltedFlangeRing(2.48, 2.22, 0.08, 16);
  lowerCollar.rotation.x = Math.PI / 2;
  lowerCollar.position.set(0, 0.04, 0);
  chamberGroup.add(lowerCollar);

  const wickRing = new THREE.Mesh(
    new THREE.TorusGeometry(2.14, 0.045, 12, 48),
    new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.55, metalness: 0.15 }),
  );
  wickRing.rotation.x = Math.PI / 2;
  wickRing.position.set(0, 0.28, 0);
  chamberGroup.add(wickRing);

  const valveStem = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.55, 18), brassMat);
  valveStem.rotation.z = Math.PI / 2;
  valveStem.position.set(2.58, 0.22, 0.55);
  chamberGroup.add(valveStem);

  const expansionLeverPivot = new THREE.Group();
  expansionLeverPivot.position.set(2.82, 0.22, 0.55);
  const leverArm = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.52, 0.08), brassMat);
  leverArm.position.set(0, 0.22, 0);
  expansionLeverPivot.add(leverArm);
  const leverKnob = new THREE.Mesh(
    new THREE.SphereGeometry(0.09, 14, 12),
    new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.35, metalness: 0.3 }),
  );
  leverKnob.position.set(0, 0.48, 0);
  expansionLeverPivot.add(leverKnob);
  chamberGroup.add(expansionLeverPivot);

  tagSubtreePartId(chamberGroup, "chamber-body");
  root.add(chamberGroup);

  // 2. Black-Velvet Adiabatic Piston Base
  const pistonBaseGroup = new THREE.Group();
  const basePedestalFull = new THREE.Mesh(new THREE.CylinderGeometry(2.58, 2.72, 0.44, 48), baseFlangeMat);
  basePedestalFull.position.set(0, -0.24, 0);
  pistonBaseGroup.add(basePedestalFull);

  const basePedestalCut = new THREE.Mesh(
    new THREE.CylinderGeometry(2.58, 2.72, 0.44, 48, 1, false, cutThetaStart, cutThetaLen),
    baseFlangeMat,
  );
  basePedestalCut.position.set(0, -0.24, 0);
  basePedestalCut.visible = false;
  pistonBaseGroup.add(basePedestalCut);

  const pistonAssembly = new THREE.Group();
  const velvetFloor = new THREE.Mesh(
    new THREE.CylinderGeometry(2.2, 2.2, 0.07, 56),
    new THREE.MeshStandardMaterial({ color: 0x050811, roughness: 0.98, metalness: 0.02 }),
  );
  velvetFloor.position.set(0, 0.16, 0);
  pistonAssembly.add(velvetFloor);

  const pistonSkirt = new THREE.Mesh(new THREE.CylinderGeometry(2.18, 2.18, 0.15, 48), brassMat);
  pistonSkirt.position.set(0, 0.05, 0);
  pistonAssembly.add(pistonSkirt);

  const pistonRod = new THREE.Mesh(
    new THREE.CylinderGeometry(0.16, 0.16, 0.46, 20),
    new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.22, metalness: 0.9 }),
  );
  pistonRod.position.set(0, -0.22, 0);
  pistonAssembly.add(pistonRod);
  pistonBaseGroup.add(pistonAssembly);

  tagSubtreePartId(pistonBaseGroup, "adiabatic-piston");
  root.add(pistonBaseGroup);

  // 3..7. Peripheral Subassemblies (Gasket, Glass Lid, Alpha Port, Slit Lamp, Stereo Cameras)
  const {
    gasketGroup,
    windowGroup,
    glassMat,
    portGroup,
    zoneGroup,
    slitBeamMat,
    mistMat,
    stereoCamerasGroup,
  } = buildBlackettPeripheralAssemblies(baseFlangeMat, brassMat);

  root.add(gasketGroup, windowGroup, portGroup, zoneGroup, stereoCamerasGroup);

  // 8. Condensation Vapor Tracks (InstancedMesh)
  const tracksGroup = new THREE.Group();
  const trackHitProxy = new THREE.Mesh(
    new THREE.BoxGeometry(3.6, 0.24, 1.8),
    new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false }),
  );
  trackHitProxy.position.set(-0.05, BLACKETT_CHAMBER_Y, -0.15);
  tracksGroup.add(trackHitProxy);

  const datasets: Record<BlackettRunMode, BlackettTrackDataset> = {
    straight: buildBlackettTrackDataset("straight"),
    y_fork: buildBlackettTrackDataset("y_fork"),
  };
  const maxDroplets = Math.max(datasets.straight.droplets.length, datasets.y_fork.droplets.length, 450);

  const dropletGeo = new THREE.SphereGeometry(1, 12, 10);
  const dropletMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: 0x38bdf8,
    emissiveIntensity: 0.28,
    roughness: 0.22,
    metalness: 0.04,
  });
  const dropletInstancedMesh = new THREE.InstancedMesh(dropletGeo, dropletMat, maxDroplets);
  dropletInstancedMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  dropletInstancedMesh.frustumCulled = false;
  dropletInstancedMesh.userData.partId = "vapor-tracks";
  tracksGroup.add(dropletInstancedMesh);

  tagSubtreePartId(tracksGroup, "vapor-tracks");
  root.add(tracksGroup);

  const partGroups: Record<string, THREE.Group> = {
    "chamber-body": chamberGroup,
    "adiabatic-piston": pistonBaseGroup,
    "rubber-gasket": gasketGroup,
    "observation-window": windowGroup,
    "alpha-entry-port": portGroup,
    "observation-zone": zoneGroup,
    "stereo-cameras": stereoCamerasGroup,
    "vapor-tracks": tracksGroup,
  };
  const explodedRig = createExplodedRigController(root, partGroups, specs);

  const colorBgAlpha = new THREE.Color(0x64748b);
  const colorMainStraight = new THREE.Color(0xe0f2fe);
  const colorIncidentAlpha = new THREE.Color(0x7dd3fc);
  const colorVertex = new THREE.Color(0xfef08a);
  const colorProton = new THREE.Color(0xfde047);
  const colorOxygenRecoil = new THREE.Color(0xfb7185);

  const dummy = new THREE.Object3D();
  const zeroMatrix = new THREE.Matrix4().makeScale(0, 0, 0);

  const highlightHalo = new THREE.Mesh(
    new THREE.TorusGeometry(0.55, 0.016, 14, 64),
    new THREE.MeshBasicMaterial({ color: 0x22d3ee }),
  );
  highlightHalo.rotation.x = Math.PI / 2;
  highlightHalo.visible = false;
  root.add(highlightHalo);

  function updateTracks(runMode: BlackettRunMode, progress: number): void {
    const clamped = Math.max(0, Math.min(1, progress));
    const stroke = computeBlackettAdiabaticStroke(clamped);

    pistonAssembly.position.y = stroke.pistonOffsetY;
    expansionLeverPivot.rotation.x = stroke.expansionFraction * 0.62;
    mistMat.opacity = stroke.mistOpacity;
    slitBeamMat.opacity = 0.055 + 0.05 * stroke.expansionFraction;

    const list = datasets[runMode].droplets;
    for (let i = 0; i < maxDroplets; i++) {
      if (i >= list.length || clamped < list[i].revealAt) {
        dropletInstancedMesh.setMatrixAt(i, zeroMatrix);
        continue;
      }
      const d = list[i];
      dummy.position.set(d.x, d.y, d.z);
      dummy.scale.setScalar(d.radius);
      dummy.updateMatrix();
      dropletInstancedMesh.setMatrixAt(i, dummy.matrix);

      let col = colorBgAlpha;
      if (runMode === "straight") col = d.opacity > 0.85 ? colorMainStraight : colorBgAlpha;
      else if (d.segmentId === "1_incident_alpha") col = colorIncidentAlpha;
      else if (d.segmentId === "2_vertex") col = colorVertex;
      else if (d.segmentId === "3_thin_long") col = colorProton;
      else if (d.segmentId === "4_thick_short") col = colorOxygenRecoil;
      dropletInstancedMesh.setColorAt(i, col);
    }

    dropletInstancedMesh.count = list.length;
    dropletInstancedMesh.instanceMatrix.needsUpdate = true;
    if (dropletInstancedMesh.instanceColor) dropletInstancedMesh.instanceColor.needsUpdate = true;
  }

  function setCutaway(enabled: boolean): void {
    outerWallFull.visible = !enabled;
    innerWallFull.visible = !enabled;
    basePedestalFull.visible = !enabled;
    outerWallCut.visible = enabled;
    innerWallCut.visible = enabled;
    basePedestalCut.visible = enabled;
    glassMat.opacity = enabled ? 0.08 : 0.16;
  }

  updateTracks("y_fork", 1);
  setCutaway(false);

  for (const spec of specs) {
    const grp = partGroups[spec.id];
    if (grp) {
      const a = spec.anchor3D ?? [0, 0.5, 0];
      components.set(spec.id, { component: spec, mesh: grp, labelAnchorLocal: new THREE.Vector3(a[0], a[1], a[2]) });
    }
  }

  function setHighlightPart(partId: string | null): void {
    const haloCfg: Record<string, [number, number, number, number]> = {
      "chamber-body": [0, 0.45, 0, 4.4],
      "adiabatic-piston": [0, -0.1, 0, 4.3],
      "rubber-gasket": [0, 0.99, 0, 4.2],
      "observation-window": [0, 1.08, 0, 4.15],
      "alpha-entry-port": [-2.62, 0.48, 0.06, 1.15],
      "observation-zone": [0, 0.48, -2.55, 1.65],
      "stereo-cameras": [0, 2.38, -1.05, 2.3],
      "vapor-tracks": [-0.18, 0.5, 0.06, 1.35],
    };
    const cfg = partId ? haloCfg[partId] : undefined;
    if (!cfg) {
      highlightHalo.visible = false;
      return;
    }
    const spec = specs.find((s) => s.id === partId);
    const exp = explodedRig.getAmount();
    highlightHalo.visible = true;
    highlightHalo.position.set(
      cfg[0] + (spec?.explodedOffset?.[0] ?? 0) * exp,
      cfg[1] + (spec?.explodedOffset?.[1] ?? 0) * exp,
      cfg[2] + (spec?.explodedOffset?.[2] ?? 0) * exp,
    );
    highlightHalo.scale.setScalar(cfg[3]);
  }

  function disposeExtra(): void {
    dropletGeo.dispose();
    dropletMat.dispose();
    highlightHalo.geometry.dispose();
    (highlightHalo.material as THREE.Material).dispose();
  }

  return {
    root,
    components,
    dropletInstancedMesh,
    updateTracks,
    setHighlightPart,
    setCutaway,
    setExploded(amount: number) {
      explodedRig.setExploded(amount);
    },
    getExplodedAmount() {
      return explodedRig.getAmount();
    },
    disposeExtra,
  };
}
