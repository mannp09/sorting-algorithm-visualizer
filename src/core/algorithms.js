// Ten sorts, each written against the Tape so every step can be replayed.
//
// `code` is what the page displays. The number passed as the last argument of
// each tape call is the line of `code` that the step belongs to.

import { Tape } from './tape.js';

const range = (from, to) => Array.from({ length: Math.max(0, to - from) }, (_, k) => from + k);

const bubble = {
  id: 'bubble',
  name: 'Bubble',
  idea: 'Swap any two neighbors that are out of order. The largest number left always drifts to the end.',
  structure: 'Array',
  why: 'Nothing but the array itself. The far end fills up with finished numbers.',
  best: 'n',
  average: 'n²',
  worst: 'n²',
  memory: '1',
  stable: true,
  code: [
    'for (let end = n - 1; end > 0; end--) {',
    '  let swapped = false;',
    '  for (let i = 0; i < end; i++) {',
    '    if (a[i + 1] < a[i]) {',
    '      swap(a, i, i + 1);',
    '      swapped = true;',
    '    }',
    '  }',
    '  if (!swapped) break;',
    '}',
  ],
  run(t) {
    for (let end = t.n - 1; end > 0; end--) {
      let swapped = false;
      t.show(() => ({ kind: 'array', done: range(end + 1, t.n), active: range(0, end + 1) }));
      for (let i = 0; i < end; i++) {
        if (t.less(t.at(i + 1), t.at(i), 4)) {
          t.swap(i, i + 1, 5);
          swapped = true;
        }
      }
      if (!swapped) break;
    }
  },
};

const insertion = {
  id: 'insertion',
  name: 'Insertion',
  idea: 'Pick up the next number and slide it back into the part that is already sorted, like a hand of cards.',
  structure: 'Sorted prefix',
  why: 'The front of the array is a small sorted list that grows by one each round.',
  best: 'n',
  average: 'n²',
  worst: 'n²',
  memory: '1',
  stable: true,
  code: [
    'for (let i = 1; i < n; i++) {',
    '  const card = a[i];',
    '  let j = i - 1;',
    '  while (j >= 0 && card < a[j]) {',
    '    a[j + 1] = a[j];',
    '    j--;',
    '  }',
    '  a[j + 1] = card;',
    '}',
  ],
  run(t) {
    for (let i = 1; i < t.n; i++) {
      const card = t.at(i);
      t.show(() => ({ kind: 'array', done: range(0, i), active: [i], growing: true }));
      let j = i - 1;
      while (j >= 0 && t.less(card, t.at(j), 4)) {
        t.put(j + 1, t.at(j), 5);
        j--;
      }
      if (j + 1 !== i) t.put(j + 1, card, 8);
    }
  },
};

const selection = {
  id: 'selection',
  name: 'Selection',
  idea: 'Search everything that is left for the smallest number, then put it next in line.',
  structure: 'Sorted prefix',
  why: 'One finished region and one unsearched region. It barely writes, but it always looks at everything.',
  best: 'n²',
  average: 'n²',
  worst: 'n²',
  memory: '1',
  stable: false,
  code: [
    'for (let i = 0; i < n - 1; i++) {',
    '  let min = i;',
    '  for (let j = i + 1; j < n; j++) {',
    '    if (a[j] < a[min]) min = j;',
    '  }',
    '  swap(a, i, min);',
    '}',
  ],
  run(t) {
    for (let i = 0; i < t.n - 1; i++) {
      t.show(() => ({ kind: 'array', done: range(0, i), active: range(i, t.n) }));
      let min = i;
      for (let j = i + 1; j < t.n; j++) {
        if (t.less(t.at(j), t.at(min), 4)) min = j;
      }
      t.swap(i, min, 6);
    }
  },
};

const GAPS = [701, 301, 132, 57, 23, 10, 4, 1];

