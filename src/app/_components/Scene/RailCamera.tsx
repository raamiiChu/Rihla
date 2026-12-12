import { PerspectiveCamera } from "@react-three/drei";
import { useFrame, useThree } from "@react-three/fiber";
import { useLayoutEffect, useMemo, useRef } from "react";
import type * as THREE from "three";
import {
  GLOBE_DIVE_FRAMING,
  GLOBE_FACING,
  GLOBE_FRAMING,
  GLOBE_PLACEMENT,
} from "@/data/globe";
import { CAMERA_FOV, RAIL_LUT, STATION_RAIL_POSITIONS } from "@/data/rail";
import {
  SHAPE_FRAMING,
  SHAPE_PLACEMENT,
  STATION_DWELLS,
  STATION_RANGES,
  STATION_WEIGHTS,
} from "@/data/timeline";
import {
  type Framing,
  getFraming,
  getViewOffset,
  lerpFraming,
} from "@/lib/camera/framing";
import { getRailProgress } from "@/lib/camera/pacing";
import { createCameraState, getCameraState } from "@/lib/camera/rail";
import {
  createLineTransition,
  getLeavingFraction,
  getLineTransition,
  getShapeBlend,
} from "@/lib/timeline/line";
import { useScrollStore } from "@/stores/scroll";

const cameraState = createCameraState();
const _transition = createLineTransition();
const _framing: Framing = { centerX: 0, centerY: 0, zoom: 1 };
const _globeFraming: Framing = { centerX: 0, centerY: 0, zoom: 1 };

/** Whether `id` is a station whose dwell shows the globe. */
const hasGlobe = (id: string): id is keyof typeof GLOBE_FACING =>
  id in GLOBE_FACING;

const RailCamera = () => {
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const size = useThree((state) => state.size);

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

    // Where the camera ends up going down on a globe; a globe with no dive
    // keeps its own framing.
    const dive = (id: keyof typeof GLOBE_FACING) =>
      getFraming(
        size,
        "ltr",
        id in GLOBE_DIVE_FRAMING
          ? GLOBE_DIVE_FRAMING[id as keyof typeof GLOBE_DIVE_FRAMING]
          : GLOBE_FRAMING[id],
        GLOBE_PLACEMENT.heightFraction,
      );

    return {
      dives: { tangier: dive("tangier"), fez: dive("fez") },
      shape: getFraming(
        size,
        "ltr",
        SHAPE_FRAMING,
        SHAPE_PLACEMENT.heightFraction,
      ),
      globes: { tangier: globe("tangier"), fez: globe("fez") },
    };
  }, [size]);

  // The weight and station last applied, so a still camera does not rebuild
  // the projection. The station matters too: a jump can go from one globe at
  // full weight straight to the other.
  const appliedWeight = useRef(Number.NaN);
  const appliedLeaving = useRef(Number.NaN);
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
    appliedWeight.current = Number.NaN;
    appliedLeaving.current = Number.NaN;
  }, [framings]);

  useFrame(() => {
    const { progress } = useScrollStore.getState();
    const camera = cameraRef.current;

    if (!camera) {
      return;
    }

    if (framings) {
      getLineTransition(progress, STATION_RANGES, STATION_DWELLS, _transition);
      const id = STATION_WEIGHTS[_transition.stationIndex].id;
      // Leaving the globe, the camera goes down on it while it breaks up, and
      // only then eases back to the shapes' framing.
      const blend = hasGlobe(id) ? getShapeBlend(_transition) : 1;
      const leaving = hasGlobe(id)
        ? getLeavingFraction(_transition, "globe")
        : 0;

      if (
        blend !== appliedWeight.current ||
        leaving !== appliedLeaving.current ||
        _transition.stationIndex !== appliedIndex.current
      ) {
        appliedWeight.current = blend;
        appliedLeaving.current = leaving;
        appliedIndex.current = _transition.stationIndex;
        if (hasGlobe(id)) {
          lerpFraming(
            framings.globes[id],
            framings.dives[id],
            leaving,
            _globeFraming,
          );
          lerpFraming(_globeFraming, framings.shape, blend, _framing);
        } else {
          Object.assign(_framing, framings.shape);
        }
        applyFraming(camera, _framing);
      }
    }

    const railProgress = getRailProgress(
      progress,
      STATION_RANGES,
      STATION_RAIL_POSITIONS,
    );
    getCameraState(railProgress, RAIL_LUT, cameraState);

    camera.position.copy(cameraState.position);
    camera.quaternion.copy(cameraState.quaternion);
  });

  return <PerspectiveCamera makeDefault fov={CAMERA_FOV} ref={cameraRef} />;
};

export default RailCamera;
