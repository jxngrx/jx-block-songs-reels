// Fast final render: the scene's own JS works out every movement in headless Chrome, Rust draws it on the GPU and the video chip makes the MP4.
// fast({...}) -> true when `out` is finished, false when this computer or this scene cannot do it: render.mjs then draws it the usual way.
import http from 'node:http'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import crypto from 'node:crypto'; import { spawn } from 'node:child_process'; import { fileURLToPath } from 'node:url'; import { chrome as findChrome, freeGB, has } from '../setup.mjs';
const HERE = path.dirname(fileURLToPath(import.meta.url)), ENGINE = path.dirname(HERE), CHUNK = 30, WORKERS = 2;
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.ttf': 'font/ttf', '.woff2': 'font/woff2' };
const run = (cmd, args, o) => new Promise((r) => { const p = spawn(cmd, args, o); p.on('error', () => r(1)); p.on('close', r); });

/** Path of the compiled renderer. Built once per version, about a minute, and kept in the user's cache folder. */
export async function binary() {
  const src = ['Cargo.toml', 'Cargo.lock', ...fs.readdirSync(path.join(HERE, 'src')).sort().map((f) => 'src/' + f)].map((f) => path.join(HERE, f)), h = crypto.createHash('sha256'); src.forEach((f) => h.update(fs.readFileSync(f)));
  const dir = path.join(os.homedir(), '.cache', 'jx-block-render'), bin = path.join(dir, h.digest('hex').slice(0, 16)); if (fs.existsSync(bin)) return bin;
  if (!has('cargo', '--version')) throw new Error('Rust is not installed (rustup.rs)'); fs.mkdirSync(dir, { recursive: true }); if (freeGB(dir) < 1.5) throw new Error('less than 1.5 GB of free disk to build it');
  console.error('building the fast renderer, once, about a minute'); const tmp = fs.mkdtempSync(path.join(dir, 'build-'));
  try { if (await run('cargo', ['build', '--release', '--locked', '-q', '--manifest-path', path.join(HERE, 'Cargo.toml'), '--target-dir', tmp], { stdio: ['ignore', 'inherit', 'inherit'] })) throw new Error('it did not build'); fs.copyFileSync(path.join(tmp, 'release', 'bench'), bin + '.new'); fs.chmodSync(bin + '.new', 0o755); fs.renameSync(bin + '.new', bin); } finally { fs.rmSync(tmp, { recursive: true, force: true }); }
  return bin;
}

