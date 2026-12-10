import { useEffect, useMemo } from "react";
import { BufferAttribute, BufferGeometry } from "three";
import { GOLD_COLOR } from "@/app/lab/const";

const POINT_SIZE = 2;

type GlobePointsProps = {
  /** Unit-sphere points `[x0, y0, z0, …]`. */
  points: Float32Array;
};

/** The dotted globe. No depth write, like the glowing line, so the back shows through. */
const GlobePoints = ({ points }: GlobePointsProps) => {
  const geometry = useMemo(() => {
    const geometry = new BufferGeometry();
    geometry.setAttribute("position", new BufferAttribute(points, 3));
    return geometry;
  }, [points]);

  useEffect(() => () => geometry.dispose(), [geometry]);

  return (
    <points geometry={geometry}>
      <pointsMaterial
        color={GOLD_COLOR}
        size={POINT_SIZE}
        sizeAttenuation={false}
        depthWrite={false}
      />
    </points>
  );
};

export default GlobePoints;
