import { describe, expect, it } from 'vitest';
import {
  builtInsAlreadyAdded,
  libraryRenames,
  pendingLibraryRenames,
} from './library-renames';

describe('libraryRenames', () => {
  it('folds the Suspended lifts into the TRX set, then names the fly machine', () => {
    expect(libraryRenames).toEqual([
      [
        { from: 'Suspended Row', to: 'TRX Row' },
        { from: 'Suspended Push-Up', to: 'TRX Push-Up' },
        { from: 'Suspended Split Squat', to: 'TRX Suspended Lunge' },
        { from: 'Suspended Reverse Crunch', to: 'TRX Knee Tuck' },
        { from: 'Suspended Fallout', to: 'TRX Fallout' },
      ],
      [{ from: 'Butterfly', to: 'Chest Fly (Machine)' }],
    ]);
  });
});

describe('pendingLibraryRenames', () => {
  it('keeps only renames whose old name is still somewhere', () => {
    expect(
      pendingLibraryRenames(['TRX Row', 'suspended fallout', 'Squat']),
    ).toEqual([{ from: 'Suspended Fallout', to: 'TRX Fallout' }]);
  });

  it('is empty once every old name is gone', () => {
    expect(pendingLibraryRenames(['TRX Row', 'TRX Fallout'])).toEqual([]);
  });
});

describe('pendingLibraryRenames after earlier rounds', () => {
  it('skips rounds already done', () => {
    expect(pendingLibraryRenames(['Suspended Row', 'Butterfly'], 1)).toEqual([
      { from: 'Butterfly', to: 'Chest Fly (Machine)' },
    ]);
  });
});

describe('builtInsAlreadyAdded', () => {
  it('counts a renamed built-in as added when its old name was', () => {
    expect(builtInsAlreadyAdded(['Butterfly', 'Squat'])).toEqual(
      new Set(['Butterfly', 'Squat', 'Chest Fly (Machine)']),
    );
  });

  it('leaves the new name out when the old one was never added', () => {
    expect(builtInsAlreadyAdded(['Squat']).has('Chest Fly (Machine)')).toBe(
      false,
    );
  });
});
