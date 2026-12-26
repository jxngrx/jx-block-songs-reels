---
name: jx-block-songs-reels
description: Makes vertical 9:16 block-world (voxel) lyric videos with cube characters, 3D lyric words that land on the singer's voice, whip-camera moves, dynamic shadows and a perfect loop. Asks for the song name, lyric lines and audio file, and returns a finished MP4 plus caption. Use when the user wants a lyric video, song reel, short, "block style", "voxel style" or "minecraft style" lyrics video in Hindi, Haryanvi, Punjabi, Urdu, English or any language.
license: MIT
compatibility: Needs Node 20+, Google Chrome or Chromium, and ffmpeg. whisper.cpp is optional, for voice sync. Runs locally.
---

# JX Block Songs Reels

Song in, finished 1080x1920 30 fps MP4 out. Every model is built in code and rendered on this computer.

`<skill>` below is the folder holding this file. Work in the user's project, in a new folder `<song-slug>/`, never inside the skill. Quote file paths: song files often have spaces in their names.

## 1. Ask for the input

Check what the user already gave, then ask for everything missing **in one message** (use your question tool if you have one):

1. **Song name and artist**
2. **Lyric lines** to show, one per row
3. **Audio file** (mp3, m4a, wav, webm) as a path on this computer
4. **Where those lines start** in the song, roughly ("around 0:59")
5. *Optional:* story idea, character look, colours. If they skip it, you decide.

Do not start without 1 and 2. No audio: offer a silent video with guessed timing, and say so again at the end. No start time: transcribe or ask; never guess silently.

Rules for input:
- The user supplies the audio and is responsible for the right to use it. Do not download songs, and do not fetch lyrics for them: ask them to paste the lines.
- Romanised lines: write them in the song's own script and show them for a spelling check. A wrong letter in giant cubes ruins the video.
- Keep the user's spelling, even where a transcript disagrees.

Save the lines as `<song-slug>/lines.txt`, one lyric line per row.

## 2. Check the computer

```bash
node "<skill>/engine/setup.mjs"
```

It prints the fix for anything missing. Ask before installing or downloading anything; the speech model is about 550 MB.

## 3. Get word times

Best first:

```bash
node "<skill>/engine/align.mjs" "song.mp3" lines.txt --start 59 --lang hi --out words.json
```

Listens to the song locally, twice, and matches it to the lines. It prints the `--audio-start` value to render with, and the words to **check by ear**. `--lang`: hi for Hindi and Haryanvi, pa, ur, en... `--start` is the rough second the first line begins. If it warns or reports too few words heard, fix the start time, language or lines; do not lower the check.

No speech model but an LRC file: `node "<skill>/engine/timing.mjs" lyrics.lrc --start 57.5 > words.json`, and pass the same number as `--audio-start`. Neither: write `words.json` by hand at about 0.55 s per word, 0.5 s between lines, and tell the user the timing is a guess. Format: `[{"t":1.5,"end":3.2,"words":[{"w":"...","t":1.5}]}]`.

## 4. Plan the story

Read `references/rules.md` now. It holds the rules for modelling, light, shadows, words, camera and story, with numbers.

1. **One sentence:** who wants what, what is in the way, how it ends.
2. **One object** that is there at the start, causes the changes, and is there at the end.
3. **One row per word that means something:** word / what is seen / how it moves / which scene. **Every noun, verb and feeling gets its own picture, which appears on the sung word.** Test: with the sound off, could someone guess the lyric? A pretty place with the pair posing in it fails.
4. **One row per scene:** words / hero word / main picture / place / what the pair does / light. **Never more than 5 words in a scene**, then a new place. `plan()` does the splitting.
5. **Loop:** the last scene is back in the first place.

Get a first version of the table, then improve it by meaning:

```bash
node "<skill>/engine/story.mjs" words.json --out story.json
```

It prints the picture for each scene from a built-in list (`engine/lexicon.mjs`: 51 pictures and 9 colours, Hindi, Hinglish and English words). It knows words, not sentences: correct what it misreads in `story.json`, and build what is missing. Format: `{"motif":"cage","scenes":[{"place":"sky","him":"offer","her":"shy","hero":1,"things":[{"word":1,"thing":"cage"},{"word":3,"name":"kite","blocks":[{"p":[0,2,0],"s":[1,1,0.2],"c":"#d3202c"}]}]}]}`, one entry per scene in order.

