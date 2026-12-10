import { describe, expect, it } from "vitest";
import {
  getPlaceCoordinates,
  getVisitPlace,
  isStationId,
  ROUTE,
  type Visit,
  WAYPOINTS,
  type WaypointId,
} from "./route";
import { STOPS } from "./stops";
import { STATION_WEIGHTS } from "./timeline";

const STATION_IDS = STATION_WEIGHTS.map(({ id }) => id);
const WAYPOINT_IDS = Object.keys(WAYPOINTS) as WaypointId[];

describe("isStationId", () => {
  it.each(STATION_IDS)("is true for the station %s", (id) => {
    expect(isStationId(id)).toBe(true);
  });

  it("is false for a waypoint", () => {
    expect(isStationId("cairo")).toBe(false);
  });
});

describe("getVisitPlace", () => {
  it("reads the station of a station visit", () => {
    expect(getVisitPlace({ station: "mecca" })).toBe("mecca");
  });

  it("reads the place of a passing visit", () => {
    expect(getVisitPlace({ place: "cairo" })).toBe("cairo");
  });

  it("reads a station's town passed again as a place", () => {
    expect(getVisitPlace({ place: "mecca" })).toBe("mecca");
  });
});

describe("getPlaceCoordinates", () => {
  it.each(STATION_IDS)("takes %s from STOPS", (id) => {
    expect(getPlaceCoordinates(id)).toEqual(STOPS[id].coordinates);
  });

  it("takes a waypoint from WAYPOINTS", () => {
    expect(getPlaceCoordinates("cairo")).toEqual(WAYPOINTS.cairo);
  });
});

describe("Visit", () => {
  it("cannot mark a waypoint as a station", () => {
    // @ts-expect-error: Cairo is not a station.
    const visit: Visit = { station: "cairo" };
    expect(visit).toBeDefined();
  });
});

describe("WAYPOINTS", () => {
  it("shares no id with a station", () => {
    const stations = new Set<string>(STATION_IDS);
    expect(WAYPOINT_IDS.filter((id) => stations.has(id))).toEqual([]);
  });

  it.each(WAYPOINT_IDS)("places %s on the globe", (id) => {
    const { lat, lon } = WAYPOINTS[id];
    expect(Number.isFinite(lat) && Math.abs(lat) <= 90).toBe(true);
    expect(Number.isFinite(lon) && Math.abs(lon) <= 180).toBe(true);
  });
});

describe("ROUTE", () => {
  it("visits every station once, in timeline order", () => {
    const stations = ROUTE.flatMap((visit) =>
      "station" in visit ? [visit.station] : [],
    );
    expect(stations).toEqual(STATION_IDS);
  });

  it("starts at the first station and ends at the last", () => {
    expect(ROUTE.at(0)).toEqual({ station: STATION_IDS.at(0) });
    expect(ROUTE.at(-1)).toEqual({ station: STATION_IDS.at(-1) });
  });

  it("never stays in the same place between two steps", () => {
    const places = ROUTE.map(getVisitPlace);
    const repeats = places.filter(
      (place, i) => i > 0 && place === places[i - 1],
    );
    expect(repeats).toEqual([]);
  });

  it("passes through every waypoint", () => {
    const visited = new Set(ROUTE.map(getVisitPlace));
    expect(WAYPOINT_IDS.filter((id) => !visited.has(id))).toEqual([]);
  });

  it("knows where every step is", () => {
    const unplaced = ROUTE.map(getVisitPlace).filter(
      (id) => getPlaceCoordinates(id) === undefined,
    );
    expect(unplaced).toEqual([]);
  });
});
