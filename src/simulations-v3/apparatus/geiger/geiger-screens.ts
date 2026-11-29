/**
 * Live 3D CanvasTexture screens, camera preset anchors, and material highlight utilities
 * for the Geiger–Müller V3 apparatus.
 */

import * as THREE from "three";
import type { GeigerCameraMode, GeigerMeasurementStatus } from "./parts";
import type { BuiltGeigerComponent } from "./geometry";

export interface GeigerScreenDrawState {
  pulses: number;
  elapsedSec: number;
  durationSec: number;
  status: GeigerMeasurementStatus;
  pulseFlashing: boolean;
}

export interface DynamicCanvasScreen {
  readonly material: THREE.Material;
  readonly refresh: () => void;
  readonly dispose: () => void;
}

function createCanvasScreen(
  width: number,
  height: number,
  fallbackColor: number,
  drawFn: (ctx: CanvasRenderingContext2D, w: number, h: number) => void,
): DynamicCanvasScreen {
  if (typeof document === "undefined") {
    return {
      material: new THREE.MeshBasicMaterial({ color: fallbackColor }),
      refresh: () => {},
      dispose: () => {},
    };
  }

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    return {
      material: new THREE.MeshBasicMaterial({ color: fallbackColor }),
      refresh: () => {},
      dispose: () => {},
    };
  }

  drawFn(ctx, width, height);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;

  const material = new THREE.MeshBasicMaterial({ map: texture });

  return {
    material,
    refresh: () => {
      drawFn(ctx, width, height);
      texture.needsUpdate = true;
    },
    dispose: () => {
      texture.dispose();
    },
  };
}

export function createGeigerCounterScreen(
  getState: () => GeigerScreenDrawState,
): DynamicCanvasScreen {
  return createCanvasScreen(512, 256, 0x051b11, (ctx, w, h) => {
    const screenState = getState();
    ctx.fillStyle = "#06111c";
    ctx.fillRect(0, 0, w, h);

    ctx.strokeStyle = screenState.pulseFlashing ? "#4ade80" : "#38bdf8";
    ctx.lineWidth = 6;
    ctx.strokeRect(8, 8, w - 16, h - 16);

    ctx.fillStyle = "#94a3b8";
    ctx.font = "bold 22px system-ui, sans-serif";
    ctx.textAlign = "left";
    ctx.fillText("SỐ XUNG GHI NHẬN (CỬA SỔ ĐO)", 26, 44);

    ctx.beginPath();
    ctx.arc(w - 44, 36, 13, 0, Math.PI * 2);
    ctx.fillStyle = screenState.pulseFlashing ? "#4ade80" : "#1e293b";
    ctx.fill();
    ctx.strokeStyle = "#64748b";
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = "#030712";
    ctx.fillRect(26, 64, w - 52, 132);
    ctx.strokeStyle = "#1e293b";
    ctx.lineWidth = 3;
    ctx.strokeRect(26, 64, w - 52, 132);

    ctx.fillStyle = "rgba(244, 63, 94, 0.11)";
    ctx.font = "bold 104px ui-monospace, SFMono-Regular, Menlo, monospace";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("8888", w * 0.44, 132);

    const formatted = String(Math.max(0, Math.round(screenState.pulses))).padStart(4, "0");
    ctx.fillStyle = screenState.pulseFlashing ? "#86efac" : "#fb7185";
    ctx.fillText(formatted, w * 0.44, 132);

    ctx.fillStyle = "#fde047";
    ctx.font = "bold 30px system-ui, sans-serif";
    ctx.textAlign = "right";
    ctx.fillText("xung", w - 42, 152);

    ctx.fillStyle =
      screenState.status === "measuring"
        ? "#4ade80"
        : screenState.status === "completed"
          ? "#38bdf8"
          : "#cbd5e1";
    ctx.font = "bold 20px system-ui, sans-serif";
    ctx.textAlign = "left";
    ctx.textBaseline = "alphabetic";
    const statusLabel =
      screenState.status === "measuring"
        ? "● ĐANG ĐẾM XUNG TỪ ỐNG GM..."
        : screenState.status === "completed"
          ? `✓ ĐÃ CHỐT CỬA SỔ ${screenState.durationSec.toFixed(1)} GIÂY`
          : "○ SẴN SÀNG (ĐẶT LẠI VỀ 0000)";
    ctx.fillText(statusLabel, 26, 232);
  });
}

