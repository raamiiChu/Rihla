---
name: verify-history
description: Checks historical and geographical facts before they go into data or copy - compares sources, marks inferences and disputes in comments, looks up coordinates instead of recalling them, and keeps self-made place-name transliterations out of the copy. Use when writing route or station data (waypoints, coordinates, years), station narration, quotes or the summary, or when the user asks to check facts or place names ("查證", "確認一下地名的翻譯", "文案", "史實", "座標").
---

# Verifying history and geography

The site makes claims about a real journey, so every fact in data or copy
must trace to a source. Read `.claude/rules/history-and-copy.md` first: it holds the
sources, the route and its disputes, the barred place names and the copy rules
(wording for disputed passages, punctuation, quotations). Follow it rather
than repeating it here. The short red lines are in `CLAUDE.md` under 旅程站點與文案.

## 1. Compare at least two sources

- Read the primary chronological source first, then a second one for what it
  leaves out. Fetch the pages; do not rely on memory of what they say.
- Note every point where they disagree, and which one the data follows.
- Leave out what neither source supports (a stop the route "probably" passed
  but no source names), rather than guessing.

## 2. Label what is not stated outright

In data, add a short comment on the line itself:

- **Inferred**: the source implies it but does not say it (e.g. "only says he
  left Egypt in a small ship"), and which source the inference rests on.
- **Uncertain**: scholars disagree on a site; name the candidate chosen.
- **A gloss**: a modern author's identification, not the traveller's words.

Copy never names an uncertain place, and uses hedged wording for anything
inferred.

## 3. Look up coordinates; do not recall them

- Search for every site that is a ruin, a vanished town or a disputed
  identification. Recall is unreliable here: two coordinates written from
  memory were off by up to a degree of longitude.
- Prefer the ruin or the identified site over a modern town of the same name
  or the regional centre (the oasis he stopped at, not the region's capital).
- For an island or a region visited as a whole, pick one representative point
  and say why in the comment.
- Two decimals is enough at globe scale. Where only an approximate location
  exists, write "Approximate:" in the comment.
- List the sources in the reply.

## 4. Check translated place names

- Use the name in common use in Taiwan; check it rather than assume it (two
  names had a more common Taiwanese form than the first choice).
- Where no common Chinese name exists, a transliteration may be used in data
  and notes, but record it in `.claude/rules/history-and-copy.md` as barred from copy,
  and tell the user. Historical names from old Chinese records are not modern
  names either.
- Let the user decide between two common renderings.

## 5. Record the decisions

Update `.claude/rules/history-and-copy.md` (private, never staged) with the sources followed,
the removals and why, the inferences, the open disputes and the barred names.
Mention in the reply what was recorded.
