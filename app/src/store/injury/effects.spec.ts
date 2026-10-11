import { describe, it, expect, vi } from 'vitest';
import { UnknownAction } from '@reduxjs/toolkit';
import { applyInjuryEffects } from '@/store/injury/effects';
import {
  answerNextDay,
  hydrateInjuryState,
  initializeInjuryStateSlice,
  resolveInjury,
  restoreInjuryState,
  setFlagOverride,
  setInjury,
} from '@/store/injury';
import { fetchUpcomingSessions } from '@/store/program';
import { emptyInjuryState } from '@/models/injury/injury';
import { createAddEffectTestBed } from '@/utils/__test__/add-effect-testbed';
import { RootState } from '@/store/store';

function testBed() {
  const bed = createAddEffectTestBed({
    initialState: {
      injury: { ...emptyInjuryState, isHydrated: true },
    } as unknown as Partial<RootState>,
    services: { keyValueStore: { setItem: vi.fn(), getItem: vi.fn() } },
  });
  applyInjuryEffects(bed.addEffect);
  return bed;
}

describe('injury effects', () => {
  const actions: [string, UnknownAction][] = [
    ['answerNextDay', answerNextDay({ sessionId: 'a', answer: 'worse' })],
    ['setInjury', setInjury(undefined)],
    ['resolveInjury', resolveInjury()],
    ['setFlagOverride', setFlagOverride({ name: 'dips', flagged: true })],
    [
      'hydrateInjuryState',
      hydrateInjuryState({ ...emptyInjuryState, isHydrated: true }),
    ],
    ['restoreInjuryState', restoreInjuryState(emptyInjuryState)],
  ];

  it('saves injury settings restored from a backup', async () => {
    const setItem = vi.fn();
    const bed = createAddEffectTestBed({
      initialState: {
        injury: { ...emptyInjuryState, isHydrated: true },
      } as unknown as Partial<RootState>,
      services: { keyValueStore: { setItem, getItem: vi.fn() } },
    });
    applyInjuryEffects(bed.addEffect);
    await bed.dispatchHandled(restoreInjuryState(emptyInjuryState));
    expect(setItem).toHaveBeenCalledWith('injury', expect.any(String));
  });

  it.each(actions)(
    'regenerates upcoming workouts after %s',
    async (_, action) => {
      const bed = testBed();
      await bed.dispatchHandled(action);
      expect(
        bed.dispatchedActions.filter(
          (x) => x.type === fetchUpcomingSessions.type,
        ),
      ).toHaveLength(1);
    },
  );

  it('still hydrates when storage cannot be read, so the app does not hang', async () => {
    const bed = createAddEffectTestBed({
      services: {
        keyValueStore: {
          getItem: vi.fn().mockRejectedValue(new Error('disk')),
        },
      },
    });
    applyInjuryEffects(bed.addEffect);
    await bed.dispatchHandled(initializeInjuryStateSlice());
    expect(bed.getDispatchedAction(hydrateInjuryState).payload.isHydrated).toBe(
      true,
    );
  });
});
