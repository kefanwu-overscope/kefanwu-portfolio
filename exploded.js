/* On-demand, offline-rendered project previews. No video or WebGL runtime.
 *
 * Homepage cards (hover-20261203): a card's preview plays by itself while the visitor rests on it, and the
 * page always scrolls. Nothing here listens to the wheel. The one scroll a card holds is a touch whose hold
 * has already started playing (hold-20261203, below); every other touch, wheel and key scroll is the page's.
 * - Mouse or pen: a pointer that has rested on a card for DWELL_MS (within REST_RADIUS px of where it
 *   stopped) plays it. A still cursor that a scroll brought onto a card plays it once the page has had no
 *   scroll event for SCROLL_REST_MS. A scroll restarts any pending rest, and no rest completes until the page
 *   has been still for SCROLL_REST_MS (a small move between wheel notches included), so cards passing under
 *   the cursor while the page moves start nothing and request no frames. Leaving the card, or a scroll that
 *   takes the card from under the cursor, cuts straight back to the frame-0 cover. A card playing for keyboard
 *   focus keeps it when the focus's own scroll brings another card under a parked cursor. The cursor's
 *   position is forgotten when the page is hidden or left (it is not known again until the mouse moves).
 * - Touch: a press on the card's picture held for PRESS_MS within PRESS_SLOP px plays it (its frames are
 *   requested from PRESS_WARM_MS). Before PRESS_MS, a finger that moves PRESS_SLOP px, or that the browser
 *   takes for a scroll (pointercancel), cancels it, so a swipe over a card scrolls the page. Once the hold
 *   plays, the finger may drift: the card cancels that touch's touchmove (its own non-passive listener), so
 *   the browser does not pan or cancel the pointer (seen in Chrome's phone emulation; Safari not run), and the
 *   pass runs until the finger lifts, a second finger lands or a real pointercancel arrives (hold-20261203).
 *   Releasing returns to the cover and swallows the click that release makes; a tap (released sooner) opens
 *   the project as before. While a finger is down on the picture the card suppresses the link callout,
 *   selection, drag and context menu (is-explode-pressing, home-20261120.css).
 * - Keyboard: visible focus on a card's link plays it after DWELL_MS; Enter still opens it. The slider stays
 *   the manual control (drag, arrow keys) and never autoplays while it has focus.
 * - A pass runs from the current pose to the last, where it holds: PLAY_FPS frames a second, or, for a set
 *   whose manifest entry names its "fps" (card-motion-20261203), one pose per whole display frame at that
 *   rate (EVEN_TOLERANCE, evenSteps). It starts once
 *   PLAY_LEAD frames ahead are decoded (or the whole sequence is); the cover stays until a pose other than
 *   frame 0 has decoded. A card whose line drawing (card-drawing-20261027.js) is still on its cover inks
 *   first: the pass waits until those overlays are gone.
 * - Reduced motion and Save-Data: nothing plays or loads by itself; a rest shows the slider, which still seeks
 *   (and loads) on use.
 * Detail pages (data-scroll-driven hosts) are unchanged: they seek through case-motion-request only.
 */
