"use client";

import React, { useEffect, useRef } from "react";
import { easeInOutCubic } from "./canvas3d-primitives";
import { drawB21CardScene } from "./card-scenes-b21";
import { drawB22ToB25CardScene } from "./card-scenes-b22-b25";

export function Card3DSimulationCanvas({
  sceneKey,
  progress,
  width = 520,
  height = 132,
}: {
  sceneKey: string;
  progress: number;
  width?: number;
  height?: number;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const progressRef = useRef(progress);
  const redraw = useRef<(() => void) | null>(null);
  const interactRef = useRef({
    px: 0,
    py: 0,
    targetPx: 0,
    targetPy: 0,
  });

  useEffect(() => {
    progressRef.current = progress;
    redraw.current?.();
  }, [progress]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let rafId = 0;
    const start = performance.now();
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

    const render = (now: number) => {
      const inter = interactRef.current;
      inter.px += (inter.targetPx - inter.px) * 0.14;
      inter.py += (inter.targetPy - inter.py) * 0.14;

      const t = reducedMotion.matches ? 0 : (now - start) / 1000;
      const p = progressRef.current;
      const smoothP = easeInOutCubic(p);

      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      if (canvas.width !== Math.round(width * dpr) || canvas.height !== Math.round(height * dpr)) {
        canvas.width = Math.round(width * dpr);
        canvas.height = Math.round(height * dpr);
      }

      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.clearRect(0, 0, width, height);

      const cx = width * 0.5 + inter.px;
      const cy = height * 0.48 + inter.py;
      const floorY = height - 14;

      const handledByB21 = drawB21CardScene(ctx, sceneKey, cx, cy, floorY, width, t, smoothP);
      if (!handledByB21) {
        drawB22ToB25CardScene(ctx, sceneKey, cx, cy, floorY, width, height, t, smoothP);
      }

      ctx.restore();
      if (!reducedMotion.matches) rafId = requestAnimationFrame(render);
    };

    let visible = false;
    const sync = () => {
      cancelAnimationFrame(rafId);
      if (visible && !document.hidden) {
        rafId = requestAnimationFrame(render);
      }
    };
    const visibility = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      sync();
    });
    visibility.observe(canvas);
    redraw.current = sync;
    document.addEventListener("visibilitychange", sync);
    reducedMotion.addEventListener("change", sync);
    return () => {
      cancelAnimationFrame(rafId);
      visibility.disconnect();
      redraw.current = null;
      document.removeEventListener("visibilitychange", sync);
      reducedMotion.removeEventListener("change", sync);
    };
  }, [sceneKey, width, height]);

  return (
    <canvas
      ref={canvasRef}
      onPointerMove={(e) => {
        const r = e.currentTarget.getBoundingClientRect();
        interactRef.current.targetPx = ((e.clientX - r.left) / r.width - 0.5) * 16;
        interactRef.current.targetPy = ((e.clientY - r.top) / r.height - 0.5) * 10;
      }}
      onPointerLeave={() => {
        interactRef.current.targetPx = 0;
        interactRef.current.targetPy = 0;
      }}
      style={{
        width: "100%",
        maxWidth: `${width}px`,
        height: `${height}px`,
        display: "block",
        margin: "0 auto",
      }}
    />
  );
}
