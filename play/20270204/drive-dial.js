// The dial of FULL THROTTLE (drive). The car has one motor and one fixed ratio, so there is nothing to choose and nothing to count: the speed stands alone and large.
// Round it a ring of teeth: white, then yellow, as far as the motor pushes; red, as far as the brakes bite. Beside it a small circle, the grip the tyres have, and in it a point: how much of it is in use, and which way
// (up: it pulls away, down: it brakes, left and right: it turns in). At the rim the point is yellow, and red when a tyre slides. No figure but the speed, and that ends at 110.
// It lives in the free place the race interface leaves in its dial (race-hud.js, port). Styles: drive.css. tools/studio-play-20270119/drive.md, "What stands on the screen"
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), CX = 185, CY = 141, R = 116, FROM = 128, SWEEP = 244, TEETH = 34, LINE = 22, MOST = 110, RIM = 43; // (the ring is the one of the interface: race-hud.js, teeth)
const at = (r, deg) => { const a = deg * Math.PI / 180; return `${(CX + r * Math.cos(a)).toFixed(2)} ${(CY + r * Math.sin(a)).toFixed(2)}`; };
const tooth = (k) => { const step = SWEEP / TEETH, h = 7 + 18 * (k / (TEETH - 1)) ** 1.7, a = FROM + k * step, b = a + step - 1.35; return `<path class="seg${k / (TEETH - 1) >= 0.8 ? ' near' : ''}" d="M${at(R, a)}L${at(R, b)}L${at(R + h, b + 2.4)}L${at(R + h, a + 2.4)}Z"/>`; };

// Where the point stands: circle [along, across] of the rules (-1 to 1; plus forwards, plus left) -> x to the right, y down, both in shares of the rim. Never outside it.
export function gripAt([along, across]) { const x = -across, y = -along, d = Math.hypot(x, y), f = d > 1 ? 1 / d : 1; return { x: x * f, y: y * f, much: Math.min(1, d) }; }
export const figure = (speed) => Math.min(MOST, Math.max(0, Math.round(Math.abs(speed) * 3.6))); // m/s -> what the dial says

export function createDial(port, { still = () => false } = {}) {
  port.innerHTML = `<svg class="drive-ring" viewBox="0 0 330 318" aria-hidden="true">${Array.from({ length: TEETH }, (_, k) => tooth(k)).join('')}</svg><div class="drive-line" aria-hidden="true">${Array.from({ length: LINE }, (_, k) => `<i${k / (LINE - 1) >= 0.8 ? ' class="near"' : ''} style="--t:${(k / (LINE - 1)).toFixed(3)}"></i>`).join('')}</div>`
    + '<svg class="drive-grip" viewBox="-50 -50 100 100" aria-hidden="true"><circle class="pane" r="47"/><circle class="half" r="21.500"/><path class="cross" d="M-47 0h13M34 0h13M0 -47v13M0 34v13"/><path class="arm" d="M0 0"/><circle class="dot" r="7.500"/></svg><div class="drive-speed heavy print"><b>0</b><span>km/h</span></div>';
  const el = (name) => port.querySelector(name), segs = [...port.querySelectorAll('.seg')], line = [...port.querySelectorAll('.drive-line i')], text = el('.drive-speed b'), arm = el('.arm'), dot = el('.dot'), grip = el('.drive-grip'), now = { speed: 0, push: 0, brake: 0, x: 0, y: 0 }, goal = { ...now, over: false }; let shown = '', lit = -1, thin = -1, mood = '', braking = false, first = true;
  const put = (list, n) => list.forEach((s, k) => s.classList.toggle('on', k < n));
  return {
    el: port,
    // speed: m/s; push, brake: 0 to 1; circle: [along, across]; over: a tyre is past the most it can hold
    set({ speed, push, brake, circle, over = false }) { goal.speed = figure(speed); goal.push = clamp(push); goal.brake = clamp(brake); const g = gripAt(circle); goal.x = g.x; goal.y = g.y; goal.over = over; if (first) { Object.assign(now, goal); first = false; } },
    tick(dt) {
      const k = (rate) => (still() ? 1 : 1 - Math.exp(-rate * dt)), a = k(24), b = k(14); now.speed += (goal.speed - now.speed) * a; now.push += (goal.push - now.push) * a; now.brake += (goal.brake - now.brake) * a; now.x += (goal.x - now.x) * b; now.y += (goal.y - now.y) * b;
      const s = String(Math.min(MOST, Math.round(now.speed))); if (s !== shown) text.textContent = shown = s; const stop = now.brake > 0.04, much = stop ? now.brake : now.push, n = Math.round(much * TEETH), m = Math.round(much * LINE); if (stop !== braking) port.toggleAttribute('data-brake', braking = stop); if (n !== lit) put(segs, lit = n); if (m !== thin) put(line, thin = m);
      const x = (now.x * RIM).toFixed(1), y = (now.y * RIM).toFixed(1), d = Math.hypot(now.x, now.y); dot.setAttribute('cx', x); dot.setAttribute('cy', y); arm.setAttribute('d', `M0 0L${x} ${y}`); const next = goal.over ? 'over' : d > 0.86 ? 'near' : ''; if (next !== mood) grip.dataset.mood = mood = next;
    },
    reset() { first = true; },
  };
}
