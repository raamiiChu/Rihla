"use client";

import { Slider } from "@/components/ui/slider";

type RangeFieldProps = {
  /** The parameter's name in code, shown as is in both locales. */
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  onChange: (value: number) => void;
};

/** Trims trailing zeros, so 3 reads "3" and 0.25 reads "0.25". */
export const formatNumber = (value: number) => String(Number(value.toFixed(3)));

/** A labelled slider with its value beside it. */
const RangeField = ({
  label,
  value,
  min,
  max,
  step,
  onChange,
}: RangeFieldProps) => (
  <div className="flex items-center gap-4">
    <span aria-hidden className="w-24 shrink-0 text-sm text-muted-foreground">
      {label}
    </span>
    <Slider
      aria-label={label}
      min={min}
      max={max}
      step={step}
      value={value}
      onValueChange={(next) => onChange(Array.isArray(next) ? next[0] : next)}
    />
    <output
      aria-hidden
      className="w-12 shrink-0 text-end text-muted-foreground tabular-nums"
    >
      {formatNumber(value)}
    </output>
  </div>
);

export default RangeField;
