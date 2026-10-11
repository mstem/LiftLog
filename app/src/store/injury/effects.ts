import { AddEffectFn } from '@/store/store';
import {
  answerNextDay,
  hydrateInjuryState,
  initializeInjuryStateSlice,
  resolveInjury,
  restoreInjuryState,
  setFlagOverride,
  setInjury,
} from '@/store/injury';
import { parseInjuryState, serializeInjuryState } from '@/models/injury/injury';
import { fetchUpcomingSessions } from '@/store/program';

const storageKey = 'injury';

export function applyInjuryEffects(addEffect: AddEffectFn) {
  addEffect(
    initializeInjuryStateSlice,
    async (_, { dispatch, extra: { keyValueStore, logger } }) => {
      // The app waits for this slice, so a storage error must still hydrate.
      let stored: string | undefined;
      try {
        stored = await keyValueStore.getItem(storageKey);
      } catch (e) {
        logger.error('Failed to load injury settings', e);
      }
      dispatch(hydrateInjuryState(parseInjuryState(stored)));
    },
  );
  addEffect(
    [
      setInjury,
      resolveInjury,
      setFlagOverride,
      answerNextDay,
      restoreInjuryState,
    ],
    async (_, { stateAfterReduce, extra: { keyValueStore } }) => {
      if (!stateAfterReduce.injury.isHydrated) {
        return;
      }
      await keyValueStore.setItem(
        storageKey,
        serializeInjuryState(stateAfterReduce.injury),
      );
    },
  );
  // Upcoming workouts carry injury loads and the Rehab block, so any change
  // here rebuilds them. The workout in progress is left as it is.
  addEffect(
    [
      answerNextDay,
      setInjury,
      resolveInjury,
      setFlagOverride,
      hydrateInjuryState,
      restoreInjuryState,
    ],
    (_, { dispatch }) => {
      dispatch(fetchUpcomingSessions());
    },
  );
}
