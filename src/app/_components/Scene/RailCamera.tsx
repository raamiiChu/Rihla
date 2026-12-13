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
import { useLineTransition } from "@/hooks/useLineTransition";
import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion";
import {
  type Framing,
  getFraming,
  getViewOffset,
  lerpFraming,
  type ShapeFraming,
} from "@/lib/camera/framing";
import { getRailProgress } from "@/lib/camera/pacing";
import { createCameraState, getCameraState } from "@/lib/camera/rail";
import { createReducedRail, getReducedRail } from "@/lib/camera/reduced";
import {
  createGlobeCamera,
  createLineTransition,
  getGlobeCamera,
} from "@/lib/timeline/line";
import { useScrollStore } from "@/stores/scroll";

const cameraState = createCameraState();
const _reducedRail = createReducedRail();
const _transition = createLineTransition();
const _framing: Framing = { centerX: 0, centerY: 0, zoom: 1 };
/** Marks the shapes' framing alone as applied, off the globe stations. */
const SHAPES_ONLY = -1;
const _camera = createGlobeCamera();
const _globeFraming: Framing = { centerX: 0, centerY: 0, zoom: 1 };

/** Whether `id` is a station whose dwell shows the globe. */
const hasGlobe = (id: string): id is keyof typeof GLOBE_FACING =>
  id in GLOBE_FACING;

const RailCamera = () => {
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const size = useThree((state) => state.size);

  // Read by useFrame, so a change of the setting re-renders nothing in it.
  const reducedMotion = useRef(false);
  reducedMotion.current = usePrefersReducedMotion();

  // Fixed until the Arabic interface: the scene must not read the locale.
  const framings = useMemo(() => {
    if (size.width === 0 || size.height === 0) {
      return null;
    }

    const globe = (id: keyof typeof GLOBE_FACING) =>
      getFraming(
        size,
        "ltr",
        GLOBE_FRAMING[id],
        GLOBE_PLACEMENT.heightFraction,
      );

    // Where the camera goes down to on leaving a globe, and comes back from
    // on returning to it; a globe with neither keeps its own framing.
    const other = (
      id: keyof typeof GLOBE_FACING,
      overrides: Partial<Record<keyof typeof GLOBE_FACING, ShapeFraming>>,
    ) =>
      getFraming(
        size,
        "ltr",
        overrides[id] ?? GLOBE_FRAMING[id],
        GLOBE_PLACEMENT.heightFraction,
      );

    // Each station's shape framing: its own where it has one.
    const shapes = Object.fromEntries(
      STATION_WEIGHTS.map(({ id }) => [
        id,
        getFraming(
          size,
          "ltr",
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
  }, [size]);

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

  useFrame(() => {
    const { progress } = useScrollStore.getState();
    const camera = cameraRef.current;

    if (!camera) {
      return;
    }

    if (framings) {
      readTransition(progress, _transition);
      const id = STATION_WEIGHTS[_transition.stationIndex].id;
      // Around a globe the camera comes back from `arrival`, holds the globe's
      // framing, goes down to `dive` and eases back to the shapes' framing.
      const globeCamera = hasGlobe(id)
        ? getGlobeCamera(_transition, _camera)
        : null;

      const applied = appliedCamera.current;
      const changed = globeCamera
        ? globeCamera.shape !== applied.shape ||
          globeCamera.dive !== applied.dive ||
          globeCamera.arrival !== applied.arrival
        : applied.shape !== SHAPES_ONLY;
      if (changed || _transition.stationIndex !== appliedIndex.current) {
        appliedIndex.current = _transition.stationIndex;
        if (globeCamera && hasGlobe(id)) {
          Object.assign(applied, globeCamera);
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
          lerpFraming(
            _globeFraming,
            framings.shapes[id],
            globeCamera.shape,
            _framing,
          );
        } else {
          applied.shape = SHAPES_ONLY;
          Object.assign(_framing, framings.shapes[id]);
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
