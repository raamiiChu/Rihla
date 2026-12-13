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
import {
  GLOBE_FLOW,
  GLOBE_LIGHTING,
  GLOBE_ROUTE_BRIGHTNESS,
} from "@/data/globe";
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
import { STOPS } from "@/data/stops";
import { STATION_RANGES, STATION_WEIGHTS } from "@/data/timeline";
import { useLineTransition } from "@/hooks/useLineTransition";
import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion";
import { getRailProgress } from "@/lib/camera/pacing";
import { getFlowHead, getFlowWeight } from "@/lib/line/flow";
import { createLineMix, getLineMix } from "@/lib/line/mix";
import { samplePathAhead } from "@/lib/line/path";
import { writeSegments } from "@/lib/line/segments";
import { POINT_COUNT } from "@/lib/morph/constants";
import { createLineTransition, getLitFraction } from "@/lib/timeline/line";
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

/** The station whose globe route the flow runs along. */
const FLOW_STATION = "fez";

// Scratch for useFrame, created once.
const _color = new Color();
const _accent = new Color();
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

  // Read in useFrame, so a change of the setting needs no re-render of the line.
  const reducedMotion = useRef(false);
  reducedMotion.current = usePrefersReducedMotion();

  const readTransition = useLineTransition();

  useFrame((state) => {
    const { progress } = useScrollStore.getState();
    readTransition(progress, _transition);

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
      // Reduced motion draws no lead-in: the shape alone, finished.
      dimming = reducedMotion.current
        ? worldShape.dimmingWithoutLeadIn
        : worldShape.dimming;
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
    // Reduced motion has no flight to blend colours across.
    if (!reducedMotion.current && flightProgress !== null && stationIndex > 0) {
      _color.lerpColors(
        STATION_LINE_COLORS[stationIndex - 1],
        STATION_LINE_COLORS[stationIndex],
        flightProgress,
      );
    } else {
      _color.copy(STATION_LINE_COLORS[stationIndex]);
    }

    // The finale's flow runs along the globe route by time, not by scroll,
    // and not at all under reduced motion. The route is resampled by arc
    // length, so a segment's index is its share of the arc.
    const isFinaleRoute = _mix.source === "globe" && stationId === FLOW_STATION;
    const lit = isFinaleRoute
      ? getLitFraction(_transition, GLOBE_LIGHTING.span)
      : 1;
    const flowHead =
      isFinaleRoute && lit >= 1 && !reducedMotion.current
        ? getFlowHead(state.clock.elapsedTime, GLOBE_FLOW.timing)
        : null;
    _accent.set(STOPS[FLOW_STATION].palette.accent);

    // Each segment: start RGB then end RGB, the same colour times its dimming.
    const colorArray = arrayOf(colors);
    for (let i = 0; i < segmentCount; i++) {
      const factor =
        (dimming === null ? 1 : dimming[i]) *
        ((i + 0.5) / segmentCount <= lit ? 1 : GLOBE_LIGHTING.unlit);
      let r = _color.r * factor;
      let g = _color.g * factor;
      let b = _color.b * factor;
      if (flowHead !== null) {
        const along = getFlowWeight(
          (i + 0.5) / segmentCount,
          flowHead,
          GLOBE_FLOW.timing.length,
        );
        if (along > 0) {
          const mix = along * along * GLOBE_FLOW.brightness;
          r += (_accent.r * GLOBE_FLOW.gain - r) * mix;
          g += (_accent.g * GLOBE_FLOW.gain - g) * mix;
          b += (_accent.b * GLOBE_FLOW.gain - b) * mix;
        }
      }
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
