# THE DOJO — Rubik's Cube Solver

Entry project for [make.fun — Build the best Rubik's Cube solver, 29 November 2026](https://make.fun/bounty/rubiks-cube-solver-01-run-20261129).

## Status

**Preparation only — not submitted.** The solver sources have not yet been published to this repository.

## Required entry files

The candidate is packaged separately as `dojo-cube-v03.zip`. Upload its **file contents** into this repository's root, not the enclosing directory:

- `main.ts` — Node 22 entry point; reads all ten `/input/i*/cube.txt` instances and writes `/output/i*/solution.txt`.
- `cube.mjs` — cube representation and move definitions.
- `twophase.mjs` — deterministic two-phase search, lookup tables generated at runtime.
- `NOTICE` — upstream copyright/license attribution.
- `LICENSE` — OSI-approved MIT license (already present here).

The candidate modifies the competition kit's MIT-licensed house reference solver, which in turn is derived from cubejs. Read the attribution in `NOTICE`.

## Local verification

Using the original official contest kit:
1. Put the source files above at the repository root.
2. Use Node 22, with no dependency installation.
3. Run `node main.ts` with `MAKEFUN_INPUT_DIR` and `MAKEFUN_OUTPUT_DIR` set to the kit's practice input and a writable output directory.
4. Use the kit's official checker to verify all ten answer files and score the solutions.

Practice-set benchmark reported in development: 10/10 valid, 670,078 points, versus 564,967 house points. **This is a local practice result, not an official remote grade or a guarantee on the hidden final set.** Time and memory must be checked in the same restricted environment as the contest.

## Contest constraints

- 60 seconds for all ten instances, single CPU, 512 MiB memory
- At most 1 MiB of committed repository contents
- Node 22; no installed dependencies or network needed at runtime
- Deterministic execution and byte-identical answer files across reruns
- Entries close **2026-12-02 12:00 UTC**
- Public GitHub repository, signed entry and connected Solana wallet required for submission
- Do not commit API keys, wallet keypairs or the downloaded competition kit

For complete and current rules, use the official competition page and kit.
