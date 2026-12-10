"use client";

import { AnimatePresence, motion } from "motion/react";
import { useTranslations } from "next-intl";
import { STATION_RANGES } from "@/data/timeline";
import { getDwellingStationIndex } from "@/lib/timeline/stations";
import { useScrollStore } from "@/stores/scroll";

/**
 * Asks the reader to scroll, mid-screen, while the prologue holds at the
 * first station. Gone as soon as the first flight begins.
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
          className="pointer-events-none fixed inset-x-0 top-[46%] z-10 text-center text-sm tracking-widest text-muted-foreground"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.4 }}
        >
          {t("scrollHint")}
        </motion.p>
      )}
    </AnimatePresence>
  );
};

export default ScrollHint;
