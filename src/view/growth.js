// Measured growth: run every sort at many sizes and plot the work it did.

import { ALGORITHMS, trace } from '../core/algorithms.js';
import { makeInput } from '../core/inputs.js';

const SIZES = Array.from({ length: 17 }, (_, k) => k * 16);
const RUNS = 3;
const SVG = 'http://www.w3.org/2000/svg';

const measure = (algorithm) =>
  SIZES.map((n) => {
    if (!n) return 0;
    let total = 0;
    for (let seed = 1; seed <= RUNS; seed++) {
      total += trace(algorithm, makeInput('shuffled', n, seed * 101), { record: false }).work;
    }
    return Math.round(total / RUNS);
  });

const el = (name, attributes = {}, text) => {
  const node = document.createElementNS(SVG, name);
  for (const [k, v] of Object.entries(attributes)) node.setAttribute(k, v);
  if (text !== undefined) node.textContent = text;
  return node;
};

const format = (n) => n.toLocaleString('en-US');

const SLOW = ['bubble', 'insertion', 'selection'];

export class Growth {
  constructor(host, table, scale) {
    this.host = host;
    this.table = table;
    this.data = ALGORITHMS.map((algorithm) => ({ algorithm, points: measure(algorithm) }));
    this.fast = false; // zoomed in on the seven quick ones
    this.chosen = 'merge';
    this.tip = document.createElement('div');
    this.tip.className = 'tip';
    this.buildTable();
    this.scale = [['All Ten', false], ['The Fast Seven', true]].map(([name, fast]) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = name;
      button.addEventListener('click', () => {
        this.fast = fast;
        if (fast && SLOW.includes(this.chosen)) this.choose('merge');
        else this.draw();
      });
      scale.append(button);
      return [fast, button];
    });
    new ResizeObserver(() => this.draw()).observe(host);
  }

  choose(id) {
    this.chosen = id;
    if (SLOW.includes(id)) this.fast = false;
    for (const row of this.table.tBodies[0].rows) {
      const on = row.dataset.id === id;
      row.classList.toggle('on', on);
      row.querySelector('button').setAttribute('aria-pressed', on);
    }
    this.draw();
  }

  buildTable() {
    const columns = ['Sort', 'Structure', 'Best', 'Average', 'Worst', 'Extra memory', 'Stable', 'Steps at 256'];
    const head = this.table.createTHead().insertRow();
    for (const name of columns) {
      const th = document.createElement('th');
      th.scope = 'col';
      th.textContent = name;
      head.append(th);
    }
    const body = this.table.createTBody();
    for (const { algorithm: a, points } of this.data) {
      const row = body.insertRow();
      row.dataset.id = a.id;
      const button = document.createElement('button');
      button.textContent = a.name;
      row.insertCell().append(button);
      for (const text of [a.structure, a.best, a.average, a.worst, a.memory, a.stable ? 'Yes' : 'No', format(points.at(-1))]) {
        row.insertCell().textContent = text;
      }
      row.addEventListener('click', () => this.choose(a.id));
    }
  }

  /** Name every line at its right end. Lines that finish together share a label. */
  nameEnds(svg, chosen, left, y) {
    if (this.fast) {
      // One label each, nudged down so none touch.
      let floor = -Infinity;
      const list = this.data.filter((d) => !SLOW.includes(d.algorithm.id)).sort((a, b) => b.points.at(-1) - a.points.at(-1));
      for (const d of list) {
        floor = Math.max(floor + 18, y(d.points.at(-1)) + 4);
        svg.append(el('text', { x: left, y: floor, class: d === chosen ? 'end' : 'other' }, d.algorithm.name));
      }
      return;
    }
    const groups = [['bubble'], ['insertion', 'selection'], ALGORITHMS.map((a) => a.id).filter((id) => !SLOW.includes(id))];
    for (const ids of groups) {
      const members = this.data.filter((d) => ids.includes(d.algorithm.id));
      const on = members.includes(chosen);
      const at = y(on ? chosen.points.at(-1) : members.reduce((n, d) => n + d.points.at(-1), 0) / members.length);
      const put = (text, dy, name) => svg.append(el('text', { x: left, y: at + dy, class: name }, text));
      if (on) {
        put(chosen.algorithm.name, 5, 'end');
        if (members.length > 2) put('and six others', 21, 'other');
      } else if (members.length > 2) put('Seven others', 4, 'other');
      else members.forEach((d, k) => put(d.algorithm.name, members.length === 1 ? 4 : k * 16 - 3, 'other'));
    }
  }

  draw() {
    const W = this.host.clientWidth;
    if (!W || !this.scale) return;
    for (const [fast, button] of this.scale) button.setAttribute('aria-pressed', fast === this.fast);
    const step = this.fast ? 1000 : 20000;
    this.top = this.fast ? Math.ceil((Math.max(...this.data.filter((d) => !SLOW.includes(d.algorithm.id)).flatMap((d) => d.points)) * 1.04) / step) * step : 70000;
    const small = W < 600;
    const H = small ? 320 : 460;
    const pad = { top: 16, right: small ? 92 : 112, bottom: 36, left: small ? 36 : 44 };
    const x = (n) => pad.left + (n / 256) * (W - pad.left - pad.right);
    const y = (v) => H - pad.bottom - (v / this.top) * (H - pad.top - pad.bottom);
    const svg = el('svg', { viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': 'Steps taken by each sort as the array grows. The table below has the values at 256.' });

    for (let v = 0; v <= this.top; v += step) {
      svg.append(el('line', { x1: pad.left, x2: W - pad.right, y1: y(v), y2: y(v), stroke: 'var(--grid)' }));
      svg.append(el('text', { x: pad.left - 8, y: y(v) + 4, 'text-anchor': 'end' }, v ? `${v / 1000}K` : '0'));
    }
    for (const n of [0, 64, 128, 192, 256]) svg.append(el('text', { x: x(n), y: H - 12, 'text-anchor': 'middle' }, n));

    const line = (points) => points.map((v, k) => `${k ? 'L' : 'M'}${x(SIZES[k]).toFixed(1)} ${y(v).toFixed(1)}`).join('');
    const chosen = this.data.find((d) => d.algorithm.id === this.chosen);
    const seen = this.data.filter((d) => !this.fast || !SLOW.includes(d.algorithm.id));
    for (const d of seen) {
      if (d !== chosen) svg.append(el('path', { d: line(d.points), fill: 'none', stroke: 'var(--quiet-line)', 'stroke-width': 1.5, 'stroke-linejoin': 'round' }));
    }
    svg.append(el('path', { d: line(chosen.points), fill: 'none', stroke: 'var(--blue)', 'stroke-width': 3, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' }));
    svg.append(el('circle', { cx: x(256), cy: y(chosen.points.at(-1)), r: 5, fill: 'var(--blue)', stroke: 'var(--bg)', 'stroke-width': 2 }));
    this.nameEnds(svg, chosen, x(256) + 12, y);

    const cross = el('line', { y1: pad.top, y2: H - pad.bottom, stroke: 'var(--ink-2)', opacity: 0 });
    svg.append(cross);
    const point = (event) => {
      const at = event.clientX - this.host.getBoundingClientRect().left;
      const k = Math.min(SIZES.length - 1, Math.max(1, Math.round(((at - pad.left) / (W - pad.left - pad.right)) * (SIZES.length - 1))));
      cross.setAttribute('x1', x(SIZES[k]));
      cross.setAttribute('x2', x(SIZES[k]));
      cross.setAttribute('opacity', 1);
      const title = document.createElement('strong');
      title.textContent = `${SIZES[k]} numbers`;
      const rows = [...seen].sort((a, b) => b.points[k] - a.points[k]).map((d) => {
        const row = document.createElement('div');
        row.classList.toggle('on', d === chosen);
        const name = document.createElement('span');
        const value = document.createElement('span');
        name.textContent = d.algorithm.name;
        value.textContent = format(d.points[k]);
        row.append(name, value);
        return row;
      });
      this.tip.replaceChildren(title, ...rows);
      this.tip.classList.add('on');
      const tw = this.tip.offsetWidth;
      const left = x(SIZES[k]) + 16 + tw > W ? x(SIZES[k]) - 16 - tw : x(SIZES[k]) + 16;
      this.tip.style.transform = `translate(${Math.max(0, left)}px, ${pad.top}px)`;
    };
    svg.addEventListener('pointermove', point);
    svg.addEventListener('pointerdown', point);
    // Pick the line nearest to a click.
    svg.addEventListener('click', (event) => {
      const box = this.host.getBoundingClientRect();
      const at = Math.min(256, Math.max(0, ((event.clientX - box.left - pad.left) / (W - pad.left - pad.right)) * 256)) / 16;
      const k = Math.min(SIZES.length - 2, Math.floor(at));
      const off = (d) => Math.abs(y(d.points[k] + (d.points[k + 1] - d.points[k]) * (at - k)) - (event.clientY - box.top));
      const nearest = seen.reduce((a, b) => (off(b) < off(a) ? b : a));
      if (off(nearest) < 40) this.choose(nearest.algorithm.id);
    });
    svg.addEventListener('pointerleave', () => {
      cross.setAttribute('opacity', 0);
      this.tip.classList.remove('on');
    });
    this.host.replaceChildren(svg, this.tip);
  }
}
