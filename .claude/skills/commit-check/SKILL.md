---
name: commit-check
description: Checks and commits the finished part of the work without sweeping in anything else - runs tests, type check and lint, stages only the files that belong to this change, writes the message, and stops before pushing. Use when the user says "先 commit", "commit", "幫我 commit", or "先 commit，然後…".
---

# Commit only what is finished

The working tree usually holds more than the finished change: the user's own
work in progress (often a lab unit and its `const.ts` entry) and temporary
tools (debug components marked `TEMPORARY`). Only the finished change goes in.

## 1. Check

```sh
pnpm test
pnpm tsc --noEmit
pnpm lint
```

These run over the whole working tree, so the user's work in progress is
checked too. When something fails, look at where:

- **In this change's files**: stop and report it. Do not commit around it.
- **Only in the user's work in progress** (a half-written lab unit, say):
  list the failures, say they are outside this change, and ask whether to
  commit anyway. Do not fix the user's code to get the check through.
- **Unclear** (a type error in this change caused by an unfinished file it
  imports, say): treat it as part of this change and ask.

## 2. Choose the files

- Run `git status` and sort every changed or untracked path into
  **this change**, **the user's work in progress** and **temporary**.
  Sort from a fresh `git status` and `git diff <file>`, not from what the
  session remembers: the user may have committed their own changes in the
  meantime, leaving a file that once mixed both holding only this change.
- Stage this change's files by name (`git add <paths>`). Never `git add -A`
  or `git add .`.
- If a file mixes this change with something else (e.g. `Scene.tsx` with a
  temporary mount), ask before staging it, or stage only the relevant hunks
  when they separate cleanly.
- A file can also mix two *finished* changes that belong in separate commits
  (`Scene.tsx` mounting both a star field and some island dots). `git add -p`
  needs a terminal, so split it by hand: copy the file aside, delete the second
  change's lines from the working copy, stage and commit the first change,
  copy the saved file back, then stage and commit the second. Run `git diff`
  on the file after restoring it, to be sure nothing was lost.
- `.vscode/settings.json` often gains `cSpell.words` entries from the editor
  while a change is made. They are not part of the feature commit; leave them
  out of it and, when the user asks, commit them on their own as `chore:`.
- Other sessions can edit the same working tree while this one runs: files
  modified or created that this session never touched (another person's
  `rail.ts`, a skill and its script), and commits in `git log` that this
  session did not make. Leave them out, name them in the report, and do not
  count them as this change.
- Never stage `CLAUDE.md`, `LEARNING.md` or anything under `docs/` or
  `.claude/rules/`. They are
  private planning documents and the repo is public. They are in
  `.git/info/exclude`, so they should not appear; if they do, stop and tell
  the user.
- When unsure which group a file belongs to, ask.

## 3. Write the message

- Conventional Commits, as in `git log`: `feat:`, `fix:`, `refactor:`,
  `test:`, `docs:`, with a `(lab)` scope for `/lab` work.
- British English, describing what the change does for the project, not the
  steps taken.
- End with the attribution line the session's instructions give.
- Split unrelated changes into separate commits.

## 4. Report and stop

- Show the commit hash and subject, and list what was deliberately left out
  and why (work in progress, temporary).
- Do not push. Say how far ahead of the remote the branch is and ask.
