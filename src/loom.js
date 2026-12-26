// The loom: time runs left to right, array slots run top to bottom, and each
// item is one thread. The threads run into the array itself, drawn as bars.

import { fit, sheet } from './canvas.js';

/** For every item, the list of [frame, slot] moments at which it moved. */
export function threads(tape) {
  const paths = Array.from({ length: tape.n }, (_, id) => [[0, tape.frames[0].positions[id]]]);
  let last = tape.frames[0].positions;
  tape.frames.forEach((frame, f) => {
    if (frame.positions === last) return;
    for (const id of frame.ids) {
      if (frame.positions[id] !== last[id]) paths[id].push([f, frame.positions[id]]);
    }
    last = frame.positions;
  });
  return paths;
}

/** Weave a whole tape into a 2d context, width x height, one frame every
 *  width / frames pixels. */
export function weave(ctx, tape, colors, width, height, { background = '#000', bend = 22 } = {}) {
  const row = height / tape.n;
  // Fine cloth has no room for gaps, so its threads fill the row.
  const thick = row < 3 ? row * 0.9 : Math.min(row * 0.62, 9);
  const edge = row < 3 ? 0.35 : Math.min(2.5, row * 0.22);
  const x = (f) => (f / (tape.frames.length - 1)) * width;
  const y = (slot) => (slot + 0.5) * row;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'butt';
  threads(tape).forEach((path, id) => {
    const line = new Path2D();
    line.moveTo(0, y(path[0][1]));
    for (let k = 1; k < path.length; k++) {
      const [f, slot] = path[k];
      const from = y(path[k - 1][1]);
      const x1 = x(f);
      const x0 = Math.max(x(path[k - 1][0]), x1 - bend);
      const mid = (x0 + x1) / 2;
      line.lineTo(x0, from);
      line.bezierCurveTo(mid, from, mid, y(slot), x1, y(slot));
    }
    line.lineTo(width, y(path.at(-1)[1]));
    ctx.strokeStyle = background; // a gap of background makes threads pass over and under
    ctx.lineWidth = thick + edge * 2;
    ctx.stroke(line);
    ctx.strokeStyle = colors[id];
    ctx.lineWidth = thick;
    ctx.stroke(line);
  });
}

export class Loom {
  constructor(canvas) {
    this.canvas = canvas;
  }

  load(tape, colors) {
    this.tape = tape;
    this.colors = colors;
    this.max = Math.max(...tape.values);
    this.cloth = null;
  }

  draw(frameIndex) {
    const { tape, colors } = this;
    const { ctx, width, height, ratio } = fit(this.canvas);
    if (!width) return;
    const bars = Math.min(Math.max(width * 0.2, 72), 220);
    const gap = 10;
    const clothWidth = width - bars - gap;

    if (!this.cloth || this.cloth.width !== width || this.cloth.height !== height || this.cloth.ratio !== ratio) {
      const { canvas, ctx: c } = sheet(clothWidth, height, ratio);
      weave(c, tape, colors, clothWidth, height);
      this.cloth = { canvas, width, height, ratio };
    }

    const frame = tape.frames[frameIndex];
    const last = tape.frames.length - 1;
    const head = (frameIndex / last) * clothWidth;
    const row = height / tape.n;
    const thick = row < 3 ? row * 0.9 : Math.min(row * 0.62, 9);
    const hot = new Set(frame.ids);

    if (head > 0) {
      const pixels = Math.max(1, Math.round(head * ratio));
      ctx.drawImage(this.cloth.canvas, 0, 0, pixels, this.cloth.canvas.height, 0, 0, pixels / ratio, height);
    }

    // Loose ends: where every thread would run if the sort stopped here.
    for (let id = 0; id < tape.n; id++) {
      const y = (frame.positions[id] + 0.5) * row;
      const on = hot.has(id);
      ctx.globalAlpha = on || frameIndex === last ? 1 : 0.26;
      ctx.fillStyle = on ? '#fff' : colors[id];
      ctx.fillRect(head, y - thick / 2, clothWidth + gap - head, thick);
    }
    ctx.globalAlpha = 1;

    if (frameIndex < last) {
      ctx.fillStyle = 'rgb(255 255 255 / 0.5)';
      ctx.fillRect(head, 0, 1, height);
    }

    // The array: one bar per slot.
    frame.slots.forEach((id, slot) => {
      const length = Math.max(4, (tape.values[id] / this.max) * bars);
      ctx.fillStyle = hot.has(id) ? '#fff' : colors[id];
      ctx.beginPath();
      ctx.roundRect(clothWidth + gap - 1, (slot + 0.5) * row - thick / 2, length + 1, thick, [0, thick / 2, thick / 2, 0]);
      ctx.fill();
    });
  }

  /** A clean 2400 x 1350 picture of the finished cloth. */
  poster() {
    const w = 2400;
    const h = 1350;
    const { canvas, ctx } = sheet(w, h, 1);
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, w, h);
    const pad = 120;
    ctx.translate(0, pad);
    weave(ctx, this.tape, this.colors, w, h - pad * 2, { bend: 48 });
    return canvas;
  }
}
