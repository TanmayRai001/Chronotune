// Chronotune — section reveals.
// As each section below the atlas first comes into view, its parts rise a few pixels and fade in, one after the
// other. Opacity and transform only, played once per element, and skipped entirely for reduced motion. Nothing is
// hidden until the browser has confirmed it can observe scrolling, so a failed observer never hides content.

if ('IntersectionObserver' in window && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
  const groups = [
    ['#decadeArchive', ['.section-head', '.carousel', '.carousel-controls']],
    ['#exploreContent', ['.listening-stage', '.songs']],
    ['#stories', ['.section-head', '.story-grid']],
    ['#compare', ['.section-head', '.compare-grid']],
  ];
  const targets = [];
  for (const [section, parts] of groups) {
    const root = document.querySelector(section);
    if (!root) continue;
    parts.forEach((selector, index) => {
      const el = root.querySelector(`:scope > ${selector}`);
      if (!el) return;
      el.classList.add('rv');
      el.style.setProperty('--i', index);
      targets.push(el);
    });
  }
  let armed = false;
  const observer = new IntersectionObserver((entries) => {
    if (!armed) { armed = true; document.documentElement.classList.add('reveal-ready'); } // first answer: observing works
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entry.target.classList.add('is-in');
      observer.unobserve(entry.target);
    }
  }, { rootMargin: '0px 0px -6% 0px' });
  targets.forEach((el) => observer.observe(el));
}
