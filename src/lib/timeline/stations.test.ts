import { describe, expect, it } from "vitest";
import { STATION_LANDINGS, STATION_WEIGHTS } from "@/data/timeline";
import {
  buildStationRanges,
  countDestinationsBetween,
  getDwellingStationIndex,
  getDwellProgress,
  getFlightProgress,
  getLandingProgress,
  getNavFill,
  getSkipDestination,
  getStationIndex,
  type StationRange,
  type StationWeights,
} from "./stations";

// Weights summing to 20, so every boundary is a round fraction.
const THREE_STATIONS: StationWeights[] = [
  { id: "a", flight: 0, dwell: 4 },
  { id: "b", flight: 2, dwell: 4 },
  { id: "c", flight: 4, dwell: 6 },
];

const THREE_STATION_RANGES: StationRange[] = [
  { id: "a", flightStart: 0, flightEnd: 0, dwellEnd: 0.2 },
  { id: "b", flightStart: 0.2, flightEnd: 0.3, dwellEnd: 0.5 },
  { id: "c", flightStart: 0.5, flightEnd: 0.7, dwellEnd: 1 },
];

/** Every station's arrival, to land where navigation used to: on `flightEnd`. */
const arrivalsOf = (ranges: readonly StationRange[]) =>
  ranges.map(({ flightEnd }) => flightEnd);

const THREE_ARRIVALS = arrivalsOf(THREE_STATION_RANGES);

// Boundaries are divisions, so compare with a tolerance rather than exactly.
const expectRangesCloseTo = (
  actual: readonly StationRange[],
  expected: readonly StationRange[],
) => {
  expect(actual).toHaveLength(expected.length);
  actual.forEach((range, i) => {
    expect(range.id).toBe(expected[i].id);
    expect(range.flightStart).toBeCloseTo(expected[i].flightStart, 10);
    expect(range.flightEnd).toBeCloseTo(expected[i].flightEnd, 10);
    expect(range.dwellEnd).toBeCloseTo(expected[i].dwellEnd, 10);
  });
};

// Rules every valid result must follow, whatever the weights.
const expectWellFormed = (ranges: readonly StationRange[]) => {
  expect(ranges[0].flightStart).toBe(0);
  expect(ranges.at(-1)?.dwellEnd).toBe(1);

  ranges.forEach((range, i) => {
    expect(range.flightStart).toBeLessThanOrEqual(range.flightEnd);
    expect(range.flightEnd).toBeLessThanOrEqual(range.dwellEnd);

    const next = ranges[i + 1];
    if (next) {
      expect(next.flightStart).toBe(range.dwellEnd);
    }
  });
};

