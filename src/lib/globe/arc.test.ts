import { Vector3 } from "three";
import { describe, expect, it } from "vitest";
import { greatCircleArc } from "./arc";
import { latLonToVector3 } from "./latLon";

// The result is a Float32Array, so values carry about 7 significant digits.
const DIGITS = 5;

const pointAt = (points: Float32Array, index: number) =>
  new Vector3().fromArray(points, index * 3);

const expectVector = (actual: Vector3, expected: Vector3) => {
  expect(actual.x).toBeCloseTo(expected.x, DIGITS);
  expect(actual.y).toBeCloseTo(expected.y, DIGITS);
  expect(actual.z).toBeCloseTo(expected.z, DIGITS);
};

const TANGIER = latLonToVector3(35.76, -5.83);
const MECCA = latLonToVector3(21.42, 39.83);
const QUANZHOU = latLonToVector3(24.87, 118.68);

const X = new Vector3(1, 0, 0);
const Y = new Vector3(0, 1, 0);
const Z = new Vector3(0, 0, 1);

describe("greatCircleArc", () => {
  it("returns segments + 1 points", () => {
    expect(greatCircleArc(TANGIER, MECCA, 64, 0.2)).toHaveLength(65 * 3);
    expect(greatCircleArc(TANGIER, MECCA, 1, 0.2)).toHaveLength(2 * 3);
  });

  it("starts at from and ends at to, on the surface", () => {
    const segments = 32;
    const arc = greatCircleArc(TANGIER, QUANZHOU, segments, 0.3);
    expectVector(pointAt(arc, 0), TANGIER);
    expectVector(pointAt(arc, segments), QUANZHOU);
  });

  it("stays on the sphere and steps equal angles when not lifted", () => {
    const segments = 8;
    const arc = greatCircleArc(Z, X, segments, 0);
    const step = Math.PI / 2 / segments;
    for (let i = 0; i <= segments; i++) {
      expect(pointAt(arc, i).length()).toBeCloseTo(1, DIGITS);
    }
    for (let i = 0; i < segments; i++) {
      expect(pointAt(arc, i).angleTo(pointAt(arc, i + 1))).toBeCloseTo(
        step,
        DIGITS,
      );
    }
  });

  it("keeps every point on the plane through both ends and the centre", () => {
    const normal = new Vector3().crossVectors(TANGIER, QUANZHOU).normalize();
    const arc = greatCircleArc(TANGIER, QUANZHOU, 16, 0.3);
    for (let i = 0; i <= 16; i++) {
      expect(pointAt(arc, i).dot(normal)).toBeCloseTo(0, DIGITS);
    }
  });

  it("takes the short way round, through the bisector", () => {
    // From +z to +x the midpoint faces (1, 0, 1) / √2, not the far side.
    const arc = greatCircleArc(Z, X, 2, 0);
    expectVector(pointAt(arc, 1), new Vector3(1, 0, 1).normalize());
  });

  it("raises each point by 1 + h·sin(πt), with h = liftPerRadian · θ", () => {
    const segments = 4;
    const lift = 0.25;
    const theta = Math.PI / 2;
    const arc = greatCircleArc(Z, Y, segments, lift);
    for (let i = 0; i <= segments; i++) {
      const t = i / segments;
      const radius = 1 + lift * theta * Math.sin(Math.PI * t);
      expect(pointAt(arc, i).length()).toBeCloseTo(radius, DIGITS);
    }
  });

  it("raises a longer arc higher", () => {
    const short = greatCircleArc(TANGIER, MECCA, 2, 0.2);
    const long = greatCircleArc(TANGIER, QUANZHOU, 2, 0.2);
    expect(pointAt(long, 1).length()).toBeGreaterThan(
      pointAt(short, 1).length(),
    );
  });

  it("repeats from when both ends are the same point", () => {
    const arc = greatCircleArc(MECCA, MECCA.clone(), 8, 0.2);
    expect(arc.every(Number.isFinite)).toBe(true);
    for (let i = 0; i <= 8; i++) {
      expectVector(pointAt(arc, i), MECCA);
    }
  });

  it("throws a RangeError for antipodal points", () => {
    expect(() => greatCircleArc(Z, new Vector3(0, 0, -1), 8, 0.2)).toThrow(
      RangeError,
    );
    expect(() =>
      greatCircleArc(latLonToVector3(0, 0), latLonToVector3(0, 180), 8, 0.2),
    ).toThrow(RangeError);
  });

  it("still joins points that are nearly, but not quite, antipodal", () => {
    const arc = greatCircleArc(Z, latLonToVector3(0, 179), 8, 0);
    expect(arc.every(Number.isFinite)).toBe(true);
    expectVector(pointAt(arc, 8), latLonToVector3(0, 179));
  });

  it("leaves its inputs unchanged", () => {
    const from = TANGIER.clone();
    const to = QUANZHOU.clone();
    greatCircleArc(from, to, 8, 0.3);
    expect(from.equals(TANGIER)).toBe(true);
    expect(to.equals(QUANZHOU)).toBe(true);
  });
});
