const VERTEX_SHADER = /* glsl */ `
  uniform float uTime;
  uniform float uPointWorldSize;
  uniform float uViewportHeight;
  uniform float uDriftAmount;

  const float DRIFT_FREQUENCY = 3.0;
  const float DRIFT_SPEED = 0.4;
  const float DRIFT_AMPLITUDE = 0.08;

  // Smooth pseudo-noise from layered sines; roughly -1 to 1 per axis.
  vec3 drift(vec3 p) {
    return 0.5 * vec3(
      sin(p.y * 1.7 + p.z * 0.9 + 1.3) + sin(p.x * 2.3 - p.z * 1.1 + 4.1),
      sin(p.z * 1.9 + p.x * 1.3 + 2.7) + sin(p.y * 2.1 - p.x * 0.7 + 0.6),
      sin(p.x * 1.5 + p.y * 1.1 + 5.2) + sin(p.z * 2.5 - p.y * 1.3 + 3.4)
    );
  }

  void main() {
    vec3 offset = drift(position * DRIFT_FREQUENCY + uTime * DRIFT_SPEED) * DRIFT_AMPLITUDE * uDriftAmount;

    vec3 p = position + offset;
    vec4 mvPosition = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mvPosition;

    // Scales like a sphere of this diameter: [1][1] is 1 / tan(fov / 2).
    float depth = -mvPosition.z;
    gl_PointSize = uPointWorldSize * projectionMatrix[1][1] * (uViewportHeight * 0.5) / depth;
  }
`;

const FRAGMENT_SHADER = /* glsl */ `
  uniform vec3 uColor;

  // Where the edge starts to soften, as a distance from the centre (0–0.5).
  const float EDGE_START = 0.3;

  void main() {
    // 0 at the centre, 0.5 at the middle of each side, about 0.707 at the corners.
    float d = distance(gl_PointCoord, vec2(0.5));
    if (d > 0.5) {
      discard;
    }

    // Max blending ignores alpha, so darken the colour instead.
    float falloff = 1.0 - smoothstep(EDGE_START, 0.5, d);
    gl_FragColor = vec4(uColor * falloff, 1.0);
  }
`;

export { FRAGMENT_SHADER, VERTEX_SHADER };
