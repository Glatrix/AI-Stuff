#!/usr/bin/env node
// Audits git commit history for Conventional Commits, ASCII subjects,
// subject length <= 72 chars, non-empty diffs, and an optional minimum count.

import { execFileSync } from 'node:child_process';

const SUBJECT_RE = /^(feat|fix|docs|style|refactor|perf|test|build|ci|chore|revert)(\([a-z0-9._/-]+\))?!?: .+/;
const MAX_SUBJECT_LEN = 72;

function parseArgs(argv) {
  let minCommits = 1;
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === '--min' && argv[i + 1]) {
      minCommits = Number(argv[i + 1]);
      i += 1;
    }
  }
  return { minCommits };
}

function isPlainAscii(text) {
  for (let i = 0; i < text.length; i++) {
    const code = text.charCodeAt(i);
    if (code < 0x20 || code > 0x7e) return false;
  }
  return true;
}

function git(args) {
  return execFileSync('git', args, { encoding: 'utf8' }).trim();
}

const { minCommits } = parseArgs(process.argv.slice(2));
const rawLog = git(['log', '--format=%H%x09%s']);
const lines = rawLog ? rawLog.split(/\r?\n/).filter(Boolean) : [];

const counts = {};
const issues = [];

for (const line of lines) {
  const tabIdx = line.indexOf('\t');
  const hash = line.slice(0, tabIdx);
  const shortHash = hash.slice(0, 7);
  const subject = line.slice(tabIdx + 1);

  const match = SUBJECT_RE.exec(subject);
  if (!match) {
    issues.push(`${shortHash} invalid conventional subject: "${subject}"`);
  } else {
    const type = match[1];
    counts[type] = (counts[type] || 0) + 1;
  }

  if (!isPlainAscii(subject)) {
    issues.push(`${shortHash} non-ASCII characters in subject: "${subject}"`);
  }
  if (subject.length > MAX_SUBJECT_LEN) {
    issues.push(`${shortHash} subject exceeds ${MAX_SUBJECT_LEN} chars (${subject.length}): "${subject}"`);
  }

  // Empty commits are disallowed so history reflects real milestones.
  const stat = git(['show', '--stat', '--format=', hash]);
  if (!stat) {
    issues.push(`${shortHash} empty commit: "${subject}"`);
  }
}

if (lines.length < minCommits) {
  issues.push(`commit count ${lines.length} is below --min ${minCommits}`);
}

const breakdown = Object.entries(counts)
  .sort(([a], [b]) => a.localeCompare(b))
  .map(([k, v]) => `${k}=${v}`)
  .join(', ');

for (const issue of issues) console.error(`ERROR: ${issue}`);
console.log(`${lines.length} commits checked (${breakdown || 'none'}), ${issues.length} issues`);
process.exit(issues.length > 0 ? 1 : 0);
