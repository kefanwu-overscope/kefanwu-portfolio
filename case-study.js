/* Standalone case pages: ordinary URLs and links preserve native navigation.
   No homepage or studio state is mutated. */
(async () => {
  'use strict';

  const root = document.getElementById('case-main');
  const projects = window.projectData;
  const editorials = window.caseStudyData;
  const studioMode = document.body.dataset.caseMode === 'studio';
  const casePage = studioMode ? 'project-3d.html' : 'case-study.html';
  const queryKey = new URLSearchParams(location.search).get('project');
  let legacyKey = null;
  if (studioMode && queryKey === null && location.hash) {
    try { legacyKey = decodeURIComponent(location.hash.slice(1)); }
    catch { legacyKey = location.hash.slice(1); }
  }
  const key = queryKey ?? legacyKey ?? 'steering';
  // Only a page opened by the retained room carries its frame flag.
  const inStudioFrame = studioMode && window.parent !== window && new URLSearchParams(location.search).get('studioFrame') === '1';
  const has = (value, name) => value && Object.prototype.hasOwnProperty.call(value, name);
  const escape = (text) => String(text ?? '').replace(/[&<>"']/g, (char) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  })[char]);
  // Taken off the site (2026-12-30): their records stay in the data files, but no page, list or next link shows them (the pages' heads send their addresses to the homepage).
  const GONE = ['formlabs', 'ansysCfd'];
  const availableKeys = Object.keys(editorials || {}).filter((name) => has(projects, name) && !GONE.includes(name));

  // Deferred listeners (the studio bridge, the frame loader) register after
  // this script runs, so announce the rendered page once they all exist.
  function announceReady() {
    const announce = () => window.dispatchEvent(new Event('project-previews-ready'));
    const navigation = typeof performance === 'undefined' ? null : performance.getEntriesByType?.('navigation')[0];
    if (navigation && navigation.domContentLoadedEventStart === 0) document.addEventListener('DOMContentLoaded', announce, { once: true });
    else announce();
  }

  // Header and footer exits name where the reader came from: the retained
  // studio inside its frame, otherwise this project's card on the homepage.
  // A project without a case number has no card there: its page goes back to the list.
  const homeURL = (name) => name && editorials[name].number ? `index.html#project-${encodeURIComponent(name)}` : 'index.html#work';
  function configureExits(name) {
    const back = document.querySelector('.site-header .nav-back');
    const footerBack = document.querySelector('.site-footer a');
    if (inStudioFrame) {
      if (back) {
        back.setAttribute('href', 'experience.html?return=project');
        back.innerHTML = '<span aria-hidden="true">←</span> <span class="nav-label"><span class="nav-label-prefix">Back to the </span>arcade</span>';
      }
      document.querySelectorAll('.site-header .nav-studio').forEach((link) => { link.hidden = true; });
      document.querySelectorAll('.site-header [data-studio-frame-only]').forEach((link) => { link.hidden = false; });
    } else if (!studioMode && back) back.setAttribute('href', homeURL(name));
    // A standalone 3D page was never opened from a homepage card.
    if (footerBack && !(studioMode && !inStudioFrame)) footerBack.setAttribute('href', homeURL(name));
  }

  // Preserve old studio bookmarks, then free the hash for native chapter links.
  if (legacyKey !== null && has(editorials, key) && has(projects, key)) {
    const url = new URL(location.href);
    url.searchParams.set('project', key);
    url.hash = '';
    history.replaceState(history.state, '', url);
  }

  if (!has(editorials, key) || !has(projects, key) || GONE.includes(key)) {
    configureExits(null);
    document.title = 'Choose a case study — Kefan Wu';
    const ordered = [...availableKeys].sort((a, b) => (editorials[a].number || '99').localeCompare(editorials[b].number || '99'));
    root.innerHTML = `<div class="case-loading wrap">
      <p class="eyebrow">Kefan Wu / Engineering</p>
      <h1>Selected work.</h1>
      <p id="loading-message" role="status">${has(editorials, key) ? 'This case study could not load. Please reload or browse selected work.' : 'Choose a project below.'}</p>
      <div class="case-options" aria-label="Choose a case study">${ordered.map((name) =>
        `<a href="${casePage}?project=${encodeURIComponent(name)}">${escape(projects[name].title)} →</a>`).join('')}</div>
    </div>`;
    announceReady();
    return;
  }
  configureExits(key);

  const project = projects[key];
  // The self-running model tours (project-model-tour-20261205.js) replace the pinned scroll story, opt-in
  // per project: each one's data-tour value, its number of steps, the subject its instructions name, and
  // where its model sits in its 3:2 cover (measured on the cover, pixels darker than 245; the tour
  // module's own footprint, checked by tools/room-tests/model-tour.test.mjs). ?story=classic keeps the
  // pinned scroll story (a QA switch). Every other project keeps it.
  const TOUR_PROJECTS = {
    // Two chapters (2026-12-15): Design, eight steps (twelve until machining-20261216, which drops goal, requirements, phasing and build); Fabrication, five (named How it was made until the navigator release).
    steering: { id: 'steering-20261203', steps: 15, chapters: [['Design', 8], ['Fabrication', 7]], subject: 'steering', footprint: { x0: 0.300, x1: 0.699, y0: 0.160, y1: 0.839 } },
    // Two chapters (2026-12-24): Design, nine steps; Fabrication, five.
    vineRobot: { id: 'vineRobot-20261223', module: '20261223', steps: 14, chapters: [['Design', 9], ['Fabrication', 5]], subject: 'vine robot', footprint: { x0: 0.333, x1: 0.667, y0: 0.194, y1: 0.806 }, solid: true },
    // Two chapters: Design (nine steps) and Fabrication (four).
    aura: { id: 'aura-20261223', module: '20261223', steps: 13, chapters: [['Design', 9], ['Fabrication', 4]], subject: 'swerve module', footprint: { x0: 0.220, x1: 0.780, y0: 0.178, y1: 0.821 } },
    // Two chapters: Design (eleven steps) and Fabrication (six).
    jacket: { id: 'jacket-20270113', module: '20270113', steps: 14, chapters: [['Design', 9], ['Fabrication', 5]], subject: 'heated and cooled jacket', footprint: { x0: 0.269, x1: 0.731, y0: 0.146, y1: 0.855 } },
    // Two chapters: Design (five steps) and Fabrication (four).
    seat: { id: 'seat-20261223', module: '20261223', steps: 10, chapters: [['Design', 6], ['Fabrication', 4]], subject: 'driver seat', footprint: { x0: 0.303, x1: 0.697, y0: 0.183, y1: 0.808 } },
    // Two chapters (2026-12-24): Design, three steps; Fabrication, eight.
    carbonSeat: { id: 'carbonSeat-20261223', module: '20261223', steps: 11, chapters: [['Design', 3], ['Fabrication', 8]], subject: 'seat shell', footprint: { x0: 0.333, x1: 0.667, y0: 0.182, y1: 0.818 } },
    // Two chapters (2026-12-24): Design, seven steps; Fabrication, five (the bench test stands at its end).
    javelin: { id: 'javelin-20261223', module: '20261223', steps: 15, chapters: [['Design', 10], ['Fabrication', 5]], subject: 'aircraft', footprint: { x0: 0.326, x1: 0.676, y0: 0.198, y1: 0.799 } },
    // Two chapters: Design (nine steps) and Fabrication (four).
    scanner: { id: 'scanner-20261223', module: '20261223', steps: 13, chapters: [['Design', 9], ['Fabrication', 4]], subject: 'LiDAR scanner', footprint: { x0: 0.2272, x1: 0.7717, y0: 0.1283, y1: 0.8758 } },
    // Two chapters: Tension (eight steps) and Bending (four).
    materialTest: { id: 'materialTest-20261227', module: '20261227', steps: 12, chapters: [['Tension', 8], ['Bending', 4]], subject: 'testing machine', footprint: { x0: 0.383, x1: 0.617, y0: 0.091, y1: 0.916 } },
    // Two chapters: Design (seven steps) and Fabrication (three).
    brakeSim: { id: 'brakeSim-20261223', module: '20261223', steps: 12, chapters: [['Design', 9], ['Fabrication', 3]], subject: 'brake', footprint: { x0: 0.237, x1: 0.819, y0: 0.108, y1: 0.893 } },
    // Two chapters: Design (twelve steps) and Fabrication (two).
    lineFollower: { id: 'lineFollower-20261227', module: '20261227', steps: 14, chapters: [['Design', 12], ['Fabrication', 2]], subject: 'line-following robot', footprint: { x0: 0.128, x1: 0.872, y0: 0.098, y1: 0.902 } },
    // Two chapters: Design (seven steps) and Fabrication (seven).
    pool: { id: 'pool-20261229', module: '20261229', steps: 14, chapters: [['Design', 7], ['Fabrication', 7]], subject: 'pool-cue launcher', footprint: { x0: 0.1, x1: 0.9, y0: 0.1, y1: 0.9 } },
    // Two chapters: Design (six steps) and Fabrication (nine).
    education: { id: 'education-20270103', module: '20270103', steps: 11, chapters: [['Design', 8], ['Fabrication', 3]], subject: 'guitar kit', footprint: { x0: 0.152, x1: 0.848, y0: 0.182, y1: 0.818 } },
    telecaster: { id: 'telecaster-20270119', module: '20270119', steps: 15, chapters: [['Design', 6], ['Fabrication', 9]], subject: 'electric guitar', footprint: { x0: 0.131, x1: 0.869, y0: 0.192, y1: 0.808 } },
    ftc: { id: 'ftc-20270102', module: '20270102', steps: 11, chapters: [['Design', 8], ['Fabrication', 3]], subject: 'robot', footprint: { x0: .13, x1: .87, y0: .09, y1: .91 } },
  };
  const tourKey = has(TOUR_PROJECTS, key) && new URLSearchParams(location.search).get('story') !== 'classic' ? key : null;
  const tourInfo = tourKey ? TOUR_PROJECTS[tourKey] : null;
  const STEP_WORDS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen'];
  const tourStepsWord = tourInfo ? STEP_WORDS[tourInfo.steps] : '';
  const tourChapters = tourInfo?.chapters || null;
  const tourLength = tourChapters ? `two chapters, ${tourChapters.map(([label, steps]) => `${label} (${STEP_WORDS[steps]} steps)`).join(' and ')}` : `${tourStepsWord} steps`;
  // The live model: always on the 3D page and for steering (as before); on this page also wherever a
  // tour runs (its pinned story under ?story=classic keeps its frames, as before).
  const liveModel = studioMode || key === 'steering' || Boolean(tourKey);
  // The tour runs the live model only where it can: WebGL 2, streamed gzip, no data saver,
  // at least 2 GB where the browser reports memory. The probe context is released at once.
  const tourLive = (() => {
    if (!tourKey) return false;
    try {
      const nav = typeof navigator === 'undefined' ? undefined : navigator;
      if (nav?.connection?.saveData === true) return false;
      if (typeof nav?.deviceMemory === 'number' && nav.deviceMemory < 2) return false;
      if (typeof DecompressionStream !== 'function') return false;
      const probe = document.createElement('canvas');
      const gl = typeof probe.getContext === 'function' ? probe.getContext('webgl2') : null;
      if (!gl) return false;
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      return true;
    } catch { return false; }
  })();
  // "Drawn, then built": a stage's first arrival is drawn from line layers
  // registered on its cover (project-motion-arrival.js); a live model waits behind
  // the drawing. The stage is marked in the markup, so the cover is an 18% grey
  // print from its first paint (project-case-3d.css). No arrival inside the
  // retained studio's frame (the room's own curtain is that page's arrival), with
  // data saver on (as the homepage cards), under forced colors (high contrast), when
  // this page's own bytes took so long that a drawing would only make a visitor who
  // has already waited wait again, or without the browser features it runs on.
  // Every plain load and reload plays. The page's own time is counted from the first
  // byte of its response (navigation responseStart), so a slow first byte does not
  // count against it; the effective type is no gate (it reads 3g on some fast links).
  const PRINT_HOLD = 3000, STAGE_LATE = 8000, COVER_CAP = 8000;
  const responseStart = (() => { try { return performance.getEntriesByType?.('navigation')?.[0]?.responseStart || 0; } catch { return 0; } })();
  const sinceResponse = () => performance.now() - responseStart;
  const arrivalQuery = new URLSearchParams(location.search);
  const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)');
  const forcedColors = !!window.matchMedia?.('(forced-colors: active)')?.matches;
  const connection = typeof navigator === 'undefined' ? undefined : navigator.connection;
  const saveData = !!connection && connection.saveData === true;
  const arrivalCapable = typeof window.IntersectionObserver === 'function' && typeof Element.prototype.animate === 'function';
  const drawArrival = arrivalCapable && !inStudioFrame && !saveData && !forcedColors && !reducedMotion?.matches && sinceResponse() <= STAGE_LATE &&
    arrivalQuery.get('arrival') !== 'off' && arrivalQuery.get('draw') !== 'off' &&
    document.documentElement.dataset.vtEntry !== 'morph'; // a card morph was this page's arrival (page-transitions-20261027.js)
  const editorial = editorials[key];
  const engineering = editorial.engineering;
  const supplement = window.caseStudySupplements?.[key] || {};
  const gallery = [...(project.gallery || []), ...(supplement.gallery || [])];
  const images = gallery;
  const media = window.caseStudyMedia || {};
  const sourceIdentity = (image) => new URL(image.src, document.baseURI).pathname;
  const usedSources = new Set();
  // Keep the original gallery indexes for zoom navigation, but publish each
  // source only once in the story and the remaining-image archive.
  const chapters = editorial.chapters.map((originalChapter) => {
    const replacement = supplement.chapterImages?.[originalChapter.id];
    const addedIndex = replacement ? gallery.findIndex((image) => image.src === replacement.src) : -1;
    const chapter = addedIndex >= 0 ? { ...originalChapter, ...replacement, image: addedIndex } : originalChapter;
    const image = Number.isInteger(chapter.image) && gallery[chapter.image];
    const identity = image && sourceIdentity(image);
    const imageIndex = image && !usedSources.has(identity) ? chapter.image : null;
    if (imageIndex !== null) usedSources.add(identity);
    for (const index of [...(chapter.pair || []), ...(chapter.maps || []).flatMap(({ images: own }) => own)]) usedSources.add(sourceIdentity(gallery[index]));
    return { ...chapter, image: imageIndex };
  });
  const archive = gallery.map((image, index) => ({ image, index })).filter(({ image }) => {
    const identity = sourceIdentity(image);
    if (usedSources.has(identity)) return false;
    usedSources.add(identity);
    return true;
  });
  const number = (value) => String(value).padStart(2, '0');
  const nextKey = has(editorials, editorial.next) && has(projects, editorial.next) ? editorial.next
    : availableKeys[(availableKeys.indexOf(key) + 1) % availableKeys.length];
  const next = editorials[nextKey];
  // The shared project title is the card name. A tour may still quote the editorial title as its source.
  const pageTitle = name => projects[name].title.replace(/\.?$/, '.');
  const studioURL = inStudioFrame ? 'experience.html?return=project'
    : studioMode || project.noStudio ? 'experience.html' : `project-3d.html?project=${encodeURIComponent(key)}`;
  const studioLabel = inStudioFrame ? 'Return to' : studioMode ? 'Enter' : project.noStudio ? 'Explore' : 'View in';
  const previewInstructions = 'Scroll down to explore the mechanism; scroll back to reverse. The notes follow each stage. You can also choose a numbered step or use the progress slider.';
  const resumeHref = document.querySelector('.site-header a[href*="kefan-wu-resume"]')?.getAttribute('href') || 'assets/kefan-wu-resume.pdf';
  document.title = `${project.title}${studioMode ? ' — Project Arcade' : ''} — Kefan Wu`;
  document.querySelector('meta[name="description"]').content =
    `${editorial.deck} ${editorial.summary.map((item) => item[1]).join(' ')}`;
  document.body.dataset.project = key;

  // Both detail pages describe one project URL. Link unfurlers read the static
  // defaults; renderers that run scripts receive the project's own record.
  function describePage() {
    const url = `https://www.kefanwu.com/case-study.html?project=${encodeURIComponent(key)}`;
    const head = document.querySelector('head');
    const tag = (selector, name, attributes) => {
      let node = document.querySelector(selector);
      if (!node && head) {
        node = document.createElement(name);
        Object.entries(attributes).forEach(([attribute, value]) => node.setAttribute(attribute, value));
        head.append(node);
      }
      return node;
    };
    tag('link[rel="canonical"]', 'link', { rel: 'canonical' })?.setAttribute('href', url);
    tag('meta[property="og:url"]', 'meta', { property: 'og:url' })?.setAttribute('content', url);
    document.querySelector('meta[property="og:title"]')?.setAttribute('content', `${project.title} — Kefan Wu`);
    document.querySelector('meta[property="og:description"]')?.setAttribute('content', editorial.deck);
  }
  describePage();

  // Render at once with the same white initial pose as the live viewer and
  // streamed animation. The catalog may refine the poster afterwards.
  // AURA, the recoloured scanner, the steering (steering-assembly-20261223) and the jacket's module
  // use their own dated derivative sets, which carry all four widths.
  // The page's own cover and the next project's, at the foot of the page, come from the same files.
  // A tour whose model is newer than the pinned story's has covers of its own; ?story=classic keeps the published one.
  const TOUR_COVERS = { steering: 'assets/editorial/home-models-20270118/', vineRobot: 'assets/editorial/home-models-20261224/', aura: 'assets/editorial/aura-20261223/', jacket: 'assets/editorial/home-models-20270118/', carbonSeat: 'assets/editorial/carbon-seat-20261223/', seat: 'assets/editorial/home-models-20270118/', javelin: 'assets/editorial/javelin-20261223/', scanner: 'assets/editorial/scanner-20261223/', brakeSim: 'assets/editorial/home-models-20270118/', materialTest: 'assets/editorial/home-models-20270118/', lineFollower: 'assets/editorial/home-models-20270118/', pool: 'assets/editorial/home-models-20270118/', telecaster: 'assets/editorial/home-models-20270120/', education: 'assets/editorial/home-models-20270118/', ftc: 'assets/editorial/home-models-20270118/' };
  // Projects whose homepage card shows the tour's model: the next project's picture on the page before them does too.
  const NEW_CARDS = ['steering', 'aura', 'seat', 'vineRobot', 'carbonSeat', 'javelin', 'scanner', 'brakeSim', 'materialTest', 'lineFollower', 'pool', 'telecaster', 'education', 'ftc', 'jacket'];
  const tourCover = (name) => (name === key ? Boolean(tourKey) : NEW_CARDS.includes(name)) && has(TOUR_COVERS, name);
  const coverFiles = (key) => {
    const coverDirectory = tourCover(key) ? TOUR_COVERS[key] : key === 'aura' ? 'assets/editorial/aura-reframe-20261022/' : key === 'scanner' ? 'assets/editorial/scanner-color-20261024/' : key === 'steering' ? 'assets/editorial/steering-assembly-20261223/' : key === 'jacket' ? 'assets/editorial/jacket-20261223/' : 'assets/editorial/white-20261011/';
    return {
      src: `${coverDirectory}${key}-wide-1800.webp`,
      // The 1200w step was added later under its own dated directory.
      srcset: [480, 960, 1200, 1800].map(width => `${width === 1200 && key !== 'aura' && key !== 'scanner' && key !== 'steering' && key !== 'jacket' && !tourCover(key) ? 'assets/editorial/white-20261022/' : coverDirectory}${key}-wide-${width}.webp ${width}w`).join(', '),
    };
  };
  const cover = { ...editorial.cover, ...coverFiles(key) };
  const nextCover = coverFiles(nextKey);
  // The jacket's tour opens on the whole product; the published cover, and its words, show the cooling module alone.
  if (tourKey === 'jacket') cover.alt = 'A translucent white jacket with a dark green and black backpack on its back; a gloss black hose runs from the backpack into the side of the jacket.';
  // The kit was the last low-framed cover. Keep the optional crop table empty for the current set.
  const nextFrame = {}[nextKey];
  const nextZoom = nextFrame ? nextFrame[0] : 1;
  const nextStyle = nextFrame ? ` style="--next-zoom:${nextZoom};--next-x:${(50 - nextFrame[1] * 100).toFixed(1)}%;--next-y:${(50 - nextFrame[2] * 100).toFixed(1)}%"` : '';
  // The cover's sizes are the width it is drawn at (sharp-20261214), so srcset picks a file at least as
  // wide as the screen's pixels: a portrait screen (at most 4:5) magnifies a story stage up to 1.5x
  // (project-motion-story.js portraitFit) and a tour stage up to 1.6x (tourHomeFit below); a landscape
  // story contains the 3:2 cover in a stage 100svh minus about 150 px tall, 470 px at least. They were
  // "(max-width: 700px) 100vw, min(100vw, 1440px)": a 390 px DPR 3 phone took the 1200w file for a cover
  // drawn 1755 device px wide, and a DPR 1 desktop the 1800w file for 1118 px. The head preload of both
  // detail pages writes the same values (one request).
  const coverSizes = tourKey ? '(max-aspect-ratio: 4/5) 160vw, min(100vw, 1440px)'
    : '(max-aspect-ratio: 4/5) 150vw, (max-height: 542px) min(100vw, 588px), min(100vw, calc(150vh - 225px))';
  async function resolveCover() {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 3000);
    try {
      const response = await fetch('assets/editorial/jacket-20261224/animation-covers.json', { signal: controller.signal, cache: 'force-cache' });
      if (!response.ok) throw new Error('Cover catalog unavailable');
      const catalog = await response.json();
      const entry = catalog.version === 1 && catalog.projects?.[key];
      if (!entry || !entry.src || new URL(entry.src, document.baseURI).origin !== location.origin) throw new Error('Invalid cover');
      return { ...editorial.cover, ...entry };
    } catch {
      return null; // The rendered fallback already shows the published pose.
    }
    finally { clearTimeout(timeout); }
  }
  function refineCover(resolved) {
    const poster = root.querySelector('.case-animation-host .card-media > img');
    if (!resolved || !poster) return;
    const path = (value) => new URL(value, document.baseURI).pathname;
    // A dated cover path never changes content, so an identical file keeps
    // the request already in flight instead of downloading it twice.
    if (path(resolved.src) !== path(cover.src)) {
      if (resolved.srcset) poster.setAttribute('srcset', resolved.srcset);
      else poster.removeAttribute('srcset');
      poster.setAttribute('src', resolved.src);
    }
    if (resolved.alt && poster.getAttribute('alt') !== resolved.alt) poster.setAttribute('alt', resolved.alt);
  }

  function presentation(image) {
    const entry = supplement.media?.[image.src] || media[image.src] || {};
    const kind = ['photo', 'cad', 'plot', 'diagram', 'document'].includes(entry.kind) ? entry.kind : 'photo';
    const width = Number.isInteger(entry.width) && entry.width > 0 ? entry.width : null;
    const height = Number.isInteger(entry.height) && entry.height > 0 ? entry.height : null;
    return { ...entry, kind, width, height, src: entry.src || image.src, alt: entry.alt || image.alt };
  }

  function mediaClass(image) {
    const view = presentation(image);
    return `media-${view.kind}${view.kind === 'photo' && view.width && view.width < view.height ? ' media-portrait' : ''}${view.surface === 'dark' ? ' media-dark' : view.surface === 'light' ? ' media-light' : ''}`;
  }

  function picture(image) {
    const view = presentation(image);
    const source = view.src !== image.src ? view.src : image.thumbnail || image.src;
    const candidates = image.small ? ` srcset="${escape(image.small)} 640w, ${escape(source)} 1280w" sizes="auto, 100vw"` : '';
    return `<img src="${escape(source)}" alt="${escape(view.alt)}"${candidates}${view.width && view.height ? ` width="${view.width}" height="${view.height}"` : ''} loading="lazy" decoding="async">`;
  }

  function imageButton(image, index) {
    if (!image) return '';
    return `<button type="button" class="image-open ${mediaClass(image)}" data-image="${index}" aria-label="Open image: ${escape(image.caption || image.alt)}">
      ${picture(image)}
      <span class="image-affordance" aria-hidden="true">+</span>
    </button>`;
  }

  // Keep the two-panel thermal plot pannable on phones; the damage map fits in full.
  const strips = {
    'assets/brake-dr-20261005/slide32-image3.png': { kind: 'graphs', cut: 0.536 },
  };

  // Beside its text or sliding, a plot has its "+" under the picture. There the "+" itself is the button, clear of the part
  // that slides (.plot-strip), and the picture passes its clicks on to it: nothing hangs on how a browser treats clicks on a
  // part drawn outside a button's box.
  function plotFigure(image, index, slides) {
    const strip = slides && strips[image.src];
    return `<div class="image-open ${mediaClass(image)}">
      ${strip ? `<div class="plot-strip plot-strip-${strip.kind}" style="--cut:${strip.cut}">${picture(image)}</div>` : picture(image)}
      <button type="button" class="image-affordance" data-image="${index}" aria-label="Open image: ${escape(image.caption || image.alt)}">+</button>
    </div>`;
  }

  function mediaStyle(image) {
    const { width, height } = presentation(image);
    return width && height ? ` style="--media-ratio:${width / height}"` : '';
  }

  // A plot stands under its text at the page's width (chapter-wide). One up to about 1.5 times as wide as high fits the
  // figure column too, so a desktop window sets it beside the text (chapter-beside); one about twice as wide as high
  // would shrink past reading on a phone, so it slides there (chapter-slide). A 16:9 picture does neither.
  function chapterLayout(chapter) {
    if (chapter.image === null) return ' chapter-text-only';
    if (chapter.maps) return ' chapter-wide chapter-cases';
    const view = presentation(gallery[chapter.image]);
    const ratio = view.width / view.height;
    if (key === 'brakeSim' && chapter.id === 'decisions') return ' chapter-equation chapter-beside brake-figure';
    if (view.kind === 'diagram' && ratio > 3) return ' chapter-equation';
    if (!['plot', 'document'].includes(view.kind)) return '';
    return ` chapter-wide${ratio <= 1.5 ? ' chapter-beside' : ratio > 1.9 ? ' chapter-slide' : ''}`;
  }
  // Two results side by side (the brake rotor's strength, based on test-day results and on the worst case) and its worst-case fatigue life: their numbers in one table (an empty cell says nothing), then each result's maps.
  function casesTable({ caption, head, rows }) {
    return `<table class="cases-table" role="table"><caption class="sr-only">${escape(caption)}</caption>
      <thead role="rowgroup"><tr role="row">${head.map((text) => `<th scope="col" role="columnheader">${escape(text)}</th>`).join('')}</tr></thead>
      <tbody role="rowgroup">${rows.map(([name, ...cells]) => `<tr role="row"><th scope="row" role="rowheader">${escape(name)}</th>${cells.map((text, k) => !text ? '<td role="cell"></td>' : `<td role="cell"><span class="cases-name" aria-hidden="true">${escape(head[k + 1])}</span>${escape(text)}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
  }
  function chapterFigures(chapter) {
    if (chapter.image === null) return '';
    if (chapter.maps) return `<div class="chapter-sequence">${chapter.cases ? casesTable(chapter.cases) : ''}${chapter.maps.map(({ images: own, evidence, note }) =>
      `<figure class="chapter-figure"><div class="shot-pair">${own.map((index) => imageButton(gallery[index], index)).join('')}</div><figcaption><span class="evidence-type">${escape(evidence)}</span>${escape(note)}</figcaption></figure>`).join('')}</div>`;
    const image = gallery[chapter.image];
    const primary = `<figure class="chapter-figure ${mediaClass(image)}"${mediaStyle(image)}>${chapterImage(chapter)}<figcaption><span class="evidence-type">${escape(chapter.evidence)}</span>${escape(chapter.note)}</figcaption></figure>`;
    if (!chapter.pair) return primary;
    return `<div class="chapter-sequence">${primary}
      <figure class="chapter-figure"><div class="shot-pair">${chapter.pair.map(i => imageButton(gallery[i], i)).join('')}</div>
        <figcaption>${escape(chapter.pairCaption)}</figcaption></figure></div>`;
  }

  function chapterImage(chapter) {
    const layout = chapterLayout(chapter), slides = layout.includes('chapter-slide');
    return (slides || layout.includes('chapter-beside') ? plotFigure : imageButton)(gallery[chapter.image], chapter.image, slides);
  }

  function chapterRecords() {
    return editorial.chapters.filter(chapter => chapter.detailParagraphs?.length).map(chapter =>
      `<details class="chapter-record" id="record-chapter-${escape(chapter.id)}">
        <summary>${escape(chapter.title.replace(/\s+/g, ' ').trim())} — full account</summary>
        <div class="source-detail-body">${chapter.detailParagraphs.map(text => `<p>${escape(text)}</p>`).join('')}<a class="chapter-detail-link chapter-return" href="#${escape(chapter.id)}">${linkText('Back to chapter')} <span aria-hidden="true">↑</span><span class="sr-only">: ${escape(chapter.title)}</span></a></div>
      </details>`).join('');
  }

  // The underlined part of a link: its words, without the arrow.
  const linkText = (words) => `<span class="link-text">${words}</span>`;
  // A short phone label keeps the three reading shortcuts on one row.
  const jumpLabel = (full, short) => linkText(`<span class="jump-label-full">${full}</span><span class="jump-label-short">${short}</span>`);

  // The label breaks only after its slash. The number counts the homepage's projects; a page outside that list has none.
  const caseNumber = editorial.number ? `<span class="case-number">Case ${escape(editorial.number)} / ${number(availableKeys.filter((name) => editorials[name].number).length)}</span>` : '';
  const kicker = `<p class="hero-kicker eyebrow">${caseNumber}<span>${escape(editorial.label).replaceAll(' ', '&nbsp;').replace('/&nbsp;', '/ ')}</span></p>`;
  // In the three facts a number stays with its unit or noun, its pair, its range and its month ("18 s", "0.672 ± 0.063 N·m²",
  // "350–450°C", "under-15-second"), no line starts on a dash, and the last word keeps the one before it (if the two are
  // short enough for the narrowest column); a name ("Mk.7", "EL2") may end a line. Spans, so the text stays the stored one.
  const VALUE = /[A-Za-z]+\.?\d+|([A-Z][a-z]+ \d{4}(?![\d–-])|\(\w+ \d+%\)|[\w-]*\d[\w°]*(?:[–-][\w°]+)+|\w+ [=—]|\d(?:[\d.,]*\d)?(?:(?: (?:±|×|to|of) \d(?:[\d.,]*\d)?)+(?: [A-Za-z][^\s—]*)?| [A-Za-z][^\s—]*))| (?=.{3,20}$)([^\s—]+ [^\s—]+)$/g;
  const factText = (text) => escape(text).replace(VALUE, (found, value, end) => value || end ? `${end ? ' ' : ''}<span class="nowrap">${value || end}</span>` : found);
  // The three facts. A result that opens with its figure (the row's third entry) shows it large; it stays one sentence.
  const summaryRows = editorial.summary.map(([label, text, figure]) => {
    const words = figure ? `<span class="result-figure">${escape(figure)} </span>${factText(text.slice(figure.length + 1))}` : factText(text);
    return `<div><dt>${escape(label)}</dt><dd>${words}</dd></div>`;
  }).join('');

  // Native chapter links and retained-room history use the same disclosure.
  // Open ancestors before scrolling, including a freshly recreated iframe.
  function revealAnchor(value) {
    let id = String(value || '').replace(/^#/, '');
    try { id = decodeURIComponent(id); } catch {}
    const target = document.getElementById(id);
    if (!target || !root.contains(target)) return null;
    for (let node = target; node && node !== root; node = node.parentElement) {
      if (node.tagName === 'DETAILS') node.open = true;
    }
    return target;
  }
  window.addEventListener('case-reveal-anchor', event => revealAnchor(event.detail?.id));
  window.addEventListener('hashchange', () => {
    const target = revealAnchor(location.hash);
    if (target?.tagName === 'DETAILS') target.scrollIntoView({ behavior: 'instant', block: 'start' });
  });
  root.addEventListener('click', event => {
    if (event.defaultPrevented || event.button !== 0 || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    const link = event.target.closest?.('a[href^="#"]');
    if (link) revealAnchor(link.getAttribute('href'));
  });

  function originalDetails() {
    return (project.details || []).map((detail) => `<details>
      <summary>${escape(detail.title)}</summary>
      <div class="source-detail-body"><ul>${(detail.points || []).map((point) => `<li>${escape(point)}</li>`).join('')}</ul></div>
    </details>`).join('');
  }

  function sourceSpec() {
    if (!project.spec) return '';
    const meta = (project.spec.meta || []).map(([label, value]) => [label, value]);
    const stats = (project.spec.stats || []).map(([value, label]) => [label, value]);
    return `<dl class="source-spec">${[...meta, ...stats].map(([label, value]) => `<div><dt>${escape(label)}</dt><dd>${escape(value)}</dd></div>`).join('')}</dl>`;
  }

  function downloadLinks() {
    const downloads = [...(project.downloads || []), ...(editorial.downloads || [])];
    return downloads.length ? `<div class="project-downloads"><h3>Project files</h3>${downloads.map((download) =>
      `<a class="text-link" href="${escape(download.href)}" download>${linkText(escape(download.label))} <span aria-hidden="true">↓</span></a>`).join('')}</div>` : '';
  }

  function sourceLinks() {
    const sources = project.sources || [];
    return sources.length ? `<div class="project-downloads"><h3>Project sources</h3>${sources.map(source =>
      `<a class="text-link" href="${escape(source.href)}" target="_blank" rel="noopener">${linkText(escape(source.label))}<span class="sr-only"> (opens in a new tab)</span></a>`).join('')}</div>` : '';
  }

  // Items with a line drawing of their own (the brake rotor's versions) stand side by side, in order, between the terms before
  // and after them; a term may have small drawings under its words.
  function documentedDetails() {
    const drawn = ({ src, alt }) => `<img src="${escape(src)}" alt="${escape(alt)}" width="194" height="194" loading="lazy" decoding="async">`;
    const terms = (items) => (items.length ? `<dl class="documented-specs">${items.map((item) =>
      `<div><dt>${escape(item.label)}</dt><dd>${escape(item.value)}${item.drawings ? `<span class="version-small">${item.drawings.map(drawn).join('')}</span>` : ''}</dd></div>`).join('')}</dl>` : '');
    return (supplement.sections || []).map(({ id, title, items }) => {
      const first = items.findIndex((item) => item.drawing), row = items.filter((item) => item.drawing);
      const versions = row.length ? `<ol class="version-row">${row.map((item) =>
        `<li id="${escape(item.id)}">${drawn(item.drawing)}<div><p class="version-name">${escape(item.label)}</p><p>${escape(item.value)}</p></div></li>`).join('')}</ol>` : '';
      return `<details class="documented-detail" id="${escape(id)}">
      <summary>${escape(title)}</summary>
      <div class="source-detail-body">${row.length ? terms(items.slice(0, first)) + versions + terms(items.slice(first + row.length)) : terms(items)}</div>
    </details>`;
    }).join('');
  }

  function billOfMaterials() {
    const bom = supplement.bom;
    if (!bom?.rows?.length) return '';
    return `<section class="bom-section wrap" id="bom" aria-labelledby="bom-title">
      <div class="section-heading"><div><p class="eyebrow">Components & procurement</p><h2 id="bom-title">Bill of materials.</h2></div><p>${escape(bom.dateLabel)}</p></div>
      <p class="record-intro">${escape(bom.description)}</p>
      <details class="bom-details"><summary>View all ${bom.rows.length} line items <span aria-hidden="true">+</span></summary>
        <div class="bom-table-wrap" role="region" aria-label="Javelin bill of materials" tabindex="0"><table class="bom-table">
          <caption>${escape(bom.caption)}</caption><thead><tr><th scope="col">Item</th><th scope="col">Component / specification</th><th scope="col">Qty.</th><th scope="col">Order record</th></tr></thead>
          <tbody>${bom.rows.map((row, index) => `<tr><th scope="row">${number(index + 1)}</th><td><strong>${escape(row.component)}</strong>${row.note ? `<span>${escape(row.note)}</span>` : ''}</td><td>${escape(row.quantity)}</td><td>${escape(row.status)}</td></tr>`).join('')}</tbody>
        </table></div>
      </details>
    </section>`;
  }

  function designBrief() {
    if (!engineering) return '';
    return `<section class="design-brief wrap" id="brief" aria-labelledby="brief-title">
      <div><p class="eyebrow">The engineering problem</p><h2 id="brief-title">Design brief.</h2><p class="brief-goal">${escape(engineering.goal)}</p></div>
      <div class="brief-constraints"><h3>Working constraints</h3><ul>${engineering.constraints.map((constraint) => `<li>${escape(constraint)}</li>`).join('')}</ul></div>
    </section>`;
  }

  function requirementsReview() {
    if (!engineering?.checks?.length) return '';
    return `<section class="requirements-review wrap" id="verification" aria-labelledby="verification-title">
      <div class="section-heading"><h2 id="verification-title">Results.</h2></div>
      <div class="verification-table-wrap" role="region" aria-labelledby="verification-title"><table class="verification-table" role="table">
        <caption class="sr-only">Each project criterion, how it was checked, and the resulting evidence.</caption>
        <thead role="rowgroup"><tr role="row"><th scope="col" role="columnheader">Criterion</th><th scope="col" role="columnheader">Method / evidence</th><th scope="col" role="columnheader">Finding</th></tr></thead>
        <tbody role="rowgroup">${engineering.checks.map(([criterion, method, result, basis]) => `<tr role="row"><th scope="row" role="rowheader"><span class="verification-cell-label" aria-hidden="true">Criterion</span>${escape(criterion)}</th><td role="cell"><span class="verification-cell-label" aria-hidden="true">Method / evidence</span>${escape(method)}</td><td role="cell"><span class="verification-cell-label" aria-hidden="true">Finding</span><span class="evidence-basis">${escape(basis === 'DR design comparison' ? 'Design comparison' : basis)}</span>${escape(result)}</td></tr>`).join('')}</tbody>
      </table></div>
      <div class="iteration-takeaway"><h3>What the review changes</h3><p>${escape(engineering.iteration)}</p></div>
    </section>`;
  }

  // A tour project's first screen is its model tour (project-model-tour-20261205.js): the title
  // and the stage share it, and the tour plays once the arrival drawing has built the model. The
  // three facts follow as their own block, in larger type, just under the first screen (after the
  // tour in reading order, before the case study). ?story=classic keeps the pinned scroll story (a QA switch). Without
  // WebGL 2, with data saver on or on a device reporting under 2 GB, the same stage shows
  // the cover and the tour's steps as text, and the model is never requested.
  function tourFirstScreen() {
    const live = tourLive;
    return `<div class="case-tour-first">
    <section class="case-hero case-tour-hero" aria-labelledby="case-title">
      ${kicker}
      <div class="hero-heading">
        <h1 id="case-title">${escape(pageTitle(key))}</h1>
        <div class="hero-deck"><h2>${escape(editorial.deck)}</h2><p>${escape(editorial.description)}</p></div>
      </div>
      <nav class="case-reading-actions" aria-label="Choose how to explore this project">
        <a class="reading-primary" href="${engineering ? '#brief' : `#${escape(chapters[0].id)}`}">${jumpLabel('Read case study', 'Case study')} <span aria-hidden="true">↓</span></a>
        ${engineering?.checks?.length ? `<a href="#verification">${linkText('Results')} <span aria-hidden="true">↓</span></a>` : ''}
        <a href="#motion">${jumpLabel('Explore model', 'Model')} <span aria-hidden="true">↓</span></a>
      </nav>
    </section>
    <section class="case-tour" id="motion" aria-labelledby="tour-title" data-motion-project="${escape(key)}" data-tour="${escape(tourInfo.id)}" data-tour-steps="${tourInfo.steps}"${tourChapters ? ` data-tour-chapters="${tourChapters.length}"` : ''}>
      <h2 id="tour-title" class="sr-only">${escape(project.title)}, in motion</h2>
      <div class="tour-frame">
        <div class="tour-stage">
          <div class="case-animation-host" data-motion-live="true" data-tour="${escape(tourInfo.id)}" data-tour-steps="${tourInfo.steps}" data-tour-mode="${live ? 'live' : 'static'}" data-project="${escape(key)}" data-preview-title="${escape(project.title)}" role="group" aria-labelledby="tour-title" aria-describedby="tour-instructions">
            <div class="card-media"${drawArrival ? ' data-arrival="pending"' : ''}><img src="${escape(cover.src)}"${cover.srcset ? ` srcset="${escape(cover.srcset)}" sizes="${escape(coverSizes)}"` : ''} alt="${escape(cover.alt || project.title)}" width="${cover.width || 1800}" height="${cover.height || 1200}" loading="eager" decoding="async" fetchpriority="high"></div>
          </div>
        </div>
        <div class="tour-caption" aria-hidden="true"></div>
        <svg class="tour-overlay" aria-hidden="true" focusable="false"></svg>
      </div>
      <div class="tour-controls" role="group" aria-label="Model tour"></div>
      <p id="tour-instructions" class="sr-only">${live ? `A self-running tour of the ${escape(tourInfo.subject)} model in ${tourLength}.` : `The ${tourStepsWord} steps of the ${escape(tourInfo.subject)} model${tourChapters ? ', in two chapters,' : ''} are listed below.`}</p>
      <ol class="tour-beats" aria-label="The tour, step by step"></ol>
    </section>
    <dl class="case-summary case-tour-facts" aria-label="Case study in 30 seconds">${summaryRows}</dl>
    </div>`;
  }

  // Sizes the tour's stage so the title, the stage and its controls fill the first screen (the
  // three facts start just below it: any height the stage cannot take, past its cap, is left
  // as space above them, --tour-facts-space), then frames the cover (and its arrival drawing) in it: the model's
  // footprint in the 3:2 cover is scaled to fill the stage calmly. The live camera's frame 0
  // reproduces this transform (data-tour-fit), so drawing, cover and model register. Runs
  // before the first paint (render is held for this page's deferred scripts) and on resize.
  // Same formula as homeFit() in project-model-tour-20261205.js (checked by its test).
  const TOUR_FOOTPRINT = tourInfo ? tourInfo.footprint : TOUR_PROJECTS.steering.footprint;
  function tourHomeFit(width, height, footprint = TOUR_FOOTPRINT, fill = 0.86, maxScale = 1.6, aspect = 1.5) {
    if (!(width > 0) || !(height > 0)) return { s: 1, tx: 0, ty: 0 };
    const frameHeight = Math.min(width / aspect, height), frameWidth = frameHeight * aspect;
    const left = (width - frameWidth) / 2, top = (height - frameHeight) / 2;
    const boxW = (footprint.x1 - footprint.x0) * frameWidth, boxH = (footprint.y1 - footprint.y0) * frameHeight;
    const s = Math.max(1, Math.min(maxScale, fill * height / boxH, 0.9 * width / boxW));
    const cx = left + (footprint.x0 + footprint.x1) / 2 * frameWidth, cy = top + (footprint.y0 + footprint.y1) / 2 * frameHeight;
    const round = (value) => Math.round(value * 100) / 100;
    return { s: Math.round(s * 1e4) / 1e4, tx: round(width / 2 - s * cx), ty: round(height / 2 - s * cy) };
  }
  function layoutTour() {
    const first = root.querySelector('.case-tour-first'), stage = first?.querySelector('.tour-stage');
    if (!stage || typeof stage.getBoundingClientRect !== 'function') return;
    try {
      // The whole tour section: its controls (hidden in the static state) and its sr-only steps.
      const tour = first.querySelector('.case-tour');
      const narrow = innerWidth < 900 || innerWidth / innerHeight <= .8;
      const [low, high] = narrow ? [250, 720] : [340, 960];
      const before = stage.getBoundingClientRect().height;
      const bottom = tour.getBoundingClientRect().bottom + (window.scrollY || 0);
      const height = Math.round(Math.max(low, Math.min(high, before + (innerHeight - (narrow ? 10 : 14)) - bottom)));
      first.style.setProperty('--tour-stage-h', `${height}px`);
      const end = tour.getBoundingClientRect().bottom + (window.scrollY || 0);
      first.style.setProperty('--tour-facts-space', `${Math.max(0, Math.round(innerHeight - end))}px`);
      const box = stage.getBoundingClientRect();
      const fit = tourHomeFit(box.width, box.height);
      // guides-20261222: a model that fills its footprint (solid) stands clear of the words beside it. In a window nearly as high as
      // wide the last step's words ran over it; there the whole home framing (cover, drawing, model) goes right, 8 px past their box.
      // Where no tour runs (no WebGL) no words stand there, and the cover stays in the middle.
      const words = narrow ? null : first.querySelector('.tour-caption')?.getBoundingClientRect();
      if (words?.width && tourInfo.solid && tourLive) {
        const edge = box.width / 2 - (TOUR_FOOTPRINT.x1 - TOUR_FOOTPRINT.x0) / 2 * Math.min(box.width, box.height * 1.5) * fit.s;
        fit.tx = Math.round((fit.tx + Math.max(0, words.right + 8 - box.left - edge)) * 100) / 100;
      }
      stage.style.setProperty('--tour-fit', `translate(${fit.tx}px, ${fit.ty}px) scale(${fit.s})`);
      stage.dataset.tourFit = `${fit.s} ${fit.tx} ${fit.ty}`;
      window.dispatchEvent(new CustomEvent('case-tour-layout'));
    } catch (error) { console.warn('[case-tour] Layout unavailable.', error); }
  }

  root.innerHTML = `<article>
    ${tourKey ? tourFirstScreen() : `<section class="case-hero wrap" aria-labelledby="case-title">
      ${kicker}
      <div class="hero-heading">
        <h1 id="case-title">${escape(pageTitle(key))}</h1>
        <div class="hero-deck"><h2>${escape(editorial.deck)}</h2><p>${escape(editorial.description)}</p></div>
      </div>
      <nav class="case-reading-actions" aria-label="Choose how to explore this project">
        <a class="reading-primary" href="${engineering ? '#brief' : `#${escape(chapters[0].id)}`}">${jumpLabel('Read case study', 'Case study')} <span aria-hidden="true">↓</span></a>
        ${engineering?.checks?.length ? `<a href="#verification">${linkText('Results')} <span aria-hidden="true">↓</span></a>` : ''}
        <a href="#motion">${jumpLabel('Explore model', 'Model')} <span aria-hidden="true">↓</span></a>
      </nav>
      <dl class="case-summary" aria-label="Case study in 30 seconds">${summaryRows}</dl>
    </section>
      <section class="case-motion-story" id="motion" aria-labelledby="preview-title" data-motion-project="${escape(key)}">
      <div class="case-motion-pin"><svg class="motion-leader" aria-hidden="true"><defs><marker id="motion-arrow" viewBox="0 0 8 8" refX="6" refY="4" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M1 1 L6 4 L1 7"/></marker></defs><g class="motion-leader-live"><path class="motion-leader-halo" pathLength="1"/><path class="motion-leader-line" pathLength="1" marker-end="url(#motion-arrow)"/><circle class="motion-leader-target" r="2.5"/></g></svg>
      <div class="motion-story-heading"><p class="eyebrow">${escape(project.title)} <span aria-hidden="true"> / </span> In motion</p><a class="motion-skip" href="#brief">${linkText('The design story')} <span aria-hidden="true">↓</span></a></div>
      <div class="case-preview-layout">
        <figure class="case-preview-figure">
          <div class="case-animation-host" data-motion-live="${liveModel}" data-scroll-driven="true" data-project="${escape(key)}" data-preview-title="${escape(project.title)}" data-preview-instructions="preview-instructions" role="group" aria-labelledby="preview-title">
            <div class="card-media"${drawArrival ? ' data-arrival="pending"' : ''}><img src="${escape(cover.src)}"${cover.srcset ? ` srcset="${escape(cover.srcset)}" sizes="${escape(coverSizes)}"` : ''} alt="${escape(cover.alt || project.title)}" width="${cover.width || 1800}" height="${cover.height || 1200}" loading="eager" decoding="async" fetchpriority="high"></div>
          </div>
          <figcaption class="cover-caption"><span>${escape(cover.caption || 'Explore the project model and its motion.')}</span><span class="eyebrow">Interactive project model</span></figcaption>
        </figure>
        <aside class="preview-introduction motion-notes" aria-label="Animation notes"><p class="eyebrow motion-step-count">01 / 04</p><h2 id="preview-title">Take a closer look.</h2><p class="motion-note-body">${escape(cover.caption || editorial.deck)}</p><p class="motion-evidence-note"></p></aside>
      </div>
      <p class="motion-scroll-cue" aria-hidden="true">Scroll to explore <span>↓</span></p>
      <div class="motion-story-footer"><p id="preview-instructions" class="sr-only">${previewInstructions}</p><div class="motion-step-buttons" role="group" aria-label="Animation stages"></div><div class="motion-story-timeline"><label class="sr-only" for="motion-story-progress">Animation progress</label><input type="range" id="motion-story-progress" min="0" max="1000" step="1" value="0" aria-describedby="preview-instructions"><output for="motion-story-progress">0%</output></div><div class="preview-links">${liveModel ? '<button type="button" class="text-link motion-explore" aria-pressed="false"><span class="link-text">Explore freely</span></button>' : `<a class="text-link" href="${studioURL}">${linkText('Explore in 3D')}</a>`}</div></div>
      </div></section>`}
    <nav class="chapter-nav" aria-label="Case study sections"><div class="chapter-nav-inner wrap">
      <a href="#motion">Motion</a>${engineering ? '<a href="#brief">Brief</a>' : ''}${editorial.chapters.map((chapter, index) => `<a href="#${escape(chapter.id)}"><span class="mono">${number(index + 1)}</span>${escape(chapter.label)}</a>`).join('')}
      ${engineering?.checks?.length ? '<a href="#verification">Results</a>' : ''}
      ${archive.length ? '<a href="#evidence">Image archive</a>' : ''}${supplement.bom ? '<a href="#bom">BOM</a>' : ''}<a href="#record">Technical record</a>
    </div></nav>
    ${designBrief()}
    <div class="wrap">${chapters.map((chapter, index) => `<section class="chapter${chapterLayout(chapter)}" id="${escape(chapter.id)}" aria-labelledby="${escape(chapter.id)}-title">
      <div class="chapter-copy"><p class="eyebrow">${number(index + 1)} / ${escape(chapter.label)}</p><h2 id="${escape(chapter.id)}-title">${escape(chapter.title)}</h2>${chapter.paragraphs.map((text, paragraphIndex) => `<p${paragraphIndex === 0 ? ' class="chapter-lead"' : ''}>${escape(text)}</p>`).join('')}${chapter.detailParagraphs?.length ? `<a class="chapter-detail-link" href="#record-chapter-${escape(chapter.id)}">${linkText('Full engineering detail')} <span aria-hidden="true">↓</span><span class="sr-only">: ${escape(chapter.title)}</span></a>` : ''}</div>
      ${chapterFigures(chapter)}
    </section>`).join('')}</div>
    ${requirementsReview()}
    ${archive.length ? `<section class="evidence-section wrap" id="evidence" aria-labelledby="evidence-title">
      <div class="section-heading"><div><p class="eyebrow">The project images</p><h2 id="evidence-title">A closer look.</h2></div><p>${archive.length} more image${archive.length === 1 ? '. Open it' : 's. Open any'} to browse all ${gallery.length}.</p></div>
      <div class="gallery-grid">${archive.map(({ image, index }) => `<figure class="gallery-item ${mediaClass(image)}"${mediaStyle(image)}>${imageButton(image, index)}<figcaption><span class="mono">${number(index + 1)}</span><span>${escape(image.caption || image.alt)}</span></figcaption></figure>`).join('')}</div>
    </section>` : ''}
    ${billOfMaterials()}
    <section class="record-section wrap" id="record" aria-labelledby="record-title">
      <div class="section-heading"><div><p class="eyebrow">For the technical conversation</p><h2 id="record-title">The engineering record.</h2></div></div>
      <p class="record-intro">Original project notes, methods, and results.${editorial.recordNote ? ` ${escape(editorial.recordNote)}` : ''}</p>
      <div class="record-layout"><aside aria-label="Project tools and context"><h3>Tools & methods</h3><ul class="tool-list">${(project.tools || []).map((tool) => `<li>${escape(tool)}</li>`).join('')}</ul>${sourceSpec()}${downloadLinks()}${sourceLinks()}</aside>
        <div class="source-details">${key === 'brakeSim' ? '<p class="record-intro">The full accounts below describe the design review version of the rotor, with its own figures.</p>' : ''}${chapterRecords()}${documentedDetails()}<details><summary>Project overview & highlights</summary><div class="source-detail-body"><p>${escape(project.summary)}</p><ul>${(project.highlights || []).map((item) => `<li>${escape(item)}</li>`).join('')}</ul></div></details>${originalDetails()}</div>
      </div>
    </section>
    <section class="next-section" aria-label="Continue exploring"><div class="next-inner wrap">
      <a class="next-link" href="${casePage}?project=${encodeURIComponent(nextKey)}">
        <span class="next-copy"><span class="eyebrow">Next case / ${escape(next.number)}</span><span class="next-title"><span class="next-name">${escape(pageTitle(nextKey))}</span></span></span>
        <span class="next-cover"${nextStyle}><img src="${escape(nextCover.src)}" srcset="${escape(nextCover.srcset)}" sizes="(max-width: 700px) calc(${nextZoom} * (100vw - 40px)), calc(${nextZoom} * min(44vw, 620px))" width="1800" height="1200" alt="" loading="lazy" decoding="async"></span>
      </a>
      <p class="case-contact"><a href="mailto:kwu@olin.edu">${linkText('kwu@olin.edu')}</a><span aria-hidden="true">·</span><a href="https://www.linkedin.com/in/kefan-wu-olin/" target="_blank" rel="noreferrer">${linkText('LinkedIn')}<span class="sr-only"> (opens in a new tab)</span></a><span aria-hidden="true">·</span><a href="${escape(resumeHref)}" target="_blank" rel="noopener">${linkText('Resume (PDF)')}<span class="sr-only"> (opens in a new tab)</span></a></p>
      <div class="studio-invitation"><h3>${studioMode ? 'Walk the hall.' : 'Explore the hardware.'}</h3><p>${inStudioFrame ? 'Return to the hall to explore more engineering projects.' : studioMode || project.noStudio ? 'Play the games built from these projects.' : 'Rotate the model and control its motion in 3D.'}</p><a class="text-link" href="${studioURL}">${linkText(`${studioLabel} Project Arcade`)} <span aria-hidden="true">→</span></a></div>
    </div></section>
  </article>`;
  if (!tourCover(key)) resolveCover().then(refineCover);
  if (tourKey) {
    layoutTour();
    let frame = 0, width = innerWidth, height = innerHeight;
    // A phone's address bar changes the height as it scrolls: only a width change or a
    // large height change (rotation, a resized window) re-lays the first screen.
    window.addEventListener('resize', () => {
      if (innerWidth === width && Math.abs(innerHeight - height) < 140) return;
      width = innerWidth; height = innerHeight;
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(layoutTour);
    });
    // (a tour made after the first release names its own day: TOUR_PROJECTS' module)
    // The engine and the project's tour data together (the engine mounts the section once both are in).
    // (a tour made after the first release names its own day: TOUR_PROJECTS' module)
    Promise.all([import('./project-model-tour-20261221.js'), import(`./project-model-tour-${tourKey}-${tourInfo.module || '20261221'}.js`)])
      .catch((error) => { if (typeof navigator !== 'undefined') console.warn('[case-tour] The tour module did not load; the cover stays.', error); });
  }
  if (drawArrival) {
    const host = root.querySelector('.case-animation-host');
    try { holdForDrawing(host); } catch (error) { dropArrival(host, error); }
  }
  announceReady();

  function dropArrival(host, error) {
    console.warn('[case-arrival] Drawing unavailable; showing the cover.', error);
    const media = host?.querySelector('.card-media');
    media?.querySelectorAll('.case-drawing').forEach((node) => node.remove());
    if (media) delete media.dataset.arrival;
    const poster = media?.querySelector(':scope > img');
    ['opacity', 'filter', 'transition'].forEach((name) => poster?.style.removeProperty(name));
    window.__caseArrival = { getState: () => ({ key, mode: 'frames', phase: 'off', reason: 'drawing unavailable' }) };
    host?.dispatchEvent(new CustomEvent('case-arrival-end'));
  }

  // The drawing is a module of its own, so none of its bytes sit on the path to
  // this stage. Until it claims the stage this keeps the print's promises: at most
  // PRINT_HOLD ms on screen after the cover decodes ('late'), and a cover that has
  // not decoded when the model is ready or by COVER_CAP never holds the stage
  // ('cover late'); intent on the stage or a morph gives the cover back at once, a
  // hidden tab, reduced motion or a module that cannot load gives it back without motion.
  function holdForDrawing(host) {
    const media = host.querySelector('.card-media'), poster = media.querySelector(':scope > img');
    const events = new AbortController();
    const on = (node, type, listener) => node.addEventListener(type, listener, { signal: events.signal });
    let left = PRINT_HOLD, from = null, timer = 0, coverTimer = 0, onScreen = false, done = false, claimed = false, tap = null;
    let decoded = poster.complete && poster.naturalWidth > 0;
    media.dataset.arrival = 'held';
    // Inline, and without the 3D page's poster transition: the print moves to
    // the paper in one frame.
    poster.style.transition = 'none';
    poster.style.opacity = '.18';
    poster.style.filter = 'grayscale(1)';
    window.__caseArrival = { getState: () => ({ key, mode: 'frames', phase: done ? 'off' : 'held', reason: '' }) };
    const clock = () => {
      if (from !== null) { left -= performance.now() - from; from = null; }
      clearTimeout(timer); timer = 0;
      if (done || !decoded || !onScreen || document.hidden) return;
      from = performance.now();
      timer = setTimeout(() => giveBack('late'), Math.max(0, left));
    };
    const stop = () => { done = true; clock(); clearTimeout(coverTimer); events.abort(); visibility.disconnect(); };
    function giveBack(why, ms = 150) {
      if (done) return;
      stop();
      delete media.dataset.arrival;
      poster.style.removeProperty('opacity');
      poster.style.removeProperty('filter');
      requestAnimationFrame(() => poster.style.removeProperty('transition'));
      window.__caseArrival = { getState: () => ({ key, mode: 'frames', phase: 'off', reason: why }) };
      const end = () => host.dispatchEvent(new CustomEvent('case-arrival-end'));
      if (ms && !reducedMotion?.matches) poster.animate([{ opacity: .18, filter: 'grayscale(1)' }, { opacity: 1, filter: 'grayscale(0)' }], { duration: ms, easing: 'ease-out' }).finished.then(end, end);
      else end();
    }
    const visibility = new IntersectionObserver((entries) => { const entry = entries[entries.length - 1]; onScreen = entry.isIntersecting && entry.intersectionRatio > 0; clock(); });
    visibility.observe(media);
    on(host, 'case-motion-request', (event) => { if (Number(event.detail?.progress) > .01) giveBack('interrupted'); });
    on(host, 'case-motion-mode', (event) => { if (event.detail?.free) giveBack('interrupted'); });
    on(host, 'keydown', () => giveBack('interrupted'));
    on(media, 'pointerdown', (event) => {
      if (!event.pointerType || event.pointerType === 'mouse') giveBack('interrupted');
      else tap = event.isPrimary ? { id: event.pointerId, x: event.clientX, y: event.clientY } : null;
    });
    on(media, 'pointercancel', () => { tap = null; });
    on(media, 'pointerup', (event) => {
      if (tap?.id === event.pointerId && Math.hypot(event.clientX - tap.x, event.clientY - tap.y) <= 10) giveBack('interrupted');
      tap = null;
    });
    on(document, 'visibilitychange', () => { if (document.hidden) giveBack('interrupted', 0); else clock(); });
    if (reducedMotion?.addEventListener) on(reducedMotion, 'change', () => { if (reducedMotion.matches) giveBack('reduced motion', 0); });
    on(window, 'kw-vt-morph', () => giveBack('morph'));
    on(host, 'case-model-ready', () => { if (!decoded) giveBack('cover late', 0); });
    if (!decoded) {
      coverTimer = setTimeout(() => { if (!decoded) giveBack('cover late', 0); }, Math.max(0, COVER_CAP - sinceResponse()));
      const onDecoded = () => { decoded = true; clock(); };
      poster.addEventListener('load', onDecoded, { once: true });
      poster.addEventListener('error', onDecoded, { once: true });
    }
    import('./project-motion-arrival.js?v=guard-20270120').then(({ frameArrival }) => {
      if (done) return;
      claimed = true;
      stop();
      frameArrival({ key, host, media, poster, holdLeft: Math.max(0, left), reducedMotion });
    }).catch((error) => {
      if (done && !claimed) return;
      if (!done) stop();
      dropArrival(host, error);
    });
  }

  // Failed assets retain a readable caption and a working original-image link.
  root.addEventListener('error', (event) => {
    if (!(event.target instanceof HTMLImageElement)) return;
    if (event.target.closest('.case-animation-host')) return;
    // The next project's cover is decoration inside a link that names it: without it, the name stands alone.
    if (event.target.closest('.next-cover')) { event.target.closest('.next-cover').remove(); return; }
    const fallback = document.createElement('span');
    fallback.className = 'image-unavailable';
    fallback.textContent = 'Image preview unavailable. Open original.';
    event.target.replaceWith(fallback);
  }, true);

  const dialog = document.getElementById('case-lightbox');
  const stage = document.getElementById('lightbox-stage');
  const closeButton = document.getElementById('lightbox-close');
  const panHint = document.getElementById('lightbox-pan-hint');
  const panLayout = window.matchMedia?.('(max-width: 700px) and (orientation: portrait)');
  const coarsePointer = window.matchMedia?.('(pointer: coarse)');
  let imageIndex = 0;
  let opener = null;

  // A figure that slides sideways is a named region in the tab order: the arrow keys move it.
  function setPanRegion(element, label) {
    if (label) {
      element.tabIndex = 0;
      element.setAttribute('role', 'region');
      element.setAttribute('aria-label', label);
    } else {
      element.removeAttribute('tabindex');
      element.removeAttribute('role');
      element.removeAttribute('aria-label');
    }
  }

  // Portrait phones draw wide figures at stage height in a sideways-scrolling
  // stage instead of shrinking them to a strip. Image pixels stay untouched.
  function updatePan() {
    const image = stage.querySelector('img');
    const pannable = !!(image && panLayout?.matches && ['plot', 'document', 'diagram'].includes(stage.dataset.mediaKind) &&
      stage.scrollWidth > stage.clientWidth + 1);
    stage.dataset.pan = String(pannable);
    if (panHint) {
      panHint.hidden = !pannable;
      if (pannable) panHint.innerHTML = `${coarsePointer?.matches ? 'Swipe' : 'Scroll sideways'} to pan <span aria-hidden="true">↔</span>`;
    }
    setPanRegion(stage, pannable && 'Enlarged image. Scroll sideways to pan.');
  }

  // The plots that slide in the page itself (.plot-strip in case-study.css): regions only while there is more to see.
  let stripMoved = -Infinity;
  const stripSizes = window.ResizeObserver && new ResizeObserver((entries) => entries.forEach(({ target }) => {
    const { caption, alt } = images[target.parentElement.querySelector('[data-image]').dataset.image];
    setPanRegion(target, target.scrollWidth > target.clientWidth + 1 && `${caption || alt}. Scroll sideways to pan.`);
  }));
  root.querySelectorAll('.plot-strip').forEach((strip) => {
    strip.addEventListener('scroll', () => { stripMoved = performance.now(); }, { passive: true });
    stripSizes?.observe(strip);
  });

  function showImage(index) {
    imageIndex = (index + images.length) % images.length;
    const item = images[imageIndex];
    const view = presentation(item);
    const img = new Image();
    img.alt = view.alt;
    img.decoding = 'async';
    // Replacing the element prevents a late load from a previous selection
    // painting the wrong source under the new caption during rapid navigation.
    img.addEventListener('error', () => {
      if (!img.isConnected) return;
      const text = document.createElement('p');
      text.className = 'image-unavailable';
      text.textContent = 'This image could not load. Try the original link below.';
      img.replaceWith(text);
    });
    img.addEventListener('load', () => {
      if (!img.isConnected) return;
      // Never draw a panned figure beyond its own pixel height.
      stage.style.setProperty('--pan-height', `${img.naturalHeight}px`);
      updatePan();
      stage.scrollLeft = 0;
    });
    stage.dataset.mediaKind = view.kind;
    stage.dataset.mediaSurface = view.surface || (view.kind === 'photo' ? 'dark' : 'light');
    stage.replaceChildren(img);
    updatePan();
    img.src = view.src;
    document.getElementById('lightbox-title').textContent = item.caption || item.alt;
    document.getElementById('lightbox-counter').textContent = `${number(imageIndex + 1)} / ${number(images.length)}`;
    const original = document.getElementById('lightbox-original');
    original.href = item.src;
    original.innerHTML = `${escape(view.originalLabel || 'Original')}<span class="sr-only"> (opens in a new tab)</span>`;
  }

  root.addEventListener('click', (event) => {
    const trigger = event.target.closest('[data-image]') || event.target.closest('.image-open')?.querySelector('[data-image]');
    if (!trigger) return;
    if (event.target.closest('.plot-strip') && performance.now() - stripMoved < 300) return; // the touch that stops a sliding plot is not a tap on it
    const index = Number(trigger.dataset.image);
    if (!images[index]) return;
    if (typeof dialog.showModal !== 'function') {
      location.href = presentation(images[index]).src;
      return;
    }
    opener = trigger;
    showImage(index);
    document.body.classList.add('lightbox-open');
    window.cardExplosions?.resetAll(true);
    dialog.showModal();
    window.dispatchEvent(new CustomEvent('case-lightbox-state', { detail: { open: true } }));
    closeButton.focus({ preventScroll: true });
  });

  closeButton.addEventListener('click', () => dialog.close());
  document.getElementById('lightbox-prev').addEventListener('click', () => showImage(imageIndex - 1));
  document.getElementById('lightbox-next').addEventListener('click', () => showImage(imageIndex + 1));
  dialog.addEventListener('keydown', (event) => {
    if (event.key === 'Tab') {
      const controls = [...dialog.querySelectorAll('button:not([disabled]), a[href]')];
      const first = controls[0];
      const last = controls[controls.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
      return;
    }
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    // A focused panning stage keeps its native sideways keyboard scrolling.
    if (event.target === stage && stage.dataset.pan === 'true' && ['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
    const target = { ArrowLeft: imageIndex - 1, ArrowRight: imageIndex + 1, Home: 0, End: images.length - 1 }[event.key];
    if (target === undefined) return;
    event.preventDefault();
    showImage(target);
  });
  dialog.addEventListener('click', (event) => {
    if (event.target !== dialog) return;
    const bounds = dialog.getBoundingClientRect();
    if (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom) dialog.close();
  });
  window.addEventListener('resize', () => { if (dialog.open) updatePan(); });
  dialog.addEventListener('close', () => {
    document.body.classList.remove('lightbox-open');
    stage.replaceChildren();
    updatePan();
    window.dispatchEvent(new CustomEvent('case-lightbox-state', { detail: { open: false } }));
    if (opener?.isConnected) opener.focus({ preventScroll: true });
  });

  // No continuous animation loop. The observer only updates section navigation.
  if ('IntersectionObserver' in window) {
    const nav = document.querySelector('.chapter-nav-inner');
    const sectionLinks = [...document.querySelectorAll('.chapter-nav a')];
    const visibleSections = new Set();
    const sections = sectionLinks.map((link) => document.getElementById(link.hash.slice(1)));
    const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    let observer;
    let currentLink = null;
    // The phone navigation scrolls sideways: fade only the edges that hide
    // links, and keep the current section's link centred in view.
    const markOverflow = () => {
      const max = nav.scrollWidth - nav.clientWidth;
      const edges = max > 1 ? [nav.scrollLeft > 1 ? 'start' : '', nav.scrollLeft < max - 1 ? 'end' : ''].filter(Boolean).join(' ') : '';
      if (edges) nav.dataset.overflow = edges;
      else delete nav.dataset.overflow;
    };
    const centreLink = (link) => {
      const max = nav.scrollWidth - nav.clientWidth;
      if (max <= 1) return;
      const navBox = nav.getBoundingClientRect();
      const linkBox = link.getBoundingClientRect();
      const left = nav.scrollLeft + linkBox.left - navBox.left - (navBox.width - linkBox.width) / 2;
      nav.scrollTo({ left: Math.max(0, Math.min(max, left)), behavior: reducedMotion?.matches ? 'auto' : 'smooth' });
    };
    const configure = () => {
      observer?.disconnect();
      visibleSections.clear();
      const marker = Math.round(innerHeight * .4);
      observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => entry.isIntersecting ? visibleSections.add(entry.target) : visibleSections.delete(entry.target));
      const current = sections.find((section) => visibleSections.has(section));
      sectionLinks.forEach((link) => {
        if (current && link.hash === `#${current.id}`) link.setAttribute('aria-current', 'location');
        else link.removeAttribute('aria-current');
      });
      const active = current ? sectionLinks.find((link) => link.hash === `#${current.id}`) : null;
      if (nav && active && active !== currentLink) centreLink(active);
      currentLink = active || currentLink;
      }, { rootMargin: `-${marker}px 0px -${Math.max(0, innerHeight - marker - 2)}px 0px`, threshold: 0 });
      sections.forEach((section) => observer.observe(section));
      if (nav) markOverflow();
    };
    nav?.addEventListener('scroll', markOverflow, { passive: true });
    if (nav) document.fonts?.ready.then(markOverflow);
    let resizeFrame = 0;
    window.addEventListener('resize', () => {
      cancelAnimationFrame(resizeFrame);
      resizeFrame = requestAnimationFrame(configure);
    });
    configure();
  }

  // Dynamic content must honor a shared chapter URL after the sections exist.
  const hashTarget = revealAnchor(location.hash);
  if (hashTarget && root.contains(hashTarget)) {
    const requestedHash = location.hash;
    requestAnimationFrame(() => {
      if (location.hash === requestedHash && !root.querySelector('.case-motion-story[data-user-seeking="true"]')) {
        hashTarget.scrollIntoView({ behavior: 'instant' });
      }
    });
  }
})();
