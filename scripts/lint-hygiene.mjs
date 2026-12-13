#!/usr/bin/env node
// Scans text files for non-ASCII bytes and optional forbidden phrases.
// Zero dependencies; works inside or outside a git repository.

import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const BINARY_EXTS = new Set([
  '.png', '.jpg', '.jpeg', '.gif', '.webp', '.ico',
  '.pdf', '.zip', '.woff', '.woff2'
]);
const SKIP_DIRS = new Set(['.git', 'node_modules']);

function loadConfig(rootDir) {
  const cfgPath = path.join(rootDir, '.hygiene.json');
  if (!fs.existsSync(cfgPath)) return { forbidden: [], ignore: [] };
  const raw = JSON.parse(fs.readFileSync(cfgPath, 'utf8'));
  return {
    forbidden: Array.isArray(raw.forbidden) ? raw.forbidden.map(String) : [],
    ignore: Array.isArray(raw.ignore) ? raw.ignore.map((p) => String(p).replace(/\\/g, '/')) : []
  };
}

function isIgnored(relPath, prefixes) {
  const norm = relPath.replace(/\\/g, '/');
  return prefixes.some((p) => norm === p || norm.startsWith(p.endsWith('/') ? p : `${p}/`) || norm.startsWith(p));
}

function listTrackedFiles(rootDir) {
  try {
    const out = execFileSync('git', ['ls-files', '-z'], { cwd: rootDir, stdio: ['ignore', 'pipe', 'ignore'] });
    return out.toString('utf8').split('\0').filter(Boolean);
  } catch {
    return null;
  }
}

function walkFiles(dir, rootDir, out = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (SKIP_DIRS.has(entry.name)) continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      walkFiles(full, rootDir, out);
    } else if (entry.isFile()) {
      out.push(path.relative(rootDir, full).replace(/\\/g, '/'));
    }
  }
  return out;
}

function collectTargets(rootDir, args) {
  if (args.length > 0) {
    const files = [];
    for (const arg of args) {
      const full = path.resolve(rootDir, arg);
      if (!fs.existsSync(full)) continue;
      const stat = fs.statSync(full);
      if (stat.isDirectory()) walkFiles(full, rootDir, files);
      else if (stat.isFile()) files.push(path.relative(rootDir, full).replace(/\\/g, '/'));
    }
    return files;
  }
  return listTrackedFiles(rootDir) ?? walkFiles(rootDir, rootDir);
}

function hintForCodePoint(cp) {
  if (cp === 0x2014) return 'em dash';
  if (cp === 0x2013) return 'en dash';
  if (cp === 0x2018 || cp === 0x2019 || cp === 0x201c || cp === 0x201d) return 'smart quote';
  if (cp === 0x2026) return 'ellipsis';
  if (cp === 0x00a0) return 'nbsp';
  if (cp >= 0x1f000 || (cp >= 0x2600 && cp <= 0x27bf)) return 'emoji';
  return `non-ASCII U+${cp.toString(16).toUpperCase().padStart(4, '0')}`;
}

function scanFile(relPath, absPath, forbidden) {
  const buf = fs.readFileSync(absPath);
  const violations = [];
  const text = buf.toString('utf8');
  const lines = text.split('\n');

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    let col = 1;
    for (const ch of line) {
      const cp = ch.codePointAt(0);
      // Allow printable ASCII (0x20..0x7E) plus tab and CR.
      if (cp > 0x7e || (cp < 0x20 && cp !== 0x09 && cp !== 0x0d)) {
        violations.push(`${relPath}:${i + 1}:${col} disallowed character (${hintForCodePoint(cp)})`);
      }
      col += 1;
    }

    const lower = line.toLowerCase();
    for (const phrase of forbidden) {
      const idx = lower.indexOf(phrase.toLowerCase());
      if (idx !== -1) {
        violations.push(`${relPath}:${i + 1}:${idx + 1} forbidden phrase "${phrase}"`);
      }
    }
  }

  // Catch raw high bytes that UTF-8 decoding might hide as replacement chars.
  if (violations.length === 0) {
    for (let i = 0; i < buf.length; i++) {
      const b = buf[i];
      if (b > 0x7e || (b < 0x20 && b !== 0x09 && b !== 0x0a && b !== 0x0d)) {
        violations.push(`${relPath}: byte offset ${i} non-ASCII byte 0x${b.toString(16)}`);
        break;
      }
    }
  }
  return violations;
}

const rootDir = process.cwd();
const config = loadConfig(rootDir);
const rawTargets = collectTargets(rootDir, process.argv.slice(2));
let scanned = 0;
const allViolations = [];

for (const rel of rawTargets) {
  if (isIgnored(rel, config.ignore)) continue;
  const ext = path.extname(rel).toLowerCase();
  if (BINARY_EXTS.has(ext)) continue;
  const abs = path.resolve(rootDir, rel);
  if (!fs.existsSync(abs) || !fs.statSync(abs).isFile()) continue;
  scanned += 1;
  allViolations.push(...scanFile(rel, abs, config.forbidden));
}

for (const v of allViolations) console.error(v);
console.log(`${scanned} files scanned, ${allViolations.length} violations`);
process.exit(allViolations.length > 0 ? 1 : 0);
