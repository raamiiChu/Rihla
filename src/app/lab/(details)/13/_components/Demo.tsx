"use client";

import { AnimatePresence, motion } from "motion/react";
import { useState } from "react";
import { CANVAS_BG_COLOR } from "@/app/lab/const";
import { Button } from "@/components/ui/button";
import type { WidthMode } from "../_data/widths";
import SceneLoader from "./SceneLoader";

type DemoLabels = Record<WidthMode, string>;

type DemoProps = {
  labels: DemoLabels;
};

const MODES: WidthMode[] = ["pixel", "world"];

/** Holds the width mode; the scene never sees the locale. */
const Demo = ({ labels }: DemoProps) => {
  const [widthMode, setWidthMode] = useState<WidthMode>("pixel");
  const [isWarm, setIsWarm] = useState(false);

  return (
    <div className="relative h-full">
      <div className="absolute inset-x-4 top-4 z-10 flex gap-2">
        {MODES.map((mode) => (
          <Button
            key={mode}
            variant={widthMode === mode ? "default" : "outline"}
            aria-pressed={widthMode === mode}
            onClick={() => setWidthMode(mode)}
          >
            {labels[mode]}
          </Button>
        ))}
      </div>

      <SceneLoader widthMode={widthMode} onWarmedUp={() => setIsWarm(true)} />

      {/* Hides the warm-up frames; above the buttons, so nothing is clicked meanwhile. */}
      <AnimatePresence>
        {!isWarm && (
          <motion.div
            className="absolute inset-0 z-20"
            style={{ backgroundColor: CANVAS_BG_COLOR }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.6 }}
          />
        )}
      </AnimatePresence>
    </div>
  );
};

export type { DemoLabels };
export default Demo;