describe("buildStationRanges", () => {
  describe("boundaries", () => {
    it.each([
      {
        name: "three stations",
        weights: THREE_STATIONS,
        expected: THREE_STATION_RANGES,
      },
      {
        name: "a single station dwells for the whole scroll",
        weights: [{ id: "a", flight: 0, dwell: 7 }],
        expected: [{ id: "a", flightStart: 0, flightEnd: 0, dwellEnd: 1 }],
      },
      {
        name: "a zero dwell ends where its flight ends",
        weights: [
          { id: "a", flight: 0, dwell: 1 },
          { id: "b", flight: 1, dwell: 0 },
          { id: "c", flight: 1, dwell: 1 },
        ],
        expected: [
          { id: "a", flightStart: 0, flightEnd: 0, dwellEnd: 0.25 },
          { id: "b", flightStart: 0.25, flightEnd: 0.5, dwellEnd: 0.5 },
          { id: "c", flightStart: 0.5, flightEnd: 0.75, dwellEnd: 1 },
        ],
      },
    ])("$name", ({ weights, expected }) => {
      expectRangesCloseTo(buildStationRanges(weights), expected);
    });

    it("keeps the stations in their given order", () => {
      const ids = buildStationRanges(THREE_STATIONS).map((range) => range.id);
      expect(ids).toEqual(["a", "b", "c"]);
    });

    it("depends only on the ratios between weights", () => {
      const scaled = THREE_STATIONS.map((station) => ({
        ...station,
        flight: station.flight * 10,
        dwell: station.dwell * 10,
      }));
      expectRangesCloseTo(buildStationRanges(scaled), THREE_STATION_RANGES);
    });
  });

  describe("well-formed results", () => {
    it.each([
      { name: "three stations", weights: THREE_STATIONS },
      { name: "the production timeline", weights: STATION_WEIGHTS },
    ])("$name", ({ weights }) => {
      expectWellFormed(buildStationRanges(weights));
    });

    it("produces no NaN when flights are zero", () => {
      const ranges = buildStationRanges([
        { id: "a", flight: 0, dwell: 1 },
        { id: "b", flight: 0, dwell: 1 },
      ]);
      for (const range of ranges) {
        expect(Number.isNaN(range.flightStart)).toBe(false);
        expect(Number.isNaN(range.flightEnd)).toBe(false);
        expect(Number.isNaN(range.dwellEnd)).toBe(false);
      }
    });
  });

  describe("validation", () => {
    it.each([
      { name: "no stations", weights: [] },
      {
        name: "weights summing to 0",
        weights: [{ id: "a", flight: 0, dwell: 0 }],
      },
      {
        name: "a negative weight",
        weights: [
          { id: "a", flight: 0, dwell: 2 },
          { id: "b", flight: -1, dwell: 2 },
        ],
      },
      {
        name: "a non-finite weight",
        weights: [{ id: "a", flight: 0, dwell: Number.POSITIVE_INFINITY }],
      },
    ])("throws on $name", ({ weights }) => {
      expect(() => buildStationRanges(weights)).toThrow();
    });
  });
});

// Station "b" has neither flight nor dwell, so its range [0.5, 0.5) is empty.
const EMPTY_MIDDLE_RANGES: StationRange[] = [
  { id: "a", flightStart: 0, flightEnd: 0, dwellEnd: 0.5 },
  { id: "b", flightStart: 0.5, flightEnd: 0.5, dwellEnd: 0.5 },
  { id: "c", flightStart: 0.5, flightEnd: 0.75, dwellEnd: 1 },
];

// Progress values from 0 to 1 in even steps, for properties that hold everywhere.
const SWEEP = Array.from({ length: 1001 }, (_, i) => i / 1000);

describe("getStationIndex", () => {
  // THREE_STATION_RANGES: a [0, 0.2), b [0.2, 0.5), c [0.5, 1].
  describe("lookup", () => {
    it.each([
      { name: "the start", progress: 0, expected: 0 },
      { name: "the first dwell", progress: 0.1, expected: 0 },
      { name: "just before a boundary", progress: 0.2 - 1e-9, expected: 0 },
      {
        name: "a boundary, which opens the next station",
        progress: 0.2,
        expected: 1,
      },
      { name: "a flight", progress: 0.25, expected: 1 },
      { name: "where a flight meets its dwell", progress: 0.3, expected: 1 },
      { name: "a dwell", progress: 0.4, expected: 1 },
      { name: "the last flight", progress: 0.6, expected: 2 },
      { name: "the last dwell", progress: 0.85, expected: 2 },
      { name: "the end", progress: 1, expected: 2 },
    ])("$name ($progress) is station $expected", ({ progress, expected }) => {
      expect(getStationIndex(progress, THREE_STATION_RANGES)).toBe(expected);
    });
  });

  describe("out of range", () => {
    it.each([
      {
        name: "below 0 clamps to the first station",
        progress: -0.5,
        expected: 0,
      },
      {
        name: "above 1 clamps to the last station",
        progress: 1.5,
        expected: 2,
      },
    ])("$name", ({ progress, expected }) => {
      expect(getStationIndex(progress, THREE_STATION_RANGES)).toBe(expected);
    });
  });

  describe("empty ranges", () => {
    it("skips a station with no length at its own boundary", () => {
      expect(getStationIndex(0.5, EMPTY_MIDDLE_RANGES)).toBe(2);
    });

    it("never returns a station with no length", () => {
      for (const progress of SWEEP) {
        expect(getStationIndex(progress, EMPTY_MIDDLE_RANGES)).not.toBe(1);
      }
    });
  });

  describe("properties", () => {
    it("a single station covers the whole scroll", () => {
      const single: StationRange[] = [
        { id: "a", flightStart: 0, flightEnd: 0, dwellEnd: 1 },
      ];
      for (const progress of [-1, 0, 0.5, 1, 2]) {
        expect(getStationIndex(progress, single)).toBe(0);
      }
    });

    it("never goes back as progress grows", () => {
      let previous = 0;
      for (const progress of SWEEP) {
        const index = getStationIndex(progress, THREE_STATION_RANGES);
        expect(index).toBeGreaterThanOrEqual(previous);
        previous = index;
      }
    });

    it("finds every production station at the middle of its dwell", () => {
      const ranges = buildStationRanges(STATION_WEIGHTS);
      ranges.forEach((range, i) => {
        const dwellMiddle = (range.flightEnd + range.dwellEnd) / 2;
        expect(getStationIndex(dwellMiddle, ranges)).toBe(i);
      });
    });
  });
});

