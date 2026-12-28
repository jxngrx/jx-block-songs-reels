#!/usr/bin/env node
// Usage: node render.mjs scene.js --out out.mp4 [--audio song.m4a --audio-start 12.3] [--from s --to s] [--scale 0.5] [--quality 1]
//        node render.mjs scene.js --stills 0,1.5,3 --out sheet.jpg      (contact sheet)
// Videos are drawn by the Rust renderer in fast/, or here in Chrome when it cannot draw the scene. --slow forces Chrome.
import http from 'node:http';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { chrome as findChrome, freeGB, has } from './setup.mjs';
import { fast } from './fast/fast.mjs';

const S = { type: 'string' };
const { values: a, positionals: [sceneArg] } = parseArgs({ allowPositionals: true, options: { out: S, audio: S, 'audio-start': S, from: S, to: S, scale: S, quality: S, stills: S, cols: S, slow: { type: 'boolean' } } });
if (!sceneArg || !a.out) { console.error('usage: render.mjs scene.js --out file.mp4|sheet.jpg [--stills t,t] [--audio f --audio-start s] [--from s --to s] [--scale .5] [--quality 1]'); process.exit(2); }
const ENGINE = path.dirname(fileURLToPath(import.meta.url));
const scene = path.resolve(sceneArg), PROJECT = path.dirname(scene);
for (const f of [scene, a.audio].filter(Boolean)) if (!fs.existsSync(f)) { console.error('missing file: ' + f); process.exit(2); }
const num = (k) => (a[k] === undefined ? undefined : Number(a[k]));
const stills = a.stills?.split(',').map(Number);
for (const [k, v] of Object.entries({ from: num('from'), to: num('to'), scale: num('scale'), quality: num('quality'), 'audio-start': num('audio-start'), stills: stills?.reduce((x, y) => x + y, 0) })) if (Number.isNaN(v)) { console.error(`--${k} must be numeric`); process.exit(2); }
const CHROME = findChrome();
if (!CHROME) { console.error('Chrome not found; set CHROME=/path/to/chrome'); process.exit(2); }
if (!has('ffmpeg')) { console.error('ffmpeg not found: run setup.mjs'); process.exit(2); }
if (!a.stills && Math.min(freeGB(path.dirname(path.resolve(a.out))), freeGB(os.tmpdir())) < 0.6) { console.error('less than 600 MB of free disk: the render would fail part way. Free some space first.'); process.exit(2); }

const job = { scene: path.basename(scene), stills, from: num('from'), to: num('to'), scale: num('scale') ?? 1, quality: num('quality') ?? 1 };
if (!stills && !a.slow && (await fast({ ...job, scene, audio: a.audio, audioStart: num('audio-start'), out: a.out }))) process.exit(0);
const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'voxel-'));
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.ttf': 'font/ttf', '.woff2': 'font/woff2' };
let ff, chrome, n = 0, total = 0, t0, last = Date.now();

function finish(code, msg) {
  if (msg) console.error(msg);
  chrome?.kill(); server.close(); server.closeAllConnections();
  setTimeout(() => { fs.rmSync(profile, { recursive: true, force: true, maxRetries: 5 }); process.exit(code); }, 300);
}
const body = (req) => new Promise((r) => { const c = []; req.on('data', (d) => c.push(d)); req.on('end', () => r(Buffer.concat(c))); });

const server = http.createServer(async (req, res) => {
  const url = decodeURIComponent(req.url.split('?')[0]);
  const ok = (d = '') => res.end(d);
  if (req.method === 'POST') {
    const b = await body(req); last = Date.now();
    if (url === '/error') { ok(); ff?.kill(); return finish(1, 'scene error: ' + b); }
    if (url === '/warn') { const w = JSON.parse(b); console.error(w.length ? 'AUDIT:\n  ' + w.join('\n  ') : 'audit: all words in frame and unblocked, all cuts hidden'); return ok(); }
    if (url === '/start') {
      const m = JSON.parse(b); total = m.n; t0 = Date.now();
      const cols = num('cols') ?? Math.min(6, total), start = (num('audio-start') ?? 0) + (job.from ?? 0);
      const args = ['-v', 'error', '-y', '-f', 'image2pipe', '-c:v', 'mjpeg', '-framerate', String(m.fps), '-i', '-'];
      if (stills) args.push('-vf', `scale=${Math.floor(1944 / cols)}:-2,tile=${cols}x${Math.ceil(total / cols)}`, '-frames:v', '1', '-q:v', '3', a.out);
      else {
        if (a.audio) args.push('-ss', String(start), '-i', a.audio, '-map', '0:v', '-map', '1:a', '-af', `apad,afade=t=out:st=${Math.max(0, total / m.fps - 0.6)}:d=0.6`, '-c:a', 'aac', '-b:a', '256k', '-ar', '48000');
        args.push('-t', String(total / m.fps), '-vf', 'scale=out_color_matrix=bt709:out_range=tv', '-c:v', 'libx264', '-crf', '17', '-preset', 'medium', '-pix_fmt', 'yuv420p', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-movflags', '+faststart', a.out);
      }
      ff = spawn('ffmpeg', args, { stdio: ['pipe', 'inherit', 'inherit'] });
      ff.stdin.on('error', () => {});
      ff.on('close', (c) => finish(c || n < total ? 1 : 0, c ? 'ffmpeg failed' : `${a.out}: ${n} frames in ${((Date.now() - t0) / 1000).toFixed(0)}s`));
      return ok();
    }
    if (url === '/frame') {
      if (!ff.stdin.write(b)) await new Promise((r) => ff.stdin.once('drain', r));
      if (++n % 60 === 0) console.error(`${n}/${total}  ${(n * 1000 / (Date.now() - t0)).toFixed(1)} fps`);
      return ok();
    }
    if (url === '/done') { ff.stdin.end(); return ok(); }
  }
  if (url === '/job') return ok(JSON.stringify(job));
  if (url === '/') return res.writeHead(200, { 'Content-Type': 'text/html' }).end(fs.readFileSync(path.join(ENGINE, 'index.html')));
  const [root, rel] = url.startsWith('/engine/') ? [ENGINE, url.slice(8)] : url.startsWith('/project/') ? [PROJECT, url.slice(9)] : [];
  const file = root && path.resolve(root, rel);
  if (!file || !file.startsWith(root + path.sep) || !fs.existsSync(file) || !fs.statSync(file).isFile()) return res.writeHead(404).end();
  res.writeHead(200, { 'Content-Type': MIME[path.extname(file)] ?? 'application/octet-stream' });
  fs.createReadStream(file).pipe(res);
});
server.listen(0, '127.0.0.1', () => {
  chrome = spawn(CHROME, ['--headless=new', `--user-data-dir=${profile}`, '--no-first-run', '--ignore-gpu-blocklist', '--disable-background-timer-throttling', '--disable-renderer-backgrounding', ...(process.platform === 'darwin' ? ['--use-angle=metal'] : []), `http://127.0.0.1:${server.address().port}/`], { stdio: 'ignore' });
  chrome.on('error', (e) => finish(1, String(e)));
});
setInterval(() => { if (Date.now() - last > 120000) { ff?.kill(); finish(1, 'stalled: no frame for 120s'); } }, 5000).unref();
process.on('SIGINT', () => { ff?.kill(); finish(130); });
