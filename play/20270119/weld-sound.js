// TIG Master: what one hears. The arc is a voice that runs on; a dab is a small coin laid on a pile, and a row of good ones climbs.
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
export function makeSounds(audio) {
  audio.cues({
    strike(sound, { gain = 1, delay = 0 }) { for (let i = 0; i < 5; i++) sound.noise({ seconds: 0.016, gain: (0.30 - 0.04 * i) * gain, filter: 'highpass', freq: 2600 + 500 * i, delay: delay + 0.028 * i }); sound.tone({ freq: 90, to: 128, seconds: 0.16, gain: 0.22 * gain, delay: delay + 0.09 }); },
    dab(sound, { gain = 1, rate = 1, delay = 0 }) { sound.tone({ freq: 2150 * rate, to: 2120 * rate, seconds: 0.10, gain: 0.15 * gain, type: 'sine', delay }); sound.tone({ freq: 3480 * rate, to: 3450 * rate, seconds: 0.055, gain: 0.07 * gain, type: 'sine', delay }); sound.noise({ seconds: 0.07, gain: 0.10 * gain, filter: 'bandpass', freq: 3000, q: 0.7, delay: delay + 0.01 }); },
    lump(sound, { gain = 1, delay = 0 }) { sound.tone({ freq: 210, to: 120, seconds: 0.10, gain: 0.34 * gain, type: 'triangle', delay }); sound.noise({ seconds: 0.05, gain: 0.16 * gain, filter: 'lowpass', freq: 700, delay }); },
    touch(sound, { gain = 1, delay = 0 }) { sound.noise({ seconds: 0.05, gain: 0.36 * gain, filter: 'bandpass', freq: 1700, q: 0.8, delay }); sound.tone({ freq: 320, to: 70, seconds: 0.18, gain: 0.30 * gain, type: 'sawtooth', delay }); },
    out(sound, { gain = 1, delay = 0 }) { sound.tone({ freq: 118, to: 48, seconds: 0.22, gain: 0.24 * gain, delay }); sound.noise({ seconds: 0.18, gain: 0.07 * gain, filter: 'lowpass', freq: 1500, attack: 0.02, delay }); },
    warn(sound, { gain = 1, delay = 0 }) { for (const d of [0, 0.13]) sound.tone({ freq: 330, to: 300, seconds: 0.09, gain: 0.22 * gain, type: 'triangle', delay: delay + d }); },
    hole(sound, { gain = 1, delay = 0 }) { sound.noise({ seconds: 0.34, gain: 0.40 * gain, filter: 'lowpass', freq: 850, delay }); sound.tone({ freq: 150, to: 48, seconds: 0.34, gain: 0.36 * gain, delay }); for (let i = 0; i < 4; i++) sound.noise({ seconds: 0.02, gain: 0.14 * gain, filter: 'highpass', freq: 3000, delay: delay + 0.09 + 0.06 * i }); },
    set(sound, { gain = 1, delay = 0 }) { sound.tone({ freq: 640, to: 610, seconds: 0.16, gain: 0.20 * gain, type: 'triangle', delay }); sound.tone({ freq: 1490, to: 1470, seconds: 0.10, gain: 0.10 * gain, delay }); sound.noise({ seconds: 0.03, gain: 0.26 * gain, filter: 'lowpass', freq: 1600, delay }); sound.tone({ freq: 130, to: 90, seconds: 0.08, gain: 0.28 * gain, delay }); },
    tack(sound, { gain = 1, delay = 0 }) { sound.noise({ seconds: 0.11, gain: 0.24 * gain, filter: 'highpass', freq: 2400, delay }); sound.tone({ freq: 120, to: 126, seconds: 0.12, gain: 0.20 * gain, type: 'sawtooth', delay }); },
    ting(sound, { gain = 1, rate = 1, delay = 0 }) { sound.tone({ freq: 3900 * rate, to: 3880 * rate, seconds: 0.07, gain: 0.05 * gain, delay }); }, // (steel that cools)
  });
  const arc = audio.voice((context, out) => { // a mains hum under a hiss; more current lowers and fills it, a wide pool sputters
    const length = 2 * context.sampleRate, b = context.createBuffer(1, length, context.sampleRate), d = b.getChannelData(0); let seed = 11, slow = 0; for (let i = 0; i < length; i++) { seed = Math.imul(seed, 16807) % 2147483647; const white = Math.abs(seed) / 1073741823 - 1; slow += (white - slow) * 0.02; d[i] = white * (0.55 + 2.4 * Math.abs(slow)) * Math.min(1, i / 1500, (length - i) / 1500); }
    const hiss = context.createBufferSource(), band = context.createBiquadFilter(), h = context.createGain(), hum = context.createOscillator(), over = context.createOscillator(), low = context.createBiquadFilter(), g = context.createGain(), o2 = context.createGain();
    hiss.buffer = b; hiss.loop = true; band.type = 'bandpass'; band.frequency.value = 3300; band.Q.value = 0.6; h.gain.value = 0; hum.type = 'sawtooth'; hum.frequency.value = 120; over.type = 'square'; over.frequency.value = 240.7; o2.gain.value = 0.25; low.type = 'lowpass'; low.frequency.value = 520; g.gain.value = 0;
    hiss.connect(band).connect(h).connect(out); hum.connect(low); over.connect(o2).connect(low); low.connect(g).connect(out); hiss.start(); hum.start(); over.start();
    return { set({ on = 0, current = 0.6, wet = 0 }) { const t = context.currentTime, v = clamp(on, 0, 1); h.gain.setTargetAtTime(v * (0.042 + 0.042 * wet), t, 0.03); g.gain.setTargetAtTime(v * (0.031 + 0.034 * current), t, 0.03); band.frequency.setTargetAtTime(3900 - 1500 * current, t, 0.08); low.frequency.setTargetAtTime(380 + 420 * current, t, 0.08); } };
  });
  return { arc };
}
