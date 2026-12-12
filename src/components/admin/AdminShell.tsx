'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useState } from 'react';

const NAV_ITEMS = [
  { href: '/admin', label: 'Overview' },
  { href: '/admin/profile', label: 'Profile' },
  { href: '/admin/hero', label: 'Hero & Narrative' },
  { href: '/admin/statistics', label: 'Statistics' },
  { href: '/admin/videos', label: 'Videos' },
  { href: '/admin/categories', label: 'Categories' },
  { href: '/admin/featured-projects', label: 'Featured Projects' },
  { href: '/admin/skills', label: 'Skills' },
  { href: '/admin/documents', label: 'Documents & CV' },
  { href: '/admin/social-links', label: 'Social Links' },
  { href: '/admin/testimonials', label: 'Testimonials' },
  { href: '/admin/settings', label: 'Settings' },
];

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

  const handleLogout = async () => {
    await fetch('/api/auth/logout', { method: 'POST' });
    router.push('/admin/login');
    router.refresh();
  };

  return (
    <div className="admin-root">
      <aside className={`admin-sidebar ${sidebarOpen ? 'open' : ''}`}>
        <div>
          <div className="admin-brand">
            <div className="admin-brand-badge">Y</div>
            <div>
              <div style={{ fontWeight: 800, fontSize: '0.95rem' }}>YOUNES. CMS</div>
              <div style={{ fontSize: '0.72rem', color: '#9ca3af' }}>Admin Studio</div>
            </div>
          </div>

          <nav className="admin-nav">
            {NAV_ITEMS.map((item) => {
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
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </div>

        <div style={{ borderTop: '1px solid rgba(255,255,255,0.08)', paddingTop: '16px' }}>
          <div style={{ fontSize: '0.8rem', fontWeight: 600 }}>{adminName}</div>
          <div style={{ fontSize: '0.72rem', color: '#9ca3af', marginBottom: '12px' }}>
            {adminEmail}
          </div>
          <div style={{ display: 'flex', gap: '8px' }}>
            <Link href="/" className="admin-btn admin-btn-secondary" style={{ flex: 1 }}>
              View Site
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              className="admin-btn admin-btn-danger"
            >
              Logout
            </button>
          </div>
        </div>
      </aside>

      <div className="admin-main">
        <header className="admin-topbar">
          <button
            type="button"
            className="admin-btn admin-btn-secondary"
            onClick={() => setSidebarOpen((o) => !o)}
          >
            Menu
          </button>
          <div style={{ fontSize: '0.82rem', color: '#9ca3af' }}>
            Changes publish immediately to public routes
          </div>
        </header>
        <main className="admin-content">{children}</main>
      </div>
    </div>
  );
}
