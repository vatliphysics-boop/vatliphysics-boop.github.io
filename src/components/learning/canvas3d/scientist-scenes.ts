import type { ScientistId } from "../ScientistPortraits";
import {
  drawCalloutLabel,
  drawFloorShadow,
  drawNucleusCluster3D,
  drawSphere3D,
  drawTiltedOrbitWithElectrons,
  easeInOutCubic,
  lerp,
} from "./canvas3d-primitives";

export function drawScientistScene(
  ctx: CanvasRenderingContext2D,
  scientistId: ScientistId,
  cx: number,
  cy: number,
  width: number,
  height: number,
  t: number,
) {
  if (scientistId === "democritus") {
    const floatY = cy - 6 + Math.sin(t * 2.4) * 6;
    drawFloorShadow(ctx, cx, height - 22, 34, 0.35);
    drawSphere3D(ctx, cx, floatY, 34, "gold", {
      label: "ATOMOS",
      glow: true,
      pulsate: Math.sin(t * 3),
    });
    drawCalloutLabel(ctx, cx + 24, floatY - 16, cx + 46, floatY - 36, "Hạt đặc bất khả phân", "#f59e0b");
    drawCalloutLabel(ctx, cx - 22, floatY + 18, cx - 42, floatY + 38, "Chuyển động vĩnh cửu", "#fbbf24");
  } else if (scientistId === "dalton") {
    const offset = Math.sin(t * 2.6) * 14;
    drawFloorShadow(ctx, cx - 34 + offset * 0.4, height - 20, 24, 0.3);
    drawFloorShadow(ctx, cx + 28 - offset * 0.4, height - 20, 28, 0.35);
    drawSphere3D(ctx, cx - 34 + offset * 0.4, cy - 6, 22, "orange", {
      label: "H",
      glow: true,
    });
    drawSphere3D(ctx, cx + 28 - offset * 0.4, cy, 28, "red", {
      label: "O",
      glow: true,
    });
    drawCalloutLabel(ctx, cx + 44, cy - 18, cx + 58, cy - 42, "Quả cầu đặc đồng nhất", "#ef4444");
  } else if (scientistId === "thomson") {
    drawFloorShadow(ctx, cx, height - 18, 44, 0.32);
    drawSphere3D(ctx, cx, cy - 4, 44, "orange", {
      glow: true,
      alpha: 0.78,
    });
    ctx.fillStyle = "rgba(255,255,255,0.65)";
    ctx.font = "800 13px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("+", cx - 18, cy - 22);
    ctx.fillText("+", cx + 20, cy - 18);
    ctx.fillText("+", cx, cy + 22);

    const eCoords = [
      [-18, -6],
      [18, -6],
      [0, -22],
      [-16, 14],
      [16, 14],
      [0, 2],
    ];
    eCoords.forEach(([ex, ey], idx) => {
      const ox = Math.sin(t * 3.5 + idx * 1.2) * 3.2;
      const oy = Math.cos(t * 3.1 + idx * 1.4) * 3.2;
      drawSphere3D(ctx, cx + ex + ox, cy - 4 + ey + oy, 7.5, "cyan", {
        label: "-",
        glow: true,
      });
    });
    drawCalloutLabel(ctx, cx + 32, cy - 28, cx + 46, cy - 46, "Khối cầu dương (+)", "#fb923c");
    drawCalloutLabel(ctx, cx + 18, cy + 10, cx + 44, cy + 36, "Electron (-) rải đều", "#38bdf8");
  } else if (scientistId === "rutherford") {
    drawFloorShadow(ctx, cx, height - 16, 48, 0.3);
    drawTiltedOrbitWithElectrons(ctx, cx, cy - 4, 58, 20, Math.PI / 6, 2, t, 2.6);
    drawTiltedOrbitWithElectrons(ctx, cx, cy - 4, 58, 20, -Math.PI / 6, 2, t + 1.2, 2.4);
    drawTiltedOrbitWithElectrons(ctx, cx, cy - 4, 54, 18, Math.PI / 2.2, 1, t + 2.1, 2.8);
    drawNucleusCluster3D(ctx, cx, cy - 4, 7, 0.6, 5.2, t);
    drawCalloutLabel(ctx, cx + 6, cy - 8, cx + 38, cy - 46, "Hạt nhân (+Ze) rất nhỏ", "#f87171");
    drawCalloutLabel(ctx, cx - 44, cy + 16, cx - 28, cy + 46, "Electron quay quanh", "#38bdf8");
  } else if (scientistId === "bohr") {
    const radii = [24, 42, 60];
    radii.forEach((r, idx) => {
      ctx.strokeStyle = idx === 1 ? "rgba(45, 212, 191, 0.7)" : "rgba(148, 163, 184, 0.35)";
      ctx.lineWidth = idx === 1 ? 1.8 : 1.2;
      ctx.setLineDash(idx === 2 ? [4, 3] : []);
      ctx.beginPath();
      ctx.arc(cx, cy - 2, r, 0, Math.PI * 2);
      ctx.stroke();
    });
    ctx.setLineDash([]);

    drawNucleusCluster3D(ctx, cx, cy - 2, 5, 0.6, 5, t);
    const a1 = t * 3.2;
    drawSphere3D(ctx, cx + Math.cos(a1) * 24, cy - 2 + Math.sin(a1) * 24, 5.5, "cyan", {
      label: "-",
      glow: true,
    });
    const jump = 0.5 + 0.5 * Math.sin(t * 2.5);
    const rJump = lerp(42, 60, jump);
    const a2 = t * 2.1 + 1.5;
    const ex = cx + Math.cos(a2) * rJump;
    const ey = cy - 2 + Math.sin(a2) * rJump;
    drawSphere3D(ctx, ex, ey, 6, "gold", { label: "-", glow: true });

    ctx.strokeStyle = "#facc15";
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let s = 0; s < 28; s++) {
      const px = ex + s * 1.6;
      const py = ey - s * 0.9 + Math.sin(s * 0.9 - t * 12) * 3.5;
      if (s === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();

    drawCalloutLabel(ctx, cx + 42, cy - 2, cx + 48, cy - 46, "Quỹ đạo dừng n=1,2,3", "#2dd4bf");
    drawCalloutLabel(ctx, cx, cy - 2, cx - 32, cy + 48, "Bức xạ photon hν", "#facc15");
  } else if (scientistId === "schrodinger") {
    const cloudGrad = ctx.createRadialGradient(cx, cy - 2, 6, cx, cy - 2, 58);
    cloudGrad.addColorStop(0, "rgba(14, 165, 233, 0.65)");
    cloudGrad.addColorStop(0.45, "rgba(20, 184, 166, 0.35)");
    cloudGrad.addColorStop(1, "rgba(15, 23, 42, 0)");
    ctx.fillStyle = cloudGrad;
    ctx.beginPath();
    ctx.arc(cx, cy - 2, 58, 0, Math.PI * 2);
    ctx.fill();

    for (let i = 0; i < 68; i++) {
      const seed = i * 137.5;
      const r = 14 + ((seed + t * 28) % 44);
      const theta = seed + t * (1.2 + (i % 5) * 0.3);
      const px = cx + Math.cos(theta) * r;
      const py = cy - 2 + Math.sin(theta * 1.3) * r * 0.78;
      const alpha = 0.25 + 0.65 * (1 - r / 60);
      ctx.fillStyle = i % 2 === 0 ? `rgba(56, 189, 248, ${alpha})` : `rgba(45, 212, 191, ${alpha})`;
      ctx.beginPath();
      ctx.arc(px, py, 2.3, 0, Math.PI * 2);
      ctx.fill();
    }
    drawNucleusCluster3D(ctx, cx, cy - 2, 6, 0.5, 5.2, t);
    drawCalloutLabel(ctx, cx + 32, cy - 22, cx + 42, cy - 46, "Đám mây electron (Orbital)", "#14b8a6");
    drawCalloutLabel(ctx, cx, cy - 2, cx - 36, cy + 46, "Hạt nhân ở tâm", "#38bdf8");
  } else if (scientistId === "chadwick") {
    drawFloorShadow(ctx, cx, height - 16, 46, 0.35);
    drawTiltedOrbitWithElectrons(ctx, cx, cy - 2, 62, 24, Math.PI / 7, 2, t, 2.1);
    drawTiltedOrbitWithElectrons(ctx, cx, cy - 2, 62, 24, -Math.PI / 7, 2, t + 1.6, 2.1);
    drawNucleusCluster3D(ctx, cx, cy - 2, 12, 0.5, 8.2, t);
    drawCalloutLabel(ctx, cx - 8, cy - 10, cx - 22, cy - 46, "Proton (+e, đỏ)", "#ef4444");
    drawCalloutLabel(ctx, cx + 10, cy + 8, cx + 36, cy + 46, "Neutron (0, xanh)", "#3b82f6");
  } else if (scientistId === "becquerel") {
    drawSphere3D(ctx, cx - 54, cy + 4, 24, "gold", {
      label: "²³⁸U",
      subLabel: "Muối U",
      glow: true,
    });
    ctx.fillStyle = "#1e293b";
    ctx.strokeStyle = "#eab308";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(cx + 36, cy - 38, 42, 76, 6);
    ctx.fill();
    ctx.stroke();

    const pulse = 0.55 + 0.45 * Math.sin(t * 4);
    ctx.fillStyle = `rgba(250, 204, 21, ${pulse})`;
    ctx.font = "900 26px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("✠", cx + 57, cy);

    for (let i = 0; i < 6; i++) {
      const prog = (t * 0.9 + i * 0.17) % 1;
      const px = lerp(cx - 28, cx + 34, prog);
      const py = cy + (i - 2.5) * 9 + Math.sin(prog * 10 + t * 6) * 2.5;
      drawSphere3D(ctx, px, py, 4.5, i % 2 === 0 ? "gold" : "cyan", { glow: true });
    }
    drawCalloutLabel(ctx, cx - 54, cy - 18, cx - 32, cy - 46, "Muối Uranium tự bức xạ", "#eab308");
    drawCalloutLabel(ctx, cx + 57, cy + 36, cx + 22, cy + 50, "Kính ảnh đen (1 Bq)", "#38bdf8");
  } else if (scientistId === "curie") {
    drawFloorShadow(ctx, cx - 18, height - 18, 34, 0.35);
    drawNucleusCluster3D(ctx, cx - 22, cy, 16, 0.45, 6.8, t);
    const emitProg = (t * 0.75) % 1;
    const ax = lerp(cx - 10, cx + 68, emitProg);
    const ay = lerp(cy, cy - 26, emitProg);
    drawSphere3D(ctx, ax, ay, 11, "gold", { label: "α", glow: true });

    ctx.strokeStyle = "#f59e0b";
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let s = 0; s < 36; s++) {
      const gx = cx - 4 + s * 2;
      const gy = cy + 10 + s * 0.6 + Math.sin(s * 0.8 - t * 14) * 4;
      if (s === 0) ctx.moveTo(gx, gy);
      else ctx.lineTo(gx, gy);
    }
    ctx.stroke();

    drawCalloutLabel(ctx, cx - 22, cy - 22, cx - 26, cy - 48, "Hạt nhân ²²⁶₈₈Ra", "#f97316");
    drawCalloutLabel(ctx, ax, ay, cx + 38, cy - 46, "Phát tia α & γ (1 Ci)", "#facc15");
  } else if (scientistId === "einstein") {
    const merge = 0.5 + 0.5 * Math.sin(t * 2.2);
    const spread = lerp(38, 8, easeInOutCubic(merge));
    const offsets = [
      [-spread, -spread * 0.6, "red", "+"],
      [spread, -spread * 0.6, "red", "+"],
      [-spread, spread * 0.6, "blue", "0"],
      [spread, spread * 0.6, "blue", "0"],
    ] as const;

    if (merge > 0.55) {
      const waveR = (merge - 0.5) * 110;
      ctx.strokeStyle = `rgba(250, 204, 21, ${1 - (merge - 0.5) * 1.8})`;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(cx, cy, waveR, 0, Math.PI * 2);
      ctx.stroke();
    }

    offsets.forEach(([dx, dy, col, lbl]) => {
      drawSphere3D(ctx, cx + dx, cy + dy, 12, col, { label: lbl, glow: true });
    });

    drawCalloutLabel(ctx, cx, cy - 18, cx + 26, cy - 46, "Độ hụt khối Δm", "#60a5fa");
    drawCalloutLabel(ctx, cx, cy + 18, cx + 26, cy + 48, "E_lk = Δm·c² (MeV)", "#facc15");
  } else if (scientistId === "blackett") {
    ctx.strokeStyle = "rgba(226, 232, 240, 0.25)";
    ctx.lineWidth = 2;
    [cy - 36, cy + 36].forEach((yLine) => {
      ctx.beginPath();
      ctx.moveTo(18, yLine);
      ctx.lineTo(width - 18, yLine);
      ctx.stroke();
    });

    const prog = (t * 0.65) % 1;
    const hitX = cx - 8;
    ctx.strokeStyle = "rgba(250, 204, 21, 0.85)";
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(18, cy);
    ctx.lineTo(prog < 0.45 ? lerp(18, hitX, prog / 0.45) : hitX, cy);
    ctx.stroke();

    drawSphere3D(ctx, hitX, cy, 11, "blue", { label: "¹⁴N", glow: true });

    if (prog >= 0.45) {
      const after = (prog - 0.45) / 0.55;
      const px = lerp(hitX, width - 22, after);
      const py = lerp(cy, cy - 42, after);
      ctx.strokeStyle = "#f87171";
      ctx.lineWidth = 1.8;
      ctx.setLineDash([4, 2]);
      ctx.beginPath();
      ctx.moveTo(hitX, cy);
      ctx.lineTo(px, py);
      ctx.stroke();
      ctx.setLineDash([]);
      drawSphere3D(ctx, px, py, 7.5, "red", { label: "p", glow: true });

      const ox = lerp(hitX, hitX + 58, after);
      const oy = lerp(cy, cy + 30, after);
      ctx.strokeStyle = "#38bdf8";
      ctx.lineWidth = 4.8;
      ctx.beginPath();
      ctx.moveTo(hitX, cy);
      ctx.lineTo(ox, oy);
      ctx.stroke();
      drawSphere3D(ctx, ox, oy, 13, "cyan", { label: "¹⁷O", glow: true });
    } else {
      const ax = lerp(18, hitX, prog / 0.45);
      drawSphere3D(ctx, ax, cy, 9.5, "gold", { label: "α", glow: true });
    }

    drawCalloutLabel(ctx, hitX + 46, cy - 26, hitX + 46, cy - 48, "Vết mảnh Proton (¹₁H)", "#f87171");
    drawCalloutLabel(ctx, hitX + 42, cy + 22, hitX + 42, cy + 48, "Vết đậm Oxygen (¹⁷₈O)", "#38bdf8");
  } else if (scientistId === "fermi") {
    drawFloorShadow(ctx, cx, height - 16, 52, 0.35);
    for (let r = -2; r <= 2; r++) {
      const rx = cx + r * 22;
      ctx.fillStyle = r % 2 === 0 ? "rgba(100, 116, 139, 0.45)" : "rgba(15, 118, 110, 0.65)";
      ctx.fillRect(rx - 7, cy - 35, 14, 70);
      ctx.strokeStyle = "#334155";
      ctx.lineWidth = 1;
      ctx.strokeRect(rx - 7, cy - 35, 14, 70);
    }
    const rodY = cy - 42 + Math.sin(t * 1.8) * 16;
    ctx.fillStyle = "#ef4444";
    ctx.fillRect(cx - 5, rodY, 10, 50);
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 1.5;
    ctx.strokeRect(cx - 5, rodY, 10, 50);

    for (let i = 0; i < 4; i++) {
      const np = (t * 1.2 + i * 0.25) % 1;
      const nx = cx + Math.sin(np * Math.PI * 2) * 36;
      const ny = cy + Math.cos(np * Math.PI * 2) * 22;
      drawSphere3D(ctx, nx, ny, 4.5, "cyan", { glow: true });
    }
    drawCalloutLabel(ctx, cx, rodY - 6, cx + 42, cy - 48, "Thanh điều khiển Bo/Cd", "#ef4444");
    drawCalloutLabel(ctx, cx, cy + 38, cx - 26, cy + 50, "Lò phản ứng (k = 1)", "#0d9488");
  } else if (scientistId === "hahn") {
    const fProg = (t * 0.6) % 1;
    if (fProg < 0.38) {
      const inX = lerp(cx - 70, cx - 4, fProg / 0.38);
      drawSphere3D(ctx, inX, cy, 6, "cyan", { label: "n", glow: true });
      drawSphere3D(ctx, cx, cy, 22, "gold", { label: "U-236*", glow: true });
    } else {
      const splitProg = (fProg - 0.38) / 0.62;
      const bX = lerp(cx, cx + 54, splitProg);
      const bY = lerp(cy, cy - 30, splitProg);
      drawSphere3D(ctx, bX, bY, 14, "gold", { label: "I-138", glow: true });
      const kX = lerp(cx, cx + 54, splitProg);
      const kY = lerp(cy, cy + 30, splitProg);
      drawSphere3D(ctx, kX, kY, 11, "blue", { label: "Y-95", glow: true });
      for (let ni = -1; ni <= 1; ni++) {
        const snX = lerp(cx, cx + 78, splitProg);
        const snY = lerp(cy, cy + ni * 24, splitProg);
        drawSphere3D(ctx, snX, snY, 5, "cyan", { label: "n", glow: true });
      }
      if (splitProg < 0.35) {
        ctx.strokeStyle = `rgba(239, 68, 68, ${1 - splitProg * 2.8})`;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(cx, cy, splitProg * 80, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
    drawCalloutLabel(ctx, cx - 18, cy - 24, cx - 36, cy - 48, "²³⁵U hấp thụ neutron", "#38bdf8");
    drawCalloutLabel(ctx, cx + 38, cy, cx + 46, cy + 48, "Phân hạch tỏa ~200 MeV", "#f97316");
  } else if (scientistId === "libby") {
    drawFloorShadow(ctx, cx - 26, height - 16, 36, 0.32);
    ctx.strokeStyle = "#a16207";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(cx - 30, cy, 26, 0, Math.PI * 2);
    ctx.stroke();
    drawSphere3D(ctx, cx - 30, cy, 14, "gold", { label: "¹⁴C", glow: true });

    const bProg = (t * 0.9) % 1;
    const ex = lerp(cx - 18, cx + 64, bProg);
    const ey = lerp(cy, cy - 22, bProg);
    drawSphere3D(ctx, ex, ey, 6, "cyan", { label: "β⁻", glow: true });

    ctx.strokeStyle = "#14b8a6";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cx + 42, cy + 6, 18, 0, Math.PI * 2);
    ctx.stroke();
    const handAngle = t * 1.5;
    ctx.beginPath();
    ctx.moveTo(cx + 42, cy + 6);
    ctx.lineTo(cx + 42 + Math.cos(handAngle) * 12, cy + 6 + Math.sin(handAngle) * 12);
    ctx.stroke();

    drawCalloutLabel(ctx, cx - 30, cy - 24, cx - 34, cy - 48, "Đồng vị ¹⁴₆C (T = 5730 năm)", "#eab308");
    drawCalloutLabel(ctx, cx + 42, cy + 24, cx + 42, cy + 48, "Định tuổi cổ vật bằng β⁻", "#14b8a6");
  }
}