describe("getSkipDestination", () => {
  // THREE_STATION_RANGES arrivals (flightEnd): a 0, b 0.3, c 0.7.
  describe("lookup", () => {
    it.each([
      {
        name: "the first dwell goes to the next station",
        progress: 0.1,
        expected: 0.3,
      },
      {
        name: "the start of a flight arrives at its station",
        progress: 0.2,
        expected: 0.3,
      },
      {
        name: "the middle of a flight arrives at its station",
        progress: 0.25,
        expected: 0.3,
      },
      {
        name: "an arrival goes on to the next station",
        progress: 0.3,
        expected: 0.7,
      },
      {
        name: "a dwell goes to the next station",
        progress: 0.4,
        expected: 0.7,
      },
      {
        name: "the last flight arrives at the last station",
        progress: 0.6,
        expected: 0.7,
      },
    ])("$name ($progress → $expected)", ({ progress, expected }) => {
      expect(
        getSkipDestination(progress, THREE_STATION_RANGES, THREE_ARRIVALS),
      ).toBe(expected);
    });
  });

  describe("no next station", () => {
    it.each([
      { name: "the arrival at the last station", progress: 0.7 },
      { name: "the last dwell", progress: 0.85 },
      { name: "the end", progress: 1 },
      { name: "past the end", progress: 1.5 },
    ])("returns null at $name", ({ progress }) => {
      expect(
        getSkipDestination(progress, THREE_STATION_RANGES, THREE_ARRIVALS),
      ).toBeNull();
    });
  });

  describe("edge cases", () => {
    it("treats progress below 0 as the start", () => {
      expect(
        getSkipDestination(-0.5, THREE_STATION_RANGES, THREE_ARRIVALS),
      ).toBe(0.3);
    });

    it("arrives at a first station that starts mid-flight", () => {
      const ranges: StationRange[] = [
        { id: "a", flightStart: 0, flightEnd: 0.2, dwellEnd: 0.5 },
        { id: "b", flightStart: 0.5, flightEnd: 0.7, dwellEnd: 1 },
      ];
      expect(getSkipDestination(0.1, ranges, arrivalsOf(ranges))).toBe(0.2);
    });

    it("passes over a station with no dwell", () => {
      // b's arrival, 0.5, is already c's flight, so b can never be shown.
      const ranges: StationRange[] = [
        { id: "a", flightStart: 0, flightEnd: 0, dwellEnd: 0.25 },
        { id: "b", flightStart: 0.25, flightEnd: 0.5, dwellEnd: 0.5 },
        { id: "c", flightStart: 0.5, flightEnd: 0.75, dwellEnd: 1 },
      ];
      expect(getSkipDestination(0.1, ranges, arrivalsOf(ranges))).toBe(0.75);
    });
  });

  describe("properties", () => {
    it("always lands at the start of a dwell, ahead of the current progress", () => {
      for (const progress of SWEEP) {
        const destination = getSkipDestination(
          progress,
          THREE_STATION_RANGES,
          THREE_ARRIVALS,
        );
        if (destination === null) {
          continue;
        }
        const index = getStationIndex(destination, THREE_STATION_RANGES);
        expect(destination).toBeGreaterThan(progress);
        expect(destination).toBe(THREE_STATION_RANGES[index].flightEnd);
      }
    });

    it("steps through every production station in order", () => {
      const ranges = buildStationRanges(STATION_WEIGHTS);
      ranges.forEach((range, i) => {
        const dwellMiddle = (range.flightEnd + range.dwellEnd) / 2;
        const next = ranges[i + 1];
        expect(
          getSkipDestination(dwellMiddle, ranges, arrivalsOf(ranges)),
        ).toBe(next ? next.flightEnd : null);
      });
    });
  });
});

