'use client';

import { useState, type FormEvent } from 'react';
import { useLanguage } from '@/components/i18n/LanguageProvider';
import { useTurnstileWidget } from '@/lib/cloudflare/useTurnstileWidget';

interface ContactFormProps {
  title?: string;
  pill?: string;
}

export function ContactForm({ title, pill }: ContactFormProps) {
  const { locale, dict } = useLanguage();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [honey, setHoney] = useState('');
  const [status, setStatus] = useState<{ text: string; state: '' | 'loading' | 'success' | 'error' }>({
    text: '',
    state: '',
  });
  const [submitting, setSubmitting] = useState(false);

  const siteKey = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY || '';
  const {
    containerRef: holderRef,
    tokenRef,
    activate: activateTurnstile,
    resetWidget,
  } = useTurnstileWidget({
    siteKey,
    size: 'flexible',
    theme: 'auto',
    lazy: true,
  });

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
        resetWidget();
        return;
      }

      setName('');
      setEmail('');
      setMessage('');
      setStatus({ text: dict.validation.successMessage, state: 'success' });
      resetWidget();
    } catch {
      setStatus({ text: dict.validation.networkError, state: 'error' });
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    activateTurnstile();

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
    <div className="contact-block fade-up delay-1" id="studio">
      <h2 className="contact-title">
        {firstLine}{' '}
        <br />
        {secondLine}{' '}
        <span className="pill">{resolvedPill}</span>
      </h2>

      <form
        className="contact-form"
        onSubmit={handleSubmit}
        onFocusCapture={activateTurnstile}
        noValidate
      >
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

        {siteKey ? (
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
