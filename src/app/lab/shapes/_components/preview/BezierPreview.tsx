"use client";

import { type PointerEvent, useMemo, useRef, useState } from "react";
import {
  type CubicBezier,
  cubicBezierPath,
  sampleCurve,
} from "@/lib/shapes/curves";
import CallSnippet from "./CallSnippet";
import { PREVIEW_VERTEX_COUNT } from "./const";
import PreviewFrame, { StartDot, toPath, VIEW_EXTENT } from "./PreviewFrame";
import { formatNumber } from "./RangeField";

type Point = readonly [number, number];

/**
 * A closed sail of three segments, as anchor, handle, handle per segment:
 * segment i runs from point 3i through 3i + 1 and 3i + 2 to point 3i + 3,
 * wrapping round to point 0. Neighbours share their anchor, so the path stays
 * joined however the points move.
 */
const INITIAL_POINTS: Point[] = [
  [-0.5, -0.7], // foot of the mast
  [-0.55, -0.1],
  [-0.5, 0.4],
  [-0.4, 0.9], // head
  [0.3, 0.75],
  [0.75, 0.05],
  [0.6, -0.7], // clew
  [0.3, -0.85],
  [-0.2, -0.85],
];

const SEGMENT_COUNT = INITIAL_POINTS.length / 3;

const toVec3 = ([x, y]: Point) => [x, y, 0] as const;

const toSegments = (points: Point[]) =>
  Array.from(
    { length: SEGMENT_COUNT },
    (_, i): CubicBezier => [
      toVec3(points[i * 3]),
      toVec3(points[i * 3 + 1]),
      toVec3(points[i * 3 + 2]),
      toVec3(points[(i * 3 + 3) % points.length]),
    ],
  ) as [CubicBezier, ...CubicBezier[]];

const isAnchor = (index: number) => index % 3 === 0;

/** Which anchor a handle pulls on: the one at its end of the segment. */
const anchorOf = (index: number, count: number) =>
  index % 3 === 1 ? index - 1 : (index + 1) % count;

const clamp = (value: number) =>
  Math.min(VIEW_EXTENT, Math.max(-VIEW_EXTENT, value));

const formatPoint = ([x, y]: Point) =>
  `[${formatNumber(x)}, ${formatNumber(y)}, 0]`;

type BezierPreviewProps = {
  figure: string;
  hint: string;
};

/**
 * Quanzhou: drag the anchors (filled) and handles (hollow). Not normalised,
 * so the points stay where they are dragged.
 */
const BezierPreview = ({ figure, hint }: BezierPreviewProps) => {
  const [points, setPoints] = useState(INITIAL_POINTS);
  const [dragging, setDragging] = useState<number | null>(null);
  const svgRef = useRef<SVGSVGElement>(null);

  const segments = useMemo(() => toSegments(points), [points]);
  const curve = useMemo(
    () =>
      sampleCurve(cubicBezierPath(segments), PREVIEW_VERTEX_COUNT, {
        closed: true,
      }),
    [segments],
  );

  const startDrag = (index: number) => (event: PointerEvent) => {
    svgRef.current?.setPointerCapture(event.pointerId);
    setDragging(index);
  };

  const drag = (event: PointerEvent<SVGSVGElement>) => {
    const svg = svgRef.current;
    const matrix = svg?.getScreenCTM()?.inverse();
    if (dragging === null || !matrix) {
      return;
    }
    const { x, y } = new DOMPoint(event.clientX, event.clientY).matrixTransform(
      matrix,
    );
    const moved: Point = [clamp(x), clamp(-y)];
    setPoints((previous) =>
      previous.map((point, i) => (i === dragging ? moved : point)),
    );
  };

  const endDrag = () => setDragging(null);

  const code = [
    "cubicBezierPath([",
    ...segments.map(
      (segment) =>
        `  [${segment.map(([x, y]) => formatPoint([x, y])).join(", ")}],`,
    ),
    "])",
  ].join("\n");

  return (
    <div className="space-y-4">
      <PreviewFrame
        label={figure}
        svgRef={svgRef}
        onPointerMove={drag}
        onPointerUp={endDrag}
      >
        <g className="stroke-parchment/30" strokeWidth={0.006}>
          {points.map((point, index) => {
            if (isAnchor(index)) {
              return null;
            }
            const [ax, ay] = points[anchorOf(index, points.length)];
            return (
              <line
                key={`${point[0]},${point[1]}`}
                x1={ax}
                y1={-ay}
                x2={point[0]}
                y2={-point[1]}
              />
            );
          })}
        </g>
        <path
          d={toPath(curve, true)}
          className="stroke-gold"
          strokeWidth={0.012}
          fill="none"
        />
        <StartDot x={curve[0]} y={curve[1]} />
        {points.map(([x, y], index) => (
          <circle
            // Fixed slots: nine points, never reordered.
            // biome-ignore lint/suspicious/noArrayIndexKey: see above
            key={index}
            cx={x}
            cy={-y}
            r={0.04}
            strokeWidth={0.008}
            className={
              isAnchor(index)
                ? "cursor-grab fill-parchment stroke-parchment"
                : "cursor-grab fill-night stroke-parchment"
            }
            onPointerDown={startDrag(index)}
          />
        ))}
      </PreviewFrame>
      <p className="text-sm text-muted-foreground">{hint}</p>
      <CallSnippet code={code} />
    </div>
  );
};

export default BezierPreview;
