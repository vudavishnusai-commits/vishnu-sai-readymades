"use client";

import { useEffect, useRef } from "react";
import { useStore } from "./StoreProvider";
import { useDocumentVisible } from "@/lib/perf";

interface Mote {
  x: number;
  y: number;
  r: number;
  vx: number;
  vy: number;
  alpha: number;
  phase: number;
}

/**
 * Ultra-lightweight 2D GPU-friendly ambient champagne gold dust motes.
 * Gives mobile and laptop users living luxury atmosphere at ~0% lag.
 */
export function GoldAmbientCanvas({
  className = "",
  density = "normal",
}: {
  className?: string;
  density?: "subtle" | "normal";
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const { perfProfile } = useStore();
  const tabVisible = useDocumentVisible();

  useEffect(() => {
    if (perfProfile.reducedMotion || !tabVisible) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const baseCount =
      perfProfile.quality === "mobile"
        ? 14
        : perfProfile.quality === "balanced"
        ? 26
        : 40;
    const count = density === "subtle" ? Math.round(baseCount * 0.65) : baseCount;

    let rafId = 0;
    let width = 0;
    let height = 0;
    let motes: Mote[] = [];

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, perfProfile.quality === "mobile" ? 1 : 1.5);
      width = Math.max(1, rect.width);
      height = Math.max(1, rect.height);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const seed = () => {
      motes = Array.from({ length: count }, () => ({
        x: Math.random() * width,
        y: Math.random() * height,
        r: 0.7 + Math.random() * 1.9,
        vx: (Math.random() - 0.5) * 0.22,
        vy: -0.14 - Math.random() * 0.26,
        alpha: 0.16 + Math.random() * 0.45,
        phase: Math.random() * Math.PI * 2,
      }));
    };

    resize();
    seed();

    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min((now - last) / 16.67, 2.5);
      last = now;

      ctx.clearRect(0, 0, width, height);
      const t = now * 0.0012;

      for (const m of motes) {
        m.x += m.vx * dt;
        m.y += m.vy * dt;
        if (m.y < -10) {
          m.y = height + 10;
          m.x = Math.random() * width;
        }
        if (m.x < -10) m.x = width + 10;
        if (m.x > width + 10) m.x = -10;

        const twinkle = 0.6 + 0.4 * Math.sin(t * 2 + m.phase);
        const a = m.alpha * twinkle;

        ctx.beginPath();
        ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(241, 215, 138, ${a.toFixed(3)})`;
        ctx.fill();
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    window.addEventListener("resize", resize, { passive: true });

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener("resize", resize);
    };
  }, [perfProfile.quality, perfProfile.reducedMotion, tabVisible, density]);

  if (perfProfile.reducedMotion) return null;

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={`pointer-events-none h-full w-full ${className}`}
    />
  );
}
