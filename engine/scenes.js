// Turns timed lyric lines into scenes: never more than `max` words in one place, and the camera leaves only after the last word was readable.
/** plan(lines, {max, split}) -> [{line, first, words, arrive, whip, leave}]. split = words in the first half of each line, if you want to choose. */
export function plan(lines, { max = 5, split } = {}) {
  const cut = (ws, first, line) => {
    if (ws.length <= max) return [{ line, first, words: ws }];
    let best = -1, at = 0; const min = Math.min(2, ws.length - max);
    for (let i = Math.max(1, min); i < ws.length; i++) { const over = Math.max(0, i - max) + Math.max(0, ws.length - i - max), g = ws[i].t - ws[i - 1].t - over * 10 - Math.abs(ws.length / 2 - i) * 0.05; if (at === 0 || g > best) { best = g; at = i; } }
    return [...cut(ws.slice(0, at), first, line), ...cut(ws.slice(at), first + at, line)];
  };
  const out = lines.flatMap((l, i) => { const n = split?.[i]; return n && n < l.words.length ? [{ line: i, first: 0, words: l.words.slice(0, n) }, { line: i, first: n, words: l.words.slice(n) }] : cut(l.words, 0, i); });
  out.forEach((s, k) => {
    if (s.words.length > max) throw new Error(`line ${s.line + 1} puts ${s.words.length} words in one scene (max ${max})`);
    const prev = out[k - 1]?.words.at(-1).t; s.arrive = k ? Math.max(s.words[0].t - 0.12, prev + 0.57) : 0; s.whip = k ? Math.min(0.38, s.arrive - prev - 0.35) : 0;
  });
  out.forEach((s, k) => { s.leave = out[k + 1] ? out[k + 1].arrive - out[k + 1].whip : s.words.at(-1).t + 0.46; });
  return out;
}

const HOPS = [[85, 0, 0], [0, -65, 0], [0, 0, -90], [-85, 0, 0], [0, 65, 0], [0, 0, 90]];
/**
 * stage(V, plan, {skies}) -> one world group per scene plus helpers. The last scene returns to world 0, so the video loops.
 * W[k] = group to build scene k in (build around its own 0,0,0). say(k, rows, hero, opts): rows hold word numbers of the LINE.
 * cam(k, [first, second]): shots relative to the scene; the second is used only when the scene is long enough. Call done() last.
 */
export function stage(V, P, { skies, color = '#f6dcae' }) {
  const last = P.length - 1, O = P.map(() => [0, 0, 0]), shots = [];
  if (skies.length !== P.length) throw new Error(`${P.length} scenes but ${skies.length} skies`);
  for (let k = 1; k < last - 1; k++) O[k] = O[k - 1].map((v, j) => v + HOPS[(k - 1) % 6][j]); // each hop goes a new way
  if (last > 1) O[last - 1] = [0, 70, 0];
  const from = (k) => P[k].arrive - P[k].whip - 0.03, end = (k) => (k === last ? V.duration : P[k + 1].arrive - P[k + 1].whip * 0.2);
  const W = O.map((o, k) => { if (k === last && last) return null; const g = V.set(); g.position.set(...o); V.on((t) => (g.visible = (t >= from(k) && t <= end(k)) || (k === 0 && t >= from(last)))); return g; }); if (last) W[last] = W[0];
  return {
    W, from, end,
    say: (k, rows, hero = {}, o = {}) => V.line(rows.map((row) => row.map((n) => { const w = P[k].words[n - P[k].first]; if (!w) throw new Error(`scene ${k} has no word ${n}`); return { w: w.w, t: w.t, color: o.color ?? color, ...hero[n] }; })), { out: k === last ? P[k].leave - 0.05 : P[k].leave + 0.03, glow: 0.55, parent: W[k], from: [0, -4, 5], ...o }),
    cam: (k, list) => list.forEach((q, j) => {
      const len = P[k].leave - P[k].arrive; if (j && !q.t && len < 1.35) return; // short scene: one creeping shot is enough
      shots.push({ t: j ? P[k].arrive + len * 0.52 : P[k].arrive, whip: j ? 0.26 : P[k].whip, ...q, pos: q.pos.map((v, i) => v + O[k][i]), look: q.look.map((v, i) => v + O[k][i]) });
    }),
    done: (loop) => { V.env(P.flatMap((s, k) => [{ t: s.arrive, ...skies[k] }, { t: k === last ? V.duration : s.leave, ...skies[k] }])); V.camera_(shots.sort((a, b) => a.t - b.t), loop); },
  };
}
