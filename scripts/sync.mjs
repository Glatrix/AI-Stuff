#!/usr/bin/env node
// Syncs canonical AGENTS.md and core/fleet-develop.md into skills, commands,
// workflows, and IDE adapter files. Use --check to verify without writing.

import fs from 'node:fs';
import path from 'node:path';

const rootDir = process.cwd();
const checkOnly = process.argv.includes('--check');
const rulesPath = path.join(rootDir, 'AGENTS.md');
const playbookPath = path.join(rootDir, 'core', 'fleet-develop.md');

if (!fs.existsSync(rulesPath) || !fs.existsSync(playbookPath)) {
  console.error('ERROR: AGENTS.md and core/fleet-develop.md are required.');
  process.exit(1);
}

// Normalize to LF so generated files stay identical across platforms.
const rules = fs.readFileSync(rulesPath, 'utf8').replace(/\r\n/g, '\n');
const playbook = fs.readFileSync(playbookPath, 'utf8').replace(/\r\n/g, '\n');

// Guard TOML multiline string safety before generating commands/fleet-develop.toml.
if (playbook.includes('"""') || playbook.includes('\\')) {
  console.error('ERROR: core/fleet-develop.md must not contain triple quotes (""") or backslashes (\\) for TOML output.');
  process.exit(1);
}
if (!playbook.includes('{{REQUEST}}')) {
  console.error('ERROR: core/fleet-develop.md must contain the {{REQUEST}} token.');
  process.exit(1);
}

const DESC = 'Plan, staff, run, verify, and ship a build with a fleet of AI agents. Usage: /fleet-develop <what you want built>';

function renderBody(requestToken) {
  // Split/join avoids JS String.replace special "$" substitution behavior.
  return playbook.split('{{REQUEST}}').join(requestToken);
}

const skillBody = renderBody('the request the user wrote after /fleet-develop (or in their message)');
const claudeBody = renderBody('$ARGUMENTS');
const geminiBody = renderBody('{{args}}').trimEnd();
const cursorCmdBody = renderBody('the request the user typed with this command');

const CURSOR_RULE_HEADER = [
  '---',
  'description: Fleet collaboration and craft rules',
  'alwaysApply: true',
  '---',
  ''
].join('\n');

const TARGETS = [
  { rel: 'rules/AGENTS.md', content: rules },
  { rel: 'adapters/copilot/.github/copilot-instructions.md', content: rules },
  { rel: 'adapters/windsurf/.windsurf/rules/fleet.md', content: rules },
  { rel: 'adapters/cursor/.cursor/rules/fleet.mdc', content: CURSOR_RULE_HEADER + rules },
  {
    rel: 'skills/fleet-develop/SKILL.md',
    content: `---\nname: fleet-develop\ndescription: ${DESC}\n---\n\n${skillBody}`
  },
  {
    rel: 'commands/fleet-develop.md',
    content: `---\ndescription: ${DESC}\nargument-hint: <what you want built>\n---\n\n${claudeBody}`
  },
  {
    rel: 'commands/fleet-develop.toml',
    content: `description = "${DESC}"\nprompt = """\n${geminiBody}\n"""\n`
  },
  {
    rel: 'adapters/cursor/.cursor/commands/fleet-develop.md',
    content: cursorCmdBody
  },
  {
    rel: 'adapters/windsurf/.windsurf/workflows/fleet-develop.md',
    content: `---\ndescription: ${DESC}\n---\n\n${skillBody}`
  }
];

let outOfSync = 0;

for (const target of TARGETS) {
  const fullPath = path.join(rootDir, target.rel);
  const existing = fs.existsSync(fullPath)
    ? fs.readFileSync(fullPath, 'utf8').replace(/\r\n/g, '\n')
    : null;

  if (existing === target.content) {
    if (!checkOnly) console.log(`ok: ${target.rel}`);
    continue;
  }

  if (checkOnly) {
    console.error(`out of sync: ${target.rel}`);
    outOfSync += 1;
  } else {
    fs.mkdirSync(path.dirname(fullPath), { recursive: true });
    fs.writeFileSync(fullPath, target.content, 'utf8');
    console.log(`synced: ${target.rel}`);
  }
}

if (checkOnly) {
  if (outOfSync > 0) {
    console.error(`${outOfSync} generated file(s) out of sync. Run: node scripts/sync.mjs`);
    process.exit(1);
  }
  console.log(`all ${TARGETS.length} generated files in sync`);
}
