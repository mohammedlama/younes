'use client';

import { useEffect, useRef, useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Eye, EyeOff, ArrowLeft, Lock, ShieldCheck } from 'lucide-react';
import '../admin.css';

export default function AdminLoginPage() {
  const router = useRouter();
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

    const init = () => {
      if (window.turnstile && turnstileRef.current && !widgetIdRef.current) {
        widgetIdRef.current = window.turnstile.render(turnstileRef.current, {
          sitekey: siteKey,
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
      const script = document.createElement('script');
      script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
      script.async = true;
      script.defer = true;
      script.onload = init;
      document.head.appendChild(script);
    }
  }, [siteKey]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');

    if (siteKey && !tokenRef.current) {
      setError('Please complete the security verification check.');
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
        setError(data.error || 'Login failed.');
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
      setError('Network error while signing in.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-stage">
      <div className="login-backdrop-grid" aria-hidden="true" />
      <div className="login-ambient-glow" aria-hidden="true" />

      <div className="login-shell">
        <div className="login-editorial-panel">
          <div className="login-kicker">
            <span className="login-live-dot" />
            <span>YOUNES.STUDIO // CONTROL ROOM</span>
          </div>

          <h1 className="login-headline">
            DIRECTOR&apos;S
            <br />
            CONSOLE
          </h1>

          <p className="login-subcopy">
            Manage vertical reels in Cloudflare R2, update bilingual portfolio copy, and curate
            featured productions without touching source code.
          </p>

          <div className="login-meta-strip">
            <div className="login-meta-item">
              <ShieldCheck size={16} />
              <span>Signed HTTP-Only Session</span>
            </div>
            <div className="login-meta-item">
              <Lock size={16} />
              <span>R2 + Supabase Protected</span>
            </div>
          </div>
        </div>

        <div className="login-card">
          <div className="login-card-header">
            <div className="admin-brand-badge">Y</div>
            <div>
              <div className="login-card-title">Administrator Sign In</div>
              <div className="login-card-subtitle">Enter your studio credentials to continue</div>
            </div>
          </div>

          {error ? <div className="admin-toast error">{error}</div> : null}

          <form onSubmit={handleSubmit} className="login-form">
            <div className="admin-field">
              <label htmlFor="admin-email">Email Address</label>
              <input
                id="admin-email"
                type="email"
                className="admin-input login-input"
                placeholder="admin@admin.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                autoComplete="email"
              />
            </div>

            <div className="admin-field">
              <label htmlFor="admin-password">Password</label>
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
                />
                <button
                  type="button"
                  className="password-toggle-btn"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  title={showPassword ? 'Hide password' : 'Show password'}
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
              {loading ? 'Authenticating...' : 'Enter Studio Dashboard'}
            </button>
          </form>

          <div className="login-footer-link">
            <Link href="/">
              <ArrowLeft size={14} />
              <span>Back to public portfolio</span>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
