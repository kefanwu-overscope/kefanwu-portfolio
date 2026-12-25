/* The practice clip is independent of the model renderer. Load after case-study.js. */
(() => {
  'use strict';
  const project = new URLSearchParams(location.search).get('project') ||
    (document.body.dataset.caseMode === 'studio' ? location.hash.slice(1) : '');
  if (project !== 'ftc') return;

  const assets = 'assets/ftc-practice-20270102/';
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const connection = navigator.connection;
  const posterOnly = () => motion.matches || !!connection?.saveData;

  function mount() {
    const existing = document.querySelector('#mechanisms .chapter-figure');
    if (!existing || document.querySelector('.ftc-practice')) return;
    const sequence = existing.parentElement.classList.contains('chapter-sequence')
      ? existing.parentElement : document.createElement('div');
    if (!sequence.isConnected) {
      sequence.className = 'chapter-sequence ftc-practice-sequence';
      existing.before(sequence);
      sequence.append(existing);
    }
    const figure = document.createElement('figure');
    figure.className = 'chapter-figure ftc-practice';
    figure.innerHTML = '<div class="ftc-practice-frame">' +
      '<video id="ftc-practice-video" width="1280" height="720" preload="none" muted playsinline aria-label="FTC robot autonomous practice run" aria-describedby="ftc-practice-caption"></video>' +
      '</div><div class="ftc-practice-controls">' +
      '<button class="ftc-practice-toggle" type="button" aria-controls="ftc-practice-video">Play<span class="ftc-practice-sr"> practice video</span></button>' +
      '<span class="ftc-practice-status" role="status" aria-live="polite">Muted · 25 seconds</span>' +
      '</div><figcaption id="ftc-practice-caption">Autonomous run: six cones in about 25 seconds.</figcaption>';
    sequence.append(figure);

    const video = figure.querySelector('video');
    const button = figure.querySelector('button');
    const status = figure.querySelector('.ftc-practice-status');
    let near = false;
    let ratio = 0;
    let loaded = false;
    let pending = false;
    let completed = false;
    let blockAutomatic = false;
    let automaticAttempted = false;
    let pageActive = !document.hidden;
    let request = 0;
    video.muted = true;
    video.defaultMuted = true;

    function label() {
      button.replaceChildren(document.createTextNode(!video.paused ? 'Pause' : completed ? 'Replay' : 'Play'));
      const suffix = document.createElement('span');
      suffix.className = 'ftc-practice-sr';
      suffix.textContent = ' practice video';
      button.append(suffix);
    }
    function poster() {
      if (!video.hasAttribute('poster')) video.poster = assets + 'poster.webp';
    }
    function load() {
      if (posterOnly() || loaded) return;
      poster();
      loaded = true;
      video.src = assets + 'practice.mp4';
      video.preload = 'auto';
      video.load();
    }
    function pause() {
      request++;
      pending = false;
      video.pause();
      label();
    }
    async function play(user) {
      if (posterOnly() || !pageActive || pending || (!user && (ratio < .5 || completed || blockAutomatic || automaticAttempted))) return;
      load();
      // One automatic start per page visit. Re-entry after a pause stays manual.
      automaticAttempted = true;
      if (user) {
        blockAutomatic = false;
        if (completed || video.ended) video.currentTime = 0;
        completed = false;
      }
      const token = ++request;
      pending = true;
      try {
        await video.play();
        if (token !== request) return;
        status.textContent = 'Muted · 25 seconds';
      } catch (error) {
        if (token !== request) return;
        // A blocked autoplay leaves a normal, keyboard-operable Play button.
        if (error.name !== 'AbortError') {
          blockAutomatic = true;
          status.textContent = 'Press play to watch.';
        }
      } finally {
        if (token === request) pending = false;
        label();
      }
    }
    function visibility() {
      if (!pageActive || ratio < .5 || posterOnly()) pause();
      else if (!completed && !blockAutomatic && !automaticAttempted && video.paused) void play(false);
    }
    function policy() {
      button.hidden = posterOnly();
      if (posterOnly()) {
        pause();
        status.textContent = 'Still image';
        if (loaded) {
          video.removeAttribute('src');
          video.preload = 'none';
          video.load();
          loaded = false;
        }
      } else {
        status.textContent = 'Muted · 25 seconds';
        if (near) load();
        visibility();
      }
    }
    button.addEventListener('click', () => {
      if (posterOnly()) return;
      if (!video.paused || pending) {
        blockAutomatic = true;
        pause();
      } else void play(true);
    });
    video.addEventListener('play', label);
    video.addEventListener('pause', label);
    video.addEventListener('ended', () => {
      completed = true;
      blockAutomatic = true;
      label();
    });
    video.addEventListener('error', () => {
      blockAutomatic = true;
      pause();
      status.textContent = 'Video unavailable.';
    });
    document.addEventListener('visibilitychange', () => {
      pageActive = !document.hidden;
      visibility();
    });
    window.addEventListener('pagehide', () => { pageActive = false; pause(); });
    window.addEventListener('pageshow', () => { pageActive = !document.hidden; visibility(); });
    motion.addEventListener?.('change', policy);
    connection?.addEventListener?.('change', policy);
    policy();

    if ('IntersectionObserver' in window) {
      const nearby = new IntersectionObserver((entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) return;
        near = true;
        poster();
        if (!posterOnly()) load();
        nearby.disconnect();
      }, { rootMargin: '400px 0px' });
      nearby.observe(video);
      const visible = new IntersectionObserver((entries) => {
        ratio = entries[entries.length - 1].intersectionRatio;
        visibility();
      }, { threshold: [0, .5] });
      visible.observe(video);
    } else {
      // Old browsers receive the still immediately; explicit Play loads the clip.
      poster();
      blockAutomatic = true;
    }
  }
  mount();
  window.addEventListener('project-previews-ready', mount);
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount, { once: true });
})();
