// A Tape runs a sort and records everything it does.
//
// Items are tracked by id, not by value, so two equal numbers stay
// distinguishable. That is what lets the loom draw one thread per number and
// lets the tests check stability.

export class Tape {
  /**
   * @param {number[]} values  the numbers to sort; the index is the item's id
   * @param {{record?: boolean}} [options]  record: false only counts the work
   */
  constructor(values, { record = true } = {}) {
    this.values = values;
    this.n = values.length;
    this.slots = Uint16Array.from(values, (_, id) => id);
    this.positions = Uint16Array.from(this.slots);
    this.compares = 0;
    this.writes = 0;
    this.record = record;
    this.frames = [];
    this.structure = null;
    this.#snapshot();
    this.#push('start', [], 0);
  }

  /** The id sitting in slot i. */
  at(i) {
    return this.slots[i];
  }

  /** Is item a smaller than item b? Counts as one comparison. */
  less(a, b, line) {
    this.compares++;
    this.#push('compare', [a, b], line);
    return this.values[a] < this.values[b];
  }

  /** Write item id into slot i. */
  put(i, id, line) {
    this.writes++;
    this.slots[i] = id;
    this.positions[id] = i;
    this.#snapshot();
    this.#push('write', [id], line);
  }

  /** Exchange two slots: two writes, one step. */
  swap(i, j, line) {
    if (i === j) return;
    const a = this.slots[i];
    const b = this.slots[j];
    this.writes += 2;
    this.slots[i] = b;
    this.slots[j] = a;
    this.positions[b] = i;
    this.positions[a] = j;
    this.#snapshot();
    this.#push('swap', [a, b], line);
  }

  /** Write item id somewhere outside the array: a buffer, a pile, a node. */
  stash(id, line) {
    this.writes++;
    this.#push('stash', [id], line);
  }

  /** Describe the data structure at work. Takes a function so that counting
   *  runs never pay for building the description. */
  show(describe) {
    if (this.record) this.structure = describe();
  }

  /** Close the tape on a finished array. */
  finish() {
    this.structure = null;
    this.#push('done', [], 0);
    return this;
  }

  get work() {
    return this.compares + this.writes;
  }

  #snapshot() {
    if (!this.record) return;
    this.slotShot = this.slots.slice();
    this.positionShot = this.positions.slice();
  }

  #push(op, ids, line) {
    if (!this.record) return;
    this.frames.push({
      op,
      ids,
      line,
      slots: this.slotShot,
      positions: this.positionShot,
      structure: this.structure,
      compares: this.compares,
      writes: this.writes,
    });
  }
}
