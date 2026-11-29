import {
  drawBadgePill,
  drawFloorShadow,
  drawNucleusCluster3D,
  drawSphere3D,
  drawTiltedOrbitWithElectrons,
  easeInOutCubic,
  lerp,
} from "./canvas3d-primitives";

export function drawB21CardScene(
  ctx: CanvasRenderingContext2D,
  sceneKey: string,
  cx: number,
  cy: number,
  floorY: number,
  width: number,
  t: number,
  smoothP: number,
): boolean {
  switch (sceneKey) {
    case "ruth_plum_pudding": {
      drawFloorShadow(ctx, cx, floorY, 48, 0.22);
      drawSphere3D(ctx, cx, cy, 42, "orange", { glow: true, alpha: 0.78 });
      const eOffsets = [
        [-18, -14],
        [18, -14],
        [0, 0],
        [-18, 15],
        [18, 15],
      ];
      eOffsets.forEach(([ox, oy], i) => {
        const dx = Math.sin(t * 3.5 + i) * 2.5;
        const dy = Math.cos(t * 3.2 + i) * 2.5;
        drawSphere3D(ctx, cx + ox + dx, cy + oy + dy, 6.5, "cyan", {
          label: "-",
          glow: true,
        });
      });
      [-22, 0, 22].forEach((rowY, rIdx) => {
        ctx.strokeStyle = "rgba(239, 68, 68, 0.35)";
        ctx.lineWidth = 2;
        ctx.setLineDash([6, 4]);
        ctx.beginPath();
        ctx.moveTo(45, cy + rowY);
        ctx.lineTo(width - 45, cy + rowY);
        ctx.stroke();
        ctx.setLineDash([]);

        const beamT = (t * 0.65 + rIdx * 0.28 + smoothP * 0.5) % 1;
        const ax = lerp(55, width - 55, beamT);
        drawSphere3D(ctx, ax, cy + rowY, 7.5, "gold", {
          label: "α",
          glow: true,
        });
      });
      drawBadgePill(ctx, 92, 20, "Chùm hạt α (+2e)", "#991b1b");
      drawBadgePill(ctx, width - 102, 20, "Đường đi gần thẳng", "#9a3412");
      return true;
    }

    case "ruth_apparatus": {
      ctx.strokeStyle = "rgba(100, 116, 139, 0.45)";
      ctx.lineWidth = 2;
      ctx.setLineDash([4, 3]);
      ctx.beginPath();
      ctx.arc(cx + 15, cy, 48, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.strokeStyle = "#16a34a";
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(cx + 15, cy, 48, -Math.PI * 0.78, Math.PI * 0.78);
      ctx.stroke();

      drawFloorShadow(ctx, 105, floorY, 26, 0.25);
      ctx.fillStyle = "#334155";
      ctx.strokeStyle = "#94a3b8";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(78, cy - 16, 52, 32, 6);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#f8fafc";
      ctx.font = "800 11px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("Nguồn R (α)", 104, cy + 4);

      ctx.fillStyle = "#f59e0b";
      ctx.beginPath();
      ctx.roundRect(cx + 12, cy - 30, 6, 60, 3);
      ctx.fill();

      for (let i = 0; i < 4; i++) {
        const cycle = (t * 0.85 + i * 0.25) % 1;
        const foilX = cx + 15;
        if (cycle < 0.45) {
          const x = lerp(130, foilX, cycle / 0.45);
          drawSphere3D(ctx, x, cy, 6, "gold", { label: "α", glow: true });
        } else {
          const after = (cycle - 0.45) / 0.55;
          const angle = i === 0 ? 0 : i === 1 ? -0.45 : i === 2 ? 0.35 : 2.55;
          const hitX = foilX + Math.cos(angle) * 48 * after;
          const hitY = cy + Math.sin(angle) * 48 * after;
          drawSphere3D(ctx, hitX, hitY, 5.5, i === 3 ? "red" : "gold", { glow: true });
          if (after > 0.82) {
            drawSphere3D(ctx, foilX + Math.cos(angle) * 48, cy + Math.sin(angle) * 48, 9, "green", {
              glow: true,
            });
          }
        }
      }
      drawBadgePill(ctx, cx + 132, cy - 16, "(1) Đốm sáng dày đặc", "#15803d");
      drawBadgePill(ctx, cx - 72, cy + 36, "(2) Bật ngược ~10⁻⁴", "#be123c");
      return true;
    }

    case "ruth_straight_beam": {
      const lattice = [
        [cx - 55, cy - 28],
        [cx + 55, cy - 28],
        [cx, cy],
        [cx - 55, cy + 28],
        [cx + 55, cy + 28],
      ];
      lattice.forEach(([gx, gy], idx) => {
        drawTiltedOrbitWithElectrons(
          ctx,
          gx,
          gy,
          24,
          11,
          (idx * Math.PI) / 5,
          1,
          t + idx,
          2.6,
          "rgba(217, 119, 6, 0.32)",
          "cyan",
          4,
        );
        drawSphere3D(ctx, gx, gy, 5.5, "gold", { glow: true });
      });

      [-38, -14, 14, 38].forEach((offsetY, i) => {
        const y = cy + offsetY;
        ctx.strokeStyle = "rgba(22, 163, 74, 0.45)";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(40, y);
        ctx.lineTo(width - 40, y);
        ctx.stroke();

        const prog = (t * 0.75 + i * 0.23 + smoothP * 0.4) % 1;
        const ax = lerp(48, width - 48, prog);
        drawSphere3D(ctx, ax, y, 6.5, "red", { label: "α", glow: true });
      });
      drawBadgePill(ctx, width - 92, 20, "Phần lớn đi gần thẳng", "#15803d");
      return true;
    }

    case "ruth_coulomb_deflect": {
      const nucX = cx + 10;
      const nucY = cy + 12;
      drawFloorShadow(ctx, nucX, floorY, 34, 0.28);
      drawSphere3D(ctx, nucX, nucY, 21, "gold", {
        label: "+79e",
        subLabel: "Au",
        glow: true,
        pulsate: Math.sin(t * 4),
      });

      ctx.strokeStyle = "rgba(2, 132, 199, 0.55)";
      ctx.lineWidth = 2.5;
      ctx.setLineDash([5, 3]);
      ctx.beginPath();
      ctx.moveTo(55, cy - 4);
      ctx.quadraticCurveTo(nucX - 18, cy - 4, nucX + 120, cy - 46);
      ctx.stroke();
      ctx.setLineDash([]);

      const u = (t * 0.55 + smoothP * 0.65) % 1;
      const p0x = 55;
      const p0y = cy - 4;
      const p1x = nucX - 18;
      const p1y = cy - 4;
      const p2x = nucX + 120;
      const p2y = cy - 46;
      const ax = (1 - u) * (1 - u) * p0x + 2 * (1 - u) * u * p1x + u * u * p2x;
      const ay = (1 - u) * (1 - u) * p0y + 2 * (1 - u) * u * p1y + u * u * p2y;

      const dist = Math.hypot(ax - nucX, ay - nucY);
      if (dist < 95) {
        const ux = (ax - nucX) / dist;
        const uy = (ay - nucY) / dist;
        const fLen = Math.min(38, (2200 / (dist * dist)) * 18);
        ctx.strokeStyle = "#ef4444";
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(ax, ay);
        ctx.lineTo(ax + ux * fLen, ay + uy * fLen);
        ctx.stroke();
      }

      drawSphere3D(ctx, ax, ay, 10, "red", { label: "α", subLabel: "+2e", glow: true });
      drawBadgePill(ctx, nucX + 125, cy + 18, "Lực đẩy Coulomb", "#0369a1");
      return true;
    }

    case "ruth_backscatter": {
      const nucX = cx + 55;
      drawFloorShadow(ctx, nucX, floorY, 36, 0.3);
      drawSphere3D(ctx, nucX, cy, 23, "gold", {
        label: "+79e",
        subLabel: "Au",
        glow: true,
      });

      const u = (t * 0.5 + smoothP * 0.6) % 1;
      const turnX = nucX - 34;
      const ax = u < 0.5 ? lerp(65, turnX, easeInOutCubic(u * 2)) : lerp(turnX, 75, easeInOutCubic((u - 0.5) * 2));
      const ay = u < 0.5 ? cy - 4 : lerp(cy - 4, cy + 32, easeInOutCubic((u - 0.5) * 2));

      ctx.strokeStyle = "#e11d48";
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(65, cy - 4);
      ctx.lineTo(turnX, cy - 4);
      ctx.lineTo(75, cy + 32);
      ctx.stroke();

      if (Math.abs(u - 0.5) < 0.14) {
        const ringR = (0.14 - Math.abs(u - 0.5)) * 180;
        ctx.strokeStyle = "rgba(244, 63, 94, 0.7)";
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(turnX, cy, ringR, 0, Math.PI * 2);
        ctx.stroke();
      }

      drawSphere3D(ctx, ax, ay, 10.5, "red", { label: "α", glow: true });
      drawBadgePill(ctx, 135, cy - 28, "Va chạm trực diện → Bật ngược > 90°", "#be123c");
      return true;
    }

    case "nuc_proton": {
      const px = cx - 55;
      const floatY = cy + Math.sin(t * 2.5) * 4;
      drawFloorShadow(ctx, px, floorY, 38, 0.3);
      drawSphere3D(ctx, px, floatY, 34, "red", {
        label: "p",
        subLabel: "+1e",
        glow: true,
        pulsate: Math.sin(t * 3),
      });
      for (let i = 0; i < 3; i++) {
        const a = t * 2.4 + (i * Math.PI * 2) / 3;
        drawSphere3D(ctx, px + Math.cos(a) * 46, floatY + Math.sin(a) * 18, 7, i < 2 ? "gold" : "cyan", {
          label: i < 2 ? "u" : "d",
          glow: true,
        });
      }
      drawBadgePill(ctx, cx + 105, cy - 18, "Điện tích: q = +e ≈ +1,6·10⁻¹⁹ C", "#b91c1c");
      drawBadgePill(ctx, cx + 105, cy + 14, "Khối lượng: Proton ≈ 1,00728 u", "#1e293b");
      return true;
    }

    case "nuc_neutron": {
      const nx = cx - 55;
      const floatY = cy + Math.sin(t * 2.5 + 1) * 4;
      drawFloorShadow(ctx, nx, floorY, 38, 0.3);
      drawSphere3D(ctx, nx, floatY, 34, "blue", {
        label: "n",
        subLabel: "q = 0",
        glow: true,
        pulsate: Math.cos(t * 3),
      });
      for (let i = 0; i < 3; i++) {
        const a = -t * 2.2 + (i * Math.PI * 2) / 3;
        drawSphere3D(ctx, nx + Math.cos(a) * 46, floatY + Math.sin(a) * 18, 7, i === 0 ? "gold" : "cyan", {
          label: i === 0 ? "u" : "d",
          glow: true,
        });
      }
      drawBadgePill(ctx, cx + 105, cy - 18, "Trung hoà điện (q = 0) · Phát hiện 1932", "#1d4ed8");
      drawBadgePill(ctx, cx + 105, cy + 14, "Khối lượng: Neutron ≈ 1,00866 u", "#1e293b");
      return true;
    }

    case "nuc_silicon28": {
      const gather = easeInOutCubic(0.35 + 0.65 * (0.5 + 0.5 * Math.sin(t * 1.4 + smoothP * Math.PI)));
      const leftX = lerp(cx - 115, cx, gather);
      const rightX = lerp(cx + 115, cx, gather);

      if (gather < 0.85) {
        drawNucleusCluster3D(ctx, leftX, cy, 14, 1.0, 6.8, t, "14 Proton (+)");
        drawNucleusCluster3D(ctx, rightX, cy, 14, 0.0, 6.8, -t, "14 Neutron (0)");
      } else {
        drawFloorShadow(ctx, cx, floorY, 44, 0.32);
        drawNucleusCluster3D(ctx, cx, cy - 4, 28, 0.5, 7.2, t, "Hạt nhân ²⁸₁₄Si (A = 28)");
      }
      drawBadgePill(ctx, 108, 22, "Z = 14 Proton", "#dc2626");
      drawBadgePill(ctx, width - 108, 22, "N = 14 Neutron", "#2563eb");
      return true;
    }

    case "nuc_mass_concentration": {
      // Bainbridge magnetic deflection chamber comparing heavy ion (R_ion >> R_e) at equal v
      ctx.fillStyle = "rgba(15, 23, 42, 0.86)";
      ctx.strokeStyle = "#334155";
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.roundRect(70, 14, width - 140, floorY - 12, 10);
      ctx.fill();
      ctx.stroke();

      const entryX = 115;
      const entryY = floorY - 18;
      // Electron tight semicircle (tiny mass m_e)
      ctx.strokeStyle = "#38bdf8";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(entryX + 16, entryY, 16, Math.PI, 0);
      ctx.stroke();

      // Proton/Nucleus large arc (m_p ≈ 1836 m_e -> R = mv/qB)
      ctx.strokeStyle = "#f59e0b";
      ctx.lineWidth = 2.8;
      ctx.beginPath();
      ctx.arc(entryX + 125, entryY, 125, Math.PI, Math.PI * 0.42, true);
      ctx.stroke();

      const prog = (t * 0.65 + smoothP * 0.4) % 1;
      const eAng = Math.PI * (1 - prog);
      drawSphere3D(ctx, entryX + 16 + Math.cos(eAng) * 16, entryY - Math.sin(eAng) * 16, 5, "cyan", {
        label: "e⁻",
        glow: true,
      });
      const pAng = Math.PI - prog * Math.PI * 0.58;
      drawSphere3D(ctx, entryX + 125 + Math.cos(pAng) * 125, entryY - Math.sin(pAng) * 125, 11, "red", {
        label: "p⁺",
        glow: true,
      });

      drawBadgePill(ctx, 155, 28, "Khối phổ kế B: R = mv/(|q|B)", "#0f766e");
      drawBadgePill(ctx, width - 155, 28, "m_hạt nhân chiếm > 99,95%", "#b45309");
      return true;
    }

    case "nuc_amu_unit": {
      const leftX = cx - 95;
      drawFloorShadow(ctx, leftX, floorY, 36, 0.26);
      drawTiltedOrbitWithElectrons(ctx, leftX, cy, 42, 16, Math.PI / 6, 3, t, 2.4);
      drawTiltedOrbitWithElectrons(ctx, leftX, cy, 42, 16, -Math.PI / 6, 3, t + 1, 2.4);
      drawNucleusCluster3D(ctx, leftX, cy, 12, 0.5, 6, t);

      const sliceT = (t * 0.55 + smoothP * 0.5) % 1;
      const sx = lerp(leftX + 35, cx + 85, easeInOutCubic(sliceT));
      const sy = cy - Math.sin(sliceT * Math.PI) * 18;
      drawSphere3D(ctx, sx, sy, 18, "teal", { label: "1 u", glow: true });
      drawBadgePill(ctx, cx + 95, floorY - 12, "1 amu ≈ 1,66054 · 10⁻²⁷ kg", "#0d9488");
      return true;
    }

    case "size_formula_sphere": {
      const aValues = [1, 8, 27, 64];
      const idx = Math.floor(((t * 0.45 + smoothP) % 1) * aValues.length);
      const A = aValues[idx];
      const cbrtA = Math.round(Math.pow(A, 1 / 3));
      const radiusPx = 12 * cbrtA;

      drawFloorShadow(ctx, cx - 45, floorY, radiusPx * 1.1, 0.3);
      drawSphere3D(ctx, cx - 45, cy, radiusPx, "teal", { label: `A = ${A}` });

      ctx.strokeStyle = "#0284c7";
      ctx.lineWidth = 2.2;
      ctx.setLineDash([5, 3]);
      ctx.beginPath();
      ctx.arc(cx - 45, cy, radiusPx + 6, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);

      drawBadgePill(ctx, cx + 105, cy - 16, `Số khối A = ${A}`, "#0284c7");
      drawBadgePill(ctx, cx + 105, cy + 16, `Bán kính ước tính: ${(1.2 * cbrtA).toFixed(1).replace(".", ",")} fm`, "#0f172a");
      return true;
    }

    case "size_table_light": {
      const items = [
        { sym: "¹H", A: 1, Z: 1, r: "0,9 fm", x: 85, size: 9 },
        { sym: "⁴He", A: 4, Z: 2, r: "1,7 fm", x: 195, size: 14 },
        { sym: "¹⁶O", A: 16, Z: 8, r: "2,7 fm", x: 315, size: 21 },
        { sym: "²⁸Si", A: 28, Z: 14, r: "3,1 fm", x: 435, size: 25 },
      ];
      items.forEach((it) => {
        drawFloorShadow(ctx, it.x, floorY, it.size * 1.1, 0.25);
        drawNucleusCluster3D(ctx, it.x, cy - 6, it.A, it.Z / it.A, Math.max(4, it.size * 0.22), t);
        drawBadgePill(ctx, it.x, floorY - 8, `${it.sym}: ${it.r}`, "#15803d");
      });
      return true;
    }

    case "size_table_heavy": {
      const items = [
        { sym: "⁵⁶Fe", r: "3,7 fm", x: 85, size: 20, col: "blue" as const },
        { sym: "¹¹⁴Cd", r: "4,6 fm", x: 195, size: 24, col: "teal" as const },
        { sym: "¹⁹⁷Au", r: "5,4 fm", x: 315, size: 28, col: "gold" as const },
        { sym: "²³⁸U", r: "5,9 fm", x: 435, size: 32, col: "red" as const },
      ];
      items.forEach((it) => {
        drawFloorShadow(ctx, it.x, floorY, it.size * 1.1, 0.28);
        drawSphere3D(ctx, it.x, cy - 8, it.size, it.col, { label: it.sym, glow: true });
        drawBadgePill(ctx, it.x, floorY - 8, `R = ${it.r}`, "#b45309");
      });
      return true;
    }

    case "size_atom_vs_nucleus": {
      const atomX = 135;
      drawTiltedOrbitWithElectrons(ctx, atomX, cy, 52, 20, Math.PI / 6, 2, t, 2.5);
      drawTiltedOrbitWithElectrons(ctx, atomX, cy, 52, 20, -Math.PI / 6, 2, t + 1.4, 2.5);
      drawSphere3D(ctx, atomX, cy, 4, "red", { glow: true });

      const zoomX = 365;
      ctx.fillStyle = "rgba(14, 165, 233, 0.12)";
      ctx.strokeStyle = "rgba(14, 165, 233, 0.55)";
      ctx.lineWidth = 1.5;
      ctx.setLineDash([4, 3]);
      ctx.beginPath();
      ctx.moveTo(atomX, cy - 4);
      ctx.lineTo(zoomX, cy - 36);
      ctx.lineTo(zoomX, cy + 36);
      ctx.lineTo(atomX, cy + 4);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.setLineDash([]);

      drawNucleusCluster3D(ctx, zoomX, cy, 12, 0.5, 6.8, t);
      drawBadgePill(ctx, atomX, floorY - 8, "Nguyên tử ~ 10⁻¹⁰ m", "#0369a1");
      drawBadgePill(ctx, zoomX, floorY - 8, "Hạt nhân ~ 10⁻¹⁴ m", "#be123c");
      return true;
    }

    case "size_quark_scale": {
      const stages = [
        { lbl: "Tinh thể", scale: "10⁻² m", col: "slate" as const, x: 52 },
        { lbl: "Phân tử", scale: "10⁻⁹ m", col: "teal" as const, x: 132 },
        { lbl: "Nguyên tử", scale: "10⁻¹⁰ m", col: "cyan" as const, x: 212 },
        { lbl: "Hạt nhân", scale: "10⁻¹⁴ m", col: "gold" as const, x: 292 },
        { lbl: "Proton", scale: "10⁻¹⁵ m", col: "red" as const, x: 372 },
        { lbl: "Quark", scale: "<10⁻¹⁸ m", col: "orange" as const, x: 458 },
      ];
      stages.forEach((st, i) => {
        if (i < stages.length - 1) {
          ctx.strokeStyle = "rgba(100,116,139,0.45)";
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(st.x + 22, cy - 6);
          ctx.lineTo(stages[i + 1].x - 22, cy - 6);
          ctx.stroke();
        }
        if (i === 5) {
          ctx.strokeStyle = "rgba(225, 29, 72, 0.5)";
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.arc(st.x, cy - 6, 22, 0, Math.PI * 2);
          ctx.stroke();
          for (let q = 0; q < 3; q++) {
            const a = t * 3.2 + (q * Math.PI * 2) / 3;
            drawSphere3D(ctx, st.x + Math.cos(a) * 11, cy - 6 + Math.sin(a) * 11, 6.5, q < 2 ? "gold" : "cyan", {
              label: q < 2 ? "u" : "d",
              glow: true,
            });
          }
        } else {
          drawSphere3D(ctx, st.x, cy - 6, 18, st.col, { label: st.lbl.slice(0, 2), glow: true });
        }
        drawBadgePill(ctx, st.x, floorY - 8, st.scale, "#1e293b");
      });
      return true;
    }

    case "not_rule_azx":
    case "not_carbon12":
    case "not_helium4":
    case "not_nitrogen14":
    case "not_gold197": {
      const spec =
        sceneKey === "not_carbon12"
          ? { a: "12", z: "6", sym: "C", p: 6, n: 6 }
          : sceneKey === "not_helium4"
          ? { a: "4", z: "2", sym: "He", p: 2, n: 2 }
          : sceneKey === "not_nitrogen14"
          ? { a: "14", z: "7", sym: "N", p: 7, n: 7 }
          : sceneKey === "not_gold197"
          ? { a: "197", z: "79", sym: "Au", p: 14, n: 18 }
          : { a: "A", z: "Z", sym: "X", p: 6, n: 6 };

      ctx.fillStyle = "#1e293b";
      ctx.strokeStyle = "#f59e0b";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(62, cy - 38, 92, 76, 14);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = "#facc15";
      ctx.font = "800 17px sans-serif";
      ctx.textAlign = "right";
      ctx.fillText(spec.a, 96, cy - 10);
      ctx.fillStyle = "#f87171";
      ctx.fillText(spec.z, 96, cy + 20);
      ctx.fillStyle = "#ffffff";
      ctx.font = "900 32px sans-serif";
      ctx.textAlign = "left";
      ctx.fillText(spec.sym, 102, cy + 12);

      drawFloorShadow(ctx, cx + 10, floorY, 38, 0.28);
      drawTiltedOrbitWithElectrons(ctx, cx + 10, cy, 48, 18, Math.PI / 6, 2, t, 2.3);
      drawNucleusCluster3D(ctx, cx + 10, cy, spec.p + spec.n, spec.p / (spec.p + spec.n), 6.5, t);

      drawBadgePill(ctx, width - 108, cy - 22, `Số proton Z = ${spec.z}`, "#dc2626");
      drawBadgePill(ctx, width - 108, cy + 4, `Số khối A = ${spec.a}`, "#d97706");
      drawBadgePill(
        ctx,
        width - 108,
        cy + 30,
        spec.a === "A" ? "Số neutron N = A − Z" : `Số neutron N = ${Number(spec.a) - Number(spec.z)}`,
        "#2563eb",
      );
      return true;
    }

    case "iso_definition":
    case "iso_hydrogen": {
      const isotopes = [
        { name: "¹₁H (Protium)", n: 0, x: 105 },
        { name: "²₁D (Deuterium)", n: 1, x: 260 },
        { name: "³₁T (Tritium)", n: 2, x: 415 },
      ];
      isotopes.forEach((iso, idx) => {
        drawFloorShadow(ctx, iso.x, floorY, 34, 0.24);
        drawTiltedOrbitWithElectrons(ctx, iso.x, cy - 4, 38, 15, Math.PI / 7, 1, t + idx, 2.8);
        drawSphere3D(ctx, iso.x - (iso.n > 0 ? 5 : 0), cy - 4, 9, "red", { label: "+", glow: true });
        if (iso.n >= 1) drawSphere3D(ctx, iso.x + 7, cy - 6, 9, "blue", { label: "0", glow: true });
        if (iso.n >= 2) drawSphere3D(ctx, iso.x + 2, cy + 5, 9, "blue", { label: "0", glow: true });
        drawBadgePill(ctx, iso.x, floorY - 8, `${iso.name}: 1p, ${iso.n}n`, idx === 2 ? "#be123c" : "#0284c7");
      });
      return true;
    }

    case "iso_carbon": {
      const cIsotopes = [
        { name: "¹²₆C (6p, 6n)", total: 12, x: 105, col: "#15803d" },
        { name: "¹³₆C (6p, 7n)", total: 13, x: 260, col: "#0369a1" },
        { name: "¹⁴₆C (6p, 8n)", total: 14, x: 415, col: "#b91c1c" },
      ];
      cIsotopes.forEach((iso, idx) => {
        drawFloorShadow(ctx, iso.x, floorY, 36, 0.26);
        drawTiltedOrbitWithElectrons(ctx, iso.x, cy - 4, 42, 16, Math.PI / 6, 2, t + idx, 2.4);
        drawNucleusCluster3D(ctx, iso.x, cy - 4, iso.total, 6 / iso.total, 6.2, t + idx);
        drawBadgePill(ctx, iso.x, floorY - 8, iso.name, iso.col);
      });
      return true;
    }

    case "iso_stable_vs_radioactive": {
      const leftX = 140;
      const rightX = 365;
      drawFloorShadow(ctx, leftX, floorY, 36, 0.25);
      drawNucleusCluster3D(ctx, leftX, cy - 4, 12, 0.5, 6.5, t);
      drawBadgePill(ctx, leftX, floorY - 8, "Carbon-12 bền", "#15803d");

      drawFloorShadow(ctx, rightX, floorY, 36, 0.25);
      drawNucleusCluster3D(ctx, rightX, cy - 4, 14, 6 / 14, 6.5, t);
      drawBadgePill(ctx, rightX, floorY - 8, "Carbon-14 phóng xạ", "#be123c");
      return true;
    }

    case "iso_density_question": {
      const x1 = 150;
      const x2 = 370;
      for (const [x, a] of [[x1, 12], [x2, 13]]) {
        ctx.strokeStyle = "rgba(100, 116, 139, 0.55)";
        ctx.lineWidth = 2;
        ctx.setLineDash([4, 3]);
        ctx.beginPath();
        ctx.arc(x, cy - 6, 38, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
        drawNucleusCluster3D(ctx, x, cy - 6, a, 6 / a, 5, t);
      }
      drawBadgePill(ctx, x1, floorY - 8, "Carbon-12: 6 neutron", "#0284c7");
      drawBadgePill(ctx, x2, floorY - 8, "Carbon-13: 7 neutron", "#b45309");
      return true;
    }

    default:
      return false;
  }
}
