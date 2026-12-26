import { ALGORITHMS, byId, trace } from './algorithms.js';
import { SHAPES, makeInput } from './inputs.js';
import { DYES, dyeAll } from './dyes.js';
import { Loom } from './loom.js';
import { describe, drawStructure } from './structures.js';
import { Race } from './race.js';
import { Growth } from './growth.js';
import { Sound } from './sound.js';

const $ = (id) => document.getElementById(id);
const SIZES = [16, 32, 48, 96];
const SPEEDS = [
  { id: 'slow', name: 'Slow', seconds: 45 },
  { id: 'normal', name: 'Normal', seconds: 16 },
  { id: 'fast', name: 'Fast', seconds: 6 },
];
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

// ---------------------------------------------------------------- state

const state = { sort: 'merge', shape: 'shuffled', size: 48, speed: 'normal', dye: 'dusk', seed: 7 };

function readLink() {
  const link = new URLSearchParams(location.hash.slice(1));
  if (byId[link.get('sort')]) state.sort = link.get('sort');
  if (SHAPES.some((s) => s.id === link.get('shape'))) state.shape = link.get('shape');
  if (SIZES.includes(Number(link.get('size')))) state.size = Number(link.get('size'));
  if (DYES.some((d) => d.id === link.get('dye'))) state.dye = link.get('dye');
  const seed = Number(link.get('seed'));
  if (Number.isInteger(seed) && seed > 0 && seed < 1e6) state.seed = seed;
}

function writeLink() {
  const { sort, shape, size, dye, seed } = state;
  history.replaceState(null, '', `#${new URLSearchParams({ sort, shape, size, dye, seed })}`);
}

const loom = new Loom($('stage'));
const sound = new Sound();
let tape;
let colors;
let head = 0; // current frame, fractional while playing
let playing = false;
let lastTime;
let opening = true; // the first play is quick, so the picture arrives early

// ---------------------------------------------------------------- drawing

let shownLine = -1;

function render() {
  const index = Math.min(tape.frames.length - 1, Math.floor(head));
  const frame = tape.frames[index];
  loom.draw(index);
  drawStructure($('structure'), frame, tape, colors);
  $('structure-caption').textContent = describe(frame, tape);

  const scrub = $('scrub');
  scrub.value = index;
  scrub.style.setProperty('--fill', `${(index / (tape.frames.length - 1)) * 100}%`);

  const bold = (n) => Object.assign(document.createElement('b'), { textContent: n.toLocaleString('en-US') });
  $('counts').replaceChildren(bold(frame.compares), ' comparisons, ', bold(frame.writes), ' writes');

  if (frame.line !== shownLine) {
    shownLine = frame.line;
    [...$('code').children].forEach((el, k) => el.classList.toggle('on', k + 1 === frame.line));
  }
}

function setPlaying(on) {
  playing = on;
  lastTime = undefined;
  $('play').classList.toggle('playing', on);
  $('play').setAttribute('aria-label', on ? 'Pause' : 'Play');
  if (on) {
    if (head >= tape.frames.length - 1) head = 0;
    requestAnimationFrame(tick);
  }
}

function tick(now) {
  if (!playing) return;
  const elapsed = Math.min(now - (lastTime ?? now), 100) / 1000;
  lastTime = now;
  const seconds = opening ? 6 : SPEEDS.find((s) => s.id === state.speed).seconds;
  const before = Math.floor(head);
  head += (elapsed / seconds) * tape.frames.length;
  if (head >= tape.frames.length - 1) {
    head = tape.frames.length - 1;
    opening = false;
    render();
    setPlaying(false);
    return;
  }
  if (Math.floor(head) !== before) {
    const { ids } = tape.frames[Math.floor(head)];
    if (ids.length) sound.pluck(tape.values[ids[0]] / tape.n);
    render();
  }
  requestAnimationFrame(tick);
}

function step(by) {
  setPlaying(false);
  head = Math.min(tape.frames.length - 1, Math.max(0, Math.floor(head) + by));
  render();
}

// ---------------------------------------------------------------- loading

