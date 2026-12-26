// Draws the data structure that is doing the work at the current step.

import { fit, pillPath } from './canvas.js';
import { inkOn } from '../core/dyes.js';

const DIM = '#3a3a3c';
const LINE = '#48484a';

/** A one-line description of the structure at this step. */
export function describe(frame, tape) {
  const s = frame.structure;
  if (frame.op === 'done') return `Sorted. ${tape.n} numbers in order.`;
  if (!s) return `${tape.n} numbers, nothing sorted yet.`;
  const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;
  switch (s.kind) {
    case 'array': return s.growing ? `${plural(s.done.length, 'number')} in the sorted part, ${tape.n - s.done.length} still to place.` : `${plural(s.done.length, 'number')} finished, ${tape.n - s.done.length} to go.`;
    case 'gaps': return s.gap === 1 ? 'Gap 1: a plain insertion sort on an almost sorted array.' : `Gap ${s.gap}: working on list ${s.offset + 1} of ${s.gap}.`;
    case 'buffer': return s.copied ? `Copying back ${s.copied} of ${s.items.length}.` : `Zipping slots ${s.lo} to ${s.hi - 1}: ${s.items.length} of ${s.hi - s.lo} in the buffer.`;
    case 'stack': return `${plural(s.ranges.length, 'range')} open. Pivot is ${tape.values[s.pivot]}.`;
    case 'heap': return `${s.size} in the heap, ${tape.n - s.size} finished.`;
    case 'tree': return s.read ? `Reading in order: ${s.read} of ${tape.n}.` : `${plural(s.count, 'number')} in the tree.`;
    case 'piles': return `${plural(s.piles.length, 'pile')}, ${s.piles.reduce((n, p) => n + p.length, 0)} cards on the table.`;
    case 'buckets': return `${s.place === 1 ? 'Ones' : s.place === 10 ? 'Tens' : 'Hundreds'} digit, bucket ${s.active}.`;
    default: return '';
  }
}

