// Puts one screen of the arcade look together. Everything shown is a mock-up: the scores are examples.
// look.html?screen=<name>   &bg=<picture>|none   &at=<json with the exhibits' places>   &sign=0 (the hall carries the name itself)   &pointer=0
import { screens, pictures } from './arcade.js'; import { draw } from './display.js';
const q = new URLSearchParams(location.search), screen = q.get('screen') || 'hall', phone = innerWidth < 700, bg = q.get('bg');
const names = { steering: 'Slalom', brakeSim: 'Brake', pool: 'Pool', weld: 'Weld', carbonSeat: 'Layup', telecaster: 'Guitar', education: 'Kit', scanner: 'Scan', lineFollower: 'Line', vineRobot: 'Vine', materialTest: 'Stretch' };
let marks = [], pointed = null;
if (screen === 'hall') {
  const places = await (await fetch(q.get('at') || `hall-now${phone ? '-phone' : ''}.json`)).json();
  marks = places.filter((p) => names[p.key]).map((p) => ({ ...p, name: names[p.key], x: p.mark?.[0] ?? (p.box[0] + p.box[2]) / 2, y: p.mark?.[1] ?? p.box[1] - 26 })).filter((p) => p.x > 16 && p.x < innerWidth - 16 && p.y > 60 && p.y < innerHeight - 90);
  pointed = marks.find((p) => p.key === 'steering') || null;
}
document.documentElement.className = `screen-${screen} ${phone ? 'phone' : 'desk'}`;
const picture = document.getElementById('picture'), layer = document.getElementById('layer'), file = bg || `/pictures/${pictures(screen, phone)}.jpg`;
if (bg === 'none') { picture.remove(); document.documentElement.classList.add('clear'); } else { picture.style.backgroundImage = `url("${file}")`; picture.dataset.of = file.split('/').pop().split('.')[0]; }
await Promise.all(['700 20px "Inter Tight"', '500 17px Inter', '600 17px Inter', '700 17px Inter'].map((f) => document.fonts.load(f)));
const points = ['pool', 'weld', 'guitar'].includes(screen) ? (await (await fetch('/pictures/points.json')).json())[screen + (phone ? '-phone' : '')] || [] : [];
layer.innerHTML = screens[screen]({ phone, points, marks: marks.filter((p) => p !== pointed), pointed, sign: q.get('sign') !== '0', pointer: q.get('pointer') !== '0' });
for (const canvas of document.querySelectorAll('canvas[data-show]')) draw(canvas, JSON.parse(canvas.dataset.show));
await document.fonts.ready; await Promise.all([...document.images].map((i) => i.decode().catch(() => console.error('no picture', i.src))));
if (bg !== 'none') { const i = new Image(); i.src = file; await i.decode().catch(() => console.error('no picture', file)); }
window.__ready = true;