describe("getSkipDestination with landings inside the dwells", () => {
  // Landing a quarter into each dwell: a 0.05, b 0.35, c 0.775.
  const LANDINGS = [0.05, 0.35, 0.775];

  it.each([
    {
      name: "the start lands on the first station",
      progress: 0,
      expected: 0.05,
    },
    { name: "past a's landing goes to b", progress: 0.1, expected: 0.35 },
    {
      name: "mid-flight lands on the station flown to",
      progress: 0.25,
      expected: 0.35,
    },
    {
      name: "b's arrival, before its landing, settles b",
      progress: 0.3,
      expected: 0.35,
    },
    { name: "b's landing goes on to c", progress: 0.35, expected: 0.775 },
    { name: "c's arrival settles c", progress: 0.7, expected: 0.775 },
  ])("$name ($progress → $expected)", ({ progress, expected }) => {
    expect(getSkipDestination(progress, THREE_STATION_RANGES, LANDINGS)).toBe(
      expected,
    );
  });

  it("returns null past the last landing", () => {
    expect(getSkipDestination(0.8, THREE_STATION_RANGES, LANDINGS)).toBeNull();
  });

  it.each([[[0, 0.3]], [[0, 0.3, 0.7, 1]]])(
    "throws a RangeError for %s landings",
    (landings) => {
      expect(() =>
        getSkipDestination(0.5, THREE_STATION_RANGES, landings),
      ).toThrow(RangeError);
    },
  );
});

describe("getLandingProgress", () => {
  const RANGE: StationRange = {
    id: "b",
    flightStart: 0.25,
    flightEnd: 0.5,
    dwellEnd: 0.75,
  };

  it.each([
    { fraction: 0, expected: 0.5 },
    { fraction: 0.25, expected: 0.5625 },
    { fraction: 1, expected: 0.75 },
  ])(
    "lands $fraction of the dwell in at $expected",
    ({ fraction, expected }) => {
      expect(getLandingProgress(RANGE, fraction)).toBe(expected);
    },
  );

  it("lands on the arrival when there is no dwell", () => {
    const range: StationRange = {
      id: "b",
      flightStart: 0.25,
      flightEnd: 0.5,
      dwellEnd: 0.5,
    };
    expect(getLandingProgress(range, 0.5)).toBe(0.5);
  });
});