export function drawStructure(canvas, frame, tape, colors) {
  const { ctx, width: W, height: H } = fit(canvas);
  if (!W) return;
  const s = frame.structure ?? { kind: 'array', done: frame.op === 'done' ? [...frame.slots.keys()] : [], active: [] };
  const hot = new Set(frame.ids);
  const max = Math.max(1, ...tape.values);
  const few = tape.n <= 24; // small enough to write the numbers in
  const paint = (id) => (hot.has(id) ? '#fff' : colors[id]);
  const step = W / tape.n;

  const write = (id, x, y, size, color) => {
    ctx.font = `700 ${size}px Manrope, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = color;
    ctx.fillText(String(tape.values[id]), x, y + 0.5);
    ctx.textBaseline = 'alphabetic';
  };
  const ink = (id) => (hot.has(id) ? '#000' : inkOn(colors[id]));

  // Vertical bars for a run of slots, standing on `base`.
  const bars = (ids, from, base, tall, color) => {
    const room = few ? 15 : 0;
    ids.forEach((id, k) => {
      const h = Math.max(3, (tape.values[id] / max) * (tall - room));
      const fill = color(id, from + k);
      if (few) write(id, (from + k + 0.5) * step, base - h - 9, Math.min(12, step * 0.55), fill === DIM ? '#8e8e93' : '#f5f5f7');
      ctx.fillStyle = fill;
      pillPath(ctx, (from + k) * step + step * 0.12, base - h, step * 0.76, h, 3);
      ctx.fill();
    });
  };
  const dot = (x, y, r, fill) => {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fillStyle = fill;
    ctx.fill();
  };
  const link = (x0, y0, x1, y1, on) => {
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.lineTo(x1, y1);
    ctx.strokeStyle = on ? '#fff' : LINE;
    ctx.lineWidth = 1;
    ctx.stroke();
  };

  const draw = {
    array() {
      const done = new Set(s.done);
      bars([...frame.slots], 0, H - 14, H - 30, (id, slot) => (hot.has(id) ? '#fff' : done.has(slot) ? colors[id] : DIM));
      if (!s.done.length) return;
      ctx.fillStyle = '#f5f5f7';
      pillPath(ctx, s.done[0] * step, H - 5, s.done.length * step, 3);
      ctx.fill();
    },

    gaps() {
      bars([...frame.slots], 0, H - 40, H - 56, (id, slot) => (slot % s.gap === s.offset ? paint(id) : DIM));
      ctx.strokeStyle = '#8e8e93';
      ctx.lineWidth = 1.25;
      for (let a = s.offset; a + s.gap < tape.n; a += s.gap) {
        const x0 = (a + 0.5) * step;
        const x1 = (a + s.gap + 0.5) * step;
        ctx.beginPath();
        ctx.ellipse((x0 + x1) / 2, H - 34, (x1 - x0) / 2, Math.min(28, 4 + (x1 - x0) / 3), 0, 0, Math.PI);
        ctx.stroke();
      }
    },

    buffer() {
      const half = H / 2;
      const used = new Set(s.items);
      const inside = (slot) => slot >= s.lo && slot < s.hi;
      bars([...frame.slots], 0, half - 12, half - 24, (id, slot) =>
        !inside(slot) ? DIM : !s.copied && used.has(id) ? '#636366' : paint(id));
      ctx.fillStyle = '#242426';
      pillPath(ctx, s.lo * step, half + 4, (s.hi - s.lo) * step, half - 4, 8);
      ctx.fill();
      bars(s.items, s.lo, H - 6, half - 22, (id) => paint(id));
      ctx.fillStyle = '#f5f5f7';
      ctx.fillRect(s.mid * step - 0.75, 6, 1.5, half - 14);
    },

    stack() {
      const tall = H * 0.42;
      const [lo, hi] = s.ranges.at(-1);
      bars([...frame.slots], 0, tall, tall - 8, (id, slot) => (slot >= lo && slot <= hi ? paint(id) : DIM));
      const at = frame.positions[s.pivot];
      dot((at + 0.5) * step, tall + 9, 3.5, '#fff');
      const room = H - tall - 24;
      const rowH = Math.min(18, room / Math.max(s.ranges.length, 6));
      s.ranges.forEach(([a, b], depth) => {
        ctx.fillStyle = depth === s.ranges.length - 1 ? '#2997ff' : '#48484a';
        pillPath(ctx, a * step, tall + 24 + depth * rowH, (b - a + 1) * step, rowH - 3, 5);
        ctx.fill();
      });
    },

    heap() {
      const levels = Math.floor(Math.log2(tape.n)) + 1;
      const rowH = (H - (few ? 32 : 20)) / Math.max(levels - 1, 1);
      const place = (i) => {
        const level = Math.floor(Math.log2(i + 1));
        const across = 2 ** level;
        const most = few ? 15 : 9;
        return [((i + 1 - across + 0.5) / across) * W, most + 1 + level * rowH, Math.min(most, (W / across) * 0.42)];
      };
      for (let i = 1; i < s.size; i++) {
        const [x0, y0] = place((i - 1) >> 1);
        const [x1, y1] = place(i);
        link(x0, y0, x1, y1, hot.has(frame.slots[i]) && hot.has(frame.slots[(i - 1) >> 1]));
      }
      frame.slots.forEach((id, i) => {
        const [x, y, r] = place(i);
        dot(x, y, i < s.size ? r : Math.max(1.5, r * 0.4), i < s.size ? paint(id) : '#636366');
        if (i < s.size && r >= 9 && few) write(id, x, y, Math.min(12, r), ink(id));
      });
    },

    tree() {
      const rank = tape.frames.at(-1).positions;
      const deepest = Math.max(...s.nodes.map((n) => n.depth), 1);
      const place = (n) => [(rank[n.id] + 0.5) * step, (few ? 15 : 10) + (n.depth / deepest) * (H - (few ? 30 : 20))];
      const radius = Math.min(few ? 14 : 8, Math.max(2.5, step * 0.62), Math.max(2.5, (H / deepest) * 0.42));
      const shown = s.nodes.slice(0, s.count);
      for (const n of shown) {
        if (n.parent >= 0) link(...place(n), ...place(s.nodes[n.parent]), false);
      }
      for (let k = s.active; k > 0; k = s.nodes[k].parent) link(...place(s.nodes[k]), ...place(s.nodes[s.nodes[k].parent]), true);
      shown.forEach((n, k) => {
        const waiting = s.read && rank[n.id] >= s.read;
        dot(...place(n), k === s.active ? radius + 1.5 : radius, k === s.active ? '#fff' : waiting ? '#636366' : colors[n.id]);
        if (few && radius >= 9) write(n.id, ...place(n), Math.min(12, radius), k === s.active ? '#000' : waiting ? '#fff' : inkOn(colors[n.id]));
      });
    },

    piles() {
      const longest = Math.max(10, ...s.piles.map((p) => p.length));
      const col = Math.min(44, W / Math.max(s.piles.length, 1));
      const left = (W - col * s.piles.length) / 2;
      const rowH = Math.min(20, (H - 16) / longest);
      s.piles.forEach((pile, p) => {
        pile.forEach((id, k) => {
          const top = k === pile.length - 1;
          ctx.globalAlpha = top ? 1 : 0.6;
          ctx.fillStyle = paint(id);
          pillPath(ctx, left + p * col + col * 0.08, 4 + k * rowH, col * 0.84, Math.max(1.5, rowH - 2), 4);
          ctx.fill();
          if (few && rowH >= 14 && col >= 20) write(id, left + (p + 0.5) * col, 4 + (k + 0.5) * rowH - 1, 11, ink(id));
        });
        ctx.globalAlpha = 1;
        ctx.fillStyle = p === s.active ? '#fff' : LINE;
        pillPath(ctx, left + p * col + col * 0.08, H - 4, col * 0.84, 3);
        ctx.fill();
      });
    },

    buckets() {
      const col = W / 10;
      const longest = Math.max(8, ...s.buckets.map((b) => b.length));
      const rowH = Math.min(20, (H - 32) / longest);
      s.buckets.forEach((bucket, digit) => {
        ctx.font = '600 14px Manrope, sans-serif';
        ctx.textAlign = 'center';
        const x = digit * col;
        ctx.fillStyle = digit === s.active ? '#fff' : '#8e8e93';
        ctx.fillText(String(digit), x + col / 2, H - 4);
        ctx.fillStyle = LINE;
        pillPath(ctx, x + 3, H - 24, col - 6, 2);
        ctx.fill();
        bucket.forEach((id, k) => {
          ctx.fillStyle = paint(id);
          pillPath(ctx, x + 3, H - 28 - (k + 1) * rowH, col - 6, Math.max(1.5, rowH - 2), 4);
          ctx.fill();
          if (few && rowH >= 14) write(id, x + col / 2, H - 28 - (k + 0.5) * rowH - 1, 11, ink(id));
        });
      });
    },
  };
  draw[s.kind]();
}
