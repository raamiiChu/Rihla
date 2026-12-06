"use client";

import { useMemo, useState } from "react";
import { normalize } from "@/lib/morph/normalize";
import { archimedeanSpiral, sampleCurve } from "@/lib/shapes/curves";
import CallSnippet from "./CallSnippet";
import { PREVIEW_VERTEX_COUNT } from "./const";
import PreviewFrame, { StartDot, toPath } from "./PreviewFrame";
import RangeField, { formatNumber } from "./RangeField";

/** Mecca: the spiral, sampled and normalised as the morph will see it. */
const SpiralPreview = ({ figure }: { figure: string }) => {
  const [turns, setTurns] = useState(3);
  const [innerRadius, setInnerRadius] = useState(0.2);

  const points = useMemo(
    () =>
      normalize(
        sampleCurve(
          archimedeanSpiral({ turns, innerRadius }),
          PREVIEW_VERTEX_COUNT,
          { closed: false },
        ),
      ),
    [turns, innerRadius],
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
      <RangeField
        label="turns"
        value={turns}
        min={0.25}
        max={8}
        step={0.25}
        onChange={setTurns}
      />
      <RangeField
        label="innerRadius"
        value={innerRadius}
        min={0}
        max={0.9}
        step={0.05}
        onChange={setInnerRadius}
      />
      <CallSnippet
        code={`archimedeanSpiral({ turns: ${formatNumber(turns)}, innerRadius: ${formatNumber(innerRadius)} })`}
      />
    </div>
  );
};

export default SpiralPreview;
