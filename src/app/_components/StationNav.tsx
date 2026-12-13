"use client";

import { useTranslations } from "next-intl";
import { useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";
import {
  STATION_LANDINGS,
  STATION_RANGES,
  STATION_WEIGHTS,
} from "@/data/timeline";
import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion";
import { scrollToProgress } from "@/lib/scroll/driver";
import { getJumpMode } from "@/lib/timeline/jump";
import { getNavFill } from "@/lib/timeline/stations";
import { useScrollStore } from "@/stores/scroll";
import { useJumpMaskContext } from "../_contexts/JumpMaskProvider";
import { getStationStyle } from "../_utils/stationStyle";

/**
 * A line along the bottom with a dot per station, in the current station's
 * colour: passed dots outlined, the current one lit. The line fills with the
 * reading progress, reaching each dot at that station's landing. Every name
 * shows on wide screens, only the current one's on narrow ones.
 *
 * Clicking a dot jumps to that station's landing, where its shape shows
 * whole, flying or behind the mask as `getJumpMode` decides. Hidden before
 * the scroll position is known.
 */
const StationNav = () => {
  const t = useTranslations("home");
  const fillRef = useRef<HTMLDivElement>(null);

  const stationIndex = useScrollStore((state) => state.stationIndex);
  const isSynced = useScrollStore((state) => state.isSynced);
  const prefersReducedMotion = usePrefersReducedMotion();
  const { isJumping, maskedJump } = useJumpMaskContext();

  // The fill follows `progress` every frame, so it is written straight to the
  // DOM from a store subscription rather than through a re-render. Rerun once
  // synced: before that the nav is not rendered and the ref is empty.
  useEffect(() => {
    if (!isSynced) {
      return;
    }

    const updateFill = ({ progress }: { progress: number }) => {
      if (fillRef.current) {
        fillRef.current.style.inlineSize = `${getNavFill(progress, STATION_LANDINGS) * 100}%`;
      }
    };

    updateFill(useScrollStore.getState());

    return useScrollStore.subscribe(updateFill);
  }, [isSynced]);

  const handleClick = (index: number) => {
    const { progress } = useScrollStore.getState();

    const jumpMode = getJumpMode(
      progress,
      index,
      STATION_RANGES,
      STATION_LANDINGS,
      {
        prefersReducedMotion,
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
      style={getStationStyle(STATION_WEIGHTS[stationIndex].id)}
      className="pointer-events-none fixed inset-x-8 bottom-6 z-20 sm:inset-x-[5vw]"
    >
      {/* Both lines run through the dots' centres: half the size-6 box. */}
      <div
        aria-hidden="true"
        className="absolute inset-x-0 top-3 h-px bg-border"
      />
      <div
        ref={fillRef}
        aria-hidden="true"
        className="absolute inset-s-0 top-3 h-px bg-station-line transition-colors"
      />

      <ol className="relative flex justify-between">
        {STATION_WEIGHTS.map(({ id }, index) => (
          // Zero width, so each dot sits exactly on its point of the line;
          // `justify-center` lets the wider button overflow evenly.
          <li key={id} className="flex w-0 justify-center">
            <Button
              variant="ghost"
              aria-current={index === stationIndex ? "step" : undefined}
              data-past={index < stationIndex || undefined}
              disabled={isJumping}
              onClick={() => handleClick(index)}
              className="group pointer-events-auto h-auto cursor-pointer flex-col gap-1 p-0 font-normal hover:bg-transparent dark:hover:bg-transparent"
            >
              <span className="flex size-6 items-center justify-center">
                <span className="size-2 rounded-full border border-muted-foreground bg-station-background transition-all group-hover:border-station-line group-aria-[current=step]:size-3 group-aria-[current=step]:border-station-line group-aria-[current=step]:bg-station-line group-aria-[current=step]:shadow-[0_0_0.75rem_var(--station-line)] group-data-past:border-station-line" />
              </span>
              <span className="text-xs text-muted-foreground transition-colors group-hover:text-foreground group-aria-[current=step]:text-foreground max-lg:sr-only max-lg:group-aria-[current=step]:not-sr-only">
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
