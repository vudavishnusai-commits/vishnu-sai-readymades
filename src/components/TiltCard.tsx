"use client";

import React, { useRef } from "react";

/**
 * Zero-re-render GPU 3D tilt wrapper: mutates transform directly on mousemove
 * only on fine-pointer hover devices (desktop/laptop), zero context subscriptions.
 */
export function TiltCard({
  children,
  className = "",
  maxTilt = 8,
  liftOnHover = true,
}: {
  children: React.ReactNode;
  className?: string;
  maxTilt?: number;
  liftOnHover?: boolean;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const glowRef = useRef<HTMLDivElement>(null);
  const canTiltRef = useRef<boolean | null>(null);

  const checkTilt = () => {
    if (canTiltRef.current !== null) return canTiltRef.current;
    if (typeof window === "undefined") return false;
    const fine = window.matchMedia?.("(hover: hover) and (pointer: fine)")?.matches;
    const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;
    canTiltRef.current = Boolean(fine && !reduced);
    return canTiltRef.current;
  };

  const handleMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!checkTilt() || !ref.current) return;
    const rect = ref.current.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;
    const rotX = (0.5 - py) * maxTilt * 2;
    const rotY = (px - 0.5) * maxTilt * 2;
    const lift = liftOnHover ? "translateY(-6px) translateZ(10px)" : "translateZ(6px)";

    ref.current.style.transition = "transform 0.12s ease-out";
    ref.current.style.transform = `perspective(1000px) rotateX(${rotX.toFixed(2)}deg) rotateY(${rotY.toFixed(2)}deg) ${lift}`;

    if (glowRef.current) {
      glowRef.current.style.opacity = "1";
      glowRef.current.style.background = `radial-gradient(340px circle at ${(px * 100).toFixed(1)}% ${(py * 100).toFixed(1)}%, rgba(241, 215, 138, 0.2), transparent 62%)`;
    }
  };

  const handleLeave = () => {
    if (!canTiltRef.current || !ref.current) return;
    ref.current.style.transition = "transform 0.55s cubic-bezier(0.22, 1, 0.36, 1)";
    ref.current.style.transform =
      "perspective(1000px) rotateX(0deg) rotateY(0deg) translateY(0px) translateZ(0px)";
    if (glowRef.current) {
      glowRef.current.style.opacity = "0";
    }
  };

  return (
    <div
      ref={ref}
      onMouseMove={handleMove}
      onMouseLeave={handleLeave}
      className={`relative preserve-3d touch-press ${className}`}
    >
      {children}
      <div
        ref={glowRef}
        aria-hidden="true"
        className="pointer-events-none hidden md:block absolute inset-0 z-30 rounded-[inherit] opacity-0 transition-opacity duration-300"
      />
    </div>
  );
}
