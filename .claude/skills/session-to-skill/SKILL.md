---
name: session-to-skill
description: Reviews the current session once a piece of work wraps up and decides whether anything in it should become a new skill or change an existing one. Use when the user asks to review the session for skills, says a stretch of work is done and wants to capture how it went, or asks things like "這次有什麼適合寫成 skill", "回顧這個 session", "要不要更新 skill".
---

# Session to skill

Turn what this session taught into skills, without turning everything into one.
A skill is a **procedure** that will run again. Facts, preferences and one-off
decisions belong elsewhere.

Nothing is written until the user has approved the proposal.

## 1. Take stock of what already exists

- Read every `SKILL.md` under `.claude/skills/` (project) and
  `~/.claude/skills/` (personal), so a proposal can update a skill rather than
  duplicate it.
- Skim `CLAUDE.md` and the memory index (`MEMORY.md`) for the same reason:
  a rule already recorded there does not need a skill to repeat it.

## 2. Review the session

Work from the conversation in context. If it was compacted, the summary names
the transcript file (`~/.claude/projects/<project>/<session>.jsonl`); read the
parts the summary glosses over before judging them.

Look for:

- **Repeated workflows**: the same sequence of steps done twice or more
  (e.g. scaffold a signature → write tests → check they fail on the stub →
  check they pass on a throwaway reference).
- **Corrections**: places where the user stopped, redirected or fixed the
  approach. These show what a skill must say explicitly.
- **Pitfalls found the hard way**: errors, failed attempts and their fixes
  (e.g. floating-point boundaries, a shell quoting failure, a lint rule).
- **Checklists**: things that had to be checked before a step counted as done
  (tests, type check, lint, which files to stage).
- **Task-specific rules in `CLAUDE.md`**: sections that only matter for one
  kind of task. Moving them into a skill keeps them out of every session's
  context.
- **Gaps in existing skills**: a skill that was used but missed a step, gave
  stale advice, or was not triggered when it should have been (a description
  problem).

## 3. Sort each candidate

| Where it goes | When |
|---|---|
| **New skill** | A multi-step procedure that will recur, with steps or pitfalls worth writing down. |
| **Update a skill** | It refines, corrects or extends a procedure an existing skill already covers. |
| **`CLAUDE.md`** | A project rule that applies to all work, not one task. Suggest the edit; the user owns this file. |
| **Memory** | A fact about the user, their preferences or the project's state, not a procedure. |
| **Hook** | A rule that must never be broken (e.g. never stage a private file). A skill relies on being loaded; a hook is enforced. |
| **Test or lint rule** | Something code can check. |
| **Drop** | A one-off, or already covered. |

Hold back a new skill when the procedure has only happened once and is still
changing (say so and suggest revisiting later), or when a single command does
the job.

## 4. Propose, then wait

Show one table: candidate, where it goes, why (with the moment in the session
that prompted it), and for skills, the proposed `name` and the triggering
situations. Put the strongest candidates first and keep it short; three good
candidates beat ten weak ones.

Ask the user which to act on (`AskUserQuestion`, multi-select). Do not write
anything before the answer.

## 5. Write or update

For each approved skill:

- One directory per skill: `.claude/skills/<name>/SKILL.md`. `name` is
  kebab-case and matches the directory.
- **Frontmatter `description`** decides when the skill loads: say what it does
  and list the situations and phrases that should trigger it, including the
  Chinese phrasing the user actually uses.
- **Body**: numbered steps in imperative mood, each with the reason when it is
  not obvious. Put pitfalls next to the step they belong to, not in a list at
  the end.
- Keep `SKILL.md` short. Move long reference material (tables, templates,
  examples) into files beside it and link to them.
- **Refer to `CLAUDE.md` rather than copying it**, unless the section is being
  moved out of `CLAUDE.md` into the skill. In that case, propose replacing the
  section with a one-line pointer to the skill and ask before editing.
- A skill that writes code must respect coaching mode: by default it explains
  and scaffolds, and writes the full implementation only when the user asks.
- Write in British English, keeping library identifiers as they are.

For updates, edit the existing file in place and keep its structure; do not
rewrite parts the session gave no reason to touch.

## 6. Check before finishing

- **The repo is public.** Skills under `.claude/skills/` are committed unless
  excluded. Make sure a skill contains nothing private: no content from
  `LEARNING.md` or other git-excluded planning documents, no roadmap details,
  no personal information. If a skill needs such content, ask the user whether
  to put it in `~/.claude/skills/` or exclude it via `.git/info/exclude`.
- The frontmatter parses (`name`, `description`), and the name matches the
  directory.
- Do not commit. Report what was created or changed, with links to the files,
  and list the candidates that went to `CLAUDE.md`, memory or hooks as
  suggestions for the user to confirm.
