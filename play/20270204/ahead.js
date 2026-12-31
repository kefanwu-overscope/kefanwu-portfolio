// What a game needs, asked for before the game asks for it itself. A game brings its files one after another: its module names more modules, those the pictures, a list the model.
// Every link of that chain costs one way to the server and back. load-list.js knows all of them (made by tools/studio-play-20270119/load-lists.mjs), so they are fetched at once:
// at the press on Play, or before it, when a visitor stands at a machine, walks there, points at it or goes down the list. What has come is handed to the game's own fetch().
//
// Not with "save data" or on a very slow line (then only at the press). One game at a time: who turns to another machine stops what was still under way for the first.
import { LISTS } from './load-list.js';

const SITE = new URL('../../', import.meta.url), href = (path) => new URL(path, SITE).href;
const WAIT = { way: 0, over: 180, list: 260, near: 450 }, SLOW = new Set(['slow-2g', '2g']); // ms one has to stay before it counts: walking there, pointing, in the list, standing there

// host(): the page's side of the contract; frame(): the module frame.js; idle(): no game is open or opening
export function createAhead({ host = () => ({}), frame = async () => ({}), idle = () => true, plays = [] } = {}) {
  const files = new Map(), linked = new Map(), games = []; let plain = null, timer = 0, aimed = null, started = false; // files: address → { bytes, got, size, stop, over }; games: what is kept, newest last
  const low = () => !!host().lowTier, listOf = (key) => { const list = LISTS[key], who = low() ? 'wide' : 'low'; const shape = globalThis.innerHeight > globalThis.innerWidth ? 'wide' : 'tall'; return list && { ...list, pictures: list.pictures.map((one) => [one].flat()).filter(([, only]) => only !== shape).map(([path]) => path), files: list.files.filter(([, , only]) => only !== who) }; };

  // Modules have a way of their own to be fetched ahead. Sheets, letters and pictures are fetched for the browser's own store, where the page finds them when it asks (not as <link rel="preload">: the browser
  // complains in the console about each of those that is not used at once, and somebody who stands at a machine may never play).
  function code(path) { const at = href(path); if (linked.has(at)) return linked.get(at); const one = document.createElement('link'); one.rel = 'modulepreload'; one.href = at; const over = new Promise((yes) => { one.onload = one.onerror = () => { one.remove(); yes(); }; }); linked.set(at, over); document.head.append(one); return over; }
  function store(path, priority) { const at = href(path); if (!linked.has(at)) linked.set(at, plain.call(globalThis, at, { priority }).then((answer) => answer.arrayBuffer()).then(() => {}, () => { linked.delete(at); })); return linked.get(at); }
  async function bring(one, priority) {
    const answer = await plain.call(globalThis, one.at, { signal: one.stop.signal, priority }); if (!answer.ok) throw new Error(`${answer.status}`); one.type = answer.headers.get('content-type') || '';
    const parts = [], reader = answer.body.getReader(); for (;;) { const { done, value } = await reader.read(); if (done) break; parts.push(value); one.got += value.length; }
    const bytes = new Uint8Array(parts.reduce((sum, part) => sum + part.length, 0)); let at = 0; for (const part of parts) { bytes.set(part, at); at += part.length; } one.over = true; return bytes;
  }
  // The game's own fetch() of a file that is here, or on its way, gets that one; anything else goes the plain way, and so does a file that failed.
  function hand() {
    if (plain) return; plain = globalThis.fetch; globalThis.fetch = function (input, init) {
      const one = files.size && (typeof input === 'string' || input instanceof URL) && !(init?.method && init.method !== 'GET') ? files.get(new URL(input, document.baseURI).href) : null; if (!one) return plain.call(globalThis, input, init);
      const { signal } = init || {}; let stop = null; const left = signal && new Promise((_, no) => { stop = () => no(signal.reason ?? new DOMException('left', 'AbortError')); if (signal.aborted) stop(); else signal.addEventListener('abort', stop, { once: true }); });
      // (stop is taken off again: three.js asks with a signal that hangs on one of the whole page, and a listener left there would hold the file's bytes until the page is closed)
      return Promise.race([one.bytes, ...(left ? [left] : [])]).finally(() => signal?.removeEventListener('abort', stop)).then((bytes) => new Response(bytes, { status: 200, headers: one.type ? { 'Content-Type': one.type } : {} }), (error) => { if (signal?.aborted) throw error; files.delete(one.at); return plain.call(globalThis, input, init); });
    };
  }
  function forget(key) { const at = games.indexOf(key); if (at < 0) return; games.splice(at, 1); const needed = new Set(games.flatMap((other) => LISTS[other].files.map(([path]) => href(path)))); for (const [path] of LISTS[key].files) { const one = files.get(href(path)); if (!one || needed.has(one.at)) continue; files.delete(one.at); if (!one.over) one.stop.abort(); } }
  function fetchAll(key, priority) {
    const list = typeof document === 'undefined' ? null : listOf(key); if (!list) return; hand();
    for (const other of [...games]) if (other !== key && (low() || games.length > 1 || !done(other))) forget(other); if (!games.includes(key)) games.push(key);
    // First what the start screen stands with, then the rest of the code and the letters; the files have the line for themselves after that.
    const within = (ms, jobs) => Promise.race([new Promise((yes) => setTimeout(yes, ms)), Promise.all(jobs)]);
    const first = within(500, [...list.modules.slice(0, list.face).map(code), ...list.sheets.map((path) => store(path, priority))]).then(() => within(1500, [...list.modules.slice(list.face).map(code), ...list.fonts.map((path) => store(path, priority))])); void first.then(() => { for (const path of list.pictures) void store(path, 'low'); });
    for (const [path, size] of list.files) { const at = href(path); if (files.has(at)) continue; const one = { at, size, got: 0, type: '', over: false, stop: new AbortController() }; files.set(at, one); one.bytes = first.then(() => bring(one, priority)); one.bytes.catch(() => { if (files.get(at) === one) files.delete(at); }); } return first;
  }
  // its code is here, and somebody stands before it or walks there: what takes long may begin (frame.js, early)
  async function begin(key) { try { const all = await frame(); if (aimed === key && idle()) started = true, void all.early?.(plays.find((one) => one.key === key), host()); } catch { /* the press on Play says it */ } }
  const done = (key) => listOf(key).files.every(([path]) => files.get(href(path))?.over);
  return {
    // Somebody turns to a machine (its game's key) or away from it (null). why: near, way, over, list
    aim(key, why = 'near') {
      if (aimed === key && why !== 'way') return; if (!key && idle() && started) { started = false; void frame().then((all) => { if (aimed === null) void all.early?.(null); }, () => {}); } aimed = key; clearTimeout(timer); const { saveData, effectiveType } = globalThis.navigator?.connection || {}; if (!key || !idle() || saveData || SLOW.has(effectiveType)) return;
      timer = setTimeout(() => { if (aimed === key) void fetchAll(key, 'low')?.then(() => { if (aimed === key && (why === 'near' || why === 'way')) void begin(key); }); }, WAIT[why] ?? 300);
    },
    open(key) { aimed = null; clearTimeout(timer); fetchAll(key, 'high'); },
    // the game stands, or was left: what it did not take is let go
    close(key) { forget(key); },
    // how much of its files is here, 0 to 1; null: nothing is known of it
    share(key) { const list = listOf(key); if (!list || !games.includes(key)) return null; let got = 0, all = 0; for (const [path, size] of list.files) { const one = files.get(href(path)); all += size; got += one ? Math.min(size, one.over ? size : one.got) : size; } return all ? got / all : 1; },
    get kept() { return { games: [...games], files: files.size, bytes: [...files.values()].reduce((sum, one) => sum + one.got, 0) }; },
  };
}
