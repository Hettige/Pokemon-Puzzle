'use strict';
const $ = (id) => document.getElementById(id);
const board = $('board');
const NAMES = ['Ivysaur', 'Sandshrew', 'Pikachu', 'Squirtle', 'Meowth', 'Shellder', 'Magneton', 'Machoke', 'Arcanine', 'Electrode'];
const LEVELS = [3, 4, 5, 6, 7, 8, 9];
let picture = 0, level = 3, pieces = [], moves = 0, hints = 0, seconds = 0, timer = 0, selected = null, muted = false, audio;
// done: the board ignores input (before the shuffle, while paused and after solving).
let done = true, running = false;

function tone(freq, seconds_ = .1, delay = 0) {
  if (muted) return;
  audio ||= new (window.AudioContext || window.webkitAudioContext)();
  audio.resume();
  const osc = audio.createOscillator(), gain = audio.createGain(), t = audio.currentTime + delay;
  osc.type = 'triangle';
  osc.frequency.value = freq;
  gain.gain.setValueAtTime(.12, t);
  gain.gain.exponentialRampToValueAtTime(.001, t + seconds_);
  osc.connect(gain).connect(audio.destination);
  osc.start(t); osc.stop(t + seconds_);
}

const bestKey = (p = picture, size = level) => `pokepuzzle-${p}-${size}`;
const readBest = (p, size) => { try { return JSON.parse(localStorage.getItem(bestKey(p, size))); } catch { return null; } };
const clock = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
const image = () => `images/PZ${picture + 1}.webp`;
/** Three stars for close to the fewest possible swaps; a hint costs as much as a quarter of them. */
const rating = (m, size, used = 0) => { const n = size * size, cost = m + used * n / 4; return cost <= n * 1.1 ? 3 : cost <= n * 1.7 ? 2 : 1; };
const starText = (n) => '★★★'.slice(0, n) + '☆☆☆'.slice(n);
/** The best star rating earned on a picture at any level. */
const earned = (p) => Math.max(0, ...LEVELS.map((size) => { const b = readBest(p, size); return b ? rating(b.moves, size, b.hints) : 0; }));

function show(screen) {
  for (const id of ['home', 'play', 'about']) $(id).hidden = id !== screen;
  if (screen !== 'play') { clearInterval(timer); running = false; }
  if (screen === 'home') refresh();
  scrollTo(0, 0);
}

function buildMenu() {
  NAMES.forEach((name, i) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.innerHTML = `<img src="images/PZ${i + 1}.webp" alt=""><span>${name}<small></small></span>`;
    b.onclick = () => { picture = i; tone(520, .08); refresh(); if (innerWidth <= 760) $('sample').scrollIntoView({ behavior: 'smooth', block: 'center' }); };
    $('pictures').append(b);
  });
  LEVELS.forEach((size, i) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.innerHTML = `${i + 1}<small>${size}×${size}</small>`;
    b.setAttribute('aria-label', `Level ${i + 1}, ${size} by ${size}`);
    b.onclick = () => { level = size; tone(600, .08); refresh(); };
    $('levels').append(b);
  });
}

function refresh() {
  let solved = 0, stars = 0;
  [...$('pictures').children].forEach((b, i) => {
    const best = earned(i);
    stars += best;
    if (best) solved++;
    b.setAttribute('aria-pressed', i === picture);
    b.querySelector('small').textContent = starText(best);
  });
  [...$('levels').children].forEach((b, i) => b.setAttribute('aria-pressed', LEVELS[i] === level));
  const all = NAMES.flatMap((_, i) => LEVELS.map((size) => readBest(i, size))).filter(Boolean);
  $('t-solved').textContent = all.length;
  $('t-stars').textContent = stars;
  $('t-pictures').textContent = `${solved}/10`;
  $('sample').src = image();
  $('chosen').textContent = `${NAMES[picture]} · Level ${LEVELS.indexOf(level) + 1}`;
  const best = readBest(picture, level);
  $('record').textContent = best ? `Best: ${clock(best.seconds)} in ${best.moves} moves` : 'Not solved yet';
}

function place(p) {
  p.el.style.left = `${(p.cell % level) * (100 / level)}%`;
  p.el.style.top = `${Math.floor(p.cell / level) * (100 / level)}%`;
}

