import { AddEffectFn } from '@/store/store';
import {
  answerNextDay,
  hydrateInjuryState,
  initializeInjuryStateSlice,
  resolveInjury,
  setFlagOverride,
  setInjury,
} from '@/store/injury';
import { parseInjuryState, serializeInjuryState } from '@/models/injury/injury';
import { fetchUpcomingSessions } from '@/store/program';

const storageKey = 'injury';

export function applyInjuryEffects(addEffect: AddEffectFn) {
  addEffect(
    initializeInjuryStateSlice,
    async (_, { dispatch, extra: { keyValueStore } }) => {
      dispatch(
        hydrateInjuryState(
          parseInjuryState(await keyValueStore.getItem(storageKey)),
        ),
      );
    },
  );
  addEffect(
    [setInjury, resolveInjury, setFlagOverride, answerNextDay],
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
    ],
    (_, { dispatch }) => {
      dispatch(fetchUpcomingSessions());
    },
  );
}
