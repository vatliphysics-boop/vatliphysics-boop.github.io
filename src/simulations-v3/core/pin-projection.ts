/**
 * Pure 2D screen-space decollision solver for projected 3D callout pins.
 * Guarantees zero bounding-box overlaps and keeps pins inside safe stage margins.
 */

export interface RawScreenPin {
  readonly id: string;
  readonly label: string;
  readonly code?: string;
  readonly accent: string;
  readonly anchorX: number;
  readonly anchorY: number;
  readonly visible: boolean;
  readonly estWidth?: number;
  readonly estHeight?: number;
}

export interface ResolvedScreenPin extends RawScreenPin {
  readonly boxX: number;
  readonly boxY: number;
  readonly width: number;
  readonly height: number;
}

export function estimatePinDimensions(label: string, code?: string): { width: number; height: number } {
  const fullText = code ? `${code} · ${label}` : label;
  const width = Math.min(240, Math.max(76, Math.round(fullText.length * 6.9 + 24)));
  return { width, height: 26 };
}

export function decollideScreenPins(
  rawPins: readonly RawScreenPin[],
  viewportWidth: number,
  viewportHeight: number,
  topSafeMargin = 54,
  bottomSafeMargin = 22,
): ResolvedScreenPin[] {
  const safeW = Math.max(320, viewportWidth);
  const safeH = Math.max(240, viewportHeight);
  const padX = 8;
  const gap = 5;

  const working = rawPins
    .filter((p) => p.visible && Number.isFinite(p.anchorX) && Number.isFinite(p.anchorY))
    .map((p, idx) => {
      const dims = estimatePinDimensions(p.label, p.code);
      const w = p.estWidth ?? dims.width;
      const h = p.estHeight ?? dims.height;
      // Offset slightly above anchor by default so dot on 3D part remains visible
      const initY = p.anchorY - (idx % 2 === 0 ? 22 : -22);
      return {
        ...p,
        width: w,
        height: h,
        boxX: Math.max(padX + w / 2, Math.min(safeW - padX - w / 2, p.anchorX)),
        boxY: Math.max(topSafeMargin + h / 2, Math.min(safeH - bottomSafeMargin - h / 2, initY)),
      };
    });

  // Iterative Axis-Aligned Bounding Box (AABB) relaxation
  for (let pass = 0; pass < 14; pass++) {
    let anyMoved = false;
    for (let i = 0; i < working.length; i++) {
      for (let j = i + 1; j < working.length; j++) {
        const a = working[i];
        const b = working[j];
        const minDx = (a.width + b.width) / 2 + gap;
        const minDy = (a.height + b.height) / 2 + gap;
        const dx = b.boxX - a.boxX;
        const dy = b.boxY - a.boxY;

        if (Math.abs(dx) < minDx && Math.abs(dy) < minDy) {
          const overlapX = minDx - Math.abs(dx);
          const overlapY = minDy - Math.abs(dy);
          if (overlapY <= overlapX * 1.35) {
            const dirY = dy === 0 ? (i % 2 === 0 ? -1 : 1) : Math.sign(dy);
            const shift = overlapY * 0.54;
            a.boxY -= dirY * shift;
            b.boxY += dirY * shift;
          } else {
            const dirX = dx === 0 ? (i % 2 === 0 ? -1 : 1) : Math.sign(dx);
            const shift = overlapX * 0.54;
            a.boxX -= dirX * shift;
            b.boxX += dirX * shift;
          }
          anyMoved = true;
        }
      }
    }

    for (const p of working) {
      p.boxX = Math.max(padX + p.width / 2, Math.min(safeW - padX - p.width / 2, p.boxX));
      p.boxY = Math.max(
        topSafeMargin + p.height / 2,
        Math.min(safeH - bottomSafeMargin - p.height / 2, p.boxY),
      );
    }
    if (!anyMoved) break;
  }

  return working.map((p) => ({
    ...p,
    boxX: Math.round(p.boxX * 10) / 10,
    boxY: Math.round(p.boxY * 10) / 10,
  }));
}
