// Chronotune — the opening threshold.
// One timeline, driven only by the scroll position through the runway (p: 0 → 1). Plain scroll, no locking, and every
// frame is a pure function of scrollY, so scrolling back plays it in reverse.
//
//   A  0.00–0.34  the headline fades and drifts up; the photograph darkens and scales very slightly
//   B  0.06–0.56  the scene settles into charcoal; one thin gold ring rests behind where the Earth will be
//   C  0.40–0.78  the Earth fades up out of the dark with its atmospheric blue; the ring has gone by 0.64
//   D  0.52–1.00  navigation, then the atlas copy, then the list and notes, then the player
//
// Only opacity and small transforms are written, on a handful of elements, so nothing reflows. The ring sits behind
// the globe's own canvas, so it can never cross the globe or the interface. Imports nothing, so it runs before app.js.

const threshold = document.getElementById('threshold');

if (threshold) {
  const $ = (id) => document.getElementById(id);
  const intro = $('intro');
  const runway = $('thresholdRunway');
  const image = $('introImage');
  const dim = intro.querySelector('.intro-dim');
  const copy = intro.querySelector('.intro-copy');
  const fades = [intro.querySelector('.intro-lede'), intro.querySelector('.intro-foot')];
  const hero = threshold.querySelector('.hero');
  const globeWrap = $('globeWrap');
  const stage = $('globeStage');
  const halo = $('globeHalo');
  const topbar = $('topbar');
  const player = $('player');
  const cue = $('introCue');
  const steps = [
    [...hero.querySelectorAll('.atlas-title, .atlas-lede')],
    [...hero.querySelectorAll('.atlas-places, .atlas-note')],
    [$('atlasPanels')],
  ];
  const controller = new AbortController();
  const { signal } = controller;
  const reducedQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  const lightQuery = window.matchMedia('(max-width: 720px)'); // phones: fades only, no scale

  const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
  const span = (p, from, to) => clamp01((p - from) / (to - from));
  const easeOut = (t) => 1 - Math.pow(1 - t, 3);
  const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

  let runwayLength = 1;
  let lastP = -1;
  let frame = 0;
  let glide = 0;
  let globeVisible = null;
  let reduced = reducedQuery.matches;
  let light = lightQuery.matches;

  const api = {
    appTop: () => runwayLength,
    globeVisible: true,
    // stops every listener, observer and frame this module started (the page itself never needs to call it)
    destroy() { controller.abort(); cancelAnimationFrame(frame); cancelAnimationFrame(glide); delete window.chronotuneThreshold; },
  };
  window.chronotuneThreshold = api;

  function setStep(elements, t, rise) {
    const value = t >= 1 ? '1' : t.toFixed(3);
    const move = t >= 1 || reduced ? 'none' : `translate3d(0, ${((1 - t) * rise).toFixed(1)}px, 0)`;
    for (const el of elements) { el.style.opacity = value; el.style.transform = move; }
  }

  function apply(p) {
    const still = reduced; // reduced motion: the photograph and the app simply cross-fade
    const a = easeOut(span(p, 0, 0.34));
    const c = span(p, 0, 0.18);
    copy.style.opacity = (1 - a).toFixed(3);
    copy.style.transform = still ? 'none' : `translate3d(0, ${(-a * (light ? 14 : 28)).toFixed(1)}px, 0)`;
    for (const el of fades) el.style.opacity = (1 - c).toFixed(3);
    image.style.transform = still || light ? 'none' : `scale(${(1.04 + 0.07 * easeInOut(span(p, 0, 0.7))).toFixed(4)})`;
    dim.style.opacity = easeInOut(span(p, 0.06, still ? 0.9 : 0.56)).toFixed(3);

    // the app comes up over a scene that is already charcoal, so the hand-over has no visible edge
    const h = still ? easeOut(span(p, 0.2, 0.9)) : easeInOut(span(p, 0.4, 0.55));
    hero.style.opacity = h >= 1 ? '1' : h.toFixed(3);
    hero.classList.toggle('is-live', p >= (still ? 0.5 : 0.85));
    intro.style.visibility = p >= (still ? 0.92 : 0.56) ? 'hidden' : '';

    // the Earth, its atmosphere and its single hairline ring
    const g = still ? 1 : easeOut(span(p, 0.45, 0.78));
    stage.style.opacity = g >= 1 ? '1' : g.toFixed(3);
    stage.style.transform = still || light ? 'none' : `scale(${(0.94 + 0.06 * g).toFixed(4)})`;
    globeWrap.style.setProperty('--atm', (still ? 1 : easeOut(span(p, 0.4, 0.9))).toFixed(3));
    const ring = still ? 0 : easeInOut(span(p, 0.36, 0.46)) * (1 - easeInOut(span(p, 0.5, 0.64)));
    halo.style.opacity = (ring * 0.55).toFixed(3); // gone before the atlas copy begins at 0.66
    halo.style.transform = `scale(${(0.9 + 0.12 * span(p, 0.36, 0.64)).toFixed(4)})`;

    // the interface, in order: navigation, atlas copy, the list and notes, the player
    const chrome = still ? easeOut(span(p, 0.2, 0.9)) : easeInOut(span(p, 0.52, 0.68));
    topbar.style.setProperty('--n', chrome.toFixed(3));
    setStep(steps[0], still ? 1 : easeInOut(span(p, 0.66, 0.82)), 10);
    setStep(steps[1], still ? 1 : easeInOut(span(p, 0.72, 0.88)), 10);
    setStep(steps[2], still ? 1 : easeInOut(span(p, 0.78, 0.92)), 10);
    const bar = still ? chrome : easeOut(span(p, 0.82, 1));
    player.style.setProperty('--n', bar.toFixed(3));
    player.classList.toggle('is-on', bar > 0.5);
    intro.classList.toggle('is-leaving', p > 0.1);

    // the Earth's render loop rests while the scene still covers it (app.js listens)
    const visible = p > (still ? 0.2 : 0.44);
    if (visible !== globeVisible) {
      globeVisible = visible;
      api.globeVisible = visible;
      document.dispatchEvent(new CustomEvent('chronotune:globe-visibility', { detail: { visible } }));
    }
  }

  function render() {
    frame = 0;
    const p = clamp01(window.scrollY / runwayLength);
    if (p !== lastP) { lastP = p; apply(p); }
    topbar.classList.toggle('is-solid', window.scrollY > runwayLength + 8);
  }
  const schedule = () => { if (!frame) frame = requestAnimationFrame(render); };

  function measure() {
    runwayLength = Math.max(1, runway.offsetHeight);
    lastP = -1;
    render();
  }

  // "Scroll to discover": an eased glide through the runway that any wheel, touch or key cancels
  function glideIn() {
    if (reduced) { window.scrollTo({ top: runwayLength, behavior: 'instant' }); return; }
    const from = window.scrollY, distance = runwayLength - from, duration = 1800;
    if (Math.abs(distance) < 2) return;
    const start = performance.now();
    cancelAnimationFrame(glide);
    const step = (now) => {
      const t = Math.min(1, (now - start) / duration);
      window.scrollTo({ top: from + distance * easeInOut(t), behavior: 'instant' });
      glide = t < 1 ? requestAnimationFrame(step) : 0;
    };
    glide = requestAnimationFrame(step);
  }
  const stopGlide = () => { if (glide) { cancelAnimationFrame(glide); glide = 0; } };
  for (const type of ['wheel', 'touchstart', 'keydown', 'pointerdown']) window.addEventListener(type, stopGlide, { passive: true, signal });
  cue.addEventListener('click', (event) => { event.stopPropagation(); glideIn(); }, { signal });
  cue.addEventListener('pointerdown', (event) => event.stopPropagation(), { signal });

  // keyboard users who tab into the app from the opening land in it, not behind the photograph
  hero.addEventListener('focusin', () => { if (lastP < 1) window.scrollTo({ top: runwayLength, behavior: 'instant' }); }, { signal });

  reducedQuery.addEventListener?.('change', () => { reduced = reducedQuery.matches; measure(); }, { signal });
  lightQuery.addEventListener?.('change', () => { light = lightQuery.matches; measure(); }, { signal });
  window.addEventListener('scroll', schedule, { passive: true, signal });
  window.addEventListener('resize', measure, { signal });
  document.fonts?.ready.then(measure);
  measure();
}
