// Which picture each sung word gets. Plain data, used by the renderer (auto.js) and by story.mjs.
// A key matches a whole word or, with *, the start of one. Compared loosely: nukta, nasals and vowel length do not matter.
export const PLACES = ['dusk', 'meadow', 'night', 'stage', 'snow', 'rose', 'sea', 'street', 'road', 'rain', 'sky', 'void', 'room'];
export const POSES = ['idle', 'walk', 'run', 'hold', 'reach', 'offer', 'lift', 'open', 'hug', 'shy', 'wave', 'sit', 'warm', 'shiver', 'dance'];
export const MOODS = ['smile', 'laugh', 'happy', 'calm', 'sad'];
/** What a feeling changes when the words themselves do not decide: where scenes happen and how the pair looks. */
export const FEELINGS = {
  love: { places: ['rose', 'dusk', 'room', 'meadow'], mood: 'smile', her: 'happy' }, longing: { places: ['night', 'rain', 'sea', 'dusk'], mood: 'sad', her: 'sad' },
  sad: { places: ['rain', 'snow', 'night', 'void'], mood: 'sad', her: 'sad' }, devotion: { places: ['night', 'dusk', 'sky', 'sea'], mood: 'calm', her: 'happy' },
  happy: { places: ['meadow', 'sky', 'road', 'stage'], mood: 'laugh', her: 'laugh' }, playful: { places: ['street', 'stage', 'meadow', 'road'], mood: 'laugh', her: 'laugh' },
  nostalgia: { places: ['room', 'road', 'dusk', 'snow'], mood: 'calm', her: 'smile' }, power: { places: ['stage', 'rain', 'night', 'street'], mood: 'calm', her: 'calm' },
};
// rank: which word owns the scene when several match. place: where it is best seen. him / her / mood: how the pair reacts.
export const THINGS = {
  bird: { rank: 9, place: 'meadow', him: 'reach', her: 'open', words: 'पंछी* पंची* पंखी* परिंद* चिड़िया* बुलबुल* कोयल* पंख* उड़* panchhi* panchi* parind* bird* fly wings*' },
  cage: { rank: 10, place: 'sky', him: 'offer', her: 'shy', words: 'पिंजर* क़ैद* बंधन* जेल* ज़ंजीर* pinjr* pinjar* qaid* cage* prison* trapped' },
  free: { rank: 10, place: 'sky', him: 'lift', her: 'open', mood: 'laugh', words: 'आज़ाद* रिहा* छुड़ा* छूट* azaad* azad* free* release*' },
  house: { rank: 8, place: 'meadow', him: 'offer', her: 'happy', words: 'घर* मकान* आँगन* छत* महल* ghar* makaan* chhat* home* house* roof*' },
  door: { rank: 6, place: 'void', him: 'reach', her: 'walk', words: 'दरवाज़* द्वार* चौखट* बाहर* खिड़की* darwaz* bahar door* outside window*' },
  leave: { rank: 6, place: 'street', him: 'reach', her: 'walk', mood: 'sad', words: 'जाओ* जाना जाने जाए* जुदा* छोड़* विदा* अलविदा* jao* jaana jaane chhod* judaa* leave* leaving goodbye* gone' },
  come: { rank: 4, place: 'rose', him: 'run', her: 'open', words: 'आओ* आजा* आए* आई* आया* आके लौट* aao* aaja* aaye* aayi* come* return*' },
  heart: { rank: 5, place: 'rose', him: 'offer', her: 'shy', words: 'प्यार* दिल* इश्क़* मोहब्बत* मुहब्बत* आशिक़* प्रेम* प्रीत* दिलदार* pyaar* pyar* dil* ishq* mohabbat* aashiq* love* heart* lover* पसंद* pasand* चाह* chaah* chah*' },
  mind: { rank: 4, place: 'rose', him: 'idle', her: 'shy', words: 'मन* जी जिया* रूह* mann man jiya* rooh* soul* mind* मालूम* maloom* malum* समझ* samajh*' },
  smile: { rank: 6, place: 'meadow', him: 'open', her: 'happy', mood: 'laugh', words: 'मुस्क* हँस* हंस* ख़ुश* muskaan* muskur* hans* khush* smile* laugh* happy joy' },
  tear: { rank: 7, place: 'rain', him: 'shy', her: 'shy', mood: 'sad', words: 'आँसू* रोना* रोए* रोय* दर्द* ग़म* aansu* dard* gham* tear* cry* pain*' },
  speak: { rank: 6, place: 'void', him: 'offer', her: 'idle', words: 'कह* कहा* बोल* बात* ज़ुबा* जबा* ज़बा* पुकार* keh* kah* bol* baat* zubaan* say* said talk* speak* tell* call* बता* bata*' },
  no: { rank: 7, place: 'void', him: 'open', her: 'idle', mood: 'calm', words: 'नहीं न ना मत बिन बिना nahi* mat bina no not never without' },
  ask: { rank: 5, place: 'void', him: 'open', her: 'shy', mood: 'calm', words: 'क्या क्यों क्यूँ कैसे कौन किसे कब kya kyun* kaise kaun kahan why how who where when what' },
 forget: { rank: 7, place: 'void', him: 'shy', her: 'walk', mood: 'sad', words: 'भूल* भुला* याद* यादें* bhool* bhul* yaad* forget* remember* memor* ' },
  world: { rank: 7, place: 'night', him: 'lift', her: 'open', words: 'दुनिया* जहां* जहाँ* जहान* संसार* आलम* ज़मीन* सारा duniya* jahaan* sansaar* aalam* world* earth*' },
  eyes: { rank: 6, place: 'night', him: 'reach', her: 'shy', words: 'आँख* नैन* नज़र* नयन* निगाह* देख* दिख* ढूंढ* aankh* nain* nazar* nigaah* dekh* dikh* eye* look* see* watch*' },
  mirror: { rank: 7, place: 'rose', him: 'idle', her: 'shy', words: 'रूप* हुस्न* सूरत* चेहर* आईन* roop* husn* soorat* chehra* aaina* face* beaut* mirror*' },
  moon: { rank: 8, place: 'night', him: 'sit', her: 'sit', words: 'चाँद* चंद* चांदनी* chaand* chand* moon*' },
  star: { rank: 7, place: 'night', him: 'lift', her: 'open', words: 'सितार* तारे* तारा* किस्मत* नसीब* sitar* taar* kismat* naseeb* star* luck* destiny' },
  sun: { rank: 7, place: 'meadow', him: 'open', her: 'open', words: 'सूरज* धूप* सवेर* सुबह* रोशन* suraj* dhoop* subah* sun* morning* light*' },
  sleep: { rank: 7, place: 'night', him: 'sit', her: 'happy', words: 'नींद* सपन* ख़्वाब* सो सोना* neend* sapn* khwaab* khwab* sleep* dream*' },
  now: { rank: 3, place: 'night', him: 'idle', her: 'hold', words: 'अब* अभी* आज* ab abhi* aaj* now today tonight' },
  time: { rank: 6, place: 'stage', him: 'lift', her: 'idle', words: 'वक़्त* घड़ी* पल* लम्ह* समय* बार देर* उम्र* waqt* ghadi* pal* lamh* samay* time* hour* moment* clock* wait*' },
  day: { rank: 6, place: 'room', him: 'reach', her: 'open', words: 'दिन* साल* महीन* दिसंबर* जनवरी* din* saal* mahin* day* year* month* december january' },
  flower: { rank: 7, place: 'meadow', him: 'offer', her: 'shy', words: 'फूल* गुलाब* गुल कली* महक* ख़ुशबू* बहार* phool* gulaab* gulab* mehek* mahak* khushb* flower* rose* bloom*' },
  tree: { rank: 6, place: 'meadow', him: 'sit', her: 'sit', words: 'पेड़* शाख* छाँव* पत्त* जंगल* ped* shaakh* chhaon* tree* forest* leaf* leaves shade' },
  road: { rank: 6, place: 'road', him: 'walk', her: 'walk', words: 'राह* रास्त* सफ़र* डगर* मंज़िल* चल* चाल* क़दम* raah* raast* safar* dagar* manzil* chal* kadam* road* way path* walk* journey*' },
  boat: { rank: 7, place: 'sea', him: 'reach', her: 'sit', words: 'नाव* कश्ती* किनार* साहिल* naav* kashti* kinaar* saahil* boat* shore* sail*' },
  wave: { rank: 7, place: 'sea', him: 'shiver', her: 'shiver', words: 'लहर* पानी* दरिया* समंदर* नदी* सागर* lehar* paani* pani dariya* samandar* nadi* water* sea* ocean* river* wave*' },
  cloud: { rank: 7, place: 'rain', him: 'shy', her: 'open', words: 'बादल* बारिश* सावन* बरस* बरसात* बूँद* घटा* मौसम* baadal* baarish* barish* saawan* sawan* baras* mausam* rain* cloud* storm* weather*' },
  snow: { rank: 7, place: 'snow', him: 'warm', her: 'shiver', words: 'बर्फ़* सर्द* सीत* शीत* ठंड* कोहर* रज़ाई* barf* sard* seet* thand* kohr* snow* cold* winter* fog*' },
  fire: { rank: 8, place: 'night', him: 'warm', her: 'warm', words: 'आग* जल* शमा* अंगार* शोल* aag* jal* shama* fire* burn* flame*' },
  letter: { rank: 7, place: 'room', him: 'offer', her: 'hold', words: 'ख़त* चिट्ठ* लिख* नाम* पैग़ाम* khat* chitth* likh* naam* letter* write* name* message*' },
  song: { rank: 7, place: 'stage', him: 'dance', her: 'dance', mood: 'laugh', words: 'गीत* गान* गाऊ* गा सुर* धुन* नाच* साज* geet* gaan* gaaun* dhun* naach* song* sing* music* dance* melody' },
  drink: { rank: 7, place: 'room', him: 'dance', her: 'dance', words: 'नश* शराब* जाम* पी पिला* घूँट* nash* sharaab* sharab* jaam* drunk* drink* wine*' },
  gift: { rank: 5, place: 'room', him: 'offer', her: 'hold', words: 'ले लाया* लाए* दे देना* दिया* तोहफ़* बहान* laaya* laaye* tohf* bahaan* give* gift* bring* take*' },
  crown: { rank: 7, place: 'stage', him: 'lift', her: 'open', mood: 'laugh', words: 'पहल* जीत* राजा* रानी* ताज* सबसे pehl* jeet* raja* rani* taaj* king* queen* win* first best' },
  fight: { rank: 6, place: 'stage', him: 'run', her: 'run', words: 'लड़* जंग* दुश्मन* टकरा* lad* larr* jang* dushman* fight* war* enemy' },
  city: { rank: 7, place: 'street', him: 'walk', her: 'open', words: 'शहर* गली* बाज़ार* गाँव* shehar* shahar* gali* bazaar* gaon* city* street* town*' },
  crowd: { rank: 7, place: 'dusk', him: 'hug', her: 'hug', words: 'भीड़* मेला* लोग* ज़माना* सब bheed* mela* log* zamaan* crowd* people everyone' },
  alone: { rank: 7, place: 'void', him: 'sit', her: 'walk', mood: 'sad', words: 'अकेल* तन्हा* सून* ख़ाली* akel* tanha* soon* khaali* alone* lonely* empty' },
  one: { rank: 5, place: 'stage', him: 'offer', her: 'shy', words: 'कोई एक सिर्फ़* koi ek sirf* only one' },
  embrace: { rank: 8, place: 'rose', him: 'hug', her: 'hug', mood: 'happy', words: 'गले* बाँह* बाह* साथ* पास* क़रीब* मिल* gale* baah* saath* paas* kareeb* mil* hug* hold* together* close near' },
  sit: { rank: 6, place: 'meadow', him: 'sit', her: 'sit', words: 'बैठ* बैज* baith* sit*' },
  paint: { rank: 7, place: 'void', him: 'lift', her: 'open', mood: 'laugh', words: 'रंग* सजा* rang rangon* rangi* rangeen* sajaa* sajau* sajana paint* colour* color*' },
  picture: { rank: 7, place: 'room', him: 'reach', her: 'shy', words: 'तस्वीर* चित्र* फ़ोटो* tasveer* tasvir* photo* picture*' },
  ride: { rank: 7, place: 'road', him: 'open', her: 'wave', mood: 'laugh', words: 'सवारी* साइकिल* गाड़ी* घूम* cycle* bicycle* bike* ride riding gaadi* gadi* ghoom* ghum*' },
  you: { rank: 1, him: 'offer', her: 'shy', words: 'तू तुम* तेर* तुझ* आप* उस* tu tum* ter* tujh* aap* you* her him' },
  me: { rank: 1, him: 'open', her: 'idle', words: 'मैं मेर* मुझ* अपन* main mera mere meri mujh* apn* i me my mine' },
  us: { rank: 2, him: 'hold', her: 'hold', words: 'हम* दोनों* hum* dono* we us our both' },
};
/** Colour words. Sung, the colour spreads over the ground, and flowers and paint take it on. */
export const COLORS = { '#1f5fe0': 'नील* आसमानी* neel* asmani* blue', '#d8202f': 'लाल* सुर्ख़* laal lal surkh* red', '#f2b21c': 'पील* सुनहर* बसंती* peela peeli peele sunehr* sunhar* golden yellow', '#3f9a45': 'हरा हरी हरे hara hari hare green', '#ec5a94': 'गुलाबी* gulabi* pink', '#8a4fd0': 'बैंगनी* जामुनी* baingani* jamuni* purple violet', '#f07a1c': 'केसर* नारंगी* kesar* narangi* orange', '#f4f1ea': 'सफ़ेद* safed* white', '#23263a': 'काल* kaala kaali kaale kala kali kale black' };
const same = { 'ऐ': 'ए', 'ै': 'े', 'औ': 'ओ', 'ौ': 'ो', 'ू': 'ु', 'ी': 'ि', 'ई': 'इ', 'ऊ': 'उ' };
export const plain = (s) => [...s.normalize('NFKD').toLowerCase()].filter((c) => /[\p{L}\p{N}\p{Mc}\p{Mn}]/u.test(c) && !/[\u093c\u0900-\u0902\u0300-\u036f]/.test(c)).map((c) => same[c] ?? c).join('');
const EXACT = new Map(), START = [];
for (const [thing, d] of Object.entries(THINGS)) for (const w of d.words.split(' ')) if (w.endsWith('*')) START.push([plain(w), thing]); else EXACT.set(plain(w), thing);
START.sort((a, b) => b[0].length - a[0].length); // the longest match knows best
const JOIN = new Set(['में', 'mein']); // looks like "me" once nasals are dropped
/** The picture for one word, or undefined for words that only join others. */
export const thingFor = (word) => { const p = plain(word); if (JOIN.has(word.normalize('NFC'))) return undefined; return EXACT.get(p) ?? START.find(([s]) => p.startsWith(s))?.[1]; };

