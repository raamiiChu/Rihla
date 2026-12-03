import { Euler, PerspectiveCamera, Quaternion, Vector3 } from "three";
import { describe, expect, it } from "vitest";
import {
  getViewHeight,
  placeInView,
  type RelativePlacement,
} from "./placement";
import type { CameraState } from "./rail";

const FOV = 50;

const PLACEMENT: RelativePlacement = {
  distance: 10,
  heightFraction: 0.5,
  offsetFraction: 0.1,
};

const atOrigin = (): CameraState => ({
  position: new Vector3(),
  quaternion: new Quaternion(),
});

// Turned, pitched and rolled, so the camera's up is nowhere near the world's.
const tilted = (): CameraState => ({
  position: new Vector3(3, -2, 7),
  quaternion: new Quaternion().setFromEuler(new Euler(0.4, -1.1, 0.7)),
});

const forwardOf = ({ quaternion }: CameraState) =>
  new Vector3(0, 0, -1).applyQuaternion(quaternion);

const upOf = ({ quaternion }: CameraState) =>
  new Vector3(0, 1, 0).applyQuaternion(quaternion);

const expectVectorCloseTo = (actual: Vector3, expected: Vector3) => {
  expect(actual.x).toBeCloseTo(expected.x, 6);
  expect(actual.y).toBeCloseTo(expected.y, 6);
  expect(actual.z).toBeCloseTo(expected.z, 6);
};

describe("getViewHeight", () => {
  it("is twice the distance at a 90-degree field of view", () => {
    expect(getViewHeight(5, 90)).toBeCloseTo(10, 10);
  });

  it("grows in step with the distance", () => {
    expect(getViewHeight(20, FOV)).toBeCloseTo(2 * getViewHeight(10, FOV), 10);
  });
});

describe("placeInView", () => {
  describe("position", () => {
    it("sits straight ahead of a camera at the origin, then lifted", () => {
      const { position } = placeInView(atOrigin(), PLACEMENT, FOV);
      const lift = 0.1 * getViewHeight(10, FOV);

      expectVectorCloseTo(position, new Vector3(0, lift, -10));
    });

    it("sits `distance` ahead along a tilted camera's forward", () => {
      const camera = tilted();
      const { position } = placeInView(camera, PLACEMENT, FOV);
      const offset = position.clone().sub(camera.position);

      expect(offset.dot(forwardOf(camera))).toBeCloseTo(10, 6);
    });

    it("shifts along the camera's up, not the world's", () => {
      const camera = tilted();
      const { position } = placeInView(camera, PLACEMENT, FOV);
      const offset = position.clone().sub(camera.position);
      const lift = 0.1 * getViewHeight(10, FOV);

      expectVectorCloseTo(
        offset,
        forwardOf(camera)
          .multiplyScalar(10)
          .addScaledVector(upOf(camera), lift),
      );
    });

    it("lowers it with a negative offset", () => {
      const { position } = placeInView(
        atOrigin(),
        { ...PLACEMENT, offsetFraction: -0.2 },
        FOV,
      );

      expect(position.y).toBeLessThan(0);
    });
  });

  describe("orientation", () => {
    it("takes the camera's rotation", () => {
      const camera = tilted();
      const { quaternion } = placeInView(camera, PLACEMENT, FOV);

      expect(quaternion.angleTo(camera.quaternion)).toBeCloseTo(0, 6);
    });

    it("returns copies, leaving the camera untouched", () => {
      const camera = tilted();
      const before = camera.position.clone();
      const placement = placeInView(camera, PLACEMENT, FOV);

      placement.position.set(0, 0, 0);
      placement.quaternion.identity();

      expect(placement.quaternion).not.toBe(camera.quaternion);
      expectVectorCloseTo(camera.position, before);
      expect(camera.quaternion.angleTo(new Quaternion())).toBeGreaterThan(0);
    });
  });

  describe("scale", () => {
    it("is half the height fraction of the view's height", () => {
      const { scale } = placeInView(atOrigin(), PLACEMENT, FOV);

      expect(scale).toBeCloseTo((0.5 * getViewHeight(10, FOV)) / 2, 10);
    });

    it("doubles with the distance, so the size on screen stays put", () => {
      const near = placeInView(atOrigin(), PLACEMENT, FOV);
      const far = placeInView(atOrigin(), { ...PLACEMENT, distance: 20 }, FOV);

      expect(far.scale).toBeCloseTo(2 * near.scale, 10);
    });
  });

  describe("on screen", () => {
    // Projects through a real three camera, so this checks what is seen
    // rather than the formula. NDC runs −1 to 1 up the screen, so a fraction
    // f of the view's height is 2f in NDC.
    const project = (camera: CameraState, point: Vector3, aspect: number) => {
      const view = new PerspectiveCamera(FOV, aspect, 0.1, 1000);
      view.position.copy(camera.position);
      view.quaternion.copy(camera.quaternion);
      view.updateMatrixWorld();

      return point.clone().project(view);
    };

    it.each([
      { name: "at the origin", camera: atOrigin(), aspect: 1 },
      { name: "tilted", camera: tilted(), aspect: 1 },
      { name: "tilted, on a wide screen", camera: tilted(), aspect: 16 / 9 },
      { name: "tilted, on a tall screen", camera: tilted(), aspect: 9 / 19.5 },
    ])(
      "puts the centre and the top where the fractions say ($name)",
      ({ camera, aspect }) => {
        const { position, quaternion, scale } = placeInView(
          camera,
          PLACEMENT,
          FOV,
        );
        const top = new Vector3(0, 1, 0)
          .applyQuaternion(quaternion)
          .multiplyScalar(scale)
          .add(position);

        const centre = project(camera, position, aspect);
        const projectedTop = project(camera, top, aspect);

        expect(centre.x).toBeCloseTo(0, 6);
        expect(centre.y).toBeCloseTo(2 * 0.1, 6);
        // Half the shape's height above the centre: 0.5 / 2 of the view.
        expect(projectedTop.y - centre.y).toBeCloseTo(0.5, 6);
      },
    );
  });

  describe("input", () => {
    it.each([
      { name: "a distance of 0", placement: { ...PLACEMENT, distance: 0 } },
      {
        name: "a negative distance",
        placement: { ...PLACEMENT, distance: -1 },
      },
      {
        name: "a height fraction of 0",
        placement: { ...PLACEMENT, heightFraction: 0 },
      },
      {
        name: "a non-finite offset",
        placement: { ...PLACEMENT, offsetFraction: Number.NaN },
      },
    ])("throws on $name", ({ placement }) => {
      expect(() => placeInView(atOrigin(), placement, FOV)).toThrow(RangeError);
    });

    it.each([0, 180, -10])("throws on a field of view of %f", (fov) => {
      expect(() => placeInView(atOrigin(), PLACEMENT, fov)).toThrow(RangeError);
    });
  });
});
