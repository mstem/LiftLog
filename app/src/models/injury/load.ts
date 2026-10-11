import BigNumber from 'bignumber.js';
import { LocalDate } from '@js-joda/core';
import { RecordedWeightedExercise } from '@/models/session-models';
import { Weight } from '@/models/weight';
import { NextDayAnswer } from '@/models/injury/injury';

export interface InjuryHistoryEntry {
  sessionId: string;
  date: LocalDate;
  exercise: RecordedWeightedExercise;
}

export function sessionPassed(
  e: InjuryHistoryEntry,
  painLimit: number,
  answers: Record<string, NextDayAnswer>,
): boolean {
  return (
    e.exercise.stoppedForPainAt(painLimit) === undefined &&
    answers[e.sessionId] !== 'worse'
  );
}

function heaviest(e: InjuryHistoryEntry, unit: Weight['unit']): Weight {
  const done = e.exercise.potentialSets.filter((x) => x.set);
  const sets = done.length ? done : e.exercise.potentialSets.slice(0, 1);
  return Weight.max(...sets.map((x) => x.weight.convertTo(unit)));
}

export function injuryWeight(args: {
  /** recordings of this lift, any order; filtered to on/after onset inside */
  history: InjuryHistoryEntry[];
  onsetDate: LocalDate;
  /** weight the normal rules would give */
  carried: Weight;
  increment: BigNumber;
  painLimit: number;
  firstCut: number;
  nextDayAnswers: Record<string, NextDayAnswer>;
}): Weight {
  const { increment, painLimit, nextDayAnswers } = args;
  const era = args.history
    .filter((x) => !x.date.isBefore(args.onsetDate))
    .filter((x) => x.exercise.potentialSets.some((set) => set.set))
    .sort((a, b) => a.date.compareTo(b.date));
  const last = era[era.length - 1];
  if (!last) {
    const cut = args.carried.value.multipliedBy(args.firstCut);
    const rounded = increment.isZero()
      ? cut
      : cut
          .dividedBy(increment)
          .integerValue(BigNumber.ROUND_FLOOR)
          .multipliedBy(increment);
    return args.carried.with({ value: rounded });
  }
  const base = heaviest(last, args.carried.unit);
  if (!sessionPassed(last, painLimit, nextDayAnswers)) {
    const lower = base.value.minus(increment);
    return base.with({ value: BigNumber.max(lower, 0) });
  }
  const prev = era[era.length - 2];
  if (
    prev &&
    sessionPassed(prev, painLimit, nextDayAnswers) &&
    heaviest(prev, args.carried.unit).equals(base)
  ) {
    return base.plus(increment);
  }
  return base;
}
