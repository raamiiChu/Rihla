---
name: docs-sync
description: Checks whether a change needs the project's written rules and notes updated - CLAUDE.md, .claude/rules/, docs/, lab notes and /lab/patterns - and updates the ones that do, without bloating CLAUDE.md or copying values that will drift. Use when the user asks "檢查是否要文件更新", "有文件要更新嗎", "目前有文件要更新的嗎", "檢查文件是否有要更新的", or names files to check ("e.g. lab, .md"), and after a change that adds a rule, a measured value or a new file.
---

# Keep the docs in step with a change

The docs are public and tracked. They split by job (see the opening of
`CLAUDE.md`'s 架構規則): `CLAUDE.md` holds one-line red lines,
`.claude/rules/*.md` the detail for a domain, `docs/` the reasons and maps.
Update the right layer, not all three.

## 1. List what changed

Run `git status` and `git diff` (plus `git log origin/main..` for commits not
pushed). Note each new rule, new file, renamed identifier, measured value and
copy decision. A change with none of these usually needs no docs.

## 2. Find every place that mentions it

- Grep `CLAUDE.md`, `.claude/rules/`, `docs/` and `.claude/skills/` for the
  identifiers, class names and terms the change touched. A stale sentence is
  worse than a missing one.
- New file or folder: check `docs/file-map.md`, and whether a rules file's
  `paths:` glob should cover it.
- Copy or historical decision (a year, a translation, a place name): record it
  in `.claude/rules/history-and-copy.md`, as `verify-history` says.
- Lab notes and `/lab/patterns`: follow `new-lab-unit` (section 6) rather than
  repeating it here.

## 3. Write at the right layer

- **`CLAUDE.md`**: only a rule that must hold whenever the topic comes up,
  one line, with a pointer to where the reason lives. Each rules file says
  which `CLAUDE.md` section holds its red lines; change both together.
- **`.claude/rules/` or `docs/rule-reasons.md`**: the how and the why.
- **Do not copy tunable values.** Name the variable and the file (`--text-xs`
  in `globals.css`, `SHAPE_FRAMING` in `timeline.ts`) instead of writing
  `15 px` or `0.66w`: the user tunes these by hand, and the doc then
  disagrees with the code without anyone noticing.
- Chinese prose follows the punctuation rules in `CLAUDE.md`; identifiers stay
  as written.

## 4. Check and report

- Run `pnpm lint`: Biome formats Markdown, so tables and lists must pass.
- Report which files changed and why, and which looked related but needed
  nothing. Do not commit; leave that to `commit-check`.
