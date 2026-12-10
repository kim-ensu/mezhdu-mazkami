const root = document.documentElement;
const motion = matchMedia('(prefers-reduced-motion: reduce)');
const clamp = (value, min = 0, max = 1) => Math.min(max, Math.max(min, value));

const nav = document.querySelector('.site-nav');
const menu = document.querySelector('.menu-toggle');

function closeMenu() {
  menu.setAttribute('aria-expanded', 'false');
  menu.setAttribute('aria-label', 'Открыть меню');
  nav.classList.remove('is-open');
}

menu.addEventListener('click', () => {
  if (nav.classList.contains('is-open')) {
    closeMenu();
    return;
  }
  menu.setAttribute('aria-expanded', 'true');
  menu.setAttribute('aria-label', 'Закрыть меню');
  nav.classList.add('is-open');
});

nav.addEventListener('click', closeMenu);
document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && nav.classList.contains('is-open')) {
    closeMenu();
    menu.focus();
  }
});
matchMedia('(min-width: 651px)').addEventListener('change', closeMenu);

function prepareInk(element) {
  const label = element.textContent.replace(/\s+/gu, ' ').trim();
  const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
  const runs = [];
  while (walker.nextNode()) runs.push(walker.currentNode);
  let index = 0;

  for (const run of runs) {
    const fragment = document.createDocumentFragment();
    for (const part of run.textContent.split(/(\s+)/u).filter(Boolean)) {
      if (/^\s/u.test(part)) {
        fragment.append(part);
        continue;
      }
      const word = document.createElement('span');
      word.className = 'ink-word';
      word.setAttribute('aria-hidden', 'true');
      for (const character of part) {
        const letter = document.createElement('span');
        letter.className = 'ink-letter';
        letter.textContent = character;
        letter.dataset.letter = character;
        letter.style.setProperty('--ink-index', index++);
        word.append(letter);
      }
      fragment.append(word);
    }
    run.replaceWith(fragment);
  }
  element.setAttribute('aria-label', label);
}

const inkTitles = document.querySelectorAll('[data-paint-title]');
document.querySelectorAll('.paint-link, [data-paint-title]').forEach(prepareInk);
root.classList.add('has-ink');
if ('IntersectionObserver' in window) {
  const inkObserver = new IntersectionObserver((entries) => {
    for (const { target, isIntersecting } of entries) {
      if (!isIntersecting) continue;
      if (target.closest('.story-frame')?.classList.contains('awaiting-paint')) continue;
      target.classList.add('ink-painted');
      inkObserver.unobserve(target);
    }
  }, { threshold: .22 });
  inkTitles.forEach((title) => inkObserver.observe(title));
  document.addEventListener('story:painted', ({ target }) => {
    target.querySelectorAll('[data-paint-title]').forEach((title) => {
      title.classList.add('ink-painted');
      inkObserver.unobserve(title);
    });
  });
} else {
  inkTitles.forEach((title) => title.classList.add('ink-painted'));
}

const reveals = document.querySelectorAll('[data-reveal]');
if ('IntersectionObserver' in window) {
  const revealObserver = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entry.target.classList.add('in-view');
      revealObserver.unobserve(entry.target);
    }
  }, { threshold: .12 });
  reveals.forEach((element) => revealObserver.observe(element));
} else {
  reveals.forEach((element) => element.classList.add('in-view'));
}

const hero = document.querySelector('.hero');
const finePointer = matchMedia('(hover: hover) and (pointer: fine)');
hero.addEventListener('pointermove', (event) => {
  if (!finePointer.matches || motion.matches) return;
  const bounds = hero.getBoundingClientRect();
  hero.style.setProperty('--hero-x', `${(event.clientX / bounds.width - .5) * -19}px`);
  hero.style.setProperty('--hero-y', `${((event.clientY - bounds.top) / bounds.height - .5) * -17}px`);
});

hero.addEventListener('pointerleave', () => {
  hero.style.removeProperty('--hero-x');
  hero.style.removeProperty('--hero-y');
});

const courses = {
  drawing: {
    label: 'Карандаш и уголь',
    title: 'Академический рисунок',
    description: 'Научитесь строить предметы в пространстве и передавать объём штрихом. Начните с простых форм и соберите натюрморт с натуры.',
    topics: ['Пропорции, оси и построение формы', 'Свет, полутон и падающая тень', 'Композиция натюрморта и работа углём'],
  },
  painting: {
    label: 'Масляные краски',
    title: 'Живопись маслом',
    description: 'Соберите первую палитру и напишите небольшой натюрморт. Попробуйте тонкий первый слой и густые мазки поверх него.',
    topics: ['Кисти, грунт и подготовка палитры', 'Цветовые отношения и подмалёвок', 'Фактура, блики и работа мастихином'],
  },
  color: {
    label: 'Акрил и смешанные техники',
    title: 'Цвет и композиция',
    description: 'Освойте цветовые сочетания и соберите абстрактную серию, меняя пропорции пятен, ритм и фактуру.',
    topics: ['Температура цвета и ограниченная палитра', 'Масштаб, ритм и паузы', 'Слои, фактура и серия композиций'],
  },
};

