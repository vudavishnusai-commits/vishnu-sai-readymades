"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";

/**
 * Zero-dependency GPU scaleX scroll progress ribbon (replaces Framer Motion useScroll/useSpring).
 */
export function ScrollProgressBar() {
  const pathname = usePathname();
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    if (pathname?.startsWith("/admin")) return;
    let raf = 0;
    const update = () => {
      const h = document.documentElement.scrollHeight - window.innerHeight;
      const pct = h > 0 ? Math.min(1, Math.max(0, window.scrollY / h)) : 0;
      setProgress(pct);
      raf = 0;
    };
    const onScroll = () => {
      if (!raf) raf = window.requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      if (raf) window.cancelAnimationFrame(raf);
    };
  }, [pathname]);

  if (
    pathname?.startsWith("/admin") ||
    pathname?.startsWith("/login") ||
    pathname?.startsWith("/register")
  )
    return null;

  return (
    <div
      aria-hidden="true"
      style={{ transform: `scaleX(${progress})`, transformOrigin: "0% 50%" }}
      className="pointer-events-none fixed top-0 inset-x-0 z-[60] h-[2px] bg-gradient-to-r from-[#9c7a1f] via-[#f5df9c] to-[#d4af37] will-change-transform"
    />
  );
}
