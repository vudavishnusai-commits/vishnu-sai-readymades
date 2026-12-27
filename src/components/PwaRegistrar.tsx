"use client";

import { useEffect } from "react";

export function PwaRegistrar() {
  useEffect(() => {
    if (
      typeof window === "undefined" ||
      !("serviceWorker" in navigator) ||
      window.location.hostname === "127.0.0.1"
    ) {
      return;
    }

    let timer: number | undefined;
    const register = () => {
      timer = window.setTimeout(() => {
        navigator.serviceWorker.register("/sw.js").catch(() => {});
      }, 3500);
    };

    if (document.readyState === "complete") {
      register();
    } else {
      window.addEventListener("load", register, { once: true });
    }

    return () => {
      window.removeEventListener("load", register);
      if (timer) window.clearTimeout(timer);
    };
  }, []);

  return null;
}
