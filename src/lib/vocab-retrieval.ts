// Assisted-by: Antigravity:gemini-4-neon (2026-11-23)
import type { CurriculumWord } from '../data/curriculum';

export type WordReviewRecord = {
  taughtAt: number;
  lastReviewedAt?: number;
  reviewCount: number;
};

export type VocabReviewMap = Record<string, WordReviewRecord>;

export const VOCAB_REVIEW_STORAGE_KEY = 'tmb.vocabReview.v1';

const DAY_MS = 24 * 60 * 60 * 1000;

export function loadVocabReviewMap(): VocabReviewMap {
  try {
    const raw = window.localStorage.getItem(VOCAB_REVIEW_STORAGE_KEY);
    if (!raw) return {};
    return JSON.parse(raw) as VocabReviewMap;
  } catch {
    return {};
  }
}

export function saveVocabReviewMap(map: VocabReviewMap): void {
  try {
    window.localStorage.setItem(VOCAB_REVIEW_STORAGE_KEY, JSON.stringify(map));
  } catch {
    // storage unavailable
  }
}

export function markWordsTaught(
  current: VocabReviewMap,
  wordIds: string[],
  now = Date.now(),
): VocabReviewMap {
  const next: VocabReviewMap = { ...current };
  for (const id of wordIds) {
    if (!next[id]) {
      next[id] = { taughtAt: now, reviewCount: 0 };
    }
  }
  return next;
}

export function recordWordsReviewed(
  current: VocabReviewMap,
  wordIds: string[],
  now = Date.now(),
): VocabReviewMap {
  const next: VocabReviewMap = { ...current };
  for (const id of wordIds) {
    const prev = next[id];
    next[id] = {
      taughtAt: prev?.taughtAt ?? now,
      lastReviewedAt: now,
      reviewCount: (prev?.reviewCount ?? 0) + 1,
    };
  }
  return next;
}

function shuffleArray<T>(items: T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

/**
 * 50 / 30 / 20 Spaced Retrieval Picker ("Quick-Fire 5"):
 * Picks ~40% recent (<= 7 days), ~40% mid-term (8–28 days), ~20% older (> 28 days)
 * from words marked taught, falling back gracefully when fewer age buckets exist.
 */
export function selectSpacedRetrievalWords<T extends CurriculumWord>(
  pool: T[],
  reviewMap: VocabReviewMap,
  count = 5,
  now = Date.now(),
): { words: T[]; fromTaughtCount: number } {
  const taughtWords = pool.filter((w) => Boolean(reviewMap[w.id]));
  if (taughtWords.length === 0) {
    return { words: shuffleArray(pool).slice(0, count), fromTaughtCount: 0 };
  }

  const recent: T[] = [];
  const midterm: T[] = [];
  const older: T[] = [];

  for (const word of taughtWords) {
    const rec = reviewMap[word.id];
    const ageDays = (now - rec.taughtAt) / DAY_MS;
    if (ageDays <= 7) recent.push(word);
    else if (ageDays <= 28) midterm.push(word);
    else older.push(word);
  }

  // Prioritize less-reviewed words within each bucket
  const sortByReviewNeed = (arr: T[]) =>
    shuffleArray(arr).sort((a, b) => (reviewMap[a.id]?.reviewCount ?? 0) - (reviewMap[b.id]?.reviewCount ?? 0));

  const picked: T[] = [];
  const takeFrom = (bucket: T[], limit: number) => {
    for (const item of sortByReviewNeed(bucket)) {
      if (picked.length >= count) break;
      if (limit <= 0) break;
      if (!picked.some((p) => p.id === item.id)) {
        picked.push(item);
        limit -= 1;
      }
    }
  };

  // For count = 5: 2 recent, 2 mid-term, 1 older
  const recentQuota = Math.max(1, Math.round(count * 0.4));
  const midQuota = Math.max(1, Math.round(count * 0.4));
  const oldQuota = Math.max(1, count - recentQuota - midQuota);

  takeFrom(recent, recentQuota);
  takeFrom(midterm, midQuota);
  takeFrom(older, oldQuota);

  // Fill any remaining slots from remaining taught words
  if (picked.length < count) {
    takeFrom(taughtWords, count - picked.length);
  }

  return { words: picked, fromTaughtCount: taughtWords.length };
}

// ============================================
// FACT OR FIB RETRIEVAL ROUND (Quick-Fire 5)
// ============================================

/**
 * A CurriculumWord tagged with the id of its owning unit, as injected by the Vocab hub
 * when it flattens curriculumUnits into a single retrieval pool. The tag lets Fact or
 * Fib distractors stay inside the same KPM unit when possible.
 */
export type UnitTaggedCurriculumWord = CurriculumWord & { unitId: string };

/** One Fact or Fib card: a target word paired with its own definition (fact) or a borrowed one (fib). */
export interface FactOrFibCard {
  targetWord: UnitTaggedCurriculumWord;
  shownDefinition: string;
  isFact: boolean;
  /** If isFact === false, holds the word that actually owns shownDefinition. */
  actualOwnerWord?: UnitTaggedCurriculumWord;
}

/**
 * Generates a 5-card Fact or Fib round from the Quick-Fire 5 words.
 * Guarantees at least 2 Facts and 2 Fibs per round so pupils cannot guess patterns.
 * Distractors (isFact === false) prefer a word from the SAME unit AND tier, then the
 * same unit, then any other curriculum word, so borrowed definitions stay plausible.
 */
export function buildFactOrFibRound(
  pickedWords: UnitTaggedCurriculumWord[],
  allCurriculumWords: UnitTaggedCurriculumWord[],
  random: () => number = Math.random,
): FactOrFibCard[] {
  if (pickedWords.length === 0) return [];

  // Create a balanced boolean mask (e.g., 3 Facts & 2 Fibs, or 2 Facts & 3 Fibs) and shuffle it
  const factCount = random() < 0.5 ? 3 : 2;
  const flags = pickedWords.map((_, idx) => idx < factCount);
  for (let i = flags.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [flags[i], flags[j]] = [flags[j], flags[i]];
  }

  return pickedWords.map((word, index) => {
    const isFact = flags[index];

    if (isFact) {
      return {
        targetWord: word,
        shownDefinition: word.kidDefinition,
        isFact: true,
      };
    }

    // Prefer distractors from the SAME unit & SAME tier first, then same unit, then global
    const sameUnitAndTier = allCurriculumWords.filter(
      (w) => w.id !== word.id && w.unitId === word.unitId && w.tier === word.tier,
    );
    const sameUnit = allCurriculumWords.filter((w) => w.id !== word.id && w.unitId === word.unitId);
    const fallbackPool = allCurriculumWords.filter((w) => w.id !== word.id);

    const pool =
      sameUnitAndTier.length > 0 ? sameUnitAndTier : sameUnit.length > 0 ? sameUnit : fallbackPool;

    // If somehow there is only 1 word in the entire dataset, fall back cleanly to Fact
    if (pool.length === 0) {
      return {
        targetWord: word,
        shownDefinition: word.kidDefinition,
        isFact: true,
      };
    }

    const distractor = pool[Math.floor(random() * pool.length)];

    return {
      targetWord: word,
      shownDefinition: distractor.kidDefinition,
      isFact: false,
      actualOwnerWord: distractor,
    };
  });
}