const lesson = [
  ['Найдите ракурс', 'Поставьте чашку возле окна чуть ниже уровня глаз. Поверните её так, чтобы ручка оказалась сбоку. Возьмите лист и мягкий карандаш.'],
  ['Наметьте форму', 'Лёгкой линией отметьте высоту и ширину чашки. Нарисуйте овал горлышка, две боковые линии и более узкое дно. Добавьте ручку двумя дугами.'],
  ['Поймайте свет', 'Оставьте освещённую сторону почти белой. Положите штрихи на теневую сторону и выделите самый тёмный участок там, где чашка касается стола.'],
  ['Посмотрите ещё раз', 'Отодвиньте рисунок на расстояние вытянутой руки. Сравните с чашкой ширину эллипса и направление тени. Поправьте одну деталь, которая сильнее всего влияет на объём.'],
];

const dialog = document.querySelector('#art-dialog');
const dialogLabel = document.querySelector('#dialog-label');
const dialogTitle = document.querySelector('#dialog-title');
const dialogBody = document.querySelector('#dialog-body');
const dialogActions = document.querySelector('#dialog-actions');

function dialogButton(label, action, style = 'primary') {
  const button = document.createElement('button');
  const text = document.createElement('span');
  button.type = 'button';
  button.className = `button button-${style}`;
  text.textContent = label;
  button.append(text);
  button.addEventListener('click', action);
  return button;
}

function fillDialog(label, title, description) {
  const paragraph = document.createElement('p');
  paragraph.textContent = description;
  dialogLabel.textContent = label;
  dialogTitle.textContent = title;
  dialogBody.replaceChildren(paragraph);
  dialogActions.replaceChildren();
}

function openDialog() {
  if (!dialog.open) dialog.showModal();
  dialog.scrollTop = 0;
  dialogTitle.tabIndex = -1;
  dialogTitle.focus({ preventScroll: true });
}

function showLesson(index = 0) {
  const [title, description] = lesson[index];
  fillDialog(`Пробный урок · Шаг ${index + 1} из ${lesson.length}`, title, description);
  if (index > 0) dialogActions.append(dialogButton('Назад', () => showLesson(index - 1), 'outline'));
  dialogActions.append(index + 1 < lesson.length
    ? dialogButton('Дальше', () => showLesson(index + 1))
    : dialogButton('Завершить урок', () => dialog.close()));
  openDialog();
}

document.querySelectorAll('[data-course]').forEach((button) => {
  button.addEventListener('click', () => {
    const course = courses[button.dataset.course];
    fillDialog(course.label, course.title, course.description);
    const list = document.createElement('ul');
    for (const topic of course.topics) {
      const item = document.createElement('li');
      item.textContent = topic;
      list.append(item);
    }
    dialogBody.append(list);
    dialogActions.append(dialogButton('Начать пробный урок', () => showLesson()));
    openDialog();
  });
});

document.querySelectorAll('[data-lesson]').forEach((button) => {
  button.addEventListener('click', (event) => {
    event.preventDefault();
    showLesson();
  });
});
dialog.addEventListener('click', (event) => {
  if (event.target === dialog) dialog.close();
});

const gesture = document.querySelector('.about-gesture');
const paint = document.querySelector('.paint');
const pin = paint.querySelector('.paint-pin');
const cursor = paint.querySelector('.paint-cursor');
const canvas = paint.querySelector('.paint-canvas');
const revealButton = document.querySelector('#paint-reveal');
const brushArt = new Image();
const ctx = canvas.getContext('2d');
const handMask = document.createElement('canvas');
const handCtx = handMask.getContext('2d');
const stamp = document.createElement('canvas');
stamp.width = 224;
stamp.height = 112;

// Reuse a textured bristle imprint for both the scroll stroke and free drawing.
function makeStamp() {
  const brush = stamp.getContext('2d');
  const random = (seed) => Math.abs(Math.sin(seed * 78.233) * 43758.5453) % 1;
  const center = brush.createRadialGradient(112, 56, 13, 112, 56, 93);
  center.addColorStop(0, '#fff');
  center.addColorStop(.59, '#ffffffda');
  center.addColorStop(1, '#ffffff00');
  brush.save();
  brush.translate(0, 29);
  brush.scale(1, .49);
  brush.fillStyle = center;
  brush.fillRect(0, 0, 224, 112);
  brush.restore();

  for (let i = 1; i < 145; i += 1) {
    const y = 10 + random(i) * 94;
    const spread = 1 - Math.abs(y - 56) / 57;
    const length = (32 + random(i + 15) * 155) * spread;
    const x = 112 - length / 2 + (random(i + 32) - .5) * 54;
    brush.strokeStyle = `rgba(255,255,255,${.06 + random(i + 1) * .75})`;
    brush.lineWidth = .55 + random(i + 77) * 2.5;
    brush.beginPath();
    brush.moveTo(x, y);
    brush.bezierCurveTo(x + length * .35, y - 6, x + length * .65, y - 2, x + length, y + 3);
    brush.stroke();
  }
}

