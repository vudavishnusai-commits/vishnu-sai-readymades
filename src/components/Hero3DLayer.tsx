"use client";

import { useEffect, useState } from "react";
import dynamic from "next/dynamic";
import { Box } from "lucide-react";
import { useStore } from "./StoreProvider";
import { hasHardwareWebGLSupport } from "@/lib/perf";

const Hero3DCanvas = dynamic(
  () => import("./Hero3DCanvas").then((m) => m.Hero3DCanvas),
  {
    ssr: false,
    loading: () => (
      <div className="h-full w-full bg-[radial-gradient(ellipse_at_center,rgba(212,175,55,0.14),#070707_70%)]" />
    ),
  }
);

export function Hero3DLayer() {
  const { perfProfile, pushToast } = useStore();
  const [mount3D, setMount3D] = useState(false);

  useEffect(() => {
    const onToggle = () => {
      setMount3D((prev) => {
        const next = !prev;
        if (next && !hasHardwareWebGLSupport()) {
          pushToast(
            "3D view requires hardware WebGL acceleration on this device. Showing HD photo.",
            "gold"
          );
          window.dispatchEvent(new CustomEvent("vsr:3d-state", { detail: false }));
          return false;
        }
        window.dispatchEvent(new CustomEvent("vsr:3d-state", { detail: next }));
        return next;
      });
    };
    window.addEventListener("vsr:toggle-3d", onToggle);
    return () => window.removeEventListener("vsr:toggle-3d", onToggle);
  }, [pushToast]);

  if (!mount3D || !perfProfile.enable3D) return null;

  return (
    <div className="absolute inset-0 z-[1]">
      <Hero3DCanvas perfProfile={perfProfile} />
    </div>
  );
}

export function Hero3DButton() {
  const { perfProfile } = useStore();
  const [active, setActive] = useState(false);

  useEffect(() => {
    const onState = (e: Event) => {
      setActive(Boolean((e as CustomEvent<boolean>).detail));
    };
    window.addEventListener("vsr:3d-state", onState);
    return () => window.removeEventListener("vsr:3d-state", onState);
  }, []);

  if (!perfProfile.enable3D) return null;

  return (
    <button
      type="button"
      onClick={() => window.dispatchEvent(new Event("vsr:toggle-3d"))}
      className="inline-flex items-center justify-center gap-2 rounded-full border border-[#d4af37]/38 bg-[#0e0e12]/80 px-5 py-3.5 text-[11px] font-semibold uppercase tracking-[0.16em] text-[#f1d78a] hover:border-[#f1d78a] hover:bg-[#d4af37]/14 transition-all cursor-pointer touch-press"
    >
      <Box className="h-4 w-4 text-[#d4af37]" />
      {active ? "Hide 3D View" : "View in 3D"}
    </button>
  );
}
