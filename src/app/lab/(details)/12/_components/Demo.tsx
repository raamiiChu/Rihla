"use client";

import { type RefObject, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import {
  BRIGHTNESS,
  INTENSITY,
  RADIUS,
  type Range,
  THRESHOLD,
} from "../_data/controls";
import SceneLoader from "./SceneLoader";

type DemoLabels = {
  bloom: string;
  toneMapped: string;
  brightness: string;
  threshold: string;
  intensity: string;
  radius: string;
};

type DemoProps = {
  labels: DemoLabels;
};

const formatValue = (value: number) => value.toFixed(2);

type RefSliderProps = {
  label: string;
  range: Range;
  valueRef: RefObject<number>;
};

/** Writes a ref and its own readout: dragging re-renders nothing. */
const RefSlider = ({ label, range, valueRef }: RefSliderProps) => {
  const readoutRef = useRef<HTMLOutputElement>(null);

  return (
    <div className="flex items-center gap-4">
      <span aria-hidden className="w-24 shrink-0 text-sm text-muted-foreground">
        {label}
      </span>
      <Slider
        aria-label={label}
        min={range.min}
        max={range.max}
        step={0.01}
        defaultValue={range.initial}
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
        {formatValue(range.initial)}
      </output>
    </div>
  );
};

type ToggleProps = {
  label: string;
  pressed: boolean;
  onToggle: () => void;
};

const Toggle = ({ label, pressed, onToggle }: ToggleProps) => (
  <Button
    variant={pressed ? "default" : "outline"}
    aria-pressed={pressed}
    onClick={onToggle}
  >
    {label}
  </Button>
);

/** Holds the settings and the controls; the scene never sees the locale. */
const Demo = ({ labels }: DemoProps) => {
  const brightnessRef = useRef(BRIGHTNESS.initial);
  const thresholdRef = useRef(THRESHOLD.initial);
  const intensityRef = useRef(INTENSITY.initial);
  const radiusRef = useRef(RADIUS.initial);
  const [bloomEnabled, setBloomEnabled] = useState(true);
  const [toneMapped, setToneMapped] = useState(true);

  return (
    <div className="relative h-full">
      <div className="absolute inset-x-4 top-4 z-10 flex gap-2">
        <Toggle
          label={labels.bloom}
          pressed={bloomEnabled}
          onToggle={() => setBloomEnabled((previous) => !previous)}
        />
        <Toggle
          label={labels.toneMapped}
          pressed={toneMapped}
          onToggle={() => setToneMapped((previous) => !previous)}
        />
      </div>

      <SceneLoader
        brightnessRef={brightnessRef}
        thresholdRef={thresholdRef}
        intensityRef={intensityRef}
        radiusRef={radiusRef}
        bloomEnabled={bloomEnabled}
        toneMapped={toneMapped}
      />

      <div className="absolute inset-x-8 bottom-8 z-10 space-y-3">
        <RefSlider
          label={labels.brightness}
          range={BRIGHTNESS}
          valueRef={brightnessRef}
        />
        <RefSlider
          label={labels.threshold}
          range={THRESHOLD}
          valueRef={thresholdRef}
        />
        <RefSlider
          label={labels.intensity}
          range={INTENSITY}
          valueRef={intensityRef}
        />
        <RefSlider label={labels.radius} range={RADIUS} valueRef={radiusRef} />
      </div>
    </div>
  );
};

export type { DemoLabels };
export default Demo;
