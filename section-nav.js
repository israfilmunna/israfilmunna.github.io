(() => {
  const header = document.querySelector('header');
  const links = [...document.querySelectorAll('.nav-list a[href^="#"]')];
  if (!header || !links.length) return;
  const targets = links.map(link => [link, document.getElementById(link.hash.slice(1))])
    .filter(([, section]) => section);
  if (!targets.length) return;

  let anchors = [], headerHeight = 0, bottom = 0, active = null;
  let frame = 0, needsLayout = true;
  const sync = () => {
    frame = 0;
    const y = window.scrollY;
    if (needsLayout) {
      needsLayout = false;
      headerHeight = header.getBoundingClientRect().height;
      anchors = targets.map(([link, section]) => [link, y + section.getBoundingClientRect().top]);
      bottom = document.documentElement.scrollHeight - window.innerHeight;
      const offset = Math.ceil(headerHeight + 16) + 'px';
      const style = document.documentElement.style;
      if (style.getPropertyValue('--one-nav-offset') !== offset) style.setProperty('--one-nav-offset', offset);
    }
    const edge = y + headerHeight + 32;
    let next = anchors[0][0];
    for (const [link, top] of anchors) if (top <= edge) next = link;
    if (bottom > 0 && y >= bottom - 3) next = anchors.at(-1)[0];
    if (next === active) return;
    if (active) active.removeAttribute('aria-current');
    else for (const link of links) link.removeAttribute('aria-current');
    next.setAttribute('aria-current', 'location');
    active = next;
  };
  const schedule = () => { if (!frame) frame = requestAnimationFrame(sync); };
  const measure = () => { needsLayout = true; schedule(); };
  addEventListener('scroll', schedule, { passive: true });
  addEventListener('resize', measure, { passive: true });
  addEventListener('hashchange', schedule);
  if ('ResizeObserver' in window) {
    const observer = new ResizeObserver(measure);
    observer.observe(header);
    for (const [, section] of targets) observer.observe(section);
  }
  measure();
})();

/* Briefly ease nearby pointer navigation; let the browser handle long jumps. */
(() => {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let frame = 0;

  const cancel = () => {
    if (frame) cancelAnimationFrame(frame);
    frame = 0;
  };

  for (const type of ['wheel', 'touchstart', 'pointerdown', 'keydown', 'popstate', 'hashchange']) {
    addEventListener(type, cancel, { passive: true });
  }
  reduced.addEventListener?.('change', cancel);
  document.addEventListener('visibilitychange', () => { if (document.hidden) cancel(); });

  document.addEventListener('click', (event) => {
    if (event.defaultPrevented || event.button !== 0 || !event.detail || reduced.matches
      || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;

    const link = event.target.closest?.('a[href^="#"]:not(.skip)');
    if (!link || link.hasAttribute('download') || (link.target && link.target !== '_self')) return;
    const hash = link.getAttribute('href');
    const target = hash && document.getElementById(hash.slice(1));
    if (!target) return;

    const start = scrollY;
    const offset = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0;
    const bottom = Math.max(0, document.documentElement.scrollHeight - innerHeight);
    const end = Math.max(0, Math.min(bottom, start + target.getBoundingClientRect().top - offset));
    const distance = end - start;
    if (Math.abs(distance) < 32 || Math.abs(distance) > Math.min(900, innerHeight * 1.15)) return;

    if (location.hash !== hash) {
      try { history.pushState(history.state, '', hash); }
      catch { return; }
    }
    event.preventDefault();
    cancel();
    if (target.hasAttribute('tabindex')) target.focus({ preventScroll: true });
    const duration = Math.min(260, 160 + Math.abs(distance) * .12);
    const began = performance.now();

    const tick = (now) => {
      const progress = Math.max(0, Math.min(1, (now - began) / duration));
      const ease = 1 - (1 - progress) ** 3;
      window.scrollTo({ top: start + distance * ease, behavior: 'instant' });
      frame = progress < 1 ? requestAnimationFrame(tick) : 0;
    };
    frame = requestAnimationFrame(tick);
  });
})();
