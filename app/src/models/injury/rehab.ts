import {
  isPausedGroup,
  PAUSED_BLANK_GROUP,
  PAUSED_GROUP,
} from '@/models/injury/paused-group';
import BigNumber from 'bignumber.js';
import {
  CardioExerciseBlueprint,
  ExerciseBlueprint,
  IncreaseAllEvenlyProgressiveOverload,
  NormalizedName,
  Rest,
  SessionBlueprint,
  WeightedExerciseBlueprint,
} from '@/models/blueprint-models';
import { RecordedWeightedExercise, Session } from '@/models/session-models';
import { ExerciseDescriptor } from '@/models/exercise-models';
import { isShoulderLoaded } from '@/models/injury/flags';
import { ROLLED_OVER_GROUP } from '@/models/roll-over';
import { isPullDay, ReturnOverride, returnRank } from '@/models/injury/return';

/**
 * Group id of the injected rehab block. Reserved so a group the user names
 * "Rehab" is never mistaken for it; shown as the translated "Rehab" label.
 */
export const REHAB_GROUP = 'injury-mode:rehab';

/**
 * Groups given to a pull day's shoulder-loaded lifts while injury mode is on.
 * The lifts stay in the workout, in place, so the plan never sees them as
 * removed; they are just not shown and never roll over. Two ids so the
 * original group (unset, or cleared to '' by the editor) comes back exactly.
 */
export { isPausedGroup, PAUSED_GROUP };

/**
 * Group typed into the exercise editor's group box, which shows the rehab
 * block by its label. Typing back to that label keeps the reserved id; any
 * other text is an ordinary group.
 */
export function groupFromInput(
  text: string,
  startedAsRehab: boolean,
  rehabLabel: string,
  /** The reserved id the box stands for: Rehab, or another block's id. */
  reservedId: string = REHAB_GROUP,
): string {
  return startedAsRehab && text === rehabLabel ? reservedId : text;
}

export interface RehabExercise {
  name: string;
  structures: string[];
  sets: number;
  reps: number;
  notes: string;
  source: string;
  /** library muscle names, for the exercise list */
  muscles: string[];
  equipment: string | null;
  /**
   * Weight step after a pain stop or two passed sessions, in the user's unit.
   * Dumbbell lifts step by 1; bodyweight and band lifts are 0 (changed by hand).
   */
  increment: number;
}

const stretch = 'Cross-body posterior shoulder stretch';

export const rehabExercises: RehabExercise[] = [
  {
    name: 'Isometric abduction, wall',
    structures: ['supraspinatus'],
    sets: 3,
    reps: 10,
    notes: 'Press the back of the hand into a wall, 5 s holds.',
    source: 'Littlewood',
    muscles: ['shoulders'],
    equipment: 'body only',
    increment: 0,
  },
  {
    name: 'Abduction 80 to 120 degrees, dumbbell',
    structures: ['supraspinatus', 'deltoid'],
    sets: 3,
    reps: 10,
    notes: 'Raise only through 80 to 120 degrees.',
    source: 'Littlewood',
    muscles: ['shoulders'],
    equipment: 'dumbbell',
    increment: 1,
  },
  {
    name: 'Eccentric full can',
    structures: ['supraspinatus'],
    sets: 3,
    reps: 15,
    notes: 'Thumb up, lower over 3 s.',
    source: 'Holmgren',
    muscles: ['shoulders'],
    equipment: 'dumbbell',
    increment: 1,
  },
  {
    name: 'Side-lying external rotation, dumbbell',
    structures: ['infraspinatus', 'teres minor', 'lower trapezius'],
    sets: 3,
    reps: 15,
    notes: '',
    source: 'Holmgren, Cools',
    muscles: ['shoulders'],
    equipment: 'dumbbell',
    increment: 1,
  },
  {
    name: 'Banded eccentric external rotation',
    structures: ['infraspinatus', 'teres minor'],
    sets: 3,
    reps: 15,
    notes: 'Lower over 3 s.',
    source: 'Holmgren',
    muscles: ['shoulders'],
    equipment: 'bands',
    increment: 0,
  },
  {
    name: 'Low row, isometric',
    structures: ['rhomboids', 'middle trapezius', 'lower trapezius'],
    sets: 3,
    reps: 20,
    notes: '',
    source: 'RoCTEx, Cools',
    muscles: ['middle back'],
    equipment: 'body only',
    increment: 0,
  },
  {
    name: 'Push-up plus, elbows',
    structures: ['serratus anterior'],
    sets: 3,
    reps: 20,
    notes: 'From the elbows, push the shoulder blades apart at the top.',
    source: 'RoCTEx, Cools',
    muscles: ['chest', 'shoulders'],
    equipment: 'body only',
    increment: 0,
  },
  {
    name: 'Supine punch',
    structures: ['serratus anterior'],
    sets: 3,
    reps: 15,
    notes: '',
    source: 'Cools',
    muscles: ['chest', 'shoulders'],
    equipment: 'dumbbell',
    increment: 1,
  },
  {
    name: 'Wall slide',
    structures: ['serratus anterior', 'lower trapezius'],
    sets: 3,
    reps: 15,
    notes: '',
    source: 'Cools',
    muscles: ['shoulders', 'middle back'],
    equipment: 'body only',
    increment: 0,
  },
  {
    name: 'Prone horizontal abduction with external rotation',
    structures: ['lower trapezius', 'middle trapezius'],
    sets: 3,
    reps: 15,
    notes: '',
    source: 'Cools',
    muscles: ['middle back', 'shoulders'],
    equipment: 'dumbbell',
    increment: 1,
  },
  {
    name: 'Prone extension',
    structures: ['lower trapezius', 'middle trapezius'],
    sets: 3,
    reps: 15,
    notes: '',
    source: 'Cools',
    muscles: ['middle back'],
    equipment: 'dumbbell',
    increment: 1,
  },
  {
    name: 'Side-lying forward flexion',
    structures: ['lower trapezius'],
    sets: 3,
    reps: 15,
    notes: '',
    source: 'Cools',
    muscles: ['shoulders'],
    equipment: 'dumbbell',
    increment: 1,
  },
  {
    name: stretch,
    structures: ['posterior capsule'],
    sets: 3,
    reps: 1,
    notes: 'Hold 30 s.',
    source: 'Holmgren',
    muscles: ['shoulders'],
    equipment: 'body only',
    increment: 0,
  },
];

