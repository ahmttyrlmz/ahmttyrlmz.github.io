const test = require('node:test');
const assert = require('node:assert/strict');
const { searchGrid } = require('./engine.js');

for (const algorithm of ['bfs', 'dfs', 'dijkstra', 'astar']) {
  test(algorithm + ' returns a valid route', () => {
    const walls = new Set([1, 5]);
    const {path} = searchGrid({width: 4, height: 3, start: 0, goal: 11, walls, algorithm});
    assert.equal(path[0], 0);
    assert.equal(path.at(-1), 11);
    assert.ok(path.every(i => !walls.has(i)));
    for (let i = 1; i < path.length; i++) {
      const a = path[i-1], b = path[i];
      assert.equal(Math.abs(a % 4 - b % 4) + Math.abs(Math.floor(a / 4) - Math.floor(b / 4)), 1);
    }
    if (algorithm !== 'dfs') assert.equal(path.length, 6);
  });
  test(algorithm + ' reports unreachable goal', () => {
    assert.deepEqual(searchGrid({width: 3, height: 3, start: 0, goal: 8,
      walls: new Set([3,4,5]), algorithm}).path, []);
  });
}
test('start is goal', () => {
  assert.deepEqual(searchGrid({width: 1, height: 1, start: 0, goal: 0}).path, [0]);
});
test('rejects invalid endpoints', () => {
  assert.throws(() => searchGrid({width: 2, height: 2, start: -1, goal: 3}), RangeError);
});
