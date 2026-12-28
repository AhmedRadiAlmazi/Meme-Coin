"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

/**
 * Safe scroll entrance animation.
 * - ALWAYS keeps opacity: 1 so NO content can ever disappear in SSR, no-JS,
 *   full-page captures, fast hash jumps, or language switches.
 * - Uses only a subtle GPU translateY settle once observed.
 */
export default function Reveal({
  children,
  delay = 0,
  className = "",
}: {
  children: ReactNode;
  delay?: number;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const settledOnce = useRef(false);
  const [settled, setSettled] = useState(true);

  useEffect(() => {
    const el = ref.current;
    if (!el || settledOnce.current) return;

    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (prefersReduced || typeof IntersectionObserver === "undefined") {
      settledOnce.current = true;
      setSettled(true);
      return;
    }

    const rect = el.getBoundingClientRect();
    if (rect.top < window.innerHeight + 40) {
      settledOnce.current = true;
      setSettled(true);
      return;
    }

    setSettled(false);

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          settledOnce.current = true;
          setSettled(true);
          observer.disconnect();
        }
      },
      { threshold: 0.01, rootMargin: "0px 0px 80px 0px" }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={ref}
      style={{ transitionDelay: settled ? `${Math.min(delay, 90)}ms` : "0ms" }}
      className={`reveal ${settled ? "reveal-visible" : "reveal-pending"} ${className}`}
    >
      {children}
    </div>
  );
}
