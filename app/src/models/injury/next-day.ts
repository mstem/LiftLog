import { Duration, LocalDate, OffsetDateTime } from '@js-joda/core';
import { RecordedWeightedExercise, Session } from '@/models/session-models';
import { Injury, NextDayAnswer } from '@/models/injury/injury';
import { isShoulderLoaded } from '@/models/injury/flags';
import { REHAB_GROUP } from '@/models/injury/rehab';

const minimumHours = 12;

/**
 * The most recent finished session since onset that held a pain-tracked lift
 * with a ticked set, has no next-day answer, and ended at least 12 hours ago.
 */
export function pendingNextDayCheck(args: {
  sessions: Session[];
  injury: Injury | undefined;
  answers: Record<string, NextDayAnswer>;
  overrides: Record<string, boolean>;
  now: OffsetDateTime;
}): Session | undefined {
  const { injury } = args;
  if (!injury) {
    return undefined;
  }
  const onset = LocalDate.parse(injury.onsetDate);
  const candidates = args.sessions
    .filter((s) => !s.date.isBefore(onset) && !args.answers[s.id])
    .map((s) => {
      const tracked = s.recordedExercises.filter(
        (x): x is RecordedWeightedExercise =>
          x instanceof RecordedWeightedExercise &&
          (x.blueprint.group === REHAB_GROUP ||
            isShoulderLoaded(x.blueprint.name, args.overrides)) &&
          x.potentialSets.some((p) => p.set),
      );
      const last = tracked
        .flatMap((x) => x.potentialSets.map((p) => p.set?.completionDateTime))
        .filter((t): t is OffsetDateTime => !!t)
        .sort((a, b) => a.compareTo(b))
        .pop();
      return { s, last };
    })
    .filter(
      (x): x is { s: Session; last: OffsetDateTime } =>
        !!x.last &&
        Duration.between(x.last, args.now).toHours() >= minimumHours,
    )
    .sort((a, b) => b.last.compareTo(a.last));
  return candidates[0]?.s;
}