describe("countDestinationsBetween", () => {
  // Counts the dwells a jump crosses whole. THREE_STATION_RANGES dwells:
  // a [0, 0.2], b [0.3, 0.5], c [0.7, 1].
  describe("lookup", () => {
    it.each([
      { name: "a at rest to b", from: 0, to: 0.3, expected: 0 },
      { name: "a at rest to c, past b", from: 0, to: 0.7, expected: 1 },
      { name: "flying to b, then to c", from: 0.25, to: 0.7, expected: 1 },
      { name: "b at rest to c", from: 0.4, to: 0.7, expected: 0 },
      { name: "b back to a, only leaving b", from: 0.4, to: 0, expected: 0 },
      { name: "c back to a, past b", from: 0.85, to: 0, expected: 1 },
      { name: "b back to b", from: 0.3, to: 0.3, expected: 0 },
    ])("$name ($from → $to) passes $expected", ({ from, to, expected }) => {
      expect(countDestinationsBetween(from, to, THREE_STATION_RANGES)).toBe(
        expected,
      );
    });
  });

  describe("edge cases", () => {
    it("does not count either end", () => {
      // Both ends sit exactly on an arrival.
      expect(countDestinationsBetween(0.3, 0.7, THREE_STATION_RANGES)).toBe(0);
    });

    it("does not count a station with no dwell", () => {
      // b's arrival, 0.5, has nothing to show, so flying past it is fine.
      const ranges: StationRange[] = [
        { id: "a", flightStart: 0, flightEnd: 0, dwellEnd: 0.25 },
        { id: "b", flightStart: 0.25, flightEnd: 0.5, dwellEnd: 0.5 },
        { id: "c", flightStart: 0.5, flightEnd: 0.75, dwellEnd: 1 },
      ];
      expect(countDestinationsBetween(0, 0.75, ranges)).toBe(0);
    });

    it("clamps progress outside 0–1", () => {
      expect(countDestinationsBetween(-0.5, 0.7, THREE_STATION_RANGES)).toBe(1);
      expect(countDestinationsBetween(0.1, 1.5, THREE_STATION_RANGES)).toBe(1);
    });
  });

  describe("properties", () => {
    it("counts the same in both directions", () => {
      const samples = SWEEP.filter((_, i) => i % 50 === 0);
      for (const from of samples) {
        for (const to of samples) {
          expect(countDestinationsBetween(from, to, THREE_STATION_RANGES)).toBe(
            countDestinationsBetween(to, from, THREE_STATION_RANGES),
          );
        }
      }
    });

    it("passes every station in between across the production timeline", () => {
      const ranges = buildStationRanges(STATION_WEIGHTS);
      const first = ranges[0].flightEnd;
      const last = ranges[ranges.length - 1].flightEnd;
      expect(countDestinationsBetween(first, last, ranges)).toBe(
        ranges.length - 2,
      );
    });
  });
});

describe("getDwellingStationIndex", () => {
  // THREE_STATION_RANGES: a dwells [0, 0.2), b flies [0.2, 0.3) and dwells
  // [0.3, 0.5), c flies [0.5, 0.7) and dwells [0.7, 1].
  describe("lookup", () => {
    it.each([
      { name: "the start, with no flight before it", progress: 0, expected: 0 },
      { name: "the first dwell", progress: 0.1, expected: 0 },
      {
        name: "the end of a dwell, which starts the next flight",
        progress: 0.2,
        expected: null,
      },
      { name: "a flight", progress: 0.25, expected: null },
      { name: "just before an arrival", progress: 0.3 - 1e-9, expected: null },
      { name: "an arrival", progress: 0.3, expected: 1 },
      { name: "a dwell", progress: 0.4, expected: 1 },
      { name: "the last flight", progress: 0.6, expected: null },
      { name: "the last dwell", progress: 0.85, expected: 2 },
      { name: "the end", progress: 1, expected: 2 },
    ])("$name ($progress) is $expected", ({ progress, expected }) => {
      expect(getDwellingStationIndex(progress, THREE_STATION_RANGES)).toBe(
        expected,
      );
    });
  });

  describe("out of range", () => {
    it.each([
      { progress: -0.5, expected: 0 },
      { progress: 1.5, expected: 2 },
    ])("clamps $progress to $expected", ({ progress, expected }) => {
      expect(getDwellingStationIndex(progress, THREE_STATION_RANGES)).toBe(
        expected,
      );
    });
  });

  describe("zero dwells", () => {
    it("never returns a station with no dwell", () => {
      const ranges = buildStationRanges([
        { id: "a", flight: 0, dwell: 1 },
        { id: "b", flight: 1, dwell: 0 },
        { id: "c", flight: 1, dwell: 1 },
      ]);
      for (const progress of SWEEP) {
        expect(getDwellingStationIndex(progress, ranges)).not.toBe(1);
      }
    });

    it("returns null at the end when the last station has no dwell", () => {
      const ranges = buildStationRanges([
        { id: "a", flight: 0, dwell: 1 },
        { id: "b", flight: 1, dwell: 0 },
      ]);
      expect(getDwellingStationIndex(1, ranges)).toBeNull();
    });
  });

  describe("properties", () => {
    it("agrees with getStationIndex whenever it is not null", () => {
      for (const progress of SWEEP) {
        const dwelling = getDwellingStationIndex(
          progress,
          THREE_STATION_RANGES,
        );
        if (dwelling !== null) {
          expect(dwelling).toBe(
            getStationIndex(progress, THREE_STATION_RANGES),
          );
        }
      }
    });

    it("is null exactly during flights", () => {
      for (const progress of SWEEP) {
        const range =
          THREE_STATION_RANGES[getStationIndex(progress, THREE_STATION_RANGES)];
        const inFlight = progress < range.flightEnd;
        expect(
          getDwellingStationIndex(progress, THREE_STATION_RANGES) === null,
        ).toBe(inFlight);
      }
    });
  });
});

