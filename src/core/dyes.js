// A dye turns a value into a color. Each is a list of [lightness, chroma, hue]
// stops in OKLCH, with lightness always rising, so bigger numbers read as
// brighter even without color vision.

export const DYES = [
  { id: 'dusk', name: 'Dusk', stops: [[0.56, 0.2, 280], [0.64, 0.21, 330], [0.74, 0.17, 385], [0.87, 0.14, 440]] },
  { id: 'tide', name: 'Tide', stops: [[0.52, 0.17, 265], [0.64, 0.14, 235], [0.77, 0.13, 195], [0.91, 0.13, 155]] },
  { id: 'linen', name: 'Linen', stops: [[0.42, 0.01, 80], [0.98, 0.02, 90]] },
];

export function dye(id, t) {
  const { stops } = DYES.find((d) => d.id === id) ?? DYES[0];
  const at = Math.min(Math.max(t, 0), 1) * (stops.length - 1);
  const k = Math.min(Math.floor(at), stops.length - 2);
  const [l, c, h] = stops[k].map((v, i) => v + (stops[k + 1][i] - v) * (at - k));
  return `oklch(${l.toFixed(3)} ${c.toFixed(3)} ${(h % 360).toFixed(1)})`;
}

/** One color per item id. */
export function dyeAll(id, values) {
  const max = Math.max(1, ...values);
  const min = Math.min(...values);
  return values.map((v) => dye(id, max === min ? 1 : (v - min) / (max - min)));
}

/** Black or white, whichever reads better on this dye. */
export const inkOn = (color) => (Number(color.slice(6).split(' ')[0]) > 0.6 ? '#000' : '#fff');
