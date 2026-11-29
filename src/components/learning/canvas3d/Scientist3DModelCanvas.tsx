"use client";

import React, { useEffect, useRef } from "react";
import type { ScientistId } from "../ScientistPortraits";
import { drawScientistScene } from "./scientist-scenes";

export function Scientist3DModelCanvas({
  scientistId,
  width = 270,
  height = 185,
}: {
  scientistId: ScientistId;
  width?: number;
  height?: number;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const interactRef = useRef({
    px: 0,
    py: 0,
    targetPx: 0,
    targetPy: 0,
    boost: 0,
    waves: [] as { x: number; y: number; p: number }[],
  });

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let rafId = 0;
    const start = performance.now();
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let extraTime = 0;
    let lastNow = start;

    const render = (now: number) => {
      const dt = (now - lastNow) / 1000;
      lastNow = now;
      const inter = interactRef.current;
      if (inter.boost > 0) {
        extraTime += dt * inter.boost * 2.2;
        inter.boost = Math.max(0, inter.boost - dt * 1.8);
      }
      inter.px += (inter.targetPx - inter.px) * 0.14;
      inter.py += (inter.targetPy - inter.py) * 0.14;

      const t = reducedMotion.matches ? 0 : (now - start) / 1000 + extraTime;
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      if (canvas.width !== Math.round(width * dpr) || canvas.height !== Math.round(height * dpr)) {
        canvas.width = Math.round(width * dpr);
        canvas.height = Math.round(height * dpr);
      }
      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.clearRect(0, 0, width, height);

      const cx = width * 0.5 + inter.px;
      const cy = height * 0.5 + inter.py;

      const bgGlow = ctx.createRadialGradient(cx, cy, 10, cx, cy, width * 0.55);
      bgGlow.addColorStop(0, "rgba(56, 189, 248, 0.14)");
      bgGlow.addColorStop(1, "rgba(15, 23, 42, 0)");
      ctx.fillStyle = bgGlow;
      ctx.fillRect(0, 0, width, height);

      drawScientistScene(ctx, scientistId, cx, cy, width, height, t);

      for (let i = inter.waves.length - 1; i >= 0; i--) {
        const wv = inter.waves[i];
        wv.p += 0.04;
        if (wv.p >= 1) {
          inter.waves.splice(i, 1);
          continue;
        }
        ctx.save();
        ctx.strokeStyle = `rgba(56, 189, 248, ${(1 - wv.p) * 0.65})`;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(wv.x, wv.y, 10 + wv.p * 85, (10 + wv.p * 85) * 0.68, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      ctx.restore();
      if (!reducedMotion.matches) rafId = requestAnimationFrame(render);
    };

    let visible = false;
    const sync = () => {
      cancelAnimationFrame(rafId);
      if (visible && !document.hidden) {
        lastNow = performance.now();
        rafId = requestAnimationFrame(render);
      }
    };
    const visibility = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      sync();
    });
    visibility.observe(canvas);
    document.addEventListener("visibilitychange", sync);
    reducedMotion.addEventListener("change", sync);
    return () => {
      cancelAnimationFrame(rafId);
      visibility.disconnect();
      document.removeEventListener("visibilitychange", sync);
      reducedMotion.removeEventListener("change", sync);
    };
  }, [scientistId, width, height]);

  return (
    <canvas
      ref={canvasRef}
      onPointerMove={(e) => {
        const r = e.currentTarget.getBoundingClientRect();
        interactRef.current.targetPx = ((e.clientX - r.left) / r.width - 0.5) * 14;
        interactRef.current.targetPy = ((e.clientY - r.top) / r.height - 0.5) * 10;
      }}
      onPointerLeave={() => {
        interactRef.current.targetPx = 0;
        interactRef.current.targetPy = 0;
      }}
      onPointerDown={(e) => {
        const r = e.currentTarget.getBoundingClientRect();
        interactRef.current.boost = 1.2;
        interactRef.current.waves.push({
          x: ((e.clientX - r.left) / r.width) * width,
          y: ((e.clientY - r.top) / r.height) * height,
          p: 0,
        });
      }}
      style={{
        width: `${width}px`,
        maxWidth: "100%",
        height: `${height}px`,
        display: "block",
        borderRadius: "10px",
        background: "#0f172a",
        border: "1px solid #1e293b",
        cursor: "pointer",
      }}
    />
  );
}
