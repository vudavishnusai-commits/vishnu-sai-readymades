import React from "react";

/**
 * Zero-JS Server-Component-compatible layout helpers (zero hydration cost, zero opacity:0 TBT/CLS penalties).
 */
export function RevealOnScroll({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
  delay?: number;
  y?: number;
}) {
  return <div className={`vsr-section-enter ${className}`}>{children}</div>;
}

export function StaggerGrid({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
  stagger?: number;
}) {
  return <div className={className}>{children}</div>;
}

export function StaggerItem({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return <div className={`h-full ${className}`}>{children}</div>;
}

export function GoldenSweepDivider({ className = "" }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={`relative h-px w-full overflow-hidden bg-gradient-to-r from-transparent via-[#d4af37]/40 to-transparent ${className}`}
    />
  );
}

export function EditorialImageReveal({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return <div className={className}>{children}</div>;
}

export function ParallaxSpotlight({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return <div className={`relative ${className}`}>{children}</div>;
}
