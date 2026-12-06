import type { PointerEventHandler, PropsWithChildren, RefObject } from "react";

/** Half the visible width: a unit circle fits with a small margin. */
export const VIEW_EXTENT = 1.25;

/**
 * An SVG path through a polyline's points. y is negated: shapes are Y-up like
 * three.js, SVG is Y-down.
 */
export const toPath = (points: Float32Array, closed: boolean) => {
  let d = "";
  for (let i = 0; i < points.length; i += 3) {
    d += `${i === 0 ? "M" : "L"}${points[i].toFixed(4)},${(-points[i + 1]).toFixed(4)}`;
  }
  return closed ? `${d}Z` : d;
};

type PreviewFrameProps = PropsWithChildren<{
  /** Describes the drawing for screen readers. */
  label: string;
  svgRef?: RefObject<SVGSVGElement | null>;
  onPointerMove?: PointerEventHandler<SVGSVGElement>;
  onPointerUp?: PointerEventHandler<SVGSVGElement>;
}>;

/**
 * A square drawing area from −VIEW_EXTENT to VIEW_EXTENT on both axes, with
 * faint axes and the unit circle `normalize` fits every shape into.
 */
const PreviewFrame = ({
  label,
  svgRef,
  onPointerMove,
  onPointerUp,
  children,
}: PreviewFrameProps) => (
  <svg
    ref={svgRef}
    role="img"
    aria-label={label}
    viewBox={`${-VIEW_EXTENT} ${-VIEW_EXTENT} ${VIEW_EXTENT * 2} ${VIEW_EXTENT * 2}`}
    className="aspect-square w-full touch-none rounded-lg border border-parchment/10 bg-night"
    onPointerMove={onPointerMove}
    onPointerUp={onPointerUp}
    onPointerLeave={onPointerUp}
  >
    <g className="stroke-parchment/10" strokeWidth={0.005} fill="none">
      <line x1={-VIEW_EXTENT} y1={0} x2={VIEW_EXTENT} y2={0} />
      <line x1={0} y1={-VIEW_EXTENT} x2={0} y2={VIEW_EXTENT} />
      <circle r={1} strokeDasharray="0.02 0.02" />
    </g>
    {children}
  </svg>
);

/** Marks where a line starts, so its direction and starting point show. */
export const StartDot = ({ x, y }: { x: number; y: number }) => (
  <circle cx={x} cy={-y} r={0.035} className="fill-gold" />
);

export default PreviewFrame;
