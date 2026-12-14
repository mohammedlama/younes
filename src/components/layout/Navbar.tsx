'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { Menu, X } from 'lucide-react';
import { useLanguage } from '@/components/i18n/LanguageProvider';

interface NavbarProps {
  ownerName?: string;
}

export function Navbar({ ownerName }: NavbarProps) {
  const pathname = usePathname();
  const [isDark, setIsDark] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const { locale, dict, setLocale } = useLanguage();

  useEffect(() => {
    const saved = localStorage.getItem('theme');
    if (saved === 'dark') {
      document.documentElement.setAttribute('data-theme', 'dark');
      setIsDark(true);
    } else {
      document.documentElement.removeAttribute('data-theme');
      setIsDark(false);
    }
  }, []);

  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!mobileOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mobileOpen]);

  const toggleTheme = () => {
    if (isDark) {
      document.documentElement.removeAttribute('data-theme');
      localStorage.setItem('theme', 'light');
      setIsDark(false);
    } else {
      document.documentElement.setAttribute('data-theme', 'dark');
      localStorage.setItem('theme', 'dark');
      setIsDark(true);
    }
  };

  const isHome = pathname === '/';
  const isAbout = pathname === '/about';
  const isProcess = pathname === '/process';
  const isWork = pathname === '/work';

  const displayBrand = ownerName || dict.common.brand;
  const brandInitial = locale === 'ar' ? 'ي' : displayBrand.trim().charAt(0).toUpperCase() || 'Y';

  const navItems = [
    { href: isHome ? '#home' : '/', title: dict.navigation.home, sub: dict.navigation.homeSub, active: isHome },
    { href: isHome ? '#about' : '/about', title: dict.navigation.about, sub: dict.navigation.aboutSub, active: isAbout },
    { href: isHome ? '#process' : '/process', title: dict.navigation.process, sub: dict.navigation.processSub, active: isProcess },
    { href: '/work', title: dict.navigation.work, sub: dict.navigation.workSub, active: isWork },
  ];

  return (
    <>
      <header className="navbar">
        <div className="nav-container">
          <div className="logo-wrapper">
            <Link
              href="/"
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '12px',
                color: 'inherit',
                textDecoration: 'none',
              }}
            >
              <div className="logo-icon">{brandInitial}</div>
              <div className="logo-text">{displayBrand}</div>
            </Link>
          </div>

          <nav className="nav-links" aria-label={dict.accessibility.primaryNav}>
            {navItems.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className={`nav-item ${item.active ? 'active' : ''}`}
              >
                <span className="nav-title">{item.title}</span>{' '}
                <span className="nav-subtitle">{item.sub}</span>
              </Link>
            ))}
          </nav>

          <div className="nav-actions">
            <div className="lang-switcher" role="group" aria-label={dict.common.switchLanguage}>
              <button
                type="button"
                className={`lang-btn ${locale === 'en' ? 'active' : ''}`}
                onClick={() => setLocale('en')}
                aria-pressed={locale === 'en'}
              >
                EN
              </button>
              <span className="lang-divider" aria-hidden="true">
                |
              </span>
              <button
                type="button"
                className={`lang-btn ${locale === 'ar' ? 'active' : ''}`}
                onClick={() => setLocale('ar')}
                aria-pressed={locale === 'ar'}
              >
                AR
              </button>
            </div>

            <button
              type="button"
              className="theme-toggle"
              id="theme-toggle"
              aria-label={dict.common.toggleTheme}
              onClick={toggleTheme}
            >
              {isDark ? (
                <svg
                  className="sun-icon"
                  viewBox="0 0 24 24"
                  width="20"
                  height="20"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                >
                  <circle cx="12" cy="12" r="5" />
                  <line x1="12" y1="1" x2="12" y2="3" />
                  <line x1="12" y1="21" x2="12" y2="23" />
                  <line x1="4.22" y1="4.22" x2="5.64" y2="5.64" />
                  <line x1="18.36" y1="18.36" x2="19.78" y2="19.78" />
                  <line x1="1" y1="12" x2="3" y2="12" />
                  <line x1="21" y1="12" x2="23" y2="12" />
                  <line x1="4.22" y1="19.78" x2="5.64" y2="18.36" />
                  <line x1="18.36" y1="5.64" x2="19.78" y2="4.22" />
                </svg>
              ) : (
                <svg
                  className="moon-icon"
                  viewBox="0 0 24 24"
                  width="20"
                  height="20"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                >
                  <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
                </svg>
              )}
            </button>

            <button
              type="button"
              className="mobile-menu-toggle"
              aria-expanded={mobileOpen}
              aria-controls="mobile-nav-drawer"
              aria-label={mobileOpen ? dict.accessibility.closeMenu : dict.accessibility.openMenu}
              onClick={() => setMobileOpen((prev) => !prev)}
            >
              {mobileOpen ? <X size={18} /> : <Menu size={18} />}
            </button>
          </div>
        </div>
      </header>

      {mobileOpen ? (
        <>
          <div
            className="mobile-nav-backdrop"
            aria-hidden="true"
            onClick={() => setMobileOpen(false)}
          />
          <nav
            id="mobile-nav-drawer"
            className="mobile-nav-panel"
            aria-label={dict.accessibility.mobileNav}
          >
            {navItems.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className={`mobile-nav-link ${item.active ? 'active' : ''}`}
                onClick={() => setMobileOpen(false)}
              >
                <span>{item.title}</span>
                <small>{item.sub}</small>
              </Link>
            ))}
          </nav>
        </>
      ) : null}
    </>
  );
}
