import { Ar, Code } from "@/app/lab/_components";
import type { Unit10Content } from "./types";

const content: Unit10Content = {
  intro: (
    <>
      Takes unit 01&apos;s shaped <Ar>دهلي</Ar> (Delhi), splits it into
      contours, samples them and joins them into one line, writes it out as
      JSON, then morphs it to and from unit 08&apos;s star. The build script is{" "}
      <Code>scripts/lab/10-glyph-points.ts</Code>, run with{" "}
      <Code>pnpm lab:10</Code>.
    </>
  ),
  demoCaption:
    "دهلي (fontkit) and رحلة (a Figma SVG) from the build script, drawn with Line2 at 1024 or 2048 points, morphing to and from the star {8/3} with the slider.",
  demoLabels: {
    glyph: "Word",
    pointCount: "Points",
    morph: "Morph",
  },
  steps: [
    {
      id: "contours",
      title: (
        <>
          Extend unit 01&apos;s script: strip the harakat, shape the text, and
          split it into contours at every <Code>M</Code> command (
          <Code>splitContours</Code> with its tests)
        </>
      ),
      done: true,
    },
    {
      id: "sample",
      title: (
        <>
          Sample each contour densely along its length with{" "}
          <Code>svg-path-properties</Code>, sort them right to left by their
          actual x, join and resample them, flip Y back up, round to 4 decimal
          places and write the JSON
        </>
      ),
      done: true,
    },
    {
      id: "build-data",
      title: (
        <>
          Add <Code>build:data</Code> to <Code>package.json</Code>, running
          every build script
        </>
      ),
      done: true,
    },
    {
      id: "draw",
      title:
        "Draw it with unit 09's Line2, and compare the detail at 1024 and 2048 points",
      done: true,
    },
    {
      id: "morph",
      title:
        "Morph the calligraphy to and from unit 08's star without twisting",
      done: true,
    },
    {
      id: "svg",
      title: (
        <>
          Optional: read an SVG exported from Figma with{" "}
          <Code>readSvgPaths</Code> (an XML parser combines the transforms,
          svgpath bakes them in) and send it down the same pipeline
        </>
      ),
      done: true,
    },
  ],
  pipeline: {
    title: "The build, from text to JSON",
    intro: (
      <>
        <Code>scripts/lab/10-glyph-points.ts</Code> runs these stages in order.
        Sampling comes before sorting: sorting needs each contour&apos;s
        bounding box, which is simplest to work out from the sampled points,
        without reading the control points of <Code>Q</Code> curves by hand.
      </>
    ),
    stages: [
      {
        id: "strip",
        name: "stripHarakat",
        body: "Removes the harakat from the text (unit 01).",
        done: true,
      },
      {
        id: "layout",
        name: "layoutText",
        body: "fontkit shapes the text in Amiri, one SVG path per glyph, Y down (unit 01).",
        done: true,
      },
      {
        id: "split",
        name: "splitContours",
        body: "Splits each path into closed contours at every M: the body, a letter's dots and a hole inside each come apart. دهلي's four glyphs give 2, 1, 3 and 1, seven in all.",
        done: true,
      },
      {
        id: "sample",
        name: "svg-path-properties",
        body: "sampleContour takes a point every 2 font units along each contour, segments + 1 in all: the whole line is open, so each contour must end back at its own start, or it loses its last stretch.",
        done: true,
      },
      {
        id: "union",
        name: "clipper2-ts",
        body: "unionContours merges overlapping contours into their outline under the nonzero rule: joined letters overlap at the joins, and traced as outlines they leave stray lines inside the word. Holes, such as the two in ه, run the other way round and are kept. Each contour starts at its rightmost point. دهلي goes from 7 contours to 5.",
        done: true,
      },
      {
        id: "sort",
        name: "bbox centre x",
        body: "Puts the contours in descending order of their bounding box's centre x, which is right to left, not by glyph order.",
        done: true,
      },
      {
        id: "join",
        name: "concat",
        body: "Joins them in that order into one open line; the jumps between contours are part of the design.",
        done: true,
      },
      {
        id: "resample",
        name: "resample",
        body: "Resamples the whole line, closed: false, to 1024 and 2048 points (unit 07).",
        done: true,
      },
      {
        id: "flip",
        name: "flip Y, round",
        body: "Flips Y back up, the only flip in the pipeline, and rounds to 4 decimal places.",
        done: true,
      },
      {
        id: "write",
        name: "JSON",
        body: "Writes to the unit's _data/json/, committed; the front end reads it as it is, with no flip. The production build, scripts/build-glyphs.ts, writes to src/data/glyphs/.",
        done: true,
      },
    ],
  },
  contourTable: {
    title: "Measured: the seven contours of دهلي",
    intro: (
      <>
        Split with <Code>splitContours</Code>, sampled with{" "}
        <Code>sampleContour</Code> at a spacing of 2, then sorted right to left
        by <Code>centerX</Code>. <Code>glyph</Code> is the index in
        fontkit&apos;s visual order (0 is the leftmost, <Ar>ي</Ar>). The seven
        contours come to 4,369 points, to be resampled to 1024 or 2048.
      </>
    ),
    caption: "Where each contour of دهلي sorts, and how many points it has",
    columns: { order: "Order", part: "Part", points: "Points" },
    parts: { body: "body", outline: "outline", hole: "hole", dots: "dots" },
    observation: {
      title: "Noticed: ه sorts as hole, outline, hole",
      body: "The right-hand hole's centre lies further right than the outline's, so sorting by centerX alone draws that hole first, jumps to the outline, then back to the left-hand hole: two extra jumps back and forth inside the letter. It is not wrong, as the jumps are part of the design; if it looks untidy once drawn, keep each glyph's contours together, or draw the outline before its holes.",
    },
  },
  concepts: [
    {
      title: "Strip the harakat before shaping",
      body: (
        <>
          <Code>stripHarakat</Code> works on the text, before shaping, so the
          joins come out right; the font is Amiri (unit 01&apos;s conclusion).
          Harakat are small separate contours that would add stray jumps and use
          up points.
        </>
      ),
    },
    {
      title: "Split into contours at each M",
      body: (
        <>
          One glyph&apos;s path can hold several contours (the body, a
          letter&apos;s dots, a hole inside), each starting with <Code>M</Code>{" "}
          (moveto). Split apart, each is closed and can be sampled closed, and
          there are pieces to put in order and give a start.
        </>
      ),
    },
    {
      title: "Right to left, by actual x",
      body: "The line should run the way Arabic reads. Sort by where each contour really sits (say, the x of its bounding box's centre), never by glyph order: a letter's dots may be a separate glyph, and its place in the array says nothing about which letter it sits on.",
    },
    {
      title: "Y flips once",
      body: (
        <>
          <Code>layoutText</Code> gives SVG coordinates (Y down), the same as
          SVG exported from Figma; before writing the JSON, flip Y back up, as
          three.js has it. That is the only flip in the pipeline: the front end
          uses the JSON as it comes.
        </>
      ),
    },
    {
      title: "Several pieces: order and starts before joining",
      body: (
        <>
          Unit 08&apos;s <Code>align</Code> rotates the start, which only suits
          a single closed contour. Calligraphy is several pieces joined, and
          rotating would move the start into the middle of another contour.
          Decide each piece&apos;s order and start before joining; once joined,
          only compare forwards and backwards.
        </>
      ),
    },
    {
      title: "Only an absolute M is accepted",
      body: (
        <>
          fontkit&apos;s <Code>toSVG()</Code> writes only capital commands (
          <Code>M</Code>, <Code>Q</Code>, <Code>L</Code>, <Code>Z</Code>), with
          no spaces between them. A relative <Code>m</Code> starts from where
          the previous contour ended, so it means something else once split off;{" "}
          <Code>splitContours</Code> throws rather than get it quietly wrong. An
          SVG source goes through <Code>readSvgPaths</Code>&apos;s{" "}
          <Code>.abs()</Code> first, so it arrives absolute.
        </>
      ),
    },
    {
      title: "Sharing out the points: resample once, after joining",
      body: (
        <>
          Sample each contour densely, join them, then take a fixed count with{" "}
          <Code>resample</Code> in one go: a tested function, and exactly the
          right count. The cost is that the jumps get points too, by length;
          which helps the morph, as those points move smoothly instead of one
          long straight line sweeping across. To dim the jumps later,{" "}
          <Code>sourceT</Code> finds where they are. The alternative, sharing
          the count between contours by length, keeps points off the jumps but
          has to fix totals that rounding leaves one out.
        </>
      ),
    },
    {
      title: "The whole line is open",
      body: "Joining the last contour back to the first would add a line right across the word, so the joined line is resampled with closed: false.",
    },
    {
      title: "Drawn open throughout the morph",
      body: (
        <>
          The morph is one <Code>Line2</Code> from start to finish, so the last
          segment is either always there or never. Always there, the calligraphy
          gets a line right across the word; never, the star is a segment short.
          The star is sampled closed, at a spacing of <Code>L / N</Code>, so the
          missing piece is 1/N of its perimeter: a barely visible gap, so the
          line is always drawn open. Should the gap need filling later, treat
          the last segment as a jump and fade it in with the morph through its
          vertex colours.
        </>
      ),
    },
    {
      title: "The star fits itself to the calligraphy",
      body: (
        <>
          The calligraphy&apos;s contour order and starts were fixed before
          joining and cannot change; the star is a single closed contour, free
          to start anywhere and run either way. So{" "}
          <Code>align(star, calligraphy)</Code> lines the star up with the
          calligraphy.
        </>
      ),
    },
    {
      title: "align minimises the total distance, not the start's",
      body: (
        <>
          <Code>align</Code> picks whichever order has the smallest sum of
          distances over every pair of points; point 0 is just one of N terms.
          The star&apos;s start was expected near the calligraphy&apos;s (the
          top right of <Ar>د</Ar>), but it landed on the star&apos;s lower inner
          crossing: most of the calligraphy sits in the middle and on the left,
          and the best overall rotation does not promise start against start.
          The aim is a morph that does not twist and moves as little as
          possible; the start only decides where the gap falls, and where a
          segment-by-segment drawing would begin. Here the gap lands on a
          crossing, with other lines through it, and is even harder to see.
        </>
      ),
    },
    {
      title: "POINT_COUNT is 2048",
      body: (
        <>
          Calligraphy&apos;s sharp corners and dots wear away at low counts.
          Comparing <Ar>دهلي</Ar> at 1024 and 2048 points, the curves are
          clearly smoother at 2048, so that goes into{" "}
          <Code>src/lib/morph/constants.ts</Code> for every shape to use. It
          costs little: the GPU draws a thousand more segments, the CPU lerps
          6,144 floats a frame, and the JSON roughly doubles. The one thing to
          watch is <Code>align</Code> on closed shapes, which is O(N²): four
          times the work of 1024. It runs once, at set-up, but still needs
          measuring on a phone (unit 16).
        </>
      ),
    },
    {
      title: "Later: hiding the jumps",
      body: (
        <>
          A jump looks like a join between letters that are not joined, so the
          word reads better without them. Under unit 11's max blending black is
          invisible, so writing black into those segments&apos; vertex colours
          hides them, still as one line and one draw call. A jump runs from
          where one contour ends, <Code>sourceT[starts[i] − 1]</Code>, to where
          the next begins, <Code>sourceT[starts[i]]</Code>; since unit 11 the
          JSON holds each contour's start and end. Morphing into the star, those
          segments become part of it, so their brightness has to fade from 0 to
          1 with the morph. Hiding them is done in unit 11; fading them with the
          morph is still to come.
        </>
      ),
    },
    {
      title: "A second source: SVG exported from Figma",
      body: (
        <>
          Titles that need a composition of their own are laid out in Figma and
          exported as SVG; <Code>readSvgPaths</Code> turns that into{" "}
          <Code>d</Code> strings, and from there it shares the whole pipeline
          with fontkit. Figma over Inkscape because more people use it, which
          makes adding artwork later easier; tested with <Ar>رحلة</Ar>, its
          joins and dots come out right. Export with Outline text, no stroke,
          and type the text without harakat (an SVG never goes through{" "}
          <Code>stripHarakat</Code>).
        </>
      ),
    },
    {
      title: "Transforms join outermost first; the innermost acts first",
      body: (
        <>
          Each element&apos;s <Code>transform</Code> maps its own coordinates
          into its parent&apos;s. Walking up from each <Code>&lt;path&gt;</Code>{" "}
          to the root and putting each transform in front gives a string with
          the outermost on the left; SVG reads{" "}
          <Code>transform=&quot;A B&quot;</Code> as A · B, so B acts on the
          point first, which is just what nesting means, with no matrices to
          multiply by hand. Rotating and translating do not commute: the wrong
          order puts the point somewhere else. Figma usually bakes transforms in
          on export, so the joining is proved by unit tests.
        </>
      ),
    },
    {
      title: "Sampling spacing, per source",
      body: (
        <>
          <Code>sampleSpacing</Code> is in the source&apos;s own units: Amiri
          has 1000 to the em and <Ar>دهلي</Ar> is about 1,400 wide, so 2; the
          Figma SVG is 64 wide, where 2 would give some 32 points, so 0.1. Both
          get several hundred, plenty of detail to resample from.
        </>
      ),
    },
    {
      title: "Arcs are the build script's job",
      body: "Figma has no text on a path, and plugins mostly split the letters and rotate each one, which leaves Arabic in isolated forms with its joins broken. The text stays level in Figma; an arc will come later from a pure function in the build script that bends the points (x mapped to an angle round the arc).",
    },
  ],
  pitfalls: [
    {
      title: "The segment count used as the point count",
      symptom: (
        <>
          Every contour came back to its start, but one point short, with gaps
          wider than <Code>spacing</Code>; with <Code>spacing</Code> longer than
          the whole contour, the point was NaN.
        </>
      ),
      cause: (
        <>
          <Code>ceil(length / spacing)</Code> is the number of segments. Used as
          the number of points, with <Code>i / (points − 1)</Code> to land the
          last on the end, each segment became{" "}
          <Code>length / (segments − 1)</Code>, and a single segment divided by
          zero.
        </>
      ),
      fix: (
        <>
          Rename it <Code>segmentCount</Code>; the points number{" "}
          <Code>segmentCount + 1</Code>, and{" "}
          <Code>fraction = i / segmentCount</Code> never divides by less than 1.
        </>
      ),
    },
    {
      title: "centerX was half the arc length",
      symptom: "The sorted order did not match where the contours sit.",
      cause: (
        <>
          <Code>length / 2</Code> is how far halfway round the contour is, which
          says nothing about where it is drawn; sorting by it sorts by which
          contour is longer.
        </>
      ),
      fix: "Track the smallest and largest x while sampling; centerX is halfway between them.",
    },
    {
      title: "The closed line's loop on an open line",
      symptom:
        "Everything looked right: no line across the word, and no error.",
      cause: (
        <>
          Unit 09&apos;s loop ran <Code>N</Code> times, ending each segment at{" "}
          <Code>(i + 1) % N</Code>. An open line from <Code>setPositions</Code>{" "}
          has only <Code>N − 1</Code> segments, a buffer of{" "}
          <Code>(N − 1) × 6</Code>, so the last pass wrote past the end. A typed
          array quietly drops writes out of range: the line across the word went
          undrawn by luck, not by being right.
        </>
      ),
      fix: (
        <>
          Loop <Code>segmentCount = N − 1</Code> times, ending at{" "}
          <Code>startOffset + 3</Code>.
        </>
      ),
    },
  ],
  verifications: [
    {
      id: "rtl",
      body: "The line runs right to left.",
    },
    {
      id: "y-up",
      body: "The calligraphy is the right way up in three.js, with no Y flip anywhere in the front end.",
    },
    {
      id: "no-twist",
      body: "The morph between calligraphy and star does not twist.",
    },
    {
      id: "point-count",
      body: "POINT_COUNT is decided by comparing 1024 and 2048, and lives in src/lib/morph/constants.ts.",
    },
    {
      id: "svg",
      body: "Optional: points and joins from the Figma SVG match what Figma shows.",
    },
  ],
};

export default content;
