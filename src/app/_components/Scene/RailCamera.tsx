import { PerspectiveCamera } from "@react-three/drei";
import { useFrame, useThree } from "@react-three/fiber";
import { useLayoutEffect, useMemo, useRef } from "react";
import type * as THREE from "three";
import {
  GLOBE_ARRIVAL_FRAMING,
  GLOBE_DIVE_FRAMING,
  GLOBE_FACING,
  GLOBE_FRAMING,
  GLOBE_PLACEMENT,
} from "@/data/globe";
import { CAMERA_FOV, RAIL_LUT, STATION_RAIL_POSITIONS } from "@/data/rail";
import {
  SHAPE_FRAMING,
  SHAPE_FRAMING_OVERRIDES,
  SHAPE_PLACEMENT,
  STATION_RANGES,
  STATION_WEIGHTS,
  type StationId,
} from "@/data/timeline";
import { useDocumentDirection } from "@/hooks/useDocumentDirection";
import { useLineTransition } from "@/hooks/useLineTransition";
import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion";
import {
  type CanvasSize,
  type Framing,
  getFraming,
  getViewOffset,
  lerpFraming,
  type ShapeFraming,
  type TextDirection,
} from "@/lib/camera/framing";
import { getRailProgress } from "@/lib/camera/pacing";
import { createCameraState, getCameraState } from "@/lib/camera/rail";
import { createReducedRail, getReducedRail } from "@/lib/camera/reduced";
import {
  createGlobeCamera,
  createLineTransition,
  type GlobeCamera,
  getGlobeCamera,
} from "@/lib/timeline/line";
import { useScrollStore } from "@/stores/scroll";

const cameraState = createCameraState();
const _reducedRail = createReducedRail();
const _transition = createLineTransition();
const _framing: Framing = { centerX: 0, centerY: 0, zoom: 1 };
const _ltrFraming: Framing = { centerX: 0, centerY: 0, zoom: 1 };
const _rtlFraming: Framing = { centerX: 0, centerY: 0, zoom: 1 };
/** Marks the shapes' framing alone as applied, off the globe stations. */
const SHAPES_ONLY = -1;
const _camera = createGlobeCamera();
const _globeFraming: Framing = { centerX: 0, centerY: 0, zoom: 1 };
/** How fast the scene slides across when the page's direction flips, per second. */
const MIRROR_RATE = 4;

type GlobeId = keyof typeof GLOBE_FACING;

/** Whether `id` is a station whose dwell shows the globe. */
const hasGlobe = (id: string): id is GlobeId => id in GLOBE_FACING;

/** Every framing the camera blends between, for one canvas and direction. */
const buildFramings = (size: CanvasSize, direction: TextDirection) => {
  const globe = (id: GlobeId) =>
    getFraming(
      size,
      direction,
      GLOBE_FRAMING[id],
      GLOBE_PLACEMENT.heightFraction,
    );

  // Where the camera goes down to on leaving a globe, and comes back from
  // on returning to it; a globe with neither keeps its own framing.
  const other = (
    id: GlobeId,
    overrides: Partial<Record<GlobeId, ShapeFraming>>,
  ) =>
    getFraming(
      size,
      direction,
      overrides[id] ?? GLOBE_FRAMING[id],
      GLOBE_PLACEMENT.heightFraction,
    );

  // Each station's shape framing: its own where it has one.
  const shapes = Object.fromEntries(
    STATION_WEIGHTS.map(({ id }) => [
      id,
      getFraming(
        size,
        direction,
        SHAPE_FRAMING_OVERRIDES[id] ?? SHAPE_FRAMING,
        SHAPE_PLACEMENT.heightFraction,
      ),
    ]),
  ) as Record<StationId, Framing>;

  return {
    shapes,
    dives: {
      tangier: other("tangier", GLOBE_DIVE_FRAMING),
      fez: other("fez", GLOBE_DIVE_FRAMING),
    },
    arrivals: {
      tangier: other("tangier", GLOBE_ARRIVAL_FRAMING),
      fez: other("fez", GLOBE_ARRIVAL_FRAMING),
    },
    globes: { tangier: globe("tangier"), fez: globe("fez") },
  };
};

type Framings = ReturnType<typeof buildFramings>;

/**
 * Around a globe the camera comes back from `arrival`, holds the globe's
 * framing, goes down to `dive` and eases back to the shapes' framing.
 * Elsewhere it is the station's shape framing. Writes into `out`.
 */
const composeFraming = (
  framings: Framings,
  id: StationId,
  globeCamera: GlobeCamera | null,
  out: Framing,
): Framing => {
  if (globeCamera && hasGlobe(id)) {
    lerpFraming(
      framings.globes[id],
      framings.dives[id],
      globeCamera.dive,
      _globeFraming,
    );
    lerpFraming(
      _globeFraming,
      framings.arrivals[id],
      globeCamera.arrival,
      _globeFraming,
    );
    return lerpFraming(
      _globeFraming,
      framings.shapes[id],
      globeCamera.shape,
      out,
    );
  }

  return Object.assign(out, framings.shapes[id]);
};