Invent a new story, object, couple and places for each song. Tell the user the plan in 5-8 lines. If they asked for the finished video, carry on without waiting.

## 5. Write the scene

**Fast way:** copy `engine/auto.js` to `<song-slug>/scene.js` beside `words.json` and `story.json`. It stages every picture on its word, puts the pair inside cages and in front of crowds, and passes the audit. Edit scenes by hand where the song deserves more.

**By hand:** start from `examples/worlds.js` (many places, the normal case). `examples/demo.js` shows one continuous place and nearly every kit piece.

```js
import { PAL } from 'voxel';
import { actor } from 'voxel/actor';
import * as kit from 'voxel/kit';
import { plan, stage } from 'voxel/scenes';
import LINES from './words.json' with { type: 'json' };
const P = plan(LINES);                       // [{line, first, words, arrive, whip, leave}]
export default { duration: P.at(-1).leave + 2.5, fps: 30, build(V) {
  const S = stage(V, P, { skies: [/* one light setup per scene */] });
  // build scene k inside S.W[k]; words with S.say(k, ...); shots with S.cam(k, [...])
  S.done({ loopWhip: 1.2 });
} };
```

| Call | Use |
|---|---|
| `V.blocks([{p,s,c,r,glow}], {parent})` | The one primitive. Build any prop from it. `glow` > 1 blooms |
| `S.say(k, [[0,1],[2]], {1:{color,scale,in}})` | Words of the line by number, in rows; each lands on its own time |
| `S.cam(k, [{pos,look,fov,push,drift,roll}, ...])` | Shots relative to the scene; the second is used only if there is time |
| `V.line`, `V.word` | The same without `stage`, for words painted on roads and walls |
| `V.drift`, `V.burst` | Snow, petals, fireflies, rain; one-off explosions |
| `V.on(t => ...)` | Anything custom. Depends on `t` only: no state, no `Math.random` |
| `actor(V, {...}).play([...])` | People: outfits, colours, poses, moods. Props go in `.hand.L` / `.hand.R` |
| `MAKE.cage(V, group, {t, nth})` from `voxel/things` | 48 ready animated objects, 4 high, on y = 0; returns `update(secondsSinceWord, t)` |
| `kit.*` | floor, wall, gate, tree, house, hills, water, disc, stars, lights, flowers, clouds, heart, lantern |
| `V.paint(group, {t,dur,from,until,colors})` | A colour that spreads over blocks from a point |
| `kit.bloom`, `kit.cycle`, `kit.planes`, `kit.beams` | Flowers bursting open, bicycle for two, paper planes, soft light shafts |

Options are in the comment above each function in `engine/`. A person is 3.3 high and faces +z at `yaw: 0`. Take action times from the words (`P[k].words[n].t`), never typed-in seconds, so a retime cannot break the scene.

## 6. Check, then render

Stills first: 0.3 s after every word lands and the middle of every hold.

```bash
node "<skill>/engine/render.mjs" scene.js --stills 0,1.5,3,4.5 --scale 0.5 --quality 0.5 --out sheet.jpg
```

**Look at the sheet.** Every run also prints an audit of words that are cropped, hidden or too small, and jumps that show. Pass = clean audit **and** a sheet you have looked at: the audit cannot see weak contrast or awkward poses. Then a draft for motion (add `--scale 0.5 --quality 0.6`), then the final:

```bash
node "<skill>/engine/render.mjs" scene.js --audio "song.mp3" --audio-start 58.64 --out final.mp4
node "<skill>/engine/verify.mjs" final.mp4
```

About 9 frames a second on an Apple M4, so roughly 3 minutes for a 60 s video. If your shell stops long commands, run it in the background. Look at stills again after any change.

## 7. Hand over

Give the user:
- `final.mp4`, its length, and the one-sentence story
- anything they should check by ear, and whether timing was guessed or the video is silent
- a caption: two short lines telling the story, one "tag someone who..." line, song and artist credit, 4-5 hashtags
- a note that Instagram can mute audio the account has no rights to; adding the song from Instagram's own library is the safer route