function load({ play = !still, link = true } = {}) {
  const algorithm = byId[state.sort];
  const values = makeInput(state.shape, state.size, state.seed);
  tape = trace(algorithm, values);
  colors = dyeAll(state.dye, values);
  loom.load(tape, colors);
  $('scrub').max = tape.frames.length - 1;

  $('algorithm-name').textContent = `${algorithm.name} Sort`;
  $('structure-name').textContent = algorithm.structure;
  $('idea').textContent = algorithm.idea;
  $('why').textContent = algorithm.why;
  $('stage').setAttribute('aria-label', `${algorithm.name} sort of ${state.size} numbers drawn as woven threads: ${tape.compares} comparisons and ${tape.writes} writes.`);
  $('code').replaceChildren(...algorithm.code.map((line) => Object.assign(document.createElement('span'), { textContent: line })));
  shownLine = -1;

  head = play ? 0 : tape.frames.length - 1;
  setPlaying(play);
  render();
  if (link) writeLink();
}

function choices(host, options, key, after) {
  const buttons = options.map(({ id, name }) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = name;
    button.addEventListener('click', () => {
      state[key] = id;
      mark();
      after(button);
    });
    host.append(button);
    return [id, button];
  });
  const mark = () => buttons.forEach(([id, b]) => b.setAttribute('aria-pressed', id === state[key]));
  mark();
  return mark;
}

// ---------------------------------------------------------------- wiring

readLink();
const race = new Race($('lanes'), $('race-start'));
const growth = new Growth($('chart'), $('table'));

const pickSort = (button) => {
  opening = false;
  button.scrollIntoView({ behavior: still ? 'auto' : 'smooth', block: 'nearest', inline: 'center' });
  growth.choose(state.sort);
  load();
};
const marks = [
  choices($('tabs'), ALGORITHMS, 'sort', pickSort),
  choices($('shape'), SHAPES, 'shape', () => { load(); race.load(state); }),
  choices($('size'), SIZES.map((n) => ({ id: n, name: String(n) })), 'size', () => load()),
  choices($('speed'), SPEEDS, 'speed', () => {}),
  choices($('dye'), DYES, 'dye', () => {
    colors = dyeAll(state.dye, tape.values);
    loom.load(tape, colors);
    render();
    race.load(state);
    writeLink();
  }),
];

$('play').addEventListener('click', () => {
  opening = false;
  setPlaying(!playing);
});
$('back').addEventListener('click', () => step(-1));
$('forward').addEventListener('click', () => step(1));
$('scrub').addEventListener('input', (event) => {
  setPlaying(false);
  head = Number(event.target.value);
  render();
});
$('shuffle').addEventListener('click', () => {
  state.seed = 1 + Math.floor(Math.random() * 99999);
  load();
  race.load(state);
});
$('sound').addEventListener('click', () => {
  const on = sound.toggle();
  $('sound').textContent = on ? 'Sound On' : 'Sound Off';
  $('sound').setAttribute('aria-pressed', on);
});
$('save').addEventListener('click', () => {
  loom.poster().toBlob((blob) => {
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `sortweave-${state.sort}-${state.size}.png`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  });
});

document.addEventListener('keydown', (event) => {
  if (event.metaKey || event.ctrlKey || event.altKey) return;
  if (event.target.closest('input, button, a, pre, [tabindex]')) return;
  const { top, bottom } = $('stage').getBoundingClientRect();
  if (bottom < 0 || top > innerHeight) return; // leave the keys alone once the loom is off screen
  if (event.key === ' ') setPlaying(!playing);
  else if (event.key === 'ArrowRight') step(1);
  else if (event.key === 'ArrowLeft') step(-1);
  else return;
  event.preventDefault();
});

window.addEventListener('hashchange', () => {
  if (!location.hash.includes('=')) return; // a jump to a section, not a shared weave
  readLink();
  marks.forEach((mark) => mark());
  growth.choose(state.sort);
  load();
  race.load(state);
});

new ResizeObserver(() => tape && render()).observe($('stage'));
document.fonts?.ready.then(() => tape && render());

growth.choose(state.sort);
load({ link: false });
race.load(state);
const pressed = $('tabs').querySelector('[aria-pressed="true"]');
const strip = $('tabs').parentElement;
strip.scrollLeft = pressed.offsetLeft - (strip.clientWidth - pressed.offsetWidth) / 2;

// Run the first race when it scrolls into view.
if (!still) {
  const seen = new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting) return;
    seen.disconnect();
    if (!race.started) race.start();
  }, { threshold: 0.35 });
  seen.observe($('lanes'));
}
