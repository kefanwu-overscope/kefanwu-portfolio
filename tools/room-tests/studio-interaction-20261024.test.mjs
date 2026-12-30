import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';
import test from 'node:test';

// The project page over the hall opens and closes behind a white curtain (M3, 2026-10-24). The marks, labels and keyboard views
// of the old room went with it (2026-12-29): walk-core, walk-hands, walk-browser and room-browser in tools/play-tests hold what replaced them.
const site = new URL('../../', import.meta.url);
const read = (path) => readFile(new URL(path, site), 'utf8');
const navigationCSS = await read('studio-navigation.css');
const navigationSource = await read('studio-navigation.js');
const rule = (css, selector) => css.match(new RegExp(`${selector.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\s*\\{([^}]+)\\}`))?.[1] || '';

test('The project panel and frame are the white detail page, with no dark interstitial', () => {
  assert.doesNotMatch(navigationCSS, /#08090b/i);
  assert.match(rule(navigationCSS, '.studio-project-page'), /background:\s*#fff\s*;/);
  assert.match(rule(navigationCSS, '.studio-project-frame'), /background:\s*#fff\s*;/);
  // "Opening project…" waits 400 ms; a page that is ready sooner never shows it.
  const loading = rule(navigationCSS, '.studio-project-loading');
  assert.match(loading, /opacity:\s*0\s*;/);
  assert.match(loading, /animation:\s*studio-project-slow\s+\d+ms\s+[\w-]+\s+400ms\s+forwards/);
  assert.match(navigationCSS, /\.studio-project-page\.is-returning \.studio-project-frame/);
});

function navigationHarness({ animations = true } = {}) {
  class EventHost {
    listeners = new Map();
    addEventListener(type, listener) { (this.listeners.get(type) || this.listeners.set(type, new Set()).get(type)).add(listener); }
    removeEventListener(type, listener) { this.listeners.get(type)?.delete(listener); }
    dispatchEvent(event) { for (const listener of [...(this.listeners.get(event.type) || [])]) listener(event); }
  }
  const window = new EventHost(), document = new EventHost(), motion = new EventHost();
  motion.matches = false;
  const location = new URL('https://portfolio.test/experience.html');
  const animationLog = [], paints = new Map(); let id = 0;
  Object.assign(document, { title: 'Studio', hidden: false, activeElement: null });
  window.matchMedia = () => motion;
  window.requestAnimationFrame = (callback) => { paints.set(++id, callback); return id; };
  window.cancelAnimationFrame = (key) => paints.delete(key);
  window.getComputedStyle = (element) => ({ opacity: String(element.animation?.opacity ?? element.style.opacity ?? 1) });
  class Element extends EventHost {
    constructor(tag) {
      super(); this.tagName = tag; this.children = []; this.attributes = new Map(); this.style = {}; this.inert = false;
      const classes = new Set();
      this.classList = { add: (...n) => n.forEach((c) => classes.add(c)), remove: (...n) => n.forEach((c) => classes.delete(c)), contains: (c) => classes.has(c) };
      if (animations) this.animate = (keyframes, options) => {
        const animation = { element: this, keyframes, options, opacity: keyframes[0].opacity, state: 'running', onfinish: null,
          cancel() { this.state = 'cancelled'; }, finish() { this.opacity = keyframes.at(-1).opacity; this.onfinish?.(); } };
        this.animation = animation; animationLog.push(animation); return animation;
      };
      if (tag === 'iframe') { this.contentWindow = new EventHost(); this.contentWindow.Event = class { constructor(type) { this.type = type; } }; this.contentWindow.postMessage = () => {}; }
    }
    setAttribute(k, v) { this.attributes.set(k, v); } getAttribute(k) { return this.attributes.get(k) ?? null; } removeAttribute(k) { this.attributes.delete(k); }
    append(...elements) { for (const element of elements) { element.parentElement = this; this.children.push(element); } }
    remove() { if (this.parentElement) { const list = this.parentElement.children; list.splice(list.indexOf(this), 1); this.parentElement = null; } }
    get isConnected() { return this === document.body || Boolean(this.parentElement?.isConnected); }
    focus() { document.activeElement = this; }
    querySelector(selector) {
      for (const child of this.children) {
        if ((selector === '[role="status"]' && child.getAttribute('role') === 'status') || selector === child.tagName) return child;
        const nested = child.querySelector(selector); if (nested) return nested;
      }
      return null;
    }
  }
  document.body = new Element('body');
  document.createElement = (tag) => new Element(tag);
  const canvas = new Element('canvas'); document.body.append(canvas);
  document.getElementById = (key) => key === 'exp-canvas' ? canvas : null;
  window.projectData = { steering: { title: 'Steering' } };
  const entries = [{ url: location.href, state: null }]; let cursor = 0;
  const history = {
    get state() { return entries[cursor].state; },
    pushState(state, title, url) { entries.splice(cursor + 1); entries.push({ state: JSON.parse(JSON.stringify(state)), url: String(url) }); cursor++; },
    replaceState(state, title, url) { entries[cursor] = { state: JSON.parse(JSON.stringify(state)), url: String(url) }; },
    go(delta) { cursor += delta; window.dispatchEvent({ type: 'popstate' }); },
  };
  const context = { URL, window, document, location, history, crypto: { randomUUID: () => 'room' }, setTimeout: () => 0, clearTimeout() {} };
  vm.runInNewContext(`${navigationSource.replace(/^export /gm, '')}\nglobalThis.create = createStudioNavigation;`, context);
  const navigation = context.create();
  const receive = (type) => {
    const frame = document.body.children.find((e) => e.className === 'studio-project-page')?.children.find((e) => e.tagName === 'iframe');
    window.dispatchEvent({ type: 'message', origin: location.origin, source: frame?.contentWindow, data: { protocol: 'kw-studio-project-v1', type } });
  };
  return { navigation, history, animationLog, receive,
    panel: () => document.body.children.find((e) => e.className === 'studio-project-page'),
    paint() { const callbacks = [...paints.values()]; paints.clear(); callbacks.forEach((callback) => callback()); } };
}

test('Return hides the page content at once, then lifts the white curtain over 240 ms ease-out', () => {
  const h = navigationHarness();
  h.navigation.openProject('steering'); h.receive('ready');
  for (const animation of h.animationLog) animation.finish();
  h.history.go(-1);
  const panel = h.panel();
  assert(panel.classList.contains('is-returning'), 'Only the white curtain remains while the room repaints');
  h.paint(); h.paint();
  const curtain = h.animationLog.at(-1);
  assert.equal(curtain.element, panel);
  assert.equal(curtain.options.duration, 240);
  assert.equal(curtain.options.easing, 'cubic-bezier(.33, 1, .68, 1)');
  assert.deepEqual(JSON.parse(JSON.stringify(curtain.keyframes)), [{ opacity: 1 }, { opacity: 0 }]);
  assert.equal(h.navigation.snapshot().returnMs, 240);
});

test('Forward during the curtain lift shows the same project content again', () => {
  const h = navigationHarness();
  h.navigation.openProject('steering'); h.receive('ready');
  for (const animation of h.animationLog) animation.finish();
  h.history.go(-1); h.paint(); h.paint();
  h.history.go(1);
  assert.equal(h.panel().classList.contains('is-returning'), false);
  assert.equal(h.navigation.snapshot().phase, 'entering');
});
