import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import {
  type BufferAttribute,
  Color,
  CustomBlending,
  type Group,
  MathUtils,
  MaxEquation,
  type PointsMaterial,
  Quaternion,
  Vector3,
} from "three";
import {
  GLOBE_CLOUD_BRIGHTNESS,
  GLOBE_FACING,
  GLOBE_LAND_POINTS,
  GLOBE_POINT_BRIGHTNESS,
  GLOBE_POINT_COLOR,
  GLOBE_POINT_SIZE,
  GLOBE_SCATTER,
} from "@/data/globe";
import { PATH_AHEAD, STATION_WORLD_SHAPES } from "@/data/line";
import {
  STATION_GLOBE_PLACEMENTS,
  STATION_SHAPE_PLACEMENTS,
} from "@/data/placements";
import { RAIL_LUT, STATION_RAIL_POSITIONS } from "@/data/rail";
import { STOPS } from "@/data/stops";
import {
  STATION_RANGES,
  STATION_WEIGHTS,
  type StationId,
} from "@/data/timeline";
import { useLineTransition } from "@/hooks/useLineTransition";
import { getRailProgress } from "@/lib/camera/pacing";
import {
  createDotMotion,
  createRipple,
  type DotLayout,
  type DotLine,
  type DotLines,
  getDotMotion,
  getShapeDotMotion,
  moveDots,
} from "@/lib/globe/dots";
import { createScatter } from "@/lib/globe/scatter";
import { samplePathAhead } from "@/lib/line/path";
import { POINT_COUNT } from "@/lib/morph/constants";
import { createLineTransition } from "@/lib/timeline/line";
import { useScrollStore } from "@/stores/scroll";

type GlobeId = keyof typeof GLOBE_FACING;

const _transition = createLineTransition();
const _motion = createDotMotion();
const _point = new Vector3();
const _inverse = new Quaternion();
const _worldPath = new Float32Array(POINT_COUNT * 3);
const _pathLocal = new Float32Array(POINT_COUNT * 3);
const _shapeLocal = new Float32Array(POINT_COUNT * 3);

/** The dots' colour in linear RGB (`Color` converts the sRGB hex). Read only. */
const POINT_COLOR = new Color(GLOBE_POINT_COLOR);

const hasGlobe = (id: string): id is GlobeId => id in GLOBE_FACING;

/**
 * Where the dots' space sits in the world at `id`: the globe where there is
 * one, otherwise the shape's place, so the cloud ball surrounds the shape.
 */
const getFrame = (id: StationId) =>
  hasGlobe(id) ? STATION_GLOBE_PLACEMENTS[id] : STATION_SHAPE_PLACEMENTS[id];

/**
 * The line `world` (in the world) in the globe's own space at `id`, as the
 * dots' line. With `dimming`, a point whose segment is dark (a jump between
 * parts) is left out, so no dot lands where the line shows nothing.
 */
const toGlobeLine = (
  id: StationId,
  world: Float32Array,
  dimming: Float32Array | null,
  out: Float32Array,
): DotLine => {
  const { position, quaternion, scale } = getFrame(id);
  _inverse.copy(quaternion).invert();

  let count = 0;
  for (let i = 0; i < world.length / 3; i++) {
    if (dimming && !(dimming[Math.min(i, dimming.length - 1)] > 0)) {
      continue;
    }

    _point
      .fromArray(world, i * 3)
      .sub(position)
      .divideScalar(scale)
      .applyQuaternion(_inverse)
      .toArray(out, count * 3);
    count++;
  }

  return { points: out, count: Math.max(1, count) };
};

/**
 * The dotted land: pixel-sized dots, Max blending and no depth write like the
 * glowing line, so the far side shows through unless the occluder hides it.
 * It fades by scaling the material's colour; black is unseen under Max.
 *
 * The same dots are the point cloud. Leaving the globe, they ripple out from
 * the station into a cloud and gather onto the line (the path, or the shape);
 * coming back, the line scatters into the cloud and the cloud gathers onto the
 * land. Each dot moves on its own delay, by its distance from the station.
 */
