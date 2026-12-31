import tutorsData from "../data/tutors.json";

/**
 * The one source for tutor facts (names, photos, roles, results, uni year).
 * Every page that shows a tutor reads it from here or data/tutors.json, so a
 * credential only ever needs changing in one place.
 */
export type Tutor = {
  name: string;
  slug: string;
  photoFile: string;
  headline?: string;
  bioShort: string;
  subjects: string[];
  yearLevels?: string[];
  stats: { label: string; value: string }[];
  ucatScore?: string;
  active: boolean;
  sortOrder: number;
};

export const tutors = tutorsData as Tutor[];

export function getTutor(slug: string): Tutor {
  const tutor = tutors.find((item) => item.slug === slug);
  if (!tutor) throw new Error(`Unknown tutor: ${slug}`);
  return tutor;
}

export function tutorStat(tutor: Tutor, label: string): string | undefined {
  return tutor.stats.find((stat) => stat.label === label)?.value;
}
