// Starting arrays. Everything is seeded, so a link always shows the same cloth.

/** mulberry32: a tiny seeded random number generator returning [0, 1). */
export function seeded(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffle(list, random) {
  for (let i = list.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [list[i], list[j]] = [list[j], list[i]];
  }
  return list;
}

const ascending = (n) => Array.from({ length: n }, (_, i) => i + 1);

export const SHAPES = [
  { id: 'shuffled', name: 'Shuffled', make: (n, random) => shuffle(ascending(n), random) },
  {
    id: 'nearly',
    name: 'Nearly Sorted',
    make(n, random) {
      const list = ascending(n);
      for (let k = 0; k < Math.max(1, Math.round(n / 8)); k++) {
        const i = Math.floor(random() * (n - 1));
        const j = Math.min(n - 1, i + 1 + Math.floor(random() * 4));
        [list[i], list[j]] = [list[j], list[i]];
      }
      return list;
    },
  },
  { id: 'reversed', name: 'Reversed', make: (n) => ascending(n).reverse() },
  {
    id: 'few',
    name: 'Few Values',
    make(n, random) {
      const levels = 5;
      return shuffle(ascending(n).map((v) => Math.ceil((Math.ceil((v / n) * levels) / levels) * n)), random);
    },
  },
];

export function makeInput(shapeId, n, seed) {
  const shape = SHAPES.find((s) => s.id === shapeId) ?? SHAPES[0];
  return shape.make(n, seeded(seed));
}

export const OWN_MOST = 24;

/** Small inputs that show a sort at its best and worst. */
export const EXAMPLES = [
  { name: 'Already Sorted', values: [11, 24, 35, 42, 58, 67, 73, 89] },
  { name: 'Backwards', values: [89, 73, 67, 58, 42, 35, 24, 11] },
  { name: 'One Out Of Place', values: [24, 35, 42, 58, 67, 73, 89, 11] },
  { name: 'Lots Of Ties', values: [42, 11, 42, 67, 11, 42, 67, 11] },
];

/** The same arrangement in ordinary numbers up to 99, easier to follow than 1 to n. */
export function everyday(values, seed) {
  const random = seeded(seed * 31 + 5);
  const n = Math.max(...values);
  const pool = shuffle(ascending(98), random).slice(0, n).map((v) => v + 1).sort((a, b) => a - b);
  return values.map((v) => pool[v - 1]);
}

/** Read numbers a person typed. Returns { values } or { error }. */
export function parseNumbers(text) {
  const parts = text.split(/[\s,;]+/).filter(Boolean);
  const wrong = parts.find((p) => !/^\d{1,3}$/.test(p));
  if (wrong) return { error: `Use whole numbers from 0 to 999. \u201c${wrong.slice(0, 12)}\u201d is not one.` };
  if (parts.length < 2) return { error: 'Type at least two numbers.' };
  if (parts.length > OWN_MOST) return { error: `That is ${parts.length} numbers. The most is ${OWN_MOST}.` };
  return { values: parts.map(Number) };
}
