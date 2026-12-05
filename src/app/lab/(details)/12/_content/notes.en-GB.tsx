import { Ar, Code } from "@/app/lab/_components";
import type { Unit12Content } from "./types";

const content: Unit12Content = {
  intro: (
    <>
      Making unit 11&apos;s line actually glow: the scene is drawn to an
      off-screen render target first, then Bloom spreads whatever is brighter
      than a threshold. To make only the line glow, its colour goes above 1.0
      and the threshold sits near 1, so the background and everything else stay
      as they are.
    </>
  ),
  demoCaption:
    "دهلي (jumps hidden) and the star {8/3}, overlapping. Above, Bloom and toneMapped switch on and off; below, the lines' brightness and Bloom's three parameters.",
  demoLabels: {
    bloom: "Bloom",
    toneMapped: "toneMapped",
    toneMapping: "Tone mapping",
    brightness: "Brightness",
    threshold: "Threshold",
    intensity: "Intensity",
    radius: "Radius",
  },
  steps: [
    {
      id: "effects",
      title: (
        <>
          Add an <Code>EffectComposer</Code> and a <Code>Bloom</Code>, and check{" "}
          <Code>frameBufferType</Code> is HalfFloat
        </>
      ),
      done: true,
    },
    {
      id: "hdr",
      title:
        "Multiply the lines' colour by the brightness. With the threshold at 1, the gold starts glowing at about 2.1",
      done: true,
    },
    {
      id: "params",
      title: (
        <>
          Tune the threshold, intensity and radius with the sliders,{" "}
          <strong>without rebuilding</strong> Bloom
        </>
      ),
      done: true,
    },
    {
      id: "overlap",
      title: (
        <>
          Look at the brightness and colour where <Ar>دهلي</Ar> and the star
          cross
        </>
      ),
      done: true,
    },
    {
      id: "tone-mapped",
      title: (
        <>
          Switch the material&apos;s <Code>toneMapped</Code>, see whether
          anything changes, and explain why
        </>
      ),
      done: true,
    },
  ],
  apiTable: {
    title: "The new APIs",
    intro: (
      <>
        Bloom works in three steps: pick out the bright pixels, blur them, add
        them back. Defaults are those of the installed{" "}
        <Code>@react-three/postprocessing</Code> 3.2.2 and{" "}
        <Code>postprocessing</Code> 6.39.6.
      </>
    ),
    caption: "EffectComposer and Bloom: what each does, and its default",
    columns: { api: "API", role: "What it does", fallback: "Default" },
    rows: {
      effectComposer:
        "Takes over the Canvas's rendering: the scene goes to an off-screen render target, the effects inside apply, and the result goes to the screen. While mounted, it sets the renderer's toneMapping to NoToneMapping",
      frameBufferType:
        "The off-screen target's format. 8-bit clamps at 1; HalfFloat keeps values above 1",
      luminanceThreshold: "Picking: only pixels brighter than this glow",
      luminanceSmoothing: "Picking: a soft edge round the threshold, not a cut",
      intensity: "Adding back: how strong the glow is, not which pixels glow",
      radius: "Blurring: how far the glow spreads (0–1)",
      mipmapBlur:
        "How it blurs: shrink step by step, then scale back up and add; fast and natural. With it off, changing radius does nothing",
    },
  },
  toneMapping: {
    title: "Tone mapping",
    intro: (
      <>
        A shader works out linear brightness with no upper limit: a white wall
        in sunlight might be 5, the core of a light bulb 50, this unit&apos;s
        lines 2 to 4. A screen, though, shows 0–1 per channel. Tone mapping
        squeezes 0–∞ into 0–1 with a smooth curve: the darks barely change and
        the brights creep towards 1. Simply clamping turns the wall and the bulb
        both into 1, with nothing to tell them apart, and clamping each channel
        on its own breaks their balance, paling the hue.
      </>
    ),
    caption: "The tone mapping curves in three 0.187, and how they behave",
    columns: { constant: "Constant", character: "How it behaves" },
    rows: {
      none: "None: the same as clamping",
      linear: "Multiplies by the exposure, then clamps",
      reinhard: "x / (1 + x): gentle, a little grey overall",
      aces: "Strong contrast; very bright colours fade and go white, like an overexposed photo. R3F's default",
      agx: "Newer; keeps the hue of the brights better than ACES. It reshapes the whole curve with lower contrast, and strong light fades naturally to white, like film. Common in realistic scenes (Blender's default)",
      neutral:
        "Khronos PBR Neutral; changes the hue as little as it can: lit by white light, a colour should show as close to itself as possible. Often used for 3D product views in online shops, it leaves most colours as they are and squeezes only the very bright",
    },
    terms: [
      {
        title: "When three applies it",
        body: (
          <>
            In the material&apos;s own fragment shader, only when all hold: the
            material&apos;s <Code>toneMapped</Code> is <Code>true</Code>, it is
            drawing to the screen rather than a render target, and{" "}
            <Code>renderer.toneMapping</Code> is not <Code>NoToneMapping</Code>{" "}
            (<Code>WebGLPrograms.js</Code>, lines 178–188).
          </>
        ),
      },
      {
        title: "Not the colour space conversion",
        body: "The order is: linear HDR → tone mapping → linear 0–1 → sRGB encoding → screen. sRGB encoding is a step of its own.",
      },
      {
        title: "Why it comes after Bloom",
        body: "Bloom picks out what is brighter than 1. If the materials squeezed their colour into 0–1 first, nothing would be above 1 and Bloom would find nothing. So tone mapping happens after Bloom, once over the whole picture, not in each material.",
      },
    ],
    cases: {
      intro: (
        <>
          Switching the material&apos;s <Code>toneMapped</Code> changes only the
          first condition. Measured at brightness 3 in all four combinations:
          with Bloom on, the switch changes nothing, as the composer makes the
          other two conditions fail. What hands Bloom its HDR values is the
          composer, not the material&apos;s setting.
        </>
      ),
      caption:
        "Bloom and toneMapped in four combinations, with three's other two conditions",
      columns: {
        screen: "To the screen",
        renderer: "renderer.toneMapping",
        result: "Result",
      },
      rows: {
        bloomOnTrue: "No tone mapping; the raw HDR values go into Bloom",
        bloomOnFalse: "The same; nothing changes on screen",
        bloomOffTrue: "ACES: very bright colours fade and go white",
        bloomOffFalse:
          "Plain clamping: (2.08, 1.34, 0.43) becomes (1, 1, 0.43), gold turning pale yellow",
      },
    },
  },
  overlap: {
    title: "Where the lines cross",
    intro: (
      <>
        Luminance is weighted as in Rec. 709:{" "}
        <Code>0.2126 R + 0.7152 G + 0.0722 B</Code>. A pixel glows once its
        luminance, multiplied by the brightness, passes a threshold of 1, so it
        starts glowing at 1 ÷ luminance. With max blending, a crossing takes the
        larger of the two lines in each channel.
      </>
    ),
    caption:
      "Linear values at brightness 1, and the brightness at which each starts glowing with the threshold at 1",
    columns: { line: "Line", luminance: "Luminance", multiplier: "Glows from" },
    rows: {
      gold: (
        <>
          Gold (<Ar>دهلي</Ar>)
        </>
      ),
      teal: "Teal (the star)",
      max: "Crossing (max)",
      additive: "Crossing (were it additive)",
    },
    terms: [
      {
        title: "A crossing is brighter than either line",
        body: "The crossing gets gold's R and teal's B, so its luminance beats both lines. With the threshold at 1 and the brightness rising: nothing glows below 1.88; from 1.88 to 2.10 only the crossings glow; from 2.10 to 2.53 the gold joins them; above 2.53 the star glows too. What was seen matches.",
      },
      {
        title: "Pale pinkish violet, yet white when glowing",
        body: "In sRGB the linear values come to about (0.86, 0.72, 0.79), a pink with a touch of violet, visible zoomed in at brightness 1. At 1.88 the crossing is (1.30, 0.90, 1.10); the composer has no tone mapping, so R and B clamp at 1 on the way out, and with Bloom's glow added on top it looks nearly white.",
      },
      {
        title: "Other blending modes",
        body: (
          <>
            Additive blending sums the two lines to a luminance of 0.872,
            glowing at 1.15, far earlier than max. Normal shows only the line
            drawn last, the teal one: three sorts transparent objects far to
            near and falls back to creation order only at equal depth, which
            puts the star last here, so it shows teal (p.s. to control the order
            outright, use <Code>renderOrder</Code>).
          </>
        ),
      },
      {
        title: "What it means for the site",
        body: "Within a station the lines share a colour, so crossings do not brighten (max(gold, gold) = gold). Where different colours cross, as in a crossfade between stations, the crossing outshines both lines and may flare first; keep that in mind when setting the threshold.",
      },
    ],
  },
  concepts: [
    {
      title: "Postprocessing: off screen first, then effects",
      body: (
        <>
          <Code>EffectComposer</Code> draws the scene to an off-screen render
          target, not the screen, and the effects read that picture and write to
          the screen.
        </>
      ),
    },
    {
      title: "An off-screen render target",
      body: (
        <>
          A picture on the GPU (a texture) used as the canvas instead of the
          screen. The scene is drawn onto it unseen, the effects read it as
          their input and work on it, and only then does it go to the screen;
          off-screen means it is never shown directly.{" "}
          <Code>frameBufferType</Code> sets the format each of its pixels is
          stored in.
        </>
      ),
    },
    {
      title: "HDR (high dynamic range)",
      body: "Colour whose brightness goes beyond 0–1. A screen shows LDR, 0–1; HDR values must be stored in a floating-point format and go through tone mapping or clamping before they can be shown. Multiplying the lines' colour to 2–4 in this unit makes HDR values, which is what lets Bloom pick them out.",
    },
    {
      title: "Why the colour goes above 1.0",
      body: "With the threshold near 1, only pixels brighter than 1 are picked out and spread. The background, the text and everything else stay below 1 and are left alone; a line meant to glow has its colour multiplied by more than 1. An 8-bit render target clamps at 1, hence HalfFloat.",
    },
    {
      title: "Brightness is weighted as in Rec. 709",
      body: (
        <>
          The threshold compares luminance,{" "}
          <Code>0.2126 R + 0.7152 G + 0.0722 B</Code>, not any one channel.
          Gold&apos;s linear values (0.694, 0.445, 0.144) give 0.476, so it
          takes 1 ÷ 0.476 = 2.10 times to cross a threshold of 1, matching the
          2.1 seen; the teal star, at 0.396, takes 2.53.
        </>
      ),
    },
    {
      title: "Threshold and radius are constructor arguments",
      body: (
        <>
          <Code>&lt;Bloom&gt;</Code> wraps <Code>luminanceThreshold</Code>,{" "}
          <Code>radius</Code>, <Code>mipmapBlur</Code> and others into the
          constructor&apos;s <Code>args</Code>, so any change rebuilds the whole
          effect and recompiles its shader; only <Code>intensity</Code> is a
          live property. A slider must not be bound to those props.
        </>
      ),
    },
    {
      title: "EffectComposer does not change blending",
      body: "Max blending still runs on every draw call; the composer only changes where things are drawn (a HalfFloat render target) and how the result goes out. The proof: jumps crossing strokes cut no gaps, so it is still max(black, gold) = gold.",
    },
    {
      title: "Paling with Bloom off: clamping on the way out",
      body: "With no composer the line goes straight to the canvas. With toneMapped true it passes through R3F's default ACES, and very bright colours fade towards white; with it false, each channel clamps at 1 on its own, the balance breaks and the gold turns pale yellow. Neither is gold; the symptom resembles unit 11's additive blending, but it happens at output, not in blending.",
    },
    {
      title: "Black times anything is still 0",
      body: "With the jumps written black, multiplying the brightness by any amount leaves them at 0: the threshold never picks them, and they stay invisible with Bloom on. Hiding by colour still holds in HDR.",
    },
    {
      title: "Still to decide: keeping the gold",
      body: (
        <>
          With the composer there is no tone mapping, so the line&apos;s core
          still clamps at 1 on the way to the screen and pales, like the
          brightest middle of a neon tube. To keep the gold, add a{" "}
          <Code>&lt;ToneMapping&gt;</Code> at the end of the chain, applied to
          the whole picture after Bloom. Tried with the dropdown above: Neutral
          keeps the gold, and the crossings go back to pinkish violet, as it
          scales R, G and B by the same factor; AgX reshapes the darks and
          mid-tones too, and the lines look fainter overall. The glow&apos;s
          outer ring is mapped as well. Neutral is the likely choice, to be
          confirmed once each station&apos;s tinted background is on screen.
        </>
      ),
    },
  ],
  pitfalls: [],
  verifications: [
    {
      id: "params",
      body: "Can say what the threshold, intensity and radius each do, and why the colour goes above 1.0.",
    },
    {
      id: "half-float",
      body: (
        <>
          The <Code>EffectComposer</Code>&apos;s <Code>frameBufferType</Code> is
          HalfFloat.
        </>
      ),
    },
    {
      id: "background",
      body: "The background stays dark, not washed over by the glow.",
    },
    {
      id: "tone-mapped",
      body: (
        <>
          Can explain why switching <Code>toneMapped</Code> changes nothing
          while the composer is mounted.
        </>
      ),
    },
  ],
};

export default content;
