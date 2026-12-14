'use client';

import { useEffect, useRef, useState, type FormEvent } from 'react';
import { useLanguage } from '@/components/i18n/LanguageProvider';

interface ContactFormProps {
  title?: string;
  pill?: string;
}

declare global {
  interface Window {
    turnstile?: {
      render: (
        container: HTMLElement,
        options: {
          sitekey: string;
          size?: 'normal' | 'compact' | 'flexible';
          theme?: 'light' | 'dark' | 'auto';
          execution?: 'render' | 'execute';
          retry?: 'auto' | 'never';
          callback?: (token: string) => void;
          'error-callback'?: () => boolean | void;
          'expired-callback'?: () => void;
          'timeout-callback'?: () => void;
        }
      ) => string;
      execute: (widgetId: string) => void;
      reset: (widgetId: string) => void;
      remove: (widgetId: string) => void;
    };
  }
}

export function ContactForm({ title, pill }: ContactFormProps) {
  const { locale, dict } = useLanguage();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [honey, setHoney] = useState('');
  const [shouldMountTurnstile, setShouldMountTurnstile] = useState(false);
  const [status, setStatus] = useState<{ text: string; state: '' | 'loading' | 'success' | 'error' }>({
    text: '',
    state: '',
  });
  const [submitting, setSubmitting] = useState(false);

  const blockRef = useRef<HTMLDivElement | null>(null);
  const holderRef = useRef<HTMLDivElement | null>(null);
  const widgetIdRef = useRef<string | null>(null);
  const tokenRef = useRef<string>('');
  const siteKey = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY || '';

  // Only mount Turnstile once the Contact section scrolls near/into viewport or is focused,
  // avoiding offscreen/hidden iframe handshakes that cause postMessage & 300010/300030 hangs.
  useEffect(() => {
    if (!siteKey || shouldMountTurnstile) return;
    const node = blockRef.current;
    if (!node || !window.IntersectionObserver) {
      setShouldMountTurnstile(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setShouldMountTurnstile(true);
          observer.disconnect();
        }
      },
      { rootMargin: '250px 0px', threshold: 0.01 }
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, [siteKey, shouldMountTurnstile]);

  useEffect(() => {
    if (!siteKey || !shouldMountTurnstile || !holderRef.current) return;
    let cancelled = false;
    const container = holderRef.current;

    const initWidget = () => {
      if (cancelled || !window.turnstile || !container || widgetIdRef.current) return;
      if (container.childElementCount > 0) {
        container.innerHTML = '';
      }
      widgetIdRef.current = window.turnstile.render(container, {
        sitekey: siteKey,
        size: 'flexible',
        theme: 'auto',
        retry: 'never',
        callback: (token: string) => {
          tokenRef.current = token;
        },
        'error-callback': () => {
          tokenRef.current = '';
          return true;
        },
        'expired-callback': () => {
          tokenRef.current = '';
        },
        'timeout-callback': () => {
          tokenRef.current = '';
        },
      });
    };

    if (window.turnstile) {
      initWidget();
    } else {
      const existing = document.querySelector<HTMLScriptElement>('script[data-turnstile-script="true"]');
      if (!existing) {
        const script = document.createElement('script');
        script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
        script.async = true;
        script.defer = true;
        script.dataset.turnstileScript = 'true';
        script.addEventListener('load', initWidget);
        document.head.appendChild(script);
      } else {
        existing.addEventListener('load', initWidget);
      }
    }

    return () => {
      cancelled = true;
      const existing = document.querySelector<HTMLScriptElement>('script[data-turnstile-script="true"]');
      existing?.removeEventListener('load', initWidget);
      if (window.turnstile && widgetIdRef.current) {
        try {
          window.turnstile.remove(widgetIdRef.current);
        } catch {
          // Ignore already-removed widget cleanup errors
        }
        widgetIdRef.current = null;
      }
    };
  }, [siteKey, shouldMountTurnstile]);

  const sendPayload = async (turnstileToken: string) => {
    setSubmitting(true);
    setStatus({ text: dict.validation.sendingMessage, state: 'loading' });

    try {
      const response = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name,
          email,
          message,
          _honey: honey,
          turnstileToken,
        }),
      });

      const data = await response.json().catch(() => ({}));
      if (!response.ok || !data.ok) {
        setStatus({
          text: data.error || dict.validation.errorGeneric,
          state: 'error',
        });
        if (window.turnstile && widgetIdRef.current) {
          try {
            window.turnstile.reset(widgetIdRef.current);
          } catch {
            // Ignore reset failure
          }
          tokenRef.current = '';
        }
        return;
      }

      setName('');
      setEmail('');
      setMessage('');
      tokenRef.current = '';
      setStatus({ text: dict.validation.successMessage, state: 'success' });
      if (window.turnstile && widgetIdRef.current) {
        try {
          window.turnstile.reset(widgetIdRef.current);
        } catch {
          // Ignore reset failure
        }
      }
    } catch {
      setStatus({ text: dict.validation.networkError, state: 'error' });
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    if (!shouldMountTurnstile) setShouldMountTurnstile(true);

    if (!name.trim()) {
      setStatus({ text: dict.validation.nameRequired, state: 'error' });
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setStatus({ text: dict.validation.emailInvalid, state: 'error' });
      return;
    }
    if (!message.trim()) {
      setStatus({ text: dict.validation.messageRequired, state: 'error' });
      return;
    }

    if (siteKey && !tokenRef.current) {
      setStatus({ text: dict.validation.turnstileRequired, state: 'error' });
      return;
    }

    await sendPayload(tokenRef.current);
  };

  const resolvedTitle = (title || `${dict.contact.titleLine1} ${dict.contact.titleLine2}`)
    .replace(/\s+/g, ' ')
    .trim();
  const resolvedPill = (pill || dict.contact.pill).trim();
  const titleParts = resolvedTitle.split(' ');
  const firstLine = titleParts.slice(0, locale === 'ar' ? 1 : 2).join(' ');
  const secondLine = titleParts.slice(locale === 'ar' ? 1 : 2).join(' ') || dict.contact.titleLine2;
  const arrow = locale === 'ar' ? '←' : '→';

  return (
    <div
      ref={blockRef}
      className="contact-block fade-up delay-1"
      id="studio"
      onFocusCapture={() => {
        if (!shouldMountTurnstile) setShouldMountTurnstile(true);
      }}
    >
      <h2 className="contact-title">
        {firstLine}{' '}
        <br />
        {secondLine}{' '}
        <span className="pill">{resolvedPill}</span>
      </h2>

      <form className="contact-form" onSubmit={handleSubmit} noValidate>
        <input
          type="text"
          name="_honey"
          tabIndex={-1}
          autoComplete="off"
          aria-hidden="true"
          className="form-honeypot"
          value={honey}
          onChange={(e) => setHoney(e.target.value)}
        />

        <div className="form-group">
          <input
            type="text"
            name="name"
            aria-label={dict.contact.namePlaceholder}
            placeholder={dict.contact.namePlaceholder}
            autoComplete="name"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
        </div>
        <div className="form-group">
          <input
            type="email"
            name="email"
            aria-label={dict.contact.emailPlaceholder}
            placeholder={dict.contact.emailPlaceholder}
            autoComplete="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </div>
        <div className="form-group">
          <textarea
            name="message"
            aria-label={dict.contact.messagePlaceholder}
            placeholder={dict.contact.messagePlaceholder}
            rows={5}
            required
            value={message}
            onChange={(e) => setMessage(e.target.value)}
          />
        </div>

        {siteKey && shouldMountTurnstile ? (
          <div ref={holderRef} style={{ margin: '4px 0 8px', minHeight: '65px' }} />
        ) : null}

        <button type="submit" className="btn btn-dark submit-btn" disabled={submitting}>
          {submitting ? dict.contact.sending : dict.contact.submit} {arrow}
        </button>
        <p className="form-status" aria-live="polite" data-state={status.state || undefined}>
          {status.text}
        </p>
      </form>
    </div>
  );
}
