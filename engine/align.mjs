#!/usr/bin/env node
// Finds when each lyric word is sung. Runs on this computer only; no audio is uploaded.
// Usage: node align.mjs song.mp3 lines.txt --start 59 [--lang hi] [--model file.bin] [--lead 1.5] [--out words.json]     (self-test: --test)
//        node align.mjs song.mp3 --draft [--lang hi]     -> JSON {start, lines}: a first transcript for the user to correct
// --start = roughly where in the song the first line begins. lines.txt = one lyric line per row, in the script the singer's language uses.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import assert from 'node:assert';
import { spawnSync } from 'node:child_process';
import { parseArgs } from 'node:util';
import { has, model, isMain } from './setup.mjs';
import { weight } from './timing.mjs';

// Spelling differs between lyrics and transcripts, so compare loosely: no nukta, nasals, halant; long and short vowels equal.
const same = { 'ऐ': 'ए', 'ै': 'े', 'औ': 'ओ', 'ौ': 'ो', 'ू': 'ु', 'ी': 'ि', 'ई': 'इ', 'ऊ': 'उ', 'ढ': 'ड', 'ठ': 'ट' };
export const norm = (s) => [...s.normalize('NFKD').toLowerCase()].filter((c) => /[\p{L}\p{N}\p{Mc}\p{Mn}]/u.test(c) && !/[\u093c\u0900-\u0902\u094d\u0300-\u036f]/.test(c)).map((c) => same[c] ?? c).join('');

/** lyric words + heard [{text, t, end}] -> start time per word (undefined = not heard). Longest common subsequence, neighbours preferred. */
export function match(words, heard) {
  const A = words.flatMap((w, i) => [...norm(w)].map((c, k) => ({ c, i, k }))), B = heard.flatMap((h) => { const cs = [...norm(h.text)]; return cs.map((c, k) => ({ c, t: h.t + ((h.end - h.t) * k) / cs.length })); });
  const n = A.length, m = B.length, S = new Float32Array((n + 1) * (m + 1)), D = new Uint8Array((n + 1) * (m + 1)), at = (i, j) => i * (m + 1) + j;
  for (let i = 1; i <= n; i++) for (let j = 1; j <= m; j++) {
    const up = S[at(i - 1, j)], left = S[at(i, j - 1)], d = A[i - 1].c === B[j - 1].c ? S[at(i - 1, j - 1)] + (D[at(i - 1, j - 1)] === 1 ? 1.6 : 1) : -1;
    const best = Math.max(up, left, d); S[at(i, j)] = best; D[at(i, j)] = best === d ? 1 : best === up ? 2 : 3;
  }
  const hits = words.map(() => []);
  for (let i = n, j = m; i && j;) { const d = D[at(i, j)]; if (d === 1) { hits[A[i - 1].i].unshift([A[i - 1].k, B[j - 1].t]); i--; j--; } else if (d === 2) i--; else j--; }
  return hits.map((h, i) => (h.length >= Math.max(1, norm(words[i]).length / 3) ? h[0][1] - 0.08 * h[0][0] : undefined));
}
/** Heard words -> lines for a person to correct: cut where the singer pauses longest, until no line is over 7 words. */
export function draft(heard) {
  const H = heard.map((h) => ({ ...h, w: h.text.replace(/\ufffd/g, '').trim() })).filter((h) => h.w), out = [];
  const cut = (a) => { const gap = (i) => a[i].t - a[i - 1].t; let at = 0; for (let i = 1; i < a.length; i++) if ((gap(i) > 1.4 || (a.length > 7 && i > 1 && i < a.length - 1)) && (!at || gap(i) > gap(at))) at = i; if (at) { cut(a.slice(0, at)); cut(a.slice(at)); } else if (a.length) out.push(a.map((h) => h.w).join(' ')); };
  cut(H); return { start: H[0] ? +H[0].t.toFixed(2) : 0, lines: out };
}
/** Fill words that were not heard and force the order, using syllable weight between trusted neighbours. */
export function repair(words, times) {
  const t = [...times], guessed = new Set();
  for (let i = 0; i < t.length; i++) if (t[i] === undefined || t.slice(i + 1, i + 4).filter((x) => x < t[i]).length >= 2 || t.slice(Math.max(0, i - 3), i).filter((x) => x >= t[i]).length >= 1) { t[i] = undefined; guessed.add(i); }
  const known = t.flatMap((x, i) => (x === undefined ? [] : [i]));
  if (known.length < t.length / 2) throw new Error(`only ${known.length} of ${t.length} words recognised: check --start, --lang and that the lines match this recording`);
  const w = words.map((x) => weight(x) * 0.13), gap = (a, b) => w.slice(a, b).reduce((x, y) => x + y, 0);
  for (const i of guessed) {
    const a = known.findLast((k) => k < i), b = known.find((k) => k > i);
    t[i] = a === undefined ? t[b] - gap(i, b) : b === undefined ? t[a] + gap(a, i) : t[a] + ((t[b] - t[a]) * gap(a, i)) / gap(a, b);
  }
  return { t, guessed: [...guessed] };
}

