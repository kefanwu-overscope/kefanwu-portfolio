import { renderPressureLegend } from './project-pressure-legend.js';
import { projectMotionLabels } from './project-motion-labels.js?v=tours-20261224';
import { projectMotionNotes } from './project-motion-notes.js?v=rotor-v3-20270107';
import { getStudioProject } from './studio-catalog.js?v=tours-20261224';
import { stagePixelRatio, lowMemoryDevice, createSlowFrameWatch } from './project-stage-density-20261214.js';

const clamp = (value) => Math.max(0, Math.min(1, Number(value) || 0));
const steeringParts = {
  fixed_frame: ['Bearing supports', 'The fixed supports locate the shafts while the steering column turns.'],
  wheel_and_upper_shaft: ['Wheel & upper shaft', 'The steering input turns the upper column, within the illustrated 90° limit.'],
  middle_shaft_and_yokes: ['Universal joints & middle shaft', 'The joints pass rotation through the angled steering column. Their phasing is part of the kinematic design.'],
  lower_shaft_and_yoke: ['Lower shaft', 'The lower column carries rotation into the rack-and-pinion input.'],
  rack_and_tie_rod_ends: ['Rack & tie-rod ends', 'Pinion rotation becomes linear rack travel. The confirmed NARRco rate is 4.0 in per revolution.'],
};

let mounted = false;

