import type { ReactNode } from 'react';

type Kind = 'loading' | 'error';

/** Shared muted/error lines for funnel screens (loading + failure). */
export function FunnelStatus({ kind, children }: { kind: Kind; children: ReactNode }) {
  return <p className={kind === 'error' ? 'error' : 'muted'}>{children}</p>;
}
