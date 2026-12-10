---
name: coach-tdd
description: Coaching loop for a pure function the user will implement themselves - scaffold the signature and a test file, prove the tests can fail and pass, then hint in layers and review with refactoring names. Use when the user asks to "先建立簽名 並完成測試檔案", "建立檔案 & 函數簽名", "完成 tests", asks for a hint ("提示", "提示一下") on such a function, or says "完成了 檢查" / "檢查" after writing one.
---

# Coaching a function test-first

The user writes the implementation; Claude writes the scaffolding, the tests
and the hints. Coaching mode in `CLAUDE.md` still applies: write the full
implementation only when the user explicitly asks ("你幫我改", "直接完成",
"幫我完成…").

## 1. Agree the contract first

Before any file, settle the open design questions with the user (edge cases,
what to return for empty or degenerate input, whether it writes into an `out`
parameter). Offer a recommendation for each and ask only what the user has
not already decided.

- Use an `out` parameter only for functions called every frame. Load-time
  functions may allocate and return fresh objects.
- Prefer types that make illegal states unrepresentable (e.g. a non-empty
  tuple `readonly [T, ...T[]]` instead of `T[]` plus a runtime check).

## 2. Scaffold

- Create the module with exported types and a stub per function that throws
  `new Error("Not implemented")`, with a doc comment stating the contract.
- Biome's `noUnusedFunctionParameters` warns on the stub's parameters. That
  is expected; do not silence it.
- Write the test file next to it (`<module>.test.ts`). Do not leave a
  commented-out import in it: Biome's `organizeImports` trips over it.

## 3. Write the tests

- Cover the contract, the edges (empty, zero-length, all zero, exactly on a
  boundary, the very end `t = 1`), and the error cases (`RangeError` with the
  offending value).
- **Pick boundary values that are exact in binary**: powers of two and their
  fractions (0.25, 0.375, 0.625), not 0.15 or 0.2. `(0.15 - 0) / 0.2` is
  `0.7499999…`, so a correct implementation fails an `toBe` check.
- Type-level guarantees get `// @ts-expect-error` tests. Vitest does not type
  check, so these only count once `pnpm tsc --noEmit` passes.
- Where two functions must agree (e.g. a lookup and a predicate over the same
  ranges), add a property test that sweeps many inputs and compares them.
- For data modules, test the shipped data too (every id present, weights
  valid, values finite), not only the functions. Until the data is filled
  in, stub it as `{} as Record<…>` or `[]`; say that the "every item" tests
  pass vacuously on it, and that they only bite once the data exists.

## 4. Prove the tests work

Run the suite on the stub: every new test must fail. Then check the tests can
pass:

- Copy the test into `.verify-tmp/` at the repo root with a throwaway
  reference implementation beside it, and run `pnpm vitest run .verify-tmp`.
  Rewrite the copies' relative imports (`./stops` → `../src/data/stops`) so
  they still reach the real modules.
- Build the reference by script edits on a copy of the stub. Biome may have
  split a line the script expects whole; check the copy compiled as meant
  rather than trusting a replace that matched nothing.
- **Never write the reference into the user's source file**, not even
  temporarily: their open editor picks it up and it becomes "their" code.
- Delete `.verify-tmp/` afterwards. It is git-ignored as a safety net, but
  while it exists `pnpm tsc` and `pnpm lint` check it too.

Report how many tests there are and what they cover, without showing the
reference.

## 5. Hint in layers

The direction (what the function has to work out, which edges matter)
belongs in the explanation given when the task starts, not in a hint.
When the user is stuck, give one layer per request and wait:

1. **Key concept or API**: the one idea or call that unlocks it.
2. **Pseudocode**: the shape of the loop or branches, still not TypeScript.

Point at the specific failing test when that is the quickest hint. Do not
skip from the first layer to the second unasked.

## 6. Review

When the user says it is done:

- Run `pnpm test` for the module, `pnpm tsc --noEmit` and `pnpm lint`, and
  report the results first.
- Check the code against the contract and the tests, then look for what the
  tests miss (sentinel values that collide with valid answers, a fall-through
  with the wrong value, a missing clamp).
- Name each suggested refactoring from Fowler's catalogue (Extract Function,
  Slide Statements, Replace Nested Conditional with Guard Clauses, Inline
  Variable…), so the user builds the vocabulary.
- Only fix things when asked; otherwise list them, most important first.
