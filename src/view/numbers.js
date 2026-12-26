// The numbers view: the array as real numbers that move, and under it a worked
// example with one line for every change, the way you would write it on paper.

import { inkOn } from '../core/dyes.js';

const el = (tag, className, text) => {
  const node = document.createElement(tag);
  node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
};

export class Numbers {
  constructor(host) {
    this.host = host;
    this.row = el('div', 'cells');
    this.past = el('ol', 'past');
    host.append(this.row, this.past);
  }

  load(tape, colors) {
    this.tape = tape;
    this.colors = colors;
    this.cells = Array.from(tape.values, (value, id) => {
      const cell = el('span', 'cell', value);
      cell.style.background = colors[id];
      cell.style.color = inkOn(colors[id]);
      return cell;
    });
    this.marks = Array.from(tape.values, (_, slot) => el('span', 'slot', slot));
    this.row.replaceChildren(...this.marks, ...this.cells);

    // Every frame at which the array became different, and what moved.
    this.changes = [{ frame: 0, slots: tape.frames[0].slots, moved: new Set() }];
    tape.frames.forEach((frame, f) => {
      const before = this.changes.at(-1).slots;
      if (frame.slots === before || frame.slots.every((id, k) => id === before[k])) return;
      this.changes.push({ frame: f, slots: frame.slots, moved: new Set([...frame.slots.keys()].filter((k) => frame.slots[k] !== before[k])) });
    });
    this.shown = -1;
    this.jump = true;
  }

  draw(index) {
    const { tape, host } = this;
    const W = host.clientWidth;
    const H = host.clientHeight;
    if (!W || !tape) return;
    const frame = tape.frames[index];
    const n = tape.n;
    const gap = n > 12 ? 4 : 8;
    const size = Math.min(72, (W - gap * (n - 1)) / n);
    const left = (W - size * n - gap * (n - 1)) / 2;
    const x = (slot) => left + slot * (size + gap);
    const hot = new Set(frame.ids);
    const lift = Math.min(16, size * 0.3);
    const edge = 7; // room above for the ring around a number in play
    const font = `${Math.max(11, Math.min(26, size * 0.42))}px`;
    this.row.style.height = `${size + lift + edge + 26}px`;
    this.row.classList.toggle('jump', this.jump);

    // While a value is being shifted, two slots can hold the same item, so
    // walk the slots and place each item where it was last written.
    this.cells.forEach((cell, id) => {
      const on = hot.has(id);
      cell.style.width = cell.style.height = `${size}px`;
      cell.style.fontSize = font;
      cell.style.borderRadius = `${Math.min(16, size * 0.24)}px`;
      cell.style.transform = `translate(${x(frame.positions[id])}px, ${edge + (on ? 0 : lift)}px)`;
      cell.classList.toggle('on', on);
      cell.style.zIndex = on ? 1 : 0;
    });
    this.marks.forEach((mark, slot) => {
      mark.style.width = `${size}px`;
      mark.style.transform = `translate(${x(slot)}px, ${size + lift + edge + 6}px)`;
    });

    let now = 0;
    while (now + 1 < this.changes.length && this.changes[now + 1].frame <= index) now++;
    const line = 30;
    const room = Math.max(1, Math.floor((H - size - lift - edge - 26 - 20) / line));
    const key = `${now}/${room}/${W}`;
    if (key !== this.shown) {
      this.shown = key;
      const first = Math.max(0, now - room + 1);
      this.past.replaceChildren(...this.changes.slice(first, now + 1).map((change, k, list) => {
        const row = el('li', k === list.length - 1 ? 'now' : '');
        row.style.opacity = 1 - (list.length - 1 - k) * (0.62 / Math.max(room, 1));
        change.slots.forEach((id, slot) => {
          const item = el('span', change.moved.has(slot) ? 'moved' : '', tape.values[id]);
          item.style.left = `${x(slot)}px`;
          item.style.width = `${size}px`;
          if (change.moved.has(slot)) item.style.color = this.colors[id];
          row.append(item);
        });
        return row;
      }));
    }
    if (this.jump) {
      this.row.getBoundingClientRect(); // settle before turning motion back on
      this.jump = false;
      requestAnimationFrame(() => this.row.classList.remove('jump'));
    }
  }
}
