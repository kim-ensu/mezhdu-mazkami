const story = (() => {
  const reduced = matchMedia('(prefers-reduced-motion: reduce), (max-height: 570px), (max-width: 339px)');
  const root = document.documentElement;
  const namespace = 'http://www.w3.org/2000/svg';
  const cap = (value) => Math.min(1, Math.max(0, value));
  const scenes = new Map();
  const bands = [
    { y: .18, time: 0, span: .61, direction: 1 },
    { y: .43, time: .13, span: .63, direction: -1 },
    { y: .65, time: .24, span: .6, direction: 1 },
    { y: .86, time: .34, span: .59, direction: -1 },
    { y: -.012, time: .35, span: .56, direction: -1 },
    { y: 1.052, time: .48, span: .5, direction: 1 },
  ];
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
    const wash = svgNode('rect', { width: 1, height: 1, fill: '#fff', opacity: 0 });
    mask.append(wash);

    // Broad strokes and separately staggered bristles leave soft, broken pigment at the advancing edge.
    const streaks = bands.map(({ y, direction }, band) => {
      const group = svgNode('g', { fill: 'none', stroke: '#fff', 'stroke-linecap': 'round', 'stroke-dasharray': '1 1' });
      const sweep = (index % 2 ? direction : -direction);
      const x = (position) => (sweep === 1 ? position : 1 - position) * 1000;
      const arch = band % 2 ? -.075 : .092;
      const trace = (offset, start, end, width, opacity) => {
        const height = y + offset;
        return svgNode('path', {
          d: `M${x(start)} ${(height - arch * .38) * 1000} C${x(.21)} ${(height + arch) * 1000}, ${x(.67)} ${(height - arch * .69) * 1000}, ${x(end)} ${(height + arch * .32) * 1000}`,
          pathLength: 1, 'stroke-width': width * 1000, 'stroke-opacity': opacity,
        });
      };
      group.append(trace(0, -.15, 1.28, .29, .22), trace(.018, -.2, 1.18, .22, .35), trace(-.013, -.16, 1.15, .16, .91));
      for (let fiber = 0; fiber < 19; fiber++) {
        const variation = (Math.sin((fiber + 7) * (band + 11) * 3.81) + 1) / 2;
        const offset = (fiber / 18 - .5) * .32;
        group.append(trace(offset, -.25 + variation * .21, 1.1 + (1 - variation) * .16, .002 + variation * .006, .14 + variation * .62));
      }
      group.style.strokeDashoffset = '1';
      return group;
    });
    const texture = svgNode('g', { filter: 'url(#brush-fibers)' });
    const scale = svgNode('g', { transform: 'scale(.001)' });
    texture.append(...streaks);
    scale.append(texture);
    mask.append(scale);
    library.append(mask);
    return { id, wash, streaks };
  }

  const library = svgNode('svg', { class: 'story-mask-library', 'aria-hidden': 'true', focusable: 'false' });
  const fibers = svgNode('filter', { id: 'brush-fibers', x: '-15%', y: '-15%', width: '130%', height: '130%', 'color-interpolation-filters': 'sRGB' });
  fibers.append(
    svgNode('feTurbulence', { type: 'fractalNoise', baseFrequency: '.023 .083', numOctaves: 3, seed: 11, result: 'grain' }),
    svgNode('feDisplacementMap', { in: 'SourceGraphic', in2: 'grain', scale: 70, xChannelSelector: 'R', yChannelSelector: 'G' }),
    svgNode('feGaussianBlur', { stdDeviation: '1.8' }),
  );
  library.append(fibers);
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
    scenes.set(section, { wrapper, frame, mask, index, previous: -1 });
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
    for (const scene of scenes.values()) {
      if (!scene.mask) continue;
      const progress = cap(-scene.wrapper.getBoundingClientRect().top / travel);
      if (progress === scene.previous) continue;
      scene.previous = progress;
      scene.frame.classList.toggle('before-paint', progress === 0);
      scene.frame.classList.toggle('is-repainting', progress > 0 && progress < 1);
      scene.frame.classList.toggle('awaiting-paint', progress < .63);
      if (progress >= .63 && !scene.lettered) {
        scene.lettered = true;
        scene.frame.dispatchEvent(new Event('story:painted', { bubbles: true }));
      }
      if (!progress || progress === 1) continue;
      scene.mask.wash.setAttribute('opacity', cap((progress - .79) / .205) ** 1.7);
      scene.mask.streaks.forEach((group, index) => {
        const { time, span } = bands[index];
        const phase = cap((progress - time) / span);
        group.style.strokeDashoffset = 1 - phase * (2 - phase);
      });
    }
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
      scene.previous = -1;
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
