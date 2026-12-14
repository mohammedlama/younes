'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useState } from 'react';
import {
  BarChart3,
  ExternalLink,
  Film,
  FolderKanban,
  LayoutDashboard,
  LogOut,
  Menu,
  Settings,
  Share2,
  Sparkles,
  Star,
  UserCircle,
  X,
} from 'lucide-react';
import { useLanguage } from '@/components/i18n/LanguageProvider';

export function AdminShell({
  adminName,
  adminEmail,
  children,
}: {
  adminName: string;
  adminEmail: string;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { locale, dict, setLocale } = useLanguage();

  const navItems = [
    { href: '/admin', label: dict.admin.nav.overview, icon: LayoutDashboard },
    { href: '/admin/videos', label: dict.admin.nav.videos, icon: Film },
    { href: '/admin/categories', label: dict.admin.nav.categories, icon: FolderKanban },
    { href: '/admin/featured-projects', label: dict.admin.nav.featured, icon: Star },
    { href: '/admin/hero', label: dict.admin.nav.hero, icon: Sparkles },
    { href: '/admin/statistics', label: dict.admin.nav.statistics, icon: BarChart3 },
    { href: '/admin/social-links', label: dict.admin.nav.social, icon: Share2 },
    { href: '/admin/profile', label: dict.admin.nav.profile, icon: UserCircle },
    { href: '/admin/settings', label: dict.admin.nav.settings, icon: Settings },
  ];

  const handleLogout = async () => {
    await fetch('/api/auth/logout', { method: 'POST' });
    router.push('/admin/login');
    router.refresh();
  };

  return (
    <div className="admin-root">
      {sidebarOpen ? (
        <div
          className="admin-sidebar-backdrop"
          aria-hidden="true"
          onClick={() => setSidebarOpen(false)}
        />
      ) : null}

      <aside className={`admin-sidebar ${sidebarOpen ? 'open' : ''}`}>
        <div>
          <div className="admin-brand" style={{ justifyContent: 'space-between' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <div className="admin-brand-badge">{locale === 'ar' ? 'ي' : 'Y'}</div>
              <div>
                <div style={{ fontWeight: 800, fontSize: '0.95rem', letterSpacing: '0.02em' }}>
                  {dict.common.brand}
                </div>
                <div style={{ fontSize: '0.7rem', color: '#9ca3af', letterSpacing: '0.08em' }}>
                  {dict.admin.brandRole}
                </div>
              </div>
            </div>
            <button
              type="button"
              className="admin-mobile-close"
              onClick={() => setSidebarOpen(false)}
              aria-label={dict.accessibility.closeMenu}
            >
              <X size={18} />
            </button>
          </div>

          <nav className="admin-nav" aria-label={dict.accessibility.adminNav}>
            {navItems.map((item) => {
              const Icon = item.icon;
              const active =
                item.href === '/admin'
                  ? pathname === '/admin'
                  : pathname.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`admin-nav-link ${active ? 'active' : ''}`}
                  onClick={() => setSidebarOpen(false)}
                >
                  <Icon size={16} strokeWidth={active ? 2.2 : 1.8} />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="admin-sidebar-footer">
          <div style={{ fontSize: '0.82rem', fontWeight: 700, color: '#f9fafb' }}>{adminName}</div>
          <div style={{ fontSize: '0.72rem', color: '#9ca3af', marginBottom: '12px' }}>
            {adminEmail}
          </div>
          <div style={{ display: 'flex', gap: '8px' }}>
            <Link href="/" className="admin-btn admin-btn-secondary" style={{ flex: 1 }}>
              <ExternalLink size={14} />
              <span>{dict.admin.viewSite}</span>
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              className="admin-btn admin-btn-danger"
              title={dict.admin.logout}
            >
              <LogOut size={14} />
              <span>{dict.admin.logout}</span>
            </button>
          </div>
        </div>
      </aside>

      <div className="admin-main">
        <header className="admin-topbar">
          <button
            type="button"
            className="admin-btn admin-btn-secondary admin-menu-btn"
            onClick={() => setSidebarOpen((o) => !o)}
          >
            <Menu size={16} />
            <span>{dict.admin.menu}</span>
          </button>

          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '12px',
              marginInlineStart: 'auto',
            }}
          >
            <span className="admin-live-notice" style={{ fontSize: '0.8rem', color: '#9ca3af' }}>
              {dict.admin.liveNotice}
            </span>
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
        </header>
        <main className="admin-content">{children}</main>
      </div>
    </div>
  );
}
