import { Code } from "@/app/lab/_components";
import type { Unit09Content } from "./types";

const content: Unit09Content = {
  intro: (
    <>
      Draws a line with real width using <Code>Line2</Code>, and writes unit
      08&apos;s morph into its existing buffers every frame, without rebuilding
      them or making garbage.
    </>
  ),
  demoCaption:
    "Unit 08's circle and star {8/3}, drawn as a thick Line2 and morphing back and forth on its own. The switch shows the wrong way, calling setPositions() every frame.",
  demoLabels: {
    rebuildEveryFrame: "setPositions() every frame",
  },
  steps: [
    {
      id: "build",
      title: (
        <>
          Build <Code>Line2</Code>, <Code>LineGeometry</Code> and{" "}
          <Code>LineMaterial</Code> in <Code>useMemo</Code>, mount them with{" "}
          <Code>&lt;primitive&gt;</Code>, and call <Code>setColors()</Code> at
          set-up
        </>
      ),
      done: true,
    },
    {
      id: "write",
      title: (
        <>
          In <Code>useFrame</Code>, write the morph into the existing{" "}
          <Code>instanceStart</Code> / <Code>instanceEnd</Code> buffer and set{" "}
          <Code>needsUpdate</Code>
        </>
      ),
      done: true,
    },
    {
      id: "resolution",
      title: (
        <>
          Update the material&apos;s <Code>resolution</Code> when the window is
          resized
        </>
      ),
      done: true,
    },
    {
      id: "compare",
      title: (
        <>
          The wrong way: call <Code>setPositions()</Code> every frame, and
          compare the two memory profiles in the Performance panel
        </>
      ),
      done: true,
    },
  ],
  interleaved: {
    title: "instanceStart and instanceEnd: one array, read two ways",
    intro: (
      <>
        <Code>setPositions()</Code> builds <strong>one</strong>{" "}
        <Code>InstancedInterleavedBuffer</Code> (stride 6), then two{" "}
        <Code>InterleavedBufferAttribute</Code>s pointing at it, differing only
        in offset: <Code>instanceStart</Code> reads three floats from slot 0 of
        each segment, <Code>instanceEnd</Code> three from slot 3. An attribute
        holds no numbers of its own; it only records which memory, where to
        start and how far to step.
      </>
    ),
    diagramLabels: {
      caption:
        "Each block is one point's xyz (three floats), numbered by its indices in the array. P1 and P2 are each written twice: once as one segment's end, once as the next one's start.",
      segment: "Segment",
      start: "start",
      end: "end",
    },
    points: [
      {
        title: "Why changing it once changes both",
        body: "The two read different slots of the same array. The code writes the shared buffer, not either attribute.",
      },
      {
        title: "An everyday picture: one itinerary, two assistants",
        body: "Each row of the itinerary is one leg, with a 'from' column and a 'to' column. Assistant A (instanceStart) only reads 'from', assistant B (instanceEnd) only reads 'to'; neither keeps a copy, both look at the same sheet. Rub out one entry and both see the change next time they look. Calling out 'the sheet has changed, send the driver a fresh copy' is needsUpdate; the driver is the GPU, and with one sheet, you call it once.",
      },
      {
        title:
          "One leg's end matches the next one's start because you wrote it twice",
        body: "The sheet does not copy a row's 'to' into the next row's 'from'; the transcribing loop writes the same point into both slots. Change only one and a gap opens between the two segments.",
      },
      {
        title: "Why store it twice: the rule of instancing",
        body: (
          <>
            The GPU draws the 8-vertex template quad N times, and draw i can
            only see record i, not its neighbours, so each segment has to carry
            both its ends. The duplication is the price; the reward is N
            segments in one draw call. Set <Code>needsUpdate</Code> once on the
            shared buffer (set on an attribute, it is handed on to its{" "}
            <Code>data</Code> anyway). The colours,{" "}
            <Code>instanceColorStart</Code> / <Code>instanceColorEnd</Code>, are
            built the same way over a buffer of their own.
          </>
        ),
      },
    ],
  },
  measurements: {
    title: "Measured: writing the buffer against setPositions() every frame",
    intro: (
      <>
        Ten seconds each in the Chrome DevTools Performance panel, with Memory
        ticked, the switch off and then on. The GC count comes from searching
        for &ldquo;GC&rdquo; with <Code>Ctrl + F</Code>; the time for each kind
        of GC from the Bottom-up tab.
      </>
    ),
    background: [
      {
        title: "GC (garbage collection)",
        body: "An object nothing points to any more is garbage, and the engine reclaims it by itself. It does so on the main thread, and the program waits; at 60 fps a frame has 16.7 ms, so a collection of a few milliseconds can drop one. Code that runs every frame should make no garbage.",
      },
      {
        title: "GC as a restaurant clearing plates",
        body: (
          <>
            A <Code>new Float32Array</Code> every frame is a diner ordering a
            fresh dish every minute and leaving the empty plates on the table. A{" "}
            <strong>Minor GC</strong> is the waiter clearing the plates just
            finished: often, but quickly. A <strong>Major GC</strong> is the
            clean-up at closing time: the whole restaurant, more slowly, and the
            program waits while it happens. The <strong>C++ GC</strong> clears a
            different kind of plate: the DOM and WebGL buffers the browser
            manages in C++.
          </>
        ),
      },
    ],
    caption: "Memory and GC figures for both ways over a ten-second recording",
    columns: {
      metric: "Measure",
      writeBuffer: "Writing the buffer",
      rebuildEveryFrame: "setPositions() every frame",
    },
    metrics: {
      heapRange: "JS heap range",
      heapDrops: "Clear drops in the heap",
      scripting: "Scripting (ms)",
      system: "System (ms)",
      gcMatches: "Matches for “GC”",
      minorGc: "Minor GC (ms)",
      majorGc: "Major GC (ms)",
      cppGc: "C++ GC (ms)",
      gcTotal: "GC in all (ms)",
    },
    points: [
      {
        title: "About 19 times the GC time, and a Major GC appears",
        body: "The right way spent 1.1 ms on Minor GC in ten seconds; the wrong way 20.7 ms in all, adding Major GC and C++ GC. Scripting rose by nearly half (333 → 492 ms), which includes setPositions working out the bounding box and sphere again every frame.",
      },
      {
        title:
          "The C++ GC most likely comes from a new WebGL buffer every frame",
        body: "Once setPositions swaps in new attributes, three creates a new WebGLBuffer for them. Those are objects Blink manages in C++, collected by the C++ GC (Oilpan) rather than V8. The right way never creates a buffer, so none appears.",
      },
      {
        title:
          "The heap graph understates allocation, and its scale is magnified",
        body: "The wrong way allocates about 18 KB a frame, over 1 MB a second at 60 fps, but Minor GCs clear the young generation so often that only a few large drops show. The graph spans only about 1 MB, so even the right way climbs slowly, from the small per-frame allocations of R3F, three and the browser extensions; compare slopes and drops, not a single graph.",
      },
      {
        title: "What skews the figures",
        body: "Matches for “GC” include every event with GC in its name, so they only compare. Extensions (translation, Grammarly, DevTools) run in the same page and push the figures up; for cleaner numbers, record in a private window.",
      },
    ],
  },
  concepts: [
    {
      title: "WebGL lines are mostly stuck at 1px",
      body: (
        <>
          Most platforms ignore <Code>lineWidth</Code>. <Code>Line2</Code> draws
          each segment as a quad facing the screen, its width worked out in the
          shader, so it can be any width; which is also why it needs the canvas
          size, and <Code>LineMaterial</Code> needs <Code>resolution</Code>.
        </>
      ),
    },
    {
      title: "The morph and the drawing format live in two arrays",
      body: (
        <>
          Output holds three floats per point and describes the shape itself;
          the lerp writes only there, once per point. The segment buffer holds
          six floats per segment, the format <Code>Line2</Code> draws from, and
          is transcribed from output. Segment i runs from point i to point i +
          1, and the last wraps back to point 0 with <Code>(i + 1) % N</Code>,
          so the closing segment is part of the loop. The{" "}
          <Code>&lt;points&gt;</Code> to come can read the same output as it is.
        </>
      ),
    },
    {
      title: "Line2 has no loop mode",
      body: (
        <>
          N points draw only N − 1 segments. Repeating the first point at the
          end at set-up (<Code>set</Code> with <Code>subarray(0, 3)</Code>)
          makes <Code>setPositions</Code> build a buffer of N segments;{" "}
          <Code>setColors</Code> needs N + 1 colours too, the same length as the
          positions.
        </>
      ),
    },
    {
      title: "setPositions() builds a new buffer every time",
      body: (
        <>
          It allocates a new <Code>Float32Array</Code>, buffer and attributes,
          and the GPU has to allocate again too. Called every frame, the memory
          graph turns into a saw, and each collection can stall a frame. The
          right way only writes the contents and sets <Code>needsUpdate</Code>,
          and three then updates the existing GPU buffer with{" "}
          <Code>bufferSubData</Code>.
        </>
      ),
    },
    {
      title: "No subarray inside the per-frame loop",
      body: (
        <>
          <Code>subarray</Code> copies nothing, but makes a new view object
          every call. 512 segments × 2 is 1,024 small objects a frame, exactly
          the garbage this unit is about. Write by index in the loop; at set-up
          it is fine.
        </>
      ),
    },
    {
      title: "Objects given through <primitive> are yours to dispose",
      body: (
        <>
          R3F only frees the geometry and materials it built from JSX. Anything
          handed to it with <Code>&lt;primitive&gt;</Code> needs{" "}
          <Code>dispose()</Code> in a <Code>useEffect</Code> cleanup. Keep the
          effect that updates <Code>resolution</Code>, which depends on{" "}
          <Code>size</Code>, apart from the one that disposes, or every resize
          frees the material first.
        </>
      ),
    },
    {
      title: "Which imports, which packages",
      body: (
        <>
          Import from <Code>three/addons/lines/*.js</Code>, typed by{" "}
          <Code>@types/three</Code>; auto-import will not suggest wildcard
          paths, but once written the types are complete. No{" "}
          <Code>three-stdlib</Code>: it is a separate implementation, and mixed
          with three&apos;s classes of the same name, <Code>instanceof</Code>{" "}
          fails. No drei <Code>&lt;Line&gt;</Code> either: it rebuilds the
          geometry whenever <Code>points</Code> changes, and only updates{" "}
          <Code>resolution</Code> on its own material.
        </>
      ),
    },
    {
      title: "A shape that keeps changing keeps a stale bounding sphere",
      body: (
        <>
          three checks whether an object is on screen against a cached bounding
          sphere. Writing into the buffer does not update it, so set{" "}
          <Code>frustumCulled = false</Code>.
        </>
      ),
    },
  ],
  pitfalls: [
    {
      title: "Writing to attributes.position leaves the line still",
      symptom:
        "The array changed in useFrame, and the line did not move at all.",
      cause: (
        <>
          A <Code>LineGeometry</Code>&apos;s <Code>position</Code> is the
          template quad every segment shares (8 vertices), not the line&apos;s
          data.
        </>
      ),
      fix: (
        <>
          Write to <Code>instanceStart.data.array</Code>, the shared buffer with
          a stride of 6.
        </>
      ),
    },
    {
      title: "Writing past the end of the array raises nothing",
      symptom:
        "The three lines meant to close the loop were there, and the seam still stayed open.",
      cause: (
        <>
          Index <Code>POINT_COUNT * 6</Code> is past the end. A typed array
          neither throws nor grows when written out of range; the write is
          simply dropped.
        </>
      ),
      fix: (
        <>
          Loop over segments, wrap the end with{" "}
          <Code>(i + 1) % POINT_COUNT</Code>, and the closing segment is part of
          the loop.
        </>
      ),
    },
    {
      title: "Only each segment's start was written",
      symptom: "Every point of the star trailed a line back to the circle.",
      cause:
        "The loop wrote the first three slots of each segment; the end, in the last three, stayed on the circle from set-up.",
      fix: "Fill all six slots: the start from point i, the end from point i + 1.",
    },
    {
      title: "The colour array held a single RGB",
      symptom:
        "Only the first segment had a colour; the rest could not be seen.",
      cause: (
        <>
          <Code>setColors</Code> sizes its buffer from what it is given; vertex
          colours are multiplied by the material&apos;s white, so segments with
          no data turn black, which vanishes on a dark background.
        </>
      ),
      fix: "Give every point an RGB, the same length as the positions.",
    },
    {
      title: "After the wrong way, the animation froze",
      symptom:
        "With setPositions() every frame on for a few seconds and then off, the line stayed in the shape it had at that moment.",
      cause: (
        <>
          <Code>setPositions()</Code> swaps in a new buffer every time, but{" "}
          <Code>useMemo</Code> kept the one from set-up. Once switched off,
          every frame wrote to the old buffer and set <Code>needsUpdate</Code>,
          yet no attribute read it any more: a stale reference, with no error.
        </>
      ),
      fix: (
        <>
          Keep no reference: each frame, <Code>getSegmentBuffer(geometry)</Code>{" "}
          asks the geometry for the buffer it uses now, so the fact lives in one
          place only. The lookup is a few property reads and allocates nothing.
        </>
      ),
    },
  ],
  verifications: [
    {
      id: "gc",
      body: "A 10-second recording in the DevTools Performance panel shows no clear saw in the memory graph, the mark of frequent garbage collection.",
    },
    {
      id: "resize",
      body: "After resizing the window, the line is still the right width.",
    },
    {
      id: "compare",
      body: "The wrong way (setPositions() every frame) gives a clearly different memory graph from the right way.",
    },
  ],
};

export default content;