function mount() {
  if (mounted) return;
  const key = document.body.dataset.project;
  const project = getStudioProject(key);
  const host = document.querySelector('.case-animation-host[data-project]');
  const viewport = host?.querySelector('.card-media');
  if (!project || !viewport || host.dataset.project !== key || host.dataset.motionLive !== 'true') return;
  // A tour shown as text (Save-Data, no WebGL 2, a low-memory device) never loads the model.
  if (host.dataset.tourMode === 'static') return;
  mounted = true;
  window.removeEventListener('project-previews-ready', mount);

  const events = new AbortController();
  const scrollDriven = host.dataset.scrollDriven === 'true';
  // A self-running model tour (project-model-tour-20261205.js: steering, vineRobot) owns the pose,
  // the camera, the notes and the leaders; this file keeps loading, status and reveal.
  const tourMode = Boolean(host.dataset.tour);
  // (seven-tours-20261223) A project whose tour has a newer model than the pinned story and the room (assets/studio-motion/index.json): its own listing,
  // with the parts only its scenes need.
  const TOUR_MODELS = {
    vineRobot: 'assets/studio-motion/vine-robot-20261223/manifest.39bbfaf204eaa17b.json',
    aura: 'assets/studio-motion/aura-20261223/sets-manifest.6d119418da212eaa.json',
    education: 'assets/studio-motion/education-20270118/manifest.be55236462f6a567.json',
    telecaster: 'assets/studio-motion/telecaster-20270120/manifest.b77631b863c62651.json',
    lineFollower: 'assets/studio-motion/line-follower-20270118/manifest.545fdff8dc612203.json',
    pool: 'assets/studio-motion/pool-20270118/manifest.5b1802d361f8ca66.json',
    ftc: 'assets/studio-motion/ftc-20270118/manifest.2220b71e4cebb036.json',
    seat: 'assets/studio-motion/seat-mk7-20270118/manifest.df7c2bd215572ca9.json',
    jacket: 'assets/model-tour/jacket-whole-20270118/manifest.0dac81cd302b75b8.json',
  };
  const ownModel = tourMode ? TOUR_MODELS[key] : undefined;
  // The pinned story (?story=classic) keeps the model it was written for where the tour has a newer one (seven-tours-20261223).
  const STORY_MODELS = { ftc: 'assets/studio-motion/ftc/manifest.b301848c585dff0c.json', carbonSeat: 'assets/studio-motion/carbonSeat/manifest.0bf7f9454f6e0f98.json', javelin: 'assets/studio-motion/javelin/manifest.abd6d43cbbda460e.json', scanner: 'assets/studio-motion/scanner-color-20261024/manifest.a1cc555f640dade9.json', brakeSim: 'assets/studio-motion/brake-dr-20261005/manifest.e56b939e20fccf16.json', materialTest: 'assets/studio-motion/materialTest/manifest.c781882d09d49302.json' };
  const storyModel = !tourMode && STORY_MODELS[key];
  const tourSteps = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen'][Number(host.dataset.tourSteps)] || host.dataset.tourSteps;
  let freeExploration = !scrollDriven && !tourMode, guidedProgress = 0, director = null;
  // Every other stage draws at the screen's density (project-stage-density-20261214.js), stepping back
  // once to the inspector's caps if its frames keep arriving late. The studio's framed view (the room
  // stays alive behind it) keeps the caps.
  const inStudioFrame = window.parent !== window && /[?&]studioFrame=1(?:&|$)/.test(window.location?.search || '');
  const screenDensity = !tourMode && !inStudioFrame;
  let densitySlow = false, densityWatch = null;
  const listen = (node, type, listener, options = {}) => node.addEventListener(type, listener, { ...options, signal: events.signal });
  const poster = viewport.querySelector('img');
  const canvas = document.createElement('canvas');
  canvas.id = 'case-3d-canvas';
  canvas.tabIndex = 0;
  const canvasLabel = () => tourMode ? `${project.name}, in a guided tour of ${tourSteps} steps.` : freeExploration
    ? `${project.name}. Drag to rotate; scroll or pinch to zoom. Use the controls below to explore ${project.motionLabel.toLowerCase()}.`
    : `${project.name}. Scroll the page or choose an annotated stage to explore the motion.`;
  canvas.setAttribute('aria-label', canvasLabel());
  canvas.setAttribute('aria-describedby', tourMode ? 'tour-instructions' : 'preview-instructions');
  const annotation = document.createElement('div');
  annotation.id = 'case-3d-annotation';
  annotation.className = 'case-3d-annotation';
  annotation.hidden = true;
  annotation.setAttribute('role', 'status');
  const statusBox = document.createElement('div');
  statusBox.className = 'case-3d-status';
  statusBox.innerHTML = '<span id="case-3d-status" role="status" aria-live="polite">Loading interactive model…</span><button type="button" id="case-3d-retry" hidden>Retry model</button>';
  viewport.classList.add('case-3d-viewport');
  viewport.append(canvas, annotation, statusBox);

  const controls = document.createElement('div');
  controls.className = 'case-3d-controls';
  controls.setAttribute('aria-label', 'Model controls');
  controls.innerHTML = `
    <div class="case-3d-buttons">
      <button type="button" id="case-3d-play" aria-pressed="false" disabled>Play</button>
      <button type="button" id="case-3d-reverse" aria-pressed="false" disabled>Reverse</button>
      <button type="button" id="case-3d-reset" disabled>Reset</button>
      <label class="case-3d-view"><span class="sr-only">Standard model view</span><select id="case-3d-view" disabled><option value="source">Original view</option><option value="front">Front view</option><option value="side">Side view</option><option value="top">Top view</option><option value="iso">Isometric view</option></select></label>
    </div>
    <div class="case-3d-timeline">
      <div class="case-3d-timeline-labels"><label for="case-3d-progress"></label><output id="case-3d-value" for="case-3d-progress">0%</output></div>
      <input type="range" id="case-3d-progress" min="0" max="1000" step="1" value="0" aria-valuetext="0 percent" disabled>
      <p class="case-3d-hint" id="case-3d-hint" role="status">Preparing model…</p>
      <button type="button" id="case-3d-retry-motion" hidden>Retry animation</button>
    </div>`;
  const legend = document.createElement('div');
  legend.id = 'case-3d-legend';
  legend.className = 'case-3d-legend';
  legend.hidden = true;
  viewport.after(controls, legend);

  // A frame drawing (project-motion-arrival.js) owns a marked stage; the model
  // waits behind it, undrawn, and swaps in when it ends.
  listen(host, 'case-arrival-end', () => { inspector?.invalidate(); revealWhenDrawn(); });

  const find = (id) => host.querySelector(`#case-3d-${id}`);
  const play = find('play');
  const reverse = find('reverse');
  const reset = find('reset');
  const view = find('view');
  const range = find('progress');
  const value = find('value');
  const hint = find('hint');
  const statusText = find('status');
  const retry = find('retry');
  const retryMotion = find('retry-motion');
  const timeline = controls.querySelector('.case-3d-timeline');
  timeline.querySelector('label').textContent = project.motionLabel;

  let inspector = null;
  let request = null;
  let generation = 0;
  let disposed = false;
  let suspended = false;
  let lightboxOpen = false;
  let inViewport = false;
  let nearViewport = false;
  let modelLoaded = false;
  let modelDrawn = false;
  let modelState = 'loading';
  let motionReady = false;
  let motionError = false;
  let motionRetryInFlight = false;
  let playing = false;
  let direction = 1;
  let progress = 0;
  let progressFrame = 0;
  let revealFrame = 0;
  let minimumDrawnFrames = 0;
  let lastProgressPaint = -Infinity;
  let paintedStep = -1;
  let paintedPercent = -1;
  let legendManifest = null;

  function setText(node, text) {
    if (node.textContent !== text) node.textContent = text;
  }

  function setPlaying(nextPlaying, nextDirection = direction) {
    playing = Boolean(nextPlaying);
    direction = nextDirection;
    play.setAttribute('aria-pressed', String(playing && direction !== -1));
    reverse.setAttribute('aria-pressed', String(playing && direction === -1));
    setText(play, playing ? 'Pause' : 'Play');
    setText(reverse, playing && direction === -1 ? 'Pause reverse' : 'Reverse');
  }

  function paintProgress(time) {
    progressFrame = 0;
    if (disposed || suspended || document.hidden) return;
    // Only the control UI is capped; the source mechanism keeps its own cadence.
    if (playing && time - lastProgressPaint < 1000 / 30 && progress !== 0 && progress !== 1) {
      progressFrame = requestAnimationFrame(paintProgress);
      return;
    }
    lastProgressPaint = time;
    const step = Math.round(progress * 1000);
    const percent = Math.round(progress * 100);
    if (step !== paintedStep) {
      if (range.value !== String(step)) range.value = String(step);
      range.style.setProperty('--progress', `${step / 10}%`);
      paintedStep = step;
    }
    if (percent !== paintedPercent) {
      setText(value, `${percent}%`);
      range.setAttribute('aria-valuetext', `${percent} percent`);
      paintedPercent = percent;
    }
  }

  function setProgress(next) {
    progress = clamp(next);
    if (!progressFrame && !disposed && !suspended && !document.hidden) progressFrame = requestAnimationFrame(paintProgress);
  }

  function canRender() {
    return !disposed && !suspended && !document.hidden && !lightboxOpen && inViewport;
  }
  // The model also draws (on demand, only when its pose changes) while the
  // stage is within a quarter viewport below the fold, where the motion story
  // keeps tracking (project-motion-story.js TRACK_BELOW): a visitor scrolling
  // back down to it finds the current stage already posed, never an old one.
  function canDraw() {
    return !disposed && !suspended && !document.hidden && !lightboxOpen && (inViewport || nearViewport);
  }

  function updateControls() {
    const ready = modelState === 'ready' && modelLoaded;
    const availableMotion = ready && motionReady;
    play.disabled = reverse.disabled = range.disabled = !availableMotion;
    reset.disabled = view.disabled = !ready;
    viewport.dataset.motionReady = String(availableMotion);
    const wasReady = host.dataset.motionReady === 'true';
    host.dataset.motionReady = String(availableMotion);
    host.dataset.motionEngine = 'webgl';
    timeline.dataset.ready = String(availableMotion);
    retry.hidden = modelState !== 'error' && modelState !== 'context-lost';
    retryMotion.hidden = !ready || !motionError;
    setText(hint, availableMotion ? 'Drag or scroll here to move forward and back' :
      ready && motionError ? 'Animation unavailable. You can still rotate the model.' :
        ready ? 'Loading animation… You can rotate the model.' :
          modelState === 'error' ? 'The project images and full story are available below.' : 'Preparing model…');
    if (!availableMotion) setPlaying(false);
    if (availableMotion && !wasReady) {
      if (scrollDriven && !freeExploration) seek(guidedProgress);
      host.dispatchEvent(new CustomEvent('case-motion-ready'));
    }
  }

  function showCover(state, message) {
    modelDrawn = false;
    viewport.dataset.status = state;
    viewport.setAttribute('aria-busy', String(state === 'loading'));
    poster?.setAttribute('aria-hidden', 'false');
    if (scrollDriven) {
      host.dataset.motionProgress = '0';
      host.dispatchEvent(new CustomEvent('case-motion-progress', { detail: { progress: 0 } }));
    }
    canvas.setAttribute('aria-hidden', 'true');
    canvas.tabIndex = -1;
    statusBox.hidden = false;
    setText(statusText, message);
  }

  function cancelReveal() {
    cancelAnimationFrame(revealFrame);
    revealFrame = 0;
  }

  function revealWhenDrawn(attempts = 3) {
    if (revealFrame || modelDrawn || !modelLoaded || modelState !== 'ready' || !canRender()) return;
    // The cover waits for a frame drawing on the stage to end.
    if (viewport.dataset.arrival) return;
    const ticket = generation;
    revealFrame = requestAnimationFrame(() => {
      revealFrame = 0;
      if (ticket !== generation || modelDrawn || modelState !== 'ready' || !canRender() || viewport.dataset.arrival) return;
      const state = inspector?.getState();
      if (state?.key === key && state.renderedFrames >= minimumDrawnFrames) {
        // Never uncover an empty WebGL buffer just because a fetch completed.
        modelDrawn = true;
        viewport.dataset.status = 'ready';
        viewport.setAttribute('aria-busy', 'false');
        poster?.setAttribute('aria-hidden', 'true');
        canvas.setAttribute('aria-hidden', 'false');
        canvas.tabIndex = freeExploration ? 0 : -1;
        statusBox.hidden = true;
        setText(statusText, 'Ready to explore');
        director?.revealed();
        if (scrollDriven) {
          host.dataset.motionProgress = String(clamp(state.progress));
          host.dispatchEvent(new CustomEvent('case-motion-progress', { detail: { progress: clamp(state.progress) } }));
        }
      } else if (attempts > 1) revealWhenDrawn(attempts - 1);
    });
  }

  function updatePressureLegend(manifest) {
    if (legendManifest === manifest || key !== 'ansysCfd') return;
    legendManifest = manifest;
    renderPressureLegend(legend, manifest?.source?.motionReport);
  }

  function receiveStatus(status) {
    if (status.key && status.key !== key) return;
    modelState = status.state;
    if (status.state === 'ready') {
      if (!modelLoaded || !modelDrawn) {
        if (!modelLoaded || !minimumDrawnFrames) minimumDrawnFrames = (inspector?.getState().renderedFrames || 0) + 1;
        modelLoaded = true;
      }
      motionReady = status.motionReady === true;
      motionError = status.motionError === true;
      if (motionReady || motionError) motionRetryInFlight = false;
      updatePressureLegend(status.manifest);
      // A tour posed by the source motion (vineRobot) waits for it to load, or to fail.
      director?.motionStatus?.({ ready: motionReady, error: motionError });
      // Ready behind a drawing: the status has nothing to say when the drawing ends.
      if (viewport.dataset.arrival) statusBox.hidden = true;
      // A print still waiting for its cover or layers gives way (project-motion-arrival.js).
      host.dispatchEvent(new CustomEvent('case-model-ready'));
      revealWhenDrawn();
    } else {
      cancelReveal();
      motionReady = false;
      motionError = false;
      minimumDrawnFrames = 0;
      if (status.state !== 'context-lost') modelLoaded = false;
      const message = status.state === 'context-lost' ? 'The 3D view was interrupted. Restoring the model…' :
        status.state === 'error' ? 'The interactive model could not load. Retry, or explore the project below.' : 'Loading interactive model…';
      showCover(status.state, message);
      // The tour shows the cover and its steps as text instead of a broken stage.
      if (tourMode && status.state === 'error') host.dispatchEvent(new CustomEvent('case-tour-fail'));
    }
    updateControls();
  }

  function syncActivity() {
    inspector?.setActive(canDraw());
    if (canDraw()) setProgress(progress);
    if (canRender()) revealWhenDrawn();
    else cancelReveal();
  }

  function measureVisibility() {
    const box = viewport.getBoundingClientRect();
    inViewport = box.width > 0 && box.height > 0 && box.bottom > 0 && box.top < window.innerHeight && box.right > 0 && box.left < window.innerWidth;
  }

  // A tour that cannot run without its source motion (project-model-tour-20261205.js fail('motion'))
  // shows the cover and its steps as text, as without WebGL: the live model is dropped, nothing more is
  // drawn or downloaded, and it is not loaded again (a Back/Forward return included).
  let tourStatic = false;
  listen(host, 'case-tour-static', () => {
    if (tourStatic || !tourMode) return;
    tourStatic = true;
    // Out of the inspector's own status callback (a failed motion reports from inside it).
    setTimeout(() => {
      generation += 1;
      request?.abort();
      cancelReveal();
      director?.dispose();
      director = null;
      inspector?.dispose();
      inspector = null;
      // The hidden canvas keeps no WebGL context (this path only: the page never draws on it again).
      try { canvas.getContext('webgl2')?.getExtension('WEBGL_lose_context')?.loseContext(); } catch { /* already gone */ }
      modelLoaded = false;
      modelDrawn = false;
      motionRetryInFlight = false;
      poster?.setAttribute('aria-hidden', 'false');
      canvas.setAttribute('aria-hidden', 'true');
      canvas.tabIndex = -1;
      // As without WebGL: not busy, nothing loading.
      viewport.setAttribute('aria-busy', 'false');
      viewport.dataset.status = 'static';
      setText(statusText, '');
      statusBox.hidden = true;
    }, 0);
  });

  async function loadModel() {
    if (tourStatic) return;
    const ticket = ++generation;
    request?.abort();
    director?.dispose();
    director = null;
    inspector?.dispose();
    inspector = null;
    cancelReveal();
    request = new AbortController();
    const signal = request.signal;
    modelLoaded = false;
    motionRetryInFlight = false;
    minimumDrawnFrames = 0;
    annotation.hidden = true;
    legend.hidden = true;
    legendManifest = null;
    view.value = 'source';
    setProgress(0);
    receiveStatus({ state: 'loading' });
    const current = () => ticket === generation && !disposed && !suspended;
    try {
      const { createStudioInspector } = await import('./studio-inspector.js?v=cage-20270207');
      if (!current() || signal.aborted) return;
      let pixelRatio = null;
      if (tourMode) {
        const { createTourDirector, tourPixelRatio } = await import('./project-model-tour-render-20261221.js');
        if (!current() || signal.aborted) return;
        const next = await createTourDirector({ host, viewport, canvas });
        if (!current() || signal.aborted) { next.dispose(); return; }
        director = next;
        pixelRatio = tourPixelRatio;
      }
      if (screenDensity) {
        const lowMemory = lowMemoryDevice();
        pixelRatio = (input) => stagePixelRatio(input, { lowMemory, slow: densitySlow });
        densityWatch = densitySlow ? null : createSlowFrameWatch({ requestFrame: (callback) => requestAnimationFrame(callback), onSlow: () => {
          densitySlow = true;
          canvas.dataset.density = 'stepped';
          canvas.dispatchEvent(new CustomEvent('studio-view-crop')); // the inspector re-reads its resolution
        } });
        canvas.dataset.density = densitySlow ? 'stepped' : 'screen';
        canvas.densityWatch = densityWatch;
      }
      inspector = createStudioInspector({
        beforeRender: director?.beforeRender || null,
        afterRender: director?.afterRender || null,
        // The tour draws at the screen's density (tourPixelRatio); every other stage at stagePixelRatio, except in the studio's frame.
        pixelRatio,
        // A tour dims and points at parts one by one: every source part keeps its own mesh (steering always does).
        batchParts: !tourMode,
        // A tour that poses the model itself never fetches the source motion (vineRobot v2); steering's does.
        sourceMotion: director ? director.sourceMotion !== false : true,
        canvas,
        transparentBackground: false,
        backgroundColor: 0xffffff,
        manifestUrl: ownModel || storyModel ? () => ownModel || storyModel : undefined,
        // Match the re-framed AURA frames and covers shown on this page (its tour's model has a camera of its own;
        // the scanner's framing is its newer model's, and its story's frames keep the older one's).
        derivativeFrames: !ownModel && !(storyModel && key === 'scanner'),
        // Shader links must not stop what is on screen while the model loads (?warm=off: linked inside the first draw).
        warmPrograms: !/[?&]warm=off(&|$)/.test(window.location?.search || ''),
        holdDraw: () => Boolean(viewport.dataset.arrival),
        onFrame: ({ progress: applied }) => {
          if (current()) densityWatch?.frame();
          if (!current() || !inspector || freeExploration || tourMode) return;
          const steps = projectMotionNotes[key]?.steps || [];
          let index = 0;
          for (let i = 1; i < steps.length; i++) if (applied + .00001 >= steps[i].at) index = i;
          const point = inspector.projectAnchor(projectMotionLabels[key]?.[index]?.target);
          host.dispatchEvent(new CustomEvent('case-motion-anchor', { detail: { point } }));
        },
        onStatus: (status) => { if (current()) receiveStatus(status); },
        onProgress: (next) => {
          if (!current()) return;
          setProgress(next);
          host.dataset.motionProgress = String(progress);
          host.dispatchEvent(new CustomEvent('case-motion-progress', { detail: { progress } }));
          revealWhenDrawn();
        },
        onPlaybackChange: (state) => { if (current()) setPlaying(state.playing, state.direction); },
        onPartSelect: ({ key: selectedKey, group }) => {
          if (!current() || tourMode || selectedKey !== key || key !== 'steering' || !steeringParts[group]) return;
          const [title, description] = steeringParts[group];
          const heading = document.createElement('strong');
          heading.textContent = title;
          const text = document.createElement('p');
          text.textContent = description;
          annotation.replaceChildren(heading, text);
          annotation.hidden = false;
        },
      });
      director?.attach(inspector);
      syncActivity();
      await inspector.selectProject(key, { signal });
      if (current() && !signal.aborted) revealWhenDrawn();
    } catch (error) {
      if (!current() || signal.aborted || error.name === 'AbortError') return;
      console.error('[case-3d] Project unavailable', key, error);
      inspector?.setActive(false);
      receiveStatus({ state: 'error' });
    }
  }

  function seek(next) {
    if (!motionReady) return;
    inspector?.pause();
    inspector?.setProgress(clamp(next));
  }

  function togglePlay() {
    if (!motionReady) return;
    if (playing) inspector?.pause();
    else inspector?.play({ direction: 1 });
  }

  function retryAnimation() {
    if (!inspector || motionReady || motionRetryInFlight) return;
    // A tour that poses the model itself (vineRobot v2: director.sourceMotion false) has no source
    // motion to retry: a Back/Forward return must not mark a retry that never settles (fix2 VV-8).
    if (director?.sourceMotion === false) return;
    // The runtime's retry API owns its own fetch rather than the initial
    // selection signal. Track it so a later pagehide can cancel it by disposal.
    motionRetryInFlight = true;
    // A retry that settles without a status (null: nothing to load, or cancelled) clears its mark,
    // for the inspector that started it only.
    const runtime = inspector;
    void Promise.resolve(inspector.retryMotion()).then((settled) => { if (!settled && runtime === inspector) motionRetryInFlight = false; });
  }

  listen(play, 'click', togglePlay);
  listen(reverse, 'click', () => {
    if (!motionReady) return;
    if (playing && direction === -1) inspector?.pause();
    else inspector?.play({ direction: -1 });
  });
  listen(reset, 'click', () => {
    inspector?.reset({ camera: true });
    view.value = 'source';
    annotation.hidden = true;
    setProgress(0);
  });
  listen(view, 'change', () => inspector?.setView(view.value));
  listen(retry, 'click', () => { void loadModel(); });
  listen(retryMotion, 'click', retryAnimation);
  listen(range, 'input', () => seek(Number(range.value) / 1000));
  // Arrow, Home and End keys use the range input's native accessible behavior.
  listen(range, 'keydown', (event) => {
    if (event.key !== ' ' || !motionReady) return;
    event.preventDefault();
    togglePlay();
  });
  listen(timeline, 'wheel', (event) => {
    if (scrollDriven && !freeExploration) return;
    if (!motionReady || event.ctrlKey || event.target.closest('button')) return;
    const delta = event.deltaY * (event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? 300 : 1);
    const next = clamp(progress + delta * .0007);
    if (next === progress) return;
    event.preventDefault();
    seek(next);
  }, { passive: false });
  listen(host, 'case-motion-request', event => {
    if (!scrollDriven || freeExploration) return;
    guidedProgress = clamp(event.detail?.progress);
    seek(guidedProgress);
  });
  listen(host, 'case-motion-mode', event => {
    freeExploration = Boolean(event.detail?.free);
    annotation.hidden = true;
    canvas.setAttribute('aria-label', canvasLabel());
    canvas.tabIndex = freeExploration && modelDrawn ? 0 : -1;
    inspector?.pause();
    if (!freeExploration) { inspector?.setView('source'); view.value = 'source'; seek(guidedProgress); }
  });
  listen(document, 'visibilitychange', syncActivity);
  listen(window, 'case-lightbox-state', (event) => {
    lightboxOpen = Boolean(event.detail?.open);
    syncActivity();
  });

  // A delivered batch lists every crossing since the last delivery, oldest first:
  // the last entry is the stage's state now. No later callback corrects a stale read.
  const observer = new IntersectionObserver((entries) => {
    const latest = entries[entries.length - 1];
    inViewport = latest.isIntersecting && latest.intersectionRatio > 0;
    syncActivity();
  });
  observer.observe(viewport);
  const nearObserver = new IntersectionObserver((entries) => {
    nearViewport = entries[entries.length - 1].isIntersecting;
    syncActivity();
  }, { rootMargin: '0px 0px 25% 0px' });
  nearObserver.observe(viewport);

  function suspendProject(persisted) {
    if (disposed) return;
    suspended = true;
    request?.abort();
    inspector?.setActive(false);
    setPlaying(false);
    cancelReveal();
    cancelAnimationFrame(progressFrame);
    progressFrame = 0;
    if (persisted && motionRetryInFlight) {
      // A retry does not share request.signal. Disposing an unfinished retry
      // avoids a hidden completion whose ready event the cached page misses.
      generation += 1;
      director?.dispose();
      director = null;
      inspector?.dispose();
      inspector = null;
      modelLoaded = false;
      motionRetryInFlight = false;
      receiveStatus({ state: 'loading' });
    }
    if (!persisted) {
      disposed = true;
      generation += 1;
      observer.disconnect();
      nearObserver.disconnect();
      events.abort();
      director?.dispose();
      director = null;
      inspector?.dispose();
      inspector = null;
    }
  }
  listen(window, 'pagehide', (event) => suspendProject(event.persisted));
  listen(window, 'studio-project-dispose', () => suspendProject(false));
  listen(window, 'pageshow', (event) => {
    if (!event.persisted || disposed || tourStatic) return;
    suspended = false;
    measureVisibility();
    if (!inspector || !modelLoaded) {
      void loadModel();
    } else {
      syncActivity();
      // The visible pose and camera survive BFCache; cancelled progressive
      // animation loading gets a new task only after the page comes back.
      if (!motionReady && !motionError) retryAnimation();
    }
  });

  measureVisibility();
  // The drawing is what the visitor sees first and the model is not shown before
  // it ends, so the model's megabytes start once the drawing's layers are in, with
  // or without a cover (or the drawing has been given up), and never hold the
  // arrival back.
  const heldBy = viewport.dataset.arrival;
  if (heldBy && heldBy !== 'drawn' && !viewport.dataset.arrivalLayers) {
    receiveStatus({ state: 'loading' });
    const begin = () => {
      watch.disconnect();
      clearTimeout(timer);
      startModel();
    };
    const watch = new MutationObserver(() => { if (viewport.dataset.arrival !== heldBy || viewport.dataset.arrivalLayers) begin(); });
    const timer = setTimeout(begin, 1200);
    watch.observe(viewport, { attributes: true, attributeFilter: ['data-arrival', 'data-arrival-layers'] });
  } else startModel();

  // While a card's cover is in the air (page-transitions-20261027.js), every frame of it is laid out on this thread,
  // and building the model takes 50 to 300 ms at a time: its modules are fetched ahead and run once the cover has landed.
  // The stage's own cover comes before all of them: on a slower line half a megabyte beside it made it 0.3 s later.
  function startModel() {
    const load = () => { if (!request && !disposed) void loadModel(); };
    if (!arrivingByFlight()) { load(); return; }
    receiveStatus({ state: 'loading' });
    let covered = false;
    const fetchAhead = () => {
      if (covered || request || disposed) return;
      covered = true;
      // A link does not go through the import map, which carries the tour files' labels: without them a file is downloaded twice.
      const labels = JSON.parse(document.querySelector('script[type=importmap]')?.textContent || '{}').imports || {};
      for (const href of ['./vendor/three/0.185.0/build/three.core.js', './vendor/three/0.185.0/build/three.module.js', './studio-inspector.js?v=cage-20270207', ...(tourMode ? ['./project-model-tour-render-20261221.js'] : [])]) {
        const ahead = document.createElement('link');
        ahead.rel = 'modulepreload';
        ahead.href = labels[href] || href;
        document.head.append(ahead);
      }
      look();
    };
    const look = () => {
      if (!covered || arrivingByFlight()) return;
      watch.disconnect();
      clearTimeout(timer);
      load();
    };
    const watch = new MutationObserver(look);
    const timer = setTimeout(() => { watch.disconnect(); load(); }, 6500);   // (a cover that never comes does not keep the model away)
    Promise.resolve(poster?.decode?.()).then(fetchAhead, fetchAhead);
    watch.observe(document.documentElement, { attributes: true, attributeFilter: ['data-vt-morph'] });
    // The flight is decided in pagereveal: an arrival without one starts the model there.
    listen(window, 'pagereveal', () => setTimeout(look, 0));
  }
}

// A card's flight is ahead (this page holds its first frame for it) or under way.
function arrivingByFlight() {
  const boot = window.__vtBoot;
  return document.documentElement?.dataset?.vtMorph === 'to-stage' || Boolean(boot?.hold === 'stage' && !boot.capped && window.__vt?.enabled !== false && !window.__vt?.reveal);
}

window.addEventListener('project-previews-ready', mount);
mount();
