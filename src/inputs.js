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
