import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { parseBlock, source } from './lgr22.mjs';

const load = path => JSON.parse(readFileSync(new URL(path, import.meta.url)));
const published = load('../data/curriculum-standards.json').curricula.find(c => c.slug === 'lgr22');
const titles = load('./lgr22-titles.json');

test('lgr22 holds 138 unique records across its subjects and stages', () => {
  assert.equal(published.topicCount, 138);
  assert.equal(new Set(published.topics.map(t => t.key)).size, 138);
  const perBlock = Object.groupBy(published.topics, t => `${t.data.subject} ${t.data.yearLevels.join('')}`);
  assert.deepEqual(Object.fromEntries(Object.entries(perBlock).map(([k, v]) => [k, v.length])), {
    'Mathematics 123': 22, 'Mathematics 456': 27, 'Science 123': 13, 'Biology 456': 10,
    'Physics 456': 11, 'Chemistry 456': 12, 'Swedish 123': 22, 'Swedish 456': 21,
  });
});

test('every lgr22 record has Swedish text and an English title', () => {
  for (const t of published.topics) {
    assert.ok(t.data.description, t.code);
    assert.equal(t.data.title, titles[t.code], t.code);
    assert.doesNotMatch(t.data.description, /[<>\u00ad]|&\w+;|\s{2}/, t.code);
  }
  assert.equal(Object.keys(titles).length, 138);
});

test('lgr22 metadata matches the generator', () => {
  assert.deepEqual(published, source(published.topics));
});

test('lgr22 is standards only', () => {
  const { alignments } = load('../data/curriculum-alignments.json');
  assert.equal(alignments.filter(a => a.standards.some(s => s.startsWith('lgr22:'))).length, 0);
});

test('parser keeps wording and removes markup and soft hyphens', () => {
  assert.deepEqual(parseBlock('<h3>I årskurs 1–3</h3><h4>Algebra</h4> <ul> <li>Enkla möns\u00adter i\n talföljder.</li> <li>Obekanta tal.</li> </ul>'), [
    { section: 'Algebra', description: 'Enkla mönster i talföljder.' },
    { section: 'Algebra', description: 'Obekanta tal.' },
  ]);
  assert.throws(() => parseBlock('<li>Utan rubrik</li>'), /outside a section/);
});
