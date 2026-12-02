const test = require('node:test');
const assert = require('node:assert/strict');
const { matchesProject } = require('../projects.js');
const projects = require('../projects.json');
test('search folds Turkish case and accents consistently', () => {
  assert.ok(matchesProject('İSTANBUL, sükût, ışık', 'Language & NLP', 'istanbul sukut ISIK', ''));
});
test('all search terms and selected category must match', () => {
  assert.ok(matchesProject('Recall Studio JavaScript offline', 'Mobile apps', 'OFFLINE recall', 'Mobile apps'));
  assert.equal(matchesProject('Huffman compression', 'Algorithms', 'huffman', 'Networking'), false);
  assert.equal(matchesProject('Huffman compression', 'Algorithms', 'huffman python', ''), false);
});
test('empty search matches every catalog entry and new entries need no cap change', () => {
  assert.ok(projects.length >= 11);
  assert.equal(projects.filter(p => matchesProject(p.title, p.category, '  ', '')).length, projects.length);
  assert.equal(projects.filter(p => p.category === 'Mobile apps').length, 2);
  assert.equal(new Set(projects.map(p => p.title)).size, projects.length);
});
test('catalog uses local working demos and explicit repository sources', () => {
  const fs = require('node:fs'), path = require('node:path');
  for (const project of projects) {
    assert.match(project.source, /^https:\/\/github\.com\/ahmttyrlmz\/[a-zA-Z0-9_.-]+$/);
    assert.ok(!project.demo.includes('..'));
    assert.ok(fs.existsSync(path.resolve(__dirname, '..', project.demo, project.demo.endsWith('/') ? 'index.html' : '')), project.demo);
  }
});
