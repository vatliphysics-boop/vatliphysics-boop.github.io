export type SphereColorTheme =
  | "red"
  | "blue"
  | "cyan"
  | "gold"
  | "green"
  | "purple"
  | "orange"
  | "slate"
  | "pink"
  | "teal";

const COLOR_MAP: Record<
  SphereColorTheme,
  { hi: string; mid: string; lo: string; rim: string; glow: string }
> = {
  teal: {
    hi: "#ccfbf1",
    mid: "#14b8a6",
    lo: "#0f766e",
    rim: "#042f2e",
    glow: "rgba(20,184,166,0.48)",
  },
  red: {
    hi: "#ffd5d5",
    mid: "#ef4444",
    lo: "#991b1b",
    rim: "#450a0a",
    glow: "rgba(239,68,68,0.45)",
  },
  blue: {
    hi: "#dbeafe",
    mid: "#3b82f6",
    lo: "#1d4ed8",
    rim: "#172554",
    glow: "rgba(59,130,246,0.45)",
  },
  cyan: {
    hi: "#ecfeff",
    mid: "#06b6d4",
    lo: "#0e7490",
    rim: "#083344",
    glow: "rgba(34,211,238,0.55)",
  },
  gold: {
    hi: "#fef9c3",
    mid: "#eab308",
    lo: "#a16207",
    rim: "#422006",
    glow: "rgba(250,204,21,0.5)",
  },
  green: {
    hi: "#dcfce7",
    mid: "#22c55e",
    lo: "#15803d",
    rim: "#052e16",
    glow: "rgba(34,197,94,0.48)",
  },
  purple: {
    hi: "#f3e8ff",
    mid: "#a855f7",
    lo: "#6b21a8",
    rim: "#2e1065",
    glow: "rgba(168,85,247,0.48)",
  },
  orange: {
    hi: "#ffedd5",
    mid: "#f97316",
    lo: "#c2410c",
    rim: "#431407",
    glow: "rgba(249,115,22,0.48)",
  },
  slate: {
    hi: "#f1f5f9",
    mid: "#64748b",
    lo: "#334155",
    rim: "#0f172a",
    glow: "rgba(148,163,184,0.35)",
  },
  pink: {
    hi: "#fce7f3",
    mid: "#ec4899",
    lo: "#9d174d",
    rim: "#500724",
    glow: "rgba(236,72,153,0.48)",
  },
};

export function easeInOutCubic(t: number): number {
  const x = Math.max(0, Math.min(1, t));
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
}

export function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

