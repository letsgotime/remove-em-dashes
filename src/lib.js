'use strict';

const EM = '\u2014';
const EN = '\u2013';
const DASH_RE = /[\u2014\u2013]/g;

// A short, original list of phrases that make writing read as machine written.
const TELLS = [
  'delve', 'tapestry', 'testament to', 'game-changer', 'game changer',
  'unlock the power', 'in today\'s fast-paced world', 'it\'s important to note',
  'it is important to note', 'navigate the landscape', 'ever-evolving',
  'seamless experience', 'rich tapestry', 'cutting-edge', 'at the end of the day',
  'dive into', 'harness the power', 'elevate your', 'in the realm of',
  'look no further', 'take it to the next level', 'stands as a beacon',
];

function lineStarts(text) {
  const starts = [0];
  for (let i = 0; i < text.length; i++) if (text[i] === '\n') starts.push(i + 1);
  return starts;
}

function locate(starts, index) {
  let lo = 0, hi = starts.length - 1;
  while (lo < hi) {
    const mid = (lo + hi + 1) >> 1;
    if (starts[mid] <= index) lo = mid; else hi = mid - 1;
  }
  return { line: lo + 1, col: index - starts[lo] + 1 };
}

function lineText(text, starts, line) {
  const s = starts[line - 1];
  const e = line < starts.length ? starts[line] - 1 : text.length;
  return text.slice(s, e);
}

function findDashes(text) {
  const starts = lineStarts(text);
  const out = [];
  let m;
  DASH_RE.lastIndex = 0;
  while ((m = DASH_RE.exec(text))) {
    const { line, col } = locate(starts, m.index);
    out.push({
      kind: m[0] === EM ? 'em dash' : 'en dash',
      line, col,
      context: lineText(text, starts, line).trim().slice(0, 120),
    });
  }
  return out;
}

function findTells(text) {
  const starts = lineStarts(text);
  const lower = text.toLowerCase();
  const out = [];
  for (const phrase of TELLS) {
    let from = 0, i;
    while ((i = lower.indexOf(phrase, from)) !== -1) {
      const { line, col } = locate(starts, i);
      out.push({ kind: 'tell', phrase, line, col, context: lineText(text, starts, line).trim().slice(0, 120) });
      from = i + phrase.length;
    }
  }
  return out.sort((a, b) => a.line - b.line || a.col - b.col);
}

// style: 'comma' (default), 'period' or 'hyphen'. Mechanical first pass: review the diff.
function fixDashes(text, style = 'comma') {
  let count = 0;
  const bump = (s) => { count++; return s; };
  let out = text;
  // En dash between digits is a range: keep it a range.
  out = out.replace(/(\d)\s*\u2013\s*(\d)/g, (_, a, b) => bump(`${a}-${b}`));
  // Em dash at the end of a line, or at the very start of one, just goes away.
  out = out.replace(/[ \t]*\u2014[ \t]*$/gm, () => bump(''));
  out = out.replace(/^([ \t]*)\u2014[ \t]*/gm, (_, ws) => bump(ws));
  // Em dash between words.
  const sep = style === 'period' ? '. ' : style === 'hyphen' ? ' - ' : ', ';
  out = out.replace(/[ \t]*\u2014[ \t]*/g, () => bump(sep));
  // Any other en dash becomes a plain hyphen.
  out = out.replace(/[ \t]*\u2013[ \t]*/g, (m) => bump(m.includes(' ') ? ' - ' : '-'));
  if (style === 'period') {
    // Capitalize the word that now starts a sentence.
    out = out.replace(/\. ([a-z])/g, (_, c) => `. ${c.toUpperCase()}`);
  }
  return { text: out, changes: count };
}

module.exports = { findDashes, findTells, fixDashes, TELLS, EM, EN };