describe("getDwellProgress", () => {
  // THREE_STATION_RANGES: a dwells [0, 0.2), b flies [0.2, 0.3) and dwells
  // [0.3, 0.5), c flies [0.5, 0.7) and dwells [0.7, 1].
  const [a, b, c] = THREE_STATION_RANGES;

  describe("remapping", () => {
    it.each([
      { name: "an arrival", progress: 0.3, expected: 0 },
      { name: "a quarter through", progress: 0.35, expected: 0.25 },
      { name: "half-way", progress: 0.4, expected: 0.5 },
      { name: "just before the end", progress: 0.5 - 1e-9, expected: 1 },
    ])("$name ($progress) is $expected", ({ progress, expected }) => {
      expect(getDwellProgress(progress, b)).toBeCloseTo(expected, 6);
    });

    it("starts at 0 for a first station with no flight", () => {
      expect(getDwellProgress(0, a)).toBe(0);
      expect(getDwellProgress(0.1, a)).toBeCloseTo(0.5, 10);
    });

    it("reaches 1 at the end of the last station", () => {
      expect(getDwellProgress(0.85, c)).toBeCloseTo(0.5, 10);
      expect(getDwellProgress(1, c)).toBe(1);
    });
  });

  describe("outside the dwell", () => {
    it.each([
      { name: "the flight in", progress: 0.25 },
      { name: "just before the arrival", progress: 0.3 - 1e-9 },
      { name: "the end, which belongs to the next station", progress: 0.5 },
      { name: "an earlier station", progress: 0.1 },
      { name: "a later station", progress: 0.8 },
    ])("is null in $name ($progress)", ({ progress }) => {
      expect(getDwellProgress(progress, b)).toBeNull();
    });
  });

  describe("out of range", () => {
    it("clamps progress below 0 to the start", () => {
      expect(getDwellProgress(-0.5, a)).toBe(0);
    });

    it("clamps progress above 1 to the end", () => {
      expect(getDwellProgress(1.5, c)).toBe(1);
    });
  });

  describe("zero lengths", () => {
    it("is null throughout a station with no dwell, without NaN", () => {
      const noDwell: StationRange = {
        id: "b",
        flightStart: 0.2,
        flightEnd: 0.5,
        dwellEnd: 0.5,
      };
      for (const progress of [0.2, 0.4, 0.5]) {
        expect(getDwellProgress(progress, noDwell)).toBeNull();
      }
    });

    it("is null at the end when the last station has no dwell", () => {
      const lastNoDwell: StationRange = {
        id: "c",
        flightStart: 0.5,
        flightEnd: 1,
        dwellEnd: 1,
      };
      expect(getDwellProgress(1, lastNoDwell)).toBeNull();
    });

    it("starts at 0 on arrival when there is no flight", () => {
      const noFlight: StationRange = {
        id: "b",
        flightStart: 0.2,
        flightEnd: 0.2,
        dwellEnd: 0.5,
      };
      expect(getDwellProgress(0.2, noFlight)).toBe(0);
    });
  });

  describe("properties", () => {
    const WITH_ZERO_LENGTHS = buildStationRanges([
      { id: "a", flight: 0, dwell: 2 },
      { id: "b", flight: 1, dwell: 0 },
      { id: "c", flight: 0, dwell: 3 },
      { id: "d", flight: 2, dwell: 2 },
    ]);

    it.each([
      { name: "round ranges", ranges: THREE_STATION_RANGES },
      { name: "zero-length flights and dwells", ranges: WITH_ZERO_LENGTHS },
    ])("agrees with getDwellingStationIndex ($name)", ({ ranges }) => {
      for (const progress of SWEEP) {
        const dwelling = getDwellingStationIndex(progress, ranges);

        ranges.forEach((range, i) => {
          const dwellProgress = getDwellProgress(progress, range);
          expect(dwellProgress !== null).toBe(dwelling === i);
        });
      }
    });

    it("stays within 0–1 and only grows through a dwell", () => {
      let previous = -1;

      for (const progress of SWEEP) {
        const dwellProgress = getDwellProgress(progress, c);
        if (dwellProgress === null) {
          continue;
        }

        expect(dwellProgress).toBeGreaterThanOrEqual(0);
        expect(dwellProgress).toBeLessThanOrEqual(1);
        expect(dwellProgress).toBeGreaterThanOrEqual(previous);
        previous = dwellProgress;
      }
    });
  });
});

