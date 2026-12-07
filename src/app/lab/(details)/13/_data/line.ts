import { GOLD_COLOR } from "@/app/lab/const";

const POINTS = 512;
const NEAR_Z = 2;
const FAR_Z = -60;

/** A gentle S-curve running from in front of the camera into the distance. */
const buildLine = () => {
  const points = new Float32Array(POINTS * 3);
  for (let i = 0; i < POINTS; i++) {
    const t = i / (POINTS - 1);
    const z = NEAR_Z + (FAR_Z - NEAR_Z) * t;
    points[i * 3] = Math.sin(t * Math.PI * 4) * 1.5;
    points[i * 3 + 1] = Math.sin(t * Math.PI * 2) * 0.5 - 0.5;
    points[i * 3 + 2] = z;
  }
  return points;
};

export const LINE_POINTS = buildLine();
export const LINE_COLOR = GOLD_COLOR;

/** Above Bloom's threshold of 1, as in unit 12. */
export const BRIGHTNESS = 3;