const HUE = Object.entries(COLORS).flatMap(([hex, w]) => w.split(' ').map((x) => [plain(x), x.endsWith('*'), hex]));
/** The colour a word names, or undefined. */
export const colorFor = (word) => { const p = plain(word); return HUE.find(([s, open]) => (open ? p.startsWith(s) : p === s))?.[2]; };

/** A full story from the word list alone; `given` (from an AI or a person) wins wherever it says something. */
export function story(P, given = {}) {
  const feel = Object.hasOwn(FEELINGS, given.feel ?? '') ? FEELINGS[given.feel] : undefined, tour = feel?.places ?? PLACES, step = feel ? 1 : 3; let place = feel?.places[0] ?? 'dusk'; const seen = {}, all = P.flatMap((s) => s.words.map((w) => thingFor(w.w))).filter((x) => x && THINGS[x].rank > 4 && x !== 'paint');
  // the picture sung most often is the story's object: it fills scenes whose words have no picture of their own
  const motif = Object.hasOwn(THINGS, given.motif ?? '') ? given.motif : [...new Set(all)].sort((a, b) => all.filter((x) => x === b).length - all.filter((x) => x === a).length || THINGS[b].rank - THINGS[a].rank)[0] ?? 'heart';
  let tint; // once a colour has been sung it stays with the story
  const scenes = P.map((s, k) => {
    const g = given.scenes?.[k] ?? {}, last = k === P.length - 1 && k > 0;
    const named = (w) => { const x = thingFor(w.w); return x !== 'free' && THINGS[x]?.rank >= 8 ? x : undefined; }; // a word that names a big object always shows that object
    const things = g.things?.length ? [...g.things.filter((x) => !named(s.words[x.word])), ...s.words.flatMap((w, i) => (named(w) ? [{ word: i, thing: named(w) }] : []))] : s.words.flatMap((w, i) => { const thing = thingFor(w.w); return thing ? [{ word: i, thing }] : []; }).filter((x, i, a) => a.findIndex((y) => y.thing === x.thing) === i);
    const at = s.words.findIndex((w) => colorFor(w.w)), hue = g.tint ?? (at < 0 ? undefined : colorFor(s.words[at].w)); if (hue) tint = hue;
    if (hue && at >= 0 && !g.things?.length && things.every((x) => THINGS[x.thing].rank < 5)) things.unshift({ word: at, thing: 'paint' });
    if (!things.some((x) => x.blocks || THINGS[x.thing].rank > 2)) things.push({ word: 0, thing: motif, quiet: true });
    const rank = (x) => (x.thing && THINGS[x.thing].rank < 3 ? 0 : x.word === g.hero ? 50 : x.blocks ? 20 : THINGS[x.thing].rank), main = [...things].sort((a, b) => rank(b) - rank(a))[0], d = THINGS[main?.thing] ?? {};
    for (const x of things) if (x.thing) x.nth = (seen[x.thing] = (seen[x.thing] ?? 0) + 1) - 1;
    if (g.place) place = g.place; else if (d.place && !main.quiet) place = d.place; else if (k && P[k - 1].line !== s.line) place = tour[(tour.indexOf(place) + step) % tour.length];
    const pick = (list, v, or) => (list.includes(v) ? v : or), poseOf = (v) => pick(POSES, v, 'idle');
    return { place, main, tint, tintWord: hue ? Math.max(0, at) : undefined, things: things.slice(0, 4), him: poseOf(g.him ?? d.him), her: poseOf(g.her ?? d.her), mood: g.mood ?? d.mood ?? feel?.mood ?? 'smile', herMood: g.herMood ?? (d.her === 'happy' ? 'happy' : d.mood ?? feel?.her ?? 'happy'), hero: g.hero ?? (main.quiet ? undefined : main.word) };
  });
  if (scenes.length > 1) scenes.at(-1).place = scenes[0].place; // the video ends where it began
  return scenes;
}
