---
name: design-review
description: Compares the latest design draft (a claude.ai artifact) with the UI in the code and sorts every difference into what can change now, what can get its look now but waits on other work, and what has to wait - flagging where the draft disagrees with CLAUDE.md. Use when the user shares a design draft link or asks whether the UI can be updated to match it ("看一下最新的設計稿", "確認目前是否有 UI 可以現在調整的", "設計稿有更新", "對照設計稿").
---

# Design review

The draft is a storyboard: a 2D picture of each screen, with captions and a
closing list of decisions. The code is the authority on structure; the draft
is the authority on look and layout. Report first, change nothing until the
user picks what to do.

## 1. Read the draft

- Open the link with `read_artifact`, and quote only what it returns: the
  draft changes between versions, so an older copy (in a past transcript, a
  summary or memory) can say the opposite (a lead-in fade once read as running
  the wrong way from an old copy).
- The page is mostly a script that paints
  canvases, so read its data and overlay builders (palettes, copy, overlay
  HTML per scene) and the closing "decisions" list, not the canvas code.
- **When the work is an animation, the draft's drawing code is the spec, not
  its captions.** Read the function that moves things (here, `render`): what
  moves, from where to where, in what order, on what delay, and what the three
  or four modes it offers mean. A caption such as "points scatter into a cloud"
  fits several mechanisms, and building from the caption (and from a similar
  lab unit) once produced a separate point layer when the draft moved the land
  dots themselves. State the mechanism back to the user before building.
- Note every screen and state it shows (stations, transitions, loading,
  jumps, other languages, reduced motion, fallback) and the palette tokens.

## 2. Read the UI as it is

- List `src/app/_components/`, `src/components/`, `src/app/page.tsx`,
  `src/app/globals.css`, `messages/*.json` and the palettes in
  `src/data/stops.ts`, then read the components the draft touches.
- Grep for message keys that exist but are not used yet: the draft often
  asks for text that is already translated.

## 3. Compare and sort

Make one table per group, each row: item, the draft, the code now.

1. **Can change now**: DOM, styles, copy structure, data that nothing else
   waits on.
2. **Look only, for now**: the layout can be built, but the content or
   behaviour depends on later work (unchosen quotes, a scene that does not
   exist yet, a real loading progress).
3. **Has to wait**: needs a later phase.

For each row in group 1, add the pitfall that matters: a rule in CLAUDE.md it
touches (for example, never subscribing to `progress` with a hook), or a new
concept worth explaining in coaching mode.

## 4. Flag disagreements

- **Draft vs CLAUDE.md**: say which rule is affected and whether it is about
  look (fine to follow the draft, update CLAUDE.md) or behaviour (ask).
- **Draft vs planned features**: the draft shows today's needs. Never drop a
  structure the code keeps for something planned (Arabic, RTL, more locales)
  just to match a picture; keep the structure and restyle it.
- **Draft vs itself**: inconsistent names or values across frames (two
  spellings of a place name); ask which one.
- **Timing**: before saying when something deferred will happen, check where
  the work it depends on stands. Do not tie it to a step that is already done.

## 5. Recommend an order and stop

Suggest which items to start with and why (items that touch the same
component go together). Then ask which to do. In coaching mode, explain the
principle and the steps; implement only when the user says so ("你可以直接改").

## 6. When implementing

- After the change, update the comments that describe the old UI, the
  matching CLAUDE.md sections, and `/lab/patterns` entries that name the
  changed files (see the `new-lab-unit` skill).
- Say plainly that the result was not seen in a browser if it was not.
- When the code departs from the draft on purpose (a trade-off made on
  screen), list each difference with its reason in a short message the user
  can pass back to whoever keeps the draft, so the draft can be updated
  rather than drift.
