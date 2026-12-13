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

## 5. Quotations from the Arabic original

Never write Arabic from memory, and never take it from someone else's recall
(a quotation from the design side read `للوكور` where the edition has
`للوكون`). Check every line against a text you have in front of you.

- **Get a machine-readable text, not a summary.** A fetch tool that summarises
  pages cannot be trusted for exact wording. Download the raw file with `curl`
  into the scratchpad and search it with Grep. OpenITI keeps the Academy
  (Rabat) edition of the Rihla as Shamela 11769, and Ibn Jubayr's Rihla as
  Shamela 10883 (raw files on GitHub, in the `0800AH` and `0625AH` repositories).
  Hindawi and archive.org are PDFs: stop there rather than guess.
- **Cite the page.** The file carries `PageV<volume>P<page>` markers; find the
  last marker above the line (`awk` over the file) and put "vN pM" in the data
  comment, with the edition's name.
- **Check the text is not the editor's.** The Rihla is polished by Ibn Juzayy:
  rhymed prose may be his, and some descriptions are borrowed (Mecca, Medina,
  Damascus from Ibn Jubayr). Search the other text for a few distinctive words
  from the line; a miss with one edition does not clear it, so say so in the
  comment.
- **Take a whole clause.** Cut at a comma, not mid-phrase, and check that a
  pronoun such as `هي` or `به` still has something to refer to once the
  sentence before it is gone; the translation may need to supply the noun.
- **Check number and form against the grammar**, not the gloss: `جبالا` is a
  plural, so "mountains". Keep the edition's spelling (`ألفى`) and note a
  variant you know of.
- **Harakat**: keep them if the edition has them; if it has none, add none.
- **Delegated research**: brief the agent to copy only text it fetched, with
  the source and page, and to say when the text is bare. Treat its reply as
  leads: confirm each chosen line yourself in the downloaded file.
- Mind the voice: a line may be Ibn Juzayy's, not the traveller's; say whose.
- Do not pick a line that names a place whose site is unknown.

## 6. Record the decisions

Update `.claude/rules/history-and-copy.md` (private, never staged) with the sources followed,
the removals and why, the inferences, the open disputes and the barred names.
Mention in the reply what was recorded.
