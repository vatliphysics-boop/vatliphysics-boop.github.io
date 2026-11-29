import { SGK_25_1_HALF_ACTIVITY, SGK_TABLE_25_1 } from "@/lib/sgk-b25-decay";
import {
  drawBadgePill,
  drawFloorShadow,
  drawNucleusCluster3D,
  drawSphere3D,
  drawTiltedOrbitWithElectrons,
  easeInOutCubic,
  lerp,
  type SphereColorTheme,
} from "./canvas3d-primitives";

export function drawB22ToB25CardScene(
  ctx: CanvasRenderingContext2D,
  sceneKey: string,
  cx: number,
  cy: number,
  floorY: number,
  width: number,
  height: number,
  t: number,
  smoothP: number,
) {
  switch (sceneKey) {
    case "b22_fission_fusion": {
      const uX = 140;
      const split = (t * 0.6 + smoothP * 0.5) % 1;
      if (split < 0.45) {
        const nx = lerp(55, uX - 18, split / 0.45);
        drawSphere3D(ctx, nx, cy, 6.5, "blue", { label: "n", glow: true });
        drawSphere3D(ctx, uX, cy, 24, "gold", { label: "²³⁵U", glow: true });
      } else {
        const k = (split - 0.45) / 0.55;
        drawSphere3D(ctx, uX - k * 34, cy - k * 20, 16, "green", { label: "Y-95", glow: true });
        drawSphere3D(ctx, uX + k * 34, cy + k * 20, 18, "teal", { label: "I-138", glow: true });
        [-1, 0, 1].forEach((d) => {
          drawSphere3D(ctx, uX + k * 58, cy + d * k * 28, 5.5, "blue", { label: "n", glow: true });
        });
      }
      drawBadgePill(ctx, uX, floorY - 8, "Phân hạch ²³⁵U (~200 MeV)", "#b45309");

      const fX = 375;
      const fuse = (t * 0.65 + smoothP * 0.5) % 1;
      if (fuse < 0.5) {
        const k = easeInOutCubic(fuse * 2);
        drawSphere3D(ctx, lerp(fX - 48, fX - 8, k), cy, 13, "red", { label: "D", glow: true });
        drawSphere3D(ctx, lerp(fX + 48, fX + 8, k), cy, 15, "orange", { label: "T", glow: true });
      } else {
        const k = (fuse - 0.5) * 2;
        drawSphere3D(ctx, fX - k * 18, cy, 18, "gold", { label: "⁴He", glow: true });
        drawSphere3D(ctx, fX + k * 52, cy - k * 18, 7, "blue", { label: "n", glow: true });
      }
      drawBadgePill(ctx, fX, floorY - 8, "Nhiệt hạch D + T (17,6 MeV)", "#dc2626");
      break;
    }

    case "b23_three_rays_penetration": {
      const barriers = [
        { x: 195, lbl: "Giấy", col: "#cbd5e1", w: 8 },
        { x: 305, lbl: "Nhôm (mm)", col: "#60a5fa", w: 12 },
        { x: 425, lbl: "Chì (cm)", col: "#334155", w: 20 },
      ];
      barriers.forEach((b) => {
        ctx.fillStyle = b.col;
        ctx.beginPath();
        ctx.roundRect(b.x, 16, b.w, height - 38, 4);
        ctx.fill();
        drawBadgePill(ctx, b.x + b.w / 2, floorY - 6, b.lbl, "#1e293b");
      });

      const rayProg = (t * 0.65 + smoothP * 0.4) % 1;
      drawSphere3D(ctx, lerp(55, 188, rayProg), cy - 26, 9, "gold", { label: "α", glow: true });
      drawSphere3D(ctx, lerp(55, 298, rayProg), cy, 6.5, "cyan", { label: "β", glow: true });
      const gx = lerp(55, 440, rayProg);
      ctx.strokeStyle = "#f59e0b";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      for (let x = 55; x <= gx; x += 4) {
        const y = cy + 26 + Math.sin(x * 0.25 - t * 14) * 4;
        if (x === 55) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
      drawSphere3D(ctx, gx, cy + 26, 6, "teal", { label: "γ", glow: true });
      break;
    }

    case "b22_blackett_reaction": {
      const cycle = (t * 0.55 + smoothP * 0.5) % 1;
      const hitX = cx - 15;
      ctx.strokeStyle = "rgba(148, 163, 184, 0.35)";
      ctx.lineWidth = 2;
      [cy - 34, cy + 34].forEach((yL) => {
        ctx.beginPath();
        ctx.moveTo(45, yL);
        ctx.lineTo(width - 45, yL);
        ctx.stroke();
      });

      if (cycle < 0.45) {
        const ax = lerp(55, hitX, cycle / 0.45);
        ctx.strokeStyle = "#f59e0b";
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.moveTo(55, cy);
        ctx.lineTo(ax, cy);
        ctx.stroke();
        drawSphere3D(ctx, ax, cy, 11, "gold", { label: "⁴₂He", glow: true });
        drawSphere3D(ctx, hitX, cy, 16, "blue", { label: "¹⁴₇N", glow: true });
      } else {
        const after = (cycle - 0.45) / 0.55;
        ctx.strokeStyle = "#f59e0b";
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.moveTo(55, cy);
        ctx.lineTo(hitX, cy);
        ctx.stroke();

        const px = lerp(hitX, width - 55, after);
        const py = lerp(cy, cy - 38, after);
        ctx.strokeStyle = "#ef4444";
        ctx.lineWidth = 2;
        ctx.setLineDash([5, 3]);
        ctx.beginPath();
        ctx.moveTo(hitX, cy);
        ctx.lineTo(px, py);
        ctx.stroke();
        ctx.setLineDash([]);
        drawSphere3D(ctx, px, py, 9, "red", { label: "¹₁H", glow: true });

        const ox = lerp(hitX, hitX + 95, after);
        const oy = lerp(cy, cy + 28, after);
        ctx.strokeStyle = "#0284c7";
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.moveTo(hitX, cy);
        ctx.lineTo(ox, oy);
        ctx.stroke();
        drawSphere3D(ctx, ox, oy, 17, "cyan", { label: "¹⁷₈O", glow: true });
      }
      drawBadgePill(ctx, cx, floorY - 8, "⁴₂He + ¹⁴₇N → ¹⁷₈O + ¹₁H (Blackett 1925)", "#0f172a");
      break;
    }

    case "b22_conservation_laws": {
      drawSphere3D(ctx, 88, cy - 8, 16, "gold", { label: "⁴₂He", glow: true });
      drawSphere3D(ctx, 168, cy - 8, 22, "blue", { label: "¹⁴₇N", glow: true });
      ctx.fillStyle = "#334155";
      ctx.font = "900 18px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("+", 126, cy - 4);
      ctx.fillText("→", cx, cy - 4);
      drawSphere3D(ctx, 342, cy - 8, 24, "cyan", { label: "¹⁷₈O", glow: true });
      ctx.fillText("+", 392, cy - 4);
      drawSphere3D(ctx, 432, cy - 8, 12, "red", { label: "¹₁p", glow: true });

      drawBadgePill(ctx, 135, floorY - 8, "Trước: ∑A = 18 · ∑Z = 9", "#1d4ed8");
      drawBadgePill(ctx, 385, floorY - 8, "Sau: ∑A = 18 · ∑Z = 9 ✓", "#15803d");
      break;
    }

    case "b22_mass_defect":
    case "b22_binding_energy": {
      const merge = 0.5 + 0.5 * Math.sin(t * 2.1 + smoothP * Math.PI);
      const sep = lerp(52, 9, easeInOutCubic(merge));
      const coords: [number, number, SphereColorTheme, string][] = [
        [-sep, -sep * 0.45, "red", "p"],
        [sep, -sep * 0.45, "red", "p"],
        [-sep, sep * 0.45, "blue", "n"],
        [sep, sep * 0.45, "blue", "n"],
      ];
      coords.forEach(([dx, dy, col, lbl]) => {
        drawSphere3D(ctx, cx - 55 + dx, cy - 6 + dy, 12, col, { label: lbl, glow: true });
      });

      if (merge > 0.55) {
        const rWave = (merge - 0.5) * 95;
        ctx.strokeStyle = `rgba(234, 179, 8, ${1 - (merge - 0.5) * 1.8})`;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(cx - 55, cy - 6, rWave, 0, Math.PI * 2);
        ctx.stroke();
      }

      drawBadgePill(ctx, cx + 112, cy - 18, sceneKey === "b22_mass_defect" ? "Độ hụt khối" : "Năng lượng liên kết", "#b45309");
      drawBadgePill(
        ctx,
        cx + 112,
        cy + 14,
        sceneKey === "b22_mass_defect" ? "Khối lượng hạt nhân < Tổng nucleon rời" : "Giá trị tính trên mỗi nucleon",
        "#15803d",
      );
      break;
    }

    case "b23_becquerel_discovery":
    case "b23_deflection_field": {
      const srcX = 78;
      drawSphere3D(ctx, srcX, cy, 20, "slate", { label: "Nguồn", glow: true });

      ctx.fillStyle = "#1d4ed8";
      ctx.fillRect(150, 10, 220, 8);
      ctx.fillStyle = "#dc2626";
      ctx.fillRect(150, height - 22, 220, 8);

      const u = (t * 0.65 + smoothP * 0.4) % 1;
      const gx = lerp(srcX + 22, 435, u);
      drawSphere3D(ctx, gx, cy, 6.5, "teal", { label: "γ", glow: true });
      const ax = lerp(srcX + 22, 415, u);
      const ay = cy - u * u * 26;
      drawSphere3D(ctx, ax, ay, 10, "gold", { label: "α", glow: true });
      const bx = lerp(srcX + 22, 365, u);
      const by = cy + u * u * 42;
      drawSphere3D(ctx, bx, by, 6, "cyan", { label: "β⁻", glow: true });

      drawBadgePill(ctx, 445, cy - 28, "α (+2e)", "#b45309");
      drawBadgePill(ctx, 445, cy, "γ (0)", "#0f766e");
      drawBadgePill(ctx, 445, cy + 28, "β⁻ (−e)", "#0284c7");
      break;
    }

    case "b23_half_life_curve":
    case "b23_activity_geiger": {
      const stepT = Math.floor(((t * 0.35 + smoothP) % 1) * 4);
      const remaining = Math.round(16 * Math.pow(0.5, stepT));
      for (let i = 0; i < 16; i++) {
        const col = i % 4;
        const row = Math.floor(i / 4);
        const nx = 70 + col * 32;
        const ny = 24 + row * 24;
        const isAlive = i < remaining;
        drawSphere3D(ctx, nx, ny, 9.5, isAlive ? "green" : "slate", {
          label: isAlive ? "X" : "Y",
          glow: isAlive,
        });
      }
      drawBadgePill(ctx, cx + 88, cy - 18, `t = ${stepT}T → N còn ${remaining}/16 hạt`, "#15803d");
      drawBadgePill(ctx, cx + 88, cy + 16, "Số hạt chưa phân rã giảm dần", "#0f172a");
      break;
    }

    case "b24_reactor_core":
    case "b24_pwr_plant": {
      const rodDepth = 0.35 + 0.25 * Math.sin(t * 1.8);
      for (let i = 0; i < 3; i++) {
        const rx = 95 + i * 48;
        ctx.fillStyle = "#f59e0b";
        ctx.beginPath();
        ctx.roundRect(rx - 7, 26, 14, 76, 4);
        ctx.fill();
        ctx.fillStyle = "#334155";
        ctx.beginPath();
        ctx.roundRect(rx + 12, 12, 10, 70 * rodDepth, 3);
        ctx.fill();
      }
      for (let n = 0; n < 5; n++) {
        const nx = 85 + ((t * 95 + n * 37) % 120);
        const ny = 35 + Math.sin(t * 5 + n) * 25;
        drawSphere3D(ctx, nx, ny, 5.5, "cyan", { label: "n", glow: true });
      }
      drawBadgePill(ctx, cx + 105, cy - 16, "Thanh điều khiển hấp thụ neutron", "#b45309");
      drawBadgePill(ctx, cx + 105, cy + 16, "Phân hạch tạo nhiệt", "#0284c7");
      break;
    }

    case "b24_nuclear_medicine": {
      const distance = 128 * ((t * 0.9) % 1);
      ctx.fillStyle = "#334155";
      ctx.fillRect(cx - 153, cy - 29, 16, 58);
      ctx.fillRect(cx + 137, cy - 29, 16, 58);
      drawSphere3D(ctx, cx - distance, cy, 6, "teal", { label: "γ" });
      drawSphere3D(ctx, cx + distance, cy, 6, "teal", { label: "γ" });
      drawBadgePill(ctx, cx, 17, "Hủy cặp positron và electron (511 keV)", "#0f766e");
      drawBadgePill(ctx, cx, height - 16, "Hai đầu dò LYSO ghi nhận trùng phùng", "#334155");
      break;
    }

    case "b24_agri_industry": {
      drawSphere3D(ctx, 105, cy, 22, "gold", { label: "Nguồn" });
      const marker = 131 + 172 * ((t * 0.8) % 1);
      drawSphere3D(ctx, marker, cy, 6, "teal", { label: "γ" });
      ctx.fillStyle = "#047857";
      ctx.fillRect(321, cy - 28, 82, 56);
      drawBadgePill(ctx, 363, height - 18, "Sản phẩm được chiếu xạ", "#065f46");
      break;
    }

    case "b25_decay_data": {
      const left = 52;
      const right = width - 35;
      const top = 22;
      const bottom = height - 27;
      const x = (seconds: number) => left + ((right - left) * seconds) / 360;
      const y = (activity: number) => bottom - ((bottom - top) * activity) / 160;
      ctx.strokeStyle = "#334155";
      ctx.beginPath();
      ctx.moveTo(left, top);
      ctx.lineTo(left, bottom);
      ctx.lineTo(right, bottom);
      ctx.stroke();
      ctx.font = "600 11px system-ui, sans-serif";
      ctx.fillStyle = "#334155";
      ctx.textAlign = "right";
      for (const h of [0, 50, 100, 150]) ctx.fillText(String(h), left - 5, y(h) + 4);
      ctx.textAlign = "center";
      for (const seconds of [0, 60, 120, 180, 240, 300, 360]) ctx.fillText(String(seconds), x(seconds), bottom + 12);
      ctx.fillText("Hoạt độ (Bq)", left + 26, 11);
      ctx.fillText("Thời gian (s)", right - 39, height - 3);
      const half = y(SGK_25_1_HALF_ACTIVITY);
      ctx.strokeStyle = "#a16207";
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(left, half);
      ctx.lineTo(right, half);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = "#0f766e";
      for (const { t: seconds, h } of SGK_TABLE_25_1) {
        ctx.beginPath();
        ctx.arc(x(seconds), y(h), 4, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }

    default: {
      drawFloorShadow(ctx, cx, floorY, 44, 0.28);
      drawTiltedOrbitWithElectrons(ctx, cx, cy - 4, 65, 24, Math.PI / 6, 2, t, 2.4);
      drawTiltedOrbitWithElectrons(ctx, cx, cy - 4, 65, 24, -Math.PI / 6, 2, t + 1.5, 2.4);
      drawNucleusCluster3D(ctx, cx, cy - 4, 14, 0.5, 7, t);
      break;
    }
  }
}
