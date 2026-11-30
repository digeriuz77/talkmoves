// Assisted-by: Antigravity:gemini-4-argon (2026-11-30)
import { describe, expect, it } from 'vitest';
import { curriculumUnits, getAllCurriculumWords, getUnitById } from './index';

const VALID_TIERS = new Set(['tier3', 'tier2', 'connector']);
const VALID_TAGS = new Set(['target', 'misconception', 'surface']);
const VALID_STUDENT_IDS = new Set(['studentA', 'studentB', 'studentC', 'studentD']);

describe('KPM curriculum units registry & schema integrity', () => {
  it('loads Year 4 Science units in ascending textbook order with unique unit IDs', () => {
    expect(curriculumUnits.length).toBeGreaterThanOrEqual(1);

    const seenUnitIds = new Set<string>();
    for (let i = 0; i < curriculumUnits.length; i += 1) {
      const unit = curriculumUnits[i];
      expect(seenUnitIds.has(unit.id)).toBe(false);
      seenUnitIds.add(unit.id);
      expect(getUnitById(unit.id)).toBe(unit);

      if (i > 0) {
        const prev = curriculumUnits[i - 1];
        const prevOrder = Number(prev.yearLevel) * 100 + prev.unitNumber;
        const currOrder = Number(unit.yearLevel) * 100 + unit.unitNumber;
        expect(currOrder).toBeGreaterThanOrEqual(prevOrder);
      }
    }
  });

  it('validates words, lessons, sentence ladders, Concept Cartoons, and Odd One Out references in every unit', () => {
    const globalWordIds = new Set<string>();

    for (const unit of curriculumUnits) {
      expect(unit.title.trim().length).toBeGreaterThan(0);
      expect(unit.titleMs.trim().length).toBeGreaterThan(0);
      expect(unit.lessons.length).toBeGreaterThanOrEqual(1);
      expect(unit.words.length).toBeGreaterThanOrEqual(6);
      expect(unit.conceptCartoons.length).toBeGreaterThanOrEqual(1);
      expect(unit.oddOneOutSets.length).toBeGreaterThanOrEqual(1);

      const wordIds = new Set<string>();
      for (const word of unit.words) {
        expect(wordIds.has(word.id)).toBe(false);
        expect(globalWordIds.has(word.id)).toBe(false);
        wordIds.add(word.id);
        globalWordIds.add(word.id);

        expect(VALID_TIERS.has(word.tier)).toBe(true);
        expect(word.word.trim().length).toBeGreaterThan(0);
        expect(word.kidDefinition.trim().length).toBeGreaterThan(0);
        expect(word.bridgeMalay.trim().length).toBeGreaterThan(0);
        expect(word.clue.trim().length).toBeGreaterThan(0);
        expect(typeof word.isCognate).toBe('boolean');
      }

      // Every unit must include all three S3 vocabulary tiers (Tier 3, Tier 2, Connector)
      const tiersPresent = new Set(unit.words.map((w) => w.tier));
      expect(tiersPresent.has('tier3')).toBe(true);
      expect(tiersPresent.has('tier2')).toBe(true);
      expect(tiersPresent.has('connector')).toBe(true);

      const cartoonIds = new Set<string>();
      for (const cartoon of unit.conceptCartoons) {
        expect(cartoonIds.has(cartoon.id)).toBe(false);
        cartoonIds.add(cartoon.id);
        expect(cartoon.claims.length).toBeGreaterThanOrEqual(3);
        expect(cartoon.claims.length).toBeLessThanOrEqual(4);
        expect(cartoon.sentenceFrames.length).toBeGreaterThanOrEqual(1);

        const targetClaims = cartoon.claims.filter((c) => c.diagnosticTag === 'target');
        expect(targetClaims.length).toBeGreaterThanOrEqual(1);

        const studentIds = new Set<string>();
        for (const claim of cartoon.claims) {
          expect(VALID_STUDENT_IDS.has(claim.studentId)).toBe(true);
          expect(studentIds.has(claim.studentId)).toBe(false);
          studentIds.add(claim.studentId);
          expect(VALID_TAGS.has(claim.diagnosticTag)).toBe(true);
          expect(claim.claimEn.trim().length).toBeGreaterThan(0);
          expect(claim.claimBridge.trim().length).toBeGreaterThan(0);
          expect(claim.explanation.trim().length).toBeGreaterThan(0);
        }
      }

      const oooIds = new Set<string>();
      for (const set of unit.oddOneOutSets) {
        expect(oooIds.has(set.id)).toBe(false);
        oooIds.add(set.id);
        expect(set.items.length).toBeGreaterThanOrEqual(3);
        expect(set.items.length).toBeLessThanOrEqual(4);
        expect(set.possibleReasons.length).toBeGreaterThanOrEqual(2);
        const itemWords = new Set(set.items.map((item) => item.word));
        for (const reason of set.possibleReasons) {
          expect(itemWords.has(reason.chosenWord)).toBe(true);
        }
      }

      const lessonIds = new Set<string>();
      for (const lesson of unit.lessons) {
        expect(lessonIds.has(lesson.id)).toBe(false);
        lessonIds.add(lesson.id);
        expect(lesson.wordIds.length).toBeGreaterThanOrEqual(1);
        for (const wid of lesson.wordIds) {
          expect(wordIds.has(wid)).toBe(true);
        }
        for (const cid of lesson.conceptCartoonIds) {
          expect(cartoonIds.has(cid)).toBe(true);
        }
        for (const oid of lesson.oddOneOutIds) {
          expect(oooIds.has(oid)).toBe(true);
        }
        if (lesson.sentenceLadder) {
          expect(lesson.sentenceLadder.rung1Word.trim().length).toBeGreaterThan(0);
          expect(lesson.sentenceLadder.rung2Cloze.trim().length).toBeGreaterThan(0);
          expect(lesson.sentenceLadder.rung3CausalFrame.trim().length).toBeGreaterThan(0);
        }
      }
    }

    expect(getAllCurriculumWords().length).toBe(globalWordIds.size);
  });
});
