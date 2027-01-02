// "Own the whole loop." (whole-loop-20270207): the steering as a drawing, its stress, its steel, the parts closing up, and the real one in the chassis.
// The page's small script (#kw-loop in index.html) asks for this file when the section comes near. Everything on the stage is a function of one time t, in
// seconds, drawn on one canvas over the photograph. It plays once; then only the photograph is left. How the pictures were made: tools/whole-loop-20270207/.
(() => {
  'use strict';
  const root = document.getElementById('approach'), frame = root?.querySelector('.loop-frame'); if (!frame || root.dataset.loop !== 'wait') return;
  const canvas = frame.querySelector('.loop-canvas'), photo = frame.querySelector('.loop-photo'), first = frame.querySelector('.loop-first'), picture = photo.querySelector('img'), heads = [...root.querySelectorAll('.method-grid h3')], x = canvas.getContext('2d');
  const from = 'assets/whole-loop-20270207/', phone = matchMedia('(max-width: 720px)').matches, set = phone ? 'm' : 'd', calm = matchMedia('(prefers-reduced-motion: reduce)');
  // ---- the times
  const T = { ink: [0, 1.5], stressIn: [1.6, 2.3], stressOut: [3.0, 3.4], lines: [3.3, 3.9], steel: [3.4, 4.1], close: 4.3, photo: [7.45, 8.25], real: [8.03, 8.18], steps: [3.45, 7.6], done: 8.6 };
  const clamp = (v) => Math.min(1, Math.max(0, v)), part = (t, [a, b]) => clamp((t - a) / (b - a)), soft = (v) => v * v * (3 - 2 * v), pen = (v) => v * v * v * (10 - 15 * v + 6 * v * v), ramp = (t, span) => soft(part(t, span));
  let film = null, pack = null, info = null, strokes = [], stills = null, frames = new Map(), scale = 1, clock = 0, late = 0;

  // ---- loading. One file holds every picture; all of it is here before the film starts, and only a few frames ahead of the clock are kept decoded.
  const AHEAD = 14, stop = new AbortController(), get = async (name) => { const r = await fetch(from + name, { signal: stop.signal }); if (!r.ok) throw new Error(name); return r; };
  const open = (k) => createImageBitmap(pack.slice(info.at[k], info.at[k + 1], 'image/webp'));   // 0 standing apart, 1 closed, 2 stress, then the frames between
  function decode(k) { if (k < 0 || k >= info.count) return null; let f = frames.get(k); if (!f) { f = { image: null }; f.done = open(k + 3).then((b) => { if (frames.get(k) === f) f.image = b; else b.close(); }).catch(() => {}); frames.set(k, f); } return f.done; }
  function around(k) { for (let i = Math.max(0, k); i < k + AHEAD; i++) decode(i); for (const [i, f] of frames) if (i < k - 1 || i > k + AHEAD + 2) { f.image?.close(); frames.delete(i); } }
  let bytes = null, ready = null;
  const load = () => ready ||= (async () => {
    picture.loading = 'eager';   // the photograph first: whatever happens to the film, it is there
    await (bytes ||= Promise.all([get('film.json').then((r) => r.json()), picture.decode().then(() => get(`film-${set}.bin`)).then((r) => r.blob())]).then(([data, blob]) => {
      film = data; pack = blob; info = data.sets[set];
      strokes = data.strokes.map(([w, a, b, ...q]) => { const p = []; let X = 0, Y = 0; for (let i = 0; i < q.length; i += 2) { X += q[i]; Y += q[i + 1]; p.push(X / 4, Y / 4); } const l = [0]; for (let i = 2; i < p.length; i += 2) l.push(l[l.length - 1] + Math.hypot(p[i] - p[i - 2], p[i + 1] - p[i - 1])); return { w, a: a / 1000, b: b / 1000, p, l, n: l[l.length - 1] }; });
    }));
    around(0); const [apart, whole, stress] = await Promise.all([open(0), open(1), open(2), picture.decode(), ...[...frames.values()].map((f) => f.done)]); stills = { apart, whole, stress };
  })();
  function release() { for (const f of frames.values()) f.image?.close(); frames.clear(); if (stills) Object.values(stills).forEach((b) => b.close()); stills = null; ready = null; }

  // ---- the drawing. In the file: [weight, start, length of time, x, y, then steps], quarters of a px of the photograph
  function trace(s, upTo) {   // adds the first upTo px of a stroke to the path
    const { p, l } = s; x.moveTo(p[0], p[1]); let i = 1; for (; i < l.length && l[i] <= upTo; i++) x.lineTo(p[2 * i], p[2 * i + 1]);
    if (i < l.length && upTo > l[i - 1]) { const k = (upTo - l[i - 1]) / (l[i] - l[i - 1]); x.lineTo(p[2 * i - 2] + (p[2 * i] - p[2 * i - 2]) * k, p[2 * i - 1] + (p[2 * i + 1] - p[2 * i - 1]) * k); }
  }
  function drawing(t, alpha) {
    const u = 1 / scale, pencil = (1 - ramp(t, [0.8, 1.6])) * alpha; x.lineJoin = 'round'; x.lineCap = 'round';
    if (pencil > 0) {   // centre lines and a light first drawing, there from the start; they go as the ink comes
      x.globalAlpha = pencil; x.lineWidth = 0.8 * u; x.strokeStyle = '#9aa3ac'; x.setLineDash([26, 7, 5, 7]); x.beginPath(); for (const s of film.axes) { x.moveTo(s[0], s[1]); x.lineTo(s[2], s[3]); } x.stroke(); x.setLineDash([]);
      for (const [w, colour] of [[0, '#d3d8dc'], [1, '#b4bbc2']]) { x.strokeStyle = colour; x.beginPath(); for (const s of strokes) if (s.w === w) trace(s, s.n); x.stroke(); }
    }
    if (t > 0) for (const [w, colour, wide] of [[0, '#3b444d', phone ? 0.55 : 0.7], [1, '#111316', phone ? 1.05 : 1.35]]) { x.globalAlpha = alpha; x.strokeStyle = colour; x.lineWidth = wide * u; x.beginPath(); for (const s of strokes) { if (s.w !== w) continue; const k = pen(clamp((t - s.a) / s.b)); if (k > 0) trace(s, s.n * k); } x.stroke(); }
    x.globalAlpha = 1;
  }
  const veil = document.createElement('canvas'), v = veil.getContext('2d');
  function stress(t) {   // the site's own colours of the saved field, on the lower shaft only: they run up from the end that is held, rest, and fade
    const a = 1 - ramp(t, T.stressOut), k = part(t, T.stressIn); if (k <= 0 || a <= 0) return;
    const { box: [x0, y0, x1, y1], fixed, loaded } = film.stress, im = stills.stress; let show = im;
    if (k < 1) {
      const q = im.width / (x1 - x0), e = soft(k) * 1.4 - 0.2, [f, l] = [fixed, loaded].map(([X, Y]) => [(X - x0) * q, (Y - y0) * q]), at = (s) => [f[0] + (l[0] - f[0]) * s, f[1] + (l[1] - f[1]) * s], g = v.createLinearGradient(...at(e - 0.2), ...at(e + 0.2)); for (let i = 0; i <= 8; i++) g.addColorStop(i / 8, `rgb(0 0 0 / ${1 - soft(i / 8)})`);
      if (veil.width !== im.width || veil.height !== im.height) { veil.width = im.width; veil.height = im.height; } v.globalCompositeOperation = 'copy'; v.drawImage(im, 0, 0); v.globalCompositeOperation = 'destination-in'; v.fillStyle = g; v.fillRect(0, 0, veil.width, veil.height); show = veil;
    }
    x.globalAlpha = a * 0.84; x.drawImage(show, x0, y0, x1 - x0, y1 - y0); x.globalAlpha = 1;
  }

  // ---- one moment
  function size() { const d = Math.min(devicePixelRatio || 1, 3), r = canvas.getBoundingClientRect(), [x0, y0, x1] = film.box, w = Math.round(r.width * d), h = Math.round(r.height * d); scale = r.width / (x1 - x0); if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; } }
  const INK = [17, 19, 22], QUIET = [134, 141, 147], tone = (k) => `rgb(${INK.map((c, i) => Math.round(QUIET[i] + (c - QUIET[i]) * k)).join(' ')})`, black = () => heads.forEach((h) => h.style.removeProperty('color'));
  function draw(t) {
    if (!stills) return; clock = t; const [x0, y0, x1, y1] = film.box, W = x1 - x0, H = y1 - y0, shown = ramp(t, T.photo), left = 1 - ramp(t, T.real), steel = ramp(t, T.steel);
    x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, canvas.width, canvas.height); x.setTransform(canvas.width / W, 0, 0, canvas.height / H, -x0 * canvas.width / W, -y0 * canvas.height / H); x.imageSmoothingQuality = 'high';
    if (steel < 1) stress(t);
    if (steel > 0 && left > 0) {
      const u = Math.floor((t - T.close) * info.fps + 1e-6), c = info.crop; x.globalAlpha = steel * left;
      if (u < 0) x.drawImage(stills.apart, x0, y0, W, H);
      else if (u >= info.count) x.drawImage(stills.whole, x0, y0, W, H);
      else {
        let k = u; while (k > 0 && !frames.get(k)?.image) k--; late = Math.max(late, u - k); const f = frames.get(k)?.image; x.drawImage(stills.apart, x0, y0, W, H);
        if (f) { x.globalAlpha = clamp((u + 1) / 9); x.drawImage(f, c[0], c[1], c[2] - c[0], c[3] - c[1]); }   // (the first and the last few, where hardly anything moves, melt into the finer stills)
        const end = clamp((u - info.count + 11) / 10); if (end > 0) { x.globalAlpha = end; x.drawImage(stills.whole, x0, y0, W, H); }
      }
      x.globalAlpha = 1; if (u < info.count) around(u);
      if (shown > 0) { x.globalCompositeOperation = 'destination-out'; x.fillStyle = `rgb(0 0 0 / ${ramp(t, [T.photo[0], T.real[0]])})`; x.fillRect(x0, 1200, W, y1 - 1200); x.globalCompositeOperation = 'source-over'; }   // (what hangs out below the photograph is gone before the change)
    }
    const ink = 1 - ramp(t, T.lines); if (ink > 0) { x.globalCompositeOperation = 'multiply'; drawing(t, ink); x.globalCompositeOperation = 'source-over'; }
    photo.style.opacity = shown;
    // the first heading stands out with the drawing, the second with the steel; with the photograph all three are black again
    const all = ramp(t, [T.steps[1], T.steps[1] + 0.5]), second = ramp(t, [T.steps[0], T.steps[0] + 0.35]), first = ramp(t, [0, 0.35]);
    [1 - second, Math.max(1 - first, second), 1 - first].forEach((k, i) => { if (heads[i]) heads[i].style.color = tone(Math.max(k, all)); });
  }

  // ---- when it plays, when it waits, when it lets go
  let state = 'wait', seen = false, last = 0, patience = 0;
  const impatient = (on) => { clearTimeout(patience); patience = on ? setTimeout(photographed, 8000) : 0; };   // a line that is too slow for the film gets the photograph
  function rest() { if (state === 'rest') return; state = 'rest'; impatient(false); watch.disconnect(); far.disconnect(); delete root.dataset.loop; photo.style.opacity = photo.style.transition = first.style.opacity = first.style.transition = ''; black(); release(); pack = bytes = null; canvas.width = canvas.height = 1; }
  function tick(now) {
    if (state !== 'play') return; if (!seen) { last = 0; black(); return; }   // out of sight: it waits there, with every heading black
    const step = last ? Math.min(0.05, (now - last) / 1000) : 0; last = now; draw(Math.min(T.done, clock + step)); api.log?.push(now); if (clock < T.done) requestAnimationFrame(tick); else rest();
  }
  const fail = (e) => { if (state !== 'rest' && e?.name !== 'AbortError') console.warn('The film of the Approach section stays out:', e); return photographed(); };
  // Instead of the film: the first drawing goes, the photograph comes. From the decision on no film starts any more.
  async function photographed() {
    if (state !== 'wait') return; state = 'photo'; impatient(false); stop.abort(); try { picture.loading = 'eager'; await picture.decode(); } catch { /* the browser shows what it has */ } if (state !== 'photo') return;
    first.style.transition = 'opacity .3s'; first.style.opacity = 0; photo.style.transition = 'opacity .5s .1s'; photo.style.opacity = 1; setTimeout(rest, 650);
  }
  async function begin() {
    if (state !== 'wait' || !seen) return; if (calm.matches) return photographed();
    if (!patience) impatient(true);
    try { await load(); } catch (e) { return fail(e); } if (state !== 'wait' || !seen || !stills) return;
    impatient(false); state = 'play'; try { sessionStorage.setItem('kw-loop', '1'); } catch { /* it may play again then */ }
    root.dataset.loop = 'play'; size(); draw(0); requestAnimationFrame(tick);
  }
  // It begins when three fifths of the picture are on the screen (of the window, where that is lower) and stay there for a moment.
  let soon = 0; const watch = new IntersectionObserver((list) => {
    const e = list[list.length - 1], room = Math.min(e.boundingClientRect.height, (e.rootBounds?.height || innerHeight) - 72), much = e.intersectionRect.height / room, was = seen; seen = state === 'play' ? e.isIntersecting && much > 0.05 : much > 0.6; clearTimeout(soon);
    if (state === 'play') { if (seen && !was) requestAnimationFrame(tick); } else if (seen) soon = setTimeout(begin, 150); else impatient(false);   // (the wait counts while the picture is looked at)
  }, { threshold: Array.from({ length: 21 }, (_, i) => i / 20) });
  // Three screens away nothing decoded is kept; a film that had begun is over.
  let been = false; const far = new IntersectionObserver((list) => { const near = list[list.length - 1].isIntersecting; if (near) { been = true; if (state === 'wait') load().catch(fail); } else if (been) { if (state === 'play') rest(); else release(); } }, { rootMargin: '300% 0px' });
  const api = window.__loop = { T, load, get state() { return { state, clock, late, decoded: frames.size }; }, at: async (t) => { await load(); if (state !== 'hold') { state = 'hold'; impatient(false); watch.disconnect(); far.disconnect(); root.dataset.loop = 'play'; size(); } const u = Math.floor((t - T.close) * info.fps + 1e-6); if (u >= 0 && u < info.count) { around(u); await decode(u); } draw(t); } };
  new ResizeObserver(() => { if (stills && root.dataset.loop === 'play') { size(); draw(clock); } }).observe(frame);
  addEventListener('pageshow', (e) => { if (e.persisted && state === 'play') rest(); });
  calm.addEventListener?.('change', () => { if (calm.matches && state === 'play') rest(); });
  load().catch(fail); watch.observe(frame); far.observe(frame);
})();
