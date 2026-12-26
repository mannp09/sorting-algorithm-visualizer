import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ALGORITHMS, trace } from '../src/algorithms.js';
import { SHAPES, makeInput } from '../src/inputs.js';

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
