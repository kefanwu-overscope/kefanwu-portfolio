// The small map: the hall from above, with where one stands and looks. It opens to a large map with the machines' names and to the list "Go to", which is all a
// keyboard or a screen reader needs. A pick in either tells `onGo(id)`; the way there is walk.js's business.
const SVG = 'http://www.w3.org/2000/svg';
const el = (tag, attributes = {}, ...children) => { const node = document.createElement(tag); for (const [name, value] of Object.entries(attributes)) if (value !== null && value !== false) node.setAttribute(name, value === true ? '' : value); node.append(...children); return node; };
const draw = (tag, attributes = {}) => { const node = document.createElementNS(SVG, tag); for (const [name, value] of Object.entries(attributes)) node.setAttribute(name, value); return node; };

// The hall in a picture `width` pixels wide: the entrance at the bottom, as one stands when one comes in.
export function chart(hall, width, pad = 2) { const { x0, x1, y0, y1 } = hall.box, scale = (width - 2 * pad) / (x1 - x0); return { scale, width, height: Math.round((y1 - y0) * scale + 2 * pad), at: (x, y) => [pad + (x - x0) * scale, pad + (y1 - y) * scale] }; }

// Names on the map, at a size one can read: each in one or two lines over its machine or just beside it, inside the picture, none over another. Every game gets
// its name; what is only shown gets one where there is room, 7 px of air round it (all of them stand in the list). measure(text) -> pixels.
// A name that found no room near its machine goes first the next time; the round in which the farthest name is nearest counts.
export function placeNames(places, map, { size = 15, measure = (text) => text.length * size * 0.66 } = {}) {
  const line = size * 1.16, order = [...places].sort((a, b) => (a.kind === 'game' ? 0 : 1) - (b.kind === 'game' ? 0 : 1) || a.middle.x - b.middle.x);
  const split = (name) => { const words = name.split(' '), all = [[name]]; for (let i = 1; i < words.length; i++) all.push([words.slice(0, i).join(' '), words.slice(i).join(' ')]); if (words.length > 2) all.push(words); return all.map((lines) => ({ lines, w: Math.max(...lines.map(measure)), h: lines.length * line })).sort((a, b) => a.w + 2 * a.h - b.w - 2 * b.h); };
  const over = (a, b, air) => Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x) > -4 - air && Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y) > -1 - air;
  const middles = places.filter((p) => p.kind === 'game').map((p) => [p.id, ...map.at(p.middle.x, p.middle.y)]);
  const round = () => { const done = []; let worst = 0, far = null; for (const place of order) {
    const [cx, cy] = map.at(place.middle.x, place.middle.y); let best = null, least = Infinity;
    for (const { lines, w, h } of split(place.name)) for (let dy = -3; dy <= 3; dy += 0.25) for (let dx = -1; dx <= 1; dx += 0.125) {
      const box = { w, h, x: Math.min(map.width - w - 3, Math.max(3, cx - w / 2 + dx * w)), y: Math.min(map.height - h - 3, Math.max(3, cy - h / 2 + dy * line)) };
      const off = Math.hypot(box.x + w / 2 - cx, (box.y + h / 2 - cy) * 1.4) + (lines.length - 1) * 2 + middles.filter(([id, x, y]) => id !== place.id && x > box.x && x < box.x + w && y > box.y && y < box.y + h).length * 60; if (off >= least || (place.kind !== 'game' && off > w * 0.6 + line)) continue;
      if (done.some((one) => over(one.box, box, place.kind === 'game' ? 0 : 7))) continue; least = off; best = { id: place.id, lines, box, line };
    }
    if (best) { done.push(best); if (place.kind === 'game' && least > worst) { worst = least; far = place; } }
  } return { done, worst, far }; };
  let good = round(), last = good; for (let i = 0; i < 12 && last.far && good.worst > 38; i++) { order.splice(order.indexOf(last.far), 1); order.unshift(last.far); last = round(); if (last.worst < good.worst) good = last; }
  return good.done;
}

