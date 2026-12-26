// All ten sorts, same input, same clock. Cloth length is work done.

import { ALGORITHMS, trace } from '../core/algorithms.js';
import { makeInput } from '../core/inputs.js';
import { dyeAll } from '../core/dyes.js';
import { fit, sheet } from './canvas.js';
import { weave } from './loom.js';

const SIZE = 40;
const SECONDS = 9;

export class Race {
  constructor(list, button, scrub, open) {
    this.scrub = scrub;
    this.list = list;
    this.button = button;
    this.lanes = ALGORITHMS.map((algorithm) => {
      const item = document.createElement('li');
      item.className = 'lane';
      const make = (tag, cls, text = '') => {
        const el = document.createElement(tag);
        el.className = cls;
        el.textContent = text;
        item.append(el);
        return el;
      };
      const lane = {
        algorithm,
        item,
        place: make('span', 'place'),
        name: make('button', 'name', algorithm.name),
        canvas: make('canvas', ''),
        work: make('span', 'work'),
      };
      lane.canvas.setAttribute('role', 'img');
      lane.name.type = 'button';
      lane.name.title = `Open ${algorithm.name} above`;
      lane.name.addEventListener('click', () => open(algorithm.id));
      return lane;
    });
    list.append(...this.lanes.map((l) => l.item));
    button.addEventListener('click', () => {
      this.start();
      const top = list.getBoundingClientRect().top + scrollY - 60;
      if (list.getBoundingClientRect().bottom > innerHeight) scrollTo({ top }); // keep the whole field in view
    });
    scrub.addEventListener('input', () => {
      cancelAnimationFrame(this.raf);
      this.running = false;
      this.started = true;
      this.clock = (scrub.value / 1000) * this.longest;
      this.button.textContent = 'Race Again';
      this.draw();
    });
    new ResizeObserver(() => {
      this.lanes.forEach((l) => (l.cloth = null));
      this.draw();
    }).observe(list);
  }

  load({ shape, seed, dye, own }) {
    cancelAnimationFrame(this.raf);
    this.running = false;
    const values = shape === 'own' ? own : makeInput(shape, SIZE, seed);
    const colors = dyeAll(dye, values);
    for (const lane of this.lanes) {
      lane.tape = trace(lane.algorithm, values);
      lane.colors = colors;
      lane.cloth = null;
    }
    this.longest = Math.max(...this.lanes.map((l) => l.tape.work));
    const order = [...this.lanes].sort((a, b) => a.tape.work - b.tape.work);
    for (const lane of this.lanes) lane.rank = 1 + order.filter((o) => o.tape.work < lane.tape.work).length;
    this.clock = this.longest;
    this.settle(order);
    this.button.textContent = 'Start The Race';
  }

  start() {
    cancelAnimationFrame(this.raf);
    this.settle(this.lanes);
    this.running = true;
    this.started = true;
    this.clock = 0;
    this.button.textContent = 'Restart';
    let last;
    const tick = (now) => {
      this.clock += (Math.min(now - (last ?? now), 100) / 1000 / SECONDS) * this.longest;
      last = now;
      this.draw();
      if (this.clock < this.longest) {
        this.raf = requestAnimationFrame(tick);
      } else {
        this.running = false;
        this.clock = this.longest;
        this.button.textContent = 'Race Again';
        this.settle([...this.lanes].sort((a, b) => a.tape.work - b.tape.work));
      }
    };
    this.raf = requestAnimationFrame(tick);
  }

  /** Put the lanes in this order, sliding each to its new row. */
  settle(order) {
    const before = new Map(this.lanes.map((l) => [l, l.item.offsetTop]));
    this.list.append(...order.map((l) => l.item));
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
      for (const lane of order) {
        const moved = before.get(lane) - lane.item.offsetTop;
        if (moved) {
          lane.item.animate([{ transform: `translateY(${moved}px)` }, { transform: 'none' }], {
            duration: 700,
            easing: 'cubic-bezier(0.23, 1, 0.32, 1)',
          });
        }
      }
    }
    this.draw();
  }

  draw() {
    if (!this.longest) return;
    const share = this.clock / this.longest;
    this.scrub.value = share * 1000;
    this.scrub.style.setProperty('--fill', `${share * 100}%`);
    for (const lane of this.lanes) {
      const { ctx, width, height, ratio } = fit(lane.canvas);
      if (!width) return;
      const { tape } = lane;
      const full = (tape.work / this.longest) * width;
      if (!lane.cloth || lane.ratio !== ratio) {
        lane.ratio = ratio;
        const s = sheet(full, height, ratio);
        weave(s.ctx, tape, lane.colors, full, height, { bend: 10 });
        lane.cloth = s.canvas;
      }
      const done = tape.work ? Math.min(1, this.clock / tape.work) : 1;
      const pixels = Math.round(full * done * ratio);
      if (pixels > 0) ctx.drawImage(lane.cloth, 0, 0, pixels, lane.cloth.height, 0, 0, pixels / ratio, height);
      const finished = done >= 1;
      lane.place.textContent = finished ? lane.rank : '';
      lane.item.classList.toggle('first', finished && lane.rank === 1);
      lane.work.textContent = Math.round(tape.work * done).toLocaleString('en-US');
      if (finished) lane.canvas.setAttribute('aria-label', `${lane.algorithm.name}: ${tape.work} steps, place ${lane.rank}`);
    }
  }
}
