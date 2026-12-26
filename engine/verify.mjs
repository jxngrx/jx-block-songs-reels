#!/usr/bin/env node
// Checks a finished video. Usage: node verify.mjs final.mp4 [--silent]
import { spawnSync } from 'node:child_process';
const [f, flag] = process.argv.slice(2); if (!f) { console.error('usage: verify.mjs final.mp4 [--silent]'); process.exit(2); }
const p = spawnSync('ffprobe', ['-v', 'error', '-show_streams', '-of', 'json', f], { encoding: 'utf8' }); if (p.error || p.status) { console.error('cannot read ' + f); process.exit(1); }
const s = JSON.parse(p.stdout).streams, v = s.find((x) => x.codec_type === 'video'), a = s.find((x) => x.codec_type === 'audio'), N = 54 * 96;
const d = spawnSync('ffmpeg', ['-v', 'error', '-i', f, '-map', '0:v', '-vf', 'scale=54:96', '-pix_fmt', 'gray', '-f', 'rawvideo', '-'], { maxBuffer: 1e9 }), n = Math.floor(d.stdout.length / N);
const diff = (i, j) => { let x = 0; for (let k = 0; k < N; k++) x += Math.abs(d.stdout[i * N + k] - d.stdout[j * N + k]); return x / N; };
let still = 0; for (let i = 1; i < n; i++) if (diff(i, i - 1) < 0.2) still++;
const rows = [['decodes without errors', !d.status && !d.stderr.length, ''], ['1080x1920', v?.width === 1080 && v?.height === 1920, `${v?.width}x${v?.height}`], ['has sound', !!a || flag === '--silent', a ? a.codec_name : 'silent'], ['sound as long as picture', !a || Math.abs(a.duration - v.duration) < 0.15, a ? `${(+a.duration).toFixed(2)} / ${(+v.duration).toFixed(2)} s` : ''], ['loops (first frame like last)', n > 1 && diff(0, n - 1) < 3, n > 1 ? diff(0, n - 1).toFixed(2) : ''], ['never freezes', still / n < 0.03, `${((100 * still) / n).toFixed(1)}% still frames`]];
let sum = 0; for (const b of d.stdout) sum += b; const light = Math.round(sum / Math.max(1, d.stdout.length)); // advice only: a noir reel may be dark on purpose
console.log(`${light < 100 ? 'note' : 'ok  '}  average brightness  ${light} of 255${light < 100 ? ': reads as dull on a phone, see "Glow and colour" in references/rules.md' : ''}`);
for (const [t, ok, x] of rows) console.log(`${ok ? 'ok  ' : 'FAIL'}  ${t}  ${x}`); process.exit(rows.every((r) => r[1]) ? 0 : 1);
