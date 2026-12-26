import { ALGORITHMS, byId, trace } from './core/algorithms.js';
import { everyday, EXAMPLES, makeInput, parseNumbers, SHAPES } from './core/inputs.js';
import { DYES, dyeAll } from './core/dyes.js';
import { Loom } from './view/loom.js';
import { Numbers } from './view/numbers.js';
import { explain } from './core/steps.js';
import { describe, drawStructure } from './view/structures.js';
import { Race } from './view/race.js';
import { Growth } from './view/growth.js';
import { Sound } from './view/sound.js';

const $ = (id) => document.getElementById(id);
const VIEWS = [{ id: 'cloth', name: 'Cloth' }, { id: 'numbers', name: 'Numbers' }];
const SIZES = { cloth: [16, 32, 48, 96], numbers: [6, 8, 12, 16] };
const ORDERS = [...SHAPES, { id: 'own', name: 'Your Own' }];
// Cloth plays in a set time. Numbers play at a reading pace, step by step.
const SPEEDS = [
  { id: 'slow', name: 'Slow', seconds: 45, step: 1.3 },
  { id: 'normal', name: 'Normal Speed', seconds: 16, step: 0.6 },
  { id: 'fast', name: 'Fast', seconds: 6, step: 0.2 },
];
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

// ---------------------------------------------------------------- state

const state = {
  sort: 'merge', view: 'cloth', shape: 'shuffled', sizes: { cloth: 48, numbers: 8 }, speed: 'normal', dye: 'dusk', seed: 7,
  own: [42, 7, 19, 88, 3, 61, 25, 50],
};

function readLink() {
  const link = new URLSearchParams(location.hash.slice(1));
  if (byId[link.get('sort')]) state.sort = link.get('sort');
  if (VIEWS.some((v) => v.id === link.get('view'))) state.view = link.get('view');
  if (SHAPES.some((s) => s.id === link.get('shape'))) state.shape = link.get('shape');
  const { values } = parseNumbers(link.get('own') ?? '');
  if (link.get('shape') === 'own' && values) Object.assign(state, { shape: 'own', own: values });
  if (SIZES[state.view].includes(Number(link.get('size')))) state.sizes[state.view] = Number(link.get('size'));
  if (DYES.some((d) => d.id === link.get('dye'))) state.dye = link.get('dye');
  const seed = Number(link.get('seed'));
  if (Number.isInteger(seed) && seed > 0 && seed < 1e6) state.seed = seed;
}

function writeLink() {
  const { sort, view, shape, dye, seed, own } = state;
  const rest = shape === 'own' ? { own: own.join(' ') } : { size: state.sizes[view], seed };
  history.replaceState(null, '', `#${new URLSearchParams({ sort, view, shape, ...rest, dye })}`);
}

function input() {
  if (state.shape === 'own') return state.own;
  const values = makeInput(state.shape, state.sizes[state.view], state.seed);
  return state.view === 'numbers' ? everyday(values, state.seed) : values;
}

const loom = new Loom($('stage'));
const numbers = new Numbers($('numbers'));
const sound = new Sound();
let tape;
let colors;
let head = 0; // current frame, fractional while playing
let playing = false;
let lastTime;
let opening = true; // the first play is quick, so the picture arrives early
let pinned = null; // a thread held in focus by a click

// ---------------------------------------------------------------- drawing

let shownLine = -1;
const make = (tag, text, className) => {
  const node = document.createElement(tag);
  if (text !== undefined) node.textContent = text;
  if (className) node.className = className;
  return node;
};

const at = () => Math.min(tape.frames.length - 1, Math.floor(head));

