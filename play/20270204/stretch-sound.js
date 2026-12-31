// STRETCH GOAL's sounds, all made by the frame's synthesiser: words for the core's events and one voice, the sample under load.
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
// what the voice does in a moment of the rules
export function voiceOf(state, running, film) {
  const s = state.sample, loud = running && ['pull', 'tear', 'reveal'].includes(state.phase); return { level: loud ? clamp((s.voice - 0.05) / 0.6) : 0, pitch: s.voice, rough: 0.6 * s.voice, film, pace: !running || state.phase === 'broken' ? 0 : state.phase === 'reveal' ? 0.8 : state.phase === 'swap' ? 0 : state.crank.pace };
}
export function makeSounds(audio) {
  audio.cues({
    // the ratchet of the crank, one click every 30 degrees
    ratchet(s, { gain, rate, delay }) { s.noise({ seconds: 0.010, gain: 0.16 * gain, freq: 2600 * rate, q: 1.6, attack: 0.0006, delay }); s.tone({ freq: 420 * rate, to: 300 * rate, seconds: 0.022, gain: 0.05 * gain, attack: 0.001, delay }); },
    // a yarn goes: a dry tick and a short plucked string
    thread(s, { gain, rate, delay }) { s.noise({ seconds: 0.014, gain: 0.42 * gain, freq: 3400, q: 0.8, attack: 0.0005, delay }); s.tone({ freq: 1700 * rate, to: 1180 * rate, seconds: 0.09, gain: 0.16 * gain, type: 'triangle', attack: 0.001, delay }); s.noise({ seconds: 0.07, gain: 0.08 * gain, filter: 'highpass', freq: 4200, attack: 0.002, delay: delay + 0.008 }); },
    // bamboo cracks: wood, deeper when more of it goes
    crack(s, { gain, rate, delay }) { s.noise({ seconds: 0.022, gain: 0.5 * gain, freq: 1500 * rate, q: 0.6, attack: 0.0005, delay }); s.tone({ freq: 520 * rate, to: 210 * rate, seconds: 0.06, gain: 0.26 * gain, attack: 0.001, delay }); for (let i = 0; i < 3; i++) s.noise({ seconds: 0.016, gain: 0.2 * gain, freq: 2300 + 600 * i, q: 1.2, attack: 0.0006, delay: delay + 0.022 + 0.017 * i }); },
    // cloth strains, film squeaks, wood ticks
    strain(s, { gain, delay }) { s.noise({ seconds: 0.075, gain: 0.20 * gain, freq: 880, q: 2.2, attack: 0.012, delay }); s.noise({ seconds: 0.04, gain: 0.12 * gain, freq: 1500, q: 3, attack: 0.008, delay: delay + 0.03 }); },
    squeak(s, { gain, rate, delay }) { s.tone({ freq: 1450 * rate, to: 1900 * rate, seconds: 0.07, gain: 0.05 * gain, attack: 0.015, delay }); s.noise({ seconds: 0.06, gain: 0.07 * gain, freq: 5200, q: 2, attack: 0.01, delay }); },
    knock(s, { gain, delay }) { s.noise({ seconds: 0.012, gain: 0.28 * gain, freq: 1200, q: 1.4, attack: 0.0006, delay }); s.tone({ freq: 310, to: 240, seconds: 0.035, gain: 0.12 * gain, attack: 0.001, delay }); },
    // the film gives way and its neck begins to run
    gulp(s, { gain, delay }) { s.tone({ freq: 190, to: 420, seconds: 0.16, gain: 0.20 * gain, attack: 0.02, delay }); s.noise({ seconds: 0.30, gain: 0.07 * gain, filter: 'highpass', freq: 3600, attack: 0.05, delay }); },
    // cloth rips: a rising row of small ticks over a rush of noise
    rip(s, { gain, delay }) { for (let i = 0; i < 9; i++) s.noise({ seconds: 0.020, gain: (0.30 + 0.036 * i) * gain, freq: 850 + 150 * i, q: 1.3, attack: 0.001, delay: delay + 0.019 * i }); },
    // it has gone: a loud snap, then the ends whip through the air
    snap(s, { gain, delay }) { s.noise({ seconds: 0.034, gain: 0.5 * gain, freq: 1900, q: 0.5, attack: 0.0006, delay }); s.tone({ freq: 240, to: 74, seconds: 0.15, gain: 0.36 * gain, attack: 0.001, delay }); s.noise({ seconds: 0.26, gain: 0.13 * gain, filter: 'bandpass', freq: 1300, q: 0.7, attack: 0.03, delay: delay + 0.03 }); s.tone({ freq: 660, to: 610, seconds: 0.5, gain: 0.035 * gain, attack: 0.002, delay: delay + 0.004 }); s.tone({ freq: 1530, to: 1490, seconds: 0.32, gain: 0.018 * gain, attack: 0.002, delay: delay + 0.004 }); },
    whip(s, { gain, delay }) { s.noise({ seconds: 0.05, gain: 0.36 * gain, freq: 1900, q: 0.8, attack: 0.001, delay }); s.tone({ freq: 900, to: 160, seconds: 0.12, gain: 0.16 * gain, attack: 0.001, delay }); s.noise({ seconds: 0.36, gain: 0.16 * gain, filter: 'bandpass', freq: 2100, q: 0.9, attack: 0.02, delay: delay + 0.03 }); },
    // the crosshead drives back, the next sample slides in and is gripped
    drive(s, { gain, delay }) { s.tone({ freq: 128, to: 176, seconds: 0.42, gain: 0.10 * gain, type: 'triangle', attack: 0.05, delay }); s.noise({ seconds: 0.42, gain: 0.05 * gain, freq: 900, q: 0.8, attack: 0.06, delay }); },
    clamp(s, { gain, delay }) { s.cue('clunk', { gain: 0.62 * gain, delay }); s.noise({ seconds: 0.03, gain: 0.12 * gain, freq: 4200, q: 1, attack: 0.001, delay: delay + 0.045 }); },
  });
  // The voice: a string under load. level 0 to 1, pitch 0 to 1, rough 0 to 1, film: thin and high. The hum of the drive runs under it with the crank.
  const voice = audio.voice((context, out) => {
    const all = context.createGain(), hum = context.createOscillator(), over = context.createOscillator(), low = context.createGain(), high = context.createGain(), beat = context.createOscillator(), depth = context.createGain(), shake = context.createGain(), tone = context.createBiquadFilter(), motor = context.createOscillator(), turn = context.createGain(), dull = context.createBiquadFilter();
    all.gain.value = 0; hum.type = 'triangle'; over.type = 'sawtooth'; high.gain.value = 0.10; low.gain.value = 0.9; beat.frequency.value = 27; depth.gain.value = 0; shake.gain.value = 1; tone.type = 'lowpass'; tone.frequency.value = 900; motor.type = 'triangle'; turn.gain.value = 0; dull.type = 'lowpass'; dull.frequency.value = 420;
    hum.connect(low).connect(tone); over.connect(high).connect(tone); tone.connect(shake).connect(all).connect(out); beat.connect(depth).connect(shake.gain); motor.connect(dull).connect(turn).connect(out); for (const one of [hum, over, beat, motor]) one.start();
    return { set({ level = 0, pitch = 0, rough = 0, film = false, pace = 0 }) { const t = context.currentTime, f = (110 + 220 * pitch) * (film ? 2 : 1), go = (param, value, s = 0.05) => param.setTargetAtTime(value, t, s); go(hum.frequency, f); go(over.frequency, f * 2.003); go(all.gain, 0.17 * level * (film ? 0.36 : 1), 0.06); go(depth.gain, 0.5 * rough); go(beat.frequency, 19 + 22 * pitch); go(tone.frequency, 700 + 1800 * pitch); go(motor.frequency, 58 + 34 * Math.min(2, pace)); go(turn.gain, 0.05 * Math.min(1, pace), 0.08); } };
  });
  return voice;
}