describe("getFlightProgress", () => {
  // THREE_STATION_RANGES: a dwells [0, 0.2), b flies [0.2, 0.3) and dwells
  // [0.3, 0.5), c flies [0.5, 0.7) and dwells [0.7, 1].
  const [a, b, c] = THREE_STATION_RANGES;

  describe("remapping", () => {
    it.each([
      { name: "a departure", progress: 0.2, expected: 0 },
      { name: "a quarter through", progress: 0.225, expected: 0.25 },
      { name: "half-way", progress: 0.25, expected: 0.5 },
      { name: "just before the arrival", progress: 0.3 - 1e-9, expected: 1 },
    ])("$name ($progress) is $expected", ({ progress, expected }) => {
      expect(getFlightProgress(progress, b)).toBeCloseTo(expected, 6);
    });

    it("remaps the last station's flight", () => {
      expect(getFlightProgress(0.6, c)).toBeCloseTo(0.5, 10);
    });
  });

  describe("outside the flight", () => {
    it.each([
      { name: "the arrival, which begins the dwell", progress: 0.3 },
      { name: "the dwell", progress: 0.4 },
      { name: "an earlier station", progress: 0.1 },
      { name: "a later station", progress: 0.6 },
    ])("is null in $name ($progress)", ({ progress }) => {
      expect(getFlightProgress(progress, b)).toBeNull();
    });
  });

  describe("out of range", () => {
    it("clamps progress above 1 to the end, which is the last dwell", () => {
      expect(getFlightProgress(1.5, c)).toBeNull();
    });

    it("clamps progress below 0 to the start", () => {
      const flyingIn: StationRange = {
        id: "a",
        flightStart: 0,
        flightEnd: 0.2,
        dwellEnd: 0.5,
      };
      expect(getFlightProgress(-0.5, flyingIn)).toBe(0);
    });
  });

  describe("zero lengths", () => {
    it("is null throughout a first station with no flight, without NaN", () => {
      for (const progress of [0, 0.1, 0.2]) {
        expect(getFlightProgress(progress, a)).toBeNull();
      }
    });

    it("is null at the arrival of a station with no flight", () => {
      const noFlight: StationRange = {
        id: "b",
        flightStart: 0.2,
        flightEnd: 0.2,
        dwellEnd: 0.5,
      };
      expect(getFlightProgress(0.2, noFlight)).toBeNull();
    });

    it("reaches 1 at the end when the last station has no dwell", () => {
      const lastNoDwell: StationRange = {
        id: "c",
        flightStart: 0.5,
        flightEnd: 1,
        dwellEnd: 1,
      };
      expect(getFlightProgress(0.75, lastNoDwell)).toBeCloseTo(0.5, 10);
      expect(getFlightProgress(1, lastNoDwell)).toBe(1);
    });
  });

  describe("properties", () => {
    const WITH_ZERO_LENGTHS = buildStationRanges([
      { id: "a", flight: 0, dwell: 2 },
      { id: "b", flight: 1, dwell: 0 },
      { id: "c", flight: 0, dwell: 3 },
      { id: "d", flight: 2, dwell: 2 },
    ]);
    const LAST_NO_DWELL = buildStationRanges([
      { id: "a", flight: 0, dwell: 2 },
      { id: "b", flight: 2, dwell: 0 },
    ]);

    it.each([
      { name: "round ranges", ranges: THREE_STATION_RANGES },
      { name: "zero-length flights and dwells", ranges: WITH_ZERO_LENGTHS },
      { name: "a last station with no dwell", ranges: LAST_NO_DWELL },
    ])(
      "within the current station, exactly one of flight and dwell progress is set ($name)",
      ({ ranges }) => {
        for (const progress of SWEEP) {
          const range = ranges[getStationIndex(progress, ranges)];
          const flight = getFlightProgress(progress, range);
          const dwell = getDwellProgress(progress, range);
          expect((flight === null) !== (dwell === null)).toBe(true);
        }
      },
    );

    it("stays within 0–1 and only grows through a flight", () => {
      let previous = -1;

      for (const progress of SWEEP) {
        const flightProgress = getFlightProgress(progress, c);
        if (flightProgress === null) {
          continue;
        }

        expect(flightProgress).toBeGreaterThanOrEqual(0);
        expect(flightProgress).toBeLessThanOrEqual(1);
        expect(flightProgress).toBeGreaterThanOrEqual(previous);
        previous = flightProgress;
      }
    });
  });
});

