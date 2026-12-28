#!/usr/bin/env node
// Checks this computer can make videos. Usage: node setup.mjs   (exit 1 = something required is missing)
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';

export const has = (cmd, arg = '-version') => !spawnSync(cmd, [arg], { stdio: 'ignore' }).error;
export const chrome = () => [process.env.CHROME, '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium', '/usr/bin/chromium-browser', 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', 'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe'].find((p) => p && fs.existsSync(p));
export const freeGB = (dir) => { const s = fs.statfsSync(dir); return (s.bavail * s.bsize) / 1e9; };
export const MODEL_DIR = path.join(os.homedir(), '.cache', 'whisper.cpp');
export const model = (given) => {
  if (given || process.env.WHISPER_MODEL) return [given ?? process.env.WHISPER_MODEL].find(fs.existsSync);
  const f = fs.existsSync(MODEL_DIR) ? fs.readdirSync(MODEL_DIR).filter((n) => /^ggml-.*\.bin$/.test(n)).sort((a, b) => /large/.test(b) - /large/.test(a))[0] : undefined;
  return f && path.join(MODEL_DIR, f);
};
export const isMain = (url) => !!process.argv[1] && url === pathToFileURL(fs.realpathSync(process.argv[1])).href;

if (isMain(import.meta.url)) {
  const rows = [
    ['Node 20+', Number(process.versions.node.split('.')[0]) >= 20, 'https://nodejs.org', true],
    ['Google Chrome or Chromium', !!chrome(), 'install it, or set CHROME=/path/to/chrome', true],
    ['ffmpeg', has('ffmpeg'), 'macOS: brew install ffmpeg | Linux: apt install ffmpeg | Windows: winget install ffmpeg', true],
    ['ffprobe', has('ffprobe'), 'comes with ffmpeg', true],
    ['Rust (final render about 4x faster, Mac only)', has('cargo', '--version'), 'https://rustup.rs. Without it videos still render, only slower', false],
    ['1 GB free disk', freeGB(process.cwd()) > 1 && freeGB(os.tmpdir()) > 1, `only ${freeGB(process.cwd()).toFixed(1)} GB free here: renders fail when the disk fills`, true],
    ...(process.platform === 'linux' ? [['Hindi font', /\S/.test(spawnSync('fc-list', [':lang=hi'], { encoding: 'utf8' }).stdout ?? ''), 'apt install fonts-noto-core (Hindi words draw as empty boxes without it)', false]] : []),
    ['whisper-cli (voice sync)', has('whisper-cli', '--help'), 'macOS: brew install whisper-cpp | others: github.com/ggml-org/whisper.cpp', false],
    ['speech model (voice sync)', !!model(), `about 550 MB: curl -L --create-dirs -o "${path.join(MODEL_DIR, 'ggml-large-v3-turbo-q5_0.bin')}" https://huggingface.co/ggerganov/whisper.cpp/resolve/main/ggml-large-v3-turbo-q5_0.bin`, false],
  ];
  for (const [n, ok, fix, need] of rows) console.log(`${ok ? 'ok      ' : need ? 'MISSING ' : 'optional'}  ${n}${ok ? '' : '  ->  ' + fix}`);
  process.exit(rows.some(([, ok, , need]) => need && !ok) ? 1 : 0);
}
