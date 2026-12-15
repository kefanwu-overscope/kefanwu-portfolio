// Canvas resolution of the live detail stages that are not a model tour (project-case-3d.js, every
// project on project-3d.html and a classic story on case-study.html). 2026-12-14 (sharp-20261214):
// these stages were drawn at the inspector's caps, 1.25 device pixels per CSS pixel on phones (a DPR 3
// screen stretched the picture 2.4x) and exactly 1 on DPR 1 desktops (no antialiasing beyond the GPU's).
// Now phones draw at their screen's density up to 2 (1.5 where the browser reports 2 GB of memory or
// less), screens under 1.5 draw twice their density (a 2x2 supersample the browser averages down),
// all within about 6 MP of backing store and never below the old caps. The tours keep tourPixelRatio
// (project-model-tour-render-20261205.js) and the studio's framed view keeps the old caps.
// Pure: no DOM, so the room tests import it as is.

export const MEGAPIXEL_BUDGET = 6e6;
export const PHONE_CAP = 2;
export const LOW_MEMORY_CAP = 1.5;
// One step down, once: a stage whose frames keep arriving late returns to the old caps.
export const SLOW_FRAME_MS = 50;
export const SLOW_FRAME_SAMPLES = 30;

// The inspector's own caps (studio-inspector.js resize(), unchanged): 2, or 1.25 on tier low
// (a coarse pointer or a window under 820 px).
export function previousPixelRatio({ devicePixelRatio = 1, tier = 'high' } = {}) {
  return Math.min(Number(devicePixelRatio) || 1, tier === 'low' ? 1.25 : 2);
}

export function stagePixelRatio({ devicePixelRatio = 1, width = 0, height = 0, tier = 'high' } = {}, { lowMemory = false, slow = false } = {}) {
  const previous = previousPixelRatio({ devicePixelRatio, tier });
  if (slow) return previous;
  const density = Math.max(1, Number(devicePixelRatio) || 1);
  let wanted = density < 1.5 ? 2 * density : Math.min(density, PHONE_CAP);
  if (lowMemory) wanted = Math.min(wanted, LOW_MEMORY_CAP);
  const budget = width > 0 && height > 0 ? Math.sqrt(MEGAPIXEL_BUDGET / (width * height)) : wanted;
  return Math.max(previous, Math.min(wanted, budget));
}

// navigator.deviceMemory is rounded down to a power of two and only Chromium reports it.
export function lowMemoryDevice(nav = typeof navigator === 'object' ? navigator : null) {
  return typeof nav?.deviceMemory === 'number' && nav.deviceMemory <= 2;
}

// Called after each drawn WebGL frame: times how long the browser takes to offer the next animation
// frame. A fill-bound GPU holds the next frame back, so this rises with the canvas's pixels; a
// normal frame is under one refresh (about 17 ms at 60 Hz, 33 ms at 30 Hz). When the median of the
// last 30 samples is over 50 ms (fewer than 20 frames a second) it calls onSlow once and stops.
// Samples over 1 s (a hidden tab, a debugger) are dropped.
export function createSlowFrameWatch({ onSlow = () => {}, limitMs = SLOW_FRAME_MS, samples = SLOW_FRAME_SAMPLES,
  now = () => performance.now(), requestFrame = (callback) => requestAnimationFrame(callback) } = {}) {
  const recent = [];
  let tripped = false, waiting = false, taken = 0;
  const median = () => {
    if (!recent.length) return null;
    const sorted = [...recent].sort((a, b) => a - b), middle = sorted.length >> 1;
    return sorted.length % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2;
  };
  return {
    frame() {
      if (tripped || waiting) return;
      waiting = true;
      const start = now();
      requestFrame(() => {
        waiting = false;
        if (tripped) return;
        const elapsed = now() - start;
        if (elapsed > 1000) return;
        taken += 1;
        recent.push(elapsed);
        if (recent.length > samples) recent.shift();
        if (recent.length === samples && median() > limitMs) { tripped = true; onSlow(); }
      });
    },
    get tripped() { return tripped; },
    stats() { const m = median(); return { tripped, samples: taken, window: recent.length, medianMs: m === null ? null : Math.round(m * 10) / 10 }; },
  };
}
