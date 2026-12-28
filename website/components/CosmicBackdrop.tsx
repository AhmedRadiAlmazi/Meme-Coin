"use client";

import { useEffect, useRef } from "react";

interface Particle {
  x: number;
  y: number;
  r: number;
  vx: number;
  vy: number;
  alpha: number;
  twinkle: number;
  color: string;
}

export default function CosmicBackdrop() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    let rafId = 0;
    let idleId: number | null = null;
    let timerId: number | null = null;
    let running = true;
    let cleaned = false;
    let cleanupListeners: (() => void) | null = null;

    function start() {
      if (cleaned || !canvas) return;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;

      const isMobile = window.innerWidth < 768;
      // Skip heavy ambient animation on very small/low-power screens during initial paint
      let width = window.innerWidth;
      let height = window.innerHeight;
      const dpr = Math.min(window.devicePixelRatio || 1, 1.25);

      function resize() {
        if (!canvas || !ctx) return;
        width = window.innerWidth;
        height = window.innerHeight;
        canvas.width = Math.floor(width * dpr);
        canvas.height = Math.floor(height * dpr);
        canvas.style.width = `${width}px`;
        canvas.style.height = `${height}px`;
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      }

      resize();

      const colors = [
        "rgba(34, 211, 238, ",
        "rgba(244, 196, 78, ",
        "rgba(148, 163, 184, ",
        "rgba(129, 140, 248, ",
      ];

      const count = isMobile ? 16 : Math.min(40, Math.max(22, Math.floor((width * height) / 40000)));
      const particles: Particle[] = Array.from({ length: count }, (_, i) => ({
        x: Math.random() * width,
        y: Math.random() * height,
        r: Math.random() * 1.4 + 0.5,
        vx: (Math.random() - 0.5) * 0.14,
        vy: (Math.random() - 0.5) * 0.1 - 0.02,
        alpha: Math.random() * 0.42 + 0.16,
        twinkle: Math.random() * Math.PI * 2,
        color: colors[i % colors.length],
      }));

      const maxDist = isMobile ? 0 : 100;

      function tick() {
        if (!ctx || !running || cleaned) return;
        ctx.clearRect(0, 0, width, height);

        for (let i = 0; i < particles.length; i++) {
          const p = particles[i];
          p.x += p.vx;
          p.y += p.vy;
          p.twinkle += 0.016;

          if (p.x < -8) p.x = width + 8;
          if (p.x > width + 8) p.x = -8;
          if (p.y < -8) p.y = height + 8;
          if (p.y > height + 8) p.y = -8;

          if (maxDist > 0) {
            for (let j = i + 1; j < particles.length; j++) {
              const q = particles[j];
              const dx = p.x - q.x;
              const dy = p.y - q.y;
              if (Math.abs(dx) > maxDist || Math.abs(dy) > maxDist) continue;
              const dist = Math.hypot(dx, dy);
              if (dist < maxDist) {
                ctx.beginPath();
                ctx.strokeStyle = `rgba(148, 163, 184, ${(1 - dist / maxDist) * 0.07})`;
                ctx.lineWidth = 0.6;
                ctx.moveTo(p.x, p.y);
                ctx.lineTo(q.x, q.y);
                ctx.stroke();
              }
            }
          }

          const pulse = p.alpha * (0.68 + 0.32 * Math.sin(p.twinkle));
          ctx.beginPath();
          ctx.fillStyle = `${p.color}${pulse.toFixed(3)})`;
          ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
          ctx.fill();
        }

        rafId = requestAnimationFrame(tick);
      }

      function onVisibility() {
        if (document.hidden) {
          running = false;
          cancelAnimationFrame(rafId);
        } else if (!running && !cleaned) {
          running = true;
          rafId = requestAnimationFrame(tick);
        }
      }

      window.addEventListener("resize", resize, { passive: true });
      document.addEventListener("visibilitychange", onVisibility);

      cleanupListeners = () => {
        window.removeEventListener("resize", resize);
        document.removeEventListener("visibilitychange", onVisibility);
      };

      rafId = requestAnimationFrame(tick);
    }

    // Defer canvas startup until browser is idle so it never blocks FCP/LCP/TBT
    if ("requestIdleCallback" in window) {
      idleId = window.requestIdleCallback(start, { timeout: 1200 });
    } else {
      timerId = (globalThis as Window & typeof globalThis).setTimeout(start, 600);
    }

    return () => {
      cleaned = true;
      running = false;
      cancelAnimationFrame(rafId);
      if (idleId !== null && "cancelIdleCallback" in window) {
        window.cancelIdleCallback(idleId);
      }
      if (timerId !== null) window.clearTimeout(timerId);
      cleanupListeners?.();
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 opacity-60"
    />
  );
}
