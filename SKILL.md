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
5. **How should it feel?** Offer: love, longing, sad, devotion, happy, playful, nostalgia, power, or "you choose". Suggest the one the lines point to.
6. *Optional:* story idea, character look, colours. If they skip it, you decide.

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

## 4. Make the story

Read `references/story.md` and do its five steps in writing: **meaning, feeling, premise, storyboard, test**. Then read `references/rules.md` for modelling, light, words and camera, with numbers.

1. **Meaning:** what each line wants, and "this is really about ___".
2. **Feeling:** the user's choice from step 1. It sets light, pace and how the story ends.
3. **Premise:** three ideas, drop the first, score the rest. One place where these lines are things people *do*, a secret the viewer sees first, a thread that joins the scenes, extras who come back at the end.
4. **Storyboard:** one row per scene, **never more than 5 words in a scene**. Every noun, verb and feeling still gets its own picture on the sung word, but now as an action inside the premise. Sizes climb from a hand to a planet and drop back to a face.
5. **Test:** the actions alone must tell a story.

For the words themselves, get a first list of pictures:

```bash
node "<skill>/engine/story.mjs" words.json --feel longing --out story.json
```

It knows words, not sentences (`engine/lexicon.mjs`: 51 pictures, 9 colours, 8 feelings). Use it for ideas, or as the plan itself in the fast way below. Format: `{"feel":"longing","motif":"cage","scenes":[{"place":"sky","him":"offer","her":"shy","hero":1,"things":[{"word":1,"thing":"cage"},{"word":3,"name":"kite","blocks":[{"p":[0,2,0],"s":[1,1,0.2],"c":"#d3202c"}]}]}]}`, one entry per scene in order.

Tell the user the premise, the secret, the turn and the ending in 5-8 lines. If they asked for the finished video, carry on without waiting.

## 5. Write the scene

**The real way, by hand:** one world built around the premise. Start from `examples/journey.js`: a thread leaves a room, lights a town, draws in the sky, goes round the planet and comes back. `examples/worlds.js` shows many places with `stage`, `examples/demo.js` one place and nearly every kit piece.

**Fast way**, when the user wants it quick or cheap: copy `engine/auto.js` to `<song-slug>/scene.js` beside `words.json` and `story.json`. It stages every picture on its word, puts the pair inside cages and in front of crowds, and passes the audit. Edit scenes by hand where the song deserves more.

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
| `kit.ink` | The thread: a line that draws itself along a path; `at(t)` is its tip, `stars` turns corners into a constellation |
| `kit.room` | A room open to the camera whose walls and roof fall away at `open` |
| `kit.town`, `kit.globe` | A town whose windows light up outward from a point; a turning planet with people standing on it |
| `kit.folk` | A crowd of small people who hop and cheer from `t` |

Options are in the comment above each function in `engine/`. A person is 3.3 high and faces +z at `yaw: 0`. Take action times from the words (`P[k].words[n].t`), never typed-in seconds, so a retime cannot break the scene.

## 6. Check, then render

Stills first: 0.3 s after every word lands and the middle of every hold.

```bash
node "<skill>/engine/render.mjs" scene.js --stills 0,1.5,3,4.5 --scale 0.5 --quality 0.5 --out sheet.jpg
```

**Look at the sheet.** Every run also prints an audit of words that are cropped, hidden or too small, and jumps that show. Pass = clean audit **and** a sheet you have looked at: the audit cannot see weak contrast, dull light or awkward poses. If a still looks flat or dark, fix it with "Glow and colour" in `references/rules.md`. Then a draft for motion (add `--scale 0.5 --quality 0.6`), then the final:

```bash
node "<skill>/engine/render.mjs" scene.js --audio "song.mp3" --audio-start 58.64 --out final.mp4
node "<skill>/engine/verify.mjs" final.mp4
```

Videos are drawn by the Rust renderer in `engine/fast/` (Mac with Rust installed; it builds itself once, about a minute): roughly 35-50 s for a 60 s video on an Apple M4. The scene stays plain JS. If Rust cannot draw something, the run says why and Chrome draws the video instead, about 3 times slower. To stay fast use `V.blocks`, `patchBox`, `satin()` and the kit, not other materials or see-through objects. `--slow` forces Chrome. If your shell stops long commands, run it in the background. Look at stills again after any change.

## 7. Hand over

Give the user:
- `final.mp4`, its length, and the one-sentence story
- anything they should check by ear, and whether timing was guessed or the video is silent
- a caption: two short lines telling the story, one "tag someone who..." line, song and artist credit, 4-5 hashtags
- a note that Instagram can mute audio the account has no rights to; adding the song from Instagram's own library is the safer route