function render() {
  const index = at();
  const frame = tape.frames[index];
  if (state.view === 'cloth') loom.draw(index);
  else numbers.draw(index);
  drawStructure($('structure'), frame, tape, colors);
  $('structure-caption').textContent = describe(frame, tape);
  $('say').textContent = explain(frame, tape);

  const scrub = $('scrub');
  scrub.value = index;
  scrub.style.setProperty('--fill', `${(index / (tape.frames.length - 1)) * 100}%`);
  scrub.setAttribute('aria-valuetext', `Step ${index} of ${tape.frames.length - 1}. ${$('say').textContent}`);

  const bold = (n) => make('b', n.toLocaleString('en-US'));
  $('counts').replaceChildren(bold(frame.compares), ' comparisons, ', bold(frame.writes), ' writes');

  if (frame.line !== shownLine) {
    shownLine = frame.line;
    [...$('code').children].forEach((el, k) => el.classList.toggle('on', k + 1 === frame.line));
    const on = $('code').children[frame.line - 1];
    const box = $('code');
    if (on && box.scrollHeight > box.clientHeight + 2) {
      const middle = on.offsetTop - box.offsetTop - box.clientHeight / 2;
      box.scrollTop = middle;
    }
  }
}

function setPlaying(on) {
  playing = on;
  lastTime = undefined;
  $('play').classList.toggle('playing', on);
  $('play').setAttribute('aria-label', on ? 'Pause' : 'Play');
  if (on) {
    if (head >= tape.frames.length - 1) {
      head = 0;
      numbers.jump = true;
    }
    requestAnimationFrame(tick);
  }
}

function tick(now) {
  if (!playing) return;
  const elapsed = Math.min(now - (lastTime ?? now), 100) / 1000;
  lastTime = now;
  const speed = SPEEDS.find((s) => s.id === state.speed);
  const before = Math.floor(head);
  head += state.view === 'numbers' ? elapsed / speed.step : (elapsed / (opening ? 6 : speed.seconds)) * tape.frames.length;
  if (head >= tape.frames.length - 1) {
    head = tape.frames.length - 1;
    opening = false;
    render();
    setPlaying(false);
    return;
  }
  if (Math.floor(head) !== before) {
    const { ids } = tape.frames[Math.floor(head)];
    if (ids.length) sound.pluck(tape.values[ids[0]] / Math.max(1, loom.max));
    render();
  }
  requestAnimationFrame(tick);
}

function goTo(index) {
  opening = false;
  setPlaying(false);
  head = Math.min(tape.frames.length - 1, Math.max(0, index));
  render();
}
const step = (by) => goTo(at() + by);

/** Jump to the next time a line of code runs, wrapping to the start. */
function runLine(line) {
  const here = at();
  const next = tape.frames.findIndex((f, k) => k > here && f.line === line);
  goTo(next >= 0 ? next : tape.frames.findIndex((f) => f.line === line));
}

// ---------------------------------------------------------------- loading

function load({ play = !still, link = true } = {}) {
  const algorithm = byId[state.sort];
  const values = input();
  const cloth = state.view === 'cloth';
  tape = trace(algorithm, values);
  colors = dyeAll(state.dye, values);
  loom.load(tape, colors);
  numbers.load(tape, colors);
  release();
  $('stage').hidden = !cloth;
  $('numbers').hidden = cloth;
  $('stage-box').classList.toggle('cloth', cloth);
  $('save').disabled = !cloth;
  $('scrub').max = tape.frames.length - 1;

  $('algorithm-name').textContent = `${algorithm.name} Sort`;
  $('structure-name').textContent = algorithm.structure;
  $('idea').textContent = algorithm.idea;
  $('why').textContent = algorithm.why;
  $('stage').setAttribute('aria-label', `${algorithm.name} sort of ${tape.n} numbers drawn as woven threads: ${tape.compares} comparisons and ${tape.writes} writes.`);
  const runs = new Set(tape.frames.map((f) => f.line));
  $('code').replaceChildren(...algorithm.code.map((text, k) => {
    const line = make(runs.has(k + 1) ? 'button' : 'span', text);
    if (runs.has(k + 1)) {
      line.type = 'button';
      line.addEventListener('click', () => runLine(k + 1));
    }
    return line;
  }));
  $('facts').replaceChildren(...[
    ['Best', algorithm.best], ['Average', algorithm.average], ['Worst', algorithm.worst],
    ['Extra memory', algorithm.memory], ['Stable', algorithm.stable ? 'Yes' : 'No'], ['Steps here', tape.work.toLocaleString('en-US')],
  ].map(([name, value]) => {
    const row = make('div');
    row.append(make('dt', name), make('dd', value));
    return row;
  }));
  $('examples').replaceChildren(...EXAMPLES.map((example) => {
    const button = make('button');
    button.type = 'button';
    button.append(make('b', example.name), make('span', example.values.join('  ')), make('em', `${trace(algorithm, example.values, { record: false }).work} steps`));
    button.addEventListener('click', () => openNumbers(example.values));
    return button;
  }));
  shownLine = -1;

  head = play ? 0 : tape.frames.length - 1;
  setPlaying(play);
  render();
  if (link) writeLink();
}

