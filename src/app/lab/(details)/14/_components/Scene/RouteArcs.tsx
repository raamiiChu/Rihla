import { useThree } from "@react-three/fiber";
import { useEffect, useMemo } from "react";
import { CustomBlending, MaxEquation } from "three";
import { Line2 } from "three/addons/lines/Line2.js";
import { LineGeometry } from "three/addons/lines/LineGeometry.js";
import { LineMaterial } from "three/addons/lines/LineMaterial.js";
import { GOLD_COLOR } from "@/app/lab/const";
import { greatCircleArc } from "@/lib/globe/arc";
import { latLonToVector3 } from "@/lib/globe/latLon";
import { CITIES } from "../../_data/cities";

const ARC_SEGMENTS = 64;
const LIFT_PER_RADIAN = 0.3;
const LINE_WIDTH_PX = 2;

/**
 * Arcs between neighbouring cities, joined into one line. Each arc after the
 * first skips its start, which is the previous arc's end.
 */
const buildRoute = () => {
  const ends = CITIES.map(({ lat, lon }) => latLonToVector3(lat, lon));
  const arcs = ends
    .slice(1)
    .map((to, i) => greatCircleArc(ends[i], to, ARC_SEGMENTS, LIFT_PER_RADIAN));

  const route = new Float32Array((1 + arcs.length * ARC_SEGMENTS) * 3);
  route.set(arcs[0].subarray(0, 3));
  arcs.forEach((arc, i) => {
    route.set(arc.subarray(3), (1 + i * ARC_SEGMENTS) * 3);
  });
  return route;
};

const ROUTE_POINTS = buildRoute();

/** The route: pixel width and max blending, as on the production globe. */
const RouteArcs = () => {
  const size = useThree((state) => state.size);

  const line = useMemo(() => {
    const geometry = new LineGeometry();
    geometry.setPositions(ROUTE_POINTS);

    const material = new LineMaterial({
      linewidth: LINE_WIDTH_PX,
      blending: CustomBlending,
      blendEquation: MaxEquation,
      transparent: true,
      depthWrite: false,
      toneMapped: false,
    });
    // The color setter takes a Color, not a hex string.
    material.color.set(GOLD_COLOR);

    return new Line2(geometry, material);
  }, []);

  useEffect(() => {
    line.material.resolution.set(size.width, size.height);
  }, [line, size]);

  useEffect(() => {
    return () => {
      line.geometry.dispose();
      line.material.dispose();
    };
  }, [line]);

  return <primitive object={line} />;
};

export default RouteArcs;