const GlobePoints = () => {
  const materialRef = useRef<PointsMaterial>(null);
  const attributeRef = useRef<BufferAttribute>(null);
  const groupRef = useRef<Group>(null);

  // Its own copy of the land, since the dots move as the globe breaks up; and
  // one layout per station, since the ripple starts at the station's place.
  const { positions, layouts } = useMemo(() => {
    const scatter = createScatter(
      GLOBE_LAND_POINTS.length / 3,
      GLOBE_SCATTER.minDistance,
      GLOBE_SCATTER.maxDistance,
      GLOBE_SCATTER.seed,
    );
    const layouts = Object.fromEntries(
      STATION_WEIGHTS.map(({ id }) => {
        const { lat, lon } = STOPS[id].coordinates;
        const layout: DotLayout = {
          land: GLOBE_LAND_POINTS,
          scatter,
          ripple: createRipple(GLOBE_LAND_POINTS, lat, lon, scatter),
        };

        return [id, layout];
      }),
    ) as Record<StationId, DotLayout>;

    return { positions: new Float32Array(GLOBE_LAND_POINTS), layouts };
  }, []);

  // What was last written, so a still globe is not rewritten every frame.
  const written = useRef({ id: "", from: "", to: "", t: -1 });

  const readTransition = useLineTransition();

  useFrame(() => {
    const material = materialRef.current;
    if (!material) {
      return;
    }

    const { progress } = useScrollStore.getState();
    readTransition(progress, _transition);

    const id = STATION_WEIGHTS[_transition.stationIndex].id;
    (hasGlobe(id) ? getDotMotion : getShapeDotMotion)(_transition, _motion);
    const group = groupRef.current;
    if (!group || _motion.visible <= 0) {
      material.color.setScalar(0);
      return;
    }

    const frame = getFrame(id);
    group.position.copy(frame.position);
    group.quaternion.copy(frame.quaternion);
    group.scale.setScalar(frame.scale);

    material.color
      .copy(POINT_COLOR)
      .multiplyScalar(
        MathUtils.lerp(
          hasGlobe(id) ? GLOBE_POINT_BRIGHTNESS[id] : GLOBE_CLOUD_BRIGHTNESS,
          GLOBE_CLOUD_BRIGHTNESS,
          _motion.cloudy,
        ) * _motion.visible,
      );

    const last = written.current;
    const attribute = attributeRef.current;
    if (
      !attribute ||
      (last.id === id &&
        last.from === _motion.from &&
        last.to === _motion.to &&
        last.t === _motion.t)
    ) {
      return;
    }

    // The lines the dots gather onto, in the globe's space; none for the land
    // and the cloud.
    const lines: DotLines = { path: null, shape: null };
    if (_motion.from === "path" || _motion.to === "path") {
      const railProgress = getRailProgress(
        progress,
        STATION_RANGES,
        STATION_RAIL_POSITIONS,
      );
      samplePathAhead(RAIL_LUT, railProgress, PATH_AHEAD, _worldPath);
      lines.path = toGlobeLine(id, _worldPath, null, _pathLocal);
    }
    if (_motion.from === "shape" || _motion.to === "shape") {
      const shape = STATION_WORLD_SHAPES[id];
      lines.shape = shape
        ? toGlobeLine(id, shape.points, shape.dimming, _shapeLocal)
        : null;
    }

    moveDots(layouts[id], lines, _motion, positions);
    attribute.needsUpdate = true;
    last.id = id;
    last.from = _motion.from;
    last.to = _motion.to;
    last.t = _motion.t;
  });

  return (
    <group ref={groupRef}>
      <points frustumCulled={false}>
        <bufferGeometry>
          <bufferAttribute
            ref={attributeRef}
            args={[positions, 3]}
            attach="attributes-position"
          />
        </bufferGeometry>
        <pointsMaterial
          ref={materialRef}
          // Black until the first frame sets the colour, so nothing flashes.
          color="black"
          size={GLOBE_POINT_SIZE}
          sizeAttenuation={false}
          blending={CustomBlending}
          blendEquation={MaxEquation}
          transparent
          depthWrite={false}
          toneMapped={false}
        />
      </points>
    </group>
  );
};

export default GlobePoints;