function transcribe(wav, off, len, opt, prompt) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'align-')), clip = path.join(dir, 'c.wav'), out = path.join(dir, 'o');
  try {
    const run = (cmd, a) => { const r = spawnSync(cmd, a, { encoding: 'utf8', maxBuffer: 1e8 }); if (r.error || r.status) throw new Error(`${cmd} failed: ${(r.stderr || String(r.error)).trim().split('\n').at(-1)}`); };
    run('ffmpeg', ['-v', 'error', '-y', '-ss', String(off), '-t', String(len), '-i', wav, '-vn', '-ac', '1', '-ar', '16000', clip]);
    const dtw = path.basename(opt.model).match(/^ggml-(large-v3-turbo|large-v[123]|(?:tiny|base|small|medium)(?:\.en)?)/)?.[1].replace(/^large-(v\d)(-turbo)?/, (_, v, turbo) => `large.${v}${turbo ? '.turbo' : ''}`);
    run('whisper-cli', ['-m', opt.model, '-f', clip, '-l', opt.lang, '-ml', '1', '-sow', ...(dtw ? ['-dtw', dtw, '-nfa'] : []), '-ojf', '-of', out, ...(prompt ? ['--prompt', prompt] : [])]);
    // whisper can cut a letter in half at a token edge; the odd broken character is harmless here
    return JSON.parse(fs.readFileSync(out + '.json').toString('utf8')).transcription.flatMap((s) => { const k = s.tokens.find((x) => !x.text.startsWith('[_')); if (!k || !s.text.trim()) return []; const t = k.t_dtw >= 0 ? k.t_dtw / 100 : s.offsets.from / 1000; return [{ text: s.text, t: off + t, end: off + Math.max(t + 0.05, s.offsets.to / 1000) }]; });
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
}