const sweeps = [
  [[.09, .96], [.26, .91], [.49, .85], [.83, .11]],
  [[.48, .9], [.69, .66], [.91, .21], [1.04, .27]],
  [[.34, .18], [.54, .02], [.76, .28], [1.06, .83]],
];

let live = false;
let frame = 0;
let displayed = 0;
let mode = 'auto';
let clearedAt = 0;
let width = 0;
let height = 0;
let size = 0;
let hasHandStroke = false;
let previousPoint = null;

function imprint(context, x, y, angle, scale) {
  context.save();
  context.translate(x, y);
  context.rotate(angle);
  context.drawImage(stamp, -.5 * scale, -.25 * scale, scale, .5 * scale);
  context.restore();
}

function strokeAt(curve, position) {
  const [a, b, c, d] = curve;
  const t = position;
  const s = 1 - t;
  return [0, 1].map((axis) => s ** 3 * a[axis] + 3 * s ** 2 * t * b[axis] + 3 * s * t ** 2 * c[axis] + t ** 3 * d[axis]);
}

function paintScrollStrokes(progress) {
  for (const [index, curve] of sweeps.entries()) {
    const amount = clamp((progress - index * .15) / (.63 - index * .04));
    if (!amount) continue;
    const count = 52;
    const strength = [.98, .83, .81][index];
    for (let step = 0; step <= Math.floor(count * amount); step += 1) {
      const time = step / count;
      const [x, y] = strokeAt(curve, time);
      const [nextX, nextY] = strokeAt(curve, time + .009);
      const angle = Math.atan2((nextY - y) * height, (nextX - x) * width);
      const pressure = .6 + .4 * Math.sin(time * Math.PI);
      imprint(ctx, x * width, y * height, angle, size * pressure * strength);
    }
  }
}

function drawArtwork(opacity = 1) {
  const scale = Math.max(width / brushArt.naturalWidth, height / brushArt.naturalHeight);
  const drawWidth = brushArt.naturalWidth * scale;
  const drawHeight = brushArt.naturalHeight * scale;
  ctx.globalAlpha = opacity;
  ctx.drawImage(brushArt, (width - drawWidth) * .55, (height - drawHeight) * .48, drawWidth, drawHeight);
  ctx.globalAlpha = 1;
}

function renderPaint() {
  ctx.clearRect(0, 0, width, height);
  ctx.globalCompositeOperation = 'source-over';
  paintScrollStrokes(displayed);
  if (hasHandStroke) ctx.drawImage(handMask, 0, 0);

  const full = clamp((displayed - .73) / .27);
  if (full > 0) {
    ctx.fillStyle = `rgba(255,255,255,${full})`;
    ctx.fillRect(0, 0, width, height);
  }

  ctx.globalCompositeOperation = 'source-in';
  drawArtwork();
  ctx.globalCompositeOperation = 'destination-over';
  drawArtwork(.16);
  ctx.fillStyle = '#16192e';
  ctx.fillRect(0, 0, width, height);
  ctx.globalCompositeOperation = 'source-over';

  const shade = ctx.createLinearGradient(0, 0, width, 0);
  shade.addColorStop(0, '#111429e8');
  shade.addColorStop(.34, '#111429c0');
  shade.addColorStop(.66, '#11142926');
  shade.addColorStop(1, '#11142918');
  ctx.fillStyle = shade;
  ctx.fillRect(0, 0, width, height);

  if (width < height * .9) {
    const lowerShade = ctx.createLinearGradient(0, 0, 0, height);
    lowerShade.addColorStop(0, '#11142900');
    lowerShade.addColorStop(.46, '#11142970');
    lowerShade.addColorStop(1, '#111429c0');
    ctx.fillStyle = lowerShade;
    ctx.fillRect(0, 0, width, height);
  }
}

