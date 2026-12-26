# Rules

The numbers come from measuring real block-style lyric reels frame by frame, and from videos made with this engine. "Built in" means the engine already does it: do not re-implement it.

## 1. Procedural modelling
- **Everything is a box.** No downloaded models, no textures, no image generation. Props are 10-30 lines of `V.blocks`; copy the pattern of `kit.gate`.
- **Build the literal thing the lyric names**, for every word that means something, not one per line. See section 6.
- **Patchwork shading** (built in): each face is split into patches a few percent lighter or darker. It stops the plastic look, so keep `jitter` on.
- Round things are cube shells, 9-26 cells across. Fewer reads as a mistake, more stops looking like blocks.
- Repeatable randomness only: `rng(seed)`. Same input, same frames.
- Something in the foreground, the subject, the set, then a silhouette in the haze: four depths in every wide shot.

## 2. Characters
- About 3.3 heads tall: cube head as wide as the body, jointed elbows and knees, face in raised pixels.
- **One strong colour each, never shared**, and not the colour of the place they stand in. They must be readable 40 px high.
- One quirk each: cap, glasses, flower, muffler. They are often seen from behind.
- Layered clothes: trim at the hem, bangles, waistcoat over shirt. The dupatta lags behind the body (built in).
- Moods: `smile` mostly, `laugh` for jokes, closed-eye `happy` kept for the emotional peak, `calm`, `sad`.
- Acting is hands and head. In a two-shot, turn them 0.4-0.8 toward each other. Hands touch what they hold.
- New actors for each place, or `cut: true` in the middle of a whip. Nobody may be seen jumping.

## 3. Ambient light, sun and shadows
Three lights work together; set them per scene in `skies`:

| Light | Key | Day | Dusk | Night |
|---|---|---|---|---|
| Sun or moon: sharp, casts moving shadows | `sun.power` | 0.95-1.1 | 0.9-1.35 | 0.7-0.8 |
| Sky dome: soft shadows in corners and under feet | `sky.power` | 0.45-0.55 | 0.5-0.6 | 0.45-0.5 |
| Ambient: lifts the darkest parts | `amb` | 0.28-0.3 | 0.28-0.3 | 0.24-0.26 |

- **Dynamic shadows** (built in): people, props and lyric words all cast and receive shadows on every frame. Sun direction jitters between sub-frames, so edges are soft; the dome light moves around the whole sky, which gives ambient occlusion.
- Sun from the **camera side** (`dir` z > 0) keeps faces lit. Sun from behind only for silhouettes, with `sky.power` 0.6 or more.
- **Night is never black.** Warm key on faces, blue fill, fog a shade lighter than the sky.
- Skies are three flat bands: `top`, `mid`, `low`. Change them for every scene; two scenes in a row must not share a palette.
- Small warm lights (`V.lamp`, `kit.lights`, `kit.lantern`): they cast no shadows and lift faces near them. Two to four per scene.
- Glow: 0.5-0.8 on words at night, 0-0.3 by day, 1.2-2.5 on lamps and sparks. On props, below 1 is a soft shine without haze. If letters lose their edges, it is too much.
- **Soft shine** (built in): blocks are satin, with a gentle highlight and a sky-coloured edge, and bright areas roll off instead of burning out. Do not add gloss on top.
- **Light shafts:** `kit.beams` behind the people, power 0.1-0.2. Shafts, a warm low sun and floating dust together read as expensive; any one of them loud reads as cheap.
- Go through at least three lights in a video: day, golden hour, lamplit night. Faces at night are lit by something seen in the frame.
- Fog starts just behind the subject and ends before the set does: `fog: [near, far]`.

### Glow and colour
Every reel should look lit from inside: vivid, warm, softly glowing. The engine adds a wide haze around bright and strongly coloured things, lifts dull tones and leaves gold and red their shading. It can only spread light that is in the scene, so give it some:
- **A light you can see in every scene:** bulbs, lantern, window, moon, fire, sun. An evening or indoor set needs at least three: `kit.lights` across the top, two `kit.lantern` (power 10-25) beside the people, one warm `V.lamp` in front of them.
- **No big dark plain surface behind the words.** Give it a gradient, bright in the middle and deep at the edge (a clock face from `#3f86e6` to `#1b2f86`, never flat `#14284e`). Dark and rich beats dark and grey.
- **Something shining in the air:** 70-90 gold specks, `V.drift` with `size: 0.06, glow: 2.2, fall: -0.3`.
- **Complementary colours:** warm light on a blue or purple set, cool set behind gold and red words.
- Dim rooms still get `sun.power` 0.85, `sky.power` 0.5, `amb` 0.32.
- Knobs: `bloom` per scene in `skies` (0.36 normal, 0.25 on snow and white sets, 0.5 for a dreamy scene), `V.grade.uniforms.lift` (brightness) and `.vivid` (colour in dull tones).
- `verify.mjs` prints average brightness. Under 100 looks dull on a phone unless the song wants noir.

