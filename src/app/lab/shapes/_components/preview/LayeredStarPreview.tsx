"use client";

import { useMemo, useState } from "react";
import { concatPoints } from "@/lib/morph/concat";
import { normalize } from "@/lib/morph/normalize";
import { layeredStar, type StarLayer } from "@/lib/shapes/star";
import CallSnippet from "./CallSnippet";
import PreviewFrame, { StartDot, toPath } from "./PreviewFrame";
import RangeField, { formatNumber } from "./RangeField";

type Layers = [StarLayer, StarLayer];

const INITIAL_LAYERS: Layers = [
  { n: 8, k: 3, radius: 1, rotation: 0 },
  { n: 8, k: 3, radius: 0.55, rotation: 0.39 },
];

type Drawing =
  | {
      ok: true;
      parts: Float32Array[];
      /** From the end of one layer to the start of the next. */
      jumps: [number, number, number, number][];
    }
  | { ok: false; message: string };

/**
 * Joins the layers as the morph will (`concatPoints`, then `normalize`), and
 * splits the result back into layers to draw the jumps apart.
 */
const draw = (layers: Layers): Drawing => {
  try {
    const { points, starts, ends } = concatPoints(layeredStar(layers));
    const normalised = normalize(points);
    const parts = starts.map((start, i) =>
      normalised.subarray(start * 3, ends[i] * 3),
    );
    const jumps = parts.slice(1).map((part, i) => {
      const previous = parts[i];
      const last = previous.length - 3;
      return [previous[last], previous[last + 1], part[0], part[1]] as [
        number,
        number,
        number,
        number,
      ];
    });
    return { ok: true, parts, jumps };
  } catch (error) {
    if (error instanceof RangeError) {
      return { ok: false, message: error.message };
    }
    throw error;
  }
};

const formatLayer = ({ n, k, radius, rotation }: StarLayer) =>
  `  { n: ${n}, k: ${k}, radius: ${formatNumber(radius)}, rotation: ${formatNumber(rotation)} },`;

type LayeredStarPreviewProps = {
  figure: string;
  layerLabel: string;
};

/** Samarkand: star polygons stacked into one line. */
const LayeredStarPreview = ({
  figure,
  layerLabel,
}: LayeredStarPreviewProps) => {
  const [layers, setLayers] = useState<Layers>(INITIAL_LAYERS);

  const update = (index: number, field: keyof StarLayer, value: number) =>
    setLayers(
      (previous) =>
        previous.map((layer, i) => {
          if (i !== index) {
            return layer;
          }
          const next = { ...layer, [field]: value };
          // Keep k inside 1 to n − 1 when n shrinks.
          return { ...next, k: Math.min(next.k, next.n - 1) };
        }) as Layers,
    );

  const drawing = useMemo(() => draw(layers), [layers]);

  return (
    <div className="space-y-4">
      <PreviewFrame label={figure}>
        {drawing.ok && (
          <>
            {drawing.jumps.map(([x1, y1, x2, y2]) => (
              <line
                key={`${x1},${y1}`}
                x1={x1}
                y1={-y1}
                x2={x2}
                y2={-y2}
                className="stroke-parchment/40"
                strokeWidth={0.008}
                strokeDasharray="0.03 0.02"
              />
            ))}
            {drawing.parts.map((part, index) => (
              <path
                // One path per layer, in a fixed order.
                // biome-ignore lint/suspicious/noArrayIndexKey: see above
                key={index}
                d={toPath(part, false)}
                className="stroke-gold"
                strokeWidth={0.012}
                fill="none"
              />
            ))}
            <StartDot x={drawing.parts[0][0]} y={drawing.parts[0][1]} />
          </>
        )}
      </PreviewFrame>
      {!drawing.ok && (
        <p role="alert" className="text-sm text-destructive">
          {drawing.message}
        </p>
      )}
      {layers.map((layer, index) => (
        // Fixed slots: two layers, never reordered.
        // biome-ignore lint/suspicious/noArrayIndexKey: see above
        <fieldset key={index} className="space-y-2">
          <legend className="mb-2 text-xs tracking-widest text-gold/80">
            {layerLabel} {index}
          </legend>
          <RangeField
            label="n"
            value={layer.n}
            min={3}
            max={16}
            step={1}
            onChange={(value) => update(index, "n", value)}
          />
          <RangeField
            label="k"
            value={layer.k}
            min={1}
            max={layer.n - 1}
            step={1}
            onChange={(value) => update(index, "k", value)}
          />
          <RangeField
            label="radius"
            value={layer.radius}
            min={0.1}
            max={1}
            step={0.05}
            onChange={(value) => update(index, "radius", value)}
          />
          <RangeField
            label="rotation"
            value={layer.rotation}
            min={0}
            max={3.14}
            step={0.01}
            onChange={(value) => update(index, "rotation", value)}
          />
        </fieldset>
      ))}
      <CallSnippet
        code={["layeredStar([", ...layers.map(formatLayer), "])"].join("\n")}
      />
    </div>
  );
};

export default LayeredStarPreview;