if (process.argv[2] === '--test') {
  const W = ['आज', 'की', 'शाम', 'ठहर', 'जा'], heard = [{ text: ' आज', t: 1, end: 1.4 }, { text: ' शाम', t: 2, end: 2.5 }, { text: ' ठेहर', t: 3, end: 3.4 }, { text: ' जा', t: 3.6, end: 4 }];
  const { t, guessed } = repair(W, match(W, heard));
  assert.deepEqual(guessed, [1]); assert(t[0] === 1 && t[1] > 1 && t[1] < 2 && t[2] === 2 && t.every((x, i) => !i || x > t[i - 1]));
  assert.throws(() => repair(W, [1, undefined, undefined, undefined, undefined]), /recognised/);
  assert.equal(norm('आशिक़'), norm('आशिक'));
  assert.deepEqual(draft([{ text: ' a', t: 3 }, { text: ' b', t: 3.4 }, { text: ' c', t: 6 }]), { start: 3, lines: ['a b', 'c'] });
  console.log('align ok');
} else if (isMain(import.meta.url)) {
  const S = { type: 'string' }, { values: a, positionals: [audio, linesFile] } = parseArgs({ allowPositionals: true, options: { start: S, lang: S, model: S, lead: S, out: S, draft: { type: 'boolean' } } });
  const die = (m) => { console.error(m); process.exit(2); };
  const start = Number(a.start), lead = Number(a.lead ?? 1.5);
  if (a.draft) {
    const bin = model(a.model); if (!audio || !fs.existsSync(audio)) die('missing file: ' + audio); if (!has('whisper-cli', '--help') || !bin) die('voice sync needs whisper-cli and a speech model: run setup.mjs');
    try { console.log(JSON.stringify(draft(transcribe(audio, 0, 600, { model: bin, lang: a.lang ?? 'hi' })))); process.exit(0); } catch (e) { console.error(e.message); process.exit(1); }
  }
  if (!audio || !linesFile || !a.start || Number.isNaN(start) || Number.isNaN(lead)) die('usage: align.mjs song.mp3 lines.txt --start <seconds> [--lang hi] [--model file.bin] [--lead 1.5] [--out words.json]');
  for (const f of [audio, linesFile]) if (!fs.existsSync(f)) die('missing file: ' + f);
  const bin = model(a.model); if (!has('whisper-cli', '--help') || !bin) die('voice sync needs whisper-cli and a speech model: run setup.mjs for the install commands, or use timing.mjs with an LRC file');
  const lines = fs.readFileSync(linesFile, 'utf8').split(/\r?\n/).map((l) => l.trim().split(/\s+/).filter(Boolean)).filter((l) => l.length); if (!lines.length) die('no lyric lines in ' + linesFile);
  const words = lines.flat(), len = Math.max(20, words.length * 0.75 + 12), opt = { model: bin, lang: a.lang ?? 'hi' };
  try {
    // Two passes from different points: where they disagree, the word needs an ear. Only the first is told the lyrics:
    // a primed model repeats them over silence or a wrong song, so the unprimed pass must hear most of them too (right place: about 100%, wrong place: about 60%).
    const p = match(words, transcribe(audio, Math.max(0, start - 5), len, opt, words.join(' ').slice(0, 600))), q = match(words, transcribe(audio, Math.max(0, start - 0.5), len, opt));
    const heard = q.filter((x) => x !== undefined).length / words.length;
    if (heard < 0.7) throw new Error(`the singer was not heard singing these lines (${Math.round(heard * 100)}% matched): check --start, --lang and that the lines match this recording`);
    const doubt = [], { t, guessed } = repair(words, words.map((_, i) => { if (p[i] === undefined || q[i] === undefined) return p[i] ?? q[i]; if (Math.abs(p[i] - q[i]) > 0.15) { doubt.push(i); return q[i]; } return (p[i] + q[i]) / 2; }));
    const zero = Math.max(0, t[0] - lead); let k = 0;
    const out = lines.map((l) => { const ws = l.map((w) => ({ w, t: +(t[k++] - zero).toFixed(2) })); return { t: ws[0].t, end: +(ws.at(-1).t + 0.4).toFixed(2), words: ws }; });
    fs.writeFileSync(a.out ?? 'words.json', JSON.stringify(out, null, 1));
    console.log(`${a.out ?? 'words.json'}: ${words.length} words, ${Math.round(heard * 100)}% heard without help, last at ${out.at(-1).words.at(-1).t}s\nrender with: --audio-start ${zero.toFixed(2)}`);
    if (heard < 0.9) console.log('WARNING: a correct match is usually near 100%. This may be another part of the song with similar lines: check --start and listen before using it.');
    const ear = [...new Set([...guessed, ...doubt])].sort((x, y) => x - y); console.log(ear.length ? 'check by ear: ' + ear.map((i) => `word ${i + 1} "${words[i]}" ${(t[i] - zero).toFixed(2)}s${guessed.includes(i) ? ' (estimated)' : ''}`).join(', ') : 'both passes agree on every word');
  } catch (e) { console.error(e.message); process.exit(1); }
}
