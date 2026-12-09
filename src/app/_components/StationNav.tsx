"use client";

import { Dot } from "lucide-react";
import { useReducedMotion } from "motion/react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import {
  STATION_LANDINGS,
  STATION_RANGES,
  STATION_WEIGHTS,
} from "@/data/timeline";
import { scrollToProgress } from "@/lib/scroll/driver";
import { getJumpMode } from "@/lib/timeline/jump";
import { useScrollStore } from "@/stores/scroll";
import { useJumpMaskContext } from "../_contexts/JumpMaskProvider";

/**
 * A column of dots at the inline start, one per station, the current one lit.
 * Clicking a dot jumps to that station's landing, where its shape shows
 * whole, flying or behind the mask as `getJumpMode` decides. Hidden before the scroll position is known.
 */
const StationNav = () => {
  const t = useTranslations("home");

  const stationIndex = useScrollStore((state) => state.stationIndex);
  const isSynced = useScrollStore((state) => state.isSynced);
  const prefersReducedMotion = useReducedMotion();
  const { isJumping, maskedJump } = useJumpMaskContext();

  const handleClick = (index: number) => {
    const { progress } = useScrollStore.getState();

    const jumpMode = getJumpMode(
      progress,
      index,
      STATION_RANGES,
      STATION_LANDINGS,
      {
        prefersReducedMotion: prefersReducedMotion ?? false,
      },
    );
    const destination = STATION_LANDINGS[index];

    switch (jumpMode) {
      case "fly":
        scrollToProgress(destination);
        break;
      case "masked":
        maskedJump(destination);
        break;
      case "none":
        break;
    }
  };

  if (!isSynced) {
    return null;
  }

  return (
    <nav
      aria-label={t("stationNav")}
      className="pointer-events-none fixed inset-s-6 top-1/2 z-20 -translate-y-1/2"
    >
      <ol className="flex flex-col gap-2">
        {STATION_WEIGHTS.map(({ id }, index) => (
          <li key={id}>
            <Button
              variant="ghost"
              size="icon"
              aria-current={index === stationIndex ? "step" : undefined}
              disabled={isJumping}
              onClick={() => handleClick(index)}
              className="group pointer-events-auto relative flex size-6 cursor-pointer items-center justify-center rounded-full focus-visible:ring-ring/50"
            >
              <Dot
                aria-hidden="true"
                className="size-16 text-muted-foreground/60 transition-colors group-hover:text-gold group-aria-[current=step]:text-gold"
              />
              <span className="absolute inset-s-full p-2 whitespace-nowrap text-gold opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100">
                {t(`stops.${id}.name`)}
              </span>
            </Button>
          </li>
        ))}
      </ol>
    </nav>
  );
};

export default StationNav;
