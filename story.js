const story = (() => {
  const reduced = matchMedia('(prefers-reduced-motion: reduce), (max-height: 570px), (max-width: 339px)');
  const root = document.documentElement;
  const namespace = 'http://www.w3.org/2000/svg';
  const cap = (value) => Math.min(1, Math.max(0, value));
  const ramp = (value, start, end) => {
    const time = cap((value - start) / (end - start));
    return time * time * (3 - 2 * time);
  };
  const scenes = new Map();
  let travel = 0;
  let pending = 0;

  function svgNode(name, attributes = {}) {
    const node = document.createElementNS(namespace, name);
    for (const [key, value] of Object.entries(attributes)) node.setAttribute(key, value);
    return node;
  }

  function makeBrushMask(index, library) {
    const id = `repaint-${index}`;
    const mask = svgNode('mask', {
      id, x: 0, y: 0, width: 1, height: 1,
      maskUnits: 'objectBoundingBox', maskContentUnits: 'objectBoundingBox', 'mask-type': 'alpha',
    });
    const scale = svgNode('g', { transform: 'scale(.001)' });
    const front = svgNode('g', { fill: '#fff' });
    const contour = svgNode('path', {
      d: 'M-285 -170H127 C144 -33 75 54 88 164 C110 273 15 291 44 408 C70 493 -56 539 -43 656 C-26 762 -106 883 -109 1020 C-111 1090 -138 1153 -137 1170 H-285Z',
      filter: 'url(#repaint-feather)',
    });
    if (index % 2 === 0) contour.setAttribute('transform', 'translate(0 1000) scale(1 -1)');

    // Keep the covered canvas opaque. Only the narrow leading edge needs a filter.
    front.append(svgNode('rect', { x: -1740, y: -170, width: 1580, height: 1340 }), contour);
    scale.append(front);
    mask.append(scale);
    library.append(mask);
    return { id, front };
  }

  const library = svgNode('svg', { class: 'story-mask-library', 'aria-hidden': 'true', focusable: 'false' });
  const feather = svgNode('filter', { id: 'repaint-feather', filterUnits: 'userSpaceOnUse', x: -350, y: -225, width: 555, height: 1450, 'color-interpolation-filters': 'sRGB' });
  feather.append(
    svgNode('feTurbulence', { type: 'fractalNoise', baseFrequency: '.012 .032', numOctaves: 2, seed: 11, result: 'grain' }),
    svgNode('feDisplacementMap', { in: 'SourceGraphic', in2: 'grain', scale: 43, xChannelSelector: 'R', yChannelSelector: 'G' }),
    svgNode('feGaussianBlur', { stdDeviation: '15 5' }),
  );
  library.append(feather);
  document.body.append(library);
  const chapters = [...document.querySelectorAll('main > section')];
  chapters.forEach((section, index) => {
    const wrapper = document.createElement('div');
    const frame = document.createElement('div');
    wrapper.className = 'story-scene';
    frame.className = 'story-frame';
    wrapper.style.setProperty('--scene-order', index + 1);
    const mask = index ? makeBrushMask(index, library) : null;
    if (mask) frame.style.setProperty('--chapter-mask', `url("#${mask.id}")`);
    section.before(wrapper);
    wrapper.append(frame);
    frame.append(section);
    scenes.set(section, { wrapper, frame, mask, index, progress: null, painted: -1, copyOpacity: null });
  });

  function coordinates(section) {
    const scene = scenes.get(section);
    if (reduced.matches || !scene) return null;
    const bounds = scene.wrapper.getBoundingClientRect();
    const entry = scene.index ? travel : 0;
    const exit = scene.index < chapters.length - 1 ? travel : 0;
    const offset = -bounds.top - entry;
    return { offset, start: window.scrollY - offset, distance: Math.max(0, scene.wrapper.offsetHeight - scene.frame.offsetHeight - entry - exit) };
  }

  function draw() {
    pending = 0;
    if (reduced.matches) return;
    const panels = [...scenes.values()];
    let moving = false;

    for (const scene of panels) {
      const target = scene.mask ? cap(-scene.wrapper.getBoundingClientRect().top / travel) : 1;
      const difference = target - (scene.progress ?? target);
      scene.progress = target === 0 || target === 1 || Math.abs(difference) < .003 ? target : scene.progress + difference * .35;
      moving ||= scene.progress !== target;
    }

    for (const [index, scene] of panels.entries()) {
      const progress = scene.progress;
      const next = panels[index + 1]?.progress ?? 0;
      const alpha = ramp(progress, .77, 1) * (1 - ramp(next, .015, .27));
      const opacity = alpha.toFixed(3);
      if (opacity !== scene.copyOpacity) {
        scene.copyOpacity = opacity;
        scene.frame.style.setProperty('--scene-copy', opacity);
        scene.frame.classList.toggle('is-copy-hidden', opacity === '0.000');
      }
      if (!scene.mask || progress === scene.painted) continue;
      scene.painted = progress;
      scene.frame.classList.toggle('before-paint', progress === 0);
      scene.frame.classList.toggle('is-repainting', progress > 0 && progress < 1);
      scene.frame.classList.toggle('awaiting-paint', progress < .79);
      if (progress >= .79 && !scene.lettered) {
        scene.lettered = true;
        scene.frame.dispatchEvent(new Event('story:painted', { bubbles: true }));
      }
      if (progress > 0 && progress < 1) scene.mask.front.setAttribute('transform', `translate(${Math.round(-214 + ramp(progress, 0, 1) * 1444)} 0)`);
    }
    if (moving) requestDraw();
  }

  function requestDraw() {
    if (!pending) pending = requestAnimationFrame(draw);
  }

  function layout() {
    root.classList.toggle('story-flow', !reduced.matches);
    travel = Math.round(Math.max(215, Math.min(520, innerHeight * .48)));
    root.style.setProperty('--repaint-travel', `${travel}px`);
    for (const [section, scene] of scenes) {
      const rest = section.matches('.courses') ? 1.64 : section.matches('.paint') ? .78 : section.matches('.hero') ? .31 : .26;
      scene.wrapper.style.setProperty('--chapter-rest', `${Math.round(innerHeight * rest)}px`);
      scene.wrapper.style.setProperty('--chapter-entry', scene.index ? `${travel}px` : '0px');
      scene.wrapper.style.setProperty('--chapter-exit', scene.index < chapters.length - 1 ? `${travel}px` : '0px');
      scene.progress = null;
      scene.painted = -1;
      if (reduced.matches || !scene.index) scene.frame.classList.remove('before-paint', 'awaiting-paint', 'is-repainting');
      if (reduced.matches && scene.index) scene.frame.dispatchEvent(new Event('story:painted', { bubbles: true }));
    }
    draw();
  }

  function seek(hash, behavior) {
    const section = hash.startsWith('#') && document.getElementById(hash.slice(1));
    const track = coordinates(section);
    if (!track) return false;
    window.scrollTo({ top: track.start + 1, behavior });
    return true;
  }

  document.addEventListener('click', (event) => {
    const link = event.target.closest('a[href^="#"]');
    if (!link || link.hasAttribute('data-lesson') || event.defaultPrevented || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    if (!seek(link.hash, 'smooth')) return;
    event.preventDefault();
    if (location.hash !== link.hash) history.pushState(null, '', link.hash);
  });
  window.addEventListener('hashchange', () => seek(location.hash, 'instant'));
  window.addEventListener('load', () => seek(location.hash, 'instant'), { once: true });
  window.addEventListener('scroll', requestDraw, { passive: true });
  window.addEventListener('resize', layout);
  reduced.addEventListener('change', layout);
  const frameSizes = new ResizeObserver((entries) => {
    for (const { target, contentRect } of entries) target.parentElement.style.setProperty('--frame-height', `${contentRect.height}px`);
    requestDraw();
  });
  for (const { frame } of scenes.values()) frameSizes.observe(frame);
  layout();
  return { coordinates };
})();

function chapterScroll(section, pin) {
  const track = story.coordinates(section);
  if (track) return track;
  const bounds = section.getBoundingClientRect();
  return { offset: -bounds.top, start: window.scrollY + bounds.top, distance: bounds.height - pin.offsetHeight };
}
