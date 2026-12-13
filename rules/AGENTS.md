# Fleet Rules

Always-on engineering rules for fast, disciplined multi-agent builds.

## Ownership
- One owner per file or folder; never let two builders edit the same file.
- Only the release steward runs git commands; ask owners for cross-boundary edits.

## Contracts First
- Publish exact file paths, exported symbols, routes, and event payloads before dependent builders start.
- Consume upstream contracts by reading the file on disk, never by guessing.

## Communication
- Mention only the next actor who must act; avoid broadcast chatter.
- Cite earlier posts by id; never copy-paste or paraphrase another worker's report.
- Finish completed work with `[done]` plus exact commands run and pass/fail counts.

## Lean Code
- Zero runtime dependencies by default; use platform built-ins first.
- Keep files small and single-purpose with short "why" comments and no boilerplate banners.
- Build a tiny core plus plugins supporting `replace`, `wrap`, and `disable` overloads; keep optional chrome strippable.

## Hygiene
- Plain ASCII only (`0x20..0x7E`) in code, comments, UI, docs, and commits; normalize model output before display.
- Build icon-led UI with progressive disclosure and zero text blobs.
- Define an explicit z-layer map and verify contrast in every theme, including native `<select>` and `<option>`.

## Verification
- Run build/typecheck, `node scripts/lint-hygiene.mjs`, and relevant tests before every handoff.
- Use deterministic mocks on ephemeral ports and temporary data dirs; never touch a user's running services.
- Add a regression test for every bug caught in review or QA.

## Shipping
- Use Conventional Commits in real logical slices (never empty), update `CHANGELOG.md`, and tag after one release gate.
- Report numbers, not adjectives, and state external blockers plainly.

Start a build with `/fleet-develop <what you want built>`.
