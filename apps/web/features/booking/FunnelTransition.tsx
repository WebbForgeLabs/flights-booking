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
  const [hydrated, setHydrated] = useState(false);
  const [visible, setVisible] = useState(false);
  const busyRef = useRef(false);
  const startedAtRef = useRef<number | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const prevPathRef = useRef(pathname);
  const overlayRef = useRef<HTMLDivElement | null>(null);
  const prevFocusRef = useRef<HTMLElement | null>(null);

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

  useEffect(() => setHydrated(true), []);

  useEffect(() => clearTimer, [clearTimer]);

  useEffect(() => {
    if (visible) {
      const active = document.activeElement;
      prevFocusRef.current = active instanceof HTMLElement ? active : null;
      overlayRef.current?.focus();
      return;
    }
    const prev = prevFocusRef.current;
    prevFocusRef.current = null;
    if (prev && prev.isConnected) {
      prev.focus();
    } else {
      const main = document.querySelector('main');
      if (main instanceof HTMLElement) {
        if (!main.hasAttribute('tabindex')) main.setAttribute('tabindex', '-1');
        main.focus();
      }
    }
  }, [visible]);

  return (
    <FunnelTransitionContext.Provider value={{ beginStep, beginPending, endStep }}>
      <div inert={visible} data-funnel-ready={hydrated ? 'true' : undefined}>
        {children}
      </div>
      {visible ? (
        <div
          ref={overlayRef}
          tabIndex={-1}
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
