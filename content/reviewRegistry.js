import { CATALOG, TOPIC_CATEGORIES, getDynasty, getTopicsByCategory, resolveChild } from './registry';
import questionsData from './questions.json';
import supplements from './reviewQuestions.json';

export const REVIEW_QUESTIONS = supplements.questions;
const pool = [...questionsData.questions, ...REVIEW_QUESTIONS];

function pickDiverse(questions, count, sourceKey) {
  // Cover different content pages before taking a second question about the same page.
  const groups = new Map();
  questions.forEach((q) => {
    const key = sourceKey(q);
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(q);
  });
  const result = [];
  while (result.length < count) {
    let added = false;
    for (const group of groups.values()) {
      if (group.length && result.length < count) {
        result.push(group.shift());
        added = true;
      }
    }
    if (!added) break;
  }
  return result;
}

function dynastyReview(key, from) {
  const dynasty = getDynasty(key);
  const kings = dynasty.data.kings.filter((k) => !from || k.order >= from);
  const textLength = kings.reduce((sum, k) => sum + k.oneLiner.length + k.keyFacts.join('').length, 0);
  // One question per roughly 250 characters, rounded to five, within 5–30.
  const targetCount = Math.max(5, Math.min(30, Math.ceil(textLength / 1250) * 5));
  const matches = (rk) => rk.dynasty === key && (!from || rk.order >= from);
  const candidates = pool.filter((q) => (q.relatedKings || []).some(matches));
  const questions = pickDiverse(candidates, targetCount, (q) =>
    q.relatedKings.find(matches).order ?? 'general');
  return {
    id: `dynasty:${key}${from ? `:${from}` : ''}`,
    title: from === 30 ? '통일신라' : from === 51 ? '후삼국 시기의 신라' : dynasty.title,
    kind: 'dynasty', targetCount, questions,
  };
}

const dynastyReviews = [];
const seen = new Set();
CATALOG.forEach((entry) => {
  const children = entry.type === 'group' ? entry.children.map(resolveChild) : [{ key: entry.key }];
  children.forEach(({ key, from }) => {
    const review = dynastyReview(key, from);
    if (!seen.has(review.id)) dynastyReviews.push(review);
    seen.add(review.id);
  });
});

const topicReviews = TOPIC_CATEGORIES.map((category) => {
  const topics = getTopicsByCategory(category.key);
  const ids = new Set(topics.map((t) => t.id));
  // Content-page count reflects the breadth of each topic category (15–50).
  const targetCount = Math.max(15, Math.min(50, topics.length));
  const candidates = pool.filter((q) => (q.relatedTopics || []).some((id) => ids.has(id)));
  return {
    id: `topic:${category.key}`, title: category.title, kind: 'topic', targetCount,
    questions: pickDiverse(candidates, targetCount, (q) => q.relatedTopics.find((id) => ids.has(id))),
  };
});

export const REVIEWS = [...dynastyReviews, ...topicReviews];

export function getReview(id) {
  return REVIEWS.find((review) => review.id === id) || null;
}

export function buildReviewSet(id) {
  // Keep the full set in reading order so every assigned question is covered.
  return getReview(id)?.questions || [];
}
