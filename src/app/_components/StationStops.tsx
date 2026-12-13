"use client";

import { AnimatePresence, motion, stagger, type Variants } from "motion/react";
import {
  type Messages,
  useLocale,
  useMessages,
  useTranslations,
} from "next-intl";
import type { ReactNode } from "react";
import { STOPS } from "@/data/stops";
import {
  STATION_RANGES,
  STATION_WEIGHTS,
  type StationId,
} from "@/data/timeline";
import { getDwellingStationIndex } from "@/lib/timeline/stations";
import { cn } from "@/lib/utils";
import { useScrollStore } from "@/stores/scroll";
import { useJumpMaskContext } from "../_contexts/JumpMaskProvider";
import { getStationStyle } from "../_utils/stationStyle";

type LineKey = keyof Messages["home"]["stops"][StationId]["lines"];

/** The last station closes the journey: its dwell shows the summary instead. */
const FINALE_ID: StationId = STATION_WEIGHTS[STATION_WEIGHTS.length - 1].id;

/** The Rihla's full title, the same in every language. */
const RIHLA_FULL_TITLE = "تحفة النظار في غرائب الأمصار وعجائب الأسفار";

const containerVariants: Variants = {
  visible: {
    transition: {
      delayChildren: stagger(0.1),
    },
  },
  exit: ({ isJumping }: { isJumping: boolean }) => ({
    opacity: 0,
    transition: {
      duration: isJumping ? 0 : 0.3,
    },
  }),
};

const childVariants: Variants = {
  hidden: { opacity: 0, y: 16 },
  visible: {
    opacity: 1,
    y: 0,
    transition: {
      duration: 0.3,
      ease: "easeInOut",
    },
  },
};

const italic = (chunks: ReactNode) => <i lang="en">{chunks}</i>;

/**
 * The narration of the station being dwelt at, line by line, in its own
 * colours. Every station but the last sits at the inline start: year, name,
 * the name in Arabic, the lines and, once chosen, a quotation. The last one
 * is centred: the summary and the Rihla's full title with its translation.
 * Its button to begin again is the skip button's, in the same place.
 */
const StationStops = () => {
  const locale = useLocale();
  const t = useTranslations("home");
  const messages = useMessages();
  const { isJumping } = useJumpMaskContext();

  const dwellingIndex = useScrollStore((state) =>
    state.isSynced
      ? getDwellingStationIndex(state.progress, STATION_RANGES)
      : null,
  );

  const stationId =
    dwellingIndex === null ? null : STATION_WEIGHTS[dwellingIndex].id;

  const renderLines = (id: StationId, className: string) =>
    // The keys, not the strings: `t.raw` only takes keys of single messages.
    (Object.keys(messages.home.stops[id].lines) as LineKey[]).map((key) => (
      <motion.p key={key} className={className} variants={childVariants}>
        {t.rich(`stops.${id}.lines.${key}`, { i: italic })}
      </motion.p>
    ));

  const renderStory = (id: StationId) => {
    const { arabicName, quote } = STOPS[id];
    const name = t(`stops.${id}.name`);
    // Empty on the Arabic page, where the quotation needs no translation.
    const translation = t(`stops.${id}.quote`);

    return (
      <>
        {/* Dims the lead-in behind the text. No blur: it redraws every frame. */}
        <div
          aria-hidden
          className="pointer-events-none fixed inset-x-0 bottom-0 -z-10 h-[60svh] bg-linear-to-t from-station-background/80 from-45% to-transparent landscape:ltr:mask-r-from-[calc(4vw+36rem)] landscape:ltr:mask-r-to-[calc(4vw+42rem)] landscape:rtl:mask-l-from-[calc(4vw+36rem)] landscape:rtl:mask-l-to-[calc(4vw+42rem)]"
        />

        <motion.p
          className="text-sm tracking-widest text-station-line tabular-nums rtl:tracking-normal"
          variants={childVariants}
        >
          {t(`stops.${id}.year`)}
        </motion.p>

        <motion.h2
          className="text-4xl leading-tight font-semibold sm:text-6xl"
          variants={childVariants}
        >
          {name}
        </motion.h2>

        {/* On the Arabic page only where the Rihla spells it differently. */}
        {arabicName !== name && (
          <motion.p
            lang="ar"
            dir="rtl"
            className="text-4xl text-station-line"
            variants={childVariants}
          >
            {arabicName}
          </motion.p>
        )}

        <div className="flex flex-col gap-1">
          {renderLines(id, "text-foreground/85")}
        </div>

        {quote !== null && (
          <motion.blockquote
            className="mt-2 flex flex-col items-start gap-1 border-s border-station-line/60 ps-4"
            variants={childVariants}
          >
            <p
              lang="ar"
              dir="rtl"
              className="text-xl leading-[1.8] sm:text-2xl"
            >
              {quote}
            </p>
            {translation !== "" && (
              <p className="text-sm text-muted-foreground">{translation}</p>
            )}
          </motion.blockquote>
        )}
      </>
    );
  };

  const renderFinale = (id: StationId) => (
    <>
      {/* Dims the globe behind the summary, so the text does not tangle with the route. */}
      <div
        aria-hidden
        className="pointer-events-none fixed inset-x-0 bottom-0 -z-10 h-[55svh] bg-linear-to-t from-station-background/90 from-40% to-transparent"
      />

      <h2 className="sr-only">{t(`stops.${id}.name`)}</h2>

      {renderLines(id, "text-muted-foreground sm:text-lg")}

      <motion.p
        lang="ar"
        dir="rtl"
        className="text-station-line"
        variants={childVariants}
      >
        {RIHLA_FULL_TITLE}
      </motion.p>

      {/* Empty on the Arabic page: the title above is already Arabic. */}
      {t("bookTitle") !== "" && (
        <motion.p
          className="text-sm text-muted-foreground"
          variants={childVariants}
        >
          {t("bookTitle")}
        </motion.p>
      )}
    </>
  );

  return (
    <div
      aria-live="polite"
      className="pointer-events-none fixed inset-x-6 bottom-36 z-10 flex sm:inset-x-[4vw] sm:bottom-28"
    >
      <AnimatePresence mode="wait" custom={{ isJumping }}>
        {stationId !== null && (
          <motion.div
            key={`${stationId}-${locale}`}
            // Its own station's colours, not the current station's: leaving
            // a dwell starts the next flight, which switches `stationIndex`
            // while this narration is still fading out.
            style={getStationStyle(stationId)}
            className={cn(
              "pointer-events-auto flex flex-col gap-3 text-halo",
              stationId === FINALE_ID
                ? "mx-auto max-w-2xl items-center text-center"
                : "max-w-xl items-start",
            )}
            variants={containerVariants}
            initial="hidden"
            animate="visible"
            exit="exit"
          >
            {stationId === FINALE_ID
              ? renderFinale(stationId)
              : renderStory(stationId)}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default StationStops;
