'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { flushSync, useFormStatus } from 'react-dom';
import { usePathname } from 'next/navigation';
import { remainingTransitionMs } from './transition-timing';

export { STEP_TRANSITION_MS } from './transition-timing';

type FunnelTransitionContextValue = {
  beginStep: () => void;
  beginPending: () => void;
  endStep: () => void;
};

const FunnelTransitionContext = createContext<FunnelTransitionContextValue | null>(null);

export function FunnelTransitionProvider({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const [visible, setVisible] = useState(false);
  const busyRef = useRef(false);
  const startedAtRef = useRef<number | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const prevPathRef = useRef(pathname);

  const clearTimer = useCallback(() => {
    if (timerRef.current !== null) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const scheduleHideIfIdle = useCallback(() => {
    if (busyRef.current) return;
    const remaining = remainingTransitionMs(startedAtRef.current, Date.now());
    clearTimer();
    if (remaining <= 0) {
      startedAtRef.current = null;
      setVisible(false);
      return;
    }
    timerRef.current = setTimeout(() => {
      timerRef.current = null;
      if (!busyRef.current) {
        startedAtRef.current = null;
        setVisible(false);
      }
    }, remaining);
  }, [clearTimer]);

  const beginStep = useCallback(() => {
    clearTimer();
    busyRef.current = true;
    startedAtRef.current = Date.now();
    // why: flushSync paints the overlay before Next link navigation starts.
    flushSync(() => {
      setVisible(true);
    });
  }, [clearTimer]);

  const beginPending = useCallback(() => {
    clearTimer();
    busyRef.current = true;
    startedAtRef.current = Date.now();
    setVisible(true);
  }, [clearTimer]);

  const endStep = useCallback(() => {
    busyRef.current = false;
    scheduleHideIfIdle();
  }, [scheduleHideIfIdle]);

  useEffect(() => {
    if (prevPathRef.current !== pathname) {
      prevPathRef.current = pathname;
      if (busyRef.current) {
        busyRef.current = false;
        scheduleHideIfIdle();
      }
    }
  }, [pathname, scheduleHideIfIdle]);

  useEffect(() => clearTimer, [clearTimer]);

  return (
    <FunnelTransitionContext.Provider value={{ beginStep, beginPending, endStep }}>
      {children}
      {visible ? (
        <div
          className="step-overlay"
          role="status"
          aria-live="polite"
          aria-label="Loading next step"
        >
          <div className="step-spinner" aria-hidden="true" />
          <p className="step-overlay-label">Loading next step</p>
        </div>
      ) : null}
    </FunnelTransitionContext.Provider>
  );
}

export function useFunnelTransition(): FunnelTransitionContextValue {
  const ctx = useContext(FunnelTransitionContext);
  if (!ctx) {
    throw new Error('useFunnelTransition must be used within FunnelTransitionProvider');
  }
  return ctx;
}

/**
 * why: reports server-action pending state from inside a form without delaying
 * on the Cloudflare Worker.
 */
export function StepPending() {
  const { pending } = useFormStatus();
  const { beginPending, endStep } = useFunnelTransition();
  const wasPendingRef = useRef(false);

  useEffect(() => {
    if (pending && !wasPendingRef.current) {
      wasPendingRef.current = true;
      beginPending();
    } else if (!pending && wasPendingRef.current) {
      wasPendingRef.current = false;
      endStep();
    }
  }, [pending, beginPending, endStep]);

  useEffect(() => {
    return () => {
      if (wasPendingRef.current) {
        wasPendingRef.current = false;
        endStep();
      }
    };
  }, [endStep]);

  return null;
}