/** Shows the finished picture until the player presses start. */
function start() {
  show('play');
  $('guide').src = image();
  $('name').textContent = `${NAMES[picture]} · Level ${LEVELS.indexOf(level) + 1} (${level}×${level})`;
  board.textContent = '';
  board.classList.remove('solved');
  pieces = Array.from({ length: level * level }, (_, home) => {
    const el = document.createElement('button');
    el.type = 'button';
    el.className = 'piece';
    el.setAttribute('aria-label', `Piece ${home + 1}`);
    el.innerHTML = `<span>${home + 1}</span>`;
    Object.assign(el.style, {
      width: `${100 / level}%`, height: `${100 / level}%`, backgroundImage: `url(${image()})`, backgroundSize: `${level * 100}%`,
      backgroundPosition: `${((home % level) / (level - 1)) * 100}% ${(Math.floor(home / level) / (level - 1)) * 100}%`,
    });
    board.append(el);
    const p = { el, home, cell: home };
    drag(p);
    place(p);
    return p;
  });
  clearInterval(timer);
  moves = 0; hints = 0; seconds = 0; done = true; running = false; selected = null;
  $('begin').hidden = false;
  $('resume').hidden = true;
  status();
}

function tick() {
  clearInterval(timer);
  timer = setInterval(() => { if (!document.hidden) { seconds++; status(); } }, 1000);
}

function shuffle() {
  $('begin').hidden = true;
  const cells = pieces.map((_, i) => i);
  // Sattolo's method: a single cycle, so no piece starts in its own place.
  for (let i = cells.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * i); [cells[i], cells[j]] = [cells[j], cells[i]]; }
  pieces.forEach((p, i) => { p.cell = cells[i]; place(p); });
  done = false; running = true;
  tick();
  status();
}

function pause(on) {
  if (!running) return;
  done = on;
  $('resume').hidden = !on;
  selected?.el.classList.remove('selected');
  selected = null;
  if (on) clearInterval(timer); else tick();
  status();
}

/** Lights up a misplaced piece and the piece sitting where it belongs. */
function hint() {
  if (done) return;
  const wrong = pieces.filter((p) => p.cell !== p.home);
  const p = wrong[Math.floor(Math.random() * wrong.length)];
  const other = pieces.find((q) => q.cell === p.home);
  hints++;
  for (const x of [p, other]) { x.el.classList.remove('hinted'); void x.el.offsetWidth; x.el.classList.add('hinted'); }
  tone(740, .15);
  status();
}

function status() {
  const placed = pieces.filter((p) => p.cell === p.home).length;
  $('moves').textContent = moves;
  $('time').textContent = clock(seconds);
  $('stars').textContent = starText(rating(moves, level, hints));
  // Before the shuffle every piece is in place, which would read as already solved.
  const shown = $('begin').hidden ? placed : 0;
  $('placed').textContent = `${shown} of ${pieces.length}`;
  $('bar').style.width = `${(shown / pieces.length) * 100}%`;
  $('hint').disabled = $('pause').disabled = done;
  if (running) $('pause').disabled = false;
  $('pause').textContent = running && done ? '▶ Resume' : '⏸ Pause';
}

function swap(a, b) {
  if (a === b || done) return;
  [a.cell, b.cell] = [b.cell, a.cell];
  moves++;
  let landed = 0;
  for (const p of [a, b]) {
    place(p);
    if (p.cell !== p.home) continue;
    landed++;
    p.el.classList.remove('landed', 'hinted');
    void p.el.offsetWidth; // restarts the animation
    p.el.classList.add('landed');
  }
  tone(landed ? 660 : 330);
  if (landed) tone(880, .12, .08);
  status();
  if (pieces.every((p) => p.cell === p.home)) win();
}

function choose(p) {
  if (!selected) { selected = p; p.el.classList.add('selected'); tone(440, .05); return; }
  const first = selected;
  first.el.classList.remove('selected');
  selected = null;
  swap(first, p);
}

