import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import {
  Color,
  CustomBlending,
  type InterleavedBufferAttribute,
  MaxEquation,
} from "three";
import { Line2 } from "three/addons/lines/Line2.js";
import { LineGeometry } from "three/addons/lines/LineGeometry.js";
import { LineMaterial } from "three/addons/lines/LineMaterial.js";
import { GLOBE_ROUTE_BRIGHTNESS } from "@/data/globe";
import {
  LINE_BRIGHTNESS,
  LINE_WIDTH,
  PATH_AHEAD,
  STATION_LINE_COLORS,
  STATION_WORLD_SHAPES,
  type WidthMode,
} from "@/data/line";
import { STATION_GLOBE_ROUTES } from "@/data/placements";
import { RAIL_LUT, STATION_RAIL_POSITIONS } from "@/data/rail";
import {
  STATION_DWELLS,
  STATION_RANGES,
  STATION_WEIGHTS,
} from "@/data/timeline";
import { getRailProgress } from "@/lib/camera/pacing";
import { createLineMix, getLineMix } from "@/lib/line/mix";
import { samplePathAhead } from "@/lib/line/path";
import { writeSegments } from "@/lib/line/segments";
import { POINT_COUNT } from "@/lib/morph/constants";
import { createLineTransition, getLineTransition } from "@/lib/timeline/line";
import { getFlightProgress } from "@/lib/timeline/stations";
import { useScrollStore } from "@/stores/scroll";

/** Max blending, HDR colour and no tone mapping, as in units 12 and 13. */
const createMaterial = (widthMode: WidthMode) =>
  new LineMaterial({
    linewidth: LINE_WIDTH[widthMode],
    vertexColors: true,
    blending: CustomBlending,
    blendEquation: MaxEquation,
    transparent: true,
    depthWrite: false,
    toneMapped: false,
    worldUnits: widthMode === "world",
  });

/** The float array behind an interleaved attribute such as `instanceStart`. */
const arrayOf = (attribute: InterleavedBufferAttribute) =>
  attribute.data.array as Float32Array;

// Scratch for useFrame, created once.
const _color = new Color();
const _transition = createLineTransition();
const _mix = createLineMix();
const _pathPoints = new Float32Array(POINT_COUNT * 3);

type VisibleLineProps = {
  /** Called once both materials have been drawn. */
  onWarmedUp?: () => void;
};

/**
 * The one visible line: the path ahead in a flight, the station's shape in a
 * dwell, fading through the cloud between them.
 */
