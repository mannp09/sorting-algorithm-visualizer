import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ALGORITHMS, trace } from '../src/core/algorithms.js';
import { everyday, makeInput, OWN_MOST, parseNumbers, SHAPES } from '../src/core/inputs.js';
import { explain } from '../src/core/steps.js';

const sorted = (values) => [...values].sort((a, b) => a - b);
const read = (tape) => Array.from(tape.slots, (id) => tape.values[id]);

for (const algorithm of ALGORITHMS) {
  test(`${algorithm.name} sorts every shape and size`, () => {
    for (const shape of SHAPES) {
      for (const n of [2, 3, 5, 16, 31, 64, 96, 200]) {
        for (let seed = 1; seed <= 5; seed++) {
          const values = makeInput(shape.id, n, seed);
          const tape = trace(algorithm, values, { record: false });
          assert.deepEqual(read(tape), sorted(values), `${shape.id}, n=${n}, seed=${seed}`);
        }
      }
    }
  });

  test(`${algorithm.name} handles empty and single-item arrays`, () => {
    assert.deepEqual(read(trace(algorithm, [])), []);
    assert.deepEqual(read(trace(algorithm, [7])), [7]);
  });

  test(`${algorithm.name} finishes with every item exactly once`, () => {
    const tape = trace(algorithm, makeInput('few', 64, 3));
    assert.equal(new Set(tape.slots).size, 64);
    const last = tape.frames.at(-1);
    last.slots.forEach((id, slot) => assert.equal(last.positions[id], slot));
  });

  test(`${algorithm.name} is ${algorithm.stable ? '' : 'not '}stable, as the table says`, () => {
    let stable = true;
    for (let seed = 1; seed <= 40; seed++) {
      const tape = trace(algorithm, makeInput('few', 48, seed), { record: false });
      for (let i = 1; i < tape.n; i++) {
        const [a, b] = [tape.at(i - 1), tape.at(i)];
        if (tape.values[a] === tape.values[b] && a > b) stable = false;
      }
    }
    assert.equal(stable, algorithm.stable);
  });

  test(`${algorithm.name} points at real lines of its own code`, () => {
    const tape = trace(algorithm, makeInput('shuffled', 48, 2));
    const used = new Set(tape.frames.map((f) => f.line).filter(Boolean));
    assert.ok(used.size > 0);
    for (const line of used) assert.ok(algorithm.code[line - 1]?.trim().length > 1, `line ${line}`);
  });

  test(`${algorithm.name} counts the same work with and without recording`, () => {
    const values = makeInput('shuffled', 48, 9);
    assert.equal(trace(algorithm, values).work, trace(algorithm, values, { record: false }).work);
  });
}

test('radix never compares', () => {
  const tape = trace(ALGORITHMS.find((a) => a.id === 'radix'), makeInput('shuffled', 96, 1));
  assert.equal(tape.compares, 0);
});

test('the same seed always gives the same input', () => {
  for (const { id } of SHAPES) assert.deepEqual(makeInput(id, 64, 42), makeInput(id, 64, 42));
});

test('typed numbers are read, or refused with a reason', () => {
  assert.deepEqual(parseNumbers('42, 7 19;3').values, [42, 7, 19, 3]);
  assert.deepEqual(parseNumbers(' 0 , 999 ').values, [0, 999]);
  for (const bad of ['', '5', '1, -2', '1, 2.5', '1, two', '1, 1000', Array(OWN_MOST + 1).fill(1).join(' ')]) {
    const { values, error } = parseNumbers(bad);
    assert.ok(!values && error, bad);
  }
});

test('every sort handles typed numbers, zeros and repeats included', () => {
  for (const algorithm of ALGORITHMS) {
    for (const values of [[0, 0], [5, 0, 5, 999, 100, 0], [3, 2, 1], [7, 7, 7, 7]]) {
      assert.deepEqual(read(trace(algorithm, values)), sorted(values), algorithm.name);
    }
  }
});

test('everyday numbers keep the same order and the same repeats', () => {
  for (const { id } of SHAPES) {
    for (const n of [6, 8, 12, 16]) {
      const plain = makeInput(id, n, 4);
      const friendly = everyday(plain, 4);
      plain.forEach((a, i) => plain.forEach((b, j) => assert.equal(Math.sign(a - b), Math.sign(friendly[i] - friendly[j]), `${id} ${n}`)));
      assert.ok(friendly.every((v) => v >= 1 && v <= 99));
    }
  }
});

test('every step has a sentence, and the sentence is true', () => {
  for (const algorithm of ALGORITHMS) {
    const tape = trace(algorithm, [42, 7, 19, 42, 3, 61, 25, 50]);
    for (const frame of tape.frames) {
      const said = explain(frame, tape);
      assert.match(said, /^[A-Z0-9].*[.]$/, `${algorithm.name}: ${said}`);
      assert.doesNotMatch(said, /undefined|NaN|aside/, algorithm.name);
      if (frame.op === 'compare') {
        const [a, b] = frame.ids.map((id) => tape.values[id]);
        assert.equal(said.includes('Yes'), a < b);
      }
    }
  }
});
