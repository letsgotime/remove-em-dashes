#!/usr/bin/env node
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const { findDashes, findTells, fixDashes } = require('../src/lib.js');

const HELP = `em-dash: find and remove em dashes and en dashes in your writing

Usage:
  em-dash check <path...> [--tells] [--json]
  em-dash fix   <path...> [--style comma|period|hyphen] [--dry-run]
  cat draft.md | em-dash fix -

Paths can be files or folders. Folders are searched for .md, .mdx, .txt, .html,
.htm, .json, .yml, .yaml, .js, .ts, .jsx, .tsx and .css files. node_modules and
.git are skipped.

check   lists every em dash and en dash with file, line and column. Exits 1 if any
        are found, so it can fail a build. --tells also flags phrases that make
        writing read as machine written.
fix     rewrites the files. Em dashes become commas (or periods, or hyphens with
        --style). En dashes in number ranges stay ranges, other en dashes become
        hyphens. It is a mechanical first pass: read the diff.
`;

const EXT = new Set(['.md', '.mdx', '.txt', '.html', '.htm', '.json', '.yml', '.yaml', '.js', '.ts', '.jsx', '.tsx', '.css']);
const SKIP = new Set(['node_modules', '.git', '.next', 'dist', 'build']);

function walk(p, out) {
  let st;
  try { st = fs.statSync(p); } catch { console.error(`em-dash: cannot read ${p}`); process.exitCode = 2; return; }
  if (st.isFile()) { out.push(p); return; }
  for (const name of fs.readdirSync(p)) {
    if (SKIP.has(name)) continue;
    const full = path.join(p, name);
    const s = fs.statSync(full);
    if (s.isDirectory()) walk(full, out);
    else if (EXT.has(path.extname(name).toLowerCase())) out.push(full);
  }
}

function parse(argv) {
  const a = { cmd: argv[0], paths: [], tells: false, json: false, dry: false, style: 'comma' };
  for (let i = 1; i < argv.length; i++) {
    const v = argv[i];
    if (v === '--tells') a.tells = true;
    else if (v === '--json') a.json = true;
    else if (v === '--dry-run') a.dry = true;
    else if (v === '--style') a.style = argv[++i];
    else a.paths.push(v);
  }
  return a;
}

function main() {
  const argv = process.argv.slice(2);
  if (!argv.length || argv[0] === '-h' || argv[0] === '--help') { process.stdout.write(HELP); return; }
  const a = parse(argv);
  if (!['check', 'fix'].includes(a.cmd) || !a.paths.length) { process.stderr.write(HELP); process.exit(2); }
  if (!['comma', 'period', 'hyphen'].includes(a.style)) { console.error('em-dash: --style must be comma, period or hyphen'); process.exit(2); }

  if (a.cmd === 'fix' && a.paths[0] === '-') {
    const input = fs.readFileSync(0, 'utf8');
    process.stdout.write(fixDashes(input, a.style).text);
    return;
  }

  const files = [];
  for (const p of a.paths) walk(p, files);
  const found = [];
  let total = 0;
  for (const f of files) {
    const text = fs.readFileSync(f, 'utf8');
    if (a.cmd === 'check') {
      const hits = findDashes(text).concat(a.tells ? findTells(text) : []);
      for (const h of hits) found.push({ file: f, ...h });
    } else {
      const r = fixDashes(text, a.style);
      if (r.changes) {
        total += r.changes;
        found.push({ file: f, changes: r.changes });
        if (!a.dry) fs.writeFileSync(f, r.text);
      }
    }
  }

  if (a.cmd === 'check') {
    if (a.json) process.stdout.write(JSON.stringify(found, null, 2) + '\n');
    else {
      for (const h of found) {
        const what = h.kind === 'tell' ? `tell "${h.phrase}"` : h.kind;
        console.log(`${h.file}:${h.line}:${h.col}  ${what}  ${h.context}`);
      }
      console.log(found.length ? `\n${found.length} problem${found.length === 1 ? '' : 's'} in ${new Set(found.map((h) => h.file)).size} file(s)` : 'No em dashes or en dashes found.');
    }
    process.exitCode = process.exitCode || (found.length ? 1 : 0);
  } else {
    for (const f of found) console.log(`${a.dry ? 'would change' : 'changed'} ${f.file} (${f.changes})`);
    console.log(total ? `\n${total} change${total === 1 ? '' : 's'} ${a.dry ? 'found' : 'made'}.` : 'Nothing to change.');
  }
}

main();
