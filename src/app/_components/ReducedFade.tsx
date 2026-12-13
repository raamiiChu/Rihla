"use client";

import { useEffect, useRef } from "react";
import { STATION_RAIL_POSITIONS } from "@/data/rail";
import { STATION_RANGES } from "@/data/timeline";
import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion";
import { createReducedRail, getReducedRail } from "@/lib/camera/reduced";
import { useScrollStore } from "@/stores/scroll";

const _rail = createReducedRail();

/**
 * With reduced motion the camera never flies; instead the scene fades to the
 * background and back around each jump from one station to the next. This is
 * the cover: it sits just above the canvas and below the text, and the more
 * the scene should be hidden, the more opaque it is. Nothing is rendered when
 * the setting is off.
 */
const ReducedFade = () => {
  const reducedMotion = usePrefersReducedMotion();
  const ref = useRef<HTMLDivElement>(null);

  // `progress` changes every frame: write the style directly, no re-render.
  useEffect(() => {
    if (!reducedMotion) {
      return;
    }

    const update = (progress: number) => {
      const { opacity } = getReducedRail(
        progress,
        STATION_RANGES,
        STATION_RAIL_POSITIONS,
        _rail,
      );

      if (ref.current) {
        ref.current.style.opacity = String(1 - opacity);
      }
    };

    update(useScrollStore.getState().progress);

    return useScrollStore.subscribe((state, previous) => {
      if (state.progress !== previous.progress) {
        update(state.progress);
      }
    });
  }, [reducedMotion]);

  if (!reducedMotion) {
    return null;
  }

  return (
    <div
      ref={ref}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 -z-10 bg-background opacity-0"
    />
  );
};

export default ReducedFade;