const shell = {
  id: 'shell',
  name: 'Shell',
  idea: 'Insertion sort over long jumps first, then shorter ones. Numbers far from home get there quickly.',
  structure: 'Gapped sublists',
  why: 'Every gap splits one array into several interleaved lists, each sorted on its own.',
  best: 'n log n',
  average: '~ n^1.3',
  worst: 'depends on gaps',
  memory: '1',
  stable: false,
  code: [
    `for (const gap of [${GAPS.join(', ')}]) {`,
    '  for (let i = gap; i < n; i++) {',
    '    const card = a[i];',
    '    let j = i - gap;',
    '    while (j >= 0 && card < a[j]) {',
    '      a[j + gap] = a[j];',
    '      j -= gap;',
    '    }',
    '    a[j + gap] = card;',
    '  }',
    '}',
  ],
  run(t) {
    for (const gap of GAPS.filter((g) => g < t.n)) {
      for (let i = gap; i < t.n; i++) {
        const card = t.at(i);
        t.show(() => ({ kind: 'gaps', gap, offset: i % gap }));
        let j = i - gap;
        while (j >= 0 && t.less(card, t.at(j), 5)) {
          t.put(j + gap, t.at(j), 6);
          j -= gap;
        }
        if (j + gap !== i) t.put(j + gap, card, 9);
      }
    }
  },
};

const merge = {
  id: 'merge',
  name: 'Merge',
  idea: 'Split in half until every piece is trivial, then zip sorted halves back together.',
  structure: 'Buffer',
  why: 'Two sorted halves cannot be zipped in place, so the result is built in a spare buffer and copied back.',
  best: 'n log n',
  average: 'n log n',
  worst: 'n log n',
  memory: 'n',
  stable: true,
  code: [
    'function sort(lo, hi) {',
    '  if (hi - lo < 2) return;',
    '  const mid = (lo + hi) >> 1;',
    '  sort(lo, mid);',
    '  sort(mid, hi);',
    '  const buffer = [];',
    '  let l = lo, r = mid;',
    '  while (l < mid && r < hi)',
    '    buffer.push(a[r] < a[l] ? a[r++] : a[l++]);',
    '  while (l < mid) buffer.push(a[l++]);',
    '  while (r < hi) buffer.push(a[r++]);',
    '  buffer.forEach((x, k) => a[lo + k] = x);',
    '}',
  ],
  run(t) {
    const sort = (lo, hi) => {
      if (hi - lo < 2) return;
      const mid = (lo + hi) >> 1;
      sort(lo, mid);
      sort(mid, hi);
      const buffer = [];
      const show = (copied = 0) =>
        t.show(() => ({ kind: 'buffer', lo, mid, hi, items: buffer.slice(), copied }));
      const push = (id, line) => {
        buffer.push(id);
        show();
        t.stash(id, line);
      };
      show();
      let l = lo;
      let r = mid;
      while (l < mid && r < hi) {
        if (t.less(t.at(r), t.at(l), 9)) push(t.at(r++), 9);
        else push(t.at(l++), 9);
      }
      while (l < mid) push(t.at(l++), 10);
      while (r < hi) push(t.at(r++), 11);
      buffer.forEach((id, k) => {
        show(k + 1);
        t.put(lo + k, id, 12);
      });
    };
    sort(0, t.n);
  },
};

const quick = {
  id: 'quick',
  name: 'Quick',
  idea: 'Choose a pivot. Smaller numbers go to its left, larger ones to its right. Repeat on each side.',
  structure: 'Call stack',
  why: 'Each unfinished range waits on the call stack while the range on top of it is sorted.',
  best: 'n log n',
  average: 'n log n',
  worst: 'n²',
  memory: 'log n, worst n',
  stable: false,
  code: [
    'function sort(lo, hi) {',
    '  if (lo >= hi) return;',
    '  const pivot = a[(lo + hi) >> 1];',
    '  let i = lo, j = hi;',
    '  while (i <= j) {',
    '    while (a[i] < pivot) i++;',
    '    while (pivot < a[j]) j--;',
    '    if (i <= j) swap(a, i++, j--);',
    '  }',
    '  sort(lo, j);',
    '  sort(i, hi);',
    '}',
  ],
  run(t) {
    const stack = [];
    const sort = (lo, hi) => {
      if (lo >= hi) return;
      const pivot = t.at((lo + hi) >> 1);
      stack.push([lo, hi]);
      const show = () => t.show(() => ({ kind: 'stack', ranges: stack.slice(), pivot }));
      show();
      let i = lo;
      let j = hi;
      while (i <= j) {
        while (t.less(t.at(i), pivot, 6)) i++;
        while (t.less(pivot, t.at(j), 7)) j--;
        if (i <= j) t.swap(i++, j--, 8);
      }
      sort(lo, j);
      sort(i, hi);
      stack.pop();
    };
    sort(0, t.n - 1);
  },
};

