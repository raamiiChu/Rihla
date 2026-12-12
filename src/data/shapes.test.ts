import { describe, expect, it } from "vitest";
import { LEAD_IN_FRACTION, POINT_COUNT } from "@/lib/morph/constants";
import { getAccumulatedLengths } from "@/lib/morph/resample";
import { LEAD_IN, STATION_SHAPE_SOURCES, STATION_SHAPES } from "./shapes";
import { STATION_WEIGHTS } from "./timeline";

const IDS = STATION_WEIGHTS.map(({ id }) => id);

const LEAD_IN_COUNT = Math.round(POINT_COUNT * LEAD_IN_FRACTION);

/** The shape without its lead-in. */
const shapePointsOf = (id: (typeof IDS)[number]) =>
  STATION_SHAPES[id]?.points.slice(LEAD_IN_COUNT * 3) ?? new Float32Array();

describe("STATION_SHAPE_SOURCES", () => {
  it("has an entry for every station, and no others", () => {
    expect(Object.keys(STATION_SHAPE_SOURCES).sort()).toEqual([...IDS].sort());
  });

  it("leaves Tangier (the globe) without a shape and gives Fez the calligraphy", () => {
    expect(STATION_SHAPE_SOURCES.tangier).toBeNull();
    expect(STATION_SHAPE_SOURCES.fez?.kind).toBe("glyph");
  });
});

describe("STATION_SHAPES", () => {
  it("prepares a shape for every station that has a source", () => {
    for (const id of IDS) {
      expect(STATION_SHAPES[id] === null).toBe(
        STATION_SHAPE_SOURCES[id] === null,
      );
    }
  });

  // Fez has no lead-in: the calligraphy is gathered from the land's dots.
  describe("fez", () => {
    const shape = STATION_SHAPES.fez;

    it("has POINT_COUNT finite points, fitting the unit sphere", () => {
      const points = shape?.points ?? new Float32Array();
      expect(points).toHaveLength(POINT_COUNT * 3);
      expect(points.every(Number.isFinite)).toBe(true);
      let farthest = 0;
      for (let i = 0; i < points.length; i += 3) {
        farthest = Math.max(
          farthest,
          Math.hypot(points[i], points[i + 1], points[i + 2]),
        );
      }
      expect(farthest).toBeCloseTo(1, 3);
    });

    it("is one open line with no lead-in to dim", () => {
      expect(shape?.closed).toBe(false);
      expect(shape?.leadIn).toEqual({ start: 0, end: 0 });
      expect(shape?.leadInFade).toEqual({ start: 0, end: 0 });
    });

    it("has jumps in order, inside 0 to 1", () => {
      let previous = 0;
      for (const { start, end } of shape?.jumps ?? []) {
        expect(start).toBeGreaterThanOrEqual(previous);
        expect(end).toBeGreaterThanOrEqual(start);
        expect(end).toBeLessThanOrEqual(1);
        previous = end;
      }
    });
  });

  describe.each(
    IDS.filter((id) => id !== "fez" && STATION_SHAPE_SOURCES[id] !== null),
  )("%s", (id) => {
    it("has POINT_COUNT finite points", () => {
      const points = STATION_SHAPES[id]?.points;
      expect(points).toHaveLength(POINT_COUNT * 3);
      expect(points?.every(Number.isFinite)).toBe(true);
    });

    it("fits the unit sphere, its farthest point at 1, lead-in aside", () => {
      const points = shapePointsOf(id);
      let farthest = 0;
      for (let i = 0; i < points.length; i += 3) {
        farthest = Math.max(
          farthest,
          Math.hypot(points[i], points[i + 1], points[i + 2]),
        );
      }
      expect(farthest).toBeCloseTo(1, 3);
    });

    it("is one open line, its lead-in starting below the screen", () => {
      const shape = STATION_SHAPES[id];
      const join = shapePointsOf(id);
      expect(shape?.closed).toBe(false);
      expect(shape?.points[0]).toBeCloseTo(join[0] + LEAD_IN.start.offsetX, 5);
      expect(shape?.points[1]).toBeCloseTo(LEAD_IN.start.y, 5);
      expect(shape?.points[2]).toBeCloseTo(LEAD_IN.start.z, 5);
      expect(shape?.leadIn.start).toBe(0);
      expect(shape?.leadIn.end).toBeGreaterThan(0);
      expect(shape?.leadIn.end).toBeLessThan(1);
      expect(shape?.leadInFade.end).toBe(shape?.leadIn.end);
    });

    it("ends the lead-in on the shape's first point", () => {
      const points = STATION_SHAPES[id]?.points ?? new Float32Array();
      const i = (LEAD_IN_COUNT - 1) * 3;
      expect(Array.from(points.slice(i, i + 3))).toEqual(
        Array.from(shapePointsOf(id).slice(0, 3)),
      );
    });

    // Where the lead-in joins: a curve or a loop at its lowest point; a
    // part that is an open run at its lower end; calligraphy where its
    // reading order starts.
    if (id === "delhi") {
      it("starts the calligraphy on its right, in reading order", () => {
        expect(shapePointsOf(id)[0]).toBeGreaterThan(0.5);
      });
    } else if (id === "mecca" || id === "samarkand") {
      it("starts the shape at its lowest point", () => {
        const points = shapePointsOf(id);
        const lowest = Math.min(...points.filter((_, i) => i % 3 === 1));
        expect(points[1]).toBeCloseTo(lowest, 4);
      });
    } else {
      it("starts with the run holding the lowest point, at its lower end", () => {
        const shape = STATION_SHAPES[id];
        const points = shape?.points ?? new Float32Array();
        const lengths = getAccumulatedLengths(points, { closed: false });
        const total = lengths[lengths.length - 1];
        const firstJump = shape?.jumps[0].start ?? 0;
        // The run is every point before the first jump.
        const run: number[] = [];
        for (let i = LEAD_IN_COUNT; lengths[i] / total <= firstJump; i++) {
          run.push(i);
        }
        const yOf = (i: number) => points[i * 3 + 1];
        const lowestY = Math.min(
          ...shapePointsOf(id).filter((_, i) => i % 3 === 1),
        );

        expect(Math.min(...run.map(yOf))).toBeCloseTo(lowestY, 6);
        expect(yOf(run[0])).toBeLessThan(yOf(run[run.length - 1]));
      });
    }

    it("has jumps in order, after the lead-in and inside 0 to 1", () => {
      const jumps = STATION_SHAPES[id]?.jumps ?? [];
      let previous = STATION_SHAPES[id]?.leadIn.end ?? 0;
      for (const { start, end } of jumps) {
        expect(start).toBeGreaterThanOrEqual(previous);
        expect(end).toBeGreaterThanOrEqual(start);
        expect(end).toBeLessThanOrEqual(1);
        previous = end;
      }
    });
  });
});