const VisibleLine = ({ onWarmedUp }: VisibleLineProps) => {
  const size = useThree((state) => state.size);

  const { line, materials, positions, colors } = useMemo(() => {
    const geometry = new LineGeometry();

    // POINT_COUNT + 1 points make POINT_COUNT segments: room for a closed
    // shape. setColors now, so the colour attributes exist to write into.
    const capacity = new Float32Array((POINT_COUNT + 1) * 3);
    geometry.setPositions(capacity);
    geometry.setColors(capacity);

    const materials: Record<WidthMode, LineMaterial> = {
      pixel: createMaterial("pixel"),
      world: createMaterial("world"),
    };
    const line = new Line2(geometry, materials.world);

    return {
      line,
      materials,
      positions: geometry.attributes
        .instanceStart as InterleavedBufferAttribute,
      colors: geometry.attributes
        .instanceColorStart as InterleavedBufferAttribute,
    };
  }, []);

  useEffect(() => {
    // Only pixel widths read resolution; both are kept current all the same.
    for (const material of Object.values(materials)) {
      material.resolution.set(size.width, size.height);
    }
  }, [materials, size]);

  useEffect(() => {
    return () => {
      line.geometry.dispose();
      for (const material of Object.values(materials)) {
        material.dispose();
      }
    };
  }, [line, materials]);

  // Warm-up, as in unit 13: frame i puts on material i, and the composer
  // draws it after this callback. Then the world material stays on.
  const warmUpFrame = useRef(0);

  useFrame(() => {
    const order = Object.values(materials);
    const frame = warmUpFrame.current;
    if (frame > order.length) {
      return;
    }

    if (frame < order.length) {
      line.material = order[frame];
    } else {
      line.material = materials.world;
      onWarmedUp?.();
    }
    warmUpFrame.current = frame + 1;
  });

  useFrame(() => {
    const { progress } = useScrollStore.getState();
    getLineTransition(progress, STATION_RANGES, STATION_DWELLS, _transition);

    const stationIndex = _transition.stationIndex;
    const worldShape = STATION_WORLD_SHAPES[STATION_WEIGHTS[stationIndex].id];
    getLineMix(_transition, worldShape !== null, _mix);

    // Dark: max blending leaves it unseen, so the buffers can stay as they are.
    if (_mix.source === null) {
      line.material.color.setScalar(0);
      return;
    }

    // Choose the points. getLineMix only picks "shape" when there is one, and
    // "globe" only in a dwell that has the route; checking again lets
    // TypeScript narrow them.
    const stationId = STATION_WEIGHTS[stationIndex].id;
    const globeRoute =
      stationId in STATION_GLOBE_ROUTES
        ? STATION_GLOBE_ROUTES[stationId as keyof typeof STATION_GLOBE_ROUTES]
        : null;

    let points: Float32Array;
    let closed: boolean;
    let dimming: Float32Array | null;
    if (_mix.source === "globe" && globeRoute) {
      points = globeRoute;
      closed = false;
      dimming = null;
    } else if (_mix.source === "shape" && worldShape) {
      points = worldShape.points;
      closed = worldShape.closed;
      dimming = worldShape.dimming;
    } else {
      const railProgress = getRailProgress(
        progress,
        STATION_RANGES,
        STATION_RAIL_POSITIONS,
      );
      samplePathAhead(RAIL_LUT, railProgress, PATH_AHEAD, _pathPoints);
      points = _pathPoints;
      closed = false;
      dimming = null;
    }

    const segmentCount = writeSegments(points, closed, arrayOf(positions));
    line.geometry.instanceCount = segmentCount;
    // instanceStart and instanceEnd share one buffer: flag the buffer.
    positions.data.needsUpdate = true;

    // In a flight, blend from the last station's colour into this one's.
    const flightProgress = getFlightProgress(
      progress,
      STATION_RANGES[stationIndex],
    );
    if (flightProgress !== null && stationIndex > 0) {
      _color.lerpColors(
        STATION_LINE_COLORS[stationIndex - 1],
        STATION_LINE_COLORS[stationIndex],
        flightProgress,
      );
    } else {
      _color.copy(STATION_LINE_COLORS[stationIndex]);
    }

    // Each segment: start RGB then end RGB, the same colour times its dimming.
    const colorArray = arrayOf(colors);
    for (let i = 0; i < segmentCount; i++) {
      const factor = dimming === null ? 1 : dimming[i];
      const r = _color.r * factor;
      const g = _color.g * factor;
      const b = _color.b * factor;
      const offset = i * 6;
      colorArray[offset] = r;
      colorArray[offset + 1] = g;
      colorArray[offset + 2] = b;
      colorArray[offset + 3] = r;
      colorArray[offset + 4] = g;
      colorArray[offset + 5] = b;
    }
    colors.data.needsUpdate = true;

    // The globe is drawn in pixel widths, the abstract space in world units.
    // The line is dark between the two (the cloud), so the swap is unseen;
    // both materials were drawn in the warm-up, so it costs no compile.
    // Not during the warm-up, which is trying each material in turn.
    if (warmUpFrame.current > Object.keys(materials).length) {
      line.material =
        _mix.source === "globe" ? materials.pixel : materials.world;
    }
    // The route's own brightness on the globe: dim in the prologue.
    const routeBrightness =
      _mix.source === "globe" && globeRoute
        ? GLOBE_ROUTE_BRIGHTNESS[
            stationId as keyof typeof GLOBE_ROUTE_BRIGHTNESS
          ]
        : 1;
    line.material.color.setScalar(
      LINE_BRIGHTNESS * _mix.brightness * routeBrightness,
    );
  });

  return <primitive object={line} frustumCulled={false} />;
};

export default VisibleLine;
