"use client";

import { AnimatePresence, motion } from "motion/react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { STATION_LANDINGS, STATION_RANGES } from "@/data/timeline";
import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion";
import { scrollToProgress } from "@/lib/scroll/driver";
import {
  getDwellingStationIndex,
  getSkipDestination,
} from "@/lib/timeline/stations";
import { useScrollStore } from "@/stores/scroll";
import { useJumpMaskContext } from "../_contexts/JumpMaskProvider";

/**
 * Skips to the next landing (`STATION_LANDINGS`), where a station's shape
 * shows whole: this station's while it is still forming, otherwise the next
 * one's. A smooth scroll passes through one flight only, so the camera still
 * flies there; with reduced motion it jumps
 * behind the mask instead. At the last station's dwell it becomes the button
 * to begin again, which jumps behind the mask to the first station's landing.
 * Hidden once no station is left, and before the scroll position is known.
 */
const SkipButton = () => {
  const t = useTranslations("home");
  const { maskedJump, isJumping } = useJumpMaskContext();
  const prefersReducedMotion = usePrefersReducedMotion();

  // Derived in the selector, so this re-renders only when the destination
  // changes, not on every frame's progress.
  const destination = useScrollStore((state) =>
    state.isSynced
      ? getSkipDestination(state.progress, STATION_RANGES, STATION_LANDINGS)
      : null,
  );

  const isFinale = useScrollStore(
    (state) =>
      state.isSynced &&
      getDwellingStationIndex(state.progress, STATION_RANGES) ===
        STATION_RANGES.length - 1,
  );

  const skip = () => {
    if (isFinale) {
      maskedJump(STATION_LANDINGS[0]);
      return;
    }

    if (destination === null) {
      return;
    }

    if (prefersReducedMotion) {
      maskedJump(destination);
      return;
    }

    scrollToProgress(destination);
  };

  return (
    <AnimatePresence>
      {(isFinale || destination !== null) && (
        <motion.div
          // Above the station nav; on wide screens level with the narration.
          className="fixed inset-e-8 bottom-20 z-20 sm:inset-e-[4vw] sm:bottom-28"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.4 }}
        >
          <Button
            variant="pill"
            size="lg"
            className="px-5"
            onClick={skip}
            disabled={isJumping}
          >
            {t(isFinale ? "restart" : "skip")}
          </Button>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export default SkipButton;
