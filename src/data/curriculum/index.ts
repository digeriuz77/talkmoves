// Assisted-by: Antigravity:gemini-4-neon (2026-11-23)
import type { CurriculumUnit, CurriculumWord } from './types';
import { y4ScienceUnit4Plants } from './y4-science-unit4-plants';

export type {
  ConceptCartoon,
  ConceptCartoonClaim,
  ConceptCartoonStudentId,
  CurriculumLesson,
  CurriculumUnit,
  CurriculumWord,
  OddOneOutSet,
  SentenceLadder,
  VocabTier,
} from './types';

// Auto-discover validated JSON unit files dropped into src/data/curriculum/units/.
const jsonUnitModules = import.meta.glob<CurriculumUnit>('./units/*.json', {
  eager: true,
  import: 'default',
});

/**
 * All registered KPM units (TypeScript pilot + drop-in JSON units), sorted by
 * year level and unit number so they appear in textbook order across the app.
 */
export const curriculumUnits: CurriculumUnit[] = [
  y4ScienceUnit4Plants,
  ...Object.values(jsonUnitModules),
].sort(
  (a, b) =>
    Number(a.yearLevel) - Number(b.yearLevel) ||
    a.unitNumber - b.unitNumber ||
    a.id.localeCompare(b.id),
);

export function getAllCurriculumWords(): Array<CurriculumWord & { unitId: string; unitLabel: string }> {
  return curriculumUnits.flatMap((unit) =>
    unit.words.map((word) => ({
      ...word,
      unitId: unit.id,
      unitLabel: `Y${unit.yearLevel} ${unit.kpmCode}: ${unit.title}`,
    })),
  );
}

export function getUnitById(unitId: string): CurriculumUnit | undefined {
  return curriculumUnits.find((unit) => unit.id === unitId);
}
