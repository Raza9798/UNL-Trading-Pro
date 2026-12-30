// Always the newest GitHub release. Attach each installer there as UNLHUB-Setup.exe.
const DOWNLOAD_URL = 'https://github.com/Raza9798/UNL-Trading-Pro/releases/latest/download/UNLHUB-Setup.exe';

const $ = selector => document.querySelector(selector);
const $$ = selector => [...document.querySelectorAll(selector)];
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp = (value, low, high) => Math.min(high, Math.max(low, value));

/* Download buttons: the browser starts the file; the button confirms the click. */
let statusTimer;
for (const button of $$('[data-download]')) {
  button.href = DOWNLOAD_URL;
  button.addEventListener('click', () => {
    const status = $('.status');
    status.textContent = 'Starting your download. Open the file when it finishes.';
    status.classList.add('on');
    clearTimeout(statusTimer);
    statusTimer = setTimeout(() => status.classList.remove('on'), 6000);
    if (still) return;
    button.querySelector('[data-label]')?.animate([{ opacity: 0, transform: 'translateY(12px)' }, { opacity: 1, transform: 'none' }], { duration: 400 });
    const begin = performance.now();
    (function fill(now) {
      const progress = clamp((now - begin) / 900, 0, 1);
      button.style.setProperty('--p', progress < 1 ? 1 - (1 - progress) ** 3 : 0);
      if (progress < 1) requestAnimationFrame(fill);
    })(begin);
  });
}

/* Big buttons lean toward the pointer. */
if (!still && matchMedia('(hover: hover)').matches) {
  for (const button of $$('[data-magnetic]')) {
    button.addEventListener('pointermove', event => {
      const box = button.getBoundingClientRect();
      button.style.translate = `${(event.clientX - box.left - box.width / 2) * .12}px ${(event.clientY - box.top - box.height / 2) * .2}px`;
    });
    button.addEventListener('pointerleave', () => { button.style.translate = ''; });
  }
}

/* Marquee: a second copy makes the loop seamless. */
if (!still) {
  const track = $('#track');
  for (const item of [...track.children]) {
    const copy = item.cloneNode(true);
    copy.setAttribute('aria-hidden', 'true');
    track.append(copy);
  }
}

/* Sections rise into place. */
const revealer = new IntersectionObserver(entries => {
  for (const entry of entries) if (entry.isIntersecting) { entry.target.classList.add('in'); revealer.unobserve(entry.target); }
}, { threshold: .15 });
$$('.reveal').forEach(element => revealer.observe(element));

/* Scroll: the hero window tilts flat, and covered cards step back. */
const cards = $$('.card');
cards.forEach((card, index) => card.style.setProperty('--i', index));
const heroWindow = $('#heroWindow'), stage = $('.stage'), dock = $('.dock');
const heroButton = $('.hero .btn-big'), lastButton = $('.get .btn-big');
const onScreen = element => { const box = element.getBoundingClientRect(); return box.bottom > 60 && box.top < innerHeight; };
const sides = $$('[data-side]'), zooms = $$('[data-zoom]'), progressBar = $('#progress');
let queued = false, leanX = 0, leanY = 0;
function onScroll() {
  queued = false;
  dock.classList.toggle('on', heroButton.getBoundingClientRect().bottom < 60 && !onScreen(lastButton));
  progressBar.style.transform = `scaleX(${scrollY / Math.max(1, document.documentElement.scrollHeight - innerHeight)})`;
  progressBar.style.scale = 'none';
  if (still) return;
  const progress = clamp((innerHeight - stage.getBoundingClientRect().top) / (innerHeight * .8), 0, 1);
  heroWindow.style.transform = `rotateX(${(1 - progress) * 22 + leanY}deg) rotateY(${leanX}deg) scale(${.93 + progress * .07})`;
  // Side windows slide out from behind the main one as it flattens.
  for (const side of sides) {
    const way = Number(side.dataset.side);
    side.style.transform = `translateX(${-way * (1 - progress) * 45 + way * progress * 5}%) rotateY(${-way * 16}deg)`;
  }
  for (const image of zooms) {
    const seen = clamp((innerHeight - image.closest('.card').getBoundingClientRect().top) / (innerHeight * .85), 0, 1);
    image.style.transform = `scale(${1 + (1 - seen) * .9})`;
  }
  const tops = cards.map(card => card.getBoundingClientRect().top);
  cards.forEach((card, index) => {
    const next = tops[index + 1];
    const covered = next === undefined ? 0 : clamp(1 - (next - tops[index]) / card.offsetHeight, 0, 1);
    card.style.transform = covered ? `scale(${1 - covered * .04})` : '';
  });
}
addEventListener('scroll', () => { if (!queued) { queued = true; requestAnimationFrame(onScroll); } }, { passive: true });
addEventListener('resize', onScroll);
onScroll();

