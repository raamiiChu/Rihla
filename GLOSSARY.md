# Rihla

A scroll-driven 3D journey along Ibn Battuta's travels, 1325–1354. One glowing
line runs through it: on the globe it is his route, in the abstract space it
leads the camera and gathers into a shape at each station.

Terms are given in English, as code and docs use them, with the Chinese used
in conversation.

## Language

### The journey

**Station** (站點):
One of the eight places the journey stops at, from Tangier to Fez, each with
its own dwell, colours and morph target. Looked up by id, never by index.
_Avoid_: stop (survives only in `stops.ts` and its `Stop` type), city, scene

**Waypoint** (中途點):
A place on the **Route** with no text and no dwell, there to keep the route
close to history.
_Avoid_: stopover, minor station

**Prologue** / **Finale** (序章 / 終章):
The globe at either end: the camera dives from the globe at Tangier, and
pulls back to it at Fez. They are the first and last **Stations**' dwells,
not separate sections.

**Preface** / **Summary** (序言 / 總結):
The text shown in the **Prologue** (why he set out) and the **Finale** (the
book and what it left behind).

### The timeline

**Progress**:
How far through the page the reader has scrolled, from 0 to 1. Everything
else is worked out from it.
_Avoid_: scroll position (that is in pixels; only `scrollToProgress` converts)

**Flight** (飛行段):
The part of a **Station**'s range spent travelling to it. Always drawn as
**Path**.

**Dwell** (停留段):
The part of a **Station**'s range spent at it, with the camera still.
Narrative text shows only here.
_Avoid_: stay, stop, pause

**Weight** (權重):
A relative length. The timeline stores only weights; the progress boundaries
are worked out from them.

**Dwell sequence** (停留序列):
The **Line states** a **Dwell** passes through: a starting state and one or
more **Dwell steps**.

**Dwell step**:
One move in a **Dwell sequence**: the state it goes to and its **Weight**.

**Hold** (停住):
A **Dwell step** whose target is the state it is already in, so the line
stays put for that long.

### The line

**Line state** (線的狀態):
What the visible line is drawing: **Path**, **Cloud**, **Shape** or **Globe**.

**Path** (路徑段):
The line as a stretch of the **Rail** ahead of the camera, stretching into
the distance.
_Avoid_: route, trail

**Cloud** (點雲):
The line broken into drifting points. Every change between other states
passes through it, which hides the swap of line width and point order.
_Avoid_: particles, noise

**Shape** (形狀):
The line gathered into a **Station**'s **Morph target**.

**Globe** (地球路線):
The line drawn as the whole **Route** on the dotted globe.

**Morph target** (形變目標):
The figure a **Station**'s line gathers into: a spiral, a star pattern,
calligraphy. "Shape" names the **Line state**; "morph target" names the
figure.

### The camera

**Rail** (鏡頭軌道):
The invisible curve the camera travels along. Directions follow the real map;
distances do not.
_Avoid_: path, track, route

**Route** (路線):
His historical itinerary over the globe: **Stations** and **Waypoints**
joined by great-circle arcs.
_Avoid_: path, rail

**LUT** (查找表):
The **Rail** sampled once into a `Float32Array` of positions and frames, so
each frame only interpolates.

**Placement** (擺放):
Where a **Shape** sits in the world: a set distance in front of the camera at
its **Station**, sized as a fraction of the view.

**Levelling** (回正):
Nudging the camera's up back towards the world's up while building the
**LUT**, so parallel transport does not leave it tilted.

### Morphing

**Resample** (重新取樣):
Turn any outline into `POINT_COUNT` points spaced evenly by arc length.

**Normalise** (置中縮放):
Centre an outline on its bounding box and scale it to fit the unit sphere.
Comes before **Align**.

**Align** (起點對齊):
Reorder an outline's points so they line up with the previous one's, so the
morph does not twist.

### Scrolling

**Driver** (驅動來源):
Whatever calls `lenis.raf()` each frame: the **Fallback loop**, R3F, or
nothing (native scrolling). Only one at a time.

**Fallback loop**:
Our own `requestAnimationFrame` loop, driving Lenis before the canvas
mounts or while WebGL is lost.

**Handoff** (交接):
Passing the **Driver** from the **Fallback loop** to R3F when a canvas
mounts, and back when it unmounts.

## Relationships

- The timeline is a list of **Stations**, each a **Flight** then a **Dwell**.
- A **Flight** always draws **Path**; a **Dwell** follows its **Dwell
  sequence**.
- A **Station** has one **Morph target** and one **Placement**.
- The camera rides the **Rail**; the **Globe** state draws the **Route**.
- The **Route** contains every **Station** and many **Waypoints**.

## Flagged ambiguities

- **Station** and "stop" both meant the same thing. Resolved: **Station**.
  "Stop" remains only in `stops.ts` and its types until they are renamed.
- "Path", "route" and "rail" (路徑、路線、軌道) blur together. Resolved:
  **Rail** is the camera's curve, **Route** is the history on the globe, and
  **Path** is only a **Line state**.
- "Shape" meant both the **Line state** and the figure. Resolved: **Shape**
  is the state; the figure is the **Morph target**.
