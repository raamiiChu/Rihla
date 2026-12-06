import { Code } from "@/app/lab/_components";
import type { ShapesContent } from "./types";

const content: ShapesContent = {
  title: "Shapes",
  intro:
    "The maths behind each station's morph target, with previews to adjust live. Once the parameters look right, the code under each preview can go straight into the shape table. Delhi's calligraphy is covered in unit 10.",
  contentsLabel: "Contents",
  basics: {
    title: "From function to points",
    eli5: 'Imagine drawing with your eyes shut while someone calls out "halfway", "three quarters", and you make a dot each time. The way the pen moves is the curve; the dots are the sampling. It does not matter if the dots come out unevenly spaced: someone tidies them up afterwards.',
    details: (
      <>
        <p>
          Every curve is written as a parametric equation,{" "}
          <Code>{"ParametricCurve = (t) => Vec3"}</Code>: as t runs from 0 to 1,
          each t gives a point. <Code>sampleCurve</Code> evaluates it at evenly
          spaced t and returns a <Code>Float32Array</Code>.
        </p>
        <p>
          An open curve uses <Code>t = i / (vertexCount − 1)</Code>, both ends
          included; a closed one uses <Code>t = i / vertexCount</Code>, with no
          repeat of the first point at the end, as <Code>resample</Code> adds
          the closing segment itself.
        </p>
        <p>
          Even steps in t are not even steps in arc length: a spiral's outer
          turns cover more ground per step than its inner ones, and a Bézier
          slows down near its control points. So sampling only needs to be dense
          enough; evening out the spacing is <Code>resample</Code>
          &apos;s job.
        </p>
        <p>
          The gold dot in each preview is where the line starts, which is where
          it comes loose and re-weaves during a morph. The dashed circle has
          radius 1: every preview but the sail goes through{" "}
          <Code>normalize</Code> first, so it shows what the morph will see.
        </p>
      </>
    ),
  },
  labels: {
    eli5: "In plain words",
    station: "Where it is used",
    details: "The maths",
    params: "Parameters",
    preview: "Preview",
  },
  shapes: [
    {
      id: "spiral",
      name: "Archimedean spiral",
      station:
        "Mecca. Pilgrims circle the Kaaba lap after lap; the spiral's turns are evenly spaced, so it reads as a set of concentric orbits.",
      eli5: "Like a coil of mosquito incense: it starts in the middle and winds outwards, with the same gap between every turn.",
      details: (
        <>
          <p>
            A point on the plane can be given in polar coordinates: its distance
            r from the origin and its angle θ, measured anticlockwise from the
            positive x axis. Then <Code>x = r cos θ</Code> and{" "}
            <Code>y = r sin θ</Code>.
          </p>
          <p>
            Both the radius and the angle move linearly from a start value to an
            end value (a lerp):
          </p>
          <ul className="list-disc space-y-1 ps-5">
            <li>
              <Code>radius(t) = innerRadius + (1 − innerRadius) × t</Code>
            </li>
            <li>
              <Code>angle(t) = START_ANGLE + 2π × turns × t</Code>, where{" "}
              <Code>START_ANGLE</Code> is π/2: it starts at the top, like the
              star.
            </li>
          </ul>
          <p>
            Solve the angle formula for t and substitute it into the radius
            formula, and you get <Code>r = a + bθ</Code>: the radius is linear
            in the angle, which is what makes a spiral Archimedean. Each full
            turn adds the same <Code>(1 − innerRadius) / turns</Code> to the
            radius, so the turns are evenly spaced. A logarithmic spiral (a
            nautilus shell) grows exponentially instead, its gaps widening
            outwards.
          </p>
        </>
      ),
      params: [
        {
          name: "turns",
          body: "How many times it winds round; above 0, need not be whole. At 0.25 turns it ends on the left.",
        },
        {
          name: "innerRadius",
          body: (
            <>
              The inner turn as a fraction of the outer one, in [0, 1). The
              outer radius is fixed at 1, as the size is set later by{" "}
              <Code>normalize</Code> and the timeline's placement. At 1 it would
              wind round the same circle; above 1 it would wind inwards.
            </>
          ),
        },
      ],
    },
    {
      id: "sine-waves",
      name: "Summed sine waves",
      station:
        "The waves of the Maldives and the dunes of Timbuktu: one function, differing only in which waves are added.",
      eli5: "Like dropping a few stones of different sizes into a pond: the ripples add up. One wave on its own is regular; a few with different rhythms look like real water.",
      details: (
        <>
          <p>
            Each wave is{" "}
            <Code>amplitude × sin(2π × frequency × t + phase)</Code>, and the
            waves' y values are simply added. x follows t linearly from −1 to 1;
            y is worked out from t, not from x, so <Code>frequency</Code> means
            "cycles across the whole width".
          </p>
          <p>
            With frequencies that are whole multiples of each other, the shape
            repeats; with frequencies that are not, it has no time to repeat
            across the width and looks irregular. The irregularity is
            deterministic: there is no randomness, and the same parameters
            always draw the same line.
          </p>
          <p>
            A dune has a gentle windward slope and a steep slip face, but a sine
            wave is symmetrical. Following the sawtooth's Fourier series
            (amplitudes 1, ½, ⅓ at frequencies f, 2f, 3f) leans every crest to
            one side. The "Dunes" button loads that set.
          </p>
          <p>
            <Code>normalize</Code> keeps the aspect ratio, so amplitude is
            relative to the width: the larger it is, the steeper the waves.
          </p>
        </>
      ),
      params: [
        { name: "amplitude", body: "The height of the crests." },
        {
          name: "frequency",
          body: "Cycles across the whole width; at 0 the term is a constant that shifts the whole line up or down.",
        },
        {
          name: "phase",
          body: "A sideways shift, in radians. π/2 starts the wave on a crest at t = 0.",
        },
      ],
    },
    {
      id: "layered-star",
      name: "Layered star polygons",
      station:
        "Samarkand. {8/3} as the base, layered into an Islamic geometric star pattern.",
      eli5: "Space 8 dots round a circle, start at one and join every third dot: one stroke draws the whole star. Stack a few stars of different sizes and angles, and you have a pattern.",
      details: (
        <>
          <p>
            The star polygon {"{n/k}"}: n points round a circle, stepping k at a
            time. When n and k share no factor, one stroke visits every point
            before it returns; when they do, it returns early and the star is
            incomplete, so <Code>starPolygon</Code> throws a{" "}
            <Code>RangeError</Code>. Set an invalid pair in the preview to see
            the message. {"{n/k}"} and {"{n/(n − k)}"} are the same shape drawn
            the other way round.
          </p>
          <p>
            Each layer is <Code>starPolygon(n, k)</Code> scaled by its radius,
            then turned anticlockwise by θ with the 2D rotation matrix:
          </p>
          <ul className="list-disc space-y-1 ps-5">
            <li>
              <Code>x′ = x cos θ − y sin θ</Code>
            </li>
            <li>
              <Code>y′ = x sin θ + y cos θ</Code>
            </li>
          </ul>
          <p>
            <Code>concatPoints</Code> joins the layers into one open line. An
            open line gets no closing segment, so each layer repeats its first
            point at the end (n + 1 vertices); otherwise each layer's last edge
            would be replaced by the jump to the next. The dashed lines in the
            preview are those jumps: part of the design, to be dimmed later.
          </p>
        </>
      ),
      params: [
        { name: "n", body: "Points round the circle, at least 3." },
        {
          name: "k",
          body: "Points stepped each time, from 1 to n − 1, sharing no factor with n.",
        },
        { name: "radius", body: "This layer's radius, above 0." },
        {
          name: "rotation",
          body: "How far this layer is turned anticlockwise, in radians.",
        },
      ],
    },
    {
      id: "bezier",
      name: "Cubic Bézier curves",
      station: (
        <>
          Quanzhou (Zaitun). By his account, the harbour was full of great
          Chinese ships (<i>junks</i>); a few Bézier segments make one sail.
        </>
      ),
      eli5: "A line runs from one point to another, with two magnets pulling it aside on the way. The magnets are not on the line, but they decide how it bends.",
      details: (
        <>
          <p>
            One segment is set by 4 points: P0 and P3 are the start and end,
            which the curve always passes through; P1 and P2 are control points
            (hollow in the preview), which it usually does not. The formula is a
            weighted average of the four:
          </p>
          <p>
            <Code>
              B(u) = (1 − u)³ P0 + 3(1 − u)² u P1 + 3(1 − u) u² P2 + u³ P3
            </Code>
          </p>
          <p>
            The four weights always add up to 1; at u = 0 only P0 is left, at u
            = 1 only P3. Figma, CSS's <Code>cubic-bezier()</Code> and SVG's{" "}
            <Code>C</Code> command all use this formula.
          </p>
          <p>
            Joined segments must meet: each P0 must equal the previous P3, or a{" "}
            <Code>RangeError</Code> is thrown. In the preview, neighbouring
            segments share an anchor (filled), so they stay joined however you
            drag. The path's t is scaled to <Code>t × segment count</Code>: the
            whole part picks the segment and the fraction is u within it. At t =
            1 the segment number runs past the end, so it is clamped to the last
            segment, where u is exactly 1.
          </p>
          <p>
            Every segment gets an equal share of t whatever its length, so short
            segments get denser points; <Code>resample</Code> evens them out
            later. This preview skips <Code>normalize</Code>, so points stay
            where you drag them.
          </p>
        </>
      ),
      params: [
        {
          name: "segments",
          body: (
            <>
              A run of <Code>[P0, P1, P2, P3]</Code>, joined end to end. When
              the last end equals the first start, sample it with{" "}
              <Code>{"closed: true"}</Code>.
            </>
          ),
        },
      ],
    },
  ],
  preview: {
    spiral: { figure: "Preview of the Archimedean spiral" },
    sineWaves: {
      figure: "Preview of the summed sine waves",
      wavesLabel: "Waves",
      dunesLabel: "Dunes",
      componentLabel: "Wave",
    },
    layeredStar: {
      figure: "Preview of the layered star polygons",
      layerLabel: "Layer",
    },
    bezier: {
      figure: "Preview of the Bézier sail",
      hint: "Drag the filled anchors and the hollow control points.",
    },
  },
};

export default content;
