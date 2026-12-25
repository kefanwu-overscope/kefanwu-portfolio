// The tour's channels at every moment, without a page: the engine's own easing between keys, and the parts a beat has cleared away just then.
import { smoothstep } from '../../project-model-tour-20261221.js';
export function channelAt(keys, t) { let i = keys.findIndex(([at]) => at > t); if (i < 0) return keys.at(-1)[1]; if (!i) return keys[0][1]; const [a, from] = keys[i - 1], [b, to, ease] = keys[i], u = (t - a) / (b - a); return from + (to - from) * (ease === 'steady' ? u : ease === 'start' ? u * u : ease === 'stop' ? 1 - (1 - u) ** 2 : smoothstep(u)); }
export function prepareTimeline(tour, fps) {
  const out = [];
  for (const beat of tour.beats) for (let i = 0; i <= Math.round(beat.duration * fps); i++) {
    const t = Math.min(beat.duration, i / fps), hidden = new Set(); for (const own of beat.clear || []) if (t >= own.out[1] && !(own.in && t >= own.in[0])) for (const name of own.parts) hidden.add(name);
    out.push({ label: `${beat.id}:${t.toFixed(2)}`, c: Object.fromEntries(Object.entries(beat.channels).map(([name, keys]) => [name, channelAt(keys, t)])), hidden });
  }
  return out;
}