function toBlueprint(x: RehabExercise): WeightedExerciseBlueprint {
  return new WeightedExerciseBlueprint(
    x.name,
    x.sets,
    x.reps,
    new IncreaseAllEvenlyProgressiveOverload(BigNumber(x.increment)),
    Rest.short,
    false,
    x.notes,
    '',
    REHAB_GROUP,
  );
}

/**
 * The step injury mode uses for a Rehab lift. Read from the overload amount,
 * because weightIncrement turns a 0 into 2.5 and these lifts must stay put.
 */
export function rehabIncrement(x: WeightedExerciseBlueprint): BigNumber {
  return x.progressiveOverload instanceof IncreaseAllEvenlyProgressiveOverload
    ? x.progressiveOverload.amount
    : BigNumber(0);
}

export function withRehabBlock(
  blueprint: SessionBlueprint,
  structures: string[],
): SessionBlueprint {
  const hasWeighted = blueprint.exercises.some(
    (x) => x instanceof WeightedExerciseBlueprint && x.group !== REHAB_GROUP,
  );
  if (
    !hasWeighted ||
    blueprint.exercises.some((x) => x.group === REHAB_GROUP)
  ) {
    return blueprint;
  }
  const wanted = new Set(structures);
  const chosen = wanted.size
    ? rehabExercises.filter(
        (x) => x.name === stretch || x.structures.some((s) => wanted.has(s)),
      )
    : rehabExercises;
  const planned = new Set(
    blueprint.exercises.map((x) =>
      NormalizedName.fromExerciseBlueprint(x).toString(),
    ),
  );
  const toAdd = chosen
    .map(toBlueprint)
    .filter(
      (x) => !planned.has(NormalizedName.fromExerciseBlueprint(x).toString()),
    );
  // At the top of the workout proper: after the Mobility block and Warm Up,
  // ahead of any lifts rolled over from the last workout.
  const insertAt = blueprint.exercises.findIndex(
    (x) =>
      !(x instanceof CardioExerciseBlueprint) &&
      (!x.group || x.group === ROLLED_OVER_GROUP || isPausedGroup(x.group)),
  );
  const at = insertAt === -1 ? blueprint.exercises.length : insertAt;
  return blueprint.with({
    exercises: [
      ...blueprint.exercises.slice(0, at),
      ...toAdd,
      ...blueprint.exercises.slice(at),
    ],
  });
}

/**
 * Pull-day lifts the Rehab block replaces: rows, pull-aparts and rear delt or
 * face-pull work repeat the rehab's shoulder-blade muscles, and pull-ups,
 * pulldowns, hanging and pullovers load the arm overhead.
 */
const pausedOnPullDay = [
  /\brows?\b/,
  /pull ?-?apart/,
  /rear delt|reverse fly|face pull/,
  /(pull|chin) ?-?ups?\b/,
  /pull ?-?down/,
  /\bhang(ing)?\b/,
  /pullover/,
  /overhead/,
];

/**
 * On a pull day the Rehab block stands in for the lifts that repeat it or
 * load the arm overhead, so those are paused. Curls, stretches and anything
 * the user switched off in the injury settings stay. A pull day is a workout
 * with "pull" as a word in its name. Grouped lifts (Mobility, rolled over,
 * Rehab) are left alone.
 */
