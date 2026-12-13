# Fleet

Turn one request into a coordinated fleet of AI agents. Fleet pairs a short
always-on rulebook (`AGENTS.md`) with one primary command (`/fleet-develop`)
that plans the team, enforces single-owner file boundaries, verifies in two
passes, and ships lean, zero-slop code.

## Usage

```text
/fleet-develop build a markdown notes app with search and tests
```

## Install

Exact plugin paths and command namespaces can vary by tool version; check your
tool's documentation if a path differs.

| Tool / IDE | Install Steps & Command |
| :--- | :--- |
| **Antigravity** | Clone into `~/.gemini/config/plugins/fleet`; command is `/fleet-develop`. |
| **Claude Code** | `/plugin marketplace add <repo-url>` then `/plugin install fleet`; command is `/fleet-develop` (may appear as `/fleet:fleet-develop`). |
| **Gemini CLI** | `gemini extensions install <repo-url>`; command is `/fleet-develop`. |
| **Codex** | Copy `AGENTS.md` to your project root and `commands/fleet-develop.md` to `~/.codex/prompts/`. |
| **Cursor** | Copy `adapters/cursor/.cursor` into your project root (`/fleet-develop` command + always-on rule). |
| **Windsurf** | Copy `adapters/windsurf/.windsurf` into your project root (rules + `/fleet-develop` workflow). |
| **GitHub Copilot** | Copy `adapters/copilot/.github/copilot-instructions.md` into your project's `.github/` folder. |
| **Other tools** | Paste `AGENTS.md` as custom instructions and send `core/fleet-develop.md` with your request. |

## What Is Inside

```text
fleet/
  AGENTS.md                                        Canonical always-on rules
  core/fleet-develop.md                            Canonical /fleet-develop playbook
  plugin.json                                      Antigravity manifest
  .claude-plugin/{plugin,marketplace}.json         Claude Code manifests
  gemini-extension.json                            Gemini CLI manifest
  assets/logo.svg                                  Clean SVG mark (128x128)
  scripts/
    lint-hygiene.mjs                               ASCII and banned-phrase linter
    verify-commits.mjs                             Conventional commit auditor
    sync.mjs                                       Generates skills, commands, and adapters
  rules/AGENTS.md                                  Generated Antigravity rules
  skills/fleet-develop/SKILL.md                    Generated Antigravity / shared skill
  commands/fleet-develop.{md,toml}                 Generated Claude / Codex / Gemini commands
  adapters/{cursor,windsurf,copilot}/...           Generated IDE rules, commands, and workflows
```

## Scripts

Zero dependencies (Node.js built-ins only):

```bash
node scripts/lint-hygiene.mjs [paths...]
node scripts/verify-commits.mjs --min 1
node scripts/sync.mjs          # regenerate all 9 derived files
node scripts/sync.mjs --check  # verify generated files are in sync
```

## Contributing

1. Edit `AGENTS.md` or `core/fleet-develop.md` (the only two authored rule/playbook files).
2. Run `node scripts/sync.mjs` to regenerate all 9 derived targets.
3. Run `node scripts/lint-hygiene.mjs`, `node scripts/sync.mjs --check`, and `node scripts/verify-commits.mjs`.
4. Commit logical slices using Conventional Commits.

## License

MIT. See `LICENSE`.
