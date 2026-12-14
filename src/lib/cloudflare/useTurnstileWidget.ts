'use client';

import { useEffect, useRef, useState } from 'react';

declare global {
  interface Window {
    turnstile?: {
      render: (
        container: HTMLElement,
        options: {
          sitekey: string;
          size?: 'normal' | 'compact' | 'flexible';
          theme?: 'light' | 'dark' | 'auto';
          callback?: (token: string) => void;
          'error-callback'?: () => void;
          'expired-callback'?: () => void;
        }
      ) => string;
      execute: (widgetId: string) => void;
      reset: (widgetId: string) => void;
      remove: (widgetId: string) => void;
    };
  }
}

let turnstileScriptPromise: Promise<void> | null = null;

function loadTurnstileScript(): Promise<void> {
  if (typeof window === 'undefined') return Promise.resolve();
  if (window.turnstile) return Promise.resolve();
  if (turnstileScriptPromise) return turnstileScriptPromise;

  turnstileScriptPromise = new Promise<void>((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>('script[data-turnstile-script="true"]');
    if (existing) {
      if (window.turnstile) {
        resolve();
        return;
      }
      existing.addEventListener('load', () => resolve(), { once: true });
      existing.addEventListener('error', () => reject(new Error('Turnstile script failed')), {
        once: true,
      });
      return;
    }

    const script = document.createElement('script');
    script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
    script.async = true;
    script.defer = true;
    script.dataset.turnstileScript = 'true';
    script.addEventListener('load', () => resolve(), { once: true });
    script.addEventListener('error', () => reject(new Error('Turnstile script failed')), {
      once: true,
    });
    document.head.appendChild(script);
  }).catch(() => {
    turnstileScriptPromise = null;
  });

  return turnstileScriptPromise;
}

interface UseTurnstileOptions {
  siteKey: string;
  size?: 'normal' | 'compact' | 'flexible';
  theme?: 'light' | 'dark' | 'auto';
  lazy?: boolean;
}

/**
 * Manages a single clean Cloudflare Turnstile instance with optional viewport lazy-mounting
 * and bounded error retry so background tabs / offscreen forms cannot loop postMessage errors.
 */
export function useTurnstileWidget({
  siteKey,
  size = 'flexible',
  theme = 'auto',
  lazy = false,
}: UseTurnstileOptions) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const widgetIdRef = useRef<string | null>(null);
  const tokenRef = useRef<string>('');
  const retriesRef = useRef(0);
  const [shouldMount, setShouldMount] = useState(!lazy);
  const [widgetError, setWidgetError] = useState(false);

  const activate = () => {
    if (!shouldMount) setShouldMount(true);
  };

  useEffect(() => {
    if (!siteKey || !lazy || shouldMount) return;
    const node = containerRef.current;
    if (!node || typeof IntersectionObserver === 'undefined') {
      setShouldMount(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setShouldMount(true);
          observer.disconnect();
        }
      },
      { rootMargin: '350px 0px' }
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, [siteKey, lazy, shouldMount]);

  useEffect(() => {
    if (!siteKey || !shouldMount) return;
    const container = containerRef.current;
    if (!container) return;

    let cancelled = false;

    void loadTurnstileScript().then(() => {
      if (cancelled || !window.turnstile || !containerRef.current || widgetIdRef.current) return;
      try {
        widgetIdRef.current = window.turnstile.render(containerRef.current, {
          sitekey: siteKey,
          size,
          theme,
          callback: (token: string) => {
            retriesRef.current = 0;
            setWidgetError(false);
            tokenRef.current = token;
          },
          'expired-callback': () => {
            tokenRef.current = '';
          },
          'error-callback': () => {
            tokenRef.current = '';
            // Cap auto-retries to 1 to prevent Turnstile postMessage/hang console floods
            if (retriesRef.current < 1 && window.turnstile && widgetIdRef.current) {
              retriesRef.current += 1;
              try {
                window.turnstile.reset(widgetIdRef.current);
              } catch {
                setWidgetError(true);
              }
            } else {
              setWidgetError(true);
            }
          },
        });
      } catch {
        setWidgetError(true);
      }
    });

    return () => {
      cancelled = true;
      if (window.turnstile && widgetIdRef.current) {
        try {
          window.turnstile.remove(widgetIdRef.current);
        } catch {
          // Ignore cleanup errors if DOM node already detached
        }
        widgetIdRef.current = null;
      }
      if (container) {
        container.innerHTML = '';
      }
    };
  }, [siteKey, size, theme, shouldMount]);

  const resetWidget = () => {
    tokenRef.current = '';
    retriesRef.current = 0;
    setWidgetError(false);
    if (window.turnstile && widgetIdRef.current) {
      try {
        window.turnstile.reset(widgetIdRef.current);
      } catch {
        // Ignore reset failure
      }
    }
  };

  return {
    containerRef,
    tokenRef,
    widgetError,
    activate,
    resetWidget,
  };
}
