/** Where the shape sits on screen and how big, for one canvas orientation. */
export type FramingTarget = {
  /** Fractions of the canvas: `x` from the inline start, `y` from the top. */
  center: { x: number; y: number };
  /** Pixels per normalised unit, as fractions of width and height: the smaller wins. */
  scale: { ofWidth?: number; ofHeight?: number };
};

/** Portrait when taller than wide. */
export type ShapeFraming = {
  landscape: FramingTarget;
  portrait: FramingTarget;
};

export type CanvasSize = { width: number; height: number };

export type TextDirection = "ltr" | "rtl";

/** The centre as fractions from the left and top, and the camera's zoom. */
export type Framing = {
  centerX: number;
  centerY: number;
  zoom: number;
};

const assertPositive = (name: string, value: number) => {
  if (!(value > 0 && Number.isFinite(value))) {
    throw new RangeError(`${name} must be positive and finite, got ${value}`);
  }
};

const getScale = (
  { ofWidth, ofHeight }: FramingTarget["scale"],
  { width, height }: CanvasSize,
): number => {
  const candidates = [
    ofWidth === undefined ? Number.POSITIVE_INFINITY : ofWidth * width,
    ofHeight === undefined ? Number.POSITIVE_INFINITY : ofHeight * height,
  ];
  const scale = Math.min(...candidates);
  if (!(scale > 0 && Number.isFinite(scale))) {
    throw new RangeError(
      `getFraming: scale needs ofWidth or ofHeight, positive, got ${ofWidth} and ${ofHeight}`,
    );
  }

  return scale;
};

/**
 * Frames a shape on the camera's axis, `heightFraction` of the view tall at
 * zoom 1, by moving the projection rather than the world.
 *
 * @throws {RangeError} For a size or `heightFraction` that is not positive, or
 * a scale with neither fraction.
 */
export const getFraming = (
  size: CanvasSize,
  direction: TextDirection,
  framing: ShapeFraming,
  heightFraction: number,
): Framing => {
  assertPositive("width", size.width);
  assertPositive("height", size.height);
  assertPositive("heightFraction", heightFraction);

  const target =
    size.height > size.width ? framing.portrait : framing.landscape;
  const scale = getScale(target.scale, size);
  const scaleAtZoomOne = (heightFraction / 2) * size.height;

  return {
    centerX: direction === "rtl" ? 1 - target.center.x : target.center.x,
    centerY: target.center.y,
    zoom: scale / scaleAtZoomOne,
  };
};

/** `x` and `y` for `setViewOffset` that put the camera's axis at the centre. */
export const getViewOffset = (
  { width, height }: CanvasSize,
  { centerX, centerY }: Framing,
): { x: number; y: number } => ({
  x: width * (0.5 - centerX),
  y: height * (0.5 - centerY),
});

/**
 * Blends two framings, `t` from 0 (all `a`) to 1 (all `b`), into `out`.
 * Called every frame, so it writes into `out` rather than allocating.
 * `t` is clamped to 0–1.
 */
export const lerpFraming = (
  a: Framing,
  b: Framing,
  t: number,
  out: Framing,
): Framing => {
  const k = Math.min(1, Math.max(0, t));
  out.centerX = a.centerX + (b.centerX - a.centerX) * k;
  out.centerY = a.centerY + (b.centerY - a.centerY) * k;
  out.zoom = a.zoom + (b.zoom - a.zoom) * k;

  return out;
};
