export const STEP_TRANSITION_MS = 3000;

export function remainingTransitionMs(
  startedAt: number | null,
  now: number,
  minMs: number = STEP_TRANSITION_MS,
): number {
  if (startedAt === null) return 0;
  const elapsed = now - startedAt;
  if (elapsed < 0) return minMs;
  return Math.max(0, minMs - elapsed);
}
