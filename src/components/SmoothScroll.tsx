"use client";
import "lenis/dist/lenis.css";

import Lenis from "lenis";
import { useEffect } from "react";
import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion";
import {
  attachLenis,
  attachNativeScroll,
  detachLenis,
} from "@/lib/scroll/driver";
import { useScrollStore } from "@/stores/scroll";

const readNativeProgress = () => {
  const limit = document.documentElement.scrollHeight - window.innerHeight;

  // A page that does not scroll has no progress to speak of: stay at 0.
  return limit > 0 ? Math.min(Math.max(window.scrollY / limit, 0), 1) : 0;
};

// Rebuilt whenever the setting changes: `autoRaf` is a constructor option, so
// a Lenis instance cannot be switched on or off in place.
const SmoothScroll = () => {
  const reducedMotion = usePrefersReducedMotion();

  useEffect(() => {
    const { setProgress } = useScrollStore.getState();

    if (reducedMotion) {
      const onScroll = () => setProgress(readNativeProgress());

      attachNativeScroll();
      onScroll();
      window.addEventListener("scroll", onScroll, { passive: true });
      window.addEventListener("resize", onScroll);

      return () => {
        window.removeEventListener("scroll", onScroll);
        window.removeEventListener("resize", onScroll);
        detachLenis();
        useScrollStore.setState(useScrollStore.getInitialState());
      };
    }

    const lenis = new Lenis({ autoRaf: false });
    setProgress(lenis.progress);

    const unsubscribe = lenis.on("scroll", ({ progress }) => {
      setProgress(progress);
    });

    attachLenis(lenis);

    return () => {
      detachLenis();
      unsubscribe();
      useScrollStore.setState(useScrollStore.getInitialState());
      lenis.destroy();
    };
  }, [reducedMotion]);

  return null;
};

export default SmoothScroll;
