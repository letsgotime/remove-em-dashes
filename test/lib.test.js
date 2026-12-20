'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { findDashes, findTells, fixDashes } = require('../src/lib.js');

const EM = '\u2014';
const EN = '\u2013';

test('finds em and en dashes with line and column', () => {
  const text = `first line\nsecond ${EM} line\nrange 2020${EN}2025`;
  const hits = findDashes(text);
  assert.equal(hits.length, 2);
  assert.deepEqual([hits[0].kind, hits[0].line, hits[0].col], ['em dash', 2, 8]);
  assert.deepEqual([hits[1].kind, hits[1].line], ['en dash', 3]);
});

test('clean text has no hits', () => {
  assert.equal(findDashes('Plain text, with commas. And a hyphen-ated word.').length, 0);
});

test('fix turns spaced em dashes into commas', () => {
  const r = fixDashes(`We build it ${EM} you review it.`);
  assert.equal(r.text, 'We build it, you review it.');
  assert.equal(r.changes, 1);
});

test('fix handles unspaced em dashes', () => {
  assert.equal(fixDashes(`one${EM}two`).text, 'one, two');
});

test('fix keeps number ranges as ranges', () => {
  assert.equal(fixDashes(`Pages 10${EN}20 and 2020${EN}2025`).text, 'Pages 10-20 and 2020-2025');
});

test('fix turns other en dashes into hyphens', () => {
  assert.equal(fixDashes(`A ${EN} B`).text, 'A - B');
  assert.equal(fixDashes(`pre${EN}war`).text, 'pre-war');
});

test('fix removes a dash that ends a line', () => {
  assert.equal(fixDashes(`and then ${EM}\nnext`).text, 'and then\nnext');
});

test('period style capitalizes the next word', () => {
  assert.equal(fixDashes(`It works ${EM} we tested it.`, 'period').text, 'It works. We tested it.');
});

test('hyphen style uses spaced hyphens', () => {
  assert.equal(fixDashes(`a ${EM} b`, 'hyphen').text, 'a - b');
});

test('fix leaves clean text untouched', () => {
  const r = fixDashes('Nothing to do here.');
  assert.equal(r.text, 'Nothing to do here.');
  assert.equal(r.changes, 0);
});

test('finds tells case-insensitively with positions', () => {
  const hits = findTells('We will Delve into it.\nA real testament to the team.');
  assert.deepEqual(hits.map((h) => [h.phrase, h.line]), [['delve', 1], ['testament to', 2]]);
});
