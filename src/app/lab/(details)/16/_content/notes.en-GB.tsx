import { Code } from "@/app/lab/_components";
import type { Unit16Content } from "./types";

const content: Unit16Content = {
  intro: (
    <>
      With the system's reduced-motion setting on, the site switches to a
      simpler version without a reload: no inertia, no continuous camera flight,
      every jump masked. This unit writes the hook that reads and watches{" "}
      <Code>prefers-reduced-motion</Code>, the second camera function, and the
      Lenis rebuild that keeps one <Code>lenis.raf()</Code> caller per frame.
    </>
  ),
  demoCaption:
    "Toggle “Emulate CSS media feature prefers-reduced-motion” in the DevTools Rendering panel. The readout shows who drives Lenis and how many times each source called raf.",
  demoLabels: {
    reducedMotion: "Reduced motion",
    on: "On",
    off: "Off",
    driver: "Driver",
    fallback: "fallback",
    r3f: "r3f",
    duplicates: "Duplicates",
  },
  steps: [
    {
      id: "hook",
      title: "A hook that reads and watches the setting",
      done: true,
    },
    {
      id: "camera",
      title: "A second camera function: stay at a station, fade between them",
      done: true,
    },
    {
      id: "lenis",
      title: "Rebuild Lenis and switch the driver live",
      done: true,
    },
    {
      id: "rest",
      title:
        "No morphing, no lead-in, every jump masked: the same line, other arguments",
      done: true,
    },
  ],
  concepts: [
    {
      title: "The hook: useSyncExternalStore over matchMedia",
      body: (
        <>
          <Code>matchMedia</Code> lives outside React, so{" "}
          <Code>usePrefersReducedMotion</Code> subscribes with{" "}
          <Code>useSyncExternalStore</Code>: <Code>subscribe</Code> adds a{" "}
          <Code>change</Code> listener, <Code>getSnapshot</Code> reads{" "}
          <Code>matches</Code>. Both sit at module level so their identity is
          stable; the server snapshot is <Code>false</Code>.
        </>
      ),
    },
    {
      title: "The camera: a second pure function, not a flag inside the first",
      body: (
        <>
          <Code>getReducedRail</Code> is a stand-in for{" "}
          <Code>getRailProgress</Code>. Each flight splits at its midpoint:
          before it the camera stays at the previous station while{" "}
          <Code>opacity</Code> falls from 1 to 0; from it on the camera is at
          this station while <Code>opacity</Code> rises back. So the jump from
          one station to the next always happens at opacity 0. It writes into{" "}
          <Code>out</Code> like <Code>getCameraState</Code>.
        </>
      ),
    },
    {
      title: "One cover, written from the scroll store",
      body: (
        <>
          <Code>ReducedFade</Code> is a full-screen <Code>bg-background</Code>{" "}
          layer between the canvas and the text. It subscribes to the store and
          writes <Code>1 − opacity</Code> straight into its style, so no frame
          re-renders anything. The text layer is hidden in a flight anyway, so
          the cover only has to hide the scene.
        </>
      ),
    },
    {
      title: "Lenis cannot be switched, only rebuilt",
      body: (
        <>
          <Code>autoRaf</Code> is a constructor option.{" "}
          <Code>SmoothScroll</Code> therefore puts the setting in its effect's
          dependencies: on, no Lenis and native scrolling (progress from{" "}
          <Code>scrollY / (scrollHeight − innerHeight)</Code>, clamped, and 0 on
          a page that does not scroll); off, a new Lenis. Cleanup keeps its
          order: detach, unsubscribe, reset the store, destroy.
        </>
      ),
    },
    {
      title: "The driver remembers the handoff",
      body: (
        <>
          The handoff used to happen once, when the canvas mounted. A rebuilt
          Lenis called <Code>attachLenis</Code>, which always chose the fallback
          loop, and nobody handed over again. The driver now keeps the{" "}
          <Code>addEffect</Code> it was given (<Code>handoff</Code>), and{" "}
          <Code>attachLenis</Code> picks R3F when there is one.{" "}
          <Code>releaseR3f</Code> clears it when the canvas goes away. In native
          mode no source runs, so <Code>getDriver()</Code> is{" "}
          <Code>"none"</Code> and no one calls <Code>raf</Code>.
        </>
      ),
    },
    {
      title: "No morphing: other ranges and dwells for the same function",
      body: (
        <>
          <Code>getLineTransition</Code> is untouched. Reduced motion gives it{" "}
          <Code>STATION_REDUCED_RANGES</Code> (each station from one flight's
          midpoint to the next, no flights) and{" "}
          <Code>STATION_REDUCED_DWELLS</Code> (only the holds of each sequence;
          the finale's globe to calligraphy is a step of weight 0, a cut). The
          eight scene components read it through <Code>useLineTransition</Code>,
          which keeps the setting in a ref.
        </>
      ),
    },
    {
      title: "No lead-in: a dimming factor of 0",
      body: (
        <>
          Under max blending a factor of 0 is black, which is unseen. Each shape
          keeps a second dimming array, <Code>dimmingWithoutLeadIn</Code>, with
          the lead-in at 0, so nothing is rebuilt: <Code>VisibleLine</Code>{" "}
          picks one of the two arrays.
        </>
      ),
    },
  ],
  pitfalls: [
    {
      title: "A rebuilt Lenis stays on the fallback loop",
      symptom:
        "After switching reduced motion off, the readout showed fallback and the r3f count stopped growing.",
      cause: (
        <>
          <Code>attachLenis</Code> always called <Code>driveWithFallback</Code>,
          and the canvas, already mounted, never handed over again.
        </>
      ),
      fix: (
        <>
          Keep the <Code>addEffect</Code> in the driver and choose by it in{" "}
          <Code>attachLenis</Code>.
        </>
      ),
    },
    {
      title: "A stale handoff after the canvas unmounts",
      symptom:
        "(Reasoned, not seen.) Rebuilding Lenis after the canvas had gone would leave the page unable to scroll.",
      cause: (
        <>
          R3F's loop stops with its last canvas, so a remembered{" "}
          <Code>addEffect</Code> would be attached to a loop that never runs.
        </>
      ),
      fix: (
        <>
          <Code>ScrollDriverHandoff</Code>'s cleanup calls{" "}
          <Code>releaseR3f</Code>, which forgets the handoff and falls back.
        </>
      ),
    },
    {
      title: "SKIP does nothing in native mode",
      symptom:
        "With reduced motion on, SKIP and the station bar did not scroll.",
      cause: (
        <>
          <Code>scrollToProgress</Code> returned early when there was no Lenis,
          and in native mode there never is.
        </>
      ),
      fix: (
        <>
          In native mode it calls <Code>window.scrollTo</Code> with{" "}
          <Code>behavior: "instant"</Code>, keeping the 1 px lean into the
          dwell. Every jump is masked under reduced motion, so nothing needs the
          smooth scroll.
        </>
      ),
    },
    {
      title: "A store value that differs from the line's station",
      symptom:
        "Under reduced motion the shape's dots would appear before the shape.",
      cause: (
        <>
          <Code>ShapeDots</Code> compared its id with the store's{" "}
          <Code>stationIndex</Code>, which changes when a flight starts; the
          reduced ranges change it at the midpoint.
        </>
      ),
      fix: (
        <>
          Read the station from the transition (
          <Code>_transition.stationIndex</Code>), the same value the line uses.
        </>
      ),
    },
  ],
  verifications: [
    {
      id: "live",
      body: "Toggle the emulation in DevTools: the page switches with no reload, and the readout goes r3f → none → r3f, never fallback.",
    },
    {
      id: "one-source",
      body: "Duplicates stays 0 through every switch; in native mode the raf counts stop growing.",
    },
    {
      id: "no-flight",
      body: "Scroll slowly on the site with reduce on: the camera never moves between stations; the scene fades out, changes and fades back.",
    },
    {
      id: "finished",
      body: "Each dwell shows the finished shape (the finale: globe, then calligraphy) with no cloud and no lead-in; turn the emulation off and all of it comes back.",
    },
  ],
};

export default content;
