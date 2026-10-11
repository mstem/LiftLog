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
}