export function createWalkMap({ hall, root = document.body, onGo = () => {}, onOpen = () => {}, onAim = () => {}, across = 68 }) { // (onAim(id): a row has the pointer or the keys)
  const groups = [['Play', hall.places.filter((p) => p.kind === 'game')], ['Look at', hall.places.filter((p) => p.kind === 'display')], ['', hall.places.filter((p) => p.kind === 'resume')]].filter(([, list]) => list.length);
  const ground = (map) => {
    const svg = draw('svg', { width: map.width, height: map.height, viewBox: `0 0 ${map.width} ${map.height}`, 'aria-hidden': 'true', focusable: 'false' }), poly = (points) => points.map(([x, y]) => map.at(x, y).map((v) => v.toFixed(1)).join(',')).join(' ');
    svg.append(draw('polygon', { points: poly(hall.outline), class: 'walk-floor' })); if (hall.door) { const [x0, y] = map.at(hall.door.x0, hall.door.y), [x1] = map.at(hall.door.x1, hall.door.y); svg.append(draw('line', { x1: x0, x2: x1, y1: y, y2: y, class: 'walk-door' })); }
    const shapes = new Map(); for (const solid of hall.solids) { const place = hall.places.find((p) => p.id === solid.id), shape = draw('polygon', { points: poly(solid.points), class: `walk-thing is-${place?.kind || 'other'}` }); if (place) { shape.dataset.id = place.id; shapes.set(place.id, [...(shapes.get(place.id) || []), shape]); } svg.append(shape); }
    return { svg, shapes };
  };
  const visitor = (map, size) => { // a dot with the piece of the hall that is in view
    const g = draw('g', { class: 'walk-me' }), a = across * Math.PI / 360, r = size * 3.4; g.append(draw('path', { d: `M0 0L${-r * Math.sin(a)} ${-r * Math.cos(a)}A${r} ${r} 0 0 1 ${r * Math.sin(a)} ${-r * Math.cos(a)}Z`, class: 'walk-view' }), draw('circle', { r: size, class: 'walk-dot' }));
    let shown = ''; return { g, set(pose) { const [x, y] = map.at(pose.x, pose.y), now = `translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${(-pose.yaw * 180 / Math.PI).toFixed(0)})`; if (now !== shown) { shown = now; g.setAttribute('transform', now); } } };
  };

  // ---- the small one ----
  const button = el('button', { type: 'button', class: 'walk-map', 'aria-haspopup': 'dialog', 'aria-expanded': 'false', 'aria-label': 'Map and list. Go to a machine' }), word = el('span', { class: 'walk-map-word' }, 'Map ', el('kbd', {}, 'M'));
  let small = null, large = null, me = null, bigMe = null, near = null, opened = false, back = null, now = { ...hall.start }, hidden = false;
  function drawSmall() { const width = parseFloat(getComputedStyle(button).getPropertyValue('--walk-map-size')) || 132, map = chart(hall, width); small = ground(map); me = visitor(map, Math.max(4, width / 30)); small.svg.append(me.g); button.replaceChildren(small.svg, word); me.set(now); light(); }
  // ---- the large one, with the list ----
  const picture = el('div', { class: 'walk-big', 'aria-hidden': 'true' }), title = el('h2', { id: 'walk-list-title' }, 'Go to'), close = el('button', { type: 'button', class: 'walk-close' }, 'Close'), rows = new Map(), lists = el('div', { class: 'walk-names' });
  const row = (id, name, line, title = '') => { const one = el('button', { type: 'button', class: 'walk-row' }, el('b', {}, name)); if (title && title !== line) one.append(' ', el('i', {}, title)); if (line) one.append(' ', el('span', {}, line)); one.addEventListener('click', () => choose(id)); for (const type of ['pointerenter', 'focus']) one.addEventListener(type, () => onAim(id)); rows.set(id, one); return el('li', {}, one); };
  groups.forEach(([name, places], i) => { const head = name ? el('h3', { id: `walk-group-${i}` }, name) : null, list = el('ul', { 'aria-labelledby': name ? `walk-group-${i}` : 'walk-list-title' }, ...places.map((p) => row(p.id, p.name, p.line, p.title)), ...(i === groups.length - 1 ? [row('entrance', 'Entrance', '')] : [])); lists.append(...(head ? [head] : []), list); });
  const panel = el('div', { class: 'walk-list', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'walk-list-title', hidden: true }, el('div', { class: 'walk-sheet' }, el('header', {}, title, close), el('div', { class: 'walk-both' }, lists, picture)));
  root.append(button, panel);
  function drawLarge() {
    const width = Math.floor(Math.min(picture.clientWidth, (picture.clientHeight || 1e4) * (hall.box.x1 - hall.box.x0) / (hall.box.y1 - hall.box.y0))); if (width < 120) { picture.replaceChildren(); large = bigMe = null; return; }
    const map = chart(hall, width), size = 15, pen = document.createElement('canvas').getContext('2d'); pen.font = `600 ${size}px ${getComputedStyle(picture).fontFamily}`; large = ground(map); bigMe = visitor(map, 7); large.svg.append(bigMe.g);
    for (const { id, lines, box, line } of placeNames(hall.places, map, { size, measure: (text) => pen.measureText(text).width + text.length * 0.3 })) { const text = draw('text', { class: 'walk-name', 'font-size': size }); text.dataset.id = id; lines.forEach((words, i) => { const span = draw('tspan', { x: (box.x + box.w / 2).toFixed(1), y: (box.y + line * (i + 0.8)).toFixed(1) }); span.textContent = words; text.append(span); }); large.svg.append(text); }
    picture.replaceChildren(large.svg); bigMe.set(now); light();
  }
  picture.addEventListener('click', (event) => { const id = event.target.closest?.('[data-id]')?.dataset.id; if (id) choose(id); });
  function light() { for (const set of [small, large]) if (set) for (const [id, shapes] of set.shapes) for (const shape of shapes) shape.classList.toggle('is-near', id === near); for (const [id, one] of rows) if (id === near) one.setAttribute('aria-current', 'location'); else one.removeAttribute('aria-current'); }
  function choose(id) { open(false); onGo(id); }
  function open(yes, { focus = true } = {}) {
    if (yes === opened) return; opened = yes; panel.hidden = !yes; button.setAttribute('aria-expanded', String(yes)); button.classList.toggle('is-away', yes || hidden);
    if (yes) { back = document.activeElement; onOpen(true); drawLarge(); (rows.get(near) || rows.values().next().value)?.focus({ preventScroll: true }); rows.get(near)?.scrollIntoView?.({ block: 'nearest' }); }
    else { onOpen(false); const to = back?.isConnected && back !== document.body ? back : button; back = null; if (focus) to.focus?.({ preventScroll: true }); }
  }
  button.addEventListener('click', () => open(true)); close.addEventListener('click', () => open(false)); panel.addEventListener('pointerdown', (event) => { if (event.target === panel) { event.preventDefault(); open(false); } });
  panel.addEventListener('keydown', (event) => {
    const all = [...rows.values()], at = all.indexOf(document.activeElement), to = { ArrowDown: at + 1, ArrowUp: at - 1, Home: 0, End: all.length - 1 }[event.key];
    if (event.key === 'Escape' || (event.code === 'KeyM' && !event.ctrlKey && !event.metaKey && !event.altKey)) { event.preventDefault(); event.stopPropagation(); open(false); } else if (to !== undefined) { event.preventDefault(); all[(to + all.length) % all.length].focus(); all[(to + all.length) % all.length].scrollIntoView?.({ block: 'nearest' }); }
    else if (event.key === 'Tab') { const stops = [close, ...all], first = stops[0], end = stops.at(-1), active = document.activeElement; if (event.shiftKey ? active === first : active === end) { event.preventDefault(); (event.shiftKey ? end : first).focus(); } }
  });
  const watch = new ResizeObserver(() => { if (opened) drawLarge(); }); watch.observe(picture); drawSmall(); let sized = button.clientWidth; const resized = () => { if (button.clientWidth !== sized) { sized = button.clientWidth; drawSmall(); } }; window.addEventListener('resize', resized);
  return {
    button, panel, open: (yes = true) => open(yes), toggle: () => open(!opened), get opened() { return opened; },
    update(pose, id) { now = pose; me.set(pose); if (opened) bigMe?.set(pose); if (id !== near) { near = id; light(); } },
    hide(yes) { hidden = yes; if (yes) open(false, { focus: false }); button.classList.toggle('is-away', yes); button.disabled = yes; },
    dispose() { watch.disconnect(); window.removeEventListener('resize', resized); button.remove(); panel.remove(); },
  };
}
