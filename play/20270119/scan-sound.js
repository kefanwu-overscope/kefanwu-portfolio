// The sounds of POINT CLOUD NINE, from the frame's own tones and noise. Nothing here is a recording.
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
export const CUES = {
  off: (s, { gain = 1, rate = 1 }) => { s.noise({ seconds: 0.09, gain: 0.5 * gain, filter: 'lowpass', freq: 900 * rate }); s.tone({ freq: 92 * rate, to: 48 * rate, seconds: 0.28, gain: 0.5 * gain, type: 'triangle' }); },
  lamp: (s, { gain = 1, rate = 1 }) => { s.noise({ seconds: 0.05, gain: 0.32 * gain, filter: 'bandpass', freq: 1700 * rate, q: 1.4 }); s.tone({ freq: 110 * rate, to: 98 * rate, seconds: 0.5, gain: 0.2 * gain, type: 'triangle' }); },
  locate: (s, { gain = 1 }) => { s.tone({ freq: 1180, to: 1120, seconds: 0.5, gain: 0.16 * gain, type: 'sine' }); s.tone({ freq: 1180, seconds: 0.4, gain: 0.05 * gain, type: 'sine', delay: 0.28 }); },
  beat: (s, { gain = 1 }) => { s.tone({ freq: 74, to: 46, seconds: 0.16, gain: 0.55 * gain, type: 'sine' }); s.tone({ freq: 66, to: 42, seconds: 0.18, gain: 0.4 * gain, type: 'sine', delay: 0.17 }); },
  bloom: (s, { gain = 1, rate = 1 }) => [523.25, 659.26, 783.99, 1046.5].forEach((f, i) => s.tone({ freq: f * rate, seconds: 0.9 - 0.1 * i, gain: 0.11 * gain, type: 'sine', attack: 0.01, delay: 0.035 * i })),
  fly: (s, { gain = 1 }) => { s.noise({ seconds: 2.5, gain: 0.16 * gain, filter: 'bandpass', freq: 420, q: 0.8, attack: 1.1 }); [98, 146.83, 220].forEach((f, i) => s.tone({ freq: f, to: f * 1.06, seconds: 2.7, gain: 0.07 * gain, type: 'sine', attack: 0.5 + 0.3 * i })); [1567.98, 1318.51, 1760, 2093].forEach((f, i) => s.tone({ freq: f, seconds: 0.7, gain: 0.028 * gain, type: 'sine', attack: 0.02, delay: 0.5 + 0.36 * i })); },
  dawn: (s) => { [130.81, 196, 261.63, 329.63, 392, 523.25].forEach((f, i) => s.tone({ freq: f, seconds: 3.2, gain: 0.085, type: i < 2 ? 'triangle' : 'sine', attack: 0.7 + 0.12 * i })); s.noise({ seconds: 2.4, gain: 0.12, filter: 'bandpass', freq: 700, q: 0.7, attack: 1.2 }); },
};
// the patter of the beam: a quick row of clicks whose pitch falls with distance, over the whirr of the mirror. set({ on, far (metres), tight, spin })
export function patter(context, out) {
  const n = context.createBuffer(1, context.sampleRate, context.sampleRate), d = n.getChannelData(0), every = Math.round(context.sampleRate / 46); let h = 9; for (let i = 0; i < d.length; i += 1) { h = (h * 1664525 + 1013904223) >>> 0; d[i] = (h / 2147483648 - 1) * Math.exp(-(i % every) / (every * 0.16)); }
  const source = context.createBufferSource(), band = context.createBiquadFilter(), loud = context.createGain(), whirr = context.createOscillator(), hum = context.createGain(); source.buffer = n; source.loop = true; band.type = 'bandpass'; band.Q.value = 3.2; band.frequency.value = 2000; loud.gain.value = 0; whirr.type = 'triangle'; whirr.frequency.value = 160; hum.gain.value = 0;
  source.connect(band).connect(loud).connect(out); whirr.connect(hum).connect(out); source.start(); whirr.start();
  return { set({ on = 0, far = 8, tight = 0, spin = 0 }) { const t = context.currentTime; loud.gain.setTargetAtTime(0.34 * on, t, 0.02); band.frequency.setTargetAtTime(clamp(9000 / far, 420, 3000), t, 0.03); source.playbackRate.setTargetAtTime(1 + 0.5 * tight, t, 0.08); hum.gain.setTargetAtTime(0.035 * on + 0.012 * spin, t, 0.05); whirr.frequency.setTargetAtTime(150 + 60 * tight + 80 * spin, t, 0.06); } };
}
