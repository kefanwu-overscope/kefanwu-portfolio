// What the film of Beat the Cure (carbon-film.cjs) needs inside the page: one picture on, with the page's own movements on the same clock; what was heard; and a drawn pointer or
// finger tip where the real one is. Nothing in the play is changed.
const ease = (u) => { const t = Math.min(1, Math.max(0, u)); return t * t * (3 - 2 * t); };
export async function makeFilm(p, { phone = false } = {}) {
  const { driest } = await import('/play/20270203/carbon-core.js'), { makeSpot } = await import('/tools/studio-play-20270119/carbon-spot.js'), spot = await makeSpot(p), film = { time: 0, heard: [], voices: [], events: [], left: [] }, audio = p.context.audio, born = new Map();
  const note = (cue) => (name, options = {}) => { const { gain = 1, rate = 1, delay = 0 } = options; film.heard.push([film.time, name, { gain, rate, delay }]); return cue?.(name, options); }; audio.cue = note(audio.cue); audio.machine.cue = note(audio.machine.cue); audio.heard = (name, values) => { film.voices.push([film.time, name, { ...values }]); };
  const make = (html, style) => { const el = document.createElement('div'); el.setAttribute('aria-hidden', 'true'); Object.assign(el.style, { position: 'fixed', left: 0, top: 0, zIndex: 99999, pointerEvents: 'none', ...style }); el.innerHTML = html; document.body.append(el); return el; };
  const el = make(phone ? '<div style="width:46px;height:46px;margin:-23px;border-radius:50%;background:radial-gradient(circle,rgba(255,255,255,.5),rgba(255,255,255,.26) 62%,rgba(255,255,255,.1));box-shadow:0 0 0 1.5px rgba(255,255,255,.75),0 2px 10px rgba(0,0,0,.45)"></div>'
    : '<svg width="26" height="34" viewBox="0 0 26 34" style="display:block;filter:drop-shadow(0 2px 3px rgba(0,0,0,.55))"><path d="M2 2v23.5l5.6-5.2 3.7 8.9 4.6-1.9-3.7-8.7 7.9-.4z" fill="#fff" stroke="#111" stroke-width="1.6" stroke-linejoin="round"/></svg>', { opacity: 0, transformOrigin: phone ? '50% 50%' : '0 0' });
  let seen = 0, at = null; const show = (to, want, down) => { if (to) at = to; seen += Math.min(1 / 60 / 0.12, Math.max(-1 / 60 / 0.12, want - seen)); el.style.opacity = seen.toFixed(3); if (at) el.style.transform = `translate(${at[0].toFixed(2)}px, ${at[1].toFixed(2)}px) scale(${down ? (phone ? 0.86 : 0.92) : 1})`; };
  const style = () => { for (const a of document.getAnimations()) { if (a.effect.target?.closest('.rh')) continue; /* (the interface's own moves go with the frame's time) */ if (!born.has(a)) { a.pause(); born.set(a, film.time - 1 / 60); } const t = (film.time - born.get(a)) * 1000, end = a.effect.getComputedTiming().endTime; if (t >= end) { born.delete(a); a.finish(); } else a.currentTime = t; } };
  let before = '';
  film.spot = (x, v) => spot(x, v); film.pot = () => { const o = p.context.stage.scene.getObjectByName('pot').position; return spot.project(o.x, 0.07, o.z); }; film.driest = () => { const s = p.state; return driest(s, { near: { x: s.hand.x, v: s.hand.v } }); };
  // tip: [x, y, down], where the real pointer or finger is. An arrow is drawn only where the page itself shows one (over the seat the brush or the spreader is the pointer).
  film.step = (tip) => {
    p.step(1 / 60); film.time += 1 / 60; const s = p.state, over = tip && document.elementFromPoint(Math.min(innerWidth - 1, tip[0]), Math.min(innerHeight - 1, tip[1])); show(tip && [tip[0], tip[1]], tip && (phone ? tip[2] : p.phase !== 'done' && getComputedStyle(over || document.body).cursor !== 'none') ? 1 : 0, tip?.[2]);
    style(); const now = `${p.phase} ${s.plan[Math.min(s.at, s.plan.length - 1)].kind} ${s.events.at(-1)?.kind || ''}`; if (now !== before) { before = now; film.events.push([+film.time.toFixed(2), now, `${s.left.toFixed(1)} s left`]); }
    return { phase: p.phase, at: s.at, kind: s.plan[Math.min(s.at, s.plan.length - 1)].kind, left: s.left, load: s.brush.load / s.brush.carries, sheet: s.sheet && { ...s.sheet }, wrinkles: s.wrinkles.map((w) => ({ ...w })), pull: s.bag.pull, on: s.bag.on, over: s.over, share: s.share, sticks: s.sticks };
  };
  return film;
}