Starting palettes (top / mid / low): dusk `#232c7a #b0628a #ef9a6c`, night `#0a1236 #2c3c74 #8c9ac0`, day `#2f78cc #92c4ea #e6f2f8`, dawn `#5b7fd0 #f0a08c #ffd890`, stage `#2a0610 #5c0e1c #a02830`, storm `#1a2230 #3c4a5e #7c8a98`.

## 4. Lyric words
- **At most 5 words in one scene, then a new scene.** `plan()` cuts where the singer leaves the longest gap, and stops with an error if a hand-made split breaks the limit.
- Every word lands on its own sung syllable and stays until the scene ends.
- One **hero word** per scene: 1.3-1.6x, in red, pink or gold. The rest cream at night, navy or maroon on bright skies. Never cream on a moon, lamp or snow.
- Words fill 70-85% of the frame width and sit 10-40% from the top. Faces stay below 45%. Nothing important in the bottom 20%, where Instagram puts its buttons.
- Frame width at distance D is `1.125 * D * tan(fov / 2)`.
- Entrances: `fly` normally, `drop` for the hard word, `pop`, `rise`, `turn` for joining words.
- Words are objects: they take the scene's light, cast shadows, and may lie on a road or hang on a wall.

## 5. Camera and motion
- Reads as **one shot**. Places are joined by whips (0.2-0.4 s) in a new direction each time (`stage` does this).
- Riding or walking: `track: [x, y, z]` on a shot carries the camera along at that speed.
- A move every 1.0-1.4 s. Between moves always `push` or `drift`: nothing ever freezes.
- Swing between sizes: wide, face, top-down. Two similar sizes in a row looks static.
- Lens 45-60 degrees. Low angle for words on buildings; roll 0.03-0.07 on emotional lines.
- Real motion blur (built in): each frame averages 16-48 moments in time.
- Always something small moving: snow, petals, sparks, 100-300 pieces.

## 6. Pictures for words
The story itself comes from `story.md`. These rules say how a single word is shown inside it.

**Words become pictures.** This is what makes people understand the song at once:
- **Noun = the object, big** (at least a third of the frame width) and it arrives on the sung word: "cage" is a cage around the pair, "house" is a house beside them.
- **Verb = something happens.** "Free": the cage bursts and birds fly out. "Forget": a photo of the two crumbles. "Leave": a suitcase. "Speak": speech bubbles.
- **Feeling = the nearest physical thing.** Love is a heart, a wish is a lamp lighting up.
- **Little words are gestures.** No = a red cross or a shaken head; now = a lamp; you / me = light under that person. Joining words get nothing.
- **Let the object be the place** when it can: the pair stands inside the cage, on the clock hand, in the crowd.
- **One main picture per scene.** The others step aside, smaller, once they have been seen.
- **A repeated word comes back changed:** cage whole, then in bloom, then broken, then open.
- **A sung colour floods the picture.** Start with that colour missing (`sat: 0, keep: '#hex'` in `V.env` leaves only it; for a red, add `V.grade.uniforms.pure.value = 1.9` so skin and wood go grey too), let it arrive on the word (`V.paint` spreads it block by block), then keep it: walls, flowers, clothes, ink. One main colour per song, one warm accent against it.
- **Adjective + noun is one picture:** "blue flowers" is thousands of flowers, all blue (`kit.bloom`), growing out of the one flower seen a line earlier.
- **Let one picture cause the next:** a drawing folds up into a house, a painting bursts and the ride comes out of it, a letter becomes paper planes. Look for the one world that holds the whole song (a letter page, a clock, a boat) and move the camera through it, rather than hopping between backdrops.
- The pair reacts to the thing on the same word: looks, reaches, runs, hides.
- Meaning beats dictionary: read the whole line before choosing. If a word fits nothing, build a new object.

- One sentence with a want, an obstacle and a payoff, that can be told in the caption.
- One object carries it: in the first 3 s, in most scenes, and in the last frame.
- The first 1-1.5 s has no words: a wide shot that sets the place.
- Lines that name things you can build make the best videos. Hold the famous hook for the end.
- One joke in the margins: a grumpy cloud, a neighbour at a window.
- **Perfect loop:** the camera ends exactly where it began (built in, if the last scene is the first place).

## 7. Before you hand over
- [ ] Spelling matches the user's lines, every line is there
- [ ] No scene over 5 words
- [ ] Premise, secret, thread and turn are all visible, and the extras come back
- [ ] Sizes climb and drop; no two neighbours alike
- [ ] Sound off, words covered: can you tell what each scene is about?
- [ ] Audit clean, and the stills looked at
- [ ] Hero words readable at phone size, faces lit and never covered by words
- [ ] Both faces seen clearly at least twice
- [ ] A visible light source and glow in every scene, no flat dark backdrop
- [ ] `verify.mjs` passes, with no brightness note unless the song wants it dark
