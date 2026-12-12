import { Code } from "@/app/lab/_components";
import type { Unit15Content } from "./types";

const content: Unit15Content = {
  intro: (
    <>
      The site's point cloud has no points of its own: the globe's land dots are
      the cloud. Leaving the globe, they spread out from the station in rings
      and gather onto the line; coming back, they run the other way. This page
      isolates that logic and swaps scroll for a slider, calling the same{" "}
      <Code>getDotMotion</Code>, <Code>moveDots</Code> and{" "}
      <Code>getLineMix</Code> the site does.
    </>
  ),
  demoCaption:
    "Drag to orbit. The first half of the slider breaks the globe into a cloud; the second gathers the cloud into a star and lights the line. Switch “Delay by distance” to see each dot keep its own time, or all move at once.",
  demoLabels: {
    progress: "Cloud",
    ripple: "Delay by distance",
  },
  steps: [
    {
      id: "same-dots",
      title:
        "One set of dots with three places: land, cloud and line. Leaving the globe only changes the target",
      done: true,
    },
    {
      id: "ripple",
      title: (
        <>
          Order a delay by distance from the station; <Code>getDrift</Code>{" "}
          gives each dot its own progress
        </>
      ),
      done: true,
    },
    {
      id: "merge",
      title:
        "More dots than line points: stack several on one point, and skip the dark jumps",
      done: true,
    },
    {
      id: "hand-over",
      title: "The dots gather first, then the line lights; the dots fade last",
      done: true,
    },
  ],
  concepts: [
    {
      title: "The cloud is the land dots",
      body: (
        <>
          Each dot of the cloud is a dot of the land. “Land” is its place on the
          sphere, “cloud” is the land plus a fixed random offset (
          <Code>createScatter</Code>, seeded, so every load is the same), and
          “line” is the point of the line it is given. Moving between the three
          is an interpolation between two targets: no second set of points, and
          no resampling to <Code>POINT_COUNT</Code>.
        </>
      ),
    },
    {
      title: "Ripple: each dot has its own delay",
      body: (
        <>
          <Code>createRipple</Code> sorts the land dots by distance from the
          station; the distance over the farthest distance is the delay (with a
          little jitter to break up the rings). The step's progress{" "}
          <Code>t</Code> becomes each dot's own progress:{" "}
          <Code>getDrift(t, delay)</Code> ={" "}
          <Code>smoothstep((t − delay × 0.6) / 0.4)</Code>. A dot with delay 0
          is there by <Code>t = 0.4</Code>, one with delay 1 only at{" "}
          <Code>t = 1</Code>, so the dots move in waves out from the station.
          With “Delay by distance” off, every delay is the same and the whole
          mass moves together.
        </>
      ),
    },
    {
      title: "Many dots, one point",
      body: (
        <>
          There are over eight thousand land dots and only{" "}
          <Code>POINT_COUNT</Code> points on the line, so several dots stack on
          each point. A dot remembers its <Code>along</Code> (distance rank ÷
          count, 0–1) and lands on point <Code>floor(along × points)</Code>:
          near dots on the early part of the line, far ones on the late part, in
          the order they set off.
        </>
      ),
    },
    {
      title: "Handing over from dots to line",
      body: (
        <>
          The dots fade over the last 20% of a step (
          <Code>LINE_HAND_OVER = 0.8</Code>) while the shape's line lights over
          the same stretch with <Code>smoothstep(t, 0.8, 1)</Code> (
          <Code>getLineMix</Code>): the dots arrive first, then the line shows.
          Both use max blending, so where they overlap the brighter wins and
          nothing adds up to white; the hand-over reads as one line growing out
          of the dots. Both fade by scaling their colour, not by opacity.
        </>
      ),
    },
    {
      title: "Nothing allocated, and no rewrite while still",
      body: (
        <>
          <Code>getDotMotion</Code> and <Code>moveDots</Code> write into objects
          and buffers the caller passes (<Code>out</Code> parameters), so a
          frame does not use <Code>new</Code>. The positions are rewritten only
          when the step's progress changes, so a held globe does not recompute
          eight thousand dots.
        </>
      ),
    },
  ],
  pitfalls: [
    {
      title: "Dots on the dark jumps",
      symptom:
        "In the finale, gathering into the RIHLA calligraphy, dots lined up along the connections between strokes, where the line is dark: it looked like a seam.",
      cause: (
        <>
          The calligraphy is one line of several strokes; the jumps between them
          are dimmed but still hold sample points. Dots were dealt out evenly
          over every point, so some landed on the jumps.
        </>
      ),
      fix: (
        <>
          Skip the points with <Code>dimming ≤ 0</Code> when gathering: the dots
          go to the lit points only, so the line's count is the number of lit
          points, not <Code>POINT_COUNT</Code>.
        </>
      ),
    },
  ],
  verifications: [
    {
      id: "ripple-from-station",
      body: "Drag through the first half: the dots spread out from Tangier in rings, not the whole globe swelling at once.",
    },
    {
      id: "ripple-off",
      body: "Turn “Delay by distance” off: every dot moves at once, which shows the delay comes from distance.",
    },
    {
      id: "gather",
      body: "Drag through the second half: the dots gather into the star, the dots arrive first and the line lights after; no dot is left off the line.",
    },
    {
      id: "one-set",
      body: "You can explain why the cloud and the globe are not two sets of points, and what that buys.",
    },
  ],
};

export default content;
