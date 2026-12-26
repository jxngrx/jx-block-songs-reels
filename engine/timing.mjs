#!/usr/bin/env node
// Line times to word times. Usage: node timing.mjs lyrics.lrc [--start 42.0] > words.json     (self-test: node timing.mjs --test)
// Input lines look like "[00:42.50] some words here"; an empty "[mm:ss.xx]" marks where singing stops.
// ponytail: splits a line by written syllables, so held notes land early; use real word timestamps from a transcriber when there are any.
import fs from 'node:fs';
import assert from 'node:assert';
import { isMain } from './setup.mjs';

const seg = new Intl.Segmenter('hi', { granularity: 'grapheme' });
export const weight = (w) => [...seg.segment(w)].length + 0.6; // the 0.6 is the breath between words
export function timing(text, start = 0) {
  const rows = text.split(/\r?\n/).flatMap((l) => { const m = l.match(/^\s*\[(\d+):(\d+(?:\.\d+)?)\]\s*(.*)$/); return m ? [{ t: +m[1] * 60 + +m[2] - start, words: m[3].trim().split(/\s+/).filter(Boolean) }] : []; });
  if (!rows.length) throw new Error('no "[mm:ss.xx] words" lines found');
  return rows.flatMap((r, i) => {
    if (!r.words.length || r.t < 0) return [];
    const total = r.words.reduce((a, w) => a + weight(w), 0), span = Math.min((rows[i + 1]?.t ?? Infinity) - r.t, total * 0.42) * 0.92;
    let at = r.t;
    const words = r.words.map((w) => { const o = { w, t: +at.toFixed(2) }; at += (span * weight(w)) / total; return o; });
    return [{ t: +r.t.toFixed(2), end: +at.toFixed(2), words }];
  });
}
if (isMain(import.meta.url) && process.argv[2] === '--test') {
  const r = timing('[00:10.00] आज की शाम\n[00:13.00]\n[00:14.00] ठहर जा', 10);
  assert.equal(r.length, 2); assert.equal(r[0].t, 0); assert.equal(r[1].t, 4);
  assert(r[0].words.every((w, i, a) => !i || w.t > a[i - 1].t) && r[0].end <= 3);
  assert(weight('शाम') > weight('की')); // matras belong to their consonant
  assert.throws(() => timing('plain text'));
  console.log('timing ok');
} else if (isMain(import.meta.url)) {
  const i = process.argv.indexOf('--start'), start = i > 0 ? Number(process.argv[i + 1]) : 0;
  if (!process.argv[2] || Number.isNaN(start)) { console.error('usage: timing.mjs lyrics.lrc [--start seconds]'); process.exit(2); }
  console.log(JSON.stringify(timing(fs.readFileSync(process.argv[2], 'utf8'), start), null, 1));
}
