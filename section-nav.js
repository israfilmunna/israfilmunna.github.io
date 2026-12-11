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
