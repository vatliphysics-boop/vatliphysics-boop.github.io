import * as THREE from "three";
import type { ApparatusComponent } from "../../core/types";
import { createOpticalBench } from "../../core/hardware-primitives";
import {
  BLACKETT_CHAMBER_Y,
  buildBlackettTrackDataset,
  computeBlackettAdiabaticStroke,
  type BlackettRunMode,
  type BlackettTrackDataset,
} from "../../physics/blackett-engine";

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
  readonly disposeExtra: () => void;
}

function tagSubtreePartId(group: THREE.Object3D, partId: string): void {
  group.userData.partId = partId;
  group.traverse((child) => {
    child.userData.partId = partId;
  });
}

export function buildBlackettApparatus(
  specs: readonly ApparatusComponent[],
): BlackettSceneHandles {
  const root = new THREE.Group();
  const components = new Map<string, BuiltBlackettPart>();

  // Laboratory optical breadboard bench
  const bench = createOpticalBench(8.8, 5.8, -0.46);
  root.add(bench);

  // =========================================================================
  // 1. CHAMBER BODY — Vỏ buồng sương trụ, pít-tông giãn nở đoạn nhiệt & đáy nhung đen
  // =========================================================================
  const chamberGroup = new THREE.Group();

  const baseFlangeMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.44,
    metalness: 0.68,
  });
  const brassMat = new THREE.MeshStandardMaterial({
    color: 0xd97706,
    roughness: 0.3,
    metalness: 0.84,
  });

  // Lower expansion cylinder pedestal (cutaway-aware front plate)
  const basePedestalFull = new THREE.Mesh(
    new THREE.CylinderGeometry(2.58, 2.72, 0.44, 48),
    baseFlangeMat,
  );
  basePedestalFull.position.set(0, -0.24, 0);
  chamberGroup.add(basePedestalFull);

  const basePedestalCut = new THREE.Mesh(
    new THREE.CylinderGeometry(2.58, 2.72, 0.44, 48, 1, false, Math.PI * 0.38, Math.PI * 1.24),
    baseFlangeMat,
  );
  basePedestalCut.position.set(0, -0.24, 0);
  basePedestalCut.visible = false;
  chamberGroup.add(basePedestalCut);

  // Cylindrical outer & inner walls (full 360° vs 220° front cutaway)
  const wallMat = new THREE.MeshStandardMaterial({
    color: 0x334155,
    roughness: 0.36,
    metalness: 0.74,
    side: THREE.DoubleSide,
  });
  const innerWallMat = new THREE.MeshStandardMaterial({
    color: 0x090d16,
    roughness: 0.92,
    metalness: 0.08,
    side: THREE.DoubleSide,
  });

  const outerWallFull = new THREE.Mesh(
    new THREE.CylinderGeometry(2.34, 2.34, 1.08, 56, 1, true),
    wallMat,
  );
  outerWallFull.position.set(0, 0.48, 0);
  chamberGroup.add(outerWallFull);

  const innerWallFull = new THREE.Mesh(
    new THREE.CylinderGeometry(2.22, 2.22, 1.04, 56, 1, true),
    innerWallMat,
  );
  innerWallFull.position.set(0, 0.48, 0);
  chamberGroup.add(innerWallFull);

  // Cutaway wall sector (leaves front +Z open so piston stroke & mist layer are clearly seen from side)
  const cutThetaStart = Math.PI * 0.38;
  const cutThetaLen = Math.PI * 1.24;
  const outerWallCut = new THREE.Mesh(
    new THREE.CylinderGeometry(2.34, 2.34, 1.08, 48, 1, true, cutThetaStart, cutThetaLen),
    wallMat,
  );
  outerWallCut.position.set(0, 0.48, 0);
  outerWallCut.visible = false;
  chamberGroup.add(outerWallCut);

  const innerWallCut = new THREE.Mesh(
    new THREE.CylinderGeometry(2.22, 2.22, 1.04, 48, 1, true, cutThetaStart, cutThetaLen),
    innerWallMat,
  );
  innerWallCut.position.set(0, 0.48, 0);
  innerWallCut.visible = false;
  chamberGroup.add(innerWallCut);

  // Alcohol-water saturation wick trough ring around inner wall base
  const wickRing = new THREE.Mesh(
    new THREE.TorusGeometry(2.14, 0.045, 12, 48),
    new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.55, metalness: 0.15 }),
  );
  wickRing.rotation.x = Math.PI / 2;
  wickRing.position.set(0, 0.28, 0);
  chamberGroup.add(wickRing);

  // Movable adiabatic piston assembly (velvet floor + brass skirt + piston rod)
  const pistonAssembly = new THREE.Group();
  const velvetFloorMat = new THREE.MeshStandardMaterial({
    color: 0x050811,
    roughness: 0.98,
    metalness: 0.02,
  });
  const velvetFloor = new THREE.Mesh(
    new THREE.CylinderGeometry(2.2, 2.2, 0.07, 56),
    velvetFloorMat,
  );
  velvetFloor.position.set(0, 0.16, 0);
  pistonAssembly.add(velvetFloor);

  const pistonSkirt = new THREE.Mesh(
    new THREE.CylinderGeometry(2.18, 2.18, 0.14, 48),
    brassMat,
  );
  pistonSkirt.position.set(0, 0.06, 0);
  pistonAssembly.add(pistonSkirt);

  const pistonRod = new THREE.Mesh(
    new THREE.CylinderGeometry(0.16, 0.16, 0.46, 20),
    new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.25, metalness: 0.88 }),
  );
  pistonRod.position.set(0, -0.22, 0);
  pistonAssembly.add(pistonRod);
  chamberGroup.add(pistonAssembly);

  // External adiabatic expansion valve & mechanical trigger lever on right side (+X)
  const valveStem = new THREE.Mesh(
    new THREE.CylinderGeometry(0.09, 0.09, 0.55, 18),
    brassMat,
  );
  valveStem.rotation.z = Math.PI / 2;
  valveStem.position.set(2.58, 0.12, 0.55);
  chamberGroup.add(valveStem);

  const expansionLeverPivot = new THREE.Group();
  expansionLeverPivot.position.set(2.82, 0.12, 0.55);
  const leverArm = new THREE.Mesh(
    new THREE.BoxGeometry(0.08, 0.52, 0.08),
    brassMat,
  );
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

  // =========================================================================
  // 2. OBSERVATION WINDOW — Cửa sổ kính quan sát phía trên + vành đồng giữ kín
  // =========================================================================
  const windowGroup = new THREE.Group();

  const bezelMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    roughness: 0.28,
    metalness: 0.85,
  });
  const bezelTorus = new THREE.Mesh(
    new THREE.TorusGeometry(2.28, 0.095, 18, 64),
    bezelMat,
  );
  bezelTorus.rotation.x = Math.PI / 2;
  bezelTorus.position.set(0, 1.03, 0);
  windowGroup.add(bezelTorus);

  const boltGeo = new THREE.CylinderGeometry(0.055, 0.055, 0.09, 6);
  const boltMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    roughness: 0.3,
    metalness: 0.85,
  });
  for (let i = 0; i < 8; i++) {
    const ang = (i * Math.PI) / 4 + Math.PI / 8;
    const bolt = new THREE.Mesh(boltGeo, boltMat);
    bolt.position.set(Math.cos(ang) * 2.28, 1.09, Math.sin(ang) * 2.28);
    windowGroup.add(bolt);
  }

  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0xbae6fd,
    transparent: true,
    opacity: 0.15,
    roughness: 0.06,
    metalness: 0.04,
    depthWrite: false,
  });
  const glassDisc = new THREE.Mesh(
    new THREE.CylinderGeometry(2.2, 2.2, 0.035, 56),
    glassMat,
  );
  glassDisc.position.set(0, 1.03, 0);
  windowGroup.add(glassDisc);

  tagSubtreePartId(windowGroup, "observation-window");
  root.add(windowGroup);

  // =========================================================================
  // 3. ALPHA ENTRY PORT — Vị trí hạt tới (Nguồn α & khe chuẩn trực bên trái)
  // =========================================================================
  const portGroup = new THREE.Group();

  const sourceBarrelMat = new THREE.MeshStandardMaterial({
    color: 0xb45309,
    roughness: 0.34,
    metalness: 0.78,
  });
  const sourceBarrel = new THREE.Mesh(
    new THREE.CylinderGeometry(0.24, 0.28, 0.88, 24),
    sourceBarrelMat,
  );
  sourceBarrel.rotation.z = Math.PI / 2;
  sourceBarrel.position.set(-2.68, 0.48, 0.06);
  portGroup.add(sourceBarrel);

  const sourceCap = new THREE.Mesh(
    new THREE.CylinderGeometry(0.3, 0.3, 0.16, 24),
    new THREE.MeshStandardMaterial({
      color: 0xdc2626,
      roughness: 0.35,
      metalness: 0.45,
      emissive: 0x450a0a,
    }),
  );
  sourceCap.rotation.z = Math.PI / 2;
  sourceCap.position.set(-3.16, 0.48, 0.06);
  portGroup.add(sourceCap);

  const collimatorNozzle = new THREE.Mesh(
    new THREE.CylinderGeometry(0.11, 0.15, 0.34, 20),
    new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      roughness: 0.25,
      metalness: 0.65,
      emissive: 0x0c4a6e,
    }),
  );
  collimatorNozzle.rotation.z = Math.PI / 2;
  collimatorNozzle.position.set(-2.08, 0.48, 0.06);
  portGroup.add(collimatorNozzle);

  const portStand = new THREE.Mesh(
    new THREE.CylinderGeometry(0.08, 0.11, 0.96, 16),
    baseFlangeMat,
  );
  portStand.position.set(-2.78, -0.02, 0.06);
  portGroup.add(portStand);

  tagSubtreePartId(portGroup, "alpha-entry-port");
  root.add(portGroup);

  // =========================================================================
  // 4. OBSERVATION ZONE — Vùng quan sát khí ¹⁴₇N siêu bão hòa & chùm đèn khe chiếu ngang
  // =========================================================================
  const zoneGroup = new THREE.Group();

  const lampBox = new THREE.Mesh(
    new THREE.BoxGeometry(1.42, 0.44, 0.56),
    new THREE.MeshStandardMaterial({
      color: 0x475569,
      roughness: 0.4,
      metalness: 0.65,
    }),
  );
  lampBox.position.set(0, 0.5, -2.58);
  zoneGroup.add(lampBox);

  const lampSlitLens = new THREE.Mesh(
    new THREE.BoxGeometry(1.22, 0.14, 0.09),
    new THREE.MeshStandardMaterial({
      color: 0xfef08a,
      emissive: 0xeab308,
      emissiveIntensity: 0.95,
      roughness: 0.16,
    }),
  );
  lampSlitLens.position.set(0, BLACKETT_CHAMBER_Y, -2.28);
  zoneGroup.add(lampSlitLens);

  // Horizontal collimated slit-lamp light sheet illuminating the chamber transversely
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

  const zoneRing = new THREE.Mesh(
    new THREE.RingGeometry(1.94, 2.02, 64),
    new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.34,
      side: THREE.DoubleSide,
    }),
  );
  zoneRing.rotation.x = -Math.PI / 2;
  zoneRing.position.set(0, 0.24, 0);
  zoneGroup.add(zoneRing);

  // Supersaturated alcohol-water mist layer formed immediately after adiabatic piston stroke
  const mistMat = new THREE.MeshBasicMaterial({
    color: 0x7dd3fc,
    transparent: true,
    opacity: 0.09,
    depthWrite: false,
  });
  const mistDisc = new THREE.Mesh(
    new THREE.CylinderGeometry(2.06, 2.06, 0.06, 48),
    mistMat,
  );
  mistDisc.position.set(0, 0.4, 0);
  zoneGroup.add(mistDisc);

  tagSubtreePartId(zoneGroup, "observation-zone");
  root.add(zoneGroup);

  // =========================================================================
  // 5. VAPOR TRACKS — Hệ vết sương ngưng tụ (THREE.InstancedMesh 60 FPS)
  // =========================================================================
  const tracksGroup = new THREE.Group();

  const trackHitProxy = new THREE.Mesh(
    new THREE.BoxGeometry(3.6, 0.24, 1.8),
    new THREE.MeshBasicMaterial({
      transparent: true,
      opacity: 0,
      depthWrite: false,
    }),
  );
  trackHitProxy.position.set(-0.05, BLACKETT_CHAMBER_Y, -0.15);
  tracksGroup.add(trackHitProxy);

  const datasets: Record<BlackettRunMode, BlackettTrackDataset> = {
    straight: buildBlackettTrackDataset("straight"),
    y_fork: buildBlackettTrackDataset("y_fork"),
  };
  const maxDroplets = Math.max(
    datasets.straight.droplets.length,
    datasets.y_fork.droplets.length,
    450,
  );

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

  const colorBgAlpha = new THREE.Color(0x64748b);
  const colorMainStraight = new THREE.Color(0xe0f2fe);
  const colorIncidentAlpha = new THREE.Color(0x7dd3fc);
  const colorVertex = new THREE.Color(0xfef08a);
  const colorProton = new THREE.Color(0xfde047);
  const colorOxygenRecoil = new THREE.Color(0xfb7185);

  const dummy = new THREE.Object3D();
  const zeroMatrix = new THREE.Matrix4().makeScale(0, 0, 0);

  // Sleek highlight ring around selected part
  const highlightHalo = new THREE.Mesh(
    new THREE.TorusGeometry(0.55, 0.014, 14, 64),
    new THREE.MeshBasicMaterial({ color: 0x22d3ee }),
  );
  highlightHalo.rotation.x = Math.PI / 2;
  highlightHalo.visible = false;
  root.add(highlightHalo);

  function updateTracks(runMode: BlackettRunMode, progress: number): void {
    const clamped = Math.max(0, Math.min(1, progress));
    const stroke = computeBlackettAdiabaticStroke(clamped);

    // Animate adiabatic piston downward snap, valve lever kick, and supersaturated mist density
    pistonAssembly.position.y = stroke.pistonOffsetY;
    expansionLeverPivot.rotation.x = stroke.expansionFraction * 0.62;
    mistMat.opacity = stroke.mistOpacity;
    slitBeamMat.opacity = 0.055 + 0.05 * stroke.expansionFraction;

    const ds = datasets[runMode];
    const list = ds.droplets;
    for (let i = 0; i < maxDroplets; i++) {
      if (i >= list.length) {
        dropletInstancedMesh.setMatrixAt(i, zeroMatrix);
        continue;
      }
      const d = list[i];
      if (clamped < d.revealAt) {
        dropletInstancedMesh.setMatrixAt(i, zeroMatrix);
        continue;
      }

      dummy.position.set(d.x, d.y, d.z);
      dummy.scale.setScalar(d.radius);
      dummy.updateMatrix();
      dropletInstancedMesh.setMatrixAt(i, dummy.matrix);

      let col = colorBgAlpha;
      if (runMode === "straight") {
        col = d.opacity > 0.85 ? colorMainStraight : colorBgAlpha;
      } else if (d.segmentId === "1_incident_alpha") {
        col = colorIncidentAlpha;
      } else if (d.segmentId === "2_vertex") {
        col = colorVertex;
      } else if (d.segmentId === "3_thin_long") {
        col = colorProton;
      } else if (d.segmentId === "4_thick_short") {
        col = colorOxygenRecoil;
      }
      dropletInstancedMesh.setColorAt(i, col);
    }

    dropletInstancedMesh.count = list.length;
    dropletInstancedMesh.instanceMatrix.needsUpdate = true;
    if (dropletInstancedMesh.instanceColor) {
      dropletInstancedMesh.instanceColor.needsUpdate = true;
    }
  }

  function setCutaway(enabled: boolean): void {
    outerWallFull.visible = !enabled;
    innerWallFull.visible = !enabled;
    basePedestalFull.visible = !enabled;
    outerWallCut.visible = enabled;
    innerWallCut.visible = enabled;
    basePedestalCut.visible = enabled;
    glassMat.opacity = enabled ? 0.08 : 0.15;
  }

  // Initialize default Y-fork full view & closed wall
  updateTracks("y_fork", 1);
  setCutaway(false);

  const anchorMap: Record<string, { group: THREE.Group; anchor: THREE.Vector3 }> = {
    "chamber-body": { group: chamberGroup, anchor: new THREE.Vector3(2.25, 0.18, 1.45) },
    "observation-window": { group: windowGroup, anchor: new THREE.Vector3(1.75, 1.18, -1.55) },
    "alpha-entry-port": { group: portGroup, anchor: new THREE.Vector3(-2.68, 0.86, 0.06) },
    "observation-zone": { group: zoneGroup, anchor: new THREE.Vector3(-1.05, 0.92, -2.28) },
    "vapor-tracks": { group: tracksGroup, anchor: new THREE.Vector3(1.05, 0.58, -0.3) },
  };

  for (const spec of specs) {
    const entry = anchorMap[spec.id];
    if (entry) {
      components.set(spec.id, {
        component: spec,
        mesh: entry.group,
        labelAnchorLocal: entry.anchor,
      });
    }
  }

  function setHighlightPart(partId: string | null): void {
    if (!partId || !anchorMap[partId]) {
      highlightHalo.visible = false;
      return;
    }
    highlightHalo.visible = true;
    if (partId === "chamber-body") {
      highlightHalo.position.set(0, 0.05, 0);
      highlightHalo.scale.setScalar(4.45);
    } else if (partId === "observation-window") {
      highlightHalo.position.set(0, 1.08, 0);
      highlightHalo.scale.setScalar(4.15);
    } else if (partId === "alpha-entry-port") {
      highlightHalo.position.set(-2.55, 0.48, 0.06);
      highlightHalo.scale.setScalar(1.1);
    } else if (partId === "observation-zone") {
      highlightHalo.position.set(0, 0.26, 0);
      highlightHalo.scale.setScalar(3.6);
    } else {
      highlightHalo.position.set(-0.18, 0.5, 0.06);
      highlightHalo.scale.setScalar(1.35);
    }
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
    disposeExtra,
  };
}
