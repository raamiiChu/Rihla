"use client";

import { MoveRight } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { STATION_LANDINGS, STATION_RANGES } from "@/data/timeline";
import { scrollToProgress } from "@/lib/scroll/driver";
import { getSkipDestination } from "@/lib/timeline/stations";
import { useScrollStore } from "@/stores/scroll";
import { useJumpMaskContext } from "../_contexts/JumpMaskProvider";

/**
 * Skips to the next landing (`STATION_LANDINGS`), where a station's shape
 * shows whole: this station's while it is still forming, otherwise the next
 * one's. A smooth scroll passes through one flight only, so the camera still
 * flies there; with reduced motion it jumps
 * behind the mask instead. Hidden once no station is left, and before the
 * scroll position is known.
 */
const SkipButton = () => {
  const t = useTranslations("home");
  const { maskedJump, isJumping } = useJumpMaskContext();
  const prefersReducedMotion = useReducedMotion();

  // Derived in the selector, so this re-renders only when the destination
  // changes, not on every frame's progress.
  const destination = useScrollStore((state) =>
    state.isSynced
      ? getSkipDestination(state.progress, STATION_RANGES, STATION_LANDINGS)
      : null,
  );

  const skip = () => {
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
      {destination !== null && (
        <motion.div
          className="fixed inset-e-6 bottom-6 z-20"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.4 }}
        >
          <Button
            variant="outline"
            className="border-input bg-transparent p-4 font-normal text-muted-foreground hover:border-gold/50 hover:bg-transparent hover:text-foreground dark:bg-transparent dark:hover:border-gold/50 dark:hover:bg-transparent"
            onClick={skip}
            disabled={isJumping}
          >
            {t("skip")}
            <MoveRight className="text-muted-foreground rtl:-scale-x-100" />
          </Button>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export default SkipButton;
