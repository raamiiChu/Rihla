import { Code } from "@/app/lab/_components";
import type { PatternsContent } from "./types";

const content: PatternsContent = {
  title: "Design patterns",
  intro:
    "The design patterns this project actually uses. Each starts in plain words, then covers how it works here and what goes wrong without it, and ends with the files to look at. New ones are added as they turn up.",
  contentsLabel: "Contents",
  labels: {
    eli5: "In plain words",
    details: "In detail",
    inProject: "In this project",
    labUnits: "Lab units",
    related: "Related: ",
  },
  patterns: [
    {
      id: "pipeline",
      name: "Pipeline",
      eli5: "Like a production line: each station does one job and passes the work on. To swap a station, you don't have to take the whole line apart.",
      details: (
        <>
          <p>
            The morph runs as <Code>sampleCurve</Code> → <Code>resample</Code> →{" "}
            <Code>normalize</Code> → <Code>align</Code>. Every step takes points
            and returns points, and each one is tested on its own.
          </p>
          <p>
            <Code>sampleCurve</Code> and <Code>resample</Code> show the split.{" "}
            <Code>sampleCurve</Code> only turns a function into points that are
            dense enough: evenly spaced in t, but not in arc length (a spiral
            comes out crowded at the centre). Evening out the spacing is left to{" "}
            <Code>resample</Code>, which does not care where the points came
            from and measures only the polyline's actual length.
          </p>
          <p>
            The order matters too. <Code>normalize</Code> changes only
            coordinates and <Code>align</Code> only order, but{" "}
            <Code>align</Code> compares distances: with two shapes of different
            size and position, the offset swamps everything else. So centring
            and scaling come before aligning the start.
          </p>
        </>
      ),
      inProject: [
        {
          where: "src/lib/morph/",
          body: "resample, normalize, align and concatPoints, each in its own file with its own tests.",
        },
        {
          where: "src/data/shapes.ts, src/lib/morph/normalize.ts",
          body: (
            <>
              <Code>getNormalization</Code> works out what{" "}
              <Code>normalize</Code> does (the centre and the scale) apart from
              applying it. That lets the Maldives&apos; islands go through the
              very same change as the waves they sit beside, instead of being
              normalised on their own and drifting off their place.
            </>
          ),
        },
        {
          where: "scripts/lib/glyph.ts",
          body: (
            <>
              <Code>buildGlyph</Code>: split contours → sample along each path →
              union → sort right to left → join → resample → centre and scale →
              flip Y and round.
            </>
          ),
        },
      ],
      related: ["canonical-format", "functional-core"],
    },
    {
      id: "canonical-format",
      name: "Canonical data model",
      eli5: "Like fitting every plug with the same travel adaptor: however many kinds of plug there are, you only need one kind of socket.",
      details: (
        <>
          <p>
            Maths curves, star polygons and calligraphy outlines start out
            nothing alike, but all of them become the same format before the
            morph: a <Code>Float32Array</Code> of{" "}
            <Code>[x0, y0, z0, x1, y1, z1, ...]</Code>. Nothing downstream (
            <Code>resample</Code>, <Code>align</Code>, the line component) needs
            to know where the points came from.
          </p>
          <p>
            A new kind of source needs only a converter to points; nothing else
            changes. It is a <Code>Float32Array</Code> rather than{" "}
            <Code>{"{ x, y, z }[]"}</Code> because it goes straight into a GPU
            buffer and creates no swarm of small objects.
          </p>
        </>
      ),
      inProject: [
        {
          where: "src/lib/shapes/curves.ts",
          body: (
            <>
              <Code>sampleCurve</Code> turns any <Code>ParametricCurve</Code>{" "}
              into this format.
            </>
          ),
        },
        {
          where: "src/lib/shapes/star.ts",
          body: (
            <>
              <Code>starPolygon</Code> returns vertices directly, with no need
              for <Code>sampleCurve</Code>.
            </>
          ),
        },
        {
          where: "src/data/glyphs/*.json",
          body: (
            <>
              JSON holds plain arrays only, so the points are read back with{" "}
              <Code>new Float32Array(json.points)</Code>.
            </>
          ),
        },
      ],
      related: ["pipeline", "factory-closure"],
    },
    {
      id: "factory-closure",
      name: "Factory function and closure",
      eli5: "Like having a mould made to order: its specification is checked when it is made, and after that every bit of material you put in comes out the same shape.",
      details: (
        <>
          <p>
            <Code>{"archimedeanSpiral({ turns, innerRadius })"}</Code> does not
            return points; it returns a function <Code>{"(t) => Vec3"}</Code>.
            That function remembers the options it was made with, which is what
            a closure is.
          </p>
          <p>
            The options are checked once, when the curve is made, so a bad one
            throws a <Code>RangeError</Code> straight away rather than at
            sampling time. Every curve has the same type,{" "}
            <Code>ParametricCurve</Code>, so <Code>sampleCurve</Code> takes any
            of them without knowing whether it is a spiral or a wave.
          </p>
        </>
      ),
      inProject: [
        {
          where: "src/lib/shapes/curves.ts",
          body: (
            <>
              <Code>archimedeanSpiral</Code>, <Code>sineWaves</Code>,{" "}
              <Code>cubicBezierPath</Code>, <Code>circle</Code> and{" "}
              <Code>functionGraph</Code> all return a{" "}
              <Code>ParametricCurve</Code>.
            </>
          ),
        },
      ],
      related: ["canonical-format", "illegal-states"],
    },
    {
      id: "functional-core",
      name: "Functional core, imperative shell",
      eli5: "Like a chef and the front of house: the chef only turns ingredients into dishes, and the same ingredients always make the same dish. Fetching ingredients and serving are someone else's job. To taste a dish, you don't need to open the restaurant.",
      details: (
        <>
          <p>
            The logic is written as pure functions (the core): the same input
            always gives the same output, with no files, DOM or scene graph
            involved. The parts that touch the outside world (the shell) stay as
            thin as possible, only bringing data in and sending results out.
          </p>
          <p>
            Tests then just prepare an input and check the output, with no
            temporary files or mock three objects. The shell holds almost no
            logic, so it hardly needs testing.
          </p>
        </>
      ),
      inProject: [
        {
          where: "scripts/lib/glyph.ts",
          body: (
            <>
              Core: <Code>buildGlyph</Code> takes SVG paths and returns{" "}
              <Code>GlyphData</Code>; its tests never touch the disk.
            </>
          ),
        },
        {
          where: "scripts/build-glyphs.ts",
          body: "Shell: reads the font, lays out the text, writes the JSON.",
        },
        {
          where: "src/lib/camera/rail.ts",
          body: (
            <>
              Core: <Code>getCameraState</Code> only works out the camera's
              state; applying it to the real camera is the component's job in{" "}
              <Code>useFrame</Code>.
            </>
          ),
        },
        {
          where: "src/app/_components/Scene/VisibleLine.tsx",
          body: (
            <>
              Shell: each frame chains pure functions (
              <Code>getLineTransition</Code> → <Code>getLineMix</Code> →{" "}
              <Code>samplePathAhead</Code> → <Code>writeSegments</Code>). It
              only reads the store, sets <Code>instanceCount</Code> and{" "}
              <Code>needsUpdate</Code>, and scales the material&apos;s colour.
            </>
          ),
        },
        {
          where: "src/app/_components/StationNav.tsx",
          body: (
            <>
              Shell on the DOM side: the core <Code>getNavFill</Code> turns
              progress into how far the line is filled; the component only
              subscribes to the store and writes the result to the
              element&apos;s <Code>inlineSize</Code>.
            </>
          ),
        },
      ],
      related: ["pipeline", "out-parameter"],
    },
    {
      id: "single-source",
      name: "Single source of truth",
      eli5: "Like a family sharing one calendar: if everyone reads the same one, nobody gets the date wrong.",
      details: (
        <>
          <p>
            Each station's progress range is written only in{" "}
            <Code>timeline.ts</Code>, and only as relative weights,{" "}
            <Code>{"{ id, flight, dwell }"}</Code>; a pure function works out
            the boundaries. The camera, <Code>stationIndex</Code>, SKIP and the
            text layer all read the result, and no module keeps its own copy of
            the numbers.
          </p>
          <p>
            With two copies, changing one quietly puts the other out, so the
            button lands somewhere other than where the text appears. Station
            data is always looked up by id, never by index, so adding a station
            does not shift everything after it.
          </p>
        </>
      ),
      inProject: [
        {
          where: "src/data/timeline.ts",
          body: (
            <>
              <Code>STATION_WEIGHTS</Code> is the only place the order of
              stations is written. <Code>STATION_LANDINGS</Code>, where SKIP and
              the navigation land, is worked out once from each dwell sequence
              rather than written as numbers, so it moves with the sequence and
              both buttons land in the same place.
            </>
          ),
        },
        {
          where: "src/lib/timeline/stations.ts",
          body: (
            <>
              <Code>buildStationRanges</Code> turns the weights into boundaries.
            </>
          ),
        },
        {
          where: "src/stores/scroll.ts",
          body: (
            <>
              <Code>stationIndex</Code> comes from <Code>getStationIndex</Code>{" "}
              over the same ranges.
            </>
          ),
        },
        {
          where: "src/data/route.ts",
          body: (
            <>
              Each place&apos;s coordinates are written once:{" "}
              <Code>WAYPOINTS</Code> holds the waypoints, and the stations&apos;
              towns come from <Code>STOPS</Code>, so a town visited four times
              is still one entry.
            </>
          ),
        },
        {
          where: "src/app/_utils/stationStyle.ts",
          body: (
            <>
              Each station&apos;s colours are written only in <Code>STOPS</Code>
              , for the scene and the DOM alike. <Code>getStationStyle</Code>{" "}
              turns a palette into CSS variables, so the narration and the
              station nav never carry colour codes of their own.
            </>
          ),
        },
        {
          where: "src/lib/timeline/reduced.ts",
          body: (
            <>
              A second version made from the first, not written beside it:{" "}
              <Code>buildReducedRanges</Code> and{" "}
              <Code>compileReducedDwell</Code> turn <Code>STATION_RANGES</Code>{" "}
              and each dwell sequence into the reduced-motion ones, so a change
              to a weight or a sequence moves both modes together.
            </>
          ),
        },
      ],
      related: ["derived-selector", "illegal-states"],
    },
    {
      id: "illegal-states",
      name: "Make illegal states unrepresentable",
      eli5: "Like a socket shaped so the wrong plug won't go in: you don't have to switch on to find out it was the wrong one.",
      details: (
        <>
          <p>
            A mistake the types can stop is not left for a runtime check. "The
            list must not be empty" becomes a non-empty tuple,{" "}
            <Code>{"readonly [T, ...T[]]"}</Code>: an empty array fails{" "}
            <Code>tsc</Code>, and the function needs no check of its own. Such
            guarantees are tested with <Code>@ts-expect-error</Code>, and only
            count once <Code>tsc</Code> passes, as Vitest does not type check.
          </p>
          <p>
            The other side is making a state say what it means. The store's
            initial <Code>progress</Code> is 0, but "at the start" and "not
            known yet" are different situations, so <Code>isSynced</Code> tells
            them apart instead of guessing from 0.
          </p>
        </>
      ),
      inProject: [
        {
          where: "src/lib/timeline/dwell.ts",
          body: (
            <>
              <Code>DwellSequence</Code>&apos;s <Code>steps</Code> is a
              non-empty tuple, and each step carries its own weight, so states
              and weights cannot fall out of step.
            </>
          ),
        },
        {
          where: "src/lib/shapes/curves.ts, star.ts",
          body: (
            <>
              The list parameters of <Code>sineWaves</Code>,{" "}
              <Code>cubicBezierPath</Code> and <Code>layeredStar</Code> are all
              non-empty tuples.
            </>
          ),
        },
        {
          where: "src/lib/line/mix.ts",
          body: (
            <>
              <Code>LineMix</Code>&apos;s <Code>source</Code> is{" "}
              <Code>LitState | null</Code>, so it cannot be set to{" "}
              <Code>"cloud"</Code>. The type predicate <Code>isLit</Code>{" "}
              (returning <Code>state is LitState</Code>) tells TypeScript what a
              passed check means, so no <Code>as</Code> is needed.
            </>
          ),
        },
        {
          where: "src/stores/scroll.ts",
          body: (
            <>
              <Code>isSynced</Code> stays <Code>false</Code> until Lenis first
              writes a position.
            </>
          ),
        },
        {
          where: "src/data/route.ts",
          body: (
            <>
              <Code>Visit</Code> is{" "}
              <Code>{"{ station: StationId } | { place: PlaceId }"}</Code>, so a
              waypoint cannot be marked as a station, while a station&apos;s
              town passed again is a plain <Code>{"{ place }"}</Code>. The type
              predicate <Code>isStationId</Code> lets{" "}
              <Code>getPlaceCoordinates</Code> index <Code>STOPS</Code> without{" "}
              <Code>as</Code>.
            </>
          ),
        },
      ],
      related: ["factory-closure", "single-source"],
    },
    {
      id: "out-parameter",
      name: "Out parameter (reusing objects)",
      eli5: "Like carrying your own cup: every drink goes in the same one, instead of a new paper cup each time and a bin full of them by the end.",
      details: (
        <>
          <p>
            A function called every frame creates no new objects: it writes into
            an <Code>out</Code> the caller provides, and its scratch vectors
            live at module level and are reused. At 60 frames a second, a few
            objects a frame is hundreds a second, and when garbage collection
            kicks in, the picture stutters.
          </p>
          <p>
            <Code>out</Code> is required, with no default: a default parameter
            is evaluated on every call, which would still create an object each
            frame. Functions that run once at load time (such as{" "}
            <Code>sampleCurve</Code>) return new objects as usual, since
            readability matters more there.
          </p>
          <p>
            Strictly, this breaks purity: a pure function changes nothing
            outside itself, and writing into <Code>out</Code> changes the
            caller&apos;s object. The project&apos;s &quot;pure&quot; is looser:
            the result depends only on the arguments, nothing touches React or
            the scene graph, and the one side effect is the documented{" "}
            <Code>out</Code>. Tests stay as easy: make an <Code>out</Code>,
            call, look inside. A function that builds a new array and fills it
            (such as <Code>placePoints</Code>) is still strictly pure, since
            nobody outside can see the change.
          </p>
          <p>
            Watch out for aliasing (two names for the same data): never pass the
            same array as both the thing to read and the <Code>out</Code> to
            write. It is like copying from a sheet of paper onto that same
            sheet: the words you have not read yet get written over.{" "}
            <Code>writeSegments(points, closed, points)</Code> overwrites points
            it still needs while writing the very first segment. A function that
            returns a new array never runs into this, as it always writes on a
            fresh sheet. So give each buffer one job: either it is read from, or
            it is the <Code>out</Code>.
          </p>
        </>
      ),
      inProject: [
        {
          where: "src/lib/camera/rail.ts",
          body: (
            <>
              <Code>getCameraState(progress, lut, out)</Code>, and module-level
              scratch vectors such as <Code>_next</Code>.
            </>
          ),
        },
        {
          where: "src/lib/line/",
          body: (
            <>
              Three kinds of <Code>out</Code>: <Code>samplePathAhead</Code>{" "}
              fills a <Code>Float32Array</Code>, <Code>getLineMix</Code> a small
              object, and <Code>writeSegments</Code> writes straight into{" "}
              <Code>Line2</Code>&apos;s existing segment buffer.
            </>
          ),
        },
        {
          where: "src/app/_components/Scene/VisibleLine.tsx",
          body: (
            <>
              The caller&apos;s side: <Code>_transition</Code>,{" "}
              <Code>_mix</Code>, <Code>_pathPoints</Code> and{" "}
              <Code>_color</Code> are made once at module level and passed in
              every frame.
            </>
          ),
        },
        {
          where: "src/app/_components/Scene/GlobePoints.tsx",
          body: (
            <>
              The same caller&apos;s side, plus a way to skip the write:{" "}
              <Code>getDotMotion</Code> fills <Code>_motion</Code> and{" "}
              <Code>moveDots</Code> fills the position buffer, but a{" "}
              <Code>written</Code> ref remembers the last step and progress they
              were written for, so a still globe does not rewrite 8,652 dots
              every frame.
            </>
          ),
        },
        {
          where: "src/app/lab/(details)/09/_components/Scene/FatLine.tsx",
          body: (
            <>
              Lab unit 09's thick line, by the same rule: it writes into the
              existing <Code>instanceStart</Code> buffer every frame, rather
              than calling <Code>setPositions()</Code>, which rebuilds it.
            </>
          ),
        },
        {
          where: "src/lib/camera/reduced.ts",
          body: (
            <>
              One <Code>out</Code> carrying two results:{" "}
              <Code>getReducedRail</Code> writes <Code>railProgress</Code> and{" "}
              <Code>opacity</Code> into the object it is given.{" "}
              <Code>RailCamera</Code> and <Code>ReducedFade</Code> each keep
              their own at module level, so neither allocates a frame.
            </>
          ),
        },
      ],
      related: ["lookup-table", "functional-core"],
    },
    {
      id: "lookup-table",
      name: "Lookup table (precomputing)",
      eli5: "Like learning your times tables before the exam: in the exam you just recall them, instead of working each one out.",
      details: (
        <>
          <p>
            At start-up, the camera rail is sampled densely, and the position,
            tangent and up vector are stored in one <Code>Float32Array</Code>.
            Each frame finds two neighbouring entries and interpolates between
            them, without calling <Code>getPointAt</Code>.
          </p>
          <p>
            The expensive, step-by-step work (parallel transport and levelling)
            is all done while building the table, and{" "}
            <Code>getCameraState</Code> knows nothing about it. The cost is
            memory, and precision depends on the number of samples, which is why
            levelling's rate goes by arc length: the result does not change with
            the sample count.
          </p>
        </>
      ),
      inProject: [
        {
          where: "src/lib/camera/rail.ts",
          body: (
            <>
              Building and reading the table: <Code>readRailAt</Code> reads one
              field of a <Code>RailLUT</Code> at any <Code>u</Code>, and both{" "}
              <Code>getCameraState</Code> and <Code>samplePathAhead</Code> go
              through it.
            </>
          ),
        },
        {
          where: "src/data/rail.ts",
          body: "The rail's control points and the built table.",
        },
        {
          where: "src/data/line.ts",
          body: (
            <>
              Precomputing without a table: <Code>STATION_WORLD_SHAPES</Code>{" "}
              places each shape (<Code>placePoints</Code>) and works out its
              jump dimming (<Code>getSegmentDimming</Code>) once at load, so a
              frame only copies the result.
            </>
          ),
        },
      ],
      related: ["out-parameter", "functional-core"],
    },
    {
      id: "derived-selector",
      name: "Deriving data in a selector",
      eli5: "Like signing up for arrival alerts rather than your GPS position every second: the position keeps changing, but you are only woken when you arrive.",
      details: (
        <>
          <p>
            <Code>progress</Code> changes every frame, so a component subscribed
            to it would re-render every frame. Instead, the selector turns it
            into a value that rarely changes; zustand compares the selector's
            result with <Code>Object.is</Code> and re-renders only when it
            differs.
          </p>
          <p>
            The selector is also where "not known yet" is handled: before the
            first sync it returns <Code>null</Code>, the same path as "no next
            station", and <Code>AnimatePresence</Code> takes it from there. Code
            that really needs <Code>progress</Code> every frame (
            <Code>useFrame</Code>) reads it with <Code>getState()</Code> and
            does not subscribe at all. DOM that has to follow it every frame
            subscribes outside React instead:{" "}
            <Code>useScrollStore.subscribe</Code> in an effect, writing the
            style through a ref (a transient update), so nothing re-renders.
          </p>
        </>
      ),
      inProject: [
        {
          where: "src/app/_components/SkipButton.tsx",
          body: (
            <>
              The selector returns the next landing&apos;s progress, which
              changes only when a landing is passed. A second selector,{" "}
              <Code>isFinale</Code>, turns progress into a boolean that flips
              only when the last station&apos;s dwell begins, so the same button
              swaps its label between &quot;Next stop&quot; and &quot;Begin
              again&quot; without re-rendering every frame.
            </>
          ),
        },
        {
          where: "src/app/_components/StationNav.tsx",
          body: (
            <>
              Subscribes to <Code>stationIndex</Code> to light the current dot,
              but reads <Code>progress</Code> with <Code>getState()</Code> only
              when a dot is clicked: an event callback needs the value once, not
              a re-render every frame. The line's fill does follow{" "}
              <Code>progress</Code> every frame, through{" "}
              <Code>useScrollStore.subscribe</Code> and a ref.
            </>
          ),
        },
        {
          where: "src/stores/scroll.ts",
          body: (
            <>
              <Code>stationIndex</Code> is a low-frequency field kept in the
              store; DOM components subscribe to it through a selector.
            </>
          ),
        },
      ],
      related: ["single-source", "illegal-states"],
    },
    {
      id: "external-subscription",
      name: "Subscribing to something outside React",
      eli5: "Like signing up for weather alerts instead of walking to the station every minute: you are told when it changes, and until then you do nothing.",
      details: (
        <>
          <p>
            The reduced-motion setting lives in the browser, not in React state.{" "}
            <Code>useSyncExternalStore</Code> is made for this:{" "}
            <Code>subscribe</Code> adds a <Code>change</Code> listener and
            returns the function that removes it, <Code>getSnapshot</Code> reads
            the current value, and <Code>getServerSnapshot</Code> gives the
            server something to render. Both functions sit at module level: a
            new <Code>subscribe</Code> on every render would unsubscribe and
            subscribe again each time.
          </p>
          <p>
            Code that runs every frame cannot re-render for a change, so it
            keeps the value in a ref and reads that. Motion&apos;s own{" "}
            <Code>useReducedMotion</Code> reads the setting once, on mount, so a
            switch only shows after a reload; this one is what makes the switch
            live. Numbers that are not React state at all can skip React: write
            them straight into the element each frame.
          </p>
        </>
      ),
      inProject: [
        {
          where: "src/hooks/usePrefersReducedMotion.ts",
          body: (
            <>
              The subscription itself: <Code>matchMedia</Code>&apos;s{" "}
              <Code>change</Code> event, with a server value of{" "}
              <Code>false</Code>.
            </>
          ),
        },
        {
          where: "src/hooks/useLineTransition.ts",
          body: (
            <>
              Keeps the setting in a ref and returns one function that never
              changes, so the eight scene components that call it in{" "}
              <Code>useFrame</Code> are not rebuilt when the setting is
              switched.
            </>
          ),
        },
        {
          where: "src/app/lab/(details)/16/_components/Demo.tsx",
          body: (
            <>
              The other way: the driver&apos;s counters are not React state, so
              each frame writes them into the elements through refs and nothing
              re-renders. Only the setting itself comes from the hook.
            </>
          ),
        },
      ],
      related: ["derived-selector", "out-parameter"],
    },
  ],
};

export default content;