const heap = {
  id: 'heap',
  name: 'Heap',
  idea: 'Arrange the numbers so the largest is always on top. Take it off, repair the heap, repeat.',
  structure: 'Binary heap',
  why: 'A tree that lives inside the array: the children of slot i are slots 2i + 1 and 2i + 2.',
  best: 'n log n',
  average: 'n log n',
  worst: 'n log n',
  memory: '1',
  stable: false,
  code: [
    'const sink = (i, size) => {',
    '  while (2 * i + 1 < size) {',
    '    let kid = 2 * i + 1;',
    '    if (kid + 1 < size && a[kid] < a[kid + 1]) kid++;',
    '    if (!(a[i] < a[kid])) return;',
    '    swap(a, i, kid);',
    '    i = kid;',
    '  }',
    '};',
    'for (let i = (n >> 1) - 1; i >= 0; i--) sink(i, n);',
    'for (let end = n - 1; end > 0; end--) {',
    '  swap(a, 0, end);',
    '  sink(0, end);',
    '}',
  ],
  run(t) {
    const sink = (i, size) => {
      while (2 * i + 1 < size) {
        let child = 2 * i + 1;
        if (child + 1 < size && t.less(t.at(child), t.at(child + 1), 4)) child++;
        if (!t.less(t.at(i), t.at(child), 5)) return;
        t.swap(i, child, 6);
        i = child;
      }
    };
    t.show(() => ({ kind: 'heap', size: t.n }));
    for (let i = (t.n >> 1) - 1; i >= 0; i--) sink(i, t.n);
    for (let end = t.n - 1; end > 0; end--) {
      t.show(() => ({ kind: 'heap', size: end }));
      t.swap(0, end, 12);
      sink(0, end);
    }
  },
};

const tree = {
  id: 'tree',
  name: 'Tree',
  idea: 'Drop every number into a search tree: smaller goes left, larger goes right. Then read it in order.',
  structure: 'Binary search tree',
  why: 'The tree is the sort. Feed it numbers already in order and it grows into one long, slow branch.',
  best: 'n log n',
  average: 'n log n',
  worst: 'n²',
  memory: 'n',
  stable: true,
  code: [
    'let root = null;',
    'for (const x of a) {',
    '  let at = root, parent = null;',
    '  while (at) {',
    '    parent = at;',
    '    at = x < at.value ? at.left : at.right;',
    '  }',
    '  attach(parent, x);',
    '}',
    'let k = 0;',
    'inOrder(root, x => a[k++] = x);',
  ],
  run(t) {
    const nodes = []; // append only, so every frame can share it
    const show = (active, read = 0) => {
      const count = nodes.length;
      t.show(() => ({ kind: 'tree', nodes, count, active, read }));
    };
    for (let i = 0; i < t.n; i++) {
      const id = t.at(i);
      let at = nodes.length ? 0 : -1;
      let parent = -1;
      let side = '';
      while (at !== -1) {
        parent = at;
        show(at);
        side = t.less(id, nodes[at].id, 6) ? 'left' : 'right';
        at = nodes[at][side];
      }
      nodes.push({ id, left: -1, right: -1, parent, depth: parent < 0 ? 0 : nodes[parent].depth + 1 });
      if (parent !== -1) nodes[parent][side] = nodes.length - 1;
      show(nodes.length - 1);
      t.stash(id, 8);
    }
    let k = 0;
    const waiting = [];
    let at = nodes.length ? 0 : -1;
    while (at !== -1 || waiting.length) {
      while (at !== -1) {
        waiting.push(at);
        at = nodes[at].left;
      }
      const next = waiting.pop();
      show(next, k + 1);
      t.put(k++, nodes[next].id, 11);
      at = nodes[next].right;
    }
  },
};

