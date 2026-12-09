import { describe, expect, it } from 'vitest';
import {
  buildFactOrFibRound,
  markWordsTaught,
  recordWordsReviewed,
  selectSpacedRetrievalWords,
  type UnitTaggedCurriculumWord,
} from './vocab-retrieval';

const DAY_MS = 24 * 60 * 60 * 1000;

function makeWord(
  id: string,
  unitId: string,
  tier: UnitTaggedCurriculumWord['tier'] = 'tier3',
): UnitTaggedCurriculumWord {
  return {
    id,
    unitId,
    word: id,
    tier,
    kidDefinition: `${id} definition`,
    bridgeMalay: `bm-${id}`,
    isCognate: false,
    clue: `clue-${id}`,
  };
}

describe('buildFactOrFibRound', () => {
  const unitA = ['a1', 'a2', 'a3', 'a4'].map((id) => makeWord(id, 'unitA'));
  const unitB = ['b1', 'b2'].map((id) => makeWord(id, 'unitB', 'tier2'));
  const allWords = [...unitA, ...unitB];

  it('returns an empty round for an empty Quick-Fire selection', () => {
    expect(buildFactOrFibRound([], allWords)).toEqual([]);
  });

  it('keeps at least 2 facts and 2 fibs across a 5-card round', () => {
    for (let round = 0; round < 50; round += 1) {
      const picked = allWords.slice(0, 5);
      const cards = buildFactOrFibRound(picked, allWords);
      expect(cards).toHaveLength(5);
      const facts = cards.filter((c) => c.isFact).length;
      const fibs = cards.filter((c) => !c.isFact).length;
      expect(facts).toBeGreaterThanOrEqual(2);
      expect(fibs).toBeGreaterThanOrEqual(2);
    }
  });

  it('shows the target definition on facts and a borrowed one on fibs', () => {
    // random() = 0 => factCount = 3, so a 3-word pick yields 3 facts.
    const three = buildFactOrFibRound(unitA.slice(0, 3), allWords, () => 0);
    expect(three.every((c) => c.isFact)).toBe(true);
    three.forEach((c) => {
      expect(c.shownDefinition).toBe(c.targetWord.kidDefinition);
      expect(c.actualOwnerWord).toBeUndefined();
    });

    // A 4-word pick always holds at least one fib (factCount is 2 or 3).
    const mixed = buildFactOrFibRound(unitA, allWords);
    const fib = mixed.find((c) => !c.isFact);
    expect(fib).toBeDefined();
    expect(fib?.shownDefinition).not.toBe(fib?.targetWord.kidDefinition);
    expect(fib?.actualOwnerWord?.kidDefinition).toBe(fib?.shownDefinition);
    expect(fib?.actualOwnerWord?.id).not.toBe(fib?.targetWord.id);
  });

  it('prioritises same-unit, same-tier distractors before global fallback', () => {
    for (let round = 0; round < 50; round += 1) {
      const cards = buildFactOrFibRound(unitA, allWords);
      for (const card of cards) {
        if (card.isFact) continue;
        // unitA has 4 tier3 words, so every fib distractor must stay in unitA tier3.
        expect(card.actualOwnerWord?.unitId).toBe('unitA');
        expect(card.actualOwnerWord?.tier).toBe('tier3');
      }
    }
  });

  it('falls back to the global pool when the target is alone in its unit and tier', () => {
    const solo = makeWord('solo', 'unitC', 'connector');
    const picked = [unitA[0], unitA[1], solo, unitA[2], unitA[3]];
    // random() = 0 => factCount = 3 and the shuffled mask lands fibs on indexes 2 and 3.
    const cards = buildFactOrFibRound(picked, [solo, ...allWords], () => 0);
    const soloCard = cards[2];
    expect(soloCard.isFact).toBe(false);
    // Same unit+tier and same unit pools are empty, so the global pool supplies a1 first.
    expect(soloCard.actualOwnerWord?.id).toBe('a1');
    expect(soloCard.shownDefinition).toBe('a1 definition');
    // The tier3 target at index 3 still draws its distractor from its own unit and tier.
    expect(cards[3].actualOwnerWord?.unitId).toBe('unitA');
    expect(cards[3].actualOwnerWord?.tier).toBe('tier3');
  });

  it('falls back cleanly to a fact when the dataset has only one word', () => {
    const only = makeWord('only', 'unitZ');
    const [card] = buildFactOrFibRound([only], [only]);
    expect(card.isFact).toBe(true);
    expect(card.shownDefinition).toBe('only definition');
  });
});

describe('Quick-Fire 5 round with Fact or Fib', () => {
  const unitA = ['a1', 'a2', 'a3', 'a4'].map((id) => makeWord(id, 'unitA'));
  const unitB = ['b1', 'b2', 'b3', 'b4'].map((id) => makeWord(id, 'unitB'));
  const allWords = [...unitA, ...unitB];

  it('cold-start (nothing marked taught) still draws a full playable round', () => {
    const { words, fromTaughtCount } = selectSpacedRetrievalWords(allWords, {}, 5);
    expect(fromTaughtCount).toBe(0);
    expect(words).toHaveLength(5);
    const cards = buildFactOrFibRound(words, allWords);
    expect(cards).toHaveLength(5);
    expect(cards.some((c) => c.isFact)).toBe(true);
    expect(cards.some((c) => !c.isFact)).toBe(true);
  });

  it('keeps review-count recording intact when a round is drawn and completed/reset', () => {
    const now = Date.now();
    let reviewMap = markWordsTaught({}, ['a1', 'a2', 'a3'], now - 35 * DAY_MS); // older bucket
    reviewMap = markWordsTaught(reviewMap, ['b1', 'b2'], now - 3 * DAY_MS); // recent bucket

    const { words } = selectSpacedRetrievalWords(allWords, reviewMap, 5, now);
    expect(words).toHaveLength(5);

    const next = recordWordsReviewed(reviewMap, words.map((w) => w.id), now);
    for (const word of words) {
      expect(next[word.id].reviewCount).toBe((reviewMap[word.id]?.reviewCount ?? 0) + 1);
      expect(next[word.id].lastReviewedAt).toBe(now);
    }
    // Taught words keep their original taughtAt timestamp.
    expect(next.a1.taughtAt).toBe(now - 35 * DAY_MS);

    const cards = buildFactOrFibRound(words, allWords);
    expect(cards).toHaveLength(words.length);
  });
});
