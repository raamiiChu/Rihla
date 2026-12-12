"use client";

import { AnimatePresence, motion } from "motion/react";
import { useTranslations } from "next-intl";
import { STATION_RANGES } from "@/data/timeline";
import { getDwellingStationIndex } from "@/lib/timeline/stations";
import { useScrollStore } from "@/stores/scroll";

/**
 * Asks the reader to scroll while the prologue holds at the first station:
 * above the station rail on a wide screen, between the globe and the text on
 * a phone, so it never sits on the globe. Gone as soon as the first flight
 * begins.
 */
const ScrollHint = () => {
  const t = useTranslations("home");

  const isAtPrologue = useScrollStore(
    (state) =>
      state.isSynced &&
      getDwellingStationIndex(state.progress, STATION_RANGES) === 0,
  );

  return (
    <AnimatePresence>
      {isAtPrologue && (
        <motion.p
          className="pointer-events-none fixed inset-x-0 bottom-20 z-10 flex items-center justify-center gap-3 text-sm tracking-widest text-muted-foreground max-sm:top-[52%] max-sm:bottom-auto"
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
