import { Code } from "@/app/lab/_components";
import type { Unit13Content } from "./types";

const content: Unit13Content = {
  intro: (
    <>
      <Code>LineMaterial</Code> measures width in one of two units: in pixels
      the line is equally thick near and far; with <Code>worldUnits</Code> it
      thins with distance. The site uses pixels on the globe and world units in
      the abstract space, and the switch must not stutter. This unit compares
      two ways to switch, and warms the shaders up with a warm-up render.
    </>
  ),
  demoCaption:
    "A line running from in front of the camera into the distance, with unit 12's max blending and Bloom. Above, switch between pixel width and world units.",
  demoLabels: {
    pixel: "Pixels",
    world: "World units",
  },
  steps: [
    {
      id: "compare",
      title: "Compare the two width modes near and far",
      done: true,
    },
    {
      id: "one-material",
      title: (
        <>
          The first way: change <Code>worldUnits</Code> on the one material, and
          record the switch in the Performance panel
        </>
      ),
      done: true,
    },
    {
      id: "two-materials",
      title: (
        <>
          The second way: keep two materials, and swap only{" "}
          <Code>line.material</Code>
        </>
      ),
      done: true,
    },
    {
      id: "warm-up",
      title:
        "While a cover hides the canvas, draw one frame with each material through the composer",
      done: true,
    },
    {
      id: "resize",
      title: "Resize the window and check both materials' widths",
      done: true,
    },
  ],
  concepts: [
    {
      title: "What the two widths mean",
      body: (
        <>
          In pixel mode <Code>linewidth</Code> is CSS pixels, pushed out in
          screen space, so the line is equally thick near and far. With{" "}
          <Code>worldUnits</Code> it is a length in the scene, pushed out in
          camera space before projection, so it thins with distance. The same
          number means different things, so <Code>linewidth</Code> changes with
          the mode.
        </>
      ),
    },
    {
      title: "worldUnits is a #define",
      body: (
        <>
          The setter adds or deletes <Code>defines.WORLD_UNITS</Code> and sets{" "}
          <Code>needsUpdate</Code> itself (LineMaterial.js 524–542). A different
          define is a different shader program, which must be compiled and
          linked.
        </>
      ),
    },
    {
      title: "Programs are cached per material",
      body: (
        <>
          Each material keeps its own <Code>programs</Code> Map keyed by{" "}
          <Code>programCacheKey</Code> (WebGLRenderer.js 2241–2275), released
          only when the material is disposed. So the ‘first way’ stalls only on
          the first switch to the other mode; switching back and forth reuses
          the program.
        </>
      ),
    },
    {
      title: "The wait lands on getProgramInfoLog",
      body: (
        <>
          three hands the shader to the browser and does not wait; the browser
          compiles it in the background. Only when three first asks &lsquo;is it
          done, any errors?&rsquo;, by calling <Code>getProgramInfoLog</Code>,
          does the main thread have to stop and wait. So the stall in
          Performance is counted in that function; by the time three asks{" "}
          <Code>getProgramParameter</Code> it is done, and that takes only 0.6
          ms.
        </>
      ),
    },
    {
      title: "Warm-up timing",
      body: (
        <>
          In every frame our <Code>useFrame</Code> runs first, then the composer
          draws (its priority is 1, after the default 0). So a material put on
          in one frame is drawn in that same frame; when our{" "}
          <Code>useFrame</Code> runs in the next frame, it has been drawn and
          its shader compiled. The steps: frame 1 puts on pixel, frame 2 world,
          frame 3 goes back to the chosen mode and says the cover can lift.
        </>
      ),
    },
    {
      title: "The cover only hides",
      body: (
        <>
          The compile cost does not go away; it moves from the first click to
          loading. Each material must really be drawn: an object with{" "}
          <Code>visible = false</Code> is skipped and never compiled, so draw as
          usual and cover it. The cover also sits over the buttons, so no switch
          interrupts the warm-up.
        </>
      ),
    },
    {
      title: "World units do not use resolution",
      body: (
        <>
          Pixel mode uses <Code>offset /= resolution.y</Code> to turn pixels
          into clip space, so it must be updated. The world-units vertex and
          fragment branches use camera-space distances only; updating just the
          pixel material leaves the world line unchanged. Both are still
          updated: it costs little and does not rely on the shader&apos;s
          internals.
        </>
      ),
    },
    {
      title: "Measured",
      body: "With 4x CPU slowdown: the first switch to world in the ‘first way’ spent 47.5 ms in getProgramInfoLog; the fixed ‘second way’ 11 ms the first time and 0 after; with warm-up, 27.9 ms in all during loading (Bloom included) and 0 for switches after the cover lifts. The gap between 47.5 and 11 may come from Chrome's on-disk shader cache, so repeat runs on a desktop read low; first-load numbers on a phone wait for unit 16.",
    },
  ],
  pitfalls: [
    {
      title: "Bottom-up cannot find compileShader",
      symptom: (
        <>
          Searching Bottom-up for <Code>compileShader</Code> or{" "}
          <Code>linkProgram</Code> finds nothing, or shows only one Pointer row.
        </>
      ),
      cause:
        "An item on the Interactions track was selected, and Bottom-up lists only that item; Chrome also does not list native WebGL calls by default, so their time is counted in the JS function that calls them.",
      fix: (
        <>
          Drag a range on the Main track and search for three&apos;s functions (
          <Code>getProgram</Code>, <Code>getUniforms</Code>) or the first
          blocking query, <Code>getProgramInfoLog</Code>. Select only the
          stretch being compared, or the numbers cover the whole recording.
        </>
      ),
    },
  ],
  verifications: [
    {
      id: "no-long-task",
      body: "Switching shows no long task from shader compiling in the Performance panel.",
    },
    {
      id: "resize",
      body: "After resizing the window, both materials draw the right width.",
    },
  ],
};

export default content;
