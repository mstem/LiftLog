import { NormalizedName } from '@/models/blueprint-models';
import { ExerciseRename } from '@/models/rename-exercise';

/**
 * Library lifts that moved to a new name, in rounds. Round 1: the library once
 * held a few suspension lifts as 'Suspended …' next to the TRX set; each now
 * lives under one TRX name. Round 2: the pec deck was called 'Butterfly', which
 * no search for a fly machine finds. Installs that still have an old name
 * rename it at startup, which carries its history, plans and notes over. Each
 * round runs once per install; new renames go in a new round.
 */
export const libraryRenames: readonly (readonly ExerciseRename[])[] = [
  [
    { from: 'Suspended Row', to: 'TRX Row' },
    { from: 'Suspended Push-Up', to: 'TRX Push-Up' },
    { from: 'Suspended Split Squat', to: 'TRX Suspended Lunge' },
    { from: 'Suspended Reverse Crunch', to: 'TRX Knee Tuck' },
    { from: 'Suspended Fallout', to: 'TRX Fallout' },
  ],
  [{ from: 'Butterfly', to: 'Chest Fly (Machine)' }],
];

/** How many rounds exist; stored once they have all run. */
export const libraryRenameRounds = libraryRenames.length;

/**
 * The renames in rounds after the first `roundsDone` whose old name still
 * appears among `names`.
 */
export function pendingLibraryRenames(
  names: Iterable<string>,
  roundsDone = 0,
  renames: readonly (readonly ExerciseRename[])[] = libraryRenames,
): ExerciseRename[] {
  const present = new Set(
    [...names].map((x) => new NormalizedName(x).toString()),
  );
  return renames
    .slice(roundsDone)
    .flat()
    .filter((x) => present.has(new NormalizedName(x.from).toString()));
}
