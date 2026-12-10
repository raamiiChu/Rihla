import { Code } from "@/app/lab/_components";
import type { Unit15Content } from "./types";

const content: Unit15Content = {
  intro: (
    <>
      The point cloud drifts on the GPU: the vertex shader works out an offset
      from each point&rsquo;s position and <Code>uTime</Code>, and the positions
      on the CPU never change. <Code>uDriftAmount</Code> sets how far they
      drift; it stays at 0 while the crossfade runs, so the points sit exactly
      on the line.
    </>
  ),
  demoCaption:
    "Drag to turn. The slider below fades the line into points; above, choose whether the drift follows the crossfade.",
  demoLabels: {
    crossfade: "Line → points",
    driftLinked: "Drift follows the crossfade",
  },
  steps: [
    {
      id: "shader-material",
      title: (
        <>
          Draw the points with a <Code>ShaderMaterial</Code>, pass{" "}
          <Code>uTime</Code>, and drift each point by noise of its position
        </>
      ),
      done: true,
    },
    {
      id: "drift-amount",
      title: (
        <>
          Add <Code>uDriftAmount</Code> and tie it to the crossfade
        </>
      ),
      done: true,
    },
    {
      id: "size-attenuation",
      title: "Size the points by distance (size attenuation)",
      done: true,
    },
    {
      id: "soft-dot",
      title:
        "Turn the square points into soft round dots in the fragment shader",
      done: true,
    },
  ],
  concepts: [
    {
      title: "Vertex and fragment shaders",
      body: (
        <>
          The GPU draws points in two stages. The vertex shader runs once for
          each point and decides where it goes on screen and how big it is. Each
          point is really a small square, and the fragment shader runs once for
          every pixel in it and decides that pixel&rsquo;s colour. It knows
          where it sits in the square, so it can turn the square into a circle.
          All the points are done at once; the CPU does not work through them
          one by one.
        </>
      ),
    },
    {
      title: "Uniform and attribute",
      body: (
        <>
          A uniform is one value shared by every point, set by the CPU before
          each draw, so it is cheap to change every frame (<Code>uTime</Code>,{" "}
          <Code>uDriftAmount</Code>). An attribute is one value per point, kept
          in the geometry&rsquo;s buffer (<Code>position</Code>); changing it
          means rewriting and uploading the buffer. A speed that differs per
          point is an attribute: written once at load, never changed.
        </>
      ),
    },
    {
      title: "Drift from layered sines",
      body: (
        <>
          GLSL has no noise function. Each axis adds two sines of different
          mixes of the position, plus <Code>uTime</Code>, so nearby points move
          alike and distant ones differ. Time alone would move every point
          together. The frequency decides the look: at 3 the star warps like one
          bent line; higher, neighbours part and it reads as a cloud.
        </>
      ),
    },
    {
      title: "uDriftAmount and damp",
      body: (
        <>
          A 0–1 multiplier on the offset, like a volume knob: 0 puts every point
          on its CPU position, on the line. The offset exists only on the GPU,
          so this is the CPU&rsquo;s one way to say &ldquo;the line is still
          showing, stay put&rdquo;. Its target is 1 once the crossfade reaches 1
          (or the toggle is off), else 0, and{" "}
          <Code>MathUtils.damp(current, target, λ, delta)</Code> eases towards
          it: <Code>lerp</Code> by <Code>1 − e^(−λ·delta)</Code>, so the speed
          does not depend on the frame rate. It scales the offset, not time, so
          on the way back the points slide onto the line instead of freezing
          where they are.
        </>
      ),
    },
    {
      title: "Size attenuation in world units",
      body: (
        <>
          On screen, size goes as 1 / depth, and depth is{" "}
          <Code>−mvPosition.z</Code> (the camera looks down −z). With{" "}
          <Code>
            gl_PointSize = diameter × projectionMatrix[1][1] × (height / 2) /
            depth
          </Code>
          , a point scales exactly like a sphere of that diameter;{" "}
          <Code>[1][1]</Code> is <Code>1 / tan(fov / 2)</Code>. The height is in
          drawing-buffer pixels (CSS height × pixel ratio), the unit{" "}
          <Code>gl_PointSize</Code> counts in. three&rsquo;s own points shader
          leaves out the fov, so its <Code>size</Code> has no plain unit.
        </>
      ),
    },
    {
      title: "Soft round dots",
      body: (
        <>
          The distance from <Code>gl_PointCoord</Code> to the centre is 0.5 at
          the middle of each side, so <Code>discard</Code> past 0.5 leaves a
          circle, and <Code>1 − smoothstep(0.3, 0.5, d)</Code> softens its edge.
          Max blending ignores alpha, so the falloff darkens the colour instead.
          GLSL&rsquo;s <Code>smoothstep(edge0, edge1, x)</Code> takes the value
          last; <Code>MathUtils.smoothstep(x, min, max)</Code> takes it first.
        </>
      ),
    },
  ],
  pitfalls: [
    {
      title: "R3F copies a ShaderMaterial's uniforms",
      symptom: (
        <>
          The crossfade works, but the drift is frozen in step 1 and gone in
          step 2: <Code>uTime</Code> and <Code>uDriftAmount</Code> stay at their
          first values. Reloading does not help.
        </>
      ),
      cause: (
        <>
          R3F 9.8.2&rsquo;s <Code>applyProps</Code> copies each{" "}
          <Code>{"{ value }"}</Code> into the material&rsquo;s own{" "}
          <Code>material.uniforms</Code>. Setting <Code>.value</Code> on the
          memoised object changes only our copy. <Code>uColor</Code> still works
          because both copies point at the same <Code>Color</Code>, and{" "}
          <Code>.copy()</Code> changes that object.
        </>
      ),
      fix: (
        <>
          Keep a ref to the material and write <Code>material.uniforms</Code>{" "}
          every frame; the memoised object only gives the first values.
        </>
      ),
    },
    {
      title: "Dense points read as a line",
      symptom:
        "The point cloud looks like one solid line, and the drift looks like that line slowly bending.",
      cause:
        "2,048 points along a star about 14.8 units long sit about 0.007 apart, 2–3 px on screen, closer than the 4 px point size, so they merge. A low-frequency drift moves neighbours together.",
      fix: "Zoom in to see single dots. For a looser cloud, raise the frequency or give each point a random seed attribute. While checking the crossfade, the line look helps: aligned, the two lines are one.",
    },
    {
      title: "Too small to judge",
      symptom:
        "The step 1 sway and the step 2 ease-in look like nothing at all.",
      cause:
        "An amplitude of 0.03 is about 1% of the view's height, and a damp rate of 4 settles in about a second.",
      fix: "Exaggerate while observing (amplitude 0.3, rate 1), then put the values back.",
    },
  ],
  verifications: [
    {
      id: "natural-drift",
      body: "The points drift naturally, not as one block moving together.",
    },
    {
      id: "aligned",
      body: "During the crossfade, the points sit exactly on the line.",
    },
    {
      id: "uniform-attribute",
      body: "You can explain the difference between a uniform and an attribute.",
    },
  ],
};

export default content;
