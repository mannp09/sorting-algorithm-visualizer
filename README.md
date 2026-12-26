# Sortweave

**Sorting algorithms, woven.** Every number is a thread. It starts out of place on the left and ends where it belongs on the right, and the path it takes is the algorithm.

### [Open Sortweave](https://mannp09.github.io/sortweave/)

![A bubble sort drawn as colored threads crossing until they are in order](preview.png)

Most sorting visualizers show the array right now. A bar moves, and the last step is gone. Sortweave keeps every step, so you can see the shape of a whole sort at once: the diagonal sweep of bubble sort, the nested folds of merge sort, the long pulls of heap sort.

## What You Can Do

- **Watch ten sorts.** Bubble, insertion, selection, shell, merge, quick, heap, tree, patience and radix. Play, pause, step or drag to any moment.
- **See the data structure doing the work.** The binary heap, the search tree, the call stack, the merge buffer, the stacks and the queues are drawn live, beside the line of code that is running.
- **Race them.** All ten get the same numbers and the same clock. The length of the cloth is the amount of work.
- **Measure the growth.** The chart counts real comparisons and writes in your browser, up to 256 numbers.
- **Change the input.** Shuffled, nearly sorted, reversed or full of repeats. Some sorts change completely.
- **Keep one.** Save any weave as a picture, or copy the address: it holds the sort, the size, the input and the colors.

## How It Works

Each sort runs once against a [`Tape`](src/tape.js), which records every comparison and write. Items are tracked by identity and not by value, so two equal numbers stay two different threads. That is what makes it possible to draw the cloth, and to test which sorts are stable.

| File | Job |
|---|---|
| [`src/algorithms.js`](src/algorithms.js) | The ten sorts and the code shown on the page |
| [`src/tape.js`](src/tape.js) | Records a run so it can be replayed in any order |
| [`src/loom.js`](src/loom.js) | Turns a tape into threads |
| [`src/structures.js`](src/structures.js) | Draws the heap, tree, stacks, queues and buffers |
| [`src/race.js`](src/race.js), [`src/growth.js`](src/growth.js) | The race and the measured chart |

Plain JavaScript modules, canvas and SVG. No framework, no build step, no dependencies.

## Run It

```sh
git clone https://github.com/mannp09/sortweave.git
cd sortweave
npx serve .
```

Any static server works. Opening the file directly does not, because browsers block modules from `file://`.

```sh
npm test
```

The tests sort thousands of arrays, check that the stability column in the table is true, and make sure every step points at a real line of the code on screen.

## License

[MIT](LICENSE) © Mann Patel. The Manrope typeface is under the [SIL Open Font License](fonts/OFL.txt).
