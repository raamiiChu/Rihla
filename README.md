# Rihla

[繁體中文](README.zh-TW.md) | English

A scroll-driven 3D web experience built around the travels of Ibn Battuta, with a single line running through the whole journey.

Status: practice project, finished.

## Live demo

[Rihla on Vercel](https://rihla-ibn-battuta.vercel.app/)

## Screenshots

![Tangier, the first stop: a dotted globe with a glowing marker on Tangier, the stop's copy at the left and the station bar along the bottom](docs/images/tangier.png)

The journey opens on a dotted globe, locked on Tangier in 1325.

![Samarkand: the line has gathered into a glowing eight-pointed Islamic geometric star](docs/images/samarkand.png)

At each stop the line gathers into a shape. Samarkand takes an eight-pointed star.

![The finale at Fez: the full route glowing in gold across the globe, with the Arabic title of the Rihla below it](docs/images/finale.png)

The camera pulls back to the globe, where the whole route lights up.

## Features

- Starts from Tangier on a dotted globe. As you scroll, the camera follows a glowing line through eight stops, then pulls back to the globe, where the line settles into the Arabic calligraphy title of the _Rihla_
- At each stop the line gathers into a shape, then spreads out and carries on
- Each stop's dwell section shows its copy and a quotation from the Arabic original
- A SKIP button moves to the next stop, and the station bar at the bottom jumps to any stop
- British English (`en-GB`), Traditional Chinese (`zh-TW`) and Arabic (`ar`, right to left), switchable on the fly
- Respects the system's reduced-motion setting

## My Role

- The [design draft](docs/design-draft.html) (HTML source; open it in a browser) came from a Claude artifact; development, design and historical research were done in collaboration with AI
- This is a practice project run in "coaching mode": I write the code first, and Claude explains the principles, gives hints and reviews my code (see "協作方式" in `CLAUDE.md`)

## Tech stack

- Next.js 16 (App Router), React 19, TypeScript 5
- three, React Three Fiber 9, drei 10, `@react-three/postprocessing` (Bloom)
- Lenis 1 (smooth scrolling), zustand 5 (scroll state), Motion 14 (DOM animation)
- Tailwind CSS 4, shadcn/ui
- next-intl 4
- Vitest 5, Biome 2
- fontkit, world-atlas, d3-geo (build scripts only)

## Design decisions

- **One line throughout**: the route on the globe, the travel path, each stop's shape and the point cloud are the same fixed-size line morphing between states. There is no hard scene cut between the globe and the abstract space
- **Scroll state stays out of React subscriptions**: `progress` is read only through `useScrollStore.getState()`. DOM that must follow it every frame uses `subscribe` with a ref and writes to `style` directly, without a React re-render
- **One source for the timeline**: the camera, station switching, navigation and morph timing all read each stop's progress range from `src/data/timeline.ts`. No other module keeps its own copy of the numbers
- **Globe and calligraphy computed at build time**: `pnpm build:data` writes JSON that is committed to the repo. The front end never tests whether a point is on land and never lays out Arabic text at run time
- More detailed design patterns are collected on the `/lab/patterns` page of the practice area. It runs only locally with `pnpm dev` and is not available on the production URL

## Project documents

These documents are written in Chinese. They record the project's rules, its practice exercises and its design trade-offs:

- [`CLAUDE.md`](CLAUDE.md): architecture rules and working method; also the project instructions Claude Code reads
- [`LEARNING.md`](LEARNING.md): the practice syllabus, with the principles, exercises and acceptance checks for each unit
- [`docs/`](docs): the reasons behind the rules (`rule-reasons.md`), development phases (`roadmap.md`), reference sites and a file map
- [`.claude/rules/`](.claude/rules): detailed rules loaded by file path, including the fact-checking record for the stops and copy

## Getting Started

### Requirements

- Node.js 22 (`@types/node` is version 22; the project has no `.nvmrc` or `engines` field)
- pnpm 10 (`packageManager` in `package.json` is pnpm 10.28.0)

### Installation

```bash
git clone https://github.com/raamiiChu/Rihla.git
cd Rihla
pnpm install
pnpm dev
```

Open http://localhost:3000. If you see the dotted globe and the title, it is working.

### Running the tests

```bash
pnpm test
```

### Regenerating the build data

The JSON for the dotted globe and the calligraphy outlines is already in the repo. You only need to rerun this after changing a build script:

```bash
pnpm build:data
```

## Folder structure

```text
src/app/          pages, layouts, and the DOM and 3D scene components of the home page
src/app/lab/      practice area: exercises and reference pages by unit (local `pnpm dev` only)
src/components/   shared components (language switch, smooth scrolling, shadcn/ui)
src/data/         stops, route, timeline and other data
src/lib/          pure functions: camera, timeline, line morphing, globe and shapes
src/stores/       scroll state (zustand)
src/hooks/        custom hooks
src/i18n/         locale detection and next-intl setup
messages/         copy in en-GB, zh-TW and ar
scripts/          build-data and practice scripts
assets/           fonts and calligraphy test files used by the build scripts
```

## Author

[raamiiChu](https://github.com/raamiiChu)

## Licence

MIT. See [LICENSE](LICENSE).

The Arabic calligraphy outlines are computed from a layout set with the [Amiri](https://github.com/aliftype/amiri) typeface. Practice unit 01 also compares it with [Noto Naskh Arabic](https://github.com/notofonts/arabic). Both are under the SIL Open Font License 1.1, and each licence file sits next to its font in `assets/fonts/`.