function drag(p) {
  let from = null;
  p.el.addEventListener('pointerdown', (e) => {
    if (done) return;
    from = { x: e.clientX, y: e.clientY, left: p.el.offsetLeft, top: p.el.offsetTop, moved: false };
    p.el.setPointerCapture(e.pointerId);
  });
  p.el.addEventListener('pointermove', (e) => {
    if (!from) return;
    const dx = e.clientX - from.x, dy = e.clientY - from.y;
    if (!from.moved && Math.hypot(dx, dy) < 8) return;
    from.moved = true;
    p.el.classList.add('dragging');
    p.el.style.left = `${from.left + dx}px`;
    p.el.style.top = `${from.top + dy}px`;
  });
  const end = (e) => {
    if (!from) return;
    const { moved } = from;
    from = null;
    if (!moved) return e.type === 'pointerup' && choose(p);
    const box = board.getBoundingClientRect();
    const col = Math.floor(((e.clientX - box.left) / box.width) * level), row = Math.floor(((e.clientY - box.top) / box.height) * level);
    p.el.classList.remove('dragging');
    selected?.el.classList.remove('selected');
    selected = null;
    const target = col >= 0 && col < level && row >= 0 && row < level && pieces.find((q) => q.cell === row * level + col);
    if (target && target !== p) swap(p, target); else place(p);
  };
  p.el.addEventListener('pointerup', end);
  p.el.addEventListener('pointercancel', end);
  // Keyboard: Enter or Space fires a click with no pointer.
  p.el.addEventListener('click', (e) => { if (e.detail === 0 && !done) choose(p); });
}

function win() {
  done = true; running = false;
  clearInterval(timer);
  board.classList.add('solved');
  status();
  [523, 659, 784, 1047].forEach((f, i) => tone(f, .25, i * .12));
  const best = readBest(picture, level);
  const better = !best || seconds < best.seconds;
  if (better) localStorage.setItem(bestKey(), JSON.stringify({ seconds, moves, hints }));
  $('won').textContent = starText(rating(moves, level, hints));
  $('result').textContent = `${moves} moves in ${clock(seconds)}. ${better ? 'A new best time!' : `Best: ${clock(best.seconds)}.`}`;
  confetti();
  setTimeout(() => { if (!$('play').hidden) $('win').showModal(); }, 900);
}

function confetti() {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const c = $('confetti'), g = c.getContext('2d');
  c.width = innerWidth; c.height = innerHeight;
  const bits = Array.from({ length: 160 }, () => ({ x: innerWidth / 2, y: innerHeight * .6, vx: (Math.random() - .5) * 900, vy: -300 - Math.random() * 800, color: `hsl(${Math.random() * 360} 90% 62%)`, a: Math.random() * 6 }));
  let last = performance.now(), life = 2.6;
  requestAnimationFrame(function step(now) {
    const dt = Math.min(.033, (now - last) / 1000);
    last = now; life -= dt;
    g.clearRect(0, 0, c.width, c.height);
    if (life <= 0) return;
    for (const b of bits) {
      b.vy += 900 * dt; b.vx *= 1 - .9 * dt; b.vy *= 1 - .5 * dt;
      b.x += b.vx * dt; b.y += b.vy * dt; b.a += dt * 8;
      g.save(); g.translate(b.x, b.y); g.rotate(b.a); g.fillStyle = b.color; g.fillRect(-5, -3, 10, 6); g.restore();
    }
    requestAnimationFrame(step);
  });
}

const peek = (on) => { board.style.opacity = on ? 0 : ''; $('wrap').style.background = on ? `url(${image()}) center / cover` : ''; };
$('go').onclick = start;
$('begin').onclick = shuffle;
$('reset').onclick = () => { start(); };
$('hint').onclick = hint;
$('pause').onclick = () => pause($('resume').hidden);
$('resume').onclick = () => pause(false);
$('peek').addEventListener('pointerdown', () => peek(true));
for (const type of ['pointerup', 'pointerleave', 'pointercancel', 'blur']) $('peek').addEventListener(type, () => peek(false));
$('peek').addEventListener('keydown', (e) => { if (e.key === ' ' || e.key === 'Enter') peek(true); });
$('peek').addEventListener('keyup', () => peek(false));
$('numbers').onclick = () => $('numbers').setAttribute('aria-pressed', board.classList.toggle('numbered'));
$('mute').onclick = () => { muted = !muted; $('mute').setAttribute('aria-pressed', muted); $('mute').textContent = muted ? '🔇 Muted' : '🔊 Sound'; };
document.querySelectorAll('[data-go]').forEach((b) => { b.onclick = () => show(b.dataset.go); });
addEventListener('keydown', (e) => {
  if ($('play').hidden || $('win').open) return;
  const key = e.key.toLowerCase();
  if (key === 'p' || key === 'escape') pause($('resume').hidden);
  else if (key === 'h') hint();
});
$('win').addEventListener('close', () => {
  const choice = $('win').returnValue;
  if (choice === 'next') { picture = (picture + 1) % NAMES.length; start(); }
  else if (choice === 'again') start();
  else show('home');
});
buildMenu();
refresh();
