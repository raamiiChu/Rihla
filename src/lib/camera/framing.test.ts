import { PerspectiveCamera, Vector3 } from "three";
import { describe, expect, it } from "vitest";
import {
  type Framing,
  getFraming,
  getViewOffset,
  lerpFraming,
  type ShapeFraming,
} from "./framing";
import { getViewHeight } from "./placement";

// Fractions exact in binary, so results compare with toBe.
const FRAMING: ShapeFraming = {
  landscape: {
    center: { x: 0.75, y: 0.375 },
    scale: { ofWidth: 0.25, ofHeight: 0.5 },
  },
  portrait: { center: { x: 0.5, y: 0.25 }, scale: { ofWidth: 0.5 } },
};

// At zoom 1 a normalised unit takes a quarter of the height.
const HEIGHT_FRACTION = 0.5;

describe("getFraming", () => {
  it("uses the landscape target on a wide canvas", () => {
    // Scale min(0.25 × 1600, 0.5 × 800) = 400; at zoom 1, 0.25 × 800 = 200.
    expect(
      getFraming({ width: 1600, height: 800 }, "ltr", FRAMING, HEIGHT_FRACTION),
    ).toEqual({ centerX: 0.75, centerY: 0.375, zoom: 2 });
  });

  it("takes the smaller of the width and height scales", () => {
    // min(0.25 × 1024, 0.5 × 1000) = 256; at zoom 1, 250.
    expect(
      getFraming({ width: 1024, height: 1000 }, "ltr", FRAMING, HEIGHT_FRACTION)
        .zoom,
    ).toBe(256 / 250);
  });

  it("uses the portrait target on a tall canvas", () => {
    // Scale 0.5 × 400 = 200; at zoom 1, 0.25 × 1600 = 400.
    expect(
      getFraming({ width: 400, height: 1600 }, "ltr", FRAMING, HEIGHT_FRACTION),
    ).toEqual({ centerX: 0.5, centerY: 0.25, zoom: 0.5 });
  });

  it("counts a square canvas as landscape", () => {
    expect(
      getFraming({ width: 800, height: 800 }, "ltr", FRAMING, HEIGHT_FRACTION)
        .centerX,
    ).toBe(0.75);
  });

  it("mirrors the centre for right-to-left, keeping the rest", () => {
    expect(
      getFraming({ width: 1600, height: 800 }, "rtl", FRAMING, HEIGHT_FRACTION),
    ).toEqual({ centerX: 0.25, centerY: 0.375, zoom: 2 });
  });

  it("scales the zoom with the shape's share of the view", () => {
    expect(
      getFraming({ width: 1600, height: 800 }, "ltr", FRAMING, 0.25).zoom,
    ).toBe(4);
  });

  it("throws RangeError for a size that is not positive", () => {
    for (const size of [
      { width: 0, height: 800 },
      { width: 800, height: -1 },
      { width: Number.NaN, height: 800 },
    ]) {
      expect(() => getFraming(size, "ltr", FRAMING, HEIGHT_FRACTION)).toThrow(
        RangeError,
      );
    }
  });

  it("throws RangeError when heightFraction is not positive", () => {
    expect(() =>
      getFraming({ width: 1600, height: 800 }, "ltr", FRAMING, 0),
    ).toThrow(RangeError);
  });

  it("throws RangeError when the scale gives neither fraction", () => {
    const framing: ShapeFraming = {
      ...FRAMING,
      landscape: { center: { x: 0.5, y: 0.5 }, scale: {} },
    };
    expect(() =>
      getFraming({ width: 1600, height: 800 }, "ltr", framing, HEIGHT_FRACTION),
    ).toThrow(RangeError);
  });
});

describe("getViewOffset", () => {
  it("is zero for a centred framing", () => {
    expect(
      getViewOffset(
        { width: 1600, height: 800 },
        { centerX: 0.5, centerY: 0.5, zoom: 1 },
      ),
    ).toEqual({ x: 0, y: 0 });
  });

  it("slides the view the other way from the centre", () => {
    expect(
      getViewOffset(
        { width: 1600, height: 800 },
        { centerX: 0.75, centerY: 0.375, zoom: 1 },
      ),
    ).toEqual({ x: -400, y: 100 });
  });

  it("puts a point on the camera's axis at the framing's centre", () => {
    const size = { width: 1600, height: 800 };
    const framing = getFraming(size, "ltr", FRAMING, HEIGHT_FRACTION);
    const { x, y } = getViewOffset(size, framing);

    const camera = new PerspectiveCamera(50, size.width / size.height);
    camera.zoom = framing.zoom;
    camera.setViewOffset(
      size.width,
      size.height,
      x,
      y,
      size.width,
      size.height,
    );

    // Normalised device coordinates: −1 to 1, +Y up.
    const ndc = new Vector3(0, 0, -10).project(camera);
    expect((ndc.x + 1) / 2).toBeCloseTo(framing.centerX, 10);
    expect((1 - ndc.y) / 2).toBeCloseTo(framing.centerY, 10);
  });

  it("draws one normalised unit at the target scale in pixels", () => {
    const size = { width: 1600, height: 800 };
    const framing = getFraming(size, "ltr", FRAMING, HEIGHT_FRACTION);
    const { x, y } = getViewOffset(size, framing);

    const camera = new PerspectiveCamera(50, size.width / size.height);
    camera.zoom = framing.zoom;
    camera.setViewOffset(
      size.width,
      size.height,
      x,
      y,
      size.width,
      size.height,
    );

    // As placeInView sizes a normalised shape at this distance.
    const unit = (HEIGHT_FRACTION / 2) * getViewHeight(10, 50);
    const centre = new Vector3(0, 0, -10).project(camera);
    const above = new Vector3(0, unit, -10).project(camera);
    // min(0.25 × 1600, 0.5 × 800) = 400 pixels.
    expect(((above.y - centre.y) * size.height) / 2).toBeCloseTo(400, 6);
  });
});

describe("lerpFraming", () => {
  const a: Framing = { centerX: 0.25, centerY: 0.5, zoom: 1 };
  const b: Framing = { centerX: 0.75, centerY: 0.25, zoom: 3 };
  const out: Framing = { centerX: 0, centerY: 0, zoom: 0 };

  it("returns a at 0 and b at 1", () => {
    expect(lerpFraming(a, b, 0, out)).toEqual(a);
    expect(lerpFraming(a, b, 1, out)).toEqual(b);
  });

  it("blends each field halfway at 0.5, into out", () => {
    const result = lerpFraming(a, b, 0.5, out);
    expect(result).toBe(out);
    expect(result).toEqual({ centerX: 0.5, centerY: 0.375, zoom: 2 });
  });

  it("clamps t outside 0 to 1", () => {
    expect(lerpFraming(a, b, -1, out)).toEqual(a);
    expect(lerpFraming(a, b, 2, out)).toEqual(b);
  });
});
