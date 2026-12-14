'use client';

import { useEffect, useRef, useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Eye, EyeOff, ArrowLeft, ArrowRight, Lock, ShieldCheck } from 'lucide-react';
import { useLanguage } from '@/components/i18n/LanguageProvider';
import '../admin.css';

export default function AdminLoginPage() {
  const router = useRouter();
  const { locale, dict, setLocale } = useLanguage();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const turnstileRef = useRef<HTMLDivElement | null>(null);
  const widgetIdRef = useRef<string | null>(null);
  const tokenRef = useRef<string>('');
  const siteKey = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY || '';

  useEffect(() => {
    if (!siteKey || !turnstileRef.current) return;
    let cancelled = false;

    const init = () => {
      if (!cancelled && window.turnstile && turnstileRef.current && !widgetIdRef.current) {
        widgetIdRef.current = window.turnstile.render(turnstileRef.current, {
          sitekey: siteKey,
          theme: 'dark',
          callback: (token: string) => {
            tokenRef.current = token;
          },
          'error-callback': () => {
            tokenRef.current = '';
          },
        });
      }
    };

    if (window.turnstile) {
      init();
    } else {
      const existing = document.querySelector<HTMLScriptElement>('script[data-turnstile-script="true"]');
      if (!existing) {
        const script = document.createElement('script');
        script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
        script.async = true;
        script.defer = true;
        script.dataset.turnstileScript = 'true';
        script.addEventListener('load', init);
        document.head.appendChild(script);
      } else {
        existing.addEventListener('load', init);
      }
    }

    return () => {
      cancelled = true;
      if (window.turnstile && widgetIdRef.current) {
        window.turnstile.remove(widgetIdRef.current);
        widgetIdRef.current = null;
      }
    };
  }, [siteKey]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');

    if (siteKey && !tokenRef.current) {
      setError(dict.admin.login.turnstileRequired);
      return;
    }

    setLoading(true);

    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email,
          password,
          turnstileToken: tokenRef.current,
        }),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.ok) {
        setError(data.error || dict.admin.login.loginFailed);
        if (window.turnstile && widgetIdRef.current) {
          window.turnstile.reset(widgetIdRef.current);
          tokenRef.current = '';
        }
        return;
      }

      const params = new URLSearchParams(window.location.search);
      const nextParam = params.get('next') || '';
      const safeTarget =
        nextParam.startsWith('/admin') && !nextParam.startsWith('//')
          ? nextParam
          : '/admin';

      router.push(safeTarget);
      router.refresh();
    } catch {
      setError(dict.admin.login.networkError);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-stage">
      <div className="login-backdrop-grid" aria-hidden="true" />
      <div className="login-ambient-glow" aria-hidden="true" />

      <div className="login-lang-corner">
        <div className="admin-lang-switcher" role="group" aria-label={dict.common.switchLanguage}>
          <button
            type="button"
            className={`admin-lang-btn ${locale === 'en' ? 'active' : ''}`}
            onClick={() => setLocale('en')}
            aria-pressed={locale === 'en'}
          >
            EN
          </button>
          <button
            type="button"
            className={`admin-lang-btn ${locale === 'ar' ? 'active' : ''}`}
            onClick={() => setLocale('ar')}
            aria-pressed={locale === 'ar'}
          >
            AR
          </button>
        </div>
      </div>

      <div className="login-shell">
        <div className="login-editorial-panel">
          <div className="login-kicker">
            <span className="login-live-dot" />
            <span>{dict.admin.login.kicker}</span>
          </div>

          <h1 className="login-headline">
            {dict.admin.login.headline1}
            <br />
            {dict.admin.login.headline2}
          </h1>

          <p className="login-subcopy">{dict.admin.login.subcopy}</p>

          <div className="login-meta-strip">
            <div className="login-meta-item">
              <ShieldCheck size={16} />
              <span>{dict.admin.login.badgeSession}</span>
            </div>
            <div className="login-meta-item">
              <Lock size={16} />
              <span>{dict.admin.login.badgeStorage}</span>
            </div>
          </div>
        </div>

        <div className="login-card">
          <div className="login-card-header">
            <div className="admin-brand-badge">{locale === 'ar' ? 'ي' : 'Y'}</div>
            <div>
              <div className="login-card-title">{dict.admin.login.cardTitle}</div>
              <div className="login-card-subtitle">{dict.admin.login.cardSubtitle}</div>
            </div>
          </div>

          {error ? <div className="admin-toast error">{error}</div> : null}

          <form onSubmit={handleSubmit} className="login-form">
            <div className="admin-field">
              <label htmlFor="admin-email">{dict.admin.login.emailLabel}</label>
              <input
                id="admin-email"
                type="email"
                className="admin-input login-input"
                placeholder="admin@admin.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                autoComplete="email"
                dir="ltr"
              />
            </div>

            <div className="admin-field">
              <label htmlFor="admin-password">{dict.admin.login.passwordLabel}</label>
              <div className="password-input-wrap">
                <input
                  id="admin-password"
                  type={showPassword ? 'text' : 'password'}
                  className="admin-input login-input password-input"
                  placeholder="••••••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  autoComplete="current-password"
                  dir="ltr"
                />
                <button
                  type="button"
                  className="password-toggle-btn"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={
                    showPassword ? dict.admin.login.hidePassword : dict.admin.login.showPassword
                  }
                  title={
                    showPassword ? dict.admin.login.hidePassword : dict.admin.login.showPassword
                  }
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>

            {siteKey ? <div ref={turnstileRef} /> : null}

            <button
              type="submit"
              className="admin-btn admin-btn-primary login-submit-btn"
              disabled={loading}
            >
              {loading ? dict.admin.login.signingIn : dict.admin.login.submit}
            </button>
          </form>

          <div className="login-footer-link">
            <Link href="/">
              {locale === 'ar' ? <ArrowRight size={14} /> : <ArrowLeft size={14} />}
              <span>{dict.admin.login.backToSite}</span>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
