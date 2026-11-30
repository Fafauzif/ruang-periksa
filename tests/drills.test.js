import test from 'node:test';
import assert from 'node:assert/strict';
import { decks, startDrill, answerDrill, drillResults, drillDuration } from '../src/drills.js';

test('every deck has bilingual questions, answers, distractors and rationales', () => {
  assert.equal(decks.length,5);
  const ids = new Set();
  let illustrated = 0;
  for (const deck of decks) {
    assert.ok(deck.cards.length >= 8 && deck.cards.length <= 10);
    for (const card of deck.cards) {
      assert.equal(ids.has(card.id),false);
      ids.add(card.id);
      assert.ok(card.choices[card.answer]);
      for (const pair of [deck.title,card.question,card.rationale,...card.choices]) assert.ok(pair[0] && pair[1]);
      assert.match(card.source,/^https:/);
      if (card.image) illustrated++;
    }
  }
  assert.ok(ids.size >= 40 && ids.size <= 50);
  assert.ok(illustrated >= 20);
});

test('a missed card can be prioritised and each answer can be submitted only once before the timer expires', () => {
  const deck = decks[0];
  const chosen = deck.cards[2];
  const run = startDrill(deck,1_000,chosen.id);
  assert.equal(run.ids[0],chosen.id);
  assert.equal(run.deadline,1_000+drillDuration);
  assert.equal(answerDrill(run,chosen.answer,run.deadline),run);
  assert.equal(answerDrill(run,-1,1_100),run);
  const answered = answerDrill(run,chosen.answer,1_100);
  assert.deepEqual(drillResults(answered),{points:1,answered:1,total:deck.cards.length});
  assert.equal(answerDrill(answered,0,1_200),answered);
});
