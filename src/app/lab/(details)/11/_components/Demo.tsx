"use client";

import { type RefObject, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import SceneLoader from "./SceneLoader";

type DemoLabels = {
  reveal: string;
  jumpsHidden: string;
  crossfade: string;
};

type DemoProps = {
  labels: DemoLabels;
};

/** Three decimals, matching the slider's step. */
const formatValue = (value: number) => value.toFixed(3);

type RefSliderProps = {
  label: string;
  valueRef: RefObject<number>;
};

/**
 * A 0–1 slider that writes a ref and its own readout, so dragging re-renders
 * nothing: only useFrame reads the value.
 */
const RefSlider = ({ label, valueRef }: RefSliderProps) => {
  const readoutRef = useRef<HTMLOutputElement>(null);

  return (
    <div className="flex items-center gap-4">
      <span aria-hidden className="w-20 shrink-0 text-sm text-muted-foreground">
        {label}
      </span>
      <Slider
        aria-label={label}
        min={0}
        max={1}
        step={0.001}
        defaultValue={valueRef.current}
        onValueChange={(value) => {
          const next = Array.isArray(value) ? value[0] : value;
          valueRef.current = next;
          if (readoutRef.current) {
            readoutRef.current.textContent = formatValue(next);
          }
        }}
      />
      <output
        ref={readoutRef}
        aria-hidden
        className="w-12 shrink-0 text-muted-foreground tabular-nums"
      >
        {formatValue(valueRef.current)}
      </output>
    </div>
  );
};

/**
 * Holds the settings and the controls. The labels come in as props, so the
 * scene below never depends on the locale.
 */
const Demo = ({ labels }: DemoProps) => {
  // Starts fully drawn and all line, so the word shows before any dragging.
  const revealRef = useRef(1);
  const crossfadeRef = useRef(0);
  // State, not a ref: it changes on a click, and the colours are rewritten
  // once when it does, not every frame.
  const [jumpsHidden, setJumpsHidden] = useState(false);

  return (
    <div className="relative h-full">
      <div className="absolute inset-x-4 top-4 z-10">
        <Button
          variant={jumpsHidden ? "default" : "outline"}
          aria-pressed={jumpsHidden}
          onClick={() => setJumpsHidden((previous) => !previous)}
        >
          {labels.jumpsHidden}
        </Button>
      </div>

      <SceneLoader
        revealRef={revealRef}
        crossfadeRef={crossfadeRef}
        jumpsHidden={jumpsHidden}
      />

      <div className="absolute inset-x-8 bottom-8 z-10 space-y-3">
        <RefSlider label={labels.reveal} valueRef={revealRef} />
        <RefSlider label={labels.crossfade} valueRef={crossfadeRef} />
      </div>
    </div>
  );
};

export type { DemoLabels };
export default Demo;
