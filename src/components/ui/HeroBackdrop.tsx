"use client";

import { useEffect, useRef } from "react";
import { useReducedMotion } from "framer-motion";

interface HeroBackdropProps {
  /** Optional MP4/WebM URL for a real ambient studio loop; falls back to the 60fps canvas light effect. */
  videoUrl?: string;
}

/**
 * Ambient studio-light motion backdrop for the hero section.
 * Renders a lightweight 60fps HTML5 canvas caustic/particle loop (and optional muted video layer)
 * while respecting `prefers-reduced-motion`.
 */
export function HeroBackdrop({ videoUrl }: HeroBackdropProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const reduce = useReducedMotion();

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || reduce) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let raf = 0;
    let pointerX = 0.65;
    let pointerY = 0.42;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const rect = canvas.getBoundingClientRect();
      canvas.width = Math.max(1, Math.floor(rect.width * dpr));
      canvas.height = Math.max(1, Math.floor(rect.height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    window.addEventListener("resize", resize);

    const onMove = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      pointerX = (e.clientX - rect.left) / rect.width;
      pointerY = (e.clientY - rect.top) / rect.height;
    };
    window.addEventListener("pointermove", onMove, { passive: true });

    const orbs = [
      { bx: 0.72, by: 0.38, r: 260, color: "rgba(240, 163, 10, 0.22)", sx: 0.00045, sy: 0.00035, phase: 0 },
      { bx: 0.28, by: 0.68, r: 220, color: "rgba(228, 87, 46, 0.12)", sx: 0.00032, sy: 0.00048, phase: 2.1 },
      { bx: 0.56, by: 0.22, r: 190, color: "rgba(63, 107, 90, 0.11)", sx: 0.00038, sy: 0.00029, phase: 4.2 },
    ];

    const motes = Array.from({ length: 22 }, (_, i) => ({
      x: ((i * 73) % 100) / 100,
      y: ((i * 41) % 100) / 100,
      size: 1.4 + (i % 3) * 0.9,
      speed: 0.000018 + (i % 5) * 0.000006,
      drift: (i % 2 === 0 ? 1 : -1) * 0.00015,
      alpha: 0.22 + (i % 4) * 0.1,
    }));

    const draw = (t: number) => {
      const w = canvas.clientWidth;
      const h = canvas.clientHeight;
      ctx.clearRect(0, 0, w, h);

      for (const orb of orbs) {
        const cx = (orb.bx + Math.sin(t * orb.sx + orb.phase) * 0.06 + (pointerX - 0.5) * 0.04) * w;
        const cy = (orb.by + Math.cos(t * orb.sy + orb.phase) * 0.06 + (pointerY - 0.5) * 0.04) * h;
        const grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, orb.r);
        grad.addColorStop(0, orb.color);
        grad.addColorStop(1, "rgba(250, 247, 242, 0)");
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(cx, cy, orb.r, 0, Math.PI * 2);
        ctx.fill();
      }

      for (const m of motes) {
        const y = ((m.y - t * m.speed) % 1 + 1) % 1;
        const x = m.x + Math.sin(t * 0.0006 + m.y * 10) * 0.015;
        ctx.fillStyle = `rgba(199, 125, 0, ${m.alpha})`;
        ctx.beginPath();
        ctx.arc(x * w, y * h, m.size, 0, Math.PI * 2);
        ctx.fill();
      }

      raf = requestAnimationFrame(draw);
    };

    raf = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointermove", onMove);
    };
  }, [reduce]);

  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
      {videoUrl && !reduce && (
        <video
          autoPlay
          loop
          muted
          playsInline
          className="h-full w-full object-cover opacity-20 mix-blend-multiply"
        >
          <source src={videoUrl} />
        </video>
      )}
      <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" />
      <div className="hero-beam absolute -top-24 right-[-10%] h-[420px] w-[420px] rounded-full bg-amber/15 blur-3xl" />
    </div>
  );
}