// ---------------------------------------------------------------- controls

function choices(host, options, get, set) {
  const buttons = options.map(({ id, name }) => {
    const button = make('button', name);
    button.type = 'button';
    button.addEventListener('click', () => {
      set(id, button);
      mark();
    });
    host.append(button);
    return [id, button];
  });
  const mark = () => buttons.forEach(([id, b]) => b.setAttribute('aria-pressed', id === get()));
  mark();
  return mark;
}

function menu(host, options, get, set) {
  const mark = () => {
    const list = typeof options === 'function' ? options() : options;
    host.replaceChildren(...list.map(({ id, name }) => new Option(name, id)));
    host.value = get();
  };
  host.addEventListener('change', () => set(host.value));
  mark();
  return mark;
}

const refresh = () => marks.forEach((mark) => mark());
const showOwn = () => {
  const own = state.shape === 'own';
  $('own').hidden = !own;
  $('size').hidden = own;
  $('shuffle').hidden = own;
  if (own) $('own-text').value = state.own.join(', ');
  $('own-note').textContent = '';
};

/** Show these numbers in the numbers view. */
function openNumbers(values) {
  opening = false;
  Object.assign(state, { view: 'numbers', shape: 'own', own: values });
  refresh();
  showOwn();
  load();
  race.load(state);
  $('loom').scrollIntoView();
}

function openSort(id) {
  opening = false;
  state.sort = id;
  refresh();
  const button = $('tabs').children[ALGORITHMS.findIndex((a) => a.id === id)];
  const strip = $('tabs').parentElement;
  strip.scrollTo({ left: button.offsetLeft - (strip.clientWidth - button.offsetWidth) / 2, behavior: still ? 'auto' : 'smooth' });
  growth.choose(id);
  load();
}

readLink();
const race = new Race($('lanes'), $('race-start'), $('race-scrub'), (id) => {
  openSort(id);
  $('loom').scrollIntoView();
});
const growth = new Growth($('chart'), $('table'), $('scale'));

const marks = [
  choices($('tabs'), ALGORITHMS, () => state.sort, openSort),
  choices($('view'), VIEWS, () => state.view, (id) => {
    opening = false;
    state.view = id;
    refresh();
    load();
  }),
  menu($('shape'), ORDERS, () => state.shape, (id) => {
    state.shape = id;
    showOwn();
    load();
    race.load(state);
    if (id === 'own') $('own-text').focus();
  }),
  menu($('size'), () => SIZES[state.view].map((n) => ({ id: n, name: `${n} ${state.view === 'cloth' ? 'Threads' : 'Numbers'}` })), () => state.sizes[state.view], (n) => {
    state.sizes[state.view] = Number(n);
    load();
  }),
  menu($('speed'), SPEEDS, () => state.speed, (id) => (state.speed = id)),
  menu($('dye'), DYES.map(({ id, name }) => ({ id, name: `${name} Colors` })), () => state.dye, (id) => {
    state.dye = id;
    colors = dyeAll(id, tape.values);
    loom.load(tape, colors);
    numbers.load(tape, colors);
    render();
    race.load(state);
    writeLink();
  }),
];
showOwn();

