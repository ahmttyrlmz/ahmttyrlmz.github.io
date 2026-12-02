'use strict';

/**
 * Search a rectangular, four-neighbor, unit-cost grid.
 * Returns the exploration order and a path (empty if unreachable).
 */
function searchGrid({width, height, start, goal, walls = new Set(), algorithm = 'bfs'}) {
  if (!Number.isInteger(width) || !Number.isInteger(height) || width < 1 || height < 1) {
    throw new RangeError('Invalid grid size');
  }
  const size = width * height;
  if (![start, goal].every(i => Number.isInteger(i) && i >= 0 && i < size && !walls.has(i))) {
    throw new RangeError('Invalid start or goal');
  }
  if (!['bfs', 'dfs', 'dijkstra', 'astar'].includes(algorithm)) throw new Error('Unknown algorithm');
  const neighbors = i => {
    const x = i % width, y = Math.floor(i / width);
    return [x > 0 ? i - 1 : -1, x < width - 1 ? i + 1 : -1,
      y > 0 ? i - width : -1, y < height - 1 ? i + width : -1]
      .filter(j => j >= 0 && !walls.has(j));
  };
  const heuristic = i => Math.abs(i % width - goal % width) +
    Math.abs(Math.floor(i / width) - Math.floor(goal / width));
  const queue = [start], distance = new Map([[start, 0]]), previous = new Map();
  const visited = new Set(), order = [];
  while (queue.length) {
    if (algorithm === 'dijkstra' || algorithm === 'astar') {
      queue.sort((a, b) => distance.get(a) - distance.get(b) +
        (algorithm === 'astar' ? heuristic(a) - heuristic(b) : 0));
    }
    const i = algorithm === 'dfs' ? queue.pop() : queue.shift();
    if (visited.has(i)) continue;
    visited.add(i);
    order.push(i);
    if (i === goal) break;
    for (const j of neighbors(i)) {
      const d = distance.get(i) + 1;
      if (!visited.has(j) && (!distance.has(j) ||
          (['dijkstra', 'astar'].includes(algorithm) && d < distance.get(j)))) {
        distance.set(j, d);
        previous.set(j, i);
        queue.push(j);
      }
    }
  }
  const path = [];
  if (visited.has(goal)) {
    for (let i = goal; i !== start; i = previous.get(i)) path.push(i);
    path.push(start);
    path.reverse();
  }
  return {order, path};
}
if (typeof module !== 'undefined') module.exports = {searchGrid};
