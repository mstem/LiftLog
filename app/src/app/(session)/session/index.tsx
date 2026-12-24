import ConfirmationDialog from '@/components/presentation/foundation/confirmation-dialog';
import SessionComponent from '@/components/smart/session-component';
import SessionMoreMenuComponent from '@/components/smart/session-more-menu-component';
import { useAppSelector, useAppSelectorWithArg } from '@/store';
import {
  finishCurrentWorkout,
  selectCurrentSession,
} from '@/store/current-session';
import { Stack, useRouter } from 'expo-router';
import { useKeepAwake } from 'expo-keep-awake';
import { useFinishConfirmation } from '@/hooks/useFinishConfirmation';
import { useTranslate } from '@tolgee/react';
import { useEffect, useState } from 'react';
import { useDispatch } from 'react-redux';

export default function Index() {
  const dispatch = useDispatch();
  const session = useAppSelectorWithArg(selectCurrentSession, 'workoutSession');
  const showPostWorkoutSummary = useAppSelector(
    (x) => x.settings.showPostWorkoutSummary,
  );
  const keepAwake = useAppSelector(
    (x) => x.settings.keepScreenAwakeDuringWorkout,
  );
  const { dismissTo, push } = useRouter();
  const [postWorkoutSessionId, setPostWorkoutSessionId] = useState<
    string | undefined
  >(undefined);

  // Finishing is unconditional. Asking "this workout is incomplete, finish it?"
  // fired on every single save for anyone whose session has optional work in it
  // (a warmup or mobility block is never fully checked off), and dismissing that
  // dialog instead of confirming it left the workout open and unrecorded.
  const save = () => {
    const finishedSessionId = session?.id;
    if (showPostWorkoutSummary) {
      setPostWorkoutSessionId(finishedSessionId);
      if (finishedSessionId) {
        push(
          `/session/post-workout?sessionId=${encodeURIComponent(finishedSessionId)}&source=finished`,
        );
        return;
      }
    } else {
      dispatch(finishCurrentWorkout('workoutSession'));
      dismissTo('/');
    }
  };
  const finishConfirmation = useFinishConfirmation(save);
  const { t } = useTranslate();
  useEffect(() => {
    if (!session && !postWorkoutSessionId) {
      dismissTo('/');
    }
  }, [session, dismissTo, postWorkoutSessionId]);
  const showBodyweight = useAppSelector((x) => x.settings.showBodyweight);

  return (
    <>
      {keepAwake && <KeepAwake />}
      <Stack.Screen
        options={{
          title: session?.blueprint.name ?? 'Workout',
        }}
      />
      <SessionMoreMenuComponent
        target="workoutSession"
        save={finishConfirmation.ask}
      />
      <ConfirmationDialog
        open={finishConfirmation.open}
        headline={t('workout.finish.confirm.title')}
        textContent={null}
        okText={t('generic.finish.button')}
        cancelText={t('workout.finish.keep_going.button')}
        onOk={finishConfirmation.confirm}
        onCancel={finishConfirmation.keepGoing}
      />
      <SessionComponent
        target="workoutSession"
        showBodyweight={showBodyweight}
        openPostWorkoutSummary={() => {
          if (!session?.id) {
            return;
          }
          push(
            `/session/post-workout?sessionId=${encodeURIComponent(session.id)}&source=live`,
          );
        }}
      />
    </>
  );
}

/**
 * Allows us to conditionally keep the screen awake, as we cannot use hooks conditionally
 */
function KeepAwake() {
  useKeepAwake();
  return <></>;
}