function measurePaint() {
  const density = Math.min(devicePixelRatio, 1760 / pin.clientWidth, 1.65);
  const nextWidth = Math.max(1, Math.round(pin.clientWidth * density));
  const nextHeight = Math.max(1, Math.round(pin.clientHeight * density));
  if (nextWidth === width && nextHeight === height) return;
  width = nextWidth;
  height = nextHeight;
  canvas.width = width;
  canvas.height = height;
  if (hasHandStroke) {
    const oldMask = document.createElement('canvas');
    oldMask.width = handMask.width;
    oldMask.height = handMask.height;
    oldMask.getContext('2d').drawImage(handMask, 0, 0);
    handMask.width = width;
    handMask.height = height;
    handCtx.drawImage(oldMask, 0, 0, width, height);
  } else {
    handMask.width = width;
    handMask.height = height;
  }
  size = Math.max(width * .29, height * .46);
  previousPoint = null;
}

function update() {
  frame = 0;
  const viewport = window.innerHeight;
  const scrollable = root.scrollHeight - viewport;
  root.style.setProperty('--read', scrollable > 0 ? clamp(window.scrollY / scrollable) : 0);
  const aboutTrack = story.coordinates(gesture.closest('.about'));
  const trace = aboutTrack ? (aboutTrack.offset + viewport * .14) / (viewport * .32) : (viewport * .92 - gesture.getBoundingClientRect().top) / (viewport * .42);
  gesture.style.setProperty('--trace', clamp(trace));
  if (!live) return;

  const bounds = paint.getBoundingClientRect();
  if (bounds.top > viewport || bounds.bottom < 0) return;
  const { offset, distance } = chapterScroll(paint, pin);
  const scrollTarget = clamp((offset + viewport * .16) / (Math.max(1, distance) + viewport * .12));
  if (mode === 'clear' && Math.abs(window.scrollY - clearedAt) > 24) mode = 'auto';
  const target = mode === 'show' ? 1 : mode === 'clear' || motion.matches ? 0 : scrollTarget;
  const difference = target - displayed;
  displayed = motion.matches || Math.abs(difference) < .003 ? target : displayed + difference * .21;
  renderPaint();
  if (displayed !== target) requestUpdate();
}

function requestUpdate() {
  if (!frame) frame = requestAnimationFrame(update);
}

function drawWithPointer(event) {
  if (!live || motion.matches || event.target.closest('button')) return;
  if (event.pointerType === 'touch' && !event.buttons) return;
  const bounds = pin.getBoundingClientRect();
  const offsetX = event.clientX - bounds.left;
  const offsetY = event.clientY - bounds.top;
  const x = offsetX / bounds.width * width;
  const y = offsetY / bounds.height * height;
  const [fromX, fromY] = previousPoint ?? [x, y];
  const length = Math.hypot(x - fromX, y - fromY);
  const steps = Math.max(1, Math.ceil(length / 11));
  const angle = length > 2 ? Math.atan2(y - fromY, x - fromX) : -.37;
  const pressure = size * clamp(.5 - length / 1500, .28, .5);
  for (let step = 1; step <= steps; step += 1) {
    const ratio = step / steps;
    imprint(handCtx, fromX + (x - fromX) * ratio, fromY + (y - fromY) * ratio, angle, pressure);
  }
  hasHandStroke = true;
  previousPoint = [x, y];
  cursor.style.setProperty('--brush-x', `${offsetX}px`);
  cursor.style.setProperty('--brush-y', `${offsetY}px`);
  cursor.classList.toggle('is-visible', event.pointerType !== 'touch');
  requestUpdate();
}

function clearPointer() {
  previousPoint = null;
  cursor.classList.remove('is-visible');
}

pin.addEventListener('pointermove', drawWithPointer);
pin.addEventListener('pointerdown', drawWithPointer);
pin.addEventListener('pointerleave', clearPointer);
pin.addEventListener('pointercancel', clearPointer);
pin.addEventListener('pointerup', clearPointer);

revealButton.addEventListener('click', () => {
  mode = mode === 'show' ? 'clear' : 'show';
  if (mode === 'clear') {
    clearedAt = window.scrollY;
    handCtx.clearRect(0, 0, width, height);
    hasHandStroke = false;
  }
  revealButton.firstElementChild.textContent = mode === 'show' ? 'Очистить холст' : 'Проявить картину';
  requestUpdate();
});

function changeMotion() {
  clearPointer();
  paint.querySelector('.paint-instruction').textContent = motion.matches
    ? 'Нажмите кнопку, чтобы проявить картину.'
    : 'Прокрутите страницу или проведите по холсту, чтобы проявить картину.';
  requestUpdate();
}

brushArt.addEventListener('load', () => {
  if (!ctx || !handCtx) return;
  paint.classList.add('is-live');
  live = true;
  makeStamp();
  measurePaint();
  changeMotion();
  new ResizeObserver(() => {
    measurePaint();
    requestUpdate();
  }).observe(pin);
});
brushArt.src = 'assets/canvas.webp';
window.addEventListener('scroll', requestUpdate, { passive: true });
window.addEventListener('resize', requestUpdate);
motion.addEventListener('change', changeMotion);
requestUpdate();