export function withPullLiftsPaused(
  blueprint: SessionBlueprint,
  overrides: Record<string, boolean>,
  returned: ReturnedLifts = { count: 0, overrides: {} },
): SessionBlueprint {
  if (!isPullDay(blueprint.name)) {
    return blueprint;
  }
  const back = new Set(returnedLiftNames(blueprint, overrides, returned));
  return blueprint.with({
    exercises: blueprint.exercises.map((x) =>
      pausable(x, overrides) && !back.has(new NormalizedName(x.name).toString())
        ? x.with({
            group: x.group === '' ? PAUSED_BLANK_GROUP : PAUSED_GROUP,
          })
        : x,
    ),
  });
}

/** Lifts the rehab block would stand in for, hand overrides aside. */
export function pausable(
  x: ExerciseBlueprint,
  overrides: Record<string, boolean>,
): x is WeightedExerciseBlueprint {
  return (
    x instanceof WeightedExerciseBlueprint &&
    !x.group &&
    isShoulderLoaded(x.name, overrides) &&
    pausedOnPullDay.some((p) => p.test(x.name.toLowerCase()))
  );
}

/** What the graded return has decided for a pull day. */
export interface ReturnedLifts {
  /** lifts the rule has brought back, taken in return order */
  count: number;
  /** normalized name -> hand override */
  overrides: Record<string, ReturnOverride>;
}

/**
 * Normalized names of the pausable lifts that are back in a pull day: the
 * ones switched back by hand, plus the first `count` of the rest in return
 * order (rows first, overhead last, plan order breaking ties). A lift paused
 * by hand never counts.
 */
export function returnedLiftNames(
  blueprint: SessionBlueprint,
  overrides: Record<string, boolean>,
  returned: ReturnedLifts,
): string[] {
  const candidates = blueprint.exercises
    .filter((x) => pausable(x, overrides))
    .map((x, index) => ({
      key: new NormalizedName(x.name).toString(),
      rank: returnRank(x.name),
      index,
    }));
  const byHand = candidates
    .filter((c) => returned.overrides[c.key] === 'returned')
    .map((c) => c.key);
  const byRule = candidates
    .filter((c) => returned.overrides[c.key] === undefined)
    .sort((a, b) => a.rank - b.rank || a.index - b.index)
    .slice(0, Math.max(0, returned.count))
    .map((c) => c.key);
  return [...byHand, ...byRule];
}

/** A paused lift with its planned group back. */
export function unpaused(x: ExerciseBlueprint): ExerciseBlueprint {
  if (!(x instanceof WeightedExerciseBlueprint) || !isPausedGroup(x.group)) {
    return x;
  }
  // Built directly: `with` cannot set a group back to undefined.
  return new WeightedExerciseBlueprint(
    x.name,
    x.sets,
    x.repsPerSet,
    x.progressiveOverload,
    x.restBetweenSets,
    x.supersetWithNext,
    x.notes,
    x.link,
    x.group === PAUSED_BLANK_GROUP ? '' : undefined,
  );
}

export function isRehabDone(session: Session): boolean {
  return session.recordedExercises.some(
    (x) =>
      x instanceof RecordedWeightedExercise &&
      x.blueprint.group === REHAB_GROUP &&
      x.potentialSets.some((s) => s.set !== undefined),
  );
}

export function rehabDescriptors(): ExerciseDescriptor[] {
  return rehabExercises.map((x) => ({
    name: x.name,
    force: null,
    level: 'beginner',
    mechanic: 'isolation',
    equipment: x.equipment,
    muscles: x.muscles,
    instructions: rehabInstructions(x),
    category: 'strength',
  }));
}

function rehabInstructions(x: RehabExercise): string {
  return `${x.notes} Targets: ${x.structures.join(', ')}.`.trim();
}

/**
 * Rehab library entries an older build saved with the source on the end, with
 * it taken off. Matches on the exact text that build wrote, under any name, so
 * an entry the user renamed is cleaned too and instructions the user rewrote
 * stay as they are.
 */
export function withoutRehabSources(
  saved: Record<string, ExerciseDescriptor>,
): Record<string, ExerciseDescriptor> {
  const generated = new Map(
    rehabExercises.map((x) => [
      `${rehabInstructions(x)} Source: ${x.source}.`,
      rehabInstructions(x),
    ]),
  );
  const changed: Record<string, ExerciseDescriptor> = {};
  for (const [id, entry] of Object.entries(saved)) {
    const cleaned = generated.get(entry.instructions);
    if (cleaned !== undefined) {
      changed[id] = { ...entry, instructions: cleaned };
    }
  }
  return changed;
}
