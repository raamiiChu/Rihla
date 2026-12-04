import { Ar, Code } from "@/app/lab/_components";
import type { Unit11Content } from "./types";

const content: Unit11Content = {
  intro: (
    <>
      Unit 10&apos;s <Ar>دهلي</Ar>, shown and hidden by colour alone: under max
      blending black is invisible, so writing the colour buffer sets each
      segment&apos;s brightness; <Code>instanceCount</Code> decides how many
      segments are drawn; and a <Code>&lt;points&gt;</Code> sharing the
      line&apos;s points fades across with it. The syllabus said additive;
      trying it showed the line adding up with itself and paling, so it is max
      instead.
    </>
  ),
  demoCaption:
    "دهلي from unit 10 at 2048 points. The button above hides the jumps; the sliders below draw the line from end to end and fade between line and dots.",
  demoLabels: {
    reveal: "Draw",
    jumpsHidden: "Hide the jumps",
    crossfade: "Line ↔ dots",
  },
  steps: [
    {
      id: "blending",
      title:
        "Blend the line's material with max (additive at first; see the pitfalls), and check the background is never covered and the colour stays gold",
      done: true,
    },
    {
      id: "reveal",
      title: (
        <>
          Draw the line from end to end with the slider, using{" "}
          <Code>instanceCount</Code>
        </>
      ),
      done: true,
    },
    {
      id: "dim",
      title: (
        <>
          Write <Code>instanceColorStart</Code> and{" "}
          <Code>instanceColorEnd</Code> so a stretch in the middle (a stand-in,{" "}
          <Code>DIMMED_RANGE</Code>, until step 5 brings the jumps) turns black
          and vanishes, without rebuilding a buffer
        </>
      ),
      done: true,
    },
    {
      id: "points",
      title: (
        <>
          Add a <Code>&lt;points&gt;</Code> sharing the line&apos;s points, and
          fade between the two with the slider by scaling their{" "}
          <Code>color</Code>
        </>
      ),
      done: true,
    },
    {
      id: "joins",
      title: (
        <>
          Add each contour&apos;s end to the JSON with <Code>concatPoints</Code>
          &apos;s <Code>ends</Code>, and hide the calligraphy&apos;s real jumps
          in place of <Code>DIMMED_RANGE</Code>
        </>
      ),
      done: true,
    },
  ],
  materialTable: {
    title: "Material settings",
    intro: "The line's material and the points' share these settings.",
    caption:
      "Material properties shared by the line and the points, with their values and reasons",
    columns: {
      property: "Property",
      value: "Value",
      role: "What it does",
      reason: "Why",
    },
    rows: {
      blending: {
        role: (
          <>
            Picks the blending formula; <Code>CustomBlending</Code> reads the
            material&apos;s own <Code>blendEquation</Code> and the rest
          </>
        ),
        reason: "The built-in modes have no MAX",
      },
      blendEquation: {
        role: "The operation between src and dst",
        reason: "Keeps the brighter: black disappears, overlaps stay the same",
      },
      transparent: {
        role: "Puts it with the transparent objects, drawn after the opaque ones",
        reason: "The background must be there first, to compare with",
      },
      depthWrite: {
        role: "Whether it writes the depth buffer",
        reason: "Otherwise it would hide lines or points drawn after it",
      },
    },
    terms: [
      {
        title: "src (source)",
        body: "The colour the shader works out for the fragment being drawn, such as the gold of one pixel of the line.",
      },
      {
        title: "dst (destination)",
        body: "The colour already in that pixel on screen: the background, or whatever was drawn before. The blended result is written back here, becoming the dst for the next fragment.",
      },
    ],
  },
  blendTable: {
    title: "Normal, additive and max",
    intro: (
      <>
        Blending is the GPU&apos;s fixed step, not the shader&apos;s: the
        fragment&apos;s colour, src, is combined with what is already on screen,
        dst, as <Code>gl.blendEquation</Code> and <Code>gl.blendFunc</Code> say,
        and on an ordinary canvas each channel is clamped at 1. Three&apos;s{" "}
        <Code>blending</Code> constants are ready-made pairs of those calls (
        <Code>WebGLState.setBlending</Code>). Adding and MAX commute, so draw
        order makes no difference; normal does not.
      </>
    ),
    caption:
      "Three blending modes: the formula, black, self-overlap and how to fade",
    columns: {
      mode: "Setting",
      formula: "Formula",
      black: "Black",
      overlap: "Self-overlap",
      fade: "Fading",
    },
    rows: {
      normal: {
        black: "Covers what is behind",
        overlap: "Unchanged when opaque",
        fade: "opacity; joins thicken when translucent",
      },
      additive: {
        black: "Invisible",
        overlap: "Adds up, paling",
        fade: "opacity",
      },
      max: {
        black: "Invisible",
        overlap: "Unchanged",
        fade: (
          <>
            Scale <Code>color</Code> (opacity is ignored)
          </>
        ),
      },
    },
  },
  concepts: [
    {
      title: "Max blending: black is invisible, overlaps do not brighten",
      body: "Each channel keeps the larger of src and dst. Black never beats the background, so it looks as if it were not there: showing and hiding needs no switch, only a colour, and a line overlapping itself stays as bright as it was. The cost: different lines crossing do not brighten either.",
    },
    {
      title: "Why not normal",
      body: (
        <>
          Under normal blending black is painted on: a jump crossing a stroke
          would cut a black gap through the gold. Hiding would mean an alpha of
          0, but <Code>LineGeometry.setColors</Code> takes RGB only, with no
          alpha per segment. Fading, translucent segments overlap at the joins,
          covering 1 − 0.5² = 0.75 against one segment&apos;s 0.5, so the joins
          turn into a string of beads.
        </>
      ),
    },
    {
      title: "The colour buffer sets each segment",
      body: (
        <>
          Each <Code>Line2</Code> segment has its own start and end colour (
          <Code>instanceColorStart</Code>, <Code>instanceColorEnd</Code>);
          writing them sets each segment&apos;s visibility, brightness and
          gradient.
        </>
      ),
    },
    {
      title: "instanceCount sets how far it draws",
      body: (
        <>
          An instanced geometry&apos;s <Code>instanceCount</Code> draws only the
          first so many instances: one number draws the line bit by bit, with no
          buffer touched.
        </>
      ),
    },
    {
      title: "MAX ignores opacity, so fade by scaling color",
      body: (
        <>
          WebGL has MIN and MAX ignore the blend factors, so alpha never enters
          the formula. The line&apos;s material <Code>color</Code> is white and
          multiplies the vertex colours, so scaling it dims the whole line; the
          points get <Code>LINE_RGB</Code> times the fraction through{" "}
          <Code>setRGB</Code>, leaving the shared <Code>LINE_RGB</Code> as it
          is. <Code>setRGB</Code> takes linear values by default, as{" "}
          <Code>LINE_RGB</Code> holds.
        </>
      ),
    },
    {
      title: "A jump runs from one contour's end to the next one's start",
      body: (
        <>
          The JSON&apos;s <Code>contours</Code> hold each contour&apos;s{" "}
          <Code>start</Code> and <Code>end</Code> along the line, so a jump runs
          from <Code>contours[i − 1].end</Code> to{" "}
          <Code>contours[i].start</Code>. <Code>concatPoints</Code>&apos;s{" "}
          <Code>ends</Code> are exclusive like <Code>slice</Code>, so the last
          vertex is <Code>ends[i] − 1</Code>. Jumps take up length too, and so
          points: once its contours are merged, the four in <Ar>دهلي</Ar> are
          some 17% of the line, about 360 points (six and 22% before). Turned
          into segments, each is widened: a sliver less stroke shows less than a
          stub of jump.
        </>
      ),
    },
    {
      title: "Line and dots share points, not buffers",
      body: (
        <>
          Both read the same <Code>Float32Array</Code>, but <Code>Line2</Code>{" "}
          is interleaved (six floats a segment) and <Code>&lt;points&gt;</Code>{" "}
          a plain position array, so they cannot share one buffer. With no morph
          here, the points use that array as it is; once there is one, each
          writes its own every frame.
        </>
      ),
    },
    {
      title: "Crossfading as a relay, not both at once",
      body: (
        <>
          MAX takes the larger rather than the sum, so a straight crossfade
          leaves the line and the dots each at half brightness at 0.5, and the
          word dims. As a relay instead: the dots fade in over{" "}
          <Code>[0, CROSSFADE_HANDOFF]</Code> while the line stays fully lit,
          then the line fades out over <Code>[CROSSFADE_HANDOFF, 1]</Code> with
          the dots fully lit. One of them is always at full brightness, so the
          two curves add up to more than 1. The last two arguments of{" "}
          <Code>MathUtils.smoothstep</Code> set each range, and outside it the
          result holds at 0 or 1. The other way round, the line going first,
          leaves a gap in the middle where both are dim; both sides read one
          constant for the handover, so neither can change alone.
        </>
      ),
    },
  ],
  pitfalls: [
    {
      title: "Additive blending adds the line up with itself, paling it",
      symptom:
        "Blended additively, the line is no longer gold but a pale, whitish yellow.",
      cause: (
        <>
          Each <Code>Line2</Code> segment is a quad of its own with round caps,
          and neighbours overlap at the joins. At 2048 points the line is some
          3,375 px long, about 1.65 px a segment, shorter than the 2 px width,
          so every pixel is covered two or more times. Gold&apos;s linear values
          (0.694, 0.445, 0.144) added twice give (1, 0.89, 0.29): red clamps
          first, the balance goes, and the hue drifts towards white.
        </>
      ),
      fix: (
        <>
          Blend with max (<Code>CustomBlending</Code> and{" "}
          <Code>MaxEquation</Code>) and fade by scaling <Code>color</Code>. To
          check, widen <Code>LINE_WIDTH</Code>: where strokes cross is no
          brighter.
        </>
      ),
    },
  ],
  verifications: [
    {
      id: "black",
      body: "Black segments cannot be seen at all, and nothing covers the background.",
    },
    {
      id: "colour",
      body: "The line is the same gold as with normal blending, and neither the joins nor crossing strokes are brighter.",
    },
    {
      id: "aligned",
      body: "While they fade across, the line and the dots sit exactly in the same place.",
    },
    {
      id: "joins",
      body: "The calligraphy's jumps cannot be seen, and its strokes are untouched.",
    },
  ],
};

export default content;
