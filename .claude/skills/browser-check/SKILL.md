---
name: browser-check
description: Looks at a page of the running dev server with headless Chrome - takes screenshots at chosen moments, compares two of them to see whether something moves, and reads the browser console and the Next.js dev log for shader or runtime errors. Use when the user says they cannot see an effect ("我還是沒看到", "沒看出來", "看不出來", "畫面一樣"), when a 3D or animation change needs confirming before saying it works, and for the "page in both locales" check when finishing a lab unit.
---

# Check a page in a real browser

Tests, `tsc` and lint cannot see the canvas. When what the user sees and what
the code should do disagree, look at the page before offering a theory: in an
earlier lab unit 15, three rounds of explanations (Fast Refresh, too small, too dense) were
all wrong, and one pair of screenshots showed the real fault at once.

## 1. Make sure the dev server is up

```sh
curl -s -o /dev/null -w "%{http_code}" http://localhost:3000/<path>
```

`200` means it is running. If not, ask the user to start `pnpm dev` rather than
starting a second server.

## 2. Take a screenshot

Run Chrome headless with SwiftShader (software WebGL), a fresh profile per
shot, and write into the scratchpad, never the repo:

```sh
"/c/Program Files/Google/Chrome/Application/chrome.exe" --headless=new \
  --use-angle=swiftshader --enable-unsafe-swiftshader \
  --window-size=1400,900 --virtual-time-budget=15000 \
  --user-data-dir="<scratchpad>/profile-<n>" \
  --screenshot="<scratchpad>/<name>.png" http://localhost:3000/<path>
```

Then open the PNG with Read.

- **Blank canvas**: the scene is loaded with `dynamic()` and SwiftShader is
  slow, so a short budget often catches it before the first frame. Retry with
  a larger `--virtual-time-budget` (15000–25000) before concluding anything.
- **Taller window** (`--window-size=1400,2700`) captures the whole notes column.
- **Locale**: `--accept-lang=en-GB` gives the English page when no `locale`
  cookie is set; the default profile gets Chinese. With `shot.mjs` (below),
  pass `--lang=ar` or `--lang=zh-TW` instead of copying the script.

## 2b. Catch a moment of a scroll-driven transition

The home page is driven by scroll progress, and a transition inside a station's
dwell can fill only about 1% of the page, so a guessed scroll position usually
lands beside it.

- Print the step boundaries first: a throwaway script in the repo root (delete
  it afterwards) that walks `progress` from 0 to 1 with `getLineTransition`
  and prints where `station from>to` changes; run it with
  `pnpm dlx tsx --tsconfig tsconfig.json <file>`. Aim at the middle of the
  step.
- **A dwell starts on its first step at once.** A station's dwell range begins
  where its flight ends, and the first step (e.g. `path>cloud`) starts right
  there, so there is no "arrival, still the path" moment to aim at. Read the
  printed boundaries instead of assuming one: a shot at `flightEnd + 0.0005`
  is already at `t ≈ 0` of that first step, and a path held for a step needs a
  dwell that opens on `path>path`.
- `shot.mjs` beside this file is that CDP script: it loads a path of the dev
  server, waits for the scene (about 25 s under SwiftShader), then scrolls to a
  fraction of the page (`--scroll=0.11`) and/or clicks a slider (`--slider=0.35`),
  waits again (about 8 s) and writes one PNG. It works better than
  `--screenshot` here. Run `node shot.mjs --out=<scratchpad>/a.png --path=lab/15` (no leading slash: Git Bash rewrites `/lab/15` into a Windows path and the page stays blank).
- **Several moments of one page: a comma list**, `--scroll=0.219,0.2245,0.303`.
  One load, then one shot per position, written as `a-0.219.png`,
  `a-0.2245.png`, …. The load is the slow part, so this takes about half the
  time of separate runs, and it avoids the port clash below.
- A lab demo's slider: click along its track (`--slider`). Keyboard `PageUp`
  does not move it in headless Chrome, so a run of key presses leaves it at 0
  and every shot looks the same; check the readout in the PNG.
- Start the next shot a few seconds after the last one has exited: back-to-back
  launches fight over the debugging port and the second one fails silently,
  leaving no PNG. Check the files exist; retry the missing ones alone. A gap
  of 8 seconds is usually enough; "Chrome did not start" means wait and retry.
- **Phone view**: `--size=390x844` (any width under 600 counts as mobile).
- **Station shots**: print `STATION_LANDINGS` with a throwaway tsx script
  (as above) and shoot a little past each value, for example the landing plus
  0.005, rather than guessing scroll fractions. The finale dwell is near the
  end of the page.
- When a frame shows only the state before or after the step, move by about
  0.003 and shoot again before concluding the effect is missing.

## 2c. An element is there but cannot be seen

Before blaming opacity or an animation, look at the stacking: every `fixed`
layer in the home page has a `z-index`, and a later sibling at the same level
paints over an earlier one, with everything inside it (a dimming layer in the
narration covered the scroll hint, which looked like a faint ghost). Compare
the `z-` classes of the two layers, then raise the one that must stay visible.

## 3. Tell motion from a still frame

One screenshot cannot show movement. Take two with different budgets (for
example 15000 and 17000) and compare a landmark, such as where a tip of the
shape sits.

- Each shot is a fresh page load, so make sure the code did not change between
  them; otherwise the difference may be the edit, not time (this misled the
  unit 15 check once).
- Same image twice while something should animate: a per-frame value is not
  reaching the GPU. Check the R3F uniforms rule in `CLAUDE.md` before blaming
  the user's eyes or the parameters.

## 4. Read the errors

- Console output: add `--enable-logging=stderr --v=0`, redirect stderr to a
  file, and grep for `CONSOLE`. Drop the noise (`React DevTools`, `[HMR]`,
  `THREE.Clock` deprecation, `GPU stall due to ReadPixels`).
- Shader compile errors also land in `.next/dev/logs/next-development.log`
  (`THREE.WebGLProgram: Shader Error`), with the GLSL line number. Check the
  timestamp: the log keeps old errors.
- To confirm the browser runs the current code, grep the compiled chunks in
  `.next/dev/static/chunks/` for a line you just changed.

## 5. Report

Say what the screenshots show, with the full path of each PNG in the
scratchpad, and what the comparison or the logs prove. If the page shows the
user was right and the code is wrong, say so plainly and fix the cause.
Interaction (dragging sliders, orbiting) is beyond this method: describe what
the user should do and what they should see.