(() => {
  "use strict";

  const hostSelector = ".editorial .project-card[data-project], .case-animation-host[data-project]";
  const script = document.currentScript;
  const manifestURL = new URL(script?.dataset.manifest || "assets/exploded/manifest-white-20261011.json", document.baseURI);
  const finePointer = matchMedia("(hover: hover) and (pointer: fine)");
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
  const states = new Map();
  const statesByHost = new WeakMap();
  const cache = new Map();
  const loadingEntries = new Set();
  const LOAD_CONCURRENCY = 3;
  const CACHE_LIMIT = 2;
  const DECODED_MEMORY_LIMIT = 160 * 1024 * 1024;
  const STREAM_READY_LIMIT = 32;
  const STREAM_BLOB_MEMORY_LIMIT = 16 * 1024 * 1024;
  let streamingDecodedBytes = 0;
  let cacheClock = 0;
  // A rest, not a pass: the pointer stays within REST_RADIUS px for DWELL_MS. Crossing a card at more than
  // about 120 px/s keeps restarting it.
  const DWELL_MS = 200;
  const REST_RADIUS = 24;
  // A cursor the page scrolled under has shown no intent of its own: it waits for a pause in the scroll,
  // longer than the quiet gaps between wheel notches at a steady scroll.
  const SCROLL_REST_MS = 600;
  // Press-and-hold on touch. Ordinary taps end well before PRESS_MS; a finger that moves PRESS_SLOP px first
  // is a scroll. Frames are requested from PRESS_WARM_MS so the pass can start sooner. After PRESS_MS no
  // movement ends the hold (hold-20261203).
  const PRESS_MS = 400;
  const PRESS_WARM_MS = 200;
  const PRESS_SLOP = 10;
  // The click a released hold produces is swallowed within this time (or until the next press).
  const CLICK_GUARD_MS = 1000;
  // A pass at one frame rate for every project: 121 frames in 3.0 s, 145 in 3.6 s.
  const PLAY_FPS = 40;
  // Frames decoded ahead of the shown pose before a pass moves on while the sequence is still loading (1 s).
  const PLAY_LEAD = 40;
  // card-motion-20261203: a manifest entry may name the rate its frames were rendered for ("fps": 60; the new
  // homepage sets are 60 fps, at most 150 frames). Such a pass steps in whole display frames from the measured
  // rAF period (the median of the last 15 intervals; 60 Hz until 3 are known): on a display at least as fast
  // as fps each pose stays up HOLD = round(refresh / fps) vsyncs (60 Hz: 1; 120 and 144 Hz: 2, so 72 poses a
  // second); on a slower one each vsync advances STRIDE = round(fps / refresh) poses (30 Hz: 2). The cadence
  // is then even and the pass length follows the display (150 frames: 75 Hz 1.99 s, 144 Hz 2.07 s, 100 Hz
  // 2.98 s), unless that would change it by more than EVEN_TOLERANCE (90 Hz: -33 % or +33 %); then poses follow
  // time at fps, unevenly, as the 40 fps passes always do. A late vsync counts as the vsyncs it spanned, so a
  // pass keeps time instead of slowing down. Entries without "fps" keep the PLAY_FPS pass above, unchanged.
  const EVEN_TOLERANCE = 0.25;
  const vsyncIntervals = [];   // recent rAF intervals while an fps pass runs (kept across passes)
  const vsyncPeriod = () => {
    if (vsyncIntervals.length < 3) return 1000 / 60;
    const sorted = [...vsyncIntervals].sort((a, b) => a - b);
    return sorted[sorted.length >> 1];
  };
  // Poses an fps pass advances on one rAF: from the entry's fps, the display period (ms), the vsyncs this rAF
  // spanned and the carry the last step left (whole vsyncs on an even display, a fraction of a pose
  // otherwise). Pure; tools/room-tests/card-preview.test.mjs runs it on simulated displays.
  function evenSteps(fps, period, vsyncs, carry) {
    const ratio = fps * period / 1000;   // poses per vsync
    const hold = ratio < 1 ? Math.max(1, Math.round(1 / ratio)) : 1;
    const stride = ratio < 1 ? 1 : Math.max(1, Math.round(ratio));
    if (Math.abs(hold * ratio / stride - 1) <= EVEN_TOLERANCE) {
      const count = carry + vsyncs;
      const turns = Math.floor(count / hold);
      return { steps: turns * stride, carry: count - turns * hold };
    }
    const count = carry + vsyncs * ratio;
    const steps = Math.floor(count + 1e-6);
    return { steps, carry: count - steps };
  }
  const MODES = {
    assembly: { label: "Assembly view", progress: "separated" },
    reconstruction: { label: "Assembly view", progress: "separated" },
    visualization: { label: "Display layers", progress: "separated" },
    heat: { label: "Brake heating", progress: "heating",
      description: "Forward heats the metal to red; reverse cools it." },
    unfold: { label: "Seat unfold", progress: "unfolded",
      description: "Forward unfolds the seat panels; reverse folds them." },
    layup: { label: "Carbon layup", progress: "laid up",
      description: "An illustration of cloth placement. Reverse to rewind the layup." },
    steering: { label: "Steering linkage", progress: "through steering cycle",
      description: "Turn the steering wheel and follow the universal joints and rack." },
    extension: { label: "Vine extension", progress: "extended" },
    propellers: { label: "Propeller rotation", progress: "through rotation" },
    flight: { label: "Javelin flight", progress: "through flight",
      description: "Follow the aircraft in flight with all four propellers turning. Reverse to rewind." },
    turntable: { label: "360° view", progress: "through rotation",
      description: "Rotate the guitar through a full 360 degrees. Reverse to turn it back." },
    gantry: { label: "Gantry motion", progress: "through travel" },
    tensile: { label: "Tensile test", progress: "through tensile test",
      description: "The grips stretch the specimen until it breaks. Reverse to restore it." },
    flow: { label: "Pressure & flow", progress: "through flow" },
    assembling: { label: "Guitar assembly", progress: "assembled" },
    retract_release: { label: "Retract & release", progress: "through launch cycle",
      description: "Retract the cue and rack, hold, then release forward. Reverse to rewind." },
    drive_sway: { label: "Wheel drive & steering", progress: "through drive cycle",
      description: "The wheels roll as the robot steers left and right." },
    wheel_drive: { label: "Wheel drive", progress: "through drive cycle",
      description: "Both wheels turn on their axle while the chassis stays still." },
  };
  const clamp = (value) => Math.max(0, Math.min(1, value));
  let active = null;
  let animationFrame = 0;
  let lastTime = 0;
  let previewProjects = null;
  let pointerScreen = null;
  let pointerClient = null;   // the mouse's last position in the window (null: outside it, or not known yet)
  let lastScrollTime = -Infinity;
  let restTimer = 0;
  let press = null;           // the touch press on a card's picture: { id, state, x, y, fired, warm, timer }
  let clickGuard = null;      // { card, until } after a released hold
  const autoplay = () => !reducedMotion.matches && !window.navigator?.connection?.saveData;

  const allowed = (state) => state.visible && !state.card.classList.contains("is-hidden")
    && !document.hidden && !document.body.classList.contains("modal-open")
    && !document.body.classList.contains("lightbox-open") && !state.failed;

  function stopAnimation() {
    if (animationFrame) cancelAnimationFrame(animationFrame);
    animationFrame = 0;
    lastTime = 0;
  }

  // The slider shows the pose a pass has reached, and a seek's own target.
  function reflectProgress(state) {
    const value = state.playing ? state.progress : state.target;
    const percent = Math.round(value * 100);
    state.range.value = String(Math.round(value * 1000) / 10);
    const action = MODES[state.config.mode];
    state.range.setAttribute("aria-valuetext", `${percent}% ${action.progress}`);
    state.card.style.setProperty("--explode-progress", `${percent}%`);
    if (state.config.mode === "layup") {
      state.badge.textContent = `Carbon layup · ${Math.round(state.progress * 100)}%`;
    }
  }

  function draw(state) {
    const entry = cache.get(state.key);
    if (!entry || entry.cancelled || !allowed(state)) return;
    const index = Math.round(state.progress * (entry.frames.length - 1));
    // Never substitute a nearby pose: a seek can leave holes while chunks arrive.
    if (!entry.frames[index]?.ready) return;
    if (index !== state.index || state.stage.firstChild !== entry.frames[index].image) {
      state.stage.replaceChildren(entry.frames[index].image);
      state.index = index;
      if (state.external) {
        state.card.dataset.motionProgress = String(index / (entry.frames.length - 1));
        state.card.dispatchEvent(new CustomEvent('case-motion-progress', { detail: { progress: index / (entry.frames.length - 1) } }));
      }
    }
    if (entry.streaming) entry.frames[index].used = ++cacheClock;
    state.card.classList.add("is-explode-ready");
    state.card.classList.remove("is-explode-loading");
    state.range.removeAttribute("aria-busy");
    // Tiny pass/range changes can still round to frame zero. Keep the sharper
    // matching cover until a decoded frame actually shows a different pose.
    state.card.classList.toggle("is-explode-playing", index > 0);
    if (state.config.mode === "layup") {
      state.badge.textContent = `Carbon layup · ${Math.round(state.progress * 100)}%`;
    }
    if (entry.streaming) entry.wake();
  }

  // A pass (state.playing): PLAY_FPS frames a second (an fps entry: evenSteps) toward the last pose. It never
  // shows a pose that has not decoded and never skips one: it waits on the frame it needs, and the loader wakes
  // it (decodeFrame).
  function animate(now) {
    animationFrame = 0;
    if (!active || !allowed(active)) {
      resetAll();
      return;
    }
    const state = active;
    if (!state.playing) { lastTime = 0; return; }
    // The card inks first: its line drawing still on the cover finishes before the model moves.
    if (inking(state)) { lastTime = 0; waitForInk(state); return; }
    const interval = lastTime ? now - lastTime : 0;
    const elapsed = lastTime ? Math.min(64, interval) : 16;
    lastTime = now;
    const last = state.config.frames.length - 1;
    const entry = cache.get(state.key);
    const frames = entry?.frames;
    const current = Math.round(state.progress * last);
    const wait = (index) => {
      state.waitingIndex = index;
      lastTime = 0;
      if (state.config.streaming) requestFrames(state);
    };
    if (!frames) { wait(current); return; }
    // While the sequence is still loading, move on only with PLAY_LEAD frames decoded ahead.
    if (entry.status !== "ready") {
      for (let i = current, lead = Math.min(last, current + PLAY_LEAD); i <= lead; i++) {
        if (!frames[i]?.ready) { wait(i); return; }
      }
    }
    let next, index, carry = 0;
    if (state.config.fps) {
      // Even cadence: whole vsyncs since the last step, HOLD vsyncs a pose (card-motion-20261203).
      if (interval > 0 && interval < 100) {
        vsyncIntervals.push(interval);
        if (vsyncIntervals.length > 15) vsyncIntervals.shift();
      }
      const period = vsyncPeriod();
      const vsyncs = interval > 0 ? Math.max(1, Math.round(interval / period)) : 1;
      const step = evenSteps(state.config.fps, period, vsyncs, state.vsyncCarry);
      index = Math.min(last, current + step.steps);
      carry = index === last ? 0 : step.carry;
      next = index / last;
    } else {
      next = Math.min(1, state.progress + (elapsed / 1000) * PLAY_FPS / last);
      index = Math.round(next * last);
    }
    for (let i = current + 1; i <= index; i++) {
      if (!frames[i]?.ready) { wait(i); return; }
    }
    state.waitingIndex = null;
    state.vsyncCarry = carry;
    state.progress = next;
    draw(state);
    reflectProgress(state);
    // At the last pose it holds until the visitor leaves.
    if (state.progress < 1) animationFrame = requestAnimationFrame(animate);
    else lastTime = 0;
  }

  // A seek (the slider, a detail page's scroll): straight to the pose, never a pass.
  function setProgress(state, progress) {
    state.playing = false;
    state.target = clamp(progress);
    state.waitingIndex = null;
    state.vsyncCarry = 0;
    reflectProgress(state);
    stopAnimation();
    state.progress = state.target;
    if (!cache.get(state.key)?.frames[Math.round(state.progress * (state.config.frames.length - 1))]?.ready) {
      state.card.classList.add("is-explode-loading");
      state.range.setAttribute("aria-busy", "true");
    }
    draw(state);
    if (state.config.streaming) requestFrames(state);
  }

  function resetState(state, immediate = false) {
    if (!state) return;
    if (active === state) {
      stopAnimation();
      active = null;
    }
    // A pose other than frame 0 must never dissolve over the matching frame-0
    // cover (two poses at once). Cut the stage away; activate() restores its fade.
    const posed = state.card.classList.contains("is-explode-playing");
    if (immediate) state.poster.style.transition = "none";
    if (immediate || posed) state.stage.style.transition = "none";
    state.target = 0;
    state.progress = 0;
    state.playing = false;
    state.waitingIndex = null;
    state.vsyncCarry = 0;
    state.owner = null;
    state.dragging = false;
    if (state.armed || state.dwellTimer) disarm(state);
    if (state.inkObserver) { state.inkObserver.disconnect(); state.inkObserver = null; }
    state.card.classList.remove("is-explode-playing", "is-explode-active");
    // Resolve the cut now, before a re-entry in this same frame restores the fade.
    if (posed) void state.stage.offsetWidth;
    if (state.external) {
      state.index = -1;
      state.card.dataset.motionProgress = '0';
      state.card.dispatchEvent(new CustomEvent('case-motion-progress', { detail: { progress: 0 } }));
    }
    reflectProgress(state);
    const entry = cache.get(state.key);
    if (entry?.status === "loading") {
      entry.cancelled = true;
      entry.controller.abort();
    }
  }

  function resetAll() {
    stopAnimation();
    states.forEach((state) => resetState(state));
  }

  function release(entry, reset = true) {
    entry.cancelled = true;
    entry.controller.abort();
    const state = states.get(entry.key);
    if (state && cache.get(entry.key) === entry) {
      if (reset) resetState(state, true);
      state.stage.replaceChildren();
      state.index = -1;
      state.card.classList.remove("is-explode-ready", "is-explode-loading");
      state.range.removeAttribute("aria-busy");
    }
    entry.frames.forEach((frame) => {
      if (!frame) return;
      if (entry.streaming) discardStreamingFrame(entry, frame);
      else {
        frame.image.removeAttribute("src");
        URL.revokeObjectURL(frame.url);
      }
    });
    if (entry.streaming) entry.blobs.clear();
    entry.frames.length = 0;
    if (cache.get(entry.key) === entry) cache.delete(entry.key);
  }

  function touchCache(entry) {
    cache.delete(entry.key);
    cache.set(entry.key, entry);
  }

  // HD sequences keep compressed chunks separately and decode a moving window.
  // The ordinary 640px path below still reserves and retains its entire sequence.
  function streamingPins(entry) {
    const state = states.get(entry.key);
    if (!state || active !== state) return new Set();
    const last = state.config.frames.length - 1;
    return new Set([state.index, state.waitingIndex,
      Math.round(state.progress * last), Math.round(state.target * last)]);
  }

  function discardStreamingFrame(entry, frame) {
    frame.discarded = true;
    if (!frame.revoked) {
      frame.image.removeAttribute("src");
      URL.revokeObjectURL(frame.url);
      frame.revoked = true;
    }
    if (entry.frames[frame.index] === frame) entry.frames[frame.index] = undefined;
    // Removing src does not synchronously cancel a native decode. Its reservation
    // survives eviction/pagehide until that promise actually settles.
    if (!frame.decoding && frame.reserved) {
      frame.reserved = false;
      entry.decodedBytes -= entry.frameBytes;
      streamingDecodedBytes -= entry.frameBytes;
    }
  }

  function streamingVictim(entries) {
    let victim = null;
    for (const entry of entries) {
      if (!entry.streaming) continue;
      const pins = streamingPins(entry);
      for (const frame of entry.frames) {
        if (!frame?.ready || frame.decoding || pins.has(frame.index)) continue;
        if (!victim || frame.used < victim.frame.used) victim = { entry, frame };
      }
    }
    return victim;
  }

  function reserveStreamingFrame(entry) {
    const usedBytes = () => streamingDecodedBytes + [...cache.values()]
      .reduce((sum, item) => sum + (item.streaming ? 0 : item.decodedBytes), 0);
    while (usedBytes() + entry.frameBytes > DECODED_MEMORY_LIMIT) {
      const inactive = [...cache.values()].find((item) => item !== entry && active?.key !== item.key);
      if (inactive) { release(inactive); continue; }
      const victim = streamingVictim(cache.values());
      if (!victim) return false;
      discardStreamingFrame(victim.entry, victim.frame);
    }
    entry.decodedBytes += entry.frameBytes;
    streamingDecodedBytes += entry.frameBytes;
    return true;
  }

  function trimStreamingFrames(entry) {
    const readyCount = () => [...cache.values()].reduce((sum, item) => sum
      + (item.streaming ? item.frames.filter((frame) => frame?.ready).length : 0), 0);
    while (readyCount() > entry.readyLimit) {
      const victim = streamingVictim(cache.values());
      if (!victim) return;
      discardStreamingFrame(victim.entry, victim.frame);
    }
  }

  function retainStreamingBlob(entry, key, blob) {
    if (blob.size > STREAM_BLOB_MEMORY_LIMIT) return;
    entry.blobs.set(key, { blob, used: ++cacheClock });
    let total = 0;
    const blobs = [];
    for (const owner of cache.values()) {
      if (!owner.streaming) continue;
      for (const [blobKey, record] of owner.blobs) {
        total += record.blob.size;
        blobs.push({ owner, blobKey, record });
      }
    }
    blobs.sort((a, b) => a.record.used - b.record.used);
    while (total > STREAM_BLOB_MEMORY_LIMIT && blobs.length) {
      const oldest = blobs.shift();
      oldest.owner.blobs.delete(oldest.blobKey);
      total -= oldest.record.blob.size;
    }
  }

  async function loadStreamingFrames(state) {
    let entry = cache.get(state.key);
    if (entry && !entry.controller.signal.aborted && !entry.cancelled) {
      touchCache(entry);
      entry.wake();
      draw(state);
      return entry.promise;
    }
    if (entry) await entry.promise;
    if (active !== state || !allowed(state)) return null;
    for (const other of [...loadingEntries]) {
      other.cancelled = true;
      other.controller.abort();
      await other.promise;
    }
    if (active !== state || !allowed(state)) return null;
    while (cache.size >= CACHE_LIMIT) release(cache.values().next().value);

    const frameBytes = state.config.width * state.config.height * 4;
    entry = { key: state.key, streaming: true, frameBytes, decodedBytes: 0,
      readyLimit: Math.min(STREAM_READY_LIMIT, state.config.frames.length,
        Math.floor(DECODED_MEMORY_LIMIT / frameBytes) - LOAD_CONCURRENCY),
      status: "ready", controller: new AbortController(), frames: Array(state.config.frames.length),
      promise: Promise.resolve(null), cancelled: false, running: false,
      pending: new Set(), blobs: new Map(), blobJobs: new Map(), failedChunks: new Set(), wake: null };
    cache.set(state.key, entry);
    const { signal } = entry.controller;
    const chunkByFrame = new Map();
    (state.config.chunks || []).forEach((chunk, chunkIndex) => {
      chunk.frames.forEach((frame) => chunkByFrame.set(frame.index, { ...frame, chunk, chunkIndex }));
    });
    const alive = () => !signal.aborted && !entry.cancelled && cache.get(state.key) === entry
      && active === state && allowed(state);
    const aborted = () => new DOMException("Preview cancelled", "AbortError");

    function wantedFrames() {
      const last = state.config.frames.length - 1;
      const current = Math.round(state.progress * last);
      const center = state.waitingIndex ?? current;
      const wanted = new Set();
      const add = (index) => {
        if (Number.isInteger(index) && index >= 0 && index <= last && wanted.size < entry.readyLimit) wanted.add(index);
      };
      add(center); add(current); add(Math.round(state.target * last)); add(state.index);
      const direction = state.target < state.progress ? -1 : 1;
      for (let distance = 1; wanted.size < entry.readyLimit && distance <= last; distance++) {
        add(center + direction * distance); add(center - direction * distance);
      }
      return [...wanted];
    }

    async function fetchBlob(url) {
      const response = await fetch(url, { signal, cache: "force-cache" });
      if (!response.ok) throw new Error(`Preview asset HTTP ${response.status}`);
      const blob = await response.blob();
      if (!alive()) throw aborted();
      return blob;
    }

    async function cachedBlob(key, url, bytes) {
      const retained = entry.blobs.get(key);
      if (retained) { retained.used = ++cacheClock; return retained.blob; }
      if (entry.blobJobs.has(key)) return entry.blobJobs.get(key);
      const job = fetchBlob(url).then((blob) => {
        if (bytes !== undefined && blob.size !== bytes) throw new Error("Incomplete preview chunk");
        retainStreamingBlob(entry, key, blob);
        return blob;
      }).finally(() => entry.blobJobs.delete(key));
      entry.blobJobs.set(key, job);
      return job;
    }

    async function frameBlob(index, individual = false) {
      const record = chunkByFrame.get(index);
      if (record && !individual && !entry.failedChunks.has(record.chunkIndex)) {
        try {
          const blob = await cachedBlob(`chunk:${record.chunkIndex}`, record.chunk.url, record.chunk.bytes);
          return { blob: blob.slice(record.offset, record.offset + record.length, "image/webp"), chunkIndex: record.chunkIndex };
        } catch (error) {
          if (!alive()) throw error;
          entry.failedChunks.add(record.chunkIndex);
        }
      }
      return { blob: await cachedBlob(`frame:${index}`, state.config.frames[index]), chunkIndex: null };
    }

    async function decodeFrame(index, blob) {
      if (!alive()) throw aborted();
      if (!reserveStreamingFrame(entry)) return false;
      const image = new Image();
      const frame = { index, image, url: null, ready: false, decoding: true, reserved: true,
        discarded: false, revoked: false, used: ++cacheClock };
      entry.frames[index] = frame;
      try {
        frame.url = URL.createObjectURL(blob);
        image.className = "card-explode-frame";
        image.alt = "";
        image.width = state.config.width; image.height = state.config.height;
        image.draggable = false; image.decoding = "async";
        image.src = frame.url;
        await image.decode();
        if (image.naturalWidth !== state.config.width || image.naturalHeight !== state.config.height) throw new Error("Invalid preview dimensions");
        if (!alive() || frame.discarded) throw aborted();
        frame.decoding = false;
        frame.ready = true;
        trimStreamingFrames(entry);
        draw(state);
        if (state.progress !== state.target && !animationFrame
          && (state.waitingIndex === null || entry.frames[state.waitingIndex]?.ready)) {
          animationFrame = requestAnimationFrame(animate);
        }
        return true;
      } catch (error) {
        frame.decoding = false;
        discardStreamingFrame(entry, frame);
        throw error;
      }
    }

    async function worker() {
      try {
        while (alive()) {
          // Select one frame per turn, including after each native decode. A
          // fetched chunk never obliges us to decode all of its other frames.
          const index = wantedFrames().find((value) => !entry.frames[value]?.ready && !entry.pending.has(value));
          if (index === undefined) return;
          entry.pending.add(index);
          try {
            const source = await frameBlob(index);
            if (!alive()) throw aborted();
            if (!wantedFrames().includes(index)) continue;
            try {
              if (!await decodeFrame(index, source.blob)) return;
            } catch (error) {
              if (!alive() || source.chunkIndex === null) throw error;
              entry.failedChunks.add(source.chunkIndex);
              entry.blobs.delete(`chunk:${source.chunkIndex}`);
              const fallback = await frameBlob(index, true);
              if (!wantedFrames().includes(index)) continue;
              if (!await decodeFrame(index, fallback.blob)) return;
            }
          } finally { entry.pending.delete(index); }
        }
      } catch (error) {
        entry.controller.abort();
        throw error;
      }
    }

    entry.wake = () => {
      if (!alive() || entry.running || !wantedFrames().some((index) => !entry.frames[index]?.ready)) return;
      entry.running = true;
      entry.status = "loading";
      const current = Math.round(state.progress * (state.config.frames.length - 1));
      if (!entry.frames[current]?.ready) {
        state.card.classList.add("is-explode-loading");
        state.range.setAttribute("aria-busy", "true");
      }
      loadingEntries.add(entry);
      entry.promise = Promise.allSettled(Array.from({ length: LOAD_CONCURRENCY }, worker)).then((results) => {
        const failure = !entry.cancelled && results.find((result) => result.status === "rejected" && result.reason?.name !== "AbortError");
        if (!alive() || failure) {
          release(entry, false);
          if (failure) {
            resetState(state, true);
            state.failed = true;
            state.card.classList.remove("has-explode");
            state.ui.hidden = true;
          }
          return null;
        }
        entry.status = "ready";
        return entry;
      }).finally(() => {
        loadingEntries.delete(entry);
        entry.running = false;
        if (alive()) draw(state);
      });
    };
    entry.wake();
    return entry.promise;
  }

  async function loadFrames(state) {
    if (state.config.streaming) return loadStreamingFrames(state);
    let entry = cache.get(state.key);
    if (entry?.status === "ready") {
      touchCache(entry);
      draw(state);
      return entry;
    }
    if (entry && !entry.controller.signal.aborted) return entry.promise;
    if (entry) {
      await entry.promise;
      if (active !== state || !allowed(state)) return null;
    }
    if (active !== state || !allowed(state)) return null;

    // Only the active project can download. Ready projects remain in a two-item LRU.
    // Keep in-flight jobs separate from the cache: pagehide can release cached
    // images before aborts settle, including during a BFCache restoration.
    for (const other of [...loadingEntries]) {
      other.cancelled = true;
      other.controller.abort();
      await other.promise;
    }
    if (active !== state || !allowed(state)) return null;
    const decodedBytes = state.config.width * state.config.height * 4 * state.config.frames.length;
    const retainedBytes = () => [...cache.values()].reduce((sum, item) => sum + item.decodedBytes, 0);
    while (cache.size && (cache.size >= CACHE_LIMIT || retainedBytes() + decodedBytes > DECODED_MEMORY_LIMIT)) {
      release(cache.values().next().value);
    }
    entry = { key: state.key, decodedBytes, status: "loading", controller: new AbortController(),
      frames: Array(state.config.frames.length), promise: null, cancelled: false };
    cache.set(state.key, entry);
    state.card.classList.add("is-explode-loading");
    state.range.setAttribute("aria-busy", "true");
    const { signal } = entry.controller;
    // Each task owns disjoint frame indexes. Failed chunks fall back to their
    // original WebPs; neither transport changes the image bytes or dimensions.
    const tasks = state.config.chunks
      ? state.config.chunks.map((chunk) => ({ ...chunk, chunk: true }))
      : state.config.frames.map((url, index) => ({ url, frames: [{ index }] }));

    function nearest(items, score) {
      let best = 0;
      for (let i = 1; i < items.length; i++) if (score(items[i]) < score(items[best])) best = i;
      return items.splice(best, 1)[0];
    }

    function distance(frame) {
      const index = state.waitingIndex ?? Math.round(state.progress * (state.config.frames.length - 1));
      return Math.abs(frame.index - index);
    }

    async function fetchBlob(url) {
      const response = await fetch(url, { signal, cache: "force-cache" });
      if (!response.ok) throw new Error(`Preview asset HTTP ${response.status}`);
      const blob = await response.blob();
      if (signal.aborted) throw new DOMException("Preview cancelled", "AbortError");
      return blob;
    }

    async function decodeFrame(index, blob) {
      const url = URL.createObjectURL(blob);
      const image = new Image();
      image.className = "card-explode-frame";
      image.alt = "";
      image.width = state.config.width;
      image.height = state.config.height;
      image.draggable = false;
      image.decoding = "async";
      const frame = { image, url, ready: false };
      entry.frames[index] = frame;
      image.src = url;
      try {
        await image.decode();
        if (image.naturalWidth !== state.config.width || image.naturalHeight !== state.config.height) throw new Error("Invalid preview dimensions");
        if (signal.aborted) throw new DOMException("Preview cancelled", "AbortError");
        frame.ready = true;
        if (active === state && allowed(state)) {
          draw(state);
          if (state.progress !== state.target && !animationFrame
            && (state.waitingIndex === null || entry.frames[state.waitingIndex]?.ready)) {
            animationFrame = requestAnimationFrame(animate);
          }
        }
      } catch (error) {
        image.removeAttribute("src");
        URL.revokeObjectURL(url);
        if (entry.frames[index] === frame) entry.frames[index] = undefined;
        throw error;
      }
    }

    async function worker() {
      try {
        while (!signal.aborted && tasks.length) {
          // Re-evaluate after every completed task: slider seeks and reversals
          // take priority over filling the rest of the sequence in order.
          const task = nearest(tasks, (item) => Math.min(...item.frames.map(distance)));
          if (!task.chunk) {
            await decodeFrame(task.frames[0].index, await fetchBlob(task.url));
            continue;
          }
          try {
            const blob = await fetchBlob(task.url);
            if (blob.size !== task.bytes) throw new Error("Incomplete preview chunk");
            const remaining = [...task.frames];
            while (remaining.length) {
              const frame = nearest(remaining, distance);
              await decodeFrame(frame.index, blob.slice(frame.offset, frame.offset + frame.length, "image/webp"));
            }
          } catch (error) {
            if (signal.aborted) throw error;
            // A stale CDN response or unsupported chunk transport must not
            // disable a preview whose original individual frames still work.
            tasks.push(...task.frames.filter(({ index }) => !entry.frames[index]?.ready)
              .map(({ index }) => ({ url: state.config.frames[index], frames: [{ index }] })));
          }
        }
      } catch (error) {
        entry.controller.abort();
        throw error;
      }
    }

    loadingEntries.add(entry);
    entry.promise = Promise.allSettled(Array.from({ length: Math.min(LOAD_CONCURRENCY, tasks.length) }, worker))
      .then((results) => {
        const failure = !entry.cancelled && results.find((result) => result.status === "rejected" && result.reason?.name !== "AbortError");
        if (signal.aborted || failure || active !== state || !allowed(state)) {
          release(entry, false);
          if (failure) {
            resetState(state, true);
            state.failed = true;
            state.card.classList.remove("has-explode");
            state.ui.hidden = true;
          }
          return null;
        }
        entry.status = "ready";
        state.card.classList.remove("is-explode-loading");
        state.card.classList.add("is-explode-ready");
        state.range.removeAttribute("aria-busy");
        draw(state);
        return entry;
      }).finally(() => loadingEntries.delete(entry));
    return entry.promise;
  }

  function requestFrames(state) {
    const entry = cache.get(state.key);
    if (entry?.streaming && !entry.cancelled && !entry.controller.signal.aborted) entry.wake();
    if (state.loadJob) return;
    // One job per card also covers the interval spent awaiting another card's
    // cancellation. Focus + input during that interval must not start two loads.
    state.loadJob = loadFrames(state).catch(() => {
      const entry = cache.get(state.key);
      if (entry) release(entry);
      state.failed = true;
      state.card.classList.remove("has-explode");
      state.ui.hidden = true;
    }).finally(() => {
      state.loadJob = null;
      // A pointer can leave and re-enter before its aborted request has settled.
      if (active === state && allowed(state) && !cache.has(state.key)) requestFrames(state);
    });
  }

  function activate(state, owner) {
    // Native keyboard focus can scroll a card into view before its observer runs.
    const rect = state.card.getBoundingClientRect();
    state.visible = rect.bottom > 0 && rect.top < innerHeight;
    if (!allowed(state)) return;
    if (active !== state) {
      if (active) resetState(active);
      active = state;
    }
    // The slider takes over from a pass at the pose it has reached.
    if (owner === "control" && state.playing) {
      state.playing = false;
      state.target = state.progress;
      stopAnimation();
      reflectProgress(state);
    }
    state.owner = owner;
    state.poster.style.removeProperty("transition");
    state.stage.style.removeProperty("transition");
    state.card.classList.add("is-explode-active");
    requestFrames(state);
  }

  // ---- homepage: rest, press-and-hold, focus (hover-20261203) ----
  // A completed rest (or hold, or keyboard focus): the slider shows (is-explode-armed, exploded.css) and,
  // unless motion is reduced, data is saved or the keyboard is seeking with the slider, a pass starts. (A slider
  // that merely kept focus after a click or a drag does not hold a rest back; a hold always plays.)
  function engage(state, owner) {
    if (!allowed(state)) return;
    state.armed = true;
    state.card.classList.add("is-explode-armed");
    if (!autoplay()) return;
    if (owner !== "press" && state.rangeKeys && document.activeElement === state.range) return;
    if (active === state && state.playing) return;
    activate(state, owner);
    if (active !== state) return;
    state.playing = true;
    state.target = 1;
    state.waitingIndex = null;
    state.plays = (state.plays || 0) + 1;
    if (!animationFrame) animationFrame = requestAnimationFrame(animate);
  }

  function disarm(state) {
    if (state.dwellTimer) clearTimeout(state.dwellTimer);
    state.dwellTimer = 0;
    state.dwellHow = "";
    state.dwellAnchor = null;
    state.armed = false;
    state.card.classList.remove("is-explode-armed");
  }

  // how: "hover" (a mouse at rest near anchor {x, y}) or "focus" (keyboard focus on the card's link).
  function startDwell(state, how, anchor = null) {
    if (state.dwellTimer) clearTimeout(state.dwellTimer);
    const top = state.card.getBoundingClientRect().top;
    state.dwellHow = how;
    state.dwellAnchor = anchor;
    const fire = () => {
      // A mouse rest also waits out the scroll rest: a small move between wheel notches is not a rest.
      if (how === "hover") {
        const quiet = performance.now() - lastScrollTime;
        if (quiet < SCROLL_REST_MS) { state.dwellTimer = setTimeout(fire, SCROLL_REST_MS - quiet); return; }
      }
      state.dwellTimer = 0;
      state.dwellHow = "";
      if (how === "hover") {
        // A card that moved since (a layout change, a filter) did not have the pointer at rest on it.
        if (!state.pointerInside || Math.abs(state.card.getBoundingClientRect().top - top) > 1) return;
      } else if (document.activeElement !== state.link) return;
      engage(state, how);
    };
    state.dwellTimer = setTimeout(fire, DWELL_MS);
  }

  function cancelDwell(state) {
    if (state.dwellTimer) clearTimeout(state.dwellTimer);
    state.dwellTimer = 0;
    state.dwellHow = "";
    state.dwellAnchor = null;
  }

  const within = (element, point) => {
    const r = element.getBoundingClientRect();
    return point.x >= r.left && point.x <= r.right && point.y >= r.top && point.y <= r.bottom;
  };

  // The card's line drawing (card-drawing-20261027.js) is still on its cover.
  const inking = (state) => Boolean(state.media.querySelector(".card-draw-veil, img.card-draw-lines"));
  function waitForInk(state) {
    if (typeof MutationObserver !== "function") { animationFrame = requestAnimationFrame(animate); return; }
    if (state.inkObserver) return;
    state.inkObserver = new MutationObserver(() => {
      if (inking(state)) return;
      state.inkObserver.disconnect();
      state.inkObserver = null;
      if (active === state && state.playing && !animationFrame) animationFrame = requestAnimationFrame(animate);
    });
    state.inkObserver.observe(state.media, { childList: true });
  }

  // A still cursor the page has scrolled under: once the page has rested SCROLL_REST_MS, the card under it
  // plays. (Leaving still cuts back to the cover.)
  function restAfterScroll() {
    restTimer = 0;
    if (!pointerClient) return;
    // Keyboard focus keeps the play: a Tab's own scroll-into-view does not hand it to the card under a parked cursor.
    if (active && (active.owner === "focus" || (active.owner === "control" && active.rangeKeys))) return;
    for (const other of states.values()) if (other.dwellHow === "focus") return;
    const state = hostState(document.elementFromPoint(pointerClient.x, pointerClient.y));
    if (!state || state.external || state.armed || state.dwellTimer || press) return;
    state.pointerInside = true;
    engage(state, "hover");
  }

  // ---- touch press-and-hold on a card's picture ----
  function warmPress() {
    if (press && !press.fired) activate(press.state, "press");
  }
  function firePress() {
    if (!press) return;
    press.fired = true;
    if (allowed(press.state)) engage(press.state, "press");
  }
  function endPress(event, how) {
    const p = press;
    if (!p) return;
    press = null;
    clearTimeout(p.warm);
    clearTimeout(p.timer);
    const { state } = p;
    const card = state.card;
    if (p.fired && how === "up") clickGuard = { card, until: (event ? event.timeStamp : 0) + CLICK_GUARD_MS };
    // After a hold the class stays a moment, through the release's own click.
    if (p.fired) setTimeout(() => { if (press?.state !== state) card.classList.remove("is-explode-pressing"); }, 300);
    else card.classList.remove("is-explode-pressing");
    if (active === state && state.owner === "press") resetState(state);
    else if (state.armed && !state.pointerInside) disarm(state);
  }

  const hostState = (target) => {
    const host = target instanceof Element ? target.closest(hostSelector) : null;
    return host ? statesByHost.get(host) : undefined;
  };

  // A .card-open pseudo-element may stretch across the card. It is intentionally
  // allowed here; actual sliders, downloads and other independent controls are not.
  function isIndependentControl(target) {
    return Boolean(target.closest("[data-explode-control], a:not(.card-open), input, select, textarea, button:not(.card-open)"));
  }

  const visibilityObserver = new IntersectionObserver((entries) => {
    entries.forEach(({ target, isIntersecting }) => {
      const state = statesByHost.get(target);
      if (!state) return;
      state.visible = isIntersecting;
      if (!isIntersecting) resetState(state);
      else if (state.external) state.card.dispatchEvent(new CustomEvent('case-motion-ready'));
      else if (document.activeElement === state.range) {
        activate(state, "control");
        setProgress(state, Number(state.range.value) / 100);
      }
    });
  }, { threshold: 0 });

  function assetURL(value, extension) {
    if (typeof value !== "string") throw new Error("Invalid preview URL");
    const url = new URL(value, value.startsWith("assets/") ? document.baseURI : manifestURL);
    if (url.origin !== location.origin || !url.pathname.endsWith(extension)) throw new Error("Invalid preview asset");
    return url.href;
  }

  function normalizeChunks(chunks, frameCount) {
    if (!Array.isArray(chunks) || !chunks.length || chunks.length > frameCount) return null;
    const indexes = new Set();
    try {
      const normalized = chunks.map((chunk) => {
        if (!Number.isSafeInteger(chunk.bytes) || chunk.bytes <= 0 || chunk.bytes > 16 * 1024 * 1024
          || !Array.isArray(chunk.frames) || !chunk.frames.length || chunk.frames.length > 32) throw new Error("Invalid preview chunk");
        let end = 0;
        const frames = chunk.frames.map(({ index, offset, length }) => {
          if (!Number.isSafeInteger(index) || index < 0 || index >= frameCount || indexes.has(index)
            || offset !== end || !Number.isSafeInteger(length) || length <= 0) throw new Error("Invalid preview chunk frame");
          indexes.add(index);
          end += length;
          return { index, offset, length };
        });
        if (end !== chunk.bytes) throw new Error("Invalid preview chunk length");
        return { url: assetURL(chunk.url, ".bin"), bytes: chunk.bytes, frames };
      });
      return indexes.size === frameCount ? normalized : null;
    } catch { return null; }
  }

  function normalizeConfig(config) {
    if (!config || config.enabled === false || !Array.isArray(config.frames) || config.frames.length < 2 || config.frames.length > 181
      || !Number.isFinite(config.width) || !Number.isFinite(config.height)
      || config.width <= 0 || config.height <= 0 || config.width > 1920 || config.height > 1280
      || !Number.isSafeInteger(config.width) || !Number.isSafeInteger(config.height)
      || (config.streaming !== true && config.width * config.height * 4 * config.frames.length > DECODED_MEMORY_LIMIT)) return null;
    const mode = Object.hasOwn(MODES, config.mode) ? config.mode : "assembly";
    return { mode, width: config.width, height: config.height, streaming: config.streaming === true,
      fps: Number.isFinite(config.fps) && config.fps >= 10 && config.fps <= 240 ? config.fps : 0,
      frames: config.frames.map((url) => assetURL(url, ".webp")), chunks: normalizeChunks(config.chunks, config.frames.length) };
  }

  function setupCard(card, config) {
    const media = card.querySelector(".card-media");
    const poster = media?.querySelector("img");
    if (!media || !poster) return;
    // A featured preview and its directory entry share source URLs, but own
    // separate controls and image nodes within the same bounded lazy loader.
    const key = `${card.dataset.project}:${states.size}`;
    const title = card.dataset.previewTitle || card.querySelector("h3")?.textContent.trim() || card.dataset.project;
    const { label, description } = MODES[config.mode];
    const stage = document.createElement("div");
    stage.className = "card-explode-stage";
    stage.setAttribute("aria-hidden", "true");
    const ui = document.createElement("div");
    ui.className = "card-explode-ui";
    const badge = document.createElement("span");
    badge.className = "card-explode-label";
    badge.textContent = label;
    badge.setAttribute("aria-hidden", "true");
    const controls = document.createElement("div");
    controls.className = "card-explode-controls";
    controls.dataset.explodeControl = "";
    const range = document.createElement("input");
    range.type = "range";
    range.min = "0";
    range.max = "100";
    range.step = "0.1";
    range.value = "0";
    range.setAttribute("aria-label", `${title}: ${label.toLowerCase()} progress`);
    if (card.dataset.previewInstructions) range.setAttribute("aria-describedby", card.dataset.previewInstructions);
    if (description) range.setAttribute("aria-description", description);
    controls.append(range);
    ui.append(badge, controls);
    media.append(stage, ui);
    poster.classList.add("card-explode-poster");
    card.classList.add("has-explode");
    card.dataset.explodeMode = config.mode;
    const rect = card.getBoundingClientRect();
    const state = { key, config, card, media, poster, stage, ui, range, badge, link: card.querySelector(".card-open"),
      target: 0, progress: 0, index: -1, external: card.dataset.scrollDriven === 'true',
      visible: rect.bottom > 0 && rect.top < innerHeight, owner: null, pointerInside: false, dragging: false,
      playing: false, plays: 0, armed: false, dwellTimer: 0, dwellHow: "", dwellAnchor: null, inkObserver: null, rangeKeys: false,
      failed: false, loadJob: null, waitingIndex: null, vsyncCarry: 0 };
    states.set(key, state);
    statesByHost.set(card, state);
    reflectProgress(state);
    visibilityObserver.observe(card);

    // Detail pages use native document scrolling and the shared annotated guide.
    // The homepage cards play on a rest or a press-and-hold (below).
    if (state.external) {
      ui.hidden = true;
      card.dataset.motionEngine = 'frames';
      card.dataset.motionFrames = String(config.frames.length);
      card.dataset.motionReady = 'true';
      card.addEventListener('case-motion-request', (event) => {
        const value = Number(event.detail?.progress);
        if (!Number.isFinite(value)) return;
        activate(state, 'scroll');
        if (active === state) setProgress(state, value);
      });
      card.dispatchEvent(new CustomEvent('case-motion-ready'));
      return;
    }

    // The homepage: a rest, a press-and-hold or keyboard focus plays; frames load only then (not on enter).
    card.addEventListener("pointerenter", (event) => {
      if (event.pointerType !== "touch") state.pointerInside = true;
    });
    card.addEventListener("pointerleave", (event) => {
      // Touch release ends implicit pointer capture and emits pointerleave. That
      // must not erase the slider's value or abort the preview it just requested.
      if (event.pointerType === "touch") return;
      state.pointerInside = false;
      disarm(state);
      if (!state.dragging) resetState(state);
    });
    card.addEventListener("pointercancel", () => {
      state.pointerInside = false;
      resetState(state);
    });
    // hold-20261203: a finger that drifts once its hold plays must not become a pan. Chrome cancels the pointer
    // (pointercancel) when it starts a pan past its touch slop, which ended the pass. Only a cancelled touchmove
    // stops that pan mid-gesture (touch-action is read at touchstart). The listener is non-passive and already
    // there when the touch begins (one per card, registered here), the route expected to work on iOS Safari too
    // (expected, not run: only Chrome's phone emulation was tested).
    // It cancels nothing before the hold plays, so a swipe that starts on a card still scrolls the page.
    card.addEventListener("touchmove", (event) => {
      if (press && press.fired && press.state === state && event.cancelable && event.touches.length === 1) event.preventDefault();
    }, { passive: false });
    state.link?.addEventListener("focus", () => {
      let keyboard = true;
      try { keyboard = state.link.matches(":focus-visible"); } catch { /* no :focus-visible: treat focus as keyboard focus */ }
      if (keyboard) startDwell(state, "focus");
    });
    state.link?.addEventListener("blur", () => {
      if (state.dwellHow === "focus") cancelDwell(state);
      if (state.owner === "focus" && !state.pointerInside) resetState(state);
    });
    controls.addEventListener("click", (event) => event.stopPropagation());
    controls.addEventListener("keydown", (event) => event.stopPropagation());
    // rangeKeys: the slider has focus from the keyboard (or is being used with it); a rest then does not play.
    range.addEventListener("focus", () => {
      let keyboard = true;
      try { keyboard = range.matches(":focus-visible"); } catch { /* no :focus-visible: treat focus as keyboard focus */ }
      state.rangeKeys = keyboard;
      activate(state, "control");
    });
    range.addEventListener("keydown", () => { state.rangeKeys = true; });
    // Using the slider is taking manual control: no rest plays the card until the pointer has left it.
    const manual = () => {
      cancelDwell(state);
      state.armed = true;
      state.card.classList.add("is-explode-armed");
    };
    range.addEventListener("input", () => {
      manual();
      activate(state, "control");
      setProgress(state, Number(range.value) / 100);
    });
    range.addEventListener("pointerdown", () => {
      state.rangeKeys = false;
      manual();
      activate(state, "control");
      state.dragging = true;
    });
    range.addEventListener("blur", () => {
      state.rangeKeys = false;
      if (!state.pointerInside) resetState(state);
    });
  }

  // A touch on a card's picture (not its slider) starts a press. The card's link covers the card
  // (.card-open::before), so the press targets the link; the picture is found by its box.
  addEventListener("pointerdown", (event) => {
    clickGuard = null;   // a new gesture: a tap right after a hold opens the project
    if (event.pointerType !== "touch") return;
    if (press) { endPress(event, "multi"); return; }   // a second finger: a pinch, not a hold
    const state = hostState(event.target);
    if (!state || state.external || !event.isPrimary || !autoplay() || !allowed(state)
      || isIndependentControl(event.target) || !within(state.media, { x: event.clientX, y: event.clientY })) return;
    press = { id: event.pointerId, state, x: event.clientX, y: event.clientY, fired: false,
      warm: setTimeout(warmPress, PRESS_WARM_MS), timer: setTimeout(firePress, PRESS_MS) };
    state.card.classList.add("is-explode-pressing");
  }, { capture: true, passive: true });
  addEventListener("pointerup", (event) => {
    if (press && event.pointerId === press.id) endPress(event, "up");
    if (!active?.dragging) return;
    const state = active;
    state.dragging = false;
    if (event.pointerType !== "touch" && !state.pointerInside) resetState(state);
  }, { capture: true, passive: true });
  addEventListener("pointercancel", (event) => {
    if (press && event.pointerId === press.id) endPress(event, "cancel");
  }, { capture: true, passive: true });
  // While a finger is down on a card's picture: no context menu, drag or selection (the callout is CSS).
  for (const type of ["contextmenu", "dragstart", "selectstart"]) {
    addEventListener(type, (event) => {
      if (press && event.target instanceof Node && press.state.card.contains(event.target)) event.preventDefault();
    }, { capture: true });
  }
  // The click a released hold produces: swallowed, so the hold does not open the project.
  addEventListener("click", (event) => {
    const guard = clickGuard;
    if (!guard) return;
    clickGuard = null;
    if (event.timeStamp <= guard.until && event.target instanceof Node && guard.card.contains(event.target)) {
      event.preventDefault();
      event.stopImmediatePropagation();
    }
  }, { capture: true });
  // Mouse and pen: a real move onto a card starts (or, past REST_RADIUS, restarts) its rest. A card that
  // scrolls under a still cursor only receives boundary events, or a synthetic move at an unchanged screen
  // position; it is left to the post-scroll rest.
  addEventListener("pointermove", (event) => {
    if (event.pointerType === "touch") {
      if (press && event.pointerId === press.id && !press.fired
        && Math.hypot(event.clientX - press.x, event.clientY - press.y) > PRESS_SLOP) endPress(event, "move");
      return;
    }
    const known = pointerScreen !== null;
    const moved = Boolean(event.movementX || event.movementY)
      || (known && (event.screenX !== pointerScreen.x || event.screenY !== pointerScreen.y));
    pointerScreen = { x: event.screenX, y: event.screenY };
    pointerClient = { x: event.clientX, y: event.clientY };
    const state = hostState(event.target);
    if (!state || state.external || state.armed) return;
    state.pointerInside = true;
    // The first move after load can report no movement; it counts unless a scroll has just happened.
    if (!moved && (known || event.timeStamp - lastScrollTime < SCROLL_REST_MS)) return;
    const anchor = state.dwellHow === "hover" ? state.dwellAnchor : null;
    if (anchor && Math.hypot(event.clientX - anchor.x, event.clientY - anchor.y) <= REST_RADIUS) return;
    startDwell(state, "hover", { x: event.clientX, y: event.clientY });
  }, { capture: true, passive: true });
  addEventListener("pointerout", (event) => {
    if (event.pointerType !== "touch" && !event.relatedTarget) pointerClient = null;   // left the window
  }, { passive: true });
  addEventListener("scroll", (event) => {
    lastScrollTime = event.timeStamp;
    // The page is moving: a rest in progress starts over (a keyboard focus's own scroll-into-view does not).
    states.forEach((state) => { if (state.dwellHow === "hover") cancelDwell(state); });
    // The cursor stays put while the page moves: a card that has left from under it goes back to its cover.
    if (active && active.owner === "hover" && pointerClient && !within(active.card, pointerClient)) resetState(active);
    clearTimeout(restTimer);
    restTimer = pointerClient ? setTimeout(restAfterScroll, SCROLL_REST_MS) : 0;
  }, { passive: true });
  addEventListener("blur", () => {
    endPress(null, "blur");
    // An ordinary focus change must not rewind a scroll-guided case study.
    states.forEach(state => { if (!state.external) resetState(state); });
  });
  // Leaving for another page: the outgoing view-transition snapshot is taken after pageswap, and a homepage card
  // can be where the card-to-stage morph starts (page-transitions-20261027.js). A click or Enter in the middle
  // of a pass must not morph a pose into the next page's cover, so every homepage card is back on its cover.
  addEventListener("pageswap", () => {
    endPress(null, "pageswap");
    states.forEach((state) => { if (!state.external) resetState(state, true); });
  });
  // A page that is left or hidden no longer knows where the mouse is (after a back/forward-cache return, a
  // keyboard scroll must not play the card under where the cursor was before).
  const forgetPointer = () => {
    pointerClient = null;
    if (restTimer) clearTimeout(restTimer);
    restTimer = 0;
  };
  addEventListener("pagehide", () => {
    endPress(null, "pagehide");
    forgetPointer();
    resetAll();
    for (const entry of [...cache.values()]) release(entry);
  });
  document.addEventListener("visibilitychange", () => { if (document.hidden) { endPress(null, "hidden"); forgetPointer(); resetAll(); } });
  finePointer.addEventListener("change", resetAll);
  reducedMotion.addEventListener("change", resetAll);

  window.cardExplosions = {
    // QA: one card's preview state.
    inspect(card) {
      const state = statesByHost.get(card);
      if (!state) return null;
      return { active: active === state, owner: state.owner, playing: state.playing, plays: state.plays,
        progress: state.progress, index: state.index, armed: state.armed, pressing: press?.state === state,
        frames: state.config.frames.length, loaded: cache.get(state.key)?.status || "" };
    },
    reset(card, immediate = false) { resetState(statesByHost.get(card), immediate); },
    resetAll(immediate = false) {
      states.forEach((state) => resetState(state, immediate));
    },
  };

  function setupAvailableHosts() {
    if (!previewProjects) return;
    document.querySelectorAll(hostSelector).forEach((card) => {
      if (card.dataset.motionLive === 'true') return;
      if (statesByHost.has(card)) return;
      try {
        const config = normalizeConfig(previewProjects[card.dataset.project]);
        if (config) setupCard(card, config);
      } catch { /* An invalid project keeps its original working cover. */ }
    });
  }

  // Case pages render after the responsive-cover catalog arrives. Either order
  // (host first or manifest first) joins this same lazy-loading engine.
  addEventListener("project-previews-ready", setupAvailableHosts);
  fetch(manifestURL, { cache: "no-cache" })
    .then((response) => { if (!response.ok) throw new Error("Preview manifest unavailable"); return response.json(); })
    .then((manifest) => {
      if (manifest.version !== 1 || !manifest.projects) return;
      previewProjects = manifest.projects;
      setupAvailableHosts();
    })
    .catch(() => { /* The original portfolio remains fully usable offline or on failure. */ });
})();
