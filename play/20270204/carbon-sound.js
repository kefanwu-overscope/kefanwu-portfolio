// BEAT THE CURE: what one hears, all of it made on the spot. The brush on print and on cloth, thicker and slower as the resin sets; dry cloth pulled off the roll, the snip, the
// cloth coming down; the spreader; the film of the bag and the air going out of it.
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
export function makeSounds(audio) {
  audio.cues({
    dip(sound, { gain = 1, delay = 0 }) { sound.tone({ freq: 210, to: 330, seconds: 0.09, gain: 0.2 * gain, type: 'sine', delay }); sound.tone({ freq: 280, to: 470, seconds: 0.07, gain: 0.14 * gain, type: 'sine', delay: delay + 0.07 }); sound.noise({ seconds: 0.08, gain: 0.1 * gain, filter: 'lowpass', freq: 900, delay }); },
    snip(sound, { gain = 1, delay = 0 }) { for (const [d, f] of [[0, 3300], [0.06, 2700]]) { sound.noise({ seconds: 0.03, gain: 0.2 * gain, filter: 'bandpass', freq: f, q: 1.3, delay: delay + d }); sound.tone({ freq: f * 0.7, to: f * 0.55, seconds: 0.02, gain: 0.06 * gain, type: 'triangle', delay: delay + d }); } },
    land(sound, { gain = 1, delay = 0 }) { sound.noise({ seconds: 0.16, gain: 0.22 * gain, filter: 'lowpass', freq: 520, attack: 0.02, delay }); sound.tone({ freq: 118, to: 70, seconds: 0.12, gain: 0.26 * gain, type: 'sine', delay }); },
    flat(sound, { gain = 1, rate = 1, delay = 0 }) { sound.tone({ freq: 620 * rate, to: 930 * rate, seconds: 0.07, gain: 0.16 * gain, type: 'sine', delay }); sound.noise({ seconds: 0.05, gain: 0.1 * gain, filter: 'bandpass', freq: 1500, q: 0.8, delay }); },
    dry(sound, { gain = 1, delay = 0 }) { sound.noise({ seconds: 0.12, gain: 0.16 * gain, filter: 'bandpass', freq: 2400, q: 0.6, delay }); sound.tone({ freq: 240, to: 180, seconds: 0.1, gain: 0.14 * gain, type: 'triangle', delay }); },
    warn(sound, { gain = 1, delay = 0 }) { for (const d of [0, 0.17]) sound.tone({ freq: 494, to: 480, seconds: 0.12, gain: 0.24 * gain, type: 'triangle', delay: delay + d }); },
    beat(sound, { gain = 1, rate = 1, delay = 0 }) { sound.tone({ freq: 660 * rate, to: 640 * rate, seconds: 0.06, gain: 0.16 * gain, type: 'triangle', delay }); },
    seal(sound, { gain = 1, delay = 0 }) { sound.tone({ freq: 160, to: 96, seconds: 0.12, gain: 0.32 * gain, delay }); sound.noise({ seconds: 0.05, gain: 0.2 * gain, filter: 'bandpass', freq: 900, q: 1, delay }); },
    lift(sound, { gain = 1, delay = 0 }) { sound.noise({ seconds: 0.35, gain: 0.12 * gain, filter: 'bandpass', freq: 700, q: 0.6, attack: 0.1, delay }); sound.tone({ freq: 196, to: 262, seconds: 0.4, gain: 0.12 * gain, type: 'sine', attack: 0.08, delay }); },
  });
  const hush = (context, soft) => { const n = context.createBufferSource(), length = 2 * context.sampleRate, b = context.createBuffer(1, length, context.sampleRate), d = b.getChannelData(0); let low = 0; for (let i = 0; i < length; i++) { low += (Math.random() * 2 - 1 - low) * soft; d[i] = low * Math.min(1, i / 2000, (length - i) / 2000); } n.buffer = b; n.loop = true; n.start(); return n; };
  // the brush: speed mm/s, thick 0 to 1, cloth 0 or 1. Thin resin hisses, thick resin drags lower and rougher.
  const brush = audio.voice((context, out) => {
    const n = hush(context, 0.9), f = context.createBiquadFilter(), g = context.createGain(), wob = context.createOscillator(), depth = context.createGain(); f.type = 'bandpass'; f.Q.value = 0.55; g.gain.value = 0; wob.frequency.value = 23; depth.gain.value = 0; wob.connect(depth).connect(g.gain); wob.start(); n.connect(f).connect(g).connect(out);
    return { set({ speed = 0, thick = 0, cloth = 0 }) { const t = context.currentTime, v = clamp(speed / 1100, 0, 1), much = (0.026 + 0.145 * v ** 0.8) * (v > 0.01 ? 1 : 0) * (1 + 0.5 * thick); g.gain.setTargetAtTime(much, t, 0.04); depth.gain.setTargetAtTime(much * 0.55 * thick, t, 0.05); wob.frequency.setTargetAtTime(14 + 26 * v, t, 0.05); f.frequency.setTargetAtTime((cloth ? 1250 : 1750) * (0.55 + 0.65 * v) * (1 - 0.5 * thick), t, 0.05); } };
  });
  // cloth, the spreader and the bag's film: speed mm/s, kind 0 cloth, 1 spreader, 2 film
  const rub = audio.voice((context, out) => {
    const n = hush(context, 0.8), f = context.createBiquadFilter(), g = context.createGain(); f.type = 'bandpass'; f.Q.value = 0.7; g.gain.value = 0; n.connect(f).connect(g).connect(out);
    return { set({ speed = 0, kind = 0 }) { const t = context.currentTime, v = clamp(speed / 1200, 0, 1); g.gain.setTargetAtTime(v > 0.01 ? [0.072, 0.086, 0.12][kind] * (0.25 + v) : 0, t, 0.05); f.frequency.setTargetAtTime([620, 980, 3100][kind] * (0.7 + 0.6 * v), t, 0.06); } };
  });
  // the air going out of the bag: drawn 0 to 1 while it does
  const air = audio.voice((context, out) => {
    const n = hush(context, 0.95), f = context.createBiquadFilter(), g = context.createGain(); f.type = 'bandpass'; f.Q.value = 1.1; g.gain.value = 0; n.connect(f).connect(g).connect(out);
    return { set({ on = 0, drawn = 0 }) { const t = context.currentTime; g.gain.setTargetAtTime(on ? 0.13 * (1 - 0.75 * drawn) : 0, t, 0.05); f.frequency.setTargetAtTime(900 + 2600 * drawn, t, 0.05); } };
  });
  const all = Object.fromEntries(Object.entries({ brush, rub, air }).map(([name, voice]) => [name, { set(values) { audio.heard?.(name, values); voice.set(values); } }])); // (heard: the film listens there)
  return { ...all, quiet() { all.brush.set({ speed: 0 }); all.rub.set({ speed: 0 }); all.air.set({ on: 0 }); } };
}
