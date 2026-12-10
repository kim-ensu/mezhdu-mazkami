(() => {
  const section = document.querySelector('.courses');
  const pin = section.querySelector('.album-pin');
  const book = section.querySelector('.album-book');
  const turn = book.querySelector('.album-turn');
  const front = turn.querySelector('.album-front');
  const back = turn.querySelector('.album-back');
  const spreads = [...book.querySelectorAll('.album-spread')];
  const controls = [...section.querySelectorAll('[data-album-page]')];
  const hint = section.querySelector('.album-hint');
  const compact = matchMedia('(max-width: 700px)');
  const still = matchMedia('(prefers-reduced-motion: reduce), (max-height: 510px)');
  const last = spreads.length - 1;
  const limit = (value) => Math.min(1, Math.max(0, value));
  let current = 0;
  let previousState = '';
  let cachedSheet = -1;
  let pending = 0;

  function faceCopy(node) {
    const copy = node.cloneNode(true);
    copy.removeAttribute('inert');
    copy.querySelectorAll('[data-course]').forEach((button) => button.removeAttribute('data-course'));
    return copy;
  }

  function loadSheet(from) {
    if (cachedSheet === from) return;
    const outgoing = spreads[from];
    const incoming = spreads[from + 1];
    if (compact.matches) {
      front.replaceChildren(faceCopy(outgoing));
      back.replaceChildren();
    } else {
      front.replaceChildren(faceCopy(outgoing.querySelector('.album-details')));
      back.replaceChildren(faceCopy(incoming.querySelector('.album-photo')));
    }
    cachedSheet = from;
  }

  function setPages(left, right, selected) {
    const state = `${left}/${right}/${selected}`;
    if (state === previousState) return;
    previousState = state;
    spreads.forEach((spread, index) => {
      spread.classList.toggle('has-photo', index === left);
      spread.classList.toggle('has-details', index === right);
      spread.inert = index !== selected;
    });
    controls.forEach((button, index) => {
      if (index === selected) button.setAttribute('aria-current', 'true');
      else button.removeAttribute('aria-current');
    });
    current = selected;
  }

  function settle(index) {
    setPages(index, index, index);
    turn.hidden = true;
    book.classList.remove('is-turning');
  }

  function render() {
    pending = 0;
    if (still.matches) {
      settle(current);
      return;
    }

    const { offset, distance } = chapterScroll(section, pin);
    const track = limit(offset / Math.max(1, distance)) * last;
    const chapter = Math.min(last - 1, Math.floor(track));
    const progress = limit((track - chapter - .19) / .62);
    if (progress === 0 || progress === 1) {
      settle(chapter + Math.round(progress));
      return;
    }

    const angle = progress * progress * (3 - 2 * progress);
    const incoming = chapter + 1;
    const selected = angle < .5 ? chapter : incoming;
    setPages(compact.matches ? incoming : chapter, incoming, selected);
    loadSheet(chapter);
    turn.hidden = false;
    turn.style.setProperty('--page-angle', `${-180 * angle}deg`);
    book.style.setProperty('--fold-shade', Math.sin(angle * Math.PI));
    book.classList.add('is-turning');
  }

  function requestRender() {
    if (!pending) pending = requestAnimationFrame(render);
  }

  function select(index) {
    if (still.matches) {
      settle(index);
      return;
    }
    const { start, distance } = chapterScroll(section, pin);
    const top = start + Math.max(0, distance) * index / last;
    window.scrollTo({ top, behavior: 'smooth' });
  }

  controls.forEach((button, index) => {
    button.addEventListener('click', () => select(index));
    button.addEventListener('keydown', (event) => {
      if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
      const next = Math.min(last, Math.max(0, index + (event.key === 'ArrowRight' ? 1 : -1)));
      event.preventDefault();
      controls[next].focus({ preventScroll: true });
      select(next);
    });
  });

  function updateLayout() {
    cachedSheet = -1;
    hint.textContent = still.matches
      ? 'Выберите страницу ниже.'
      : 'Листайте альбом прокруткой или выберите страницу ниже.';
    requestRender();
  }

  section.classList.add('has-album');
  settle(0);
  window.addEventListener('scroll', requestRender, { passive: true });
  window.addEventListener('resize', requestRender);
  window.addEventListener('pageshow', requestRender);
  still.addEventListener('change', updateLayout);
  compact.addEventListener('change', updateLayout);
  updateLayout();
})();
