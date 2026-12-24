import { describe, it, expect, vi } from 'vitest';
import { act, renderHook } from '@testing-library/react';
import { useFinishConfirmation } from './useFinishConfirmation';

describe('useFinishConfirmation', () => {
  it('asks before finishing instead of finishing on the first tap', () => {
    const finish = vi.fn();
    const { result } = renderHook(() => useFinishConfirmation(finish));

    act(() => result.current.ask());

    expect(finish).not.toHaveBeenCalled();
    expect(result.current.open).toBe(true);
  });

  it('finishes once confirmed', () => {
    const finish = vi.fn();
    const { result } = renderHook(() => useFinishConfirmation(finish));

    act(() => result.current.ask());
    act(() => result.current.confirm());

    expect(finish).toHaveBeenCalledTimes(1);
    expect(result.current.open).toBe(false);
  });

  it('keeps the workout going when dismissed', () => {
    const finish = vi.fn();
    const { result } = renderHook(() => useFinishConfirmation(finish));

    act(() => result.current.ask());
    act(() => result.current.keepGoing());

    expect(finish).not.toHaveBeenCalled();
    expect(result.current.open).toBe(false);
  });
});
