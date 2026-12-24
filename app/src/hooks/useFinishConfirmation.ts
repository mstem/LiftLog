import { useState } from 'react';

/**
 * The workout's finish button asks "Finish workout?" first. One stray tap on
 * it, next to the menu that adds an exercise, used to save the workout on the
 * spot, and the rest of that session then went into a second workout.
 */
export function useFinishConfirmation(finish: () => void) {
  const [open, setOpen] = useState(false);
  return {
    open,
    ask: () => setOpen(true),
    confirm: () => {
      setOpen(false);
      finish();
    },
    keepGoing: () => setOpen(false),
  };
}
