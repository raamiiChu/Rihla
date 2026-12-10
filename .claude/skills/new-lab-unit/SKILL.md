---
name: new-lab-unit
description: Sets up or extends a practice unit under /lab - the page, the bilingual notes split from their layout, the 3D scene loader, and the unit list entry - and marks it done when it passes. Use when starting any lab unit ("開始單元 12", "開始單元 <編號>", "建立單元"), adding notes or a demo to one, or finishing one ("單元完成", "更新 status"). Also for lab reference pages that are not units, such as /lab/patterns and /lab/shapes ("參考頁", "在 lab 多開個頁面", "寫進筆記"), and for checking whether /lab/patterns should list new production files after a commit ("需要更新 lab 內容嗎", "要更新 lab/pattern 嗎").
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
- A `"page"` unit can also have a build script when its demo reads build
  output (unit 14's globe points). The script still lives in `scripts/lab/`
  with a `"lab:<id>"` entry, but writes into the unit's `_data/` so the page
  can import it, and the output is committed. Exclude those files from Biome
  in `biome.json` (`files.includes`, e.g. `"!src/app/lab/(details)/<id>/_data/*.json"`),
  as for `src/data/glyphs`: otherwise `pnpm lint` fails on the generated JSON.
  Exclude only the generated files, not the whole `_data/`, which also holds
  `.ts` modules.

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

### Adding a table section to the notes

1. In `tables.tsx`, put the shared data (code names, numbers) in a
   `Record<Key, …>` and export the key type.
2. In `types.ts`, add the section to `Unit<id>Content`: `title`, `intro`,
   `caption`, `columns`, `rows: Record<Key, ReactNode>`, and `terms:
   Concept[]` if explanations follow the table.
3. In `tables.tsx`, write `get<Name>Table(labels)` returning `{ columns, rows }`
   for `DataTable`, and re-export it from `_content/index.ts`.
4. Fill the section in both locale files, then render it in `Notes.tsx`.

- `Column.label` is a `string`: pass a plain name, not `<Code>`.
- When two sections render terms as a `dl`, extract a local `TermList` in
  `Notes.tsx` rather than copying the markup.
- Numbers worked out by hand get a one-line comment saying where they come
  from.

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

## 4. Observation steps

Some steps need no code: they ask the user to look at the demo and explain
it (where a threshold is crossed, what a toggle changes). Coach them as
predict-then-verify:

1. Give the principle, the inputs as a table (e.g. each colour's linear
   values) and the formula, with the answer cells left as `?`. Do not work
   the result out for them.
2. Ask for a prediction the demo can confirm: ranges of a slider and what
   happens in each, or every combination of the toggles.
3. Say exactly how to check it in the browser (which value to hold, which
   slider to move, what to zoom in on), and add one "think only" comparison
   if it helps (another blending mode, another setting).
4. Compare their answer with the numbers. Explain any surprise in what they
   saw (e.g. a colour that clamps to white on output) from the same
   principle, and trace it to the library source when the reason is there.
5. Record it in the notes as a table section (see section 2), with the
   formula in the intro and the conclusions as terms, then mark the step
   done.

## 5. When a unit overturns a rule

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

## 6. Finish the unit

When the user's code passes the unit's acceptance checks in `LEARNING.md`:

- Undo any temporary change an observation step asked for (a reverse test
  that breaks the code on purpose, a value hard-coded to compare). Read the
  files again rather than trusting memory; the notes describe the restored
  code, not the experiment.
- Fill in the notes' `steps`, `pitfalls` and `verifications` from what
  actually happened, in both locales.
- Set the unit's `status` to `"done"` in `const.ts`.
- If the unit (or the production work around it) used a design pattern not
  yet on `/lab/patterns`, add an entry there in both locales
  (`src/app/lab/patterns/_content/`), and add the unit's files to an existing
  entry's `inProject` where they are a clearer example. List the unit under
  each pattern it practised in `_content/units.ts` (shared by both locales;
  leave a pattern empty rather than force a link). Only patterns the
  code actually uses; each entry opens with a plain-words analogy (`eli5`),
  then `details`, then the files.
- Check `pnpm tsc --noEmit`, `pnpm lint` and the page in both locales
  (switch the `locale` cookie).
- Code that is ready for production moves out of `/lab` into its proper
  module; the lab page stays as a record.

## 7. Reference pages

Some lab pages are not syllabus units but collect knowledge across them
(`/lab/patterns`, `/lab/shapes`). Before adding one, check the content does
not belong on an existing page: patterns are how code is organised;
algorithms and maths go elsewhere. Copy the newest reference page's
structure:

1. Put it at `src/app/lab/<name>/`, outside `(details)`: one column, no demo
   pane, no entry in `UNITS` and no unit number.
2. `page.tsx` opens with `<NotesNav />` (back link and locale switcher), then
   the title, intro and a contents list linking to each entry's anchor.
3. Content lives in `_content/` as for units: `types.ts`, both locale files
   and a `use<Name>Content()` hook. Ids, anchors and data shared by both
   locales (such as `patterns/_content/units.ts`) go in their own file, not in
   each locale.
4. Each entry opens with a plain-words analogy (`eli5`) in the gold box, then
   the detail. Only cover what the project actually uses.
5. Interactive previews are client components that take plain strings as
   props (functions cannot cross from a Server Component); they call the
   production modules in `src/lib/` rather than a copy of the maths. Use the
   shared `Slider` from `@/components/ui/slider`.
6. Add a row to the "Reference" list on the lab index (`src/app/lab/page.tsx`)
   and its label to `index` in `src/app/lab/_i18n.ts`.
7. Historical or cultural claims in the copy follow the fact-checking rules
   in `CLAUDE.md`: leave out what has not been checked rather than guess.

### Keeping `/lab/patterns` current after production work

Production work outside any unit (new modules in `src/lib/`, `src/data/`,
components in `src/app/_components/`) can be a clearer example of a pattern
than what the page lists. Check after such a change is committed, or when
asked ("需要更新 lab 內容嗎", "要更新 lab/pattern 嗎"):

1. Read the entries' `inProject` lists in `patterns/_content/notes.en-GB.tsx`
   and compare them with the new files. A file earns a row when it shows a
   side the entry lacks (the caller's side of an out parameter, a shell next
   to a core), not merely because it uses the pattern again.
2. Propose a short table first: entry, file, the point its row makes. Edit
   only once the user agrees. Prefer rows in existing entries; a new entry
   needs a pattern the page does not cover yet.
3. Write both locales together, then run `pnpm biome check --write` on
   `_content/` and `pnpm tsc --noEmit`. Watch for JSX dropping a space
   where text and `<Code>` meet across a line break; add `{" "}`.
4. A unit status, the unit's notes and `units.ts` do not change: this is
   not unit work.
