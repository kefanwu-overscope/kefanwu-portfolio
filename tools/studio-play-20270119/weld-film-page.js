// What the film of TIG Master (weld-film.cjs) needs inside the page: one picture on, with the page's own movements on the same clock; what was heard; and a drawn
// pointer or finger tips where the real ones are. Nothing in the play is changed.
export function makeFilm(p, { phone = false } = {}) {
  const film = { time: 0, heard: [], arc: [], events: [], said: [] }, audio = p.context.audio, born = new Map();
  const note = (cue) => (name, options = {}) => { const { gain = 1, rate = 1, delay = 0 } = options; film.heard.push([film.time, name, { gain, rate, delay }]); return cue?.(name, options); }; audio.cue = note(audio.cue); audio.machine.cue = note(audio.machine.cue);
  const make = () => { const el = document.createElement('div'); el.setAttribute('aria-hidden', 'true'); Object.assign(el.style, { position: 'fixed', left: 0, top: 0, zIndex: 99999, pointerEvents: 'none', opacity: 0 }); el.seen = 0;
    el.innerHTML = phone ? '<div style="width:50px;height:50px;margin:-25px;border-radius:50%;background:radial-gradient(circle,rgba(255,255,255,.5),rgba(255,255,255,.26) 62%,rgba(255,255,255,.1));box-shadow:0 0 0 1.5px rgba(255,255,255,.75),0 2px 10px rgba(0,0,0,.45)"></div>'
      : '<svg width="26" height="34" viewBox="0 0 26 34" style="display:block;filter:drop-shadow(0 2px 3px rgba(0,0,0,.55))"><path d="M2 2v23.5l5.6-5.2 3.7 8.9 4.6-1.9-3.7-8.7 7.9-.4z" fill="#fff" stroke="#111" stroke-width="1.6" stroke-linejoin="round"/></svg>'; document.body.append(el); return el; };
  const tips = [make(), make(), make()], style = () => { for (const a of document.getAnimations()) { if (a.effect.target?.closest('.rh')) continue; /* (the interface's own moves go with the frame's time) */ if (!born.has(a)) { a.pause(); born.set(a, film.time - 1 / 60); } const t = (film.time - born.get(a)) * 1000, end = a.effect.getComputedTiming().endTime; if (t >= end) { born.delete(a); a.finish(); } else a.currentTime = t; } };
  let before = '', word = '', lit = 0;
  // hands: up to three of [x, y, shown]
  film.step = (hands) => {
    p.step(1 / 60); film.time += 1 / 60; const s = p.state; tips.forEach((el, i) => { const h = hands[i], want = h?.[2] ? 1 : 0; if (h) el.style.transform = `translate(${h[0].toFixed(1)}px, ${h[1].toFixed(1)}px)`; el.seen += Math.min(1 / 8, Math.max(-1 / 8, want - el.seen)); el.style.opacity = el.seen.toFixed(2); }); style();
    lit += ((s.torch.on ? 1 : 0) - lit) * (1 - Math.exp(-0.5)); film.arc.push([p.phase === 'running' || p.phase === 'done' ? lit : 0, s.torch.current, Math.min(1, s.pool.width / 6)]);
    const tell = document.querySelector('.rh .tell'), text = tell?.checkVisibility() ? tell.textContent : ''; if (text !== word) { word = text; if (text) film.said.push([+film.time.toFixed(1), text]); } if (p.phase !== before) { before = p.phase; film.events.push([+film.time.toFixed(2), p.phase]); }
    return { phase: p.phase, t: s.t, x: s.torch.x, on: s.torch.on, width: s.pool.on ? s.pool.width : 0, heap: s.pool.heap ?? 0, sag: s.pool.sag ?? 0, current: s.torch.current, cue: s.cue, lit: s.ring.lit, ring: s.ring.x, coins: s.ring.coins, holes: [...s.hole].some(Boolean), dips: s.torch.dirty, hot: s.torch.out > 0 };
  };
  // The sound again, at the times it was heard, through the machine's whole chain; 16 bit, two channels, 48 kHz.
  film.sound = async () => {
    const { createAudio } = await import('/play/20270119/audio.js'), { makeSounds } = await import('/play/20270119/weld-sound.js'), rate = 48000, context = new OfflineAudioContext(2, Math.ceil(film.time * rate), rate), out = createAudio({ context, on: true }), voices = makeSounds(out);
    for (const [t, name, o] of film.heard) out.cue(name, { ...o, delay: t + o.delay }); let was = '';
    film.arc.forEach(([on, current, wet], i) => { if (i % 2) return; const now = `${on.toFixed(2)}|${current.toFixed(2)}|${wet.toFixed(1)}`; if (now === was) return; was = now; context.suspend(Math.max(128 / rate, i / 60)).then(() => { voices.arc.set({ on, current, wet }); context.resume(); }).catch(() => {}); });
    const b = await context.startRendering(), l = b.getChannelData(0), r = b.getChannelData(1), pcm = new Int16Array(2 * l.length); let peak = 0, sum = 0; for (let i = 0; i < l.length; i++) { pcm[2 * i] = 32767 * Math.max(-1, Math.min(1, l[i])); pcm[2 * i + 1] = 32767 * Math.max(-1, Math.min(1, r[i])); peak = Math.max(peak, Math.abs(l[i])); sum += l[i] * l[i]; }
    const bytes = new Uint8Array(pcm.buffer); let text = ''; for (let i = 0; i < bytes.length; i += 32768) text += String.fromCharCode(...bytes.subarray(i, i + 32768)); return { pcm: btoa(text), peak: +peak.toFixed(3), rms: +Math.sqrt(sum / l.length).toFixed(4), heard: film.heard.map(([t, name]) => `${name}@${t.toFixed(1)}`), events: film.events, said: film.said };
  };
  return film;
}
