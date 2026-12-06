"use client";

import { useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { normalize } from "@/lib/morph/normalize";
import {
  type SineComponent,
  sampleCurve,
  sineWaves,
} from "@/lib/shapes/curves";
import CallSnippet from "./CallSnippet";
import { PREVIEW_VERTEX_COUNT } from "./const";
import PreviewFrame, { StartDot, toPath } from "./PreviewFrame";
import RangeField, { formatNumber } from "./RangeField";

type Components = [SineComponent, SineComponent, SineComponent];

/** Frequencies that are not whole multiples of each other: irregular waves. */
const WAVES: Components = [
  { amplitude: 0.5, frequency: 2.3, phase: 0 },
  { amplitude: 0.25, frequency: 3.7, phase: 1.2 },
  { amplitude: 0.12, frequency: 6.1, phase: 2.5 },
];

/** The sawtooth series: amplitudes 1, ½, ⅓ at frequencies f, 2f, 3f. */
const DUNES: Components = [
  { amplitude: 0.6, frequency: 2, phase: 0 },
  { amplitude: 0.3, frequency: 4, phase: 0 },
  { amplitude: 0.2, frequency: 6, phase: 0 },
];

type SineWavesPreviewProps = {
  figure: string;
  wavesLabel: string;
  dunesLabel: string;
  componentLabel: string;
};

const formatComponent = ({ amplitude, frequency, phase }: SineComponent) =>
  `  { amplitude: ${formatNumber(amplitude)}, frequency: ${formatNumber(frequency)}, phase: ${formatNumber(phase)} },`;

/** The Maldives and Timbuktu: three waves added together. */
const SineWavesPreview = ({
  figure,
  wavesLabel,
  dunesLabel,
  componentLabel,
}: SineWavesPreviewProps) => {
  const [components, setComponents] = useState<Components>(WAVES);

  const update = (index: number, field: keyof SineComponent, value: number) =>
    setComponents(
      (previous) =>
        previous.map((component, i) =>
          i === index ? { ...component, [field]: value } : component,
        ) as Components,
    );

  const points = useMemo(
    () =>
      normalize(
        sampleCurve(sineWaves(components), PREVIEW_VERTEX_COUNT, {
          closed: false,
        }),
      ),
    [components],
  );

  return (
    <div className="space-y-4">
      <PreviewFrame label={figure}>
        <path
          d={toPath(points, false)}
          className="stroke-gold"
          strokeWidth={0.012}
          fill="none"
        />
        <StartDot x={points[0]} y={points[1]} />
      </PreviewFrame>
      <div className="flex gap-2">
        <Button variant="outline" onClick={() => setComponents(WAVES)}>
          {wavesLabel}
        </Button>
        <Button variant="outline" onClick={() => setComponents(DUNES)}>
          {dunesLabel}
        </Button>
      </div>
      {components.map((component, index) => (
        // Fixed slots: three components, never reordered.
        // biome-ignore lint/suspicious/noArrayIndexKey: see above
        <fieldset key={index} className="space-y-2">
          <legend className="mb-2 text-xs tracking-widest text-gold/80">
            {componentLabel} {index}
          </legend>
          <RangeField
            label="amplitude"
            value={component.amplitude}
            min={0}
            max={1}
            step={0.01}
            onChange={(value) => update(index, "amplitude", value)}
          />
          <RangeField
            label="frequency"
            value={component.frequency}
            min={0}
            max={8}
            step={0.1}
            onChange={(value) => update(index, "frequency", value)}
          />
          <RangeField
            label="phase"
            value={component.phase}
            min={0}
            max={6.28}
            step={0.01}
            onChange={(value) => update(index, "phase", value)}
          />
        </fieldset>
      ))}
      <CallSnippet
        code={["sineWaves([", ...components.map(formatComponent), "])"].join(
          "\n",
        )}
      />
    </div>
  );
};

export default SineWavesPreview;
