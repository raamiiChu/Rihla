---
name: add-dev-package
description: Vets and installs a new npm package before the project relies on it - checks what it drags in, how old it is and how it loads, installs it with pnpm, confirms nothing unexpected came with it, and records it. Use when a task needs a library ("裝套件", "幫我裝", "pnpm add", "有沒有 library 可以…", "要用哪個套件"), or when choosing between ports of the same library.
---

# Adding a package

A package is cheap to install and expensive to live with. Vet it first, then
check what actually landed in `node_modules`.

## 1. Choose a candidate

- List the realistic options (ports of the same library often exist under
  several names) and compare them with `pnpm view <name> version license
  time.modified dependencies peerDependencies`.
- **Read `peerDependencies`.** pnpm installs missing peers by default, so a
  framework peer comes along whole: `clipper2-js` declares Angular 15 and
  brought in `@angular/core`, `rxjs` and `zone.js` for a geometry routine.
  Prefer a package with no dependencies for build scripts.
- **Check the release date** with `pnpm view <name> time --json`. Pick a
  version at least two weeks old; a release from the last few days has had no
  time for its problems to surface. A `latest` tag that points at a
  prerelease (`1.5.4-3.abc`) is a reason to pin the plain version.
- Check how it loads (`main`, `module`, `exports`, `types` in its
  `package.json`): CommonJS works from `tsx` and Vitest; a package without
  types needs `@types/…` or a local declaration.
- Tell the user which one and why before installing.

## 2. Install

- Build-script-only packages go in `devDependencies` (`pnpm add -D`); see the
  list in `CLAUDE.md` under 技術選型. Pin the exact version you vetted
  (`pnpm add -D name@x.y.z`).
- On Windows, `EPERM: operation not permitted, rename …_tmp_…` is a file lock
  (antivirus, a running dev server). Retry once before looking further.

## 3. Check what came with it

- `pnpm why <peer>` for each peer it declares, and look in
  `node_modules/.pnpm` for anything unexpected.
- If it brought too much, `pnpm remove` it, run `pnpm prune` so the orphaned
  packages leave the store, and confirm `git diff package.json pnpm-lock.yaml`
  is clean before trying the next candidate.
- Read the API you need in its `.d.ts` and, when behaviour matters (default
  arguments, precision, overloads), in the compiled source, rather than
  trusting memory of another port.

## 4. Record it

- Add it to the `devDependencies` list in `CLAUDE.md` (技術選型) when it is
  build-only, and to the version table when it is a main dependency.
- If a candidate was rejected for a reason worth remembering (a framework
  peer, say), note it where the package is used in `CLAUDE.md`, so the next
  search does not land on it again.
- Run `pnpm test`, `pnpm tsc --noEmit` and `pnpm lint`; commit
  `package.json` and `pnpm-lock.yaml` with the change that uses the package.
