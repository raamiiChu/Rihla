import { PerspectiveCamera } from "@react-three/drei";
import { useFrame, useThree } from "@react-three/fiber";
import { useLayoutEffect, useRef } from "react";
import type * as THREE from "three";
import { CAMERA_FOV, RAIL_LUT, STATION_RAIL_POSITIONS } from "@/data/rail";
import {
  SHAPE_FRAMING,
  SHAPE_PLACEMENT,
  STATION_RANGES,
} from "@/data/timeline";
import { getFraming, getViewOffset } from "@/lib/camera/framing";
import { getRailProgress } from "@/lib/camera/pacing";
import { createCameraState, getCameraState } from "@/lib/camera/rail";
import { useScrollStore } from "@/stores/scroll";

const cameraState = createCameraState();

const RailCamera = () => {
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const size = useThree((state) => state.size);

  // Runs after drei's layout effect sets the aspect.
  useLayoutEffect(() => {
    const camera = cameraRef.current;
    if (!camera || size.width === 0 || size.height === 0) {
      return;
    }

    // Fixed until the Arabic interface: the scene must not read the locale.
    const framing = getFraming(
      size,
      "ltr",
      SHAPE_FRAMING,
      SHAPE_PLACEMENT.heightFraction,
    );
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
  }, [size]);

  useFrame(() => {
    const { progress } = useScrollStore.getState();
    const camera = cameraRef.current;

    if (!camera) {
      return;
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
