import { Color } from "three";
import { GOLD_COLOR } from "@/app/lab/const";

export const LINE_COLOR = GOLD_COLOR;

/**
 * `LINE_COLOR` in the linear values the shader works in. Shared by the line
 * and the points: read it, copy from it, never change it.
 */
export const LINE_RGB = new Color(LINE_COLOR);

/** Written into the colour buffer where a segment should vanish. */
export const HIDDEN_COLOR = "#000000";
