"use client";

import { useEffect, useState } from "react";

export type PerfQuality = "reduced" | "mobile" | "balanced" | "cinema";

export interface PerfProfile {
  quality: PerfQuality;
  tier: "low" | "high"; // Backward-compatible simplified flag
  enable3D: boolean;
  isTouch: boolean;
  particleCount: number;
  maxDpr: number;
  enableShadows: boolean;
  enableFullTrio: boolean;
  enableTilt: boolean;
  reducedMotion: boolean;
}

export const DEFAULT_PERF_PROFILE: PerfProfile = {
  quality: "balanced",
  tier: "high",
  enable3D: true,
  isTouch: false,
  particleCount: 44,
  maxDpr: 1.4,
  enableShadows: false,
  enableFullTrio: true,
  enableTilt: true,
  reducedMotion: false,
};

/**
 * Lazy hardware WebGL probe — call ONLY on explicit user interaction (e.g., "View in 3D"),
 * NEVER during initial page load or hydration (avoids blocking main thread & GPU startup).
 */
export function hasHardwareWebGLSupport(): boolean {
  if (typeof window === "undefined") return false;
  try {
    const canvas = document.createElement("canvas");
    const gl = (canvas.getContext("webgl") ||
      canvas.getContext("experimental-webgl")) as WebGLRenderingContext | null;
    if (!gl) return false;
    const dbg = gl.getExtension("WEBGL_debug_renderer_info");
    if (dbg) {
      const renderer = String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) || "").toLowerCase();
      if (
        renderer.includes("swiftshader") ||
        renderer.includes("llvmpipe") ||
        renderer.includes("software")
      ) {
        return false;
      }
    }
    const loseExt = gl.getExtension("WEBGL_lose_context");
    loseExt?.loseContext();
    return true;
  } catch {
    return false;
  }
}

/**
 * Zero-cost initial capability detection (NO canvas creation, NO WebGL context startup).
 */
export function detectPerfProfile(): PerfProfile {
  if (typeof window === "undefined") return DEFAULT_PERF_PROFILE;

  const prefersReduced =
    window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches ?? false;
  const isTouch =
    window.matchMedia?.("(pointer: coarse)")?.matches ??
    "ontouchstart" in window;

  const nav = navigator as Navigator & {
    deviceMemory?: number;
    connection?: { saveData?: boolean; effectiveType?: string };
  };
  const cores = nav.hardwareConcurrency || 4;
  const memory = nav.deviceMemory || 4;
  const saveData = nav.connection?.saveData ?? false;
  const slowNet =
    nav.connection?.effectiveType === "slow-2g" ||
    nav.connection?.effectiveType === "2g";
  const width = window.innerWidth;
  const hasWebGLApi = typeof window.WebGLRenderingContext !== "undefined";

  if (prefersReduced || saveData || slowNet || cores <= 2 || memory <= 2) {
    return {
      quality: "reduced",
      tier: "low",
      enable3D: false,
      isTouch,
      particleCount: 0,
      maxDpr: 1,
      enableShadows: false,
      enableFullTrio: false,
      enableTilt: false,
      reducedMotion: true,
    };
  }

  // Mobile / small touch device
  if (width < 768 || (isTouch && width < 1024)) {
    return {
      quality: "mobile",
      tier: "high",
      enable3D: hasWebGLApi,
      isTouch: true,
      particleCount: 18,
      maxDpr: 1.25,
      enableShadows: false,
      enableFullTrio: false,
      enableTilt: false,
      reducedMotion: false,
    };
  }

  // High-capability Desktop PC
  if (!isTouch && width >= 1280 && cores >= 8 && memory >= 8) {
    return {
      quality: "cinema",
      tier: "high",
      enable3D: hasWebGLApi,
      isTouch: false,
      particleCount: 84,
      maxDpr: 1.75,
      enableShadows: true,
      enableFullTrio: true,
      enableTilt: true,
      reducedMotion: false,
    };
  }

  // Laptops / Tablets / Balanced PCs
  return {
    quality: "balanced",
    tier: "high",
    enable3D: hasWebGLApi,
    isTouch,
    particleCount: 46,
    maxDpr: 1.4,
    enableShadows: false,
    enableFullTrio: true,
    enableTilt: !isTouch,
    reducedMotion: false,
  };
}

/**
 * Returns false while browser tab is hidden so animations/WebGL can pause.
 */
export function useDocumentVisible(): boolean {
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    const update = () => setVisible(document.visibilityState === "visible");
    update();
    document.addEventListener("visibilitychange", update);
    return () => document.removeEventListener("visibilitychange", update);
  }, []);

  return visible;
}

/**
 * Tracks whether a DOM ref is currently inside (or near) the viewport.
 */
export function useInViewport<T extends HTMLElement>(
  ref: React.RefObject<T | null>,
  rootMargin = "160px"
): boolean {
  const [inView, setInView] = useState(true);

  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const obs = new IntersectionObserver(
      (entries) => {
        setInView(Boolean(entries[0]?.isIntersecting));
      },
      { rootMargin, threshold: 0.01 }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, [ref, rootMargin]);

  return inView;
}
