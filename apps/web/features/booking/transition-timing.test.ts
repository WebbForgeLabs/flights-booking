import { describe, expect, it } from 'vitest';
import { STEP_TRANSITION_MS, remainingTransitionMs } from './transition-timing';

describe('remainingTransitionMs (UI-06)', () => {
  it('holds for the full minimum duration at t=0', () => {
    expect(remainingTransitionMs(1000, 1000)).toBe(STEP_TRANSITION_MS);
  });

  it('returns the remaining milliseconds while under 3 seconds', () => {
    expect(remainingTransitionMs(1000, 2250)).toBe(1750);
  });

  it('returns 0 once 3 seconds have elapsed', () => {
    expect(remainingTransitionMs(1000, 4000)).toBe(0);
    expect(remainingTransitionMs(1000, 5500)).toBe(0);
  });

  it('returns 0 when no transition has started', () => {
    expect(remainingTransitionMs(null, 5000)).toBe(0);
  });
});
