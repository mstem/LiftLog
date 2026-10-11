import { NormalizedName } from '@/models/blueprint-models';
import library from '../../../assets/exercises.json';

/**
 * Positions the shoulder rehab protocols treat with care: overhead pressing,
 * behind-the-neck work, horizontal pressing and dips, and upright rows (end-range
 * internal rotation). Flagged by position, not by muscle (spec section 3).
 */
const namePatterns = [
  /overhead/,
  /military/,
  /shoulder press/,
  /behind (the )?neck/,
  /upright .*row/,
  /\bdips?\b/,
  /bench press/,
  /floor press/,
  /push press/,
  /arnold/,
];

const pushShoulderPrimary = new Set(
  (
    library as {
      exercises: {
        name: string;
        force: string | null;
        primaryMuscles: string[];
      }[];
    }
  ).exercises
    .filter((x) => x.force === 'push' && x.primaryMuscles.includes('shoulders'))
    .map((x) => x.name.toLowerCase()),
);

export function isShoulderLoaded(
  name: string,
  overrides: Record<string, boolean>,
): boolean {
  const override = overrides[new NormalizedName(name).toString()];
  if (override !== undefined) {
    return override;
  }
  const lower = name.toLowerCase();
  return (
    namePatterns.some((p) => p.test(lower)) || pushShoulderPrimary.has(lower)
  );
}
