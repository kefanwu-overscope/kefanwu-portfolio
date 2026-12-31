// Version A: the road ahead (lower left) and the whole course (in a pause). The races have it through race-hud.js, HOLD THE LINE asks for it alone (names.js: needs).
import { NS, clamp } from './look-a.js';

export function addMap(look) {
  const { html, $, race, still, first } = look.kit, { el } = look;
  const map = html(race, '<div class="map" aria-hidden="true" hidden><div class="tilt"><svg viewBox="0 0 330 300"><g class="turn"><path class="casing"/><path class="road"/><path class="done"/><g class="zones"></g></g><g class="them"></g><path class="me" d="M165 194l21 42-21-11-21 11z"/></svg></div></div>', first.nextSibling);
  const turn = $('.turn', map), road = $('.road', map), casing = $('.casing', map), done = $('.done', map), them = $('.them', map), zones = $('.zones', map); let red = [], P = null, step = 2, closed = true, scale = 1.35;
  const at = (s) => { const n = P.length; let f = s / step; f = closed ? ((f % n) + n) % n : clamp(f, 0, n - 1.001); const k = Math.floor(f), t = f - k, a = P[k], b = P[closed ? (k + 1) % n : k + 1]; return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; };
  const path = (a, b) => { let d = ''; for (let s = a; s <= b; s += 3) { const p = at(s); d += `${d ? 'L' : 'M'}${(-p[0]).toFixed(1)} ${(-p[1]).toFixed(1)}`; } return d; };
  look.map = {
    el: map,
    // points: [x, z] in metres, one every `step`; closed or not; scale: pixels a metre; zones: [from, to] in metres along it, red
    set(points, o = {}) { P = points; step = o.step ?? 2; closed = o.closed ?? true; scale = o.scale ?? 1.35; map.hidden = false; zones.innerHTML = ''; red = (o.zones || []).map(([a, b]) => { const z = document.createElementNS(NS, 'path'), L = P.length * step; z.setAttribute('class', 'zone'); zones.append(z); return { z, a, long: closed && b < a ? b - a + L : b - a }; }); },
    // where one is on it, which way one goes, and the others: { s, color }
    at(s, heading, rivals = []) {
      if (!P) return; const L = P.length * step; rivals = rivals.filter((r) => { const d = closed ? (((r.s - s) % L) + 1.5 * L) % L - L / 2 : r.s - s; return d > -36 && d < 200; }); // (only who is on the piece of road that is drawn)
      const [x, z] = at(s), k = scale; turn.setAttribute('transform', `translate(165 218) rotate(${(heading * 180 / Math.PI).toFixed(2)}) scale(${k}) translate(${x.toFixed(2)} ${z.toFixed(2)})`);
      road.setAttribute('d', path(s, s + 200)); casing.setAttribute('d', path(s - 36, s + 200)); done.setAttribute('d', path(s - 36, s)); road.style.strokeWidth = done.style.strokeWidth = 12.5 / k; casing.style.strokeWidth = 23 / k; red.forEach(({ z, a, long }) => { const from = closed ? s + (((a - s) % L) + 1.5 * L) % L - L / 2 : a, lo = Math.max(from, s - 36), hi = Math.min(from + long, s + 200); z.setAttribute('d', hi > lo ? path(lo, hi) : ''); z.style.strokeWidth = 12.5 / k; }); // (a braking zone shows on the piece of road that is drawn, not on another one that passes near)
      while (them.children.length > rivals.length) them.lastChild.remove();
      rivals.forEach((r, i) => { let c = them.children[i]; if (!c) { c = document.createElementNS(NS, 'circle'); c.setAttribute('r', 8.5); c.setAttribute('stroke', '#0b1118'); c.setAttribute('stroke-width', 3.2); them.append(c); } const [rx, rz] = at(r.s), a = heading, dx = -(rx - x) * k, dy = -(rz - z) * k; c.setAttribute('cx', (165 + dx * Math.cos(a) - dy * Math.sin(a)).toFixed(1)); c.setAttribute('cy', (218 + dx * Math.sin(a) + dy * Math.cos(a)).toFixed(1)); c.setAttribute('fill', r.color); });
    },
    path, get length() { return P.length * step; },
  };
  look.kit.listeners.map = () => { if (!still()) look.kit.move(map, [{ transform: 'translate(-50%, 30%)', opacity: 0 }, { transform: 'none', opacity: 1 }], { time: 0.55, delay: 0.08, keep: false }); };
  // the whole course, for the pause: me and the others on it
  look.plan = (points, s, rivals = [], { step: every = 2, closed: round = true } = {}) => {
    const g = $('.plan', el); if (!g) return; g.removeAttribute('hidden'); const X = points.map((p) => -p[0]), Y = points.map((p) => -p[1]), x0 = Math.min(...X), x1 = Math.max(...X), y0 = Math.min(...Y), y1 = Math.max(...Y), k = Math.min(520 / (x1 - x0), 380 / (y1 - y0));
    const px = (p) => [280 + (-p[0] - (x0 + x1) / 2) * k, 210 + (-p[1] - (y0 + y1) / 2) * k], on = (d) => px(points[Math.floor(((d / every) % points.length + points.length) % points.length)]), all = `M${points.map((p) => px(p).map((v) => v.toFixed(1)).join(' ')).join('L')}${round ? 'Z' : ''}`;
    const dot = (p, c, r) => `<circle cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="${r}" fill="${c}" stroke="#0b1118" stroke-width="4"/>`, a = on(s), b = on(s + 3 * every), r = Math.atan2(b[0] - a[0], a[1] - b[1]) * 180 / Math.PI;
    g.innerHTML = `<g fill="none" stroke-linejoin="round" stroke-linecap="round"><path d="${all}" stroke="rgba(11,17,24,.85)" stroke-width="24"/><path d="${all}" stroke="#fff" stroke-width="12"/></g>${rivals.map((one) => dot(on(one.s), one.color, 8)).join('')}<path d="M0-20l17 35-17-9-17 9z" transform="translate(${a.map((v) => v.toFixed(1)).join(' ')}) rotate(${r.toFixed(1)})" fill="var(--accent)" stroke="#0b1118" stroke-width="5" stroke-linejoin="round"/>`;
  };
  return look;
}
