import { describe, expect, it } from "vitest";
import { POINT_COUNT } from "@/lib/morph/constants";
import { STATION_SHAPE_SOURCES, STATION_SHAPES } from "./shapes";
import { STATION_WEIGHTS } from "./timeline";

const IDS = STATION_WEIGHTS.map(({ id }) => id);

describe("STATION_SHAPE_SOURCES", () => {
  it("has an entry for every station, and no others", () => {
    expect(Object.keys(STATION_SHAPE_SOURCES).sort()).toEqual([...IDS].sort());
  });

  it("leaves Tangier (the globe) and Fez (calligraphy to come) without a shape", () => {
    expect(STATION_SHAPE_SOURCES.tangier).toBeNull();
    expect(STATION_SHAPE_SOURCES.fez).toBeNull();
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

  describe.each(IDS.filter((id) => STATION_SHAPE_SOURCES[id] !== null))(
    "%s",
    (id) => {
      it("has POINT_COUNT finite points", () => {
        const points = STATION_SHAPES[id]?.points;
        expect(points).toHaveLength(POINT_COUNT * 3);
        expect(points?.every(Number.isFinite)).toBe(true);
      });

      it("fits the unit sphere, its farthest point at 1", () => {
        const points = STATION_SHAPES[id]?.points ?? new Float32Array();
        let farthest = 0;
        for (let i = 0; i < points.length; i += 3) {
          farthest = Math.max(
            farthest,
            Math.hypot(points[i], points[i + 1], points[i + 2]),
          );
        }
        expect(farthest).toBeCloseTo(1, 3);
      });

      it("has jumps in order, inside 0 to 1", () => {
        const jumps = STATION_SHAPES[id]?.jumps ?? [];
        let previous = 0;
        for (const { start, end } of jumps) {
          expect(start).toBeGreaterThanOrEqual(previous);
          expect(end).toBeGreaterThanOrEqual(start);
          expect(end).toBeLessThanOrEqual(1);
          previous = end;
        }
      });
    },
  );
});
