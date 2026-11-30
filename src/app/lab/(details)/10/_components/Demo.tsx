"use client";

import { useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import { POINT_COUNTS, type PointCount } from "../_data/counts";
import { GLYPH_KEYS, GLYPHS, type GlyphKey } from "../_data/glyphs";
import SceneLoader from "./SceneLoader";

type DemoLabels = {
  glyph: string;
  pointCount: string;
  morph: string;
};

type DemoProps = {
  labels: DemoLabels;
};

/** Three decimals, matching the slider's step. */
const formatProgress = (progress: number) => progress.toFixed(3);

/**
 * Holds the settings and the controls. The labels come in as props, so the
 * scene below never depends on the locale.
 */
const Demo = ({ labels }: DemoProps) => {
  const [glyph, setGlyph] = useState<GlyphKey>(GLYPH_KEYS[0]);
  const [pointCount, setPointCount] = useState<PointCount>(POINT_COUNTS[0]);

  // The morph's progress, 0 (calligraphy) to 1 (star). A ref, not state: it
  // changes many times a second while dragging, and only useFrame reads it.
  const morphProgressRef = useRef(0);
  const readoutRef = useRef<HTMLOutputElement>(null);

  return (
    <div className="relative h-full">
      <div className="absolute inset-x-4 top-4 z-10 flex flex-wrap items-center gap-4">
        <fieldset className="flex items-center gap-1">
          <legend className="sr-only">{labels.glyph}</legend>
          <span aria-hidden className="me-1 text-sm text-muted-foreground">
            {labels.glyph}
          </span>
          {GLYPH_KEYS.map((key) => (
            <Button
              key={key}
              size="lg"
              variant={glyph === key ? "default" : "outline"}
              aria-pressed={glyph === key}
              onClick={() => setGlyph(key)}
            >
              {/* The word itself, the same in every language. */}
              <span lang="ar" dir="rtl">
                {GLYPHS[key][POINT_COUNTS[0]].text}
              </span>
            </Button>
          ))}
        </fieldset>

        <fieldset className="flex items-center gap-1">
          <legend className="sr-only">{labels.pointCount}</legend>
          <span aria-hidden className="me-1 text-sm text-muted-foreground">
            {labels.pointCount}
          </span>
          {POINT_COUNTS.map((count) => (
            <Button
              key={count}
              variant={pointCount === count ? "default" : "outline"}
              aria-pressed={pointCount === count}
              onClick={() => setPointCount(count)}
            >
              {count}
            </Button>
          ))}
        </fieldset>
      </div>

      <SceneLoader
        glyph={glyph}
        pointCount={pointCount}
        morphProgressRef={morphProgressRef}
      />

      <div className="absolute inset-x-8 bottom-8 z-10">
        <Slider
          aria-label={labels.morph}
          min={0}
          max={1}
          step={0.001}
          defaultValue={0}
          // Writes refs only: dragging re-renders nothing.
          onValueChange={(value) => {
            const progress = Array.isArray(value) ? value[0] : value;
            morphProgressRef.current = progress;
            if (readoutRef.current) {
              readoutRef.current.textContent = formatProgress(progress);
            }
          }}
        />

        <output
          ref={readoutRef}
          aria-hidden
          className="text-muted-foreground tabular-nums"
        >
          {formatProgress(0)}
        </output>
      </div>
    </div>
  );
};

export type { DemoLabels };
export default Demo;