const RailCamera = () => {
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const size = useThree((state) => state.size);

  // Read by useFrame, so a change of the setting re-renders nothing in it.
  const reducedMotion = useRef(false);
  reducedMotion.current = usePrefersReducedMotion();

  // From <html dir>, not the locale: a new language must not rebuild the scene.
  const direction = useRef<TextDirection>("ltr");
  direction.current = useDocumentDirection();

  // Both directions up front, so a flip only blends between them.
  const framings = useMemo(() => {
    if (size.width === 0 || size.height === 0) {
      return null;
    }

    return {
      ltr: buildFramings(size, "ltr"),
      rtl: buildFramings(size, "rtl"),
    };
  }, [size]);

  // 0 frames the scene for left to right, 1 for right to left. `null` until
  // the first frame, which starts at the page's direction without sliding.
  const mirror = useRef<number | null>(null);
  const appliedMirror = useRef(Number.NaN);

  // The weight and station last applied, so a still camera does not rebuild
  // the projection. The station matters too: a jump can go from one globe at
  // full weight straight to the other.
  const appliedCamera = useRef(createGlobeCamera());
  const appliedIndex = useRef(-1);

  const applyFraming = (camera: THREE.PerspectiveCamera, framing: Framing) => {
    const { x, y } = getViewOffset(size, framing);
    camera.zoom = framing.zoom;
    camera.setViewOffset(
      size.width,
      size.height,
      x,
      y,
      size.width,
      size.height,
    );
    camera.updateProjectionMatrix();
  };

  // Runs after drei's layout effect sets the aspect; a resize forces a redraw.
  // biome-ignore lint/correctness/useExhaustiveDependencies: `framings` changes with `size`, and a resize must reapply
  useLayoutEffect(() => {
    appliedCamera.current.shape = Number.NaN;
  }, [framings]);

  const readTransition = useLineTransition();

  useFrame((_, delta) => {
    const { progress } = useScrollStore.getState();
    const camera = cameraRef.current;

    if (!camera) {
      return;
    }

    // Slides to the other side when the language changes direction; reduced
    // motion switches at once.
    const target = direction.current === "rtl" ? 1 : 0;
    if (mirror.current === null || reducedMotion.current) {
      mirror.current = target;
    } else {
      mirror.current +=
        (target - mirror.current) * (1 - Math.exp(-MIRROR_RATE * delta));
      if (Math.abs(target - mirror.current) < 1e-3) {
        mirror.current = target;
      }
    }

    if (framings) {
      readTransition(progress, _transition);
      const id = STATION_WEIGHTS[_transition.stationIndex].id;
      const globeCamera = hasGlobe(id)
        ? getGlobeCamera(_transition, _camera)
        : null;

      const applied = appliedCamera.current;
      const changed = globeCamera
        ? globeCamera.shape !== applied.shape ||
          globeCamera.dive !== applied.dive ||
          globeCamera.arrival !== applied.arrival
        : applied.shape !== SHAPES_ONLY;
      if (
        changed ||
        _transition.stationIndex !== appliedIndex.current ||
        mirror.current !== appliedMirror.current
      ) {
        appliedIndex.current = _transition.stationIndex;
        appliedMirror.current = mirror.current;
        if (globeCamera) {
          Object.assign(applied, globeCamera);
        } else {
          applied.shape = SHAPES_ONLY;
        }

        if (mirror.current === 0) {
          composeFraming(framings.ltr, id, globeCamera, _framing);
        } else if (mirror.current === 1) {
          composeFraming(framings.rtl, id, globeCamera, _framing);
        } else {
          composeFraming(framings.ltr, id, globeCamera, _ltrFraming);
          composeFraming(framings.rtl, id, globeCamera, _rtlFraming);
          lerpFraming(_ltrFraming, _rtlFraming, mirror.current, _framing);
        }
        applyFraming(camera, _framing);
      }
    }

    // Reduced motion never flies: the camera sits at a station and the
    // jump between two happens at opacity 0 (`ReducedFade` covers the scene).
    const railProgress = reducedMotion.current
      ? getReducedRail(
          progress,
          STATION_RANGES,
          STATION_RAIL_POSITIONS,
          _reducedRail,
        ).railProgress
      : getRailProgress(progress, STATION_RANGES, STATION_RAIL_POSITIONS);
    getCameraState(railProgress, RAIL_LUT, cameraState);

    camera.position.copy(cameraState.position);
    camera.quaternion.copy(cameraState.quaternion);
  });

  return <PerspectiveCamera makeDefault fov={CAMERA_FOV} ref={cameraRef} />;
};

export default RailCamera;
