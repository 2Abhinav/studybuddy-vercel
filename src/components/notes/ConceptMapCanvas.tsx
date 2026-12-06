import React, { useEffect, useRef } from "react";
import { extractKeywords } from "../../utils/study";

export const ConceptMapCanvas: React.FC<{ notes: string; title: string }> = ({ notes, title }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const cvs = canvasRef.current;
    if (!cvs) return;
    const isDark = document.documentElement.getAttribute("data-theme") === "dark";
    const accent = isDark ? "#6E9D7F" : "#527B61";
    const nodeBg = isDark ? "#222624" : "#FFFFFF";
    const borderCol = isDark ? "#3A413D" : "#D5D8D0";
    const ink = isDark ? "#ECEEEB" : "#202321";

    const ctx = cvs.getContext("2d");
    if (!ctx) return;
    const dpr = window.devicePixelRatio || 1;
    const W = cvs.offsetWidth || 640;
    const H = 300;
    cvs.width = W * dpr;
    cvs.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const terms = extractKeywords(notes, 10);
    const nodes = [{ label: title === "(Scratchpad)" ? "Notes Core" : title, x: W / 2, y: H / 2, r: 24, core: true }];
    terms.forEach((t, i) => {
      const a = (i / Math.max(1, terms.length)) * Math.PI * 2;
      nodes.push({
        label: t,
        x: W / 2 + Math.cos(a) * (92 + (i % 2) * 32),
        y: H / 2 + Math.sin(a) * (76 + (i % 2) * 28),
        r: 14,
        core: false,
      });
    });

    const paint = () => {
      ctx.clearRect(0, 0, W, H);
      for (let i = 1; i < nodes.length; i++) {
        ctx.strokeStyle = borderCol;
        ctx.lineWidth = 1.25;
        ctx.beginPath();
        ctx.moveTo(nodes[0].x, nodes[0].y);
        ctx.lineTo(nodes[i].x, nodes[i].y);
        ctx.stroke();
      }
      for (const n of nodes) {
        ctx.fillStyle = n.core ? accent : nodeBg;
        ctx.strokeStyle = n.core ? accent : borderCol;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(n.x, n.y, n.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = ink;
        ctx.font = "500 11.5px Inter, sans-serif";
        ctx.textAlign = "center";
        ctx.fillText(n.label.slice(0, 18), n.x, n.y + n.r + 14);
      }
    };

    let drag: (typeof nodes)[number] | null = null;
    const onDown = (e: MouseEvent) => {
      const r = cvs.getBoundingClientRect();
      drag = nodes.find((n) => Math.hypot(n.x - (e.clientX - r.left), n.y - (e.clientY - r.top)) < n.r + 12) || null;
    };
    const onMove = (e: MouseEvent) => {
      if (!drag) return;
      const r = cvs.getBoundingClientRect();
      drag.x = Math.max(36, Math.min(W - 36, e.clientX - r.left));
      drag.y = Math.max(28, Math.min(H - 30, e.clientY - r.top));
      paint();
    };
    const onUp = () => { drag = null; };

    cvs.addEventListener("mousedown", onDown);
    cvs.addEventListener("mousemove", onMove);
    window.addEventListener("mouseup", onUp);
    paint();

    return () => {
      cvs.removeEventListener("mousedown", onDown);
      cvs.removeEventListener("mousemove", onMove);
      window.removeEventListener("mouseup", onUp);
    };
  }, [notes, title]);

  return (
    <canvas
      ref={canvasRef}
      className="w-full h-[300px] block border border-[var(--border)] rounded-[8px] cursor-grab"
    />
  );
};
