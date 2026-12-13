"use client";

import { AnimatePresence, motion } from "motion/react";
import { useTranslations } from "next-intl";
import { STATION_RANGES } from "@/data/timeline";
import { getDwellingStationIndex } from "@/lib/timeline/stations";
import { useScrollStore } from "@/stores/scroll";

/** The progress by which the hint has gone: a few dozen pixels of scrolling. */
const HINT_GONE_AT = 0.002;

/**
 * Asks the reader to scroll while the prologue holds at the first station:
 * above the station rail on a wide screen, and on a phone at the start of the
 * same row as the skip button, since the quote makes the narration too tall
 * to leave a gap between it and the globe. Above the narration's dimming layer
 * (z-20), or that layer would cover it. Gone as soon as the reader starts to
 * scroll.
 */
const ScrollHint = () => {
  const t = useTranslations("home");

  const isAtPrologue = useScrollStore(
    (state) =>
      state.isSynced &&
      state.progress < HINT_GONE_AT &&
      getDwellingStationIndex(state.progress, STATION_RANGES) === 0,
  );

  return (
    <AnimatePresence>
      {isAtPrologue && (
        <motion.p
          className="pointer-events-none fixed bottom-20 z-20 flex items-center gap-3 text-sm tracking-widest text-muted-foreground max-sm:inset-s-8 sm:inset-x-0 sm:justify-center rtl:tracking-normal"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.4 }}
        >
          <span
            aria-hidden
            className="h-[2.2em] w-px bg-linear-to-b from-gold to-transparent"
          />
          {t("scrollHint")}
        </motion.p>
      )}
    </AnimatePresence>
  );
};

export default ScrollHint;