export async function fast({ scene, audio, audioStart = 0, from, to, scale = 1, quality = 1, noAudit = false, out }) {
  // ponytail: Mac only, it leans on Apple's video chip. Another encoder in the ffmpeg line below is all Linux or Windows would need
  if (process.platform !== 'darwin') return false;
  let bin; try { bin = await binary(); } catch (e) { console.error(`fast render off: ${e.message}`); return false; }
  const PROJECT = path.dirname(scene), T0 = Date.now(), kids = [], dirs = [], ready = new Map(), part = path.join(path.dirname(path.resolve(out)), `.${path.basename(out)}.part.mp4`);
  let rust, next = 0, total = -1, waiters = [], audited = noAudit, drawn = false, last = Date.now(), pumping = false, settle; const result = new Promise((r) => (settle = r));
  const put = (b) => { const h = Buffer.alloc(4); h.writeUInt32LE(b.length); rust.stdin.write(h); return rust.stdin.write(b); };
  const pump = async () => { if (pumping) return; pumping = true; while (rust && ready.has(next)) { const b = ready.get(next); ready.delete(next++); last = Date.now(); if (!put(b)) await new Promise((r) => { const go = () => { rust.off('close', go); r(); }; rust.stdin.once('drain', go); rust.once('close', go); }); waiters = waiters.filter((w) => w.k >= next + CHUNK * WORKERS || void w.r()); } if (next === total) rust.stdin.end(); pumping = false; };
  const done = () => { if (audited && drawn) settle(''); };
  const start = (b) => {
    total = b.readUInt32LE(12); const [w, h, fps] = [16, 20, 24].map((o) => b.readUInt32LE(o)), secs = total / fps, col = ['-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709'];
    rust = spawn(bin, ['-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'nv12', '-s', `${w}x${h}`, '-r', String(fps), '-color_range', 'tv', ...col, '-i', '-',
      ...(audio ? ['-ss', String(audioStart + (from ?? 0)), '-i', audio, '-map', '0:v', '-map', '1:a', '-af', `apad,afade=t=out:st=${Math.max(0, secs - 0.6)}:d=0.6`, '-c:a', 'aac', '-b:a', '256k', '-ar', '48000'] : []),
      '-t', String(secs), '-c:v', 'h264_videotoolbox', ...(process.env.JX_ENC ?? '-b:v 14M').split(' '), ...col, '-movflags', '+faststart', part], { stdio: ['pipe', 'inherit', 'inherit'] });
    rust.stdin.on('error', () => {}); rust.on('error', (e) => settle(String(e))); rust.on('close', (c) => { if (c !== 0) return settle('the drawing program stopped'); drawn = true; done(); }); put(b);
  };
  const server = http.createServer(async (q, r) => {
    const u = decodeURIComponent(q.url.split('?')[0]);
    if (q.method === 'POST') {
      const c = []; try { for await (const d of q) c.push(d); } catch { return; } const b = Buffer.concat(c); last = Date.now();
      if (u === '/error') { r.end(); return settle(String(b).split('\n')[0].replace(/^Error: /, '')); }
      if (u === '/warn') { const w = JSON.parse(b); console.error(w.length ? 'AUDIT:\n  ' + w.join('\n  ') : 'audit: clean'); audited = true; r.end(); return done(); }
      if (u === '/meta') { start(b); r.end(); return pump(); }
      if (u.startsWith('/f/')) { const k = +u.slice(3); ready.set(k, b); pump(); if (k >= next + CHUNK * WORKERS) await new Promise((res) => waiters.push({ k, r: res })); return r.end(); }
    }
    if (u === '/job') return r.end(JSON.stringify({ scene: path.basename(scene), workers: WORKERS, from, to, scale, quality, noAudit }));
    if (u === '/') { const s = fs.readFileSync(path.join(ENGINE, 'index.html'), 'utf8'); return r.writeHead(200, { 'Content-Type': 'text/html' }).end(s.slice(0, s.indexOf('<script type="module">')) + '<script type="module" src="/engine/fast/motion.js"></script>'); }
    const [root, rel] = u.startsWith('/engine/') ? [ENGINE, u.slice(8)] : u.startsWith('/project/') ? [PROJECT, u.slice(9)] : [], f = root && path.resolve(root, rel);
    if (!f || !f.startsWith(root + path.sep) || !fs.existsSync(f) || !fs.statSync(f).isFile()) return r.writeHead(404).end(); r.writeHead(200, { 'Content-Type': MIME[path.extname(f)] ?? 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
  });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  for (let w = 0; w < WORKERS + !noAudit; w++) { const d = fs.mkdtempSync(path.join(os.tmpdir(), 'voxel-')); dirs.push(d); const c = spawn(findChrome(), ['--headless=new', `--user-data-dir=${d}`, '--no-first-run', '--ignore-gpu-blocklist', '--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--use-angle=metal', `http://127.0.0.1:${server.address().port}/?w=${w}`], { stdio: 'ignore' }); c.on('error', (e) => settle(String(e))); kids.push(c); }
  const watch = setInterval(() => { if (Date.now() - last > (rust ? 120000 : 480000)) settle('it stalled'); }, 5000), stop = () => { settle('stop'); }; process.once('SIGINT', stop);
  const why = await result; clearInterval(watch); process.off('SIGINT', stop); if (why) rust?.kill('SIGKILL'); kids.forEach((k) => k.kill()); server.close(); server.closeAllConnections(); await new Promise((r) => setTimeout(r, 300)); dirs.forEach((d) => fs.rmSync(d, { recursive: true, force: true, maxRetries: 5 }));
  if (why === 'stop') { fs.rmSync(part, { force: true }); process.exit(130); }
  if (why) { fs.rmSync(part, { force: true }); console.error(`fast render stopped: ${why}\ndrawing it the usual way instead`); return false; }
  fs.renameSync(part, out); console.error(`${out}: ${total} frames in ${((Date.now() - T0) / 1000).toFixed(0)}s`); return true;
}