$('own').addEventListener('submit', (event) => {
  event.preventDefault();
  const { values, error } = parseNumbers($('own-text').value);
  $('own-note').textContent = error ?? '';
  $('own-text').setAttribute('aria-invalid', Boolean(error));
  if (error) return;
  state.own = values;
  opening = false;
  load();
  race.load(state);
});

$('play').addEventListener('click', () => {
  opening = false;
  setPlaying(!playing);
});
$('back').addEventListener('click', () => step(-1));
$('forward').addEventListener('click', () => step(1));
$('scrub').addEventListener('input', (event) => goTo(Number(event.target.value)));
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
    link.download = `sortweave-${state.sort}-${tape.n}.png`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  });
});

// ---------------------------------------------------------------- hands on the cloth

function follow(id, x, y) {
  if (loom.focus !== id) {
    loom.focus = id;
    if (!playing) render();
  }
  const tip = $('thread-tip');
  if (id === null) {
    tip.hidden = true;
    return;
  }
  const { value, from, to, moves } = loom.story(id);
  tip.replaceChildren(make('b', value), make('span', `Slot ${from} to slot ${to}`), make('span', moves === 1 ? 'Moves once' : moves ? `Moves ${moves} times` : 'Never moves'));
  tip.hidden = false;
  const box = $('stage-box');
  const left = x + 18 + tip.offsetWidth > box.clientWidth ? x - 18 - tip.offsetWidth : x + 18;
  tip.style.transform = `translate(${Math.max(0, left)}px, ${Math.min(Math.max(0, y - 20), box.clientHeight - tip.offsetHeight)}px)`;
}

function release() {
  pinned = null;
  loom.focus = null;
  $('thread-tip').hidden = true;
}

{
  const stage = $('stage');
  let drag = null;
  const spot = (event) => {
    const box = stage.getBoundingClientRect();
    return [event.clientX - box.left, event.clientY - box.top];
  };
  stage.addEventListener('pointerdown', (event) => {
    if (event.button > 0) return;
    stage.setPointerCapture(event.pointerId);
    drag = { x: event.clientX, moved: false };
  });
  stage.addEventListener('pointermove', (event) => {
    const [x, y] = spot(event);
    if (drag && (drag.moved || Math.abs(event.clientX - drag.x) > 5)) {
      if (!drag.moved) release();
      drag.moved = true;
      goTo(loom.hit(x, y, at()).frame);
    } else if (!drag && pinned === null && event.pointerType !== 'touch') follow(loom.hit(x, y, at()).id, x, y);
  });
  const lift = (event) => {
    if (drag && !drag.moved && event.type === 'pointerup') {
      const [x, y] = spot(event);
      const { id } = loom.hit(x, y, at());
      const same = pinned === id;
      pinned = same ? null : id;
      follow(same && event.pointerType === 'touch' ? null : id, x, y);
      if (same) release();
      if (!playing) render();
    }
    drag = null;
  };
  stage.addEventListener('pointerup', lift);
  stage.addEventListener('pointercancel', lift);
  stage.addEventListener('pointerleave', () => pinned === null && !drag && follow(null));
}

document.addEventListener('keydown', (event) => {
  if (event.metaKey || event.ctrlKey || event.altKey) return;
  if (event.key === 'Escape' && pinned !== null) {
    release();
    render();
    return;
  }
  if (event.target.closest('input, button, select, a, [tabindex]')) return;
  const { top, bottom } = $('stage-box').getBoundingClientRect();
  if (bottom < 0 || top > innerHeight) return; // leave the keys alone once the loom is off screen
  if (event.key === ' ') {
    opening = false;
    setPlaying(!playing);
  } else if (event.key === 'ArrowRight') step(1);
  else if (event.key === 'ArrowLeft') step(-1);
  else return;
  event.preventDefault();
});

window.addEventListener('hashchange', () => {
  if (!location.hash.includes('=')) return; // a jump to a section, not a shared weave
  readLink();
  refresh();
  showOwn();
  growth.choose(state.sort);
  load();
  race.load(state);
});

new ResizeObserver(() => {
  numbers.jump = true;
  if (tape) render();
}).observe($('stage-box'));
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
