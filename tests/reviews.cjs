const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { test } = require('node:test');
const babel = require('@babel/core');
const contentPath = path.resolve(__dirname, '../content') + path.sep;
const originalLoader = require.extensions['.js'];
require.extensions['.js'] = (module, filename) => {
  if (!filename.startsWith(contentPath)) return originalLoader(module, filename);
  const { code } = babel.transformSync(fs.readFileSync(filename, 'utf8'), {
    filename, configFile: false, babelrc: false, plugins: ['@babel/plugin-transform-modules-commonjs'],
  });
  module._compile(code, filename);
};
const { REVIEWS, buildReviewSet } = require('../content/reviewRegistry');
const { getTopic, findKing, TOPIC_CATEGORIES } = require('../content/registry');
const { getQuestionsByIds, getTotalCount, buildQuizSet } = require('../content/quizRegistry');

test('all 13 dynasty/period and 13 topic sets meet their volume-based targets', () => {
  assert.equal(REVIEWS.filter((r) => r.kind === 'dynasty').length, 13);
  assert.equal(REVIEWS.filter((r) => r.kind === 'topic').length, TOPIC_CATEGORIES.length);
  for (const r of REVIEWS) {
    assert.equal(r.questions.length, r.targetCount, r.id);
    assert.ok(r.questions.length >= (r.kind === 'dynasty' ? 5 : 15), r.id);
    assert.ok(r.questions.length <= (r.kind === 'dynasty' ? 30 : 50), r.id);
    assert.equal(new Set(r.questions.map((q) => q.id)).size, r.questions.length, r.id);
    console.log(`${r.title}: ${r.questions.length}`);
  }
});
test('questions have valid choices, explanations and resolvable source links', () => {
  for (const r of REVIEWS) for (const q of r.questions) {
    assert.ok(q.question && q.explanation, q.id);
    assert.equal(new Set(q.choices).size, q.choices.length, q.id);
    assert.ok(q.choices.length >= 2 && Number.isInteger(q.answerIndex) && q.choices[q.answerIndex], q.id);
    for (const id of q.relatedTopics || []) assert.ok(getTopic(id), `${q.id}: ${id}`);
    for (const k of q.relatedKings || []) {
      if (k.order !== undefined) assert.ok(findKing(k.dynasty, k.order), `${q.id}: ${JSON.stringify(k)}`);
    }
  }
});
test('restricted Silla sets only include their matching reigns', () => {
  for (const from of [30, 51]) for (const q of buildReviewSet(`dynasty:silla:${from}`)) {
    assert.ok(q.relatedKings.some((k) => k.dynasty === 'silla' && k.order >= from), q.id);
  }
});
test('topic sets only contain questions linked to that category', () => {
  for (const r of REVIEWS.filter((review) => review.kind === 'topic')) {
    const category = r.id.slice('topic:'.length);
    for (const q of r.questions) {
      assert.ok(q.relatedTopics.some((id) => getTopic(id)?.category === category), `${r.id}: ${q.id}`);
    }
  }
});
test('all supplemental IDs are unique and their source pages exist', () => {
  const existing = require('../content/questions.json').questions;
  const extra = require('../content/reviewQuestions.json').questions;
  const all = [...existing, ...extra];
  assert.equal(new Set(all.map((q) => q.id)).size, all.length);
  for (const q of extra) {
    assert.equal(q.choices.length, 4, q.id);
    for (const k of q.relatedKings) assert.ok(findKing(k.dynasty, k.order), q.id);
  }
});
test('review questions remain available to the wrong-answer notebook without changing exam pools', () => {
  for (const r of REVIEWS) {
    const ids = r.questions.map((q) => q.id);
    assert.equal(getQuestionsByIds(ids).length, ids.length, r.id);
    assert.deepEqual(buildReviewSet(r.id), r.questions);
  }
  assert.equal(getTotalCount(), require('../content/questions.json').questions.length);
  assert.equal(buildQuizSet('기본', 10).length, 10);
  assert.deepEqual(buildReviewSet('missing'), []);
});
