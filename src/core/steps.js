// Says in plain words what a step does.

export function explain(frame, tape) {
  const [a, b] = frame.ids.map((id) => tape.values[id]);
  switch (frame.op) {
    case 'start': return `Here are ${tape.n} numbers to sort.`;
    case 'done': return `Sorted, with ${count(frame.compares, 'comparison')} and ${count(frame.writes, 'write')}.`;
    case 'compare': return a === b ? `Is ${a} smaller than ${b}? No, they are equal.` : `Is ${a} smaller than ${b}? ${a < b ? 'Yes' : 'No'}.`;
    case 'swap': return `Swap ${a} and ${b}.`;
    case 'write': return `Put ${a} in slot ${frame.positions[frame.ids[0]]}.`;
    case 'stash': return stash(a, frame.structure);
    default: return '';
  }
}

const count = (n, word) => `${n.toLocaleString('en-US')} ${word}${n === 1 ? '' : 's'}`;

function stash(value, structure) {
  switch (structure?.kind) {
    case 'buffer': return `Move ${value} into the buffer.`;
    case 'tree': return structure.count === 1 ? `${value} becomes the root of the tree.` : `Hang ${value} on the tree.`;
    case 'piles': return `Deal ${value} onto pile ${structure.active + 1}.`;
    case 'buckets': return `Drop ${value} into bucket ${structure.active}.`;
    default: return `Set ${value} aside.`;
  }
}
