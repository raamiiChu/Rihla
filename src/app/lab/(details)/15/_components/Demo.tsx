"use client";

import { type RefObject, useRef, useState } from "react";
import { Slider } from "@/components/ui/slider";
import { Toggle } from "@/components/ui/toggle";
import SceneLoader from "./SceneLoader";

type DemoLabels = {
  crossfade: string;
  driftLinked: string;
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

/** A 0–1 slider that writes a ref and its own readout: dragging re-renders nothing. */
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

/** Holds the crossfade and the drift toggle; the scene never sees the locale. */
const Demo = ({ labels }: DemoProps) => {
  // Starts as points, so the drift shows before any dragging.
  const crossfadeRef = useRef(1);
  const [driftLinked, setDriftLinked] = useState(true);

  return (
    // OrbitControls handles the wheel itself.
    <div className="relative h-full" data-lenis-prevent="true">
      <div className="absolute inset-x-4 top-4 z-10">
        <Toggle
          variant="outline"
          defaultPressed={driftLinked}
          onPressedChange={() => setDriftLinked((previous) => !previous)}
        >
          {labels.driftLinked}
        </Toggle>
      </div>

      <SceneLoader crossfadeRef={crossfadeRef} driftLinked={driftLinked} />

      <div className="absolute inset-x-8 bottom-8 z-10">
        <RefSlider label={labels.crossfade} valueRef={crossfadeRef} />
      </div>
    </div>
  );
};

export type { DemoLabels };
export default Demo;
