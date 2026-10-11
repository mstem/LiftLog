export type InjurySide = 'left' | 'right';
export type InjuryStatus = 'active' | 'resolved';
export type NextDayAnswer = 'worse' | 'notWorse';

export interface ScreenFindings {
  redFlags: boolean;
  painfulArc: boolean | undefined;
  dropArm: boolean | undefined;
  passiveAsLimitedAsActive: boolean | undefined;
  neckSymptoms: boolean | undefined;
  scapularSymptoms: boolean | undefined;
  /** ISO date the screen was taken */
  takenOn: string;
}

export interface Injury {
  slug: string;
  name: string;
  side: InjurySide;
  structures: string[];
  /** ISO local date, e.g. 2026-09-25 */
  onsetDate: string;
  painLimit: number;
  firstCut: number;
  status: InjuryStatus;
  screenFindings: ScreenFindings | undefined;
}

export interface InjuryState {
  isHydrated: boolean;
  injury: Injury | undefined;
  /** normalized exercise name -> forced flag; absent means use the heuristic */
  flagOverrides: Record<string, boolean>;
  /** session id -> answer to "worse than before that session?" */
  nextDayAnswers: Record<string, NextDayAnswer>;
}

export const emptyInjuryState: InjuryState = {
  isHydrated: false,
  injury: undefined,
  flagOverrides: {},
  nextDayAnswers: {},
};

/** Part 2 sync matches this to the health app's condition slug. */
export const shoulderInjurySlug = 'rotator-cuff';

export const defaultPainLimit = 5;
export const defaultFirstCut = 0.5;

export function parseInjuryState(json: string | undefined): InjuryState {
  if (!json) {
    return { ...emptyInjuryState, isHydrated: true };
  }
  try {
    const raw = JSON.parse(json) as Partial<InjuryState>;
    const injury: Injury | undefined = raw.injury
      ? ({
          painLimit: defaultPainLimit,
          firstCut: defaultFirstCut,
          structures: [],
          status: 'active' as const,
          screenFindings: undefined,
          ...(raw.injury as Partial<Injury>),
        } as Injury)
      : undefined;
    return {
      isHydrated: true,
      injury,
      flagOverrides: raw.flagOverrides ?? {},
      nextDayAnswers: raw.nextDayAnswers ?? {},
    };
  } catch {
    return { ...emptyInjuryState, isHydrated: true };
  }
}

export function serializeInjuryState(state: InjuryState): string {
  const { isHydrated: _, ...rest } = state;
  return JSON.stringify(rest);
}
