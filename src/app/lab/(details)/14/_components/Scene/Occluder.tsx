const OCCLUDER_RADIUS = 0.99;

const Occluder = () => {
  return (
    <mesh renderOrder={-1}>
      <sphereGeometry args={[OCCLUDER_RADIUS, 32, 32]} />
      <meshBasicMaterial color="black" />
    </mesh>
  );
};

export default Occluder;
