"use client";

import type { ReactNode } from "react";
import { useCallback, useRef, useState } from "react";

/**
 * Exports the primary <svg> inside `container` as a crisp 2x high-DPI PNG image
 * for teachers & students to insert into lesson plans and worksheets.
 */
export async function exportSvgContainerToPng(
  container: HTMLElement | null,
  baseFilename: string,
): Promise<boolean> {
  if (!container || typeof window === "undefined") return false;
  const svg = container.querySelector("svg");
  if (!svg) return false;

  const rect = svg.getBoundingClientRect();
  const vb = svg.viewBox?.baseVal;
  const logicalW = Math.max(640, Math.round(vb?.width || rect.width || 900));
  const logicalH = Math.max(360, Math.round(vb?.height || rect.height || 500));
  const scale = 2;

  const clone = svg.cloneNode(true) as SVGSVGElement;
  clone.setAttribute("xmlns", "http://www.w3.org/2000/svg");
  clone.setAttribute("width", String(logicalW * scale));
  clone.setAttribute("height", String(logicalH * scale));
  if (!clone.getAttribute("viewBox") && vb && vb.width > 0 && vb.height > 0) {
    clone.setAttribute("viewBox", `${vb.x} ${vb.y} ${vb.width} ${vb.height}`);
  }

  const xml = new XMLSerializer().serializeToString(clone);
  const svgBlob = new Blob([xml], { type: "image/svg+xml;charset=utf-8" });
  const blobUrl = URL.createObjectURL(svgBlob);

  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const image = new Image();
      image.onload = () => resolve(image);
      image.onerror = (err) => reject(err);
      image.src = blobUrl;
    });

    const canvas = document.createElement("canvas");
    canvas.width = logicalW * scale;
    canvas.height = logicalH * scale;
    const ctx = canvas.getContext("2d");
    if (!ctx) return false;

    ctx.fillStyle = "#08101f";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

    const pngUrl = canvas.toDataURL("image/png");
    const link = document.createElement("a");
    link.href = pngUrl;
    link.download = `${baseFilename.replace(/[^a-zA-Z0-9_-]/g, "-")}-so-do-2d.png`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    return true;
  } catch {
    return false;
  } finally {
    URL.revokeObjectURL(blobUrl);
  }
}

export function Schematic2DPaneWrapper({
  apparatusId,
  title,
  compact = false,
  children,
}: {
  readonly apparatusId: string;
  readonly title: string;
  readonly compact?: boolean;
  readonly children: ReactNode;
}) {
  const hostRef = useRef<HTMLDivElement>(null);
  const [exportStatus, setExportStatus] = useState<"idle" | "done" | "error">("idle");

  const handleExport = useCallback(async () => {
    const ok = await exportSvgContainerToPng(hostRef.current, apparatusId);
    setExportStatus(ok ? "done" : "error");
    setTimeout(() => setExportStatus("idle"), 2600);
  }, [apparatusId]);

  return (
    <div
      data-testid={`v3-schematic-2d-pane-${apparatusId}`}
      style={{
        background: "#08101f",
        border: compact ? "1px solid #1e293b" : "none",
        borderRadius: compact ? "10px" : "0",
        overflow: "hidden",
        display: "flex",
        flexDirection: "column",
      }}
    >
      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          alignItems: "center",
          justifyContent: "space-between",
          gap: "8px",
          padding: "8px 12px",
          background: "#0f172a",
          borderBottom: "1px solid #1e293b",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
          <span
            style={{
              padding: "2px 8px",
              borderRadius: "999px",
              fontSize: "11px",
              fontWeight: 700,
              background: "rgba(16, 185, 129, 0.16)",
              border: "1px solid #10b981",
              color: "#6ee7b7",
            }}
          >
            SƠ ĐỒ NGUYÊN LÍ 2D CHUẨN SGK &amp; ĐỀ THI
          </span>
          <span style={{ fontSize: "12.5px", fontWeight: 600, color: "#e2e8f0" }}>{title}</span>
        </div>

        <button
          type="button"
          data-testid={`v3-export-png-${apparatusId}`}
          onClick={handleExport}
          style={{
            padding: "5px 10px",
            borderRadius: "6px",
            fontSize: "12px",
            fontWeight: 700,
            cursor: "pointer",
            border: "1px solid #38bdf8",
            background: exportStatus === "done" ? "#065f46" : "#0c4a6e",
            color: "#f8fafc",
          }}
        >
          {exportStatus === "done"
            ? "✓ Đã xuất PNG nét cao (2x)"
            : exportStatus === "error"
              ? "Không tìm thấy SVG để xuất"
              : "⬇ Xuất ảnh sơ đồ PNG"}
        </button>
      </div>

      <div
        ref={hostRef}
        data-testid={`v3-fallback-svg-${apparatusId}`}
        style={{ padding: compact ? "10px" : "12px", flex: 1, minWidth: 0 }}
      >
        {children}
      </div>
    </div>
  );
}
