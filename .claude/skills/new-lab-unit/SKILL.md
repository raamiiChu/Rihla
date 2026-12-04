---
name: new-lab-unit
description: Sets up or extends a practice unit under /lab - the page, the bilingual notes split from their layout, the 3D scene loader, and the unit list entry - and marks it done when it passes. Use when starting any lab unit ("開始單元 12", "開始單元 <編號>", "建立單元"), adding notes or a demo to one, or finishing one ("單元完成", "更新 status").
---

# Lab units

Each unit has a notes page at `/lab/<id>`. The syllabus (what the unit
practises and how it is accepted) is in `LEARNING.md`; read the unit's entry
there first. Coaching mode applies: scaffold and explain, and leave the
practice code to the user unless they ask.

Copy the structure of the most recent finished unit rather than writing it
from memory; the files below are the shape it follows.

## 1. Register the unit

In `src/app/lab/const.ts`, add or update the entry in `UNITS`: `id` (two
digits), `title` as `Localised<string>` in both locales, `phase`, `kind` and
`status` (`"todo"` → `"in-progress"` → `"done"`).

- `kind: "page"`: the practice code lives in the unit's page.
- `kind: "script"`: the practice code is a script in `scripts/lab/<id>-<name>.ts`
  with a `"lab:<id>"` entry in `package.json` (run with `pnpm tsx`), writing
  to `scripts/lab/out/` (git-ignored). The unit still gets a notes page
  recording conclusions and pitfalls.

## 2. Lay out the files

Under `src/app/lab/(details)/<id>/` (`(details)` is a route group giving the
two-column layout; it is not in the URL):

```
page.tsx                 <DemoPane caption> + <NotesPane><Notes/></NotesPane>
_components/
  index.ts               re-exports Demo, Notes and their prop types
  Notes.tsx              layout only: NotesHeader, NotesSection, lists
  Demo.tsx               client controls; strings arrive as props
  SceneLoader.tsx        "use client"; dynamic(() => import("./Scene/Scene"), { ssr: false, loading: SceneLoading })
  Scene/Scene.tsx        the <Canvas> and everything rendered inside it
  Scene/*.tsx            lines, points, markers: Canvas-only children
_content/
  types.ts               Unit<id>Content: intro, demoCaption, steps, concepts, pitfalls, verifications, unit-specific sections
  notes.zh-TW.tsx        default export: the full content in Chinese
  notes.en-GB.tsx        default export: the full content in British English
  tables.tsx             data shared by both locales (numbers, table rows); the locale files supply labels only
  index.ts               useUnit<id>Content() picks a locale via useLabLocale()
_data/                   constants and imports the unit's demo uses (colours, keys, JSON)
```

- Shared building blocks come from `@/app/lab/_components` (`DemoPane`,
  `NotesPane`, `NotesHeader`, `NotesSection`, `ConceptList`, `PitfallList`,
  `VerificationList`, `StepList`, `DataTable`, `Code`, `Ar`, `SceneLoading`).
  Shared UI strings (section titles, back link, status) come from
  `getLabUi()` in `src/app/lab/_i18n.ts`.
- `page.tsx` and `Notes.tsx` are Server Components. `useUnit<id>Content()`
  runs on the server only; client components (`Demo`, the scene) get plain
  strings through props, so the notes never reach the browser bundle.
- Content files are `.tsx` because they hold JSX (`<Code>`, `<Ar>`,
  `<i lang="en">`). Both locale files are typed as `Unit<id>Content`, so a
  missing field in either fails `tsc`.
- A diagram used inside the notes lives in `_components/`, with its text
  passed in as props.

## 3. Rules that are easy to miss

- **Lab copy never goes in `messages/*.json`**: the root layout sends the
  whole messages file to the browser, so the live site would download the lab
  notes, and code snippets with braces clash with ICU syntax.
- Change both locales together. English is British English; Chinese follows
  the punctuation rules in `CLAUDE.md`.
- Use the production scroll driver `src/lib/scroll/driver.ts` and
  `<ScrollDriverHandoff />`. Unit 03 deliberately keeps its own driver; never
  import from it.
- `<threeLine>` needs `extend({ ThreeLine: Line })` at module level in the
  file that uses it, not in `page.tsx`.
- An area that handles the wheel itself (e.g. `OrbitControls`) needs
  `data-lenis-prevent`; pass `undefined`, not `false`, to turn it off.
- `GizmoHelper` and `<Hud>` take over rendering: debugging only, never with
  `EffectComposer`.
- Scene background comes from `CANVAS_BG_COLOR` in `src/app/lab/const.ts`.

## 4. When a unit overturns a rule

A unit can show that something written down is wrong (unit 11 found that
additive blending makes a dense `Line2` add up with itself, and moved to max
blending). Fix every place that states the old rule, not only the unit:

1. `grep` for the old term across `CLAUDE.md`, `LEARNING.md`, `src/` and
   `scripts/` (both locales of every unit's notes, and code comments in
   production modules).
2. Update `CLAUDE.md` (the rule, its reasons, any open question it settles)
   and `LEARNING.md` (this unit's principles, exercises and acceptance checks,
   and later units that assumed the old rule). These two are private: edit,
   never stage.
3. Update the unit's title in `const.ts` and `LEARNING.md` if it names the
   old approach.
4. In the unit's own notes, keep the discovery: a pitfall (symptom, cause,
   fix) and, where useful, a comparison table in `tables.tsx`.
5. Earlier units' notes stay a record of their time; change only sentences
   that would now mislead.

## 5. Finish the unit

When the user's code passes the unit's acceptance checks in `LEARNING.md`:

- Fill in the notes' `steps`, `pitfalls` and `verifications` from what
  actually happened, in both locales.
- Set the unit's `status` to `"done"` in `const.ts`.
- Check `pnpm tsc --noEmit`, `pnpm lint` and the page in both locales
  (switch the `locale` cookie).
- Code that is ready for production moves out of `/lab` into its proper
  module; the lab page stays as a record.