export function createGeigerTimerScreen(
  getState: () => GeigerScreenDrawState,
): DynamicCanvasScreen {
  return createCanvasScreen(384, 176, 0x091526, (ctx, w, h) => {
    const screenState = getState();
    ctx.fillStyle = "#081221";
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = "#f59e0b";
    ctx.lineWidth = 5;
    ctx.strokeRect(6, 6, w - 12, h - 12);

    ctx.fillStyle = "#fde68a";
    ctx.font = "bold 20px system-ui, sans-serif";
    ctx.textAlign = "left";
    ctx.fillText("BỘ ĐỊNH THỜI CỬA SỔ ĐO", 20, 36);

    ctx.fillStyle = "#020617";
    ctx.fillRect(20, 48, w - 40, 74);

    ctx.fillStyle = "#38bdf8";
    ctx.font = "bold 48px ui-monospace, SFMono-Regular, Menlo, monospace";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(
      `${screenState.elapsedSec.toFixed(1)}s / ${screenState.durationSec.toFixed(1)}s`,
      w / 2,
      86,
    );

    const ratio = Math.min(
      1,
      Math.max(0, screenState.elapsedSec / Math.max(0.1, screenState.durationSec)),
    );
    ctx.fillStyle = "#1e293b";
    ctx.fillRect(20, 136, w - 40, 18);
    ctx.fillStyle = screenState.status === "completed" ? "#22c55e" : "#f59e0b";
    ctx.fillRect(20, 136, (w - 40) * ratio, 18);
  });
}

export const GEIGER_CAMERA_TARGETS: Record<
  GeigerCameraMode,
  { pos: readonly [number, number, number]; target: readonly [number, number, number]; fov: number }
> = {
  overview: { pos: [-0.25, 4.15, 11.8], target: [-0.35, 0.25, 0.25], fov: 40 },
  probe: { pos: [-3.55, 1.45, 5.1], target: [-3.55, 0.22, 0], fov: 38 },
  display: { pos: [3.2, 0.92, 6.95], target: [3.2, 0.62, 0.85], fov: 39 },
};

export const GEIGER_PIN_ANCHORS: Readonly<Record<string, THREE.Vector3>> = {
  "sample-holder": new THREE.Vector3(-6.25, 1.28, 0),
  "gm-tube": new THREE.Vector3(-3.05, 1.38, 0),
  "signal-connectors": new THREE.Vector3(-1.08, 1.05, 0),
  "signal-cable": new THREE.Vector3(0.35, -0.95, 1.65),
  "counter-display": new THREE.Vector3(3.35, -1.52, 1.45),
  "timer-unit": new THREE.Vector3(3.45, 2.52, 0),
};

export const GEIGER_SELECTION_RING_LAYOUT: Readonly<
  Record<string, { pos: readonly [number, number, number]; radius: number }>
> = {
  "sample-holder": { pos: [-6.2, -0.2, 0], radius: 0.92 },
  "gm-tube": { pos: [-3.05, 0.38, 0], radius: 1.75 },
  "signal-connectors": { pos: [-1.08, 0.38, 0], radius: 0.72 },
  "signal-cable": { pos: [0.35, -0.45, 1.5], radius: 1.05 },
  "counter-display": { pos: [3.45, -0.08, 0.2], radius: 2.65 },
  "timer-unit": { pos: [3.45, 1.68, -0.05], radius: 1.75 },
};

export function isolateGeigerMaterials(components: Map<string, BuiltGeigerComponent>): void {
  for (const [, built] of components) {
    built.mesh.traverse((obj) => {
      if (!(obj instanceof THREE.Mesh) || obj.userData.isHitVolume) return;
      if (Array.isArray(obj.material)) {
        obj.material = obj.material.map((m) => m.clone());
      } else if (obj.material) {
        obj.material = obj.material.clone();
      }
    });
  }
}

export function applyGeigerPartHighlight(
  components: Map<string, BuiltGeigerComponent>,
  selectedPartId: string | null,
): void {
  for (const [id, built] of components) {
    const active = id === selectedPartId;
    built.mesh.traverse((obj) => {
      if (!(obj instanceof THREE.Mesh) || obj.userData.isHitVolume) return;
      const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
      for (const m of mats) {
        if (m instanceof THREE.MeshStandardMaterial) {
          if (m.userData.origEmissiveHex === undefined) {
            m.userData.origEmissiveHex = m.emissive.getHex();
            m.userData.origEmissiveIntensity = m.emissiveIntensity;
          }
          if (active) {
            m.emissive.setHex(0x06b6d4);
            m.emissiveIntensity = 0.42;
          } else {
            m.emissive.setHex(m.userData.origEmissiveHex as number);
            m.emissiveIntensity = m.userData.origEmissiveIntensity as number;
          }
        }
      }
    });
  }
}

export function disposeGeigerObjectTree(root: THREE.Object3D): void {
  const seenGeos = new Set<THREE.BufferGeometry>();
  const seenMats = new Set<THREE.Material>();
  root.traverse((obj) => {
    if (obj instanceof THREE.Mesh || obj instanceof THREE.Line || obj instanceof THREE.Points) {
      if (obj.geometry && !seenGeos.has(obj.geometry)) {
        seenGeos.add(obj.geometry);
        obj.geometry.dispose();
      }
      const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
      for (const m of mats) {
        if (m && !seenMats.has(m)) {
          seenMats.add(m);
          m.dispose();
        }
      }
    }
  });
}
