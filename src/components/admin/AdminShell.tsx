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

const NAV_ITEMS = [
  { href: '/admin', label: 'Overview', icon: LayoutDashboard },
  { href: '/admin/videos', label: 'Videos', icon: Film },
  { href: '/admin/categories', label: 'Categories', icon: FolderKanban },
  { href: '/admin/featured-projects', label: 'Featured Projects', icon: Star },
  { href: '/admin/hero', label: 'Hero & Narrative', icon: Sparkles },
  { href: '/admin/statistics', label: 'Statistics', icon: BarChart3 },
  { href: '/admin/social-links', label: 'Social Links', icon: Share2 },
  { href: '/admin/profile', label: 'Profile', icon: UserCircle },
  { href: '/admin/settings', label: 'Settings', icon: Settings },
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
              <div className="admin-brand-badge">Y</div>
              <div>
                <div style={{ fontWeight: 800, fontSize: '0.95rem', letterSpacing: '0.02em' }}>
                  YOUNES.
                </div>
                <div style={{ fontSize: '0.7rem', color: '#9ca3af', letterSpacing: '0.08em' }}>
                  CONTROL ROOM
                </div>
              </div>
            </div>
            <button
              type="button"
              className="admin-mobile-close"
              onClick={() => setSidebarOpen(false)}
              aria-label="Close navigation"
            >
              <X size={18} />
            </button>
          </div>

          <nav className="admin-nav" aria-label="Admin navigation">
            {NAV_ITEMS.map((item) => {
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
              <span>Site</span>
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              className="admin-btn admin-btn-danger"
              title="Sign out"
            >
              <LogOut size={14} />
              <span>Exit</span>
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
            <span>Menu</span>
          </button>
          <div style={{ fontSize: '0.8rem', color: '#9ca3af', marginInlineStart: 'auto' }}>
            Changes go live immediately on younesmammeri.cv
          </div>
        </header>
        <main className="admin-content">{children}</main>
      </div>
    </div>
  );
}
