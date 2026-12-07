export type WidthMode = "pixel" | "world";

/** `linewidth` means CSS pixels in one mode and world units in the other. */
export const LINE_WIDTH: Record<WidthMode, number> = {
  pixel: 3,
  world: 0.06,
};
