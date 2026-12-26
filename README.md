# Sorting Algorithm Visualizer

**Sorting algorithms, woven.** Every number is a thread. It starts out of place on the left and ends where it belongs on the right, and the path it takes is the algorithm.

### [Open The Sorting Algorithm Visualizer](https://mannp09.github.io/sorting-algorithm-visualizer/)

![A merge sort drawn as colored threads, beside its code with the running line lit](preview.png)

Most sorting visualizers show the array right now. A bar moves, and the last step is gone. This one keeps every step, so you can see the shape of a whole sort at once: the diagonal sweep of bubble sort, the nested folds of merge sort, the long pulls of heap sort.

## What You Can Do

- **Watch ten sorts beside their code.** Bubble, insertion, selection, shell, merge, quick, heap, tree, patience and radix. The running line lights up, and one sentence says what it is doing: "Is 25 smaller than 42? Yes."
- **See it as cloth or as numbers.** Cloth shows a whole sort at once. Numbers shows eight real values moving, with a line of working for every change, the way you would do it on paper.
- **Use your own numbers.** Type up to 24, or start from a worked example: already sorted, backwards, one out of place, lots of ties. Each one lists how many steps the current sort needs.
- **Follow one thread.** Point at it to see where it starts, where it ends and how often it moves. Drag the cloth to move through time. Pick a line of code to jump to the next time it runs.
- **See the data structure doing the work.** The heap, the search tree, the call stack, the buffer, the stacks and the queues, drawn live.
- **Race them.** Same numbers, same clock. Drag the slider to replay it.
- **Measure the growth.** Real comparisons and writes counted in your browser, up to 256 numbers.
- **Keep one.** Save a weave as a picture, or copy the address: it holds everything you chose.

## How It Works

Each sort runs once against a [`Tape`](src/core/tape.js), which records every comparison and write. Items are tracked by identity and not by value, so two equal numbers stay two different threads. That is what makes it possible to draw the cloth, and to test which sorts are stable.

```
src/core/   the sorts and everything that can be tested without a page
src/view/   everything that draws or listens
src/main.js connects the two
```

| File | Job |
|---|---|
| [`src/core/algorithms.js`](src/core/algorithms.js) | The ten sorts and the code shown on the page |
| [`src/core/tape.js`](src/core/tape.js) | Records a run so it can be replayed in any order |
| [`src/core/inputs.js`](src/core/inputs.js) | Seeded inputs, worked examples and typed numbers |
| [`src/core/steps.js`](src/core/steps.js) | Says each step in plain words |
| [`src/view/loom.js`](src/view/loom.js) | Turns a tape into threads |
| [`src/view/numbers.js`](src/view/numbers.js) | The numbers view and its working |
| [`src/view/structures.js`](src/view/structures.js) | Draws the heap, tree, stacks, queues and buffers |
| [`src/view/race.js`](src/view/race.js), [`src/view/growth.js`](src/view/growth.js) | The race and the measured chart |

Plain JavaScript modules, canvas and SVG. No framework, no build step, no dependencies.

## Run It

```sh
git clone https://github.com/mannp09/sorting-algorithm-visualizer.git
cd sorting-algorithm-visualizer
npx serve .
```

Any static server works. Opening the file directly does not, because browsers block modules from `file://`.

```sh
npm test
```

The tests sort thousands of arrays, check that the stability shown for each sort is true, and make sure every step points at a real line of the code on screen and says something true about it.

## License

[MIT](LICENSE) © Mann Patel. The Manrope typeface is under the [SIL Open Font License](fonts/OFL.txt).