describe("getNavFill", () => {
  // Uneven gaps, so a wrong span would move the fill to the wrong place.
  const LANDINGS = [0.1, 0.3, 0.8];

  it("is 0 before the first landing", () => {
    expect(getNavFill(0, LANDINGS)).toBe(0);
    expect(getNavFill(0.05, LANDINGS)).toBe(0);
  });

  it("reaches each dot at that station's landing", () => {
    expect(getNavFill(0.1, LANDINGS)).toBe(0);
    expect(getNavFill(0.3, LANDINGS)).toBeCloseTo(0.5);
    expect(getNavFill(0.8, LANDINGS)).toBe(1);
  });

  it("moves linearly between two landings", () => {
    expect(getNavFill(0.2, LANDINGS)).toBeCloseTo(0.25);
    expect(getNavFill(0.55, LANDINGS)).toBeCloseTo(0.75);
  });

  it("stays at 1 after the last landing", () => {
    expect(getNavFill(0.9, LANDINGS)).toBe(1);
    expect(getNavFill(1, LANDINGS)).toBe(1);
  });

  it("handles a single station", () => {
    expect(getNavFill(0.2, [0.5])).toBe(0);
    expect(getNavFill(0.5, [0.5])).toBe(1);
  });

  it("throws a RangeError when there are no landings", () => {
    expect(() => getNavFill(0.5, [])).toThrow(RangeError);
  });

  it("never returns NaN for the real timeline", () => {
    for (let i = 0; i <= 100; i++) {
      const fill = getNavFill(i / 100, STATION_LANDINGS);
      expect(fill).toBeGreaterThanOrEqual(0);
      expect(fill).toBeLessThanOrEqual(1);
    }
  });
});