/* The hero window leans toward the pointer. */
if (!still && matchMedia('(hover: hover)').matches) {
  stage.addEventListener('pointermove', event => {
    const box = stage.getBoundingClientRect();
    leanX = ((event.clientX - box.left) / box.width - .5) * 5;
    leanY = (.5 - (event.clientY - box.top) / box.height) * 4;
    onScroll();
  });
  stage.addEventListener('pointerleave', () => { leanX = leanY = 0; onScroll(); });
}

/* Order book bars: decoration, not real data. */
const depth = $('#depth');
for (let row = 0; row < 7; row++) depth.append(document.createElement('i'));
const shuffleDepth = () => [...depth.children].forEach((row, index) => {
  row.style.setProperty('--b', clamp(.22 + index * .1 + Math.random() * .25, .1, 1));
  row.style.setProperty('--a', clamp(.22 + index * .1 + Math.random() * .25, .1, 1));
});
shuffleDepth();
if (!still) setInterval(() => { if (!document.hidden) shuffleDepth(); }, 900);

/* Hero background: a candle chart that keeps trading. Also decoration. */
const canvas = $('#market'), pen = canvas.getContext('2d');
const STEP = 26, candles = [];
let price = 0, offset = 0, last = 0, visible = true, frame = 0;
function addCandle() {
  const open = price;
  price += (Math.random() - .5) * 46 - price * .05 + 1.2;
  candles.push({ open, close: price, high: Math.max(open, price) + Math.random() * 16, low: Math.min(open, price) - Math.random() * 16 });
}
function size() {
  const ratio = Math.min(devicePixelRatio || 1, 2);
  canvas.width = canvas.clientWidth * ratio; canvas.height = canvas.clientHeight * ratio;
  pen.setTransform(ratio, 0, 0, ratio, 0, 0);
  while (candles.length < canvas.clientWidth / STEP + 3) addCandle();
  draw(1);
}
function draw(growth) {
  const width = canvas.clientWidth, height = canvas.clientHeight;
  const y = value => height * .47 - value * 1.9;
  pen.clearRect(0, 0, width, height);
  candles.forEach((candle, index) => {
    const x = width - (candles.length - index) * STEP + STEP - offset;
    if (x < -STEP) return;
    // Faint behind the headline, brighter toward the open right side.
    pen.globalAlpha = .05 + .42 * clamp((x / width - .42) / .58, 0, 1) ** 1.4;
    const close = index === candles.length - 1 ? candle.open + (candle.close - candle.open) * growth : candle.close;
    pen.fillStyle = pen.strokeStyle = close >= candle.open ? '#d4f274' : '#78857b';
    pen.beginPath(); pen.moveTo(x, y(candle.high)); pen.lineTo(x, y(candle.low)); pen.stroke();
    pen.fillRect(x - 7, Math.min(y(candle.open), y(close)), 14, Math.max(2, Math.abs(y(close) - y(candle.open))));
  });
  pen.globalAlpha = 1;
}
function tick(now) {
  if (!visible) { frame = 0; return; }
  const elapsed = Math.min(now - last, 50); last = now;
  offset += elapsed * .022;
  if (offset >= STEP) { offset -= STEP; addCandle(); candles.splice(0, candles.length - Math.ceil(canvas.clientWidth / STEP) - 3); }
  draw(offset / STEP);
  frame = requestAnimationFrame(tick);
}
new ResizeObserver(size).observe(canvas);
size();
if (!still) new IntersectionObserver(([entry]) => {
  visible = entry.isIntersecting;
  if (visible && !frame) { last = performance.now(); frame = requestAnimationFrame(tick); }
}).observe(canvas);

/* Screenshot viewer */
const viewer = $('#viewer');
for (const shot of $$('.shot')) shot.addEventListener('click', () => {
  const source = shot.querySelector('img'), image = viewer.querySelector('img');
  image.src = source.src; image.alt = source.alt;
  viewer.showModal();
});
viewer.addEventListener('click', event => { if (event.target === viewer || event.target.closest('button')) viewer.close(); });