const patience = {
  id: 'patience',
  name: 'Patience',
  idea: 'Deal the numbers into piles like solitaire, then keep taking the smallest card on show.',
  structure: 'Stacks',
  why: 'Each pile is a stack whose top card is its smallest, so the next number is always in plain sight.',
  best: 'n here',
  average: 'n√n here',
  worst: 'n² here',
  memory: 'n',
  stable: false,
  code: [
    'const piles = [];',
    'for (const x of a) {',
    '  // leftmost pile whose top is not smaller than x',
    '  const p = binarySearch(piles, pile => top(pile) < x);',
    '  (piles[p] ??= []).push(x);',
    '}',
    'for (let k = 0; k < n; k++) {',
    '  let best = firstNonEmpty(piles);',
    '  for (const pile of piles)',
    '    if (top(pile) < top(best)) best = pile;',
    '  a[k] = best.pop();',
    '}',
  ],
  run(t) {
    const piles = [];
    const top = (p) => piles[p][piles[p].length - 1];
    const show = (active) => t.show(() => ({ kind: 'piles', piles: piles.map((p) => p.slice()), active }));
    for (let i = 0; i < t.n; i++) {
      const id = t.at(i);
      let lo = 0;
      let hi = piles.length;
      while (lo < hi) {
        const mid = (lo + hi) >> 1;
        if (t.less(top(mid), id, 4)) lo = mid + 1;
        else hi = mid;
      }
      (piles[lo] ??= []).push(id);
      show(lo);
      t.stash(id, 5);
    }
    for (let k = 0; k < t.n; k++) {
      let best = piles.findIndex((p) => p.length);
      for (let p = best + 1; p < piles.length; p++) {
        if (piles[p].length && t.less(top(p), top(best), 10)) best = p;
      }
      const id = piles[best].pop();
      show(best);
      t.put(k, id, 11);
    }
  },
};

const radix = {
  id: 'radix',
  name: 'Radix',
  idea: 'Never compare two numbers. Drop them into buckets by their ones digit, then again by their tens.',
  structure: 'Queues',
  why: 'Ten buckets, first in, first out. Keeping that order is what makes the second pass finish the job.',
  best: 'n × digits',
  average: 'n × digits',
  worst: 'n × digits',
  memory: 'n',
  stable: true,
  code: [
    'for (let place = 1; place <= max; place *= 10) {',
    '  const buckets = Array.from({ length: 10 }, () => []);',
    '  for (const x of a) {',
    '    const digit = Math.floor(x / place) % 10;',
    '    buckets[digit].push(x);',
    '  }',
    '  let k = 0;',
    '  for (const bucket of buckets)',
    '    while (bucket.length) a[k++] = bucket.shift();',
    '}',
  ],
  run(t) {
    const max = Math.max(0, ...t.values);
    for (let place = 1; place <= max; place *= 10) {
      const buckets = Array.from({ length: 10 }, () => []);
      const show = (active) =>
        t.show(() => ({ kind: 'buckets', place, buckets: buckets.map((b) => b.slice()), active }));
      for (let i = 0; i < t.n; i++) {
        const id = t.at(i);
        const digit = Math.floor(t.values[id] / place) % 10;
        buckets[digit].push(id);
        show(digit);
        t.stash(id, 5);
      }
      let k = 0;
      buckets.forEach((bucket, digit) => {
        while (bucket.length) {
          const id = bucket.shift();
          show(digit);
          t.put(k++, id, 9);
        }
      });
    }
  },
};

export const ALGORITHMS = [bubble, insertion, selection, shell, merge, quick, heap, tree, patience, radix];

export const byId = Object.fromEntries(ALGORITHMS.map((a) => [a.id, a]));

/** Run a sort and return its tape. */
export function trace(algorithm, values, options) {
  const tape = new Tape(values, options);
  algorithm.run(tape);
  return tape.finish();
}
