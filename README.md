<div align="center">

# 🧱 JX Block Songs Reels

**Give your AI agent a song and its lyrics. Get back a block-world lyric reel.**

Cube couples, 3D words that land on the singer's voice, whip-camera moves, real shadows, perfect loop.
Every model is built in code. Rendered on your own computer. No Blender, no paid API.

![License: MIT](https://img.shields.io/badge/license-MIT-f2b84b) ![Output](https://img.shields.io/badge/output-1080×1920%20·%2030%20fps-d3202c) ![Node](https://img.shields.io/badge/node-20%2B-1f8a78) ![Skill](https://img.shields.io/badge/format-SKILL.md-2456b8)

<img src="docs/worlds.gif" width="270" alt="A red kite leads a block couple from a rooftop to the moon and home again, with Hindi lyric words appearing one by one"> &nbsp; <img src="docs/demo.gif" width="270" alt="A lantern floats from a boy's hand and becomes the moon over a block-built courtyard">

*Both clips are the examples in this repo. Their lines are original.*

</div>

## What you say

```text
Make a block song reel.
Song: <name> by <artist>
Audio: ./song.mp3, my lines start around 0:59
Lines:
<paste your lyric lines, one per row>
```

Leave something out and the agent asks for it. You get a finished **MP4 with the song**, plus a caption and hashtags.

![Five scenes from the kite example, each with a few Hindi words](docs/lyrics.jpg)

## What it does

- 🎙️ **Matches words to the voice.** Listens to your song on your computer and times every word. Tells you which ones to check by ear, and stops if the lines do not match the song.
- 🧍 **Procedural characters.** Jointed block people with pixel faces, moods, 16 poses, kurta, saree, lehenga, waistcoat and sherwani, and cloth that lags behind.
- 🏙️ **A new place every five words, at most.** Whatever the line names gets built from cubes: a bonfire, a boxing ring, a snow globe, a moon.
- 💡 **Real light.** Sun with moving soft shadows, sky light that darkens corners, ambient fill, glowing lamps, fog. Lyric words cast shadows too.
- 🎥 **One flowing shot.** Whip moves with true motion blur, depth of field, and a last frame that meets the first.
- ✅ **Checks itself.** Flags cropped, hidden or tiny words before rendering, then checks the finished file.
- 🌏 **Any language** your computer has a font for. Built and tested with Hindi and Haryanvi.

![Six block-built places: magnifying glass, bonfire, boxing ring, treasure chest, snow globe and a couple sharing a scarf](docs/places.jpg)

## Install

One command, for every project on your computer:

```bash
npx skills add jxngrx/jx-block-songs-reels -g
```

It finds the agents you have and asks before installing. Or name them:

```bash
npx skills add jxngrx/jx-block-songs-reels -g -a claude-code -a antigravity -a codex -a cursor
```

| To | Run |
|---|---|
| Install in the current project only | `npx skills add jxngrx/jx-block-songs-reels` |
| Update | `npx skills update jx-block-songs-reels -g` |
| Remove | `npx skills remove jx-block-songs-reels -g` |

### Or install with git

Clone it into the folder your agent reads:

| Agent | Command |
|---|---|
| **Claude Code** | `git clone https://github.com/jxngrx/jx-block-songs-reels ~/.claude/skills/jx-block-songs-reels` |
| **Google Antigravity** | `git clone https://github.com/jxngrx/jx-block-songs-reels ~/.gemini/config/skills/jx-block-songs-reels` |
| **Codex, Cursor** | `git clone https://github.com/jxngrx/jx-block-songs-reels ~/.agents/skills/jx-block-songs-reels` |
| **One project only** | clone into `.agents/skills/` (or `.claude/skills/`) inside the project |

Any other agent that can run commands: tell it to read `SKILL.md` in this folder.

### Check your computer

It prints the fix for anything missing:

```bash
node ~/.agents/skills/jx-block-songs-reels/engine/setup.mjs
```

Installed with git? Use the folder you cloned into.

| Needed | For |
|---|---|
| Node 20+, Google Chrome or Chromium, ffmpeg | making videos |
| [whisper.cpp](https://github.com/ggml-org/whisper.cpp) and a speech model (about 550 MB) | voice sync; optional if you have an LRC file |

Built and tested on macOS (Apple M4), where a 60 s video takes roughly 35-50 s with [Rust](https://rustup.rs) installed, or 2-3 minutes without it. Linux and Windows paths are included but not tested yet: reports welcome.

## Try it without a song

```bash
node engine/render.mjs examples/worlds.js --out kite.mp4
```

## What's inside

```text
SKILL.md              the steps the agent follows
references/story.md   from song to story: meaning, feeling, premise, storyboard
references/rules.md   modelling, light, shadow, word, camera and story rules, with numbers
engine/setup.mjs      checks your computer
engine/align.mjs      finds when each word is sung
engine/timing.mjs     the same from an LRC file
engine/story.mjs      picks what each word shows (--ai claude: your Claude login plans it)
engine/lexicon.mjs    words to pictures: Hindi, Hinglish, English
engine/things.js      48 animated objects: cage, house, moon, boat, letter...
engine/auto.js        ready scene that stages every picture on its word
engine/scenes.js      splits lines into scenes of five words or fewer
engine/voxel.js       renderer: light, shadows, words, camera, audit
engine/actor.js       the block people
engine/kit.js         gates, trees, houses, water, lanterns...
engine/render.mjs     scene to MP4 or a sheet of stills
engine/verify.mjs     checks the finished video
examples/             two scenes to copy from
```

## Music rights

This tool does not download songs or lyrics. Use music you own or have permission to use. Tagging the artist is not permission, and Instagram may mute or remove a reel. The safer route is a silent export with the song added from Instagram's own library.

## License

[MIT](LICENSE). Includes [three.js](https://threejs.org), also MIT, in `engine/vendor`.

<div align="center"><b>Made a reel with it? Open an issue and show it off. A ⭐ helps others find it.</b></div>