export function drawFloorShadow(
  ctx: CanvasRenderingContext2D,
  x: number,
  floorY: number,
  radius: number,
  opacity = 0.24,
) {
  ctx.save();
  const grad = ctx.createRadialGradient(x, floorY, radius * 0.1, x, floorY, radius * 1.15);
  grad.addColorStop(0, `rgba(15, 23, 42, ${opacity})`);
  grad.addColorStop(0.6, `rgba(15, 23, 42, ${opacity * 0.45})`);
  grad.addColorStop(1, "rgba(15, 23, 42, 0)");
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.ellipse(x, floorY, radius * 1.1, radius * 0.28, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function drawSphere3D(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  theme: SphereColorTheme,
  options?: {
    label?: string;
    subLabel?: string;
    glow?: boolean;
    alpha?: number;
    pulsate?: number;
  },
) {
  if (r <= 0.5) return;
  const c = COLOR_MAP[theme] || COLOR_MAP.blue;
  const alpha = options?.alpha ?? 1;
  ctx.save();
  ctx.globalAlpha = alpha;

  if (options?.glow) {
    const glowR = r * (1.65 + (options.pulsate ?? 0) * 0.2);
    const glowGrad = ctx.createRadialGradient(x, y, r * 0.4, x, y, glowR);
    glowGrad.addColorStop(0, c.glow);
    glowGrad.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = glowGrad;
    ctx.beginPath();
    ctx.arc(x, y, glowR, 0, Math.PI * 2);
    ctx.fill();
  }

  const gx = x - r * 0.35;
  const gy = y - r * 0.35;
  const grad = ctx.createRadialGradient(gx, gy, r * 0.08, x, y, r);
  grad.addColorStop(0, c.hi);
  grad.addColorStop(0.32, c.mid);
  grad.addColorStop(0.78, c.lo);
  grad.addColorStop(1, c.rim);

  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "rgba(255, 255, 255, 0.58)";
  ctx.beginPath();
  ctx.ellipse(
    x - r * 0.32,
    y - r * 0.34,
    Math.max(1.2, r * 0.28),
    Math.max(0.8, r * 0.16),
    -Math.PI / 5,
    0,
    Math.PI * 2,
  );
  ctx.fill();

  if (options?.label) {
    const fontSize = Math.max(9, Math.min(18, r * (options.label.length > 3 ? 0.54 : 0.72)));
    ctx.font = `800 ${fontSize}px system-ui, -apple-system, sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = "rgba(0,0,0,0.45)";
    ctx.fillText(options.label, x + 0.8, y + (options.subLabel ? -fontSize * 0.22 : 0.8));
    ctx.fillStyle = "#ffffff";
    ctx.fillText(options.label, x, y + (options.subLabel ? -fontSize * 0.25 : 0));

    if (options.subLabel) {
      const subSize = Math.max(7.5, fontSize * 0.62);
      ctx.font = `700 ${subSize}px system-ui, -apple-system, sans-serif`;
      ctx.fillStyle = "rgba(255,255,255,0.9)";
      ctx.fillText(options.subLabel, x, y + fontSize * 0.55);
    }
  }

  ctx.restore();
}

export function drawBadgePill(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  text: string,
  bgColor: string,
  textColor = "#ffffff",
  borderColor = "rgba(255,255,255,0.4)",
) {
  ctx.save();
  ctx.font = "800 11px system-ui, -apple-system, sans-serif";
  const { a: scaleX, d: scaleY } = ctx.getTransform();
  const canvasWidth = ctx.canvas.width / scaleX;
  const canvasHeight = ctx.canvas.height / scaleY;
  const w = Math.min(ctx.measureText(text).width + 16, canvasWidth - 8);
  const h = 21;
  const clampedX = Math.max(w / 2 + 4, Math.min(x, canvasWidth - w / 2 - 4));
  const clampedY = Math.max(h / 2 + 4, Math.min(y, canvasHeight - h / 2 - 4));
  ctx.fillStyle = bgColor;
  ctx.strokeStyle = borderColor;
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.roundRect(clampedX - w / 2, clampedY - h / 2, w, h, 10);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = textColor;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(text, clampedX, clampedY + 0.5, w - 16);
  ctx.restore();
}

export function drawNucleusCluster3D(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  nucleonCount: number,
  protonRatio: number,
  nucleonRadius: number,
  time: number,
  labelOverlay?: string,
) {
  const count = Math.max(1, nucleonCount);
  const protons = Math.round(count * protonRatio);
  const items: { dx: number; dy: number; dz: number; isProton: boolean }[] = [];

  for (let i = 0; i < count; i++) {
    const goldenAngle = i * 2.3999632;
    const shellR = i === 0 ? 0 : Math.sqrt(i) * nucleonRadius * 0.76;
    const angle = goldenAngle + time * 0.9;
    const dx = Math.cos(angle) * shellR;
    const dy = Math.sin(angle) * shellR * 0.82;
    const dz = Math.sin(angle * 1.7 + i);
    const isProton = Math.floor(((i + 1) * protons) / count) > Math.floor((i * protons) / count);
    items.push({ dx, dy, dz, isProton });
  }

  items.sort((a, b) => a.dz - b.dz);

  const clusterR = Math.sqrt(count) * nucleonRadius * 0.95 + nucleonRadius;
  const aura = ctx.createRadialGradient(cx, cy, nucleonRadius * 0.4, cx, cy, clusterR * 1.45);
  aura.addColorStop(0, "rgba(251, 191, 36, 0.28)");
  aura.addColorStop(1, "rgba(251, 191, 36, 0)");
  ctx.fillStyle = aura;
  ctx.beginPath();
  ctx.arc(cx, cy, clusterR * 1.45, 0, Math.PI * 2);
  ctx.fill();

  for (const item of items) {
    drawSphere3D(
      ctx,
      cx + item.dx,
      cy + item.dy,
      nucleonRadius,
      item.isProton ? "red" : "blue",
      {
        label: nucleonRadius >= 8 ? (item.isProton ? "+" : "0") : undefined,
      },
    );
  }

  if (labelOverlay) {
    drawBadgePill(ctx, cx, cy + clusterR + 14, labelOverlay, "rgba(15, 23, 42, 0.84)");
  }
}

export function drawTiltedOrbitWithElectrons(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  tiltRad: number,
  electronCount: number,
  time: number,
  speed = 2.2,
  orbitColor = "rgba(56, 189, 248, 0.38)",
  electronTheme: SphereColorTheme = "cyan",
  electronR = 5.2,
) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(tiltRad);

  ctx.strokeStyle = orbitColor;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
  ctx.stroke();

  for (let i = 0; i < electronCount; i++) {
    const baseAngle = time * speed + (i * Math.PI * 2) / electronCount;
    for (let s = 1; s <= 6; s++) {
      const tailAngle = baseAngle - s * 0.09 * Math.sign(speed);
      const tx = Math.cos(tailAngle) * rx;
      const ty = Math.sin(tailAngle) * ry;
      ctx.fillStyle =
        electronTheme === "cyan"
          ? `rgba(34, 211, 238, ${0.38 * (1 - s / 7)})`
          : `rgba(250, 204, 21, ${0.38 * (1 - s / 7)})`;
      ctx.beginPath();
      ctx.arc(tx, ty, electronR * (1 - s * 0.11), 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();

  for (let i = 0; i < electronCount; i++) {
    const angle = time * speed + (i * Math.PI * 2) / electronCount;
    const lx = Math.cos(angle) * rx;
    const ly = Math.sin(angle) * ry;
    const wx = cx + lx * Math.cos(tiltRad) - ly * Math.sin(tiltRad);
    const wy = cy + lx * Math.sin(tiltRad) + ly * Math.cos(tiltRad);
    drawSphere3D(ctx, wx, wy, electronR, electronTheme, {
      label: electronR >= 5 ? "-" : undefined,
      glow: true,
    });
  }
}

export function drawCalloutLabel(
  ctx: CanvasRenderingContext2D,
  targetX: number,
  targetY: number,
  labelX: number,
  labelY: number,
  text: string,
  accentColor = "#38bdf8",
  darkTheme = true,
) {
  ctx.save();
  ctx.font = "700 10.5px system-ui, -apple-system, sans-serif";
  const { a: scaleX, d: scaleY } = ctx.getTransform();
  const width = ctx.canvas.width / scaleX;
  const height = ctx.canvas.height / scaleY;
  const padX = 7;
  const pillW = Math.min(ctx.measureText(text).width + padX * 2, width - 8);
  const pillH = 19;
  const onLeft = labelX < targetX;
  const boxX = Math.max(4, Math.min(onLeft ? labelX - pillW : labelX, width - pillW - 4));
  const edge = onLeft ? boxX + pillW : boxX;
  const clampedLabelY = Math.max(pillH / 2 + 4, Math.min(labelY, height - pillH / 2 - 4));

  ctx.strokeStyle = accentColor;
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(targetX, targetY);
  ctx.lineTo((targetX + edge) * 0.5, clampedLabelY);
  ctx.lineTo(edge, clampedLabelY);
  ctx.stroke();

  ctx.fillStyle = accentColor;
  ctx.beginPath();
  ctx.arc(targetX, targetY, 3, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = darkTheme ? "rgba(15, 23, 42, 0.9)" : "rgba(255, 252, 245, 0.94)";
  ctx.strokeStyle = accentColor;
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.roundRect(boxX, clampedLabelY - pillH / 2, pillW, pillH, 6);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = darkTheme ? "#f8fafc" : "#1e293b";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(text, boxX + pillW / 2, clampedLabelY, pillW - 2 * padX);
  ctx.restore();
}
